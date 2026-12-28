import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { processChargeSuccess, type PaystackEvent } from './webhook.service.js';

export const paystackWebhookController = asyncHandler(async (req, res) => {
  const event = JSON.parse((req.body as Buffer).toString('utf8')) as PaystackEvent;

  if (event.event === 'charge.failed') {
    await prisma.payment.updateMany({
      where: { reference: event.data.reference, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
    res.sendStatus(200);
    return;
  }

  // Ignore every event type except successful charges, but still answer 200.
  if (event.event !== 'charge.success') {
    res.sendStatus(200);
    return;
  }

  try {
    await processChargeSuccess(event);
  } catch (err) {
    // P2002 = a unique rule was hit, which means this event was already processed.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      res.sendStatus(200);
      return;
    }
    throw err;    // a real failure: respond 500 so Paystack retries
  }
  res.sendStatus(200);
});
