import { prisma } from '../../lib/prisma.js'



export async function getMyWallet(userId: string) {
    return prisma.wallet.findUniqueOrThrow({
        where: { userId },
        select: { id: true, balance: true }
    });
}

export async function listMyTransactions(userId: string, page: number, limit: number) {
    const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId} });
    return prisma.ledgerLine.findMany({
        where: { walletId: wallet.Id },
        include: {
            journal: { select: { type: true, description: true, reatedAt: true, referece: true }},
        },
        orderBy: { journal: {createdAt: 'desc'}},
        skip: (page - 1) * limit,
        take: limit,

    });
}