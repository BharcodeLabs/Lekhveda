import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

export async function GET() {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const parties = await prisma.party.findMany({
    where: { businessId: auth.session.businessId },
    orderBy: { createdAt: "desc" },
    include: { ledgerEntries: true },
  });

  const withBalance = parties.map((p) => {
    const balance = p.ledgerEntries.reduce((sum, e) => {
      const amt = Number(e.amount);
      return e.type === "credit" ? sum + amt : sum - amt;
    }, 0);
    const { ledgerEntries, ...rest } = p;
    return { ...rest, balance };
  });

  return NextResponse.json({ parties: withBalance });
}

export async function POST(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() || null : null;
  const phone = typeof body?.phone === "string" ? body.phone.trim() || null : null;
  const type = body?.type === "vendor" ? "vendor" : "customer";

  if (!name) {
    return NextResponse.json({ error: "Party name is required." }, { status: 400 });
  }

  // businessId always comes from the session, never from the request body -
  // this is what makes cross-tenant writes impossible for portal users.
  const party = await prisma.party.create({
    data: { businessId: auth.session.businessId, name, email, phone, type },
  });

  return NextResponse.json({ party }, { status: 201 });
}
