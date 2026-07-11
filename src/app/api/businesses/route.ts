import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { customers: true } } },
  });

  return NextResponse.json({ businesses });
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

  if (!name || !ownerEmail) {
    return NextResponse.json(
      { error: "Business name and owner email are required." },
      { status: 400 }
    );
  }

  // A single Prisma create is already atomic at the statement level;
  // wrapped in $transaction here as the pattern to extend once this
  // provisioning step involves multiple related writes (e.g. default
  // ledger accounts, welcome invoice templates, etc).
  const business = await prisma.$transaction(async (tx) => {
    return tx.business.create({
      data: { name, ownerEmail, subscriptionTier, status: "trial" },
    });
  });

  return NextResponse.json({ business }, { status: 201 });
}
