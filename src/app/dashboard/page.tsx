import { prisma } from "@/lib/db";
import StatCard from "@/components/StatCard";

const ARCHITECTURE_LABEL: Record<string, string> = {
  digital: "DIGITAL",
  wholesale: "WHOLESALE",
  hybrid: "HYBRID",
};

export default async function OverviewPage() {
  const [tenantCount, orderCount, orders, partyCount, recentTenants] = await Promise.all([
    prisma.business.count(),
    prisma.order.count(),
    prisma.order.findMany({ select: { amount: true } }),
    prisma.party.count(),
    prisma.business.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const grossRevenue = orders.reduce((sum, o) => sum + Number(o.amount), 0);
  const formattedRevenue = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(grossRevenue);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Core Command</span>
          <h1 className="text-3xl font-display font-bold mt-3">Sovereign Terminal</h1>
          <p className="text-slate-muted text-sm mt-1">
            Real-time network telemetry across all provisioned database shards.
          </p>
        </div>
        <span className="pill pill-success flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-success inline-block" />
          System Online
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Active Shards"
          value={tenantCount}
          emoji="🏢"
          iconBgClassName="bg-sky-100"
        />
        <StatCard
          label="Order Volume"
          value={orderCount}
          emoji="📦"
          iconBgClassName="bg-amber-100"
        />
        <StatCard
          label="Gross Revenue"
          value={formattedRevenue}
          emoji="🪙"
          valueClassName="text-emerald-success"
          iconBgClassName="bg-emerald-soft"
        />
        <StatCard
          label="Total Entities"
          value={partyCount}
          emoji="👥"
          valueClassName="text-saffron-deep"
          iconBgClassName="bg-saffron-soft"
        />
      </div>

      <div className="app-card p-6 mt-6">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h2 className="font-bold text-lg">Recent Platform Registrations</h2>
          <a href="/dashboard/tenants" className="btn-ghost">
            View Directory
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-slate-muted border-b border-black/[0.06]">
                <th className="pb-3 font-semibold text-xs tracking-wide uppercase">
                  Tenant Entity Brand
                </th>
                <th className="pb-3 font-semibold text-xs tracking-wide uppercase">
                  Architecture Type
                </th>
                <th className="pb-3 font-semibold text-xs tracking-wide uppercase">
                  Owner Contact String
                </th>
                <th className="pb-3 font-semibold text-xs tracking-wide uppercase">
                  Node Status
                </th>
              </tr>
            </thead>
            <tbody>
              {recentTenants.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-muted">
                    No tenants registered yet.
                  </td>
                </tr>
              )}
              {recentTenants.map((t) => (
                <tr key={t.id} className="border-b border-black/[0.04] last:border-0">
                  <td className="py-4 font-semibold">{t.name}</td>
                  <td className="py-4">
                    <span className="pill pill-neutral">
                      {ARCHITECTURE_LABEL[t.architectureType] ?? t.architectureType}
                    </span>
                  </td>
                  <td className="py-4 text-slate-muted">{t.ownerEmail}</td>
                  <td className="py-4">
                    <span
                      className={`pill ${t.status === "active" ? "pill-success" : t.status === "trial" ? "pill-warning" : "pill-danger"}`}
                    >
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
