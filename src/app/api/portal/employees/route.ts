import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requirePortalSession, requireOwner } from "@/lib/portalGuard";

export async function GET() {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can view employees." }, { status: 403 });
  }

  const employees = await prisma.businessUser.findMany({
    where: { businessId: auth.session.businessId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ employees });
}

export async function POST(request: Request) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  if (!requireOwner(auth.session)) {
    return NextResponse.json({ error: "Only the business owner can add employees." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role === "store_employee" ? "store_employee" : "field_employee";

  if (!name || !email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Name, email, and a password of at least 8 characters are required." },
      { status: 400 }
    );
  }

  const existing = await prisma.businessUser.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const employee = await prisma.businessUser.create({
    data: {
      businessId: auth.session.businessId,
      name,
      email,
      passwordHash,
      role,
      status: "active",
    },
  });

  return NextResponse.json({ employee }, { status: 201 });
}
