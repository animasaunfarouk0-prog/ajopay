import 'dotenv/config';
import crypto from 'node:crypto';


const [reference, amount, eventId] = process.argv.slice(2);
const body = JSON.stringify({
  event: 'charge.success',
  data: { id: Number(eventId ?? Date.now()), reference, amount: Number(amount) },
});


const signature = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!)
  .update(body).digest('hex');

const res = await fetch('http://localhost:4000/api/webhooks/paystack', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature },
  body,
});
console.log('Response status:', res.status, await res.text());