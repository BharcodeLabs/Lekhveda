import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePortalSession } from "@/lib/portalGuard";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requirePortalSession();
  if (!auth.ok) return auth.response;

  const party = await prisma.party.findUnique({ where: { id: params.id } });
  if (!party || party.businessId !== auth.session.businessId) {
    return NextResponse.json({ error: "Party not found." }, { status: 404 });
  }

  return NextResponse.json({ party });
}
