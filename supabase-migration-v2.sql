-- Run this in Supabase SQL Editor. Your existing "Business" and "Customer"
-- data is preserved — this only ADDS the new structure (Parties & Ledger,
-- Global Orders, and the Architecture Type tag on tenants).

-- 1. New enum types
CREATE TYPE "ArchitectureType" AS ENUM ('digital', 'wholesale', 'hybrid');
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'fulfilled', 'cancelled');
CREATE TYPE "LedgerEntryType" AS ENUM ('debit', 'credit');

-- 2. Tag every existing tenant as "digital" by default (edit later in the UI)
ALTER TABLE "Business" ADD COLUMN "architectureType" "ArchitectureType" NOT NULL DEFAULT 'digital';

-- 3. Rename Customer -> Party, and add the new "type" column (customer/vendor)
ALTER TABLE "Customer" RENAME TO "Party";
ALTER TABLE "Party" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'customer';

-- 4. New table: LedgerEntry (debit/credit history per party)
CREATE TABLE "LedgerEntry" (
  "id" TEXT NOT NULL,
  "partyId" TEXT NOT NULL,
  "type" "LedgerEntryType" NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LedgerEntry_partyId_fkey" FOREIGN KEY ("partyId")
    REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "LedgerEntry_partyId_idx" ON "LedgerEntry"("partyId");

-- 5. New table: Order (Global Orders module)
CREATE TABLE "Order" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "partyId" TEXT,
  "orderNumber" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Order_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Order_businessId_fkey" FOREIGN KEY ("businessId")
    REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Order_partyId_fkey" FOREIGN KEY ("partyId")
    REFERENCES "Party"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "Order_businessId_idx" ON "Order"("businessId");
CREATE INDEX "Order_partyId_idx" ON "Order"("partyId");
