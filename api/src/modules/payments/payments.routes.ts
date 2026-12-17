import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { fundSchema } from './payment.schemas.js';
import { fundController } from './payments.controller.js';

const router = Router();

router.post('/fund', authenticate, validate(fundSchema), fundController);
export default router;