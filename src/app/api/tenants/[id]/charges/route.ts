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

  const charges = await prisma.manualCharge.findMany({
    where: { businessId: params.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ charges });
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
  const amount = Number(body?.amount);
  const note = typeof body?.note === "string" ? body.note.trim() : "";

  if (!amount || amount <= 0 || !note) {
    return NextResponse.json(
      { error: "A positive amount and a note are required." },
      { status: 400 }
    );
  }

  const business = await prisma.business.findUnique({ where: { id: params.id } });
  if (!business) {
    return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
  }

  const charge = await prisma.manualCharge.create({
    data: { businessId: params.id, amount, note, status: "pending" },
  });

  return NextResponse.json({ charge }, { status: 201 });
}
