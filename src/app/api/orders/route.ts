import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { business: { select: { name: true } }, party: { select: { name: true } } },
  });

  return NextResponse.json({ orders });
}

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LKV-${stamp}-${rand}`;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const businessId = typeof body?.businessId === "string" ? body.businessId : "";
  const partyId = typeof body?.partyId === "string" && body.partyId ? body.partyId : null;
  const amount = Number(body?.amount);

  if (!businessId || !amount || amount <= 0) {
    return NextResponse.json(
      { error: "A tenant and a positive amount are required." },
      { status: 400 }
    );
  }

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) {
    return NextResponse.json({ error: "That tenant does not exist." }, { status: 404 });
  }

  if (partyId) {
    const party = await prisma.party.findUnique({ where: { id: partyId } });
    if (!party || party.businessId !== businessId) {
      return NextResponse.json(
        { error: "That party doesn't belong to the selected tenant." },
        { status: 400 }
      );
    }
  }

  const order = await prisma.$transaction(async (tx) => {
    return tx.order.create({
      data: {
        businessId,
        partyId,
        amount,
        orderNumber: generateOrderNumber(),
        status: "pending",
      },
    });
  });

  return NextResponse.json({ order }, { status: 201 });
}
