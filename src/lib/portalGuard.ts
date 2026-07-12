import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPortalSession, type PortalSessionPayload } from "@/lib/portalAuth";

// Every portal API route calls this first. It re-checks the business's
// current status from the database (not just what's in the JWT), so a
// business suspended mid-session is blocked immediately, not just at
// next login.
export async function requirePortalSession(): Promise<
  | { ok: true; session: PortalSessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getPortalSession();
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const business = await prisma.business.findUnique({ where: { id: session.businessId } });
  if (!business || business.status === "suspended") {
    return {
      ok: false,
      response: NextResponse.json({ error: "This business account is not active." }, { status: 403 }),
    };
  }

  return { ok: true, session };
}

export function requireOwner(session: PortalSessionPayload) {
  return session.role === "owner";
}
