import crypto from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../../config/env.js'


export const verifyPaystackSignature: RequestHandler = ( req, res, next) => {
    const signature = req.headers['x-paystack-signature'];
    if (typeof signature !== 'string')  {
        res.sendStatus(401);
        return;
    }


    const expected = crypto 
        .createHmac('sha512', env.PAYSTACK_SECRET_KEY)
        .update(req.body as Buffer)
        .digest('hex');

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);


    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.sendStatus(401);
        return;
    }
    next();
};