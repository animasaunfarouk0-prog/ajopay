import type { ErrorRequestHandler } from 'express';
import { AppError } from '../lib/errors.js';


export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof AppError) {
       res.status(err.statusCode).json({ success: false, message: err.message, details: err.details});
       return;
    }
    console.error(err);
    res.status(500).json({ success: false, message: 'Something went wrong'});
};
