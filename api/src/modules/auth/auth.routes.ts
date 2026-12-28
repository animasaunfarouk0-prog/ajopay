import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { loginLimiter } from '../../middleware/loginLimiter.js';
import { kycController } from "./kyc.controller.js";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  forgotSchema,
  resetSchema,
} from "./auth.schema.js";
import {
  registerController,
  loginController,
  refreshController,
  meController,
  forgotController,
  resetController,
} from "./auth.controller.js";

const router = Router();
const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

router.post("/register", validate(registerSchema), registerController);
router.post("/login", loginLimiter, validate(loginSchema), loginController);
router.post("/refresh", validate(refreshSchema), refreshController);
router.get("/me", authenticate, meController);
router.post("/forgot-password", resetLimiter, validate(forgotSchema), forgotController,);
router.post("/reset-password", resetLimiter, validate(resetSchema), resetController,);
router.post('/kyc', authenticate, kycController);

export default router;
