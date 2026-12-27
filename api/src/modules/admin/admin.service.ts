import { prisma } from '../../lib/prisma.js';
import { verifyWalletBalance } from '../wallet/ledger.service.js';
import { audit } from '../audit/audit.service.js';
export const listFlags = (status?: 'OPEN' | 'REVIEWED' | 'DISMISSED') =>
 prisma.riskFlag.findMany({
 where: status ? { status } : {},
 include: { user: { select: { id: true, name: true, email: true } } },
 orderBy: { createdAt: 'desc' },
 take: 100,
 });
export async function reviewFlag(adminId: string, flagId: string, status: 'REVIEWED' | 'DISMISSED') {
 const flag = await prisma.riskFlag.update({ where: { id: flagId }, data: { status } });
 await audit(adminId, 'FLAG_' + status, 'RiskFlag', flagId);
 return flag;
}
export const listAllTransactions = (page: number, limit: number) =>
 prisma.journalEntry.findMany({
 include: { lines: true },
 orderBy: { createdAt: 'desc' },
 skip: (page - 1) * limit,
 take: limit,
 });
export const reconcileWallet = (walletId: string) => verifyWalletBalance(walletId);