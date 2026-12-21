import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import jwt from 'jsonwebtoken';
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";


export const authenticate: RequestHandler = (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer')) return next(new AppError(401, 'Missing token'));
    try {
        const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET) as {
            sub: string;
            role: Role;
        };
        req.user = { id: payload.sub, role: payload.role };
        next();
    }   catch {
        next(new AppError(401, 'Invalid or expired token'));
    }
};

export const requireRole = 
    (...roles: Role[]): RequestHandler =>
    (req, _res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return next(new AppError(403, 'You do not have permission to do this'));
        }
        next();
    };
