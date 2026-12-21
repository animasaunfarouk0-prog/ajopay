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
// import groupRoutes from './modules/groups/groups.routes.js';    // add in Step 10
// import cycleRoutes from './modules/cycles/cycles.routes.js';    // add in Step 11
// import adminRoutes from './modules/admin/admin.routes.js';      // add in Week 4

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));

// The webhook must come BEFORE express.json(), because it needs the raw body.
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());
app.use('/api', rateLimit({ windowMs: 60_000, limit: 100 }));

app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/payments', paymentRoutes);
// app.use('/api/groups', groupRoutes);
// app.use('/api/cycles', cycleRoutes);
// app.use('/api/admin', adminRoutes);

app.use(errorHandler);