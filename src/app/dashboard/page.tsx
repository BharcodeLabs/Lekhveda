import { prisma } from "@/lib/db";
import StatCard from "@/components/StatCard";

export default async function OverviewPage() {
  const [totalBusinesses, activeBusinesses, totalCustomers] = await Promise.all([
    prisma.business.count(),
    prisma.business.count({ where: { status: "active" } }),
    prisma.customer.count(),
  ]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold">Command Center Overview</h1>
        <p className="text-slate-muted text-sm mt-1">
          Real-time snapshot of the entire multi-tenant portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard label="Total Businesses" value={totalBusinesses} emoji="💼" accent="royal" />
        <StatCard label="Active Tenants" value={activeBusinesses} emoji="✅" accent="emerald" />
        <StatCard label="Total Customers" value={totalCustomers} emoji="👥" accent="cyan" />
      </div>

      <div className="glass-card p-6 mt-6">
        <h2 className="font-bold mb-2">What's built so far</h2>
        <p className="text-sm text-slate-muted leading-relaxed">
          This console covers the Master Administration Panel from the PRD: secure admin
          login, tenant (business) management, and the client CRM view. The deeper ERP
          pillars — automated ledgers, reconciliation, tax engine, and per-tenant portals —
          are the next phases to build on top of this foundation.
        </p>
      </div>
    </div>
  );
}
