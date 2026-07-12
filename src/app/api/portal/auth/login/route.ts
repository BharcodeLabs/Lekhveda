import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createPortalSession } from "@/lib/portalAuth";

const INVALID = "Invalid email or password.";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: INVALID }, { status: 400 });
  }

  const user = await prisma.businessUser.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  if (user.status === "suspended") {
    return NextResponse.json(
      { error: "This account has been suspended. Contact your business owner." },
      { status: 403 }
    );
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  await createPortalSession({
    userId: user.id,
    businessId: user.businessId,
    name: user.name,
    role: user.role,
  });

  return NextResponse.json({ ok: true });
}
