import { getPortalSession } from "@/lib/portalAuth";
import { prisma } from "@/lib/db";
import StatCard from "@/components/StatCard";

export default async function PortalDashboardPage() {
  const session = await getPortalSession();
  const businessId = session!.businessId;

  const [business, partyCount, orders] = await Promise.all([
    prisma.business.findUnique({ where: { id: businessId } }),
    prisma.party.count({ where: { businessId } }),
    prisma.order.findMany({ where: { businessId }, select: { amount: true, status: true } }),
  ]);

  const revenue = orders
    .filter((o) => o.status === "fulfilled")
    .reduce((sum, o) => sum + Number(o.amount), 0);
  const pendingOrders = orders.filter((o) => o.status === "pending").length;

  const formattedRevenue = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(revenue);

  return (
    <div>
      <div className="mb-6">
        <span className="eyebrow">Your Business</span>
        <h1 className="text-3xl font-display font-bold mt-3">{business?.name}</h1>
        <p className="text-slate-muted text-sm mt-1">
          Welcome back, {session!.name} ·{" "}
          <span className="capitalize">{session!.role.replace("_", " ")}</span>
        </p>
      </div>

      {business?.status === "trial" && (
        <div className="pill pill-warning block w-full py-3 px-4 text-sm mb-6">
          You're on a trial plan. Contact Lekhveda to move to a paid plan anytime.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Parties" value={partyCount} emoji="👥" iconBgClassName="bg-sky-100" />
        <StatCard
          label="Pending Orders"
          value={pendingOrders}
          emoji="📦"
          iconBgClassName="bg-amber-100"
        />
        <StatCard
          label="Revenue (Fulfilled)"
          value={formattedRevenue}
          emoji="🪙"
          valueClassName="text-emerald-success"
          iconBgClassName="bg-emerald-soft"
        />
      </div>
    </div>
  );
}
