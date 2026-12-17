import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { transfer } from "../wallet/ledger.service.js";


export interface PaystackEvent {
    event: string;
    data: { id: number; reference: string; amount: number };
}

export async function processChargeSuccess(event: PaystackEvent) {
    const { id, reference, amount } = event.data;
    const eventKey = `charge.success:${id}`;

    await prisma.$transaction(async (tx) => {
        await tx.webhookEvent.create({
            data: { eventKey, payload: event as unknown as Prisma.InputJsonValue },
        });
        const payment = await tx.payment.findUnique({ where: { reference } });
        if (!payment) return;
        if (payment.amount !== amount) {
            await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED'} });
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