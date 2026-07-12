import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

// Barcode lookup for the POS scanner - returns one product or 404.
export async function GET(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const barcode = searchParams.get("barcode")?.trim();
  if (!barcode) {
    return NextResponse.json({ error: "barcode query param is required." }, { status: 400 });
  }

  const product = await prisma.product.findFirst({
    where: { businessId: auth.session.businessId, barcode },
  });

  if (!product) {
    return NextResponse.json({ error: "No product found for that barcode." }, { status: 404 });
  }

  return NextResponse.json({ product });
}
