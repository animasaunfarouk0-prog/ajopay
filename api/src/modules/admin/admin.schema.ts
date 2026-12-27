import { z } from 'zod';
export const flagQuerySchema = z.object({
 status: z.enum(['OPEN', 'REVIEWED', 'DISMISSED']).optional(),
});
export const reviewFlagSchema = z.object({ status: z.enum(['REVIEWED', 'DISMISSED']) });