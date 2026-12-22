import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../groups/groups.schemas.js';
import { contributeController, payoutController } from './cycles.controller.js';

const router = Router();

router.post('/:id/contribute', authenticate, validate(idParamSchema, 'params'),contributeController);

router.post('/:id/payout', authenticate, validate(idParamSchema, 'params'), payoutController);

export default router;