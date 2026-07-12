import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession, requireOwner } from "@/lib/portalGuard";

export async function GET() {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can view billing." }, { status: 403 });
  }

  const charges = await prisma.manualCharge.findMany({
    where: { businessId: auth.session.businessId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ charges });
}
