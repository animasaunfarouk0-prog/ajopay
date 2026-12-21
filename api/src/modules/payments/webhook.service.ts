import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { transfer } from '../wallet/ledger.service.js';

export interface PaystackEvent {
  event: string;
  data: { id: number; reference: string; amount: number };
}

export async function processChargeSuccess(event: PaystackEvent) {
  const { id, reference, amount } = event.data;
  const eventKey = `charge.success:${id}`;

  await prisma.$transaction(async (tx) => {
    // A duplicate eventKey throws P2002 here, and the controller treats that as "already done".
    await tx.webhookEvent.create({
      data: { eventKey, payload: event as unknown as Prisma.InputJsonValue },
    });

    const payment = await tx.payment.findUnique({ where: { reference } });


    if (!payment) return;                         // not one of our payments
    if (payment.status === 'SUCCESS') return;     // already credited (this line was missing)

    if (payment.amount !== amount) {              // never trust the amount blindly
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      return;
    }

    const userWallet = await tx.wallet.findUniqueOrThrow({ where: { userId: payment.userId } });
    const clearing = await tx.wallet.findUniqueOrThrow({ where: { systemKey: 'PAYSTACK_CLEARING' } });

    await transfer(tx, {
      fromWalletId: clearing.id,
      toWalletId: userWallet.id,
      amount,
      type: 'FUNDING',
      reference: `fund:${reference}`,
      description: 'Wallet funding via Paystack',
    });

    await tx.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS' } });
  });
}