import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { transfer } from '../wallet/ledger.service.js';
import { createCycle, moveCycle } from './cycles.helpers.js';
import { applyTrustChange } from '../trust/trust.service.js';
import { assertTransactionAllowed } from '../risk/risk.service.js';
import { audit } from '../audit/audit.service.js';
import { verifyTransactionPin } from '../auth/pin.service.js';

export async function contribute(userId: string, cycleId: string, pin: string) {
  await verifyTransactionPin(userId, pin);

  const cycleInfo = await prisma.cycle.findUnique({
    where: { id: cycleId },
    include: { group: { select: { contributionAmount: true } } },
  });
  if (!cycleInfo) throw new AppError(404, 'Cycle not found');

  await assertTransactionAllowed(userId, cycleInfo.group.contributionAmount);

  return prisma.$transaction(async (tx) => {
    const cycle = await tx.cycle.findUnique({
      where: { id: cycleId },
      include: { group: { include: { wallet: true, _count: { select: { members: true } } } } },
    });
    if (!cycle) throw new AppError(404, 'Cycle not found');
    if (cycle.status !== 'COLLECTING') {
      throw new AppError(400, 'This cycle is not collecting contributions');
    }

    const member = await tx.groupMember.findUnique({
      where: { groupId_userId: { groupId: cycle.groupId, userId } },
    });
    if (!member) throw new AppError(403, 'You are not a member of this group');

    const { group } = cycle;
    const amount = group.contributionAmount;
    const onTime = new Date() <= cycle.dueDate;

    const userWallet = await tx.wallet.findUniqueOrThrow({ where: { userId } });

    try {
      await tx.contribution.create({ data: { cycleId, userId, amount, onTime } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, 'You have already contributed to this cycle');
      }
      throw err;
    }

    await transfer(tx, {
      fromWalletId: userWallet.id,
      toWalletId: group.wallet!.id,
      amount,
      type: 'CONTRIBUTION',
      reference: `contrib:${cycleId}:${userId}`,
      description: `Cycle ${cycle.number} contribution`,
    });

    await audit(userId, 'CONTRIBUTION_MADE', 'Cycle', cycleId, { amount, onTime }, tx);

    await applyTrustChange(tx, userId, onTime);

    const paidCount = await tx.contribution.count({ where: { cycleId } });
    const totalMembers = group._count.members;
    if (paidCount === totalMembers) {
      await moveCycle(tx, cycleId, 'COLLECTING', 'READY_FOR_PAYOUT');
    }

    return { onTime, paidCount, totalMembers };
  });
}

export async function payoutCycle(cycleId: string, actorId: string, pin?: string) {
  if (actorId !== 'SYSTEM') {
    if (!pin) throw new AppError(400, 'Enter your 4-digit PIN to authorize payout');
    await verifyTransactionPin(actorId, pin);
  }

  return prisma.$transaction(async (tx) => {
    const cycle = await tx.cycle.findUniqueOrThrow({
      where: { id: cycleId },
      include: { group: { include: { wallet: true, members: true } } },
    });
    const { group } = cycle;

    if (actorId !== 'SYSTEM' && group.adminId !== actorId) {
      throw new AppError(403, 'Only the group admin can trigger a payout');
    }
    if (cycle.status !== 'READY_FOR_PAYOUT') {
      throw new AppError(400, 'Everyone must contribute before the payout');
    }

    await moveCycle(tx, cycleId, 'READY_FOR_PAYOUT', 'PAID_OUT');

    const recipientWallet = await tx.wallet.findUniqueOrThrow({
      where: { userId: cycle.recipientId },
    });
    const pot = group.contributionAmount * group.members.length;

    await transfer(tx, {
      fromWalletId: group.wallet!.id,
      toWalletId: recipientWallet.id,
      amount: pot,
      type: 'PAYOUT',
      reference: `payout:${cycleId}`,
      description: `Cycle ${cycle.number} payout`,
    });

    await audit(
      actorId === 'SYSTEM' ? null : actorId,
      'PAYOUT_MADE',
      'Cycle',
      cycleId,
      { amount: pot, recipientId: cycle.recipientId },
      tx
    );

    const next = group.members.find((m) => m.payoutPosition === cycle.number + 1);
    if (next) {
      await createCycle(tx, group, cycle.number + 1, next.userId);
    } else {
      await tx.group.update({ where: { id: group.id }, data: { status: 'COMPLETED' } });
    }

    return { paidTo: cycle.recipientId, amount: pot, cycleNumber: cycle.number };
  });
}
