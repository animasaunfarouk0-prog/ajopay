-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lockPinAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockPinHash" TEXT,
ADD COLUMN     "lockPinLockedUntil" TIMESTAMP(3);
