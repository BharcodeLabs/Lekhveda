import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createPortalSession } from "@/lib/portalAuth";

// Public self-serve registration: creates the Business (status "pending"
// until an admin approves it) and its first BusinessUser (role "owner")
// in one transaction, then logs the owner straight in so they can see
// their pending-approval screen immediately.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const businessName = typeof body?.businessName === "string" ? body.businessName.trim() : "";
  const ownerName = typeof body?.ownerName === "string" ? body.ownerName.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!businessName || !ownerName || !email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "All fields are required, and password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const existing = await prisma.businessUser.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with that email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const { business, user } = await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: {
        name: businessName,
        ownerEmail: email,
        status: "pending",
      },
    });
    const user = await tx.businessUser.create({
      data: {
        businessId: business.id,
        name: ownerName,
        email,
        passwordHash,
        role: "owner",
        status: "active",
      },
    });
    return { business, user };
  });

  await createPortalSession({
    userId: user.id,
    businessId: business.id,
    name: user.name,
    role: "owner",
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
