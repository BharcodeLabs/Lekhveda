"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Party = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  type: string;
  balance: number;
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function PortalPartiesPage() {
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState("customer");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/portal/parties");
    const data = await res.json();
    setParties(data.parties ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/portal/parties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, type }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not add party.");
      return;
    }

    setName("");
    setEmail("");
    setPhone("");
    setType("customer");
    setShowForm(false);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <span className="eyebrow">Client Master</span>
          <h1 className="text-3xl font-display font-bold mt-3">👥 Parties & Ledger</h1>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ New Party"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="app-card p-6 mb-6 space-y-4">
          {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Party type
              </label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="app-input w-full">
                <option value="customer">Customer</option>
                <option value="vendor">Vendor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Party name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-input w-full"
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
                className="app-input w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Phone (optional)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="app-input w-full"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Add party"}
          </button>
        </form>
      )}

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="px-6 py-4 font-semibold text-xs uppercase">Name</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Type</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Balance</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-slate-muted">Loading…</td>
              </tr>
            )}
            {!loading && parties.length === 0 && (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-slate-muted">No parties yet.</td>
              </tr>
            )}
            {parties.map((p) => (
              <tr key={p.id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-6 py-4 font-semibold">
                  <Link href={`/portal/parties/${p.id}`} className="hover:text-saffron-deep">
                    {p.name}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <span className="pill pill-neutral">{p.type}</span>
                </td>
                <td className={`px-6 py-4 font-semibold ${p.balance >= 0 ? "text-emerald-success" : "text-red-500"}`}>
                  {formatINR(p.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
