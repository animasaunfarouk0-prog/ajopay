import { asyncHandler } from '../../lib/asyncHandler.js';
import { initializeFunding } from './payments.service.js';

export const fundController = asyncHandler(async (req, res) => {
    const data = await initializeFunding(req.user!.id, req.body.amount);
    res.status(201).json({ success: true, data });
});