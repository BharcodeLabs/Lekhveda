-- FRESH INSTALL ONLY. If you already ran an earlier version of this file
-- and have data in Supabase, use the numbered migration scripts instead
-- (supabase-migration-v2.sql, then supabase-migration-v3.sql) - this
-- script assumes an empty database and will error on tables that exist.

CREATE TYPE "AdminRole" AS ENUM ('super_admin', 'support_staff');
CREATE TYPE "AdminStatus" AS ENUM ('active', 'suspended');
CREATE TYPE "SubscriptionTier" AS ENUM ('starter', 'growth', 'enterprise');
CREATE TYPE "BusinessStatus" AS ENUM ('pending', 'trial', 'active', 'suspended');
CREATE TYPE "ArchitectureType" AS ENUM ('digital', 'wholesale', 'hybrid');
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'fulfilled', 'cancelled');
CREATE TYPE "LedgerEntryType" AS ENUM ('debit', 'credit');
CREATE TYPE "BusinessUserRole" AS ENUM ('owner', 'field_employee', 'store_employee');
CREATE TYPE "BusinessUserStatus" AS ENUM ('active', 'suspended');
CREATE TYPE "ChargeStatus" AS ENUM ('pending', 'paid');

CREATE TABLE "SystemAdmin" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'support_staff',
  "status" "AdminStatus" NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SystemAdmin_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SystemAdmin_email_key" ON "SystemAdmin"("email");

CREATE TABLE "Business" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "ownerEmail" TEXT NOT NULL,
  "subscriptionTier" "SubscriptionTier" NOT NULL DEFAULT 'starter',
  "architectureType" "ArchitectureType" NOT NULL DEFAULT 'digital',
  "status" "BusinessStatus" NOT NULL DEFAULT 'trial',
  "customDomain" TEXT,
  "logoUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Business_status_idx" ON "Business"("status");

CREATE TABLE "Party" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT,
  "phone" TEXT,
  "type" TEXT NOT NULL DEFAULT 'customer',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Party_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Party_businessId_fkey" FOREIGN KEY ("businessId")
    REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Party_businessId_idx" ON "Party"("businessId");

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

CREATE TABLE "Product" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "barcode" TEXT,
  "price" DECIMAL(14,2) NOT NULL,
  "stock" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Product_businessId_fkey" FOREIGN KEY ("businessId")
    REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Product_businessId_idx" ON "Product"("businessId");
CREATE INDEX "Product_businessId_barcode_idx" ON "Product"("businessId", "barcode");

CREATE TABLE "OrderItem" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "productId" TEXT,
  "name" TEXT NOT NULL,
  "price" DECIMAL(14,2) NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "lineTotal" DECIMAL(14,2) NOT NULL,
  CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId")
    REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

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
