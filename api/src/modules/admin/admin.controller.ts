import z from 'zod';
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

export const tierController = asyncHandler(async (req, res) => {
  const { email, tier } = z.object({ email: z.string().email().toLowerCase(), tier: z.number().int().min(1).max(3) }).parse(req.body);
  const user = await prisma.user.update({ where: { email }, data: { kycTier: tier }, select: { email: true, kycTier: true } });
  res.json({ success: true, data: user });
});


