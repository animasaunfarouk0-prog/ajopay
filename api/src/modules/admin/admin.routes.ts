import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { paginationSchema } from '../wallet/wallet.schema.js';
import { idParamSchema } from '../groups/groups.schemas.js';
import { flagQuerySchema, reviewFlagSchema } from './admin.schema.js';
import { listFlagsController, reviewFlagController, listTransactionsController, reconcileController, } from './admin.controller.js'; // <-- EDITED: added roleController
import { prisma } from '../../lib/prisma.js'
const router = Router();

router.use(authenticate, requireRole('ADMIN'));




router.get('/wallets', async (_req, res, next) => {
  try {
    const wallets = await prisma.wallet.findMany({ select: { id: true, type: true, user: { select: { name: true } }, group: { select: { name: true } } } });
    res.json({ success: true, data: wallets });
  } catch (err) { next(err); }
});

router.get('/flags', validate(flagQuerySchema, 'query'), listFlagsController);

router.patch('/flags/:id', validate(idParamSchema, 'params'), validate(reviewFlagSchema), reviewFlagController);

router.get('/transactions', validate(paginationSchema, 'query'), listTransactionsController);

router.get('/wallets/:id/reconcile', validate(idParamSchema, 'params'), reconcileController);

export default router;
