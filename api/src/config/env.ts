import 'dotenv/config';
import { z } from 'zod';


const schema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    REDIS_HOST: z.string().default('127.0.0.1'),
    REDIS_PORT: z.coerce.number().default(6379),
    JWT_ACCESS_SECRET: z.string().min(16),
    JWT_REFRESH_SECRET: z.string().min(16),
    PAYSTACK_SECRET_KEY: z.string().min(1),
    CLIENT_URL: z.string().default('http://localhost:5173'),
    DEMO_MODE: z.enum(['true', 'false']).default('false'),
});


const parsed = schema.safeParse(process.env);
if (!parsed.success) {
    console.error('invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = parsed.data;