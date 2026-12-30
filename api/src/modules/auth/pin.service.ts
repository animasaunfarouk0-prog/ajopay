import crypto from 'node:crypto';
import bcryptjs from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { useBioToken } from './bio.service.js';

const MAX_TRIES = 5;
const LOCK_MS = 15 * 60_000;

// Two separate PINs, each with its own counter
const KINDS = {
  transfer: { length: 4, hash: 'pinHash', tries: 'pinAttempts', until: 'pinLockedUntil', label: 'transaction' },
  lock: { length: 6, hash: 'lockPinHash', tries: 'lockPinAttempts', until: 'lockPinLockedUntil', label: 'app' },
} as const;
type Kind = keyof typeof KINDS;

function hashPin(pin: string, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(pin, salt, 64).toString('hex')}`;
}

function comparePin(pin: string, stored: string) {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const a = crypto.scryptSync(pin, salt, 64);
  const b = Buffer.from(key, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function checkFormat(kind: Kind, pin: string) {
  const { length } = KINDS[kind];
  if (!new RegExp(`^\\d{${length}}$`).test(pin)) {
    throw new AppError(400, `PIN must be exactly ${length} digits`);
  }
}

async function verifyPin(kind: Kind, userId: string, pin: string) {
  const k = KINDS[kind];
  checkFormat(kind, pin);

  // An expired lock starts a fresh set of tries
  await prisma.user.updateMany({
    where: { id: userId, [k.until]: { lte: new Date() } },
    data: { [k.tries]: 0, [k.until]: null },
  });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const stored = user[k.hash];
  if (!stored) throw new AppError(400, `Please create a ${k.length}-digit ${k.label} PIN first`);

  const until = user[k.until];
  if (until) {
    const mins = Math.ceil((until.getTime() - Date.now()) / 60_000);
    throw new AppError(429, `PIN locked. Try again in ${mins} min.`);
  }

  // Count the try before checking it, so parallel guesses can't slip through
  const counted = await prisma.user.update({
    where: { id: userId },
    data: { [k.tries]: { increment: 1 } },
  });
  const tries = counted[k.tries];

  if (tries <= MAX_TRIES && comparePin(pin, stored)) {
    await prisma.user.update({ where: { id: userId }, data: { [k.tries]: 0 } });
    return { valid: true };
  }

  if (tries >= MAX_TRIES) {
    await prisma.user.update({ where: { id: userId }, data: { [k.until]: new Date(Date.now() + LOCK_MS) } });
    throw new AppError(429, 'Too many wrong PIN attempts. Locked for 15 minutes.');
  }
  throw new AppError(400, `Incorrect PIN (${MAX_TRIES - tries} attempts remaining)`);
}

async function setPin(kind: Kind, userId: string, pin: string, currentPin?: string) {
  const k = KINDS[kind];
  checkFormat(kind, pin);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user[k.hash]) {
    if (!currentPin) throw new AppError(400, 'Current PIN is required to set a new PIN');
    await verifyPin(kind, userId, currentPin);
  }
  await prisma.user.update({
    where: { id: userId },
    data: { [k.hash]: hashPin(pin), [k.tries]: 0, [k.until]: null },
  });
  return { hasPin: true };
}

export const setTransactionPin = (userId: string, pin: string, currentPin?: string) =>
  setPin('transfer', userId, pin, currentPin);
export const verifyTransactionPin = (userId: string, pin: string) =>
  pin.startsWith('bio_') ? useBioToken(userId, pin) : verifyPin('transfer', userId, pin);
export const setLockPin = (userId: string, pin: string, currentPin?: string) =>
  setPin('lock', userId, pin, currentPin);
export const verifyLockPin = (userId: string, pin: string) => verifyPin('lock', userId, pin);

// Forgot app PIN: prove the account password, then create a new one
export async function resetLockPin(userId: string, password: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcryptjs.compare(password, user.passwordHash))) {
    throw new AppError(400, 'Incorrect password');
  }
  await prisma.user.update({
    where: { id: userId },
    data: { lockPinHash: null, lockPinAttempts: 0, lockPinLockedUntil: null },
  });
  return { hasPin: false };
}


export async function resetTransferPin(userId: string, password: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcryptjs.compare(password, user.passwordHash))) {
    throw new AppError(400, 'Incorrect password');
  }
  await prisma.user.update({
    where: { id: userId },
    data: { pinHash: null, pinAttempts: 0, pinLockedUntil: null, pinHoldUntil: new Date(Date.now() + 24 * 60 * 60_000) },
  });
  await prisma.bioKey.deleteMany({ where: { userId } });
  return { hasPin: false };
}