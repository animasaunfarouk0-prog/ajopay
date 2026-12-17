import { z } from 'zod';
export const fundSchema = z.object({
   amount: z.number().int().min(10_000).max(500_000_000),
});