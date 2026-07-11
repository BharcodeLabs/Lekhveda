import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const party = await prisma.party.findUnique({
    where: { id: params.id },
    include: { business: { select: { name: true } } },
  });

  if (!party) {
    return NextResponse.json({ error: "Party not found." }, { status: 404 });
  }

  return NextResponse.json({ party });
}
