"use client";

import { useEffect, useState } from "react";

type Tenant = {
  id: string;
  name: string;
  ownerEmail: string;
  subscriptionTier: string;
  architectureType: string;
  status: "active" | "suspended" | "trial";
  createdAt: string;
  _count: { parties: number; orders: number };
};

const STATUS_PILL: Record<string, string> = {
  active: "pill-success",
  trial: "pill-warning",
  suspended: "pill-danger",
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [tier, setTier] = useState("starter");
  const [architectureType, setArchitectureType] = useState("digital");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/tenants");
    const data = await res.json();
    setTenants(data.tenants ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, ownerEmail, subscriptionTier: tier, architectureType }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not create tenant.");
      return;
    }

    setName("");
    setOwnerEmail("");
    setTier("starter");
    setArchitectureType("digital");
    setShowForm(false);
    load();
  }

  async function toggleStatus(tenant: Tenant) {
    const next = tenant.status === "suspended" ? "active" : "suspended";
    await fetch(`/api/tenants/${tenant.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <span className="eyebrow">Tenant Directory</span>
          <h1 className="text-3xl font-display font-bold mt-3">🏢 Tenant Shards</h1>
          <p className="text-slate-muted text-sm mt-1">
            Provision, suspend, and monitor every tenant's shard.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ Provision Shard"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="app-card p-6 mb-6 space-y-4">
          {error && (
            <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Tenant brand name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-input w-full"
                placeholder="Acme Traders"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Owner contact
              </label>
              <input
                required
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="app-input w-full"
                placeholder="owner@acme.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Architecture type
              </label>
              <select
                value={architectureType}
                onChange={(e) => setArchitectureType(e.target.value)}
                className="app-input w-full"
              >
                <option value="digital">Digital</option>
                <option value="wholesale">Wholesale</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Subscription tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="app-input w-full"
              >
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Provisioning…" : "Provision tenant"}
          </button>
        </form>
      )}

      <div className="app-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-left text-slate-muted border-b border-black/[0.06]">
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Tenant</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Owner</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Type</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Tier</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Parties</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Orders</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Status</th>
                <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-muted">
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && tenants.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-muted">
                    No tenants yet. Provision the first shard above.
                  </td>
                </tr>
              )}
              {tenants.map((t) => (
                <tr key={t.id} className="border-b border-black/[0.04] last:border-0">
                  <td className="px-6 py-4 font-semibold">{t.name}</td>
                  <td className="px-6 py-4 text-slate-muted">{t.ownerEmail}</td>
                  <td className="px-6 py-4">
                    <span className="pill pill-neutral">{t.architectureType}</span>
                  </td>
                  <td className="px-6 py-4 capitalize text-slate-muted">{t.subscriptionTier}</td>
                  <td className="px-6 py-4">{t._count.parties}</td>
                  <td className="px-6 py-4">{t._count.orders}</td>
                  <td className="px-6 py-4">
                    <span className={`pill ${STATUS_PILL[t.status]}`}>{t.status}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => toggleStatus(t)}
                      className="text-xs font-semibold text-saffron-deep hover:underline"
                    >
                      {t.status === "suspended" ? "Reactivate" : "Suspend"}
                    </button>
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
