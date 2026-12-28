import { Prisma } from '@prisma/client';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import type { User} from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { env } from '../../config/env.js';


function  issueTokens(user: User) {
    const payload = { sub: user.id, role: user.role };
    return {
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        accessToken: jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: '15m'}),
        refreshToken: jwt.sign({ sub: user.id }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' }),
    };
}

export async function register(input: { email: string; name: string; password: string }) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw new AppError(409, 'Email already registered');

    const passwordHash = await bcryptjs.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        wallet: { create: { type: 'USER' } },
      },
    }).catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, 'Email already registered');
      }
      throw err;
    });
    return issueTokens(user);
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = user ? await bcryptjs.compare(input.password, user.passwordHash) : false;

  // One vague message for both cases, so attackers can't tell which emails exist.
  if (!user || !ok) throw new AppError(401, 'Invalid email or password');
  return issueTokens(user);
}

export async function refresh(refreshToken: string) {
    try {
        const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { sub: string };
        const user = await prisma.user.findUniqueOrThrow({ where: { id: payload.sub } });
        return issueTokens(user);
    }   catch {
        throw new AppError(401, 'Invalid or expired refresh token');
    }
}

export async function getProfile(userId: string) {
    return prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, email: true, name: true, kycTier: true, trustScore: true },
    });
}


const hash = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = jwt.sign(
      { sub: user.id, purpose: 'password-reset' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' },
    );
    // Test mode only: replace with an email before going live
    console.log(`Reset link: ${env.CLIENT_URL}/reset-password?token=${token}`);
  }
}

export async function resetPassword(token: string, password: string) {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub?: string; purpose?: string };
    if (payload.purpose !== 'password-reset' || !payload.sub) {
      throw new Error('Invalid reset token');
    }

    const passwordHash = await bcryptjs.hash(password, 12);
    await prisma.user.update({
      where: { id: payload.sub },
      data: { passwordHash },
    });
  } catch {
    throw new AppError(400, 'This reset link is invalid or has expired');
  }
}
