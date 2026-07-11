"use client";

import { useEffect, useState } from "react";

type Business = { id: string; name: string };
type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  healthScore: number;
  createdAt: string;
  business: { name: string };
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [businessId, setBusinessId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const [customersRes, businessesRes] = await Promise.all([
      fetch("/api/customers"),
      fetch("/api/businesses"),
    ]);
    const customersData = await customersRes.json();
    const businessesData = await businessesRes.json();
    setCustomers(customersData.customers ?? []);
    setBusinesses(businessesData.businesses ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, name, email, phone }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not add customer.");
      return;
    }

    setName("");
    setEmail("");
    setPhone("");
    setShowForm(false);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold">👥 Customers</h1>
          <p className="text-slate-muted text-sm mt-1">
            Client master CRM across every tenant.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="btn-primary"
          disabled={businesses.length === 0}
          title={businesses.length === 0 ? "Create a business first" : ""}
        >
          {showForm ? "Cancel" : "+ New Customer"}
        </button>
      </div>

      {businesses.length === 0 && !loading && (
        <div className="glass-card p-6 mb-6 text-sm text-slate-muted">
          You need at least one business before adding customers. Go to the
          Businesses tab to create one.
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="glass-card p-6 mb-6 space-y-4">
          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm px-4 py-3">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Business (tenant)
              </label>
              <select
                required
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
                className="glass-input w-full"
              >
                <option value="">Select a business…</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Customer name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input w-full"
                placeholder="Jane Doe"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full"
                placeholder="jane@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Phone (optional)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="glass-input w-full"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Add customer"}
          </button>
        </form>
      )}

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-white/5">
              <th className="px-6 py-4 font-semibold">Name</th>
              <th className="px-6 py-4 font-semibold">Business</th>
              <th className="px-6 py-4 font-semibold">Contact</th>
              <th className="px-6 py-4 font-semibold">Health score</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-muted">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && customers.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-muted">
                  No customers yet.
                </td>
              </tr>
            )}
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-white/5 last:border-0">
                <td className="px-6 py-4 font-medium">{c.name}</td>
                <td className="px-6 py-4 text-slate-muted">{c.business.name}</td>
                <td className="px-6 py-4 text-slate-muted">
                  {c.email || c.phone || "—"}
                </td>
                <td className="px-6 py-4 text-emerald-success font-semibold">
                  {c.healthScore}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
