import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { loginLimiter } from "../../middleware/loginLimiter.js";
import { kycController } from "./kyc.controller.js";
import { setTransactionPin, verifyTransactionPin } from "./pin.service.js";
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


import {
  setLockPinController, verifyLockPinController, resetLockPinController,
  setLockPinSchema, verifyLockPinSchema, resetLockPinSchema, resetTransferPinController
} from "./pin.controller.js";

import { bioPinSchema, bioResponseSchema, bioRegisterOptionsController, bioRegisterController,
  bioAuthOptionsController, bioAuthVerifyController } from "./bio.controller.js";


const router = Router();
const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

router.post("/register", validate(registerSchema), registerController);
router.post("/login", loginLimiter, validate(loginSchema), loginController);
router.post("/refresh", validate(refreshSchema), refreshController);
router.get("/me", authenticate, meController);
router.post("/forgot-password", resetLimiter, validate(forgotSchema), forgotController);
router.post("/reset-password", resetLimiter, validate(resetSchema), resetController);
router.post("/kyc", authenticate, kycController);
router.post("/pin/reset", resetLimiter, authenticate, validate(resetLockPinSchema), resetTransferPinController);

router.post("/pin", authenticate, async (req, res, next) => {
  try {
    const userId = (req as { user?: { id: string }; userId?: string }).user?.id ?? (req as { userId?: string }).userId!;
    const { pin, currentPin } = req.body as { pin: string; currentPin?: string };
    const data = await setTransactionPin(userId, pin, currentPin);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post("/pin/verify", authenticate, async (req, res, next) => {
  try {
    const userId = (req as { user?: { id: string }; userId?: string }).user?.id ?? (req as { userId?: string }).userId!;
    const { pin } = req.body as { pin: string };
    const data = await verifyTransactionPin(userId, pin);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});


router.post("/lock-pin", authenticate, validate(setLockPinSchema), setLockPinController);
router.post("/lock-pin/verify", authenticate, validate(verifyLockPinSchema), verifyLockPinController);
router.post("/lock-pin/reset", resetLimiter, authenticate, validate(resetLockPinSchema), resetLockPinController);



router.post("/bio/register-options", authenticate, validate(bioPinSchema), bioRegisterOptionsController);
router.post("/bio/register", authenticate, validate(bioResponseSchema), bioRegisterController);
router.post("/bio/auth-options", authenticate, bioAuthOptionsController);
router.post("/bio/auth-verify", authenticate, validate(bioResponseSchema), bioAuthVerifyController);

export default router;
