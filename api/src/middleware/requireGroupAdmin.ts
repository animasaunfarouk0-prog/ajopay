import type { RequestHandler } from "express";
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';
import { asyncHandler } from '../lib/asyncHandler.js'

export const requireGroupAdmin: RequestHandler = asyncHandler(async (req, _res, next) => {
    const group = await prisma.group.findUnique({ where: { id: req.params.id} });
    if (!group) throw new AppError(404, 'Group not found');
    if (group.adminId !== req.user!.id) throw new AppError(403, 'Only the group admin can do this');
    next();
});
