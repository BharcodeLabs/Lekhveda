import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tenants = await prisma.business.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { parties: true, orders: true } } },
  });

  return NextResponse.json({ tenants });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const ownerEmail = typeof body?.ownerEmail === "string" ? body.ownerEmail.trim() : "";
  const subscriptionTier = ["starter", "growth", "enterprise"].includes(body?.subscriptionTier)
    ? body.subscriptionTier
    : "starter";
  const architectureType = ["digital", "wholesale", "hybrid"].includes(body?.architectureType)
    ? body.architectureType
    : "digital";

  if (!name || !ownerEmail) {
    return NextResponse.json(
      { error: "Tenant name and owner contact are required." },
      { status: 400 }
    );
  }

  // A single Prisma create is already atomic at the statement level;
  // wrapped in $transaction as the pattern to extend once provisioning
  // involves multiple related writes (default ledger accounts, etc).
  const tenant = await prisma.$transaction(async (tx) => {
    return tx.business.create({
      data: { name, ownerEmail, subscriptionTier, architectureType, status: "trial" },
    });
  });

  return NextResponse.json({ tenant }, { status: 201 });
}
