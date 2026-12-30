import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import * as bio from './bio.service.js';
import { verifyTransactionPin } from './pin.service.js';

export const bioPinSchema = z.object({ pin: z.string().regex(/^\d{4}$/) });
export const bioResponseSchema = z.object({ response: z.object({ id: z.string() }).passthrough() });

// Turning it on needs the transfer PIN
export const bioRegisterOptionsController = asyncHandler(async (req, res) => {
  await verifyTransactionPin(req.user!.id, req.body.pin);
  res.json({ success: true, data: await bio.registerOptions(req.user!.id) });
});
export const bioRegisterController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bio.register(req.user!.id, req.body.response) });
});
export const bioAuthOptionsController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bio.authOptions(req.user!.id) });
});
export const bioAuthVerifyController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bio.authVerify(req.user!.id, req.body.response) });
});