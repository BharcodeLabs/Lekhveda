import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string; chargeId: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const charge = await prisma.manualCharge.findUnique({ where: { id: params.chargeId } });
  if (!charge || charge.businessId !== params.id) {
    return NextResponse.json({ error: "Charge not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!["pending", "paid"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const updated = await prisma.manualCharge.update({
    where: { id: params.chargeId },
    data: { status },
  });

  return NextResponse.json({ charge: updated });
}
