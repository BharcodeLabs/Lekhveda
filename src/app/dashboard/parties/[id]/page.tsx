"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Party = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  type: string;
  business: { name: string };
};

type LedgerEntry = {
  id: string;
  type: "debit" | "credit";
  amount: string;
  description: string;
  createdAt: string;
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function PartyLedgerPage() {
  const params = useParams<{ id: string }>();
  const [party, setParty] = useState<Party | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const [partyRes, ledgerRes] = await Promise.all([
      fetch(`/api/parties/${params.id}`),
      fetch(`/api/parties/${params.id}/ledger`),
    ]);
    const partyData = await partyRes.json();
    const ledgerData = await ledgerRes.json();
    setParty(partyData.party ?? null);
    setEntries(ledgerData.entries ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const balance = entries.reduce((sum, e) => {
    const amt = Number(e.amount);
    return e.type === "credit" ? sum + amt : sum - amt;
  }, 0);

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch(`/api/parties/${params.id}/ledger`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, amount: Number(amount), description }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not add entry.");
      return;
    }

    setAmount("");
    setDescription("");
    load();
  }

  if (loading && !party) {
    return <div className="text-slate-muted text-sm">Loading…</div>;
  }

  if (!party) {
    return <div className="text-slate-muted text-sm">Party not found.</div>;
  }

  return (
    <div>
      <Link href="/dashboard/parties" className="text-sm text-slate-muted hover:text-saffron-deep">
        ← Back to Parties & Ledger
      </Link>

      <div className="flex items-center justify-between mt-4 mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold">{party.name}</h1>
          <p className="text-slate-muted text-sm mt-1">
            {party.business.name} · <span className="capitalize">{party.type}</span>
            {party.email ? ` · ${party.email}` : ""}
            {party.phone ? ` · ${party.phone}` : ""}
          </p>
        </div>
        <div className="app-card px-5 py-3 text-right">
          <div className="text-[11px] font-bold tracking-widest uppercase text-slate-muted">
            Running Balance
          </div>
          <div
            className={`text-xl font-extrabold ${balance >= 0 ? "text-emerald-success" : "text-red-500"}`}
          >
            {formatINR(balance)}
          </div>
        </div>
      </div>

      <form onSubmit={handleAddEntry} className="app-card p-6 mb-6 space-y-4">
        {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Entry type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "credit" | "debit")}
              className="app-input w-full"
            >
              <option value="credit">Credit (they paid / owed less)</option>
              <option value="debit">Debit (they owe more)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Amount (₹)
            </label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="app-input w-full"
              placeholder="1000"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">
              Description
            </label>
            <input
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="app-input w-full"
              placeholder="Invoice #1042 payment"
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Recording…" : "Add ledger entry"}
        </button>
      </form>

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Date</th>
              <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">Type</th>
              <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase">
                Description
              </th>
              <th className="px-6 py-4 font-semibold text-xs tracking-wide uppercase text-right">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-muted">
                  No ledger entries yet.
                </td>
              </tr>
            )}
            {entries.map((e) => (
              <tr key={e.id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-6 py-4 text-slate-muted">
                  {new Date(e.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="px-6 py-4">
                  <span className={`pill ${e.type === "credit" ? "pill-success" : "pill-danger"}`}>
                    {e.type}
                  </span>
                </td>
                <td className="px-6 py-4">{e.description}</td>
                <td
                  className={`px-6 py-4 text-right font-semibold ${e.type === "credit" ? "text-emerald-success" : "text-red-500"}`}
                >
                  {e.type === "credit" ? "+" : "−"}
                  {formatINR(Number(e.amount))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
