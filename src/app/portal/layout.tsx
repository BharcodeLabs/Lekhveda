import { redirect } from "next/navigation";
import { getPortalSession } from "@/lib/portalAuth";
import { prisma } from "@/lib/db";
import { PortalTopBar, PortalBottomNav } from "@/components/PortalNav";
import Logo from "@/components/Logo";
import PortalSignOutButton from "@/components/PortalSignOutButton";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPortalSession();
  if (!session) {
    redirect("/portal/login");
  }

  const business = await prisma.business.findUnique({ where: { id: session!.businessId } });

  if (!business) {
    redirect("/portal/login");
  }

  if (business!.status === "pending") {
    return (
      <BlockingScreen
        emoji="⏳"
        title="Awaiting Approval"
        message={`${business!.name} has been registered and is waiting for a Lekhveda admin to review and approve it. You'll be able to use the full console as soon as that happens — no action needed from you.`}
      />
    );
  }

  if (business!.status === "suspended") {
    return (
      <BlockingScreen
        emoji="🚫"
        title="Account Suspended"
        message="This business account has been suspended. Please contact Lekhveda support to resolve this."
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <PortalTopBar name={session!.name} role={session!.role} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
        {children}
      </main>
      <PortalBottomNav role={session!.role} />
    </div>
  );
}

function BlockingScreen({
  emoji,
  title,
  message,
}: {
  emoji: string;
  title: string;
  message: string;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-canvas">
      <div className="app-card w-full max-w-md p-10 text-center">
        <div className="mb-4 flex justify-center">
          <Logo />
        </div>
        <div className="text-4xl mb-3">{emoji}</div>
        <h1 className="text-xl font-bold mb-2">{title}</h1>
        <p className="text-slate-muted text-sm leading-relaxed">{message}</p>
        <div className="mt-6">
          <PortalSignOutButton />
        </div>
      </div>
    </main>
  );
}
