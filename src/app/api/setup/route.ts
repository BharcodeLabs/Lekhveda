import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

// One-time bootstrap route. It refuses to run once a SystemAdmin already
// exists, and it requires SETUP_SECRET (an env var only you know) as a
// second gate so a stranger who finds this URL before you use it can't
// create their own admin account on your database.
export async function POST(request: Request) {
  const existingCount = await prisma.systemAdmin.count();
  if (existingCount > 0) {
    return NextResponse.json(
      { error: "Setup already completed. This route is now locked." },
      { status: 403 }
    );
  }

  const setupSecret = process.env.SETUP_SECRET;
  if (!setupSecret) {
    return NextResponse.json(
      { error: "SETUP_SECRET is not set on the server." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const key = typeof body?.key === "string" ? body.key : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "Super Admin";
  const password = typeof body?.password === "string" ? body.password : "";

  if (key !== setupSecret) {
    return NextResponse.json({ error: "Incorrect setup key." }, { status: 401 });
  }

  if (!email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Email and a password of at least 8 characters are required." },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.systemAdmin.create({
    data: { name, email, passwordHash, role: "super_admin", status: "active" },
  });

  return NextResponse.json({ ok: true });
}
