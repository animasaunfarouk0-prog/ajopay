import crypto from 'node:crypto';
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
  type RegistrationResponseJSON, type AuthenticationResponseJSON,
} from '@simplewebauthn/server';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { env } from '../../config/env.js';

const site = () => new URL(env.CLIENT_URL);
const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
const failed = () => new AppError(400, "Fingerprint wasn't confirmed. Use your PIN.");

export async function registerOptions(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const options = await generateRegistrationOptions({
    rpName: 'Ajopay',
    rpID: site().hostname,
    userName: user.email,
    // its own handle, so it doesn't replace the app-lock fingerprint
    userID: new TextEncoder().encode(`transfer:${userId}`),
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
  });
  await prisma.bioKey.upsert({
    where: { userId },
    create: { userId, challenge: options.challenge },
    update: { challenge: options.challenge },
  });
  return options;
}

export async function register(userId: string, response: RegistrationResponseJSON) {
  const key = await prisma.bioKey.findUnique({ where: { userId } });
  if (!key?.challenge) throw failed();
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: key.challenge,
    expectedOrigin: site().origin,
    expectedRPID: site().hostname,
  }).catch(() => null);
  if (!result?.verified || !result.registrationInfo) throw failed();
  const { credential } = result.registrationInfo;
  await prisma.bioKey.update({
    where: { userId },
    data: { credentialId: credential.id, publicKey: Buffer.from(credential.publicKey), counter: credential.counter, challenge: null },
  });
  return { enabled: true };
}

export async function authOptions(userId: string) {
  const key = await prisma.bioKey.findUnique({ where: { userId } });
  if (!key?.credentialId) throw failed();
  const options = await generateAuthenticationOptions({
    rpID: site().hostname,
    userVerification: 'required',
    allowCredentials: [{ id: key.credentialId }],
  });
  await prisma.bioKey.update({ where: { userId }, data: { challenge: options.challenge } });
  return options;
}

// Returns a token that approves ONE transfer within 60 seconds
export async function authVerify(userId: string, response: AuthenticationResponseJSON) {
  const key = await prisma.bioKey.findUnique({ where: { userId } });
  if (!key?.challenge || !key.credentialId || !key.publicKey) throw failed();
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: key.challenge,
    expectedOrigin: site().origin,
    expectedRPID: site().hostname,
    credential: { id: key.credentialId, publicKey: new Uint8Array(key.publicKey), counter: key.counter },
  }).catch(() => null);
  if (!result?.verified) throw failed();
  const token = `bio_${crypto.randomBytes(32).toString('hex')}`;
  await prisma.bioKey.update({
    where: { userId },
    data: { challenge: null, counter: result.authenticationInfo.newCounter, tokenHash: sha(token), tokenExpires: new Date(Date.now() + 60_000) },
  });
  return { token };
}

export async function useBioToken(userId: string, token: string) {
  const used = await prisma.bioKey.updateMany({
    where: { userId, tokenHash: sha(token), tokenExpires: { gt: new Date() } },
    data: { tokenHash: null, tokenExpires: null },
  });
  if (used.count !== 1) throw failed();
  return { valid: true };
}