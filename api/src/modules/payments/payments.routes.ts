import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { fundSchema } from './payment.schemas.js';
import { fundController } from './payments.controller.js';
import { paymentStatusController } from './payments.controller.js';

const router = Router();

router.post('/fund', authenticate, validate(fundSchema), fundController);
router.get('/:reference', authenticate, paymentStatusController);
export default router;