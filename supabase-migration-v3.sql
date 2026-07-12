-- Run this in Supabase SQL Editor. Adds: the "pending" tenant status
-- (for self-registered businesses awaiting approval), employee logins
-- (BusinessUser), and manual billing (ManualCharge). Nothing existing
-- is dropped or altered destructively.

-- 1. Add "pending" as a valid tenant status
ALTER TYPE "BusinessStatus" ADD VALUE 'pending';

-- 2. New enum types for the client portal
CREATE TYPE "BusinessUserRole" AS ENUM ('owner', 'field_employee', 'store_employee');
CREATE TYPE "BusinessUserStatus" AS ENUM ('active', 'suspended');
CREATE TYPE "ChargeStatus" AS ENUM ('pending', 'paid');

-- 3. Business-side logins: the owner (from registration) and any
--    field/store employees they add.
CREATE TABLE "BusinessUser" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "BusinessUserRole" NOT NULL DEFAULT 'field_employee',
  "status" "BusinessUserStatus" NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BusinessUser_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BusinessUser_businessId_fkey" FOREIGN KEY ("businessId")
    REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "BusinessUser_email_key" ON "BusinessUser"("email");
CREATE INDEX "BusinessUser_businessId_idx" ON "BusinessUser"("businessId");

-- 4. Manual billing log (no payment gateway - admin raises and marks
--    charges by hand).
CREATE TABLE "ManualCharge" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "note" TEXT NOT NULL,
  "status" "ChargeStatus" NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ManualCharge_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ManualCharge_businessId_fkey" FOREIGN KEY ("businessId")
    REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ManualCharge_businessId_idx" ON "ManualCharge"("businessId");
