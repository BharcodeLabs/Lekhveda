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
    include: { party: { select: { name: true } }, items: true },
  });

  return NextResponse.json({ orders });
}

type CartItem = {
  productId?: string | null;
  name: string;
  price: number;
  quantity: number;
};

export async function POST(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const partyId = typeof body?.partyId === "string" && body.partyId ? body.partyId : null;
  const fulfillNow = body?.fulfillNow === true;
  const items: CartItem[] = Array.isArray(body?.items) ? body.items : [];

  if (partyId) {
    const party = await prisma.party.findUnique({ where: { id: partyId } });
    if (!party || party.businessId !== auth.session.businessId) {
      return NextResponse.json({ error: "That party doesn't belong to your business." }, { status: 400 });
    }
  }

  // Two shapes supported:
  // 1. A cart of line items (from the POS) - `items: [{ productId?, name, price, quantity }]`
  // 2. A flat amount (from the plain Orders form) - `amount: number`
  let lineItems: CartItem[] = [];
  let amount = 0;

  if (items.length > 0) {
    for (const raw of items) {
      const name = typeof raw?.name === "string" ? raw.name.trim() : "";
      const price = Number(raw?.price);
      const quantity = Math.max(1, Math.floor(Number(raw?.quantity) || 1));
      if (!name || !price || price <= 0) {
        return NextResponse.json({ error: "Every item needs a name and a positive price." }, { status: 400 });
      }
      lineItems.push({ productId: raw?.productId ?? null, name, price, quantity });
      amount += price * quantity;
    }
  } else {
    amount = Number(body?.amount);
    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "A positive amount or a cart of items is required." }, { status: 400 });
    }
  }

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        businessId: auth.session.businessId,
        partyId,
        amount,
        orderNumber: generateOrderNumber(),
        status: fulfillNow ? "fulfilled" : "pending",
      },
    });

    if (lineItems.length > 0) {
      await tx.orderItem.createMany({
        data: lineItems.map((li) => ({
          orderId: created.id,
          productId: li.productId ?? null,
          name: li.name,
          price: li.price,
          quantity: li.quantity,
          lineTotal: li.price * li.quantity,
        })),
      });

      // Decrement stock for catalog products in the cart. Allowed to go
      // negative (oversold) rather than blocking the sale - a POS should
      // never refuse a completed transaction over a stock mismatch.
      for (const li of lineItems) {
        if (li.productId) {
          await tx.product.update({
            where: { id: li.productId },
            data: { stock: { decrement: li.quantity } },
          });
        }
      }
    }

    return created;
  });

  return NextResponse.json({ order }, { status: 201 });
}
