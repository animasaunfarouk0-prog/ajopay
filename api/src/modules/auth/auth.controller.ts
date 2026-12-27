import { asyncHandler } from "../../lib/asyncHandler.js";
import * as authService from './auth.service.js'


export const registerController = asyncHandler(async (req, res) => {
    const data = await authService.register(req.body);
    res.json({ success: true, data });
});

export const loginController = asyncHandler(async (req, res) => {
    const data = await authService.login(req.body);
    res.json({ success: true, data });
});

export const refreshController = asyncHandler(async (req, res) => {
    const data = await authService.refresh(req.body.refreshToken);
    res.json({ success: true, data });
});

export const meController = asyncHandler(async (req, res) => {
    const data = await authService.getProfile(req.user!.id);
    res.json({ success: true, data });
});


export const forgotController = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  res.json({ success: true, data: { message: 'If that email exists, a reset link has been sent.' } });
});

export const resetController = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({ success: true, data: { message: 'Password updated. You can now log in.' } });
});