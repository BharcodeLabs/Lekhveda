"use client";

import { useEffect, useState } from "react";

type Party = { id: string; name: string };
type Order = {
  id: string;
  orderNumber: string;
  amount: string;
  status: "pending" | "fulfilled" | "cancelled";
  party: { name: string } | null;
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

const STATUS_PILL: Record<string, string> = {
  pending: "pill-warning",
  fulfilled: "pill-success",
  cancelled: "pill-danger",
};

export default function PortalOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [partyId, setPartyId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const [ordersRes, partiesRes] = await Promise.all([
      fetch("/api/portal/orders"),
      fetch("/api/portal/parties"),
    ]);
    const ordersData = await ordersRes.json();
    const partiesData = await partiesRes.json();
    setOrders(ordersData.orders ?? []);
    setParties(partiesData.parties ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/portal/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partyId: partyId || null, amount: Number(amount) }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not create order.");
      return;
    }

    setPartyId("");
    setAmount("");
    setShowForm(false);
    load();
  }

  async function updateStatus(order: Order, status: string) {
    await fetch(`/api/portal/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <span className="eyebrow">Orders</span>
          <h1 className="text-3xl font-display font-bold mt-3">📦 Orders</h1>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ New Order"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="app-card p-6 mb-6 space-y-4">
          {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Party (optional)
              </label>
              <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="app-input w-full">
                <option value="">No party</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">Amount (₹)</label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="app-input w-full"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Creating…" : "Create order"}
          </button>
        </form>
      )}

      <div className="app-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-slate-muted border-b border-black/[0.06]">
                <th className="px-6 py-4 font-semibold text-xs uppercase">Order #</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase">Party</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase">Amount</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase">Status</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">Loading…</td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">No orders yet.</td>
                </tr>
              )}
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-black/[0.04] last:border-0">
                  <td className="px-6 py-4 font-mono text-xs">{o.orderNumber}</td>
                  <td className="px-6 py-4 text-slate-muted">{o.party?.name ?? "—"}</td>
                  <td className="px-6 py-4 font-semibold">{formatINR(Number(o.amount))}</td>
                  <td className="px-6 py-4">
                    <span className={`pill ${STATUS_PILL[o.status]}`}>{o.status}</span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-3 whitespace-nowrap">
                    <a
                      href={`/portal/orders/${o.id}/receipt`}
                      className="text-xs font-semibold text-slate-muted hover:text-saffron-deep"
                    >
                      Receipt
                    </a>
                    {o.status !== "fulfilled" && (
                      <button
                        onClick={() => updateStatus(o, "fulfilled")}
                        className="text-xs font-semibold text-emerald-success hover:underline"
                      >
                        Fulfill
                      </button>
                    )}
                    {o.status !== "cancelled" && (
                      <button
                        onClick={() => updateStatus(o, "cancelled")}
                        className="text-xs font-semibold text-red-500 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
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
