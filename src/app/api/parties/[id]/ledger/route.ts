import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const party = await prisma.party.findUnique({ where: { id: params.id } });
  if (!party) {
    return NextResponse.json({ error: "Party not found." }, { status: 404 });
  }

  // A single insert is already atomic; this stays a $transaction so it's
  // the right place to add a mirrored double-entry line later without
  // risking a partial write.
  const entry = await prisma.$transaction(async (tx) => {
    return tx.ledgerEntry.create({
      data: { partyId: params.id, type, amount, description },
    });
  });

  return NextResponse.json({ entry }, { status: 201 });
}
