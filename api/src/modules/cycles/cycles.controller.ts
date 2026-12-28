import { asyncHandler } from '../../lib/asyncHandler.js';
import { contribute, payoutCycle } from './cycles.service.js';

export const contributeController = asyncHandler(async (req, res) => {
  const { pin } = req.body as { pin: string };
  const data = await contribute(req.user!.id, req.params.id, pin);
  res.status(201).json({ success: true, data });
});

export const payoutController = asyncHandler(async (req, res) => {
  const { pin } = req.body as { pin: string };
  const data = await payoutCycle(req.params.id, req.user!.id, pin);
  res.json({ success: true, data });
});
