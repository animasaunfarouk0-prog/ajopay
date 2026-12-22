import type { Prisma, Group, CycleStatus } from '@prisma/client';
import { AppError} from '../../lib/errors.js'

type Tx = Prisma.TransactionClient;

export async function createCycle(tx: Tx, group: Group, number: number, recipientId: string) {
    const dueDate = new Date(Date.now() + group.frequencyDays * 86_400_000);
    return tx.cycle.create({ data: { groupId: group.id, number, recipientId, dueDate } });

}


const ALLOWED: Record<CycleStatus, CycleStatus[]> = {
    COLLECTING: ['READY_FOR_PAYOUT'],
    READY_FOR_PAYOUT: ['PAID_OUT'],
    PAID_OUT: [],
}

export async function moveCycle(tx: Tx, cycleId: string, from: CycleStatus, to: CycleStatus) {
    if(! ALLOWED[from].includes(to)) throw new AppError(500, `Illegal transition ${from} -> ${to}`);
    const result = await tx.cycle.updateMany({
        where: {id: cycleId, status: from },
        data: { status: to, ...(to === 'PAID_OUT' ? { paidOutAt: new Date() } : {}) },
    });
    if (result.count === 0) throw new AppError(409, 'Cycle state changed, please retry');

}
