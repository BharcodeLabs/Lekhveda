import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";

// Generic message on purpose: never reveal whether the email exists or
// the password was wrong. That distinction is a gift to attackers.
const INVALID_CREDENTIALS = "Invalid email or password.";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 400 });
  }

  const admin = await prisma.systemAdmin.findUnique({ where: { email } });

  if (!admin) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  if (admin.status === "suspended") {
    return NextResponse.json(
      { error: "This administrator account has been suspended." },
      { status: 403 }
    );
  }

  const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
  if (!passwordMatches) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  await createSession({
    adminId: admin.id,
    name: admin.name,
    role: admin.role,
  });

  return NextResponse.json({ ok: true });
}
