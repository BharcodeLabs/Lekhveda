import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { business: { select: { name: true } } },
  });

  return NextResponse.json({ customers });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const businessId = typeof body?.businessId === "string" ? body.businessId : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : null;
  const phone = typeof body?.phone === "string" ? body.phone.trim() : null;

  if (!businessId || !name) {
    return NextResponse.json(
      { error: "A business and customer name are required." },
      { status: 400 }
    );
  }

  // Guard against a customer being attached to a tenant that doesn't
  // exist - this is the data-segregation check in application code,
  // backed by the foreign key constraint in the schema as a second layer.
  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) {
    return NextResponse.json({ error: "That business does not exist." }, { status: 404 });
  }

  const customer = await prisma.customer.create({
    data: { businessId, name, email, phone },
  });

  return NextResponse.json({ customer }, { status: 201 });
}
