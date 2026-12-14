import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../lib/errors.js";


export const validate = 
    (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body'): RequestHandler =>
    (req, _res, next) => {
        const result = schema.safeParse(req[source]);
        if (!result.success) {
            return next(new AppError (400, 'Validation failed', result.error.flatten().filedErroes));
        }
        req[source] = result.data;
        next();
    };