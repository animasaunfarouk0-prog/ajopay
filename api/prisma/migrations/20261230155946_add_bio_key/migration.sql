-- CreateTable
CREATE TABLE "BioKey" (
    "userId" TEXT NOT NULL,
    "credentialId" TEXT,
    "publicKey" BYTEA,
    "counter" INTEGER NOT NULL DEFAULT 0,
    "challenge" TEXT,
    "tokenHash" TEXT,
    "tokenExpires" TIMESTAMP(3),

    CONSTRAINT "BioKey_pkey" PRIMARY KEY ("userId")
);
