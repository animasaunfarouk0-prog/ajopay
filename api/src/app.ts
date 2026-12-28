import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import webhookRoutes from './modules/payments/webhook.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import walletRoutes from './modules/wallet/wallet.routes.js';
import paymentRoutes from './modules/payments/payments.routes.js';
import groupRoutes from './modules/groups/groups.routes.js';
import cycleRoutes from './modules/cycles/cycles.routes.js';    
import adminRoutes from './modules/admin/admin.routes.js';   

export const app = express();

app.use(helmet());
app.use(cors({ 
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));

// The webhook must come BEFORE express.json(), because it needs the raw body.
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());
app.use('/api', rateLimit({
  windowMs: 60_000,
  limit: 300,
  message: { success: false, message: 'Too many requests. Wait a minute and try again.' },
}));

app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/cycles', cycleRoutes);
app.use('/api/admin', adminRoutes);
app.set('trust proxy', 1);

app.use(errorHandler);