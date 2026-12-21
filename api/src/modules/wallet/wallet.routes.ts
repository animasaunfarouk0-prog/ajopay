import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { paginationSchema } from './wallet.schema.js';
import { getWalletController, listTransactionsController } from './wallet.controller.js'

const router = Router();

router.get('/', authenticate, getWalletController);
router.get('/transactions', authenticate, validate(paginationSchema, 'query'),
  listTransactionsController);

export default router;