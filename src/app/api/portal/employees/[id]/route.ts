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
    return NextResponse.json({ error: "Only the business owner can manage employees." }, { status: 403 });
  }

  const employee = await prisma.businessUser.findUnique({ where: { id: params.id } });
  if (!employee || employee.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Employee not found." }, { status: 404 });
  }
  if (employee.role === "owner") {
    return NextResponse.json({ error: "The owner account can't be modified here." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!["active", "suspended"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const updated = await prisma.businessUser.update({
    where: { id: params.id },
    data: { status },
  });

  return NextResponse.json({ employee: updated });
}
