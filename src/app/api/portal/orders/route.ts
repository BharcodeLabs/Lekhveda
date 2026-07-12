import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LKV-${stamp}-${rand}`;
}

export async function GET() {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const orders = await prisma.order.findMany({
    where: { businessId: auth.session.businessId },
    orderBy: { createdAt: "desc" },
    include: { party: { select: { name: true } } },
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const partyId = typeof body?.partyId === "string" && body.partyId ? body.partyId : null;
  const amount = Number(body?.amount);
  // POS checkouts pass fulfillNow=true to create an already-fulfilled
  // order in one step, matching a real point-of-sale flow.
  const fulfillNow = body?.fulfillNow === true;

  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "A positive amount is required." }, { status: 400 });
  }

  if (partyId) {
    const party = await prisma.party.findUnique({ where: { id: partyId } });
    if (!party || party.businessId !== auth.session.businessId) {
      return NextResponse.json({ error: "That party doesn't belong to your business." }, { status: 400 });
    }
  }

  const order = await prisma.order.create({
    data: {
      businessId: auth.session.businessId,
      partyId,
      amount,
      orderNumber: generateOrderNumber(),
      status: fulfillNow ? "fulfilled" : "pending",
    },
  });

  return NextResponse.json({ order }, { status: 201 });
}
