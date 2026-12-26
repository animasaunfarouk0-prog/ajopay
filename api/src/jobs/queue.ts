import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';


export const connection = new Redis({ host: env.REDIS_HOST, port: Number(env.REDIS_PORT), maxRetriesPerRequest: null, });
export const maintenanceQueue = new Queue('maintenance', { connection });


export async function scheduleRecurringJobs() {
 const HOUR = 60 * 60 * 1000;
 const q = maintenanceQueue;
 await q.upsertJobScheduler('send-reminders', { every: HOUR }, { name: 'send-reminders' });
 await q.upsertJobScheduler('process-overdue', { every: HOUR }, { name: 'process-overdue' });
 await q.upsertJobScheduler('auto-payout', { every: 5 * 60_000 }, { name: 'auto-payout' });
}