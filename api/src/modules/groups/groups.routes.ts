import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { requireGroupAdmin } from '../../middleware/requireGroupAdmin.js';
import { createGroupSchema, idParamSchema } from './groups.schemas.js';
import { createGroupController, listGroupsController, getGroupController, joinGroupController, startGroupController, } from './groups.controller.js';


const router = Router();

router.post('/', authenticate, validate(createGroupSchema), createGroupController);

router.get('/', authenticate, listGroupsController);

router.get('/:id', authenticate, validate(idParamSchema, 'params'), getGroupController);

router.post('/:id/join', authenticate, validate(idParamSchema, 'params'), joinGroupController); 

router.post('/:id/start', authenticate, validate(idParamSchema, 'params'), requireGroupAdmin, startGroupController);

export default router;