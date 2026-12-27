import { asyncHandler } from '../../lib/asyncHandler.js';
import { initializeFunding } from './payments.service.js';
import { getPayment } from './payments.service.js';

export const fundController = asyncHandler(async (req, res) => {
    const data = await initializeFunding(req.user!.id, req.body.amount);
    res.status(201).json({ success: true, data });
});

export const paymentStatusController = asyncHandler(async (req, res) => {
  const data = await getPayment(req.user!.id, String(req.params.reference));
  res.json({ success: true, data });
});