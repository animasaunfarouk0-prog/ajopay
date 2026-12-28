import { prisma } from '../../lib/prisma.js'

export async function getMyWallet(userId: string) {
  return prisma.wallet.findUniqueOrThrow({
    where: { userId },
    select: { id: true, balance: true },
  });
}

export async function listMyTransactions(userId: string, page: number, limit: number) {
  const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
  const twoMinutesAgo = new Date(Date.now() - 2 * 60_000);

  const [lines, failedPayments] = await Promise.all([
    prisma.ledgerLine.findMany({
      where: { walletId: wallet.id },
      include: {
        journal: { select: { type: true, description: true, createdAt: true, reference: true } },
      },
      orderBy: { journal: { createdAt: 'desc' } },
      take: page * limit,
    }),
    prisma.payment.findMany({
      where: {
        userId,
        OR: [
          { status: 'FAILED' },
          { status: 'PENDING', createdAt: { lt: twoMinutesAgo } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: page * limit,
    }),
  ]);

  const formattedFailed = failedPayments.map((p) => ({
    id: `failed-${p.id}`,
    walletId: wallet.id,
    journalId: p.id,
    amount: p.amount,
    status: 'FAILED' as const,
    journal: {
      type: 'FUNDING',
      description: 'Wallet funding via Paystack (Failed)',
      createdAt: p.createdAt,
      reference: `fund:${p.reference}`,
    },
  }));

  const merged = [
    ...lines.map((l) => ({ ...l, status: 'SUCCESS' as const })),
    ...formattedFailed,
  ].sort((a, b) => new Date(b.journal.createdAt).getTime() - new Date(a.journal.createdAt).getTime());

  const start = (page - 1) * limit;
  return merged.slice(start, start + limit);
}

