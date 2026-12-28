import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { prisma } from '../../lib/prisma.js';

export const kycController = asyncHandler(async (req, res) => {
  z.object({ testId: z.string().regex(/^\d{11}$/) }).parse(req.body);
  await prisma.user.updateMany({
    where: { id: req.user!.id, kycTier: { lt: 3 } },
    data: { kycTier: { increment: 1 } },
  });
  res.json({ success: true, data: null });
});