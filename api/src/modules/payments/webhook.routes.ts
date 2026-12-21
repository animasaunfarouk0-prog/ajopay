import express, { Router } from 'express';
import { verifyPaystackSignature } from './verifyPaystackSignature.js';
import { paystackWebhookController } from './webhook.controller.js';


const router = Router();

router.post('/paystack', express.raw({ type: 'application/json' }), verifyPaystackSignature,
  paystackWebhookController);

export default router;