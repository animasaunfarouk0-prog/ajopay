import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { registerSchema, loginSchema, refreshSchema } from './auth.schema.js'
import { registerController, loginController, refreshController, meController } from './auth.controller.js'

const router = Router();

router.post('/register', validate(registerSchema), registerController);
router.post('/login', validate(loginSchema), loginController);
router.post('/refresh', validate(refreshSchema), refreshControlller);
router.get('/me', authenticate, meController);

export default router;