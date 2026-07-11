"use client";

import { useEffect, useState } from "react";

type Business = {
  id: string;
  name: string;
  ownerEmail: string;
  subscriptionTier: string;
  status: "active" | "suspended" | "trial";
  createdAt: string;
  _count: { customers: number };
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-success/15 text-emerald-success border-emerald-success/30",
  trial: "bg-cyan-glow/15 text-cyan-glow border-cyan-glow/30",
  suspended: "bg-red-500/15 text-red-300 border-red-500/30",
};

export default function BusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [tier, setTier] = useState("starter");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/businesses");
    const data = await res.json();
    setBusinesses(data.businesses ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, ownerEmail, subscriptionTier: tier }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not create business.");
      return;
    }

    setName("");
    setOwnerEmail("");
    setTier("starter");
    setShowForm(false);
    load();
  }

  async function toggleStatus(business: Business) {
    const next = business.status === "suspended" ? "active" : "suspended";
    await fetch(`/api/businesses/${business.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold">💼 Businesses</h1>
          <p className="text-slate-muted text-sm mt-1">
            Provision, suspend, and monitor every tenant.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ New Business"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass-card p-6 mb-6 space-y-4">
          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm px-4 py-3">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Business name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input w-full"
                placeholder="Acme Traders"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Owner email
              </label>
              <input
                required
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="glass-input w-full"
                placeholder="owner@acme.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Subscription tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="glass-input w-full"
              >
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Creating…" : "Create business"}
          </button>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-white/5">
              <th className="px-6 py-4 font-semibold">Business</th>
              <th className="px-6 py-4 font-semibold">Owner</th>
              <th className="px-6 py-4 font-semibold">Tier</th>
              <th className="px-6 py-4 font-semibold">Customers</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-muted">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && businesses.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-muted">
                  No businesses yet. Create the first tenant above.
                </td>
              </tr>
            )}
            {businesses.map((b) => (
              <tr key={b.id} className="border-b border-white/5 last:border-0">
                <td className="px-6 py-4 font-medium">{b.name}</td>
                <td className="px-6 py-4 text-slate-muted">{b.ownerEmail}</td>
                <td className="px-6 py-4 capitalize text-slate-muted">{b.subscriptionTier}</td>
                <td className="px-6 py-4">{b._count.customers}</td>
                <td className="px-6 py-4">
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full border capitalize ${STATUS_STYLES[b.status]}`}
                  >
                    {b.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => toggleStatus(b)}
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    {b.status === "suspended" ? "Reactivate" : "Suspend"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
