import type { Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;
const ON_TIME_POINTS = 3;
const STREAK_BONUS = 2;
const LATE_PENALTY = 10;
export const DEFAULT_PENALTY = -20;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));;

export async function applyTrustChange(tx: Tx, userId: string, onTime: boolean) {
    const recent = await tx.contribution.findMany({
        where: { userId },
        orderBy: { paidAt: 'desc' },
        take: 10,
        select: { onTime: true },
    });

    let streak = 0;
    for (const c of recent) {
        if (!c.onTime) break;
        streak++;
    }

    const delta = onTime
       ? ON_TIME_POINTS + (streak >= 3 ? STREAK_BONUS : 0)
       : LATE_PENALTY;

    return changeTrust(tx, userId, delta);

}

export async function changeTrust(tx: Tx, userId: string, delta: number) {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const next = clamp(user.trustScore + delta, 0, 100);
    await tx.user.update({ where: { id: userId }, data: { trustScore: next } });
    return next;

}