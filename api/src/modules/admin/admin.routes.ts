import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { paginationSchema } from '../wallet/wallet.schema.js';
import { idParamSchema } from '../groups/groups.schemas.js';
import { flagQuerySchema, reviewFlagSchema } from './admin.schema.js';
import { listFlagsController, reviewFlagController, listTransactionsController, reconcileController, walletsController} from './admin.controller.js'; // <-- EDITED: added roleController

const router = Router();

router.use(authenticate, requireRole('ADMIN'));




router.get('/wallets', walletsController);

router.get('/flags', validate(flagQuerySchema, 'query'), listFlagsController);

router.patch('/flags/:id', validate(idParamSchema, 'params'), validate(reviewFlagSchema), reviewFlagController);

router.get('/transactions', validate(paginationSchema, 'query'), listTransactionsController);

router.get('/wallets/:id/reconcile', validate(idParamSchema, 'params'), reconcileController);

export default router;
