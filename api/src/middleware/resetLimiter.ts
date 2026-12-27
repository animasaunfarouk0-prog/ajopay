import { rateLimit } from 'express-rate-limit';

export const resetLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 5,
  message: { success: false, message: 'Too many attempts. Try again later.' },
});