import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { requireGroupAdmin } from '../../middleware/requireGroupAdmin.js';
import { createGroupSchema, idParamSchema, decisionSchema } from './groups.schemas.js';
import { createGroupController, joinByCodeController, getGroupController, joinGroupController, startGroupController, myGroupsController, listRequestsController, decideRequestController, myRequestController, orderController, } from './groups.controller.js';


const router = Router();

router.post('/', authenticate, validate(createGroupSchema), createGroupController);


router.get('/mine', authenticate, myGroupsController);

router.get('/:id', authenticate, validate(idParamSchema, 'params'), getGroupController);

router.post('/:id/join', authenticate, validate(idParamSchema, 'params'), joinGroupController); 

router.post('/:id/start', authenticate, validate(idParamSchema, 'params'), requireGroupAdmin, startGroupController);

router.get('/:id/requests', authenticate, validate(idParamSchema, 'params'), requireGroupAdmin, listRequestsController);

router.post('/:id/requests/:userId/:decision', authenticate, validate(decisionSchema, 'params'), requireGroupAdmin, decideRequestController);

router.get('/:id/my-request', authenticate, validate(idParamSchema, 'params'), myRequestController);

router.post('/:id/order', authenticate, validate(idParamSchema, 'params'), requireGroupAdmin, orderController);

const codeLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, message: { success: false, message: 'Too many tries. Try later.' } });

router.post('/join-by-code', authenticate, codeLimiter, joinByCodeController);

export default router;