import { asyncHandler } from '../../lib/asyncHandler.js'
import * as walletService from './wallet.service.js'


export const getWalletController = asyncHandler(async (req, res) => {
    const data = await walletService.getMyWallet(req.user!.id);
    res.json({ success: true, data})
});

export const listTransactionsController = asyncHandler(async (req, res) => {
    const { page, limit } = req.query as unknown as { page:number; limit: number};
    const data = await walletService.listMyTransactions(req.user!.id, page, limit);
    res.json({ success: true, data });
});