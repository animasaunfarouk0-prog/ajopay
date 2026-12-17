import crypto from 'node:crypto';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { env } from '../../config/env.js';

export async function initializeFunding(userId: string, amount: number) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

    const reference = `ajo_${crypto.randomUUID()}`;
    await prisma.payment.create({ data: { reference, userId, amount, status: 'PENDING' } });
    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
         'Content-Type': 'application/json',
      },


      body: JSON.stringify({ email: user.email, amount, reference }),
    });
    const json = (await res.json()) as { status: boolean; data?: { authorization_url: string } };
    if (!res.ok || !json.status || !json.data) {
        throw new AppError(502, 'Payment provider error, please try again');
    }

    return { reference, authorizationUrl: json.data.authorization_url };
}