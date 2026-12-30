import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import * as pins from './pin.service.js';

export const setLockPinSchema = z.object({ pin: z.string(), currentPin: z.string().optional() });
export const verifyLockPinSchema = z.object({ pin: z.string() });
export const resetLockPinSchema = z.object({ password: z.string().min(1) });

export const setLockPinController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await pins.setLockPin(req.user!.id, req.body.pin, req.body.currentPin) });
});

export const verifyLockPinController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await pins.verifyLockPin(req.user!.id, req.body.pin) });
});

export const resetLockPinController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await pins.resetLockPin(req.user!.id, req.body.password) });
});


export const resetTransferPinController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await pins.resetTransferPin(req.user!.id, req.body.password) });
});