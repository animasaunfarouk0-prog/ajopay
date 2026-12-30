import { asyncHandler } from '../lib/asyncHandler.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';

export const pinHold = asyncHandler(async (req, _res, next) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (user.pinHoldUntil && user.pinHoldUntil > new Date()) {
    throw new AppError(403, 'Payouts are paused for 24 hours after a PIN reset');
  }
  next();
});