import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/errors.js";

const TIER_LIMIT: Record<number, number> = {
  1: 5_000_000,
  2: 50_000_000,
  3: 500_000_000,
};

const VELOCITY_WINDOW_MS = 60_000;
const VELOCITY_MAX = 5;
const LARGE_AMOUNT_RATIO = 0.8;

async function flag(
  userId: string,
  rule: string,
  details: Record<string, unknown>,
) {
  await prisma.riskFlag.create({
    data: { userId, rule, details: details as object },
  });
}

export async function assertTransactionAllowed(userId: string, amount: number) {
  const user = await prisma.user.findFirstOrThrow({
    where: { id: userId },
    include: { wallet: true },
  });
  const limit = TIER_LIMIT[user.kycTier] ?? TIER_LIMIT[1];

  if (amount > limit) {
    await flag(userId, "TIER_LIMIT", { amount, limit });
    throw new AppError(
      403,
      "This amount is above your account limit. Upgrade your KYC tier.",
    );
  }

  // HARD RULE 2: velocity. Count outgoing ledger lines (negative amounts) recently.
  if (user.wallet) {
    const since = new Date(Date.now() - VELOCITY_WINDOW_MS);
    const recentOutgoing = await prisma.ledgerLine.count({
      where: {
        walletId: user.wallet.id,
        amount: { lt: 0 },
        journal: { createdAt: { gte: since } }, // filter through the relation
      },
    });
    if (recentOutgoing >= VELOCITY_MAX) {
      await flag(userId, "VELOCITY", {
        recentOutgoing,
        windowSeconds: VELOCITY_WINDOW_MS / 1000,
      });
      throw new AppError(
        429,
        "Too many transactions in a short time. Please wait a moment.",
      );
    }
  }
  // SOFT RULE: large amount. Allowed, but an admin should look at it.
  
  if (amount >= limit * LARGE_AMOUNT_RATIO) {
    await flag(userId, "LARGE_AMOUNT", { amount, limit });
  }
}
