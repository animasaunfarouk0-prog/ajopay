import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().toLowerCase(),
  name: z.string().min(2).max(80),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
    email: z.string().email().toLowerCase(),
    password: z.string().min(4)
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1)});