"use client";

import { useEffect, useState } from "react";

type Charge = {
  id: string;
  amount: string;
  note: string;
  status: "pending" | "paid";
  createdAt: string;
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function PortalBillingPage() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/portal/charges")
      .then((r) => r.json())
      .then((d) => setCharges(d.charges ?? []))
      .finally(() => setLoading(false));
  }, []);

  const outstanding = charges
    .filter((c) => c.status === "pending")
    .reduce((sum, c) => sum + Number(c.amount), 0);

  return (
    <div>
      <div className="mb-6">
        <span className="eyebrow">Billing</span>
        <h1 className="text-3xl font-display font-bold mt-3">💳 Billing</h1>
        <p className="text-slate-muted text-sm mt-1">
          Charges raised by Lekhveda for your subscription. Contact support to pay.
        </p>
      </div>

      {!loading && outstanding > 0 && (
        <div className="pill pill-warning block w-full py-3 px-4 text-sm mb-6">
          Outstanding balance: {formatINR(outstanding)}
        </div>
      )}

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="px-6 py-4 font-semibold text-xs uppercase">Date</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Note</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Amount</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-muted">Loading…</td>
              </tr>
            )}
            {!loading && charges.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-muted">No charges yet.</td>
              </tr>
            )}
            {charges.map((c) => (
              <tr key={c.id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-6 py-4 text-slate-muted">
                  {new Date(c.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="px-6 py-4">{c.note}</td>
                <td className="px-6 py-4 font-semibold">{formatINR(Number(c.amount))}</td>
                <td className="px-6 py-4">
                  <span className={`pill ${c.status === "paid" ? "pill-success" : "pill-warning"}`}>
                    {c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
