import crypto from 'node:crypto';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';

function hashPin(pin: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function comparePin(pin: string, stored: string) {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const hashBuffer = crypto.scryptSync(pin, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  return hashBuffer.length === keyBuffer.length && crypto.timingSafeEqual(hashBuffer, keyBuffer);
}

export async function setTransactionPin(userId: string, pin: string, currentPin?: string) {
  if (!/^\d{4}$/.test(pin)) {
    throw new AppError(400, 'PIN must be exactly 4 digits');
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  // If user already has a PIN, require currentPin before changing it
  if (user.pinHash) {
    if (!currentPin) {
      throw new AppError(400, 'Current PIN is required to set a new PIN');
    }
    await verifyTransactionPin(userId, currentPin);
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      pinHash: hashPin(pin),
      pinAttempts: 0,
      pinLockedUntil: null,
    },
  });

  return { hasPin: true };
}

export async function verifyTransactionPin(userId: string, pin: string) {
  if (!/^\d{4}$/.test(pin)) {
    throw new AppError(400, 'Enter a valid 4-digit PIN');
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.pinHash) {
    throw new AppError(400, 'Please create a 4-digit transaction PIN first');
  }

  if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
    const mins = Math.ceil((user.pinLockedUntil.getTime() - Date.now()) / 60_000);
    throw new AppError(429, `PIN locked due to too many attempts. Try again in ${mins} min.`);
  }

  const valid = comparePin(pin, user.pinHash);
  if (!valid) {
    const attempts = user.pinAttempts + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60_000) : null;

    await prisma.user.update({
      where: { id: userId },
      data: {
        pinAttempts: attempts,
        pinLockedUntil: lockedUntil,
      },
    });

    if (lockedUntil) {
      throw new AppError(429, 'Too many wrong PIN attempts. Locked for 15 minutes.');
    }
    throw new AppError(401, `Incorrect PIN (${5 - attempts} attempts remaining)`);
  }

  if (user.pinAttempts > 0 || user.pinLockedUntil) {
    await prisma.user.update({
      where: { id: userId },
      data: { pinAttempts: 0, pinLockedUntil: null },
    });
  }

  return { valid: true };
}
