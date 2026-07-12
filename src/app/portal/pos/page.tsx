"use client";

import { useEffect, useState } from "react";

type Party = { id: string; name: string };

export default function PosPage() {
  const [parties, setParties] = useState<Party[]>([]);
  const [partyId, setPartyId] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [lastSale, setLastSale] = useState<{ orderNumber: string; amount: string } | null>(null);

  async function loadParties() {
    setLoading(true);
    const res = await fetch("/api/portal/parties");
    const data = await res.json();
    setParties(data.parties ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadParties();
  }, []);

  function addDigit(d: string) {
    setError("");
    if (d === "." && amount.includes(".")) return;
    setAmount((prev) => (prev + d).slice(0, 12));
  }

  function backspace() {
    setAmount((prev) => prev.slice(0, -1));
  }

  function clearAmount() {
    setAmount("");
  }

  async function completeSale() {
    setError("");
    const value = Number(amount);
    if (!value || value <= 0) {
      setError("Enter an amount first.");
      return;
    }

    setSaving(true);
    const res = await fetch("/api/portal/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partyId: partyId || null, amount: value, fulfillNow: true }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not complete sale.");
      return;
    }

    setLastSale({ orderNumber: data.order.orderNumber, amount: data.order.amount });
    setAmount("");
    setPartyId("");
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="mb-6 text-center">
        <span className="eyebrow">Point of Sale</span>
        <h1 className="text-3xl font-display font-bold mt-3">🧾 Quick Sale</h1>
      </div>

      {lastSale && (
        <div className="pill pill-success block w-full py-3 px-4 text-sm mb-4 text-center">
          Sale complete — {lastSale.orderNumber} · ₹{lastSale.amount}
        </div>
      )}
      {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm mb-4 text-center">{error}</div>}

      <div className="app-card p-6 mb-4">
        <div className="text-center mb-4">
          <div className="text-[11px] font-bold tracking-widest uppercase text-slate-muted mb-1">
            Amount
          </div>
          <div className="text-4xl font-extrabold">₹{amount || "0"}</div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((key) => (
            <button
              key={key}
              onClick={() => (key === "⌫" ? backspace() : addDigit(key))}
              className="btn-ghost text-lg font-bold py-4"
            >
              {key}
            </button>
          ))}
        </div>
        <button onClick={clearAmount} className="text-xs text-slate-muted hover:text-red-500 w-full text-center">
          Clear
        </button>
      </div>

      <div className="app-card p-6 mb-4">
        <label className="block text-xs font-semibold text-slate-muted mb-2">
          Customer (optional)
        </label>
        <select
          value={partyId}
          onChange={(e) => setPartyId(e.target.value)}
          className="app-input w-full"
          disabled={loading}
        >
          <option value="">Walk-in customer</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={completeSale}
        disabled={saving}
        className="btn-primary w-full text-lg py-4"
      >
        {saving ? "Processing…" : "Complete Sale"}
      </button>
    </div>
  );
}
