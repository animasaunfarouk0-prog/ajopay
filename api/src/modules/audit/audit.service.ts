import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

export async function audit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  meta?: Record<string, unknown>,
  db: Prisma.TransactionClient | typeof prisma = prisma,
) {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entity,
      entityId,
      meta: meta as Prisma.InputJsonValue | undefined,
    },
  });
}

// Usage examples (place these in their respective functions):
// in contribute(), inside the transaction, after the transfer:
// await audit(userId, "CONTRIBUTION_MADE", "Cycle", cycleId, { amount, onTime }, tx);
// in payoutCycle(), inside the transaction, after the transfer:
// await audit(actorId === "SYSTEM" ? null : actorId, "PAYOUT_MADE", "Cycle", cycleId, { amount: pot, recipientId: cycle.recipientId }, tx);
// in processChargeSuccess(), after crediting the wallet:
// await audit(payment.userId, "WALLET_FUNDED", "Payment", payment.id, { amount }, tx);
// in createGroup() (after it returns):
// await audit(adminId, "GROUP_CREATED", "Group", group.id, { name: group.name });
