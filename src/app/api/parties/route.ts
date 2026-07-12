import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parties = await prisma.party.findMany({
    orderBy: { createdAt: "desc" },
    include: { business: { select: { name: true } }, ledgerEntries: true },
  });

  // Derive each party's running balance from its ledger entries rather
  // than storing it - it can never drift out of sync this way.
  const withBalance = parties.map((p) => {
    const balance = p.ledgerEntries.reduce((sum, entry) => {
      const amount = Number(entry.amount);
      return entry.type === "credit" ? sum + amount : sum - amount;
    }, 0);
    const { ledgerEntries, ...rest } = p;
    return { ...rest, balance };
  });

  return NextResponse.json({ parties: withBalance });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const businessId = typeof body?.businessId === "string" ? body.businessId : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() || null : null;
  const phone = typeof body?.phone === "string" ? body.phone.trim() || null : null;
  const type = body?.type === "vendor" ? "vendor" : "customer";

  if (!businessId || !name) {
    return NextResponse.json(
      { error: "A tenant and party name are required." },
      { status: 400 }
    );
  }

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) {
    return NextResponse.json({ error: "That tenant does not exist." }, { status: 404 });
  }

  const party = await prisma.party.create({
    data: { businessId, name, email, phone, type },
  });

  return NextResponse.json({ party }, { status: 201 });
}
