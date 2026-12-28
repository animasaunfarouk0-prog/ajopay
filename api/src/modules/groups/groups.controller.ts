import { AppError } from '../../lib/errors.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { prisma } from '../../lib/prisma.js';
import z from 'zod';
import * as groupService from './groups.service.js';


export const createGroupController = asyncHandler(async (req, res) => {
    const data = await groupService.createGroup(req.user!.id, req.body);
    res.status(201).json({ success: true, data });
});

export const listGroupsController = asyncHandler(async (_req, res) => {
    const data = await groupService.listOpenGroups();
    res.json({ success: true, data });
});

export const getGroupController = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const data = await groupService.getGroupDetails(id);
  const group = await prisma.group.findUniqueOrThrow({ where: { id } });
  const member = await prisma.groupMember.findUnique({
  where: { groupId_userId: { groupId: id, userId: req.user!.id } },
  });
  if (!member) {
    res.json({ success: true, data: { ...data, joinCode: null, members: [] , currentCycle: null } });
    return;
  }
  res.json({ success: true, data: { ...data, joinCode: group.adminId === req.user!.id ? group.joinCode : null } });
});

export const joinGroupController = asyncHandler(async (req, res) => {
    const data = await groupService.joinGroup(req.user!.id, req.params.id);
    res.status(201).json({ success: true, data });
});

export const startGroupController = asyncHandler(async (req, res) => {
    const data = await groupService.startGroup(req.params.id);
    res.json({ success: true, data });
});

export const myGroupsController = asyncHandler(async (req, res) => {
  const data = await groupService.listMyGroups(req.user!.id);
  res.json({ success: true, data });
});


export const listRequestsController = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await groupService.listRequests(String(req.params.id)) });
});

export const decideRequestController = asyncHandler(async (req, res) => {
  const { id, userId, decision } = req.params;
  await groupService.decideRequest(String(id), String(userId), decision === 'approve');
  res.json({ success: true, data: null });
});

export const myRequestController = asyncHandler(async (req, res) => {
  const data = await prisma.joinRequest.findUnique({
    where: { groupId_userId: { groupId: String(req.params.id), userId: req.user!.id } },
  });
  res.json({ success: true, data });
});


export const joinByCodeController = asyncHandler(async (req, res) => {
  const group = await prisma.group.findUnique({ where: { joinCode: String(req.body.code) } });
  if (!group) throw new AppError(404, 'No group has that code');
  await groupService.joinGroup(req.user!.id, group.id);
  res.json({ success: true, data: { id: group.id } });
});

export const orderController = asyncHandler(async (req, res) => {
  const { userIds } = z.object({ userIds: z.array(z.string().uuid()) }).parse(req.body);
  await groupService.setOrder(String(req.params.id), userIds);
  res.json({ success: true, data: null });
});