import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

async function assertOwnParty(businessId: string, partyId: string) {
  const party = await prisma.party.findUnique({ where: { id: partyId } });
  return party && party.businessId === businessId ? party : null;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const party = await assertOwnParty(auth.session.businessId, params.id);
  if (!party) {
    return NextResponse.json({ error: "Party not found." }, { status: 404 });
  }

  const entries = await prisma.ledgerEntry.findMany({
    where: { partyId: params.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ entries });
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const party = await assertOwnParty(auth.session.businessId, params.id);
  if (!party) {
    return NextResponse.json({ error: "Party not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const type = body?.type === "debit" ? "debit" : body?.type === "credit" ? "credit" : null;
  const amount = Number(body?.amount);
  const description = typeof body?.description === "string" ? body.description.trim() : "";

  if (!type || !amount || amount <= 0 || !description) {
    return NextResponse.json(
      { error: "A type (debit/credit), positive amount, and description are required." },
      { status: 400 }
    );
  }

  const entry = await prisma.ledgerEntry.create({
    data: { partyId: params.id, type, amount, description },
  });

  return NextResponse.json({ entry }, { status: 201 });
}
