import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession, requireOwner } from "@/lib/portalGuard";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can manage the product catalog." }, { status: 403 });
  }

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product || product.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const data: { name?: string; price?: number; stock?: number; barcode?: string | null } = {};

  if (typeof body?.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (body?.price !== undefined) {
    const price = Number(body.price);
    if (!price || price <= 0) {
      return NextResponse.json({ error: "Price must be positive." }, { status: 400 });
    }
    data.price = price;
  }
  if (body?.stock !== undefined) data.stock = Number(body.stock);
  if (body?.barcode !== undefined) {
    data.barcode = typeof body.barcode === "string" ? body.barcode.trim() || null : null;
  }

  const updated = await prisma.product.update({ where: { id: params.id }, data });
  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can manage the product catalog." }, { status: 403 });
  }

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product || product.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  await prisma.product.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
