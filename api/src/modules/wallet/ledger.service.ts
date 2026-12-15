import type { Prisma, JournalType } from '@prisma/client';
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../lib/errors.js'


type Tx = Prisma.TransactionClient;


interface TransferInput{
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    type: JournalType;
    reference: string;
    description: string;
}


export async function transfer(tx: Tx, input: TransferInput) {
    const { fromWalletId, toWalletId, amount, type, reference, description } = input;


    if (!Number.isInteger(amount) || amount <= 0) {
        throw new AppError(400, 'Amount must be a positive whole number of kobo');
    }
    if (fromWalletId === toWalletId) throw new AppError(400, 'Cannot transfer to the same wallet');


const existing = await tx.journalEntry.findUnique({ where: { reference} });
if (existing) return existing;


const from = await tx.wallet.findUniqueOrThrow({ where: { id: fromWalletId }});
const debit = await tx.wallet.updateMany({
    where: {
        id: fromWalletId,
        ...(from.type === 'SYSTEM' ? {} : { balance: { gte: amount } }),
    },
    data: { balance: { decrement: amount}},
});
if (debit.count === 0) throw new AppError(400, 'Insufficient funds');

await tx.wallet.update({
    where: { id: toWalletId },
    data: { balance: { increment: amount}},
});

return tx.journalEntry.create({
    data: {
        reference,
        type,
        description,
        lines: {
            create: [
                { walletId: fromWalletId, amount: -amount },
                { walletId: toWalletId, amount: amount },
            ],
        },
    },
});
}

export async function verifyWalletBalance(walletId: string) {
    const wallet = await prisma.wallet.findUniqueOrThrow({ where: {id: walletId } });
    const sum = await prisma.ledgerLine.aggregate({ where: { walletId },  _sum: { amount: true } });
    const ledgerBalance = sum._sum.amount ?? 0;
    return { stored: wallet.balance, ledger: ledgerBalance, matches: wallet.balance === ledgerBalance };
}