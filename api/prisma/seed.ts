import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';


const prisma = new PrismaClient();

await prisma.wallet.upsert({
    where: { systemKey: 'PAYSTACK_CLEARING' },
    update: {},
    create: { type: 'SYSTEM', systemKey: 'PAYSTACK_CLEARING'},
});

await prisma.user.upsert({
    where: { email: 'admin@ajopay.ng' },
    update: {},
    create: {
       email: 'admin@ajopay.ng',
       name: 'Platform Admin',
       passwordHash: await bcrypt.hash('Admin1234!', 12),
       role: 'ADMIN',
       kycTier: 3,
       wallet: { create: { type: 'USER' } },
    },
});

console.log('Seed complete');
await prisma.$disconnect();