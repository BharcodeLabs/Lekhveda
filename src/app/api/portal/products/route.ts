import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession, requireOwner } from "@/lib/portalGuard";

export async function GET() {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const products = await prisma.product.findMany({
    where: { businessId: auth.session.businessId },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can manage the product catalog." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const barcode = typeof body?.barcode === "string" ? body.barcode.trim() || null : null;
  const price = Number(body?.price);
  const stock = Number.isFinite(Number(body?.stock)) ? Number(body.stock) : 0;

  if (!name || !price || price <= 0) {
    return NextResponse.json({ error: "Name and a positive price are required." }, { status: 400 });
  }

  if (barcode) {
    const existing = await prisma.product.findFirst({
      where: { businessId: auth.session.businessId, barcode },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A product with that barcode already exists." },
        { status: 409 }
      );
    }
  }

  const product = await prisma.product.create({
    data: { businessId: auth.session.businessId, name, barcode, price, stock },
  });

  return NextResponse.json({ product }, { status: 201 });
}
