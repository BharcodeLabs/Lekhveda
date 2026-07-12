import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true, party: { select: { name: true } }, business: { select: { name: true } } },
  });

  if (!order || order.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const order = await prisma.order.findUnique({ where: { id: params.id } });
  if (!order || order.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!["pending", "fulfilled", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const updated = await prisma.order.update({ where: { id: params.id }, data: { status } });
  return NextResponse.json({ order: updated });
}
