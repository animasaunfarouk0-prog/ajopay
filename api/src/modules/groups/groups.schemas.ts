import { z } from 'zod';

export const createGroupSchema = z.object({
    name: z.string().min(3).max(60),
    contributionAmount: z.number().int().min(10_000),
    frequencyDays: z.number().int().min(1).max(30),
    maxMembers: z.number().int().min(2).max(20),
    minTrustScore: z.number().int().min(0).max(100).default(0),
});

export const idParamSchema = z.object({ id: z.string().uuid() });

export const decisionSchema = z.object({
  id: z.string().uuid(), userId: z.string().uuid(), decision: z.enum(['approve', 'reject']),
});