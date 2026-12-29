import { prisma } from '../../lib/prisma.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import * as admin from './admin.service.js';

export const listFlagsController = asyncHandler(async (req, res) => {
  const data = await admin.listFlags(req.query.status as 'OPEN' | undefined);
  res.json({ success: true, data });
});

export const reviewFlagController = asyncHandler(async (req, res) => {
  const data = await admin.reviewFlag(req.user!.id, req.params.id, req.body.status);
  res.json({ success: true, data });
});

export const listTransactionsController = asyncHandler(async (req, res) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const data = await admin.listAllTransactions(page, limit);
  res.json({ success: true, data });
});

export const reconcileController = asyncHandler(async (req, res) => {
  const data = await admin.reconcileWallet(req.params.id);
  res.json({ success: true, data });
});

export const walletsController = asyncHandler(async (_req, res) => {
  const [wallets, sums] = await Promise.all([
    prisma.wallet.findMany({
      include: {
        user: { select: { name: true, email: true } },
        group: { select: { name: true } },
      },
    }),
    prisma.ledgerLine.groupBy({ by: ['walletId'], _sum: { amount: true } }),
  ]);
  const ledger = new Map(sums.map((s) => [s.walletId, s._sum.amount ?? 0]));

  res.json({
    success: true,
    data: wallets.map((w) => ({
      id: w.id,
      type: w.type,
      name: w.user?.name ?? w.group?.name ?? w.systemKey ?? w.type,
      email: w.user?.email ?? null,
      stored: w.balance,
      ledger: ledger.get(w.id) ?? 0,
    })),
  });
});

