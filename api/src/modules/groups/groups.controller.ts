import { asyncHandler } from '../../lib/asyncHandler.js';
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
    const data = await groupService.getGroupDetails(req.params.id);
    res.json({ success: true, data });
});

export const joinGroupController = asyncHandler(async (req, res) => {
    const data = await groupService.joinGroup(req.user!.id, req.params.id);
    res.status(201).json({ success: true, data });
});

export const startGroupController = asyncHandler(async (req, res) => {
    const data = await groupService.startGroup(req.params.id);
    res.json({ success: true, data });
});