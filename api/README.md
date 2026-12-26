
# AjoPay

A backend API for **Ajo** (rotating savings). Members of a group contribute a fixed amount each cycle, and one member receives the whole pot until everyone has had a turn.

> **Status:** in active development. The API is being built first; the frontend and admin routes are not ready yet.

## Features

- **Authentication:** register, log in, refresh tokens (JWT), passwords hashed with bcrypt
- **Wallets and double-entry ledger:** every money movement is recorded as lines that sum to zero, stored in kobo
- **Paystack funding:** signature-verified webhooks, processed once even if delivered twice
- **Savings groups:** create, join and start, with an optional minimum trust score
- **Cycles:** contributions, payouts in member order, and automatic group completion
- **Trust score (0–100):** rises for on-time contributions and falls for late ones
- **Risk checks:** tier limits, transaction velocity limit and large-amount flags
- **Background jobs:** BullMQ with Redis *(testing in progress)*

## Tech stack

Node.js · TypeScript · Express · PostgreSQL (Neon) · Prisma · Zod · BullMQ · Redis · Paystack (test mode)

## Getting started

You need Node.js, a PostgreSQL database, Redis and a Paystack test account.

```bash
git clone https://github.com/animasaunfarouk0-prog/ajopay.git
cd ajopay/api
npm install
```

Create `api/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DBNAME"
JWT_ACCESS_SECRET="at-least-16-characters"
JWT_REFRESH_SECRET="a-different-16-plus-characters"
PAYSTACK_SECRET_KEY="sk_test_your_key"
CLIENT_URL="http://localhost:5173"
PORT=4000
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Then set up the database and start Redis:

```bash
npx prisma generate
npm run db:migrate
npm run db:seed
docker run -d --name ajo-redis -p 6379:6379 redis:7
```

Run the API and the worker in separate terminals:

```bash
npm run dev
npm run worker
```

Check `http://localhost:4000/health`.

## API

All routes except register, login, refresh and the webhook need `Authorization: Bearer <accessToken>`.

| Method | Route                          | Purpose                            |
| ------ | ------------------------------ | ---------------------------------- |
| POST   | `/api/auth/register`         | Create an account                  |
| POST   | `/api/auth/login`            | Log in                             |
| POST   | `/api/auth/refresh`          | Get new tokens                     |
| GET    | `/api/auth/me`               | Current user                       |
| GET    | `/api/wallet`                | Wallet balance                     |
| GET    | `/api/wallet/transactions`   | Transaction history                |
| POST   | `/api/payments/fund`         | Start a Paystack payment           |
| POST   | `/api/webhooks/paystack`     | Paystack webhook                   |
| POST   | `/api/groups`                | Create a group                     |
| GET    | `/api/groups`                | List groups                        |
| GET    | `/api/groups/:id`            | Group details                      |
| POST   | `/api/groups/:id/join`       | Join a group                       |
| POST   | `/api/groups/:id/start`      | Start a group (admin only)         |
| POST   | `/api/cycles/:id/contribute` | Contribute to a cycle              |
| POST   | `/api/cycles/:id/payout`     | Pay out a cycle (group admin only) |

## Testing the webhook locally

With the API running, send a signed test event (amount in kobo, matching the pending payment):

```bash
npx tsx scripts/fakeWebhook.ts <payment-reference> <amount>
```

## Design decisions

- Money is stored as integers (kobo) to avoid rounding errors.
- Unique transfer references stop the same money moving twice.
- The webhook route is mounted before the JSON parser, because signature checks need the raw body.

## Author

[Farouk Animasaun](https://www.linkedin.com/in/farouk-animasaun-80960b306/)
