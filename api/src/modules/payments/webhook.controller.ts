import { Prisma } from "@prisma/client";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { processChargeSuccess, type PaystackEvent } from "./webhook.service.js";


export const paystackWebhookController = asyncHandler(async (req, res) => {
    const event = JSON.parse((req.body as Buffer).toString('utf8')) as PaystackEvent;

    if (event.event ! == 'charge.succes') {
        res.sendStatus(200);
        return;
    }
    try {
        await processChargeSuccess(event);
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'){
            res.sendStatus(200);
            return;
        }
        throw err;
    }
    res.sendStatus(200);
});