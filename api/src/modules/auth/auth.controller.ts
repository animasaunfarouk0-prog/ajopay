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
    res.json({ sucess: true, data });
});