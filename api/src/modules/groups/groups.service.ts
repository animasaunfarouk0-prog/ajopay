import { randomInt } from 'node:crypto';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { createCycle } from '../cycles/cycles.helpers.js';

type CreateGroupInput = {
    name: string; contributionAmount: number; frequencyDays: number;
    maxMembers: number; minTrustScore: number;
};

export async function createGroup(adminId: string, input: CreateGroupInput) {
    const creator = await prisma.user.findUniqueOrThrow({ where: { id: adminId } });
    if (creator.trustScore < input.minTrustScore) {
        throw new AppError(400, `Your trust score is ${creator.trustScore}, so the minimum can't be higher than that`);
    }

    return prisma.group.create({
        data: {
            ...input,
            adminId,
            wallet: { create: { type: 'GROUP' } },
            members: { create: { userId: adminId, payoutPosition: 1 } },
            joinCode: String(randomInt(100000, 1000000)),
        },
    });
}

export async function listOpenGroups() {
    return prisma.group.findMany({
        where: { status: 'OPEN' },
        include: { _count: {select: {members: true } } },
        orderBy: { createdAt: 'desc'},
    });
}

export async function joinGroup(userId: string, groupId: string) {
    return prisma.$transaction(async (tx) => {
        const group = await tx.group.findUnique({
            where: { id: groupId },
            include: {_count: { select: {members: true } } },
        });
        
        if (!group) throw new AppError(404, 'Group not found');
        if (group.status !== 'OPEN') throw new AppError(400, 'This group is no longer accepting members');

        const existingMember = await tx.groupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
        });
        if (existingMember) throw new AppError(409, 'You are already a member of this group');

        if (group._count.members >= group.maxMembers) throw new AppError(400, 'This group is full');

        const user = await tx.user.findUniqueOrThrow({ where: {id: userId } } );
        if (user.trustScore < group.minTrustScore) {
            throw new AppError(403, `This group needs a trust score of ${group.minTrustScore}`);
        }

        return await tx.joinRequest.upsert({
            where: { groupId_userId: { groupId, userId } },
            create: { groupId, userId },
            update: { status: 'PENDING' }, 
        });
    });
}


export const listRequests = (groupId: string) =>
    prisma.joinRequest.findMany({
        where: { groupId, status: 'PENDING' }, 
        select: { user: { select: { id: true, name: true, trustScore: true } } },
    });


export async function decideRequest(groupId: string, userId: string, approve: boolean) {
    await prisma.$transaction(async (tx) => {
        
        const where = { groupId_userId: { groupId, userId } };
        if (!approve) { await tx.joinRequest.update({ where, data: { status: 'REJECTED' } }); return; }
        await tx.joinRequest.delete({ where });

        const group = await tx.group.findUniqueOrThrow({
            where: { id: groupId },
            include: { _count: { select: { members: true } } },
        });
        if (group.status !== 'OPEN' || group._count.members >= group.maxMembers) {
            throw new AppError(400, 'This group can no longer accept members');
        }
        await tx.groupMember.create({ data: { groupId, userId, payoutPosition: group._count.members + 1 } });
    });
}

export async function startGroup(groupId: string) {
    return prisma.$transaction(async (tx) => {
        const group = await tx.group.findUniqueOrThrow({
            where: { id: groupId },
            include: { members: { orderBy: { payoutPosition: 'asc'} } },
        });
        if (group.status !== 'OPEN') throw new AppError(400, 'Group has already started');
        if (group.members.length < 2) throw new AppError(400, 'Need atleast 2 members to start');

        await tx.group.update({ where: { id: groupId }, data: { status: 'ACTIVE' } });
        return createCycle(tx, group, 1, group.members[0].userId);
    });
}

export async function getGroupDetails(groupId: string) {
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: {
            members: {
                orderBy: { payoutPosition: 'asc' },
                include: { user: { select: { id: true, name: true, trustScore: true}}}
            },
        },
    });
    if (!group) throw new AppError(404, 'Group not found');

    const cycle = await prisma.cycle.findFirst({
        where: { groupId, status: { not: 'PAID_OUT' } },
        include: { contributions: { select: { userId: true } } },
    });
    const paidIds = new Set(cycle?.contributions.map((c) => c.userId) ?? []);

    return {
        id: group.id, name: group.name, status: group.status,
        adminId: group.adminId, maxMembers: group.maxMembers,
        frequencyDays: group.frequencyDays, minTrustScore: group.minTrustScore,
        contributionAmount: group.contributionAmount,
        currentCycle: cycle && { id: cycle.id, number: cycle.number, status: cycle.status,
            dueDate: cycle.dueDate, recipientId: cycle.recipientId },
        members: group.members.map((m) => ({
            ...m.user, payoutPosition: m.payoutPosition, hasPaid: paidIds.has(m.userId),
        })),
    };
}

export async function listMyGroups(userId: string) {
  const groups = await prisma.group.findMany({
    where: { members: { some: { userId } } },
    include: {
      members: {
        select: {
          userId: true,
          user: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const cycles = await prisma.cycle.findMany({
    where: {
      groupId: { in: groups.map((g) => g.id) },
      status: { not: 'PAID_OUT' },
    },
    include: {
      contributions: { select: { userId: true } },
    },
  });

  return groups.map((g) => {
    const cycle = cycles.find((c) => c.groupId === g.id);
    return {
      id: g.id,
      name: g.name,
      status: g.status,
      isAdmin: g.adminId === userId,
      contributionAmount: g.contributionAmount,
      frequencyDays: g.frequencyDays,
      maxMembers: g.maxMembers,
      _count: { members: g.members.length },
      cycle: cycle
        ? {
            paid: cycle.contributions.length,
            recipientName:
              g.members.find((m) => m.userId === cycle.recipientId)?.user
                .name ?? 'Member',
            dueDate: cycle.dueDate,
            youPaid: cycle.contributions.some((c) => c.userId === userId),
          }
        : null,
    };
  });
}



export async function setOrder(groupId: string, userIds: string[]) {
  await prisma.$transaction(async (tx) => {
    const group = await tx.group.findUniqueOrThrow({ where: { id: groupId }, include: { members: true } });
    if (group.status !== 'OPEN') throw new AppError(400, 'The order is locked once the group starts');
    const ids = new Set(group.members.map((m) => m.userId));
    if (userIds.length !== ids.size || new Set(userIds).size !== ids.size || !userIds.every((u) => ids.has(u))) {
      throw new AppError(400, 'Include every member once');
    }
    // two passes, so positions never clash
    for (const offset of [ids.size, 0]) {
      for (const [i, userId] of userIds.entries()) {
        await tx.groupMember.update({
          where: { groupId_userId: { groupId, userId } },
          data: { payoutPosition: offset + i + 1 },
        });
      }
    }
  });
}
