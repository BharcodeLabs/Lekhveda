"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Employee = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

type Tenant = {
  id: string;
  name: string;
  ownerEmail: string;
  status: "pending" | "trial" | "active" | "suspended";
  architectureType: string;
  subscriptionTier: string;
  businessUsers: Employee[];
  _count: { parties: number; orders: number };
};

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

const STATUS_OPTIONS = ["pending", "trial", "active", "suspended"];

export default function TenantDetailPage() {
  const params = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [chargeAmount, setChargeAmount] = useState("");
  const [chargeNote, setChargeNote] = useState("");
  const [chargeError, setChargeError] = useState("");
  const [savingCharge, setSavingCharge] = useState(false);

  async function load() {
    setLoading(true);
    const [tenantRes, chargesRes] = await Promise.all([
      fetch(`/api/tenants/${params.id}`),
      fetch(`/api/tenants/${params.id}/charges`),
    ]);
    const tenantData = await tenantRes.json();
    const chargesData = await chargesRes.json();
    setTenant(tenantData.tenant ?? null);
    setStatus(tenantData.tenant?.status ?? "");
    setCharges(chargesData.charges ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function saveStatus() {
    setSavingStatus(true);
    await fetch(`/api/tenants/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setSavingStatus(false);
    load();
  }

  async function createCharge(e: React.FormEvent) {
    e.preventDefault();
    setChargeError("");
    setSavingCharge(true);
    const res = await fetch(`/api/tenants/${params.id}/charges`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(chargeAmount), note: chargeNote }),
    });
    const data = await res.json();
    setSavingCharge(false);
    if (!res.ok) {
      setChargeError(data.error ?? "Could not create charge.");
      return;
    }
    setChargeAmount("");
    setChargeNote("");
    load();
  }

  async function markChargeStatus(charge: Charge, next: "pending" | "paid") {
    await fetch(`/api/tenants/${params.id}/charges/${charge.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  if (loading && !tenant) return <div className="text-slate-muted text-sm">Loading…</div>;
  if (!tenant) return <div className="text-slate-muted text-sm">Tenant not found.</div>;

  return (
    <div>
      <Link href="/dashboard/tenants" className="text-sm text-slate-muted hover:text-saffron-deep">
        ← Back to Tenant Shards
      </Link>

      <div className="mt-4 mb-6">
        <h1 className="text-2xl font-display font-bold">{tenant.name}</h1>
        <p className="text-slate-muted text-sm mt-1">
          {tenant.ownerEmail} · {tenant._count.parties} parties · {tenant._count.orders} orders
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="app-card p-6">
          <h2 className="font-bold mb-4">Tenant Status</h2>
          {tenant.status === "pending" && (
            <div className="pill pill-warning block w-full py-3 px-4 text-sm mb-4">
              Awaiting your approval — the owner is signed in but sees a pending screen
              until you set this to Trial or Active.
            </div>
          )}
          <div className="flex items-center gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="app-input flex-1"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            <button onClick={saveStatus} disabled={savingStatus} className="btn-primary">
              {savingStatus ? "Saving…" : "Save"}
            </button>
          </div>
        </div>

        <div className="app-card p-6">
          <h2 className="font-bold mb-4">Employees ({tenant.businessUsers.length})</h2>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {tenant.businessUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between text-sm py-2 border-b border-black/[0.04] last:border-0">
                <div>
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-slate-muted text-xs">{u.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill pill-neutral capitalize">{u.role.replace("_", " ")}</span>
                  <span className={`pill ${u.status === "active" ? "pill-success" : "pill-danger"}`}>
                    {u.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="app-card p-6 mt-5">
        <h2 className="font-bold mb-4">Manual Billing</h2>

        <form onSubmit={createCharge} className="flex flex-wrap gap-3 items-end mb-6">
          {chargeError && (
            <div className="pill pill-danger block w-full py-3 px-4 text-sm">{chargeError}</div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-muted mb-2">Amount (₹)</label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={chargeAmount}
              onChange={(e) => setChargeAmount(e.target.value)}
              className="app-input"
              placeholder="2999"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-muted mb-2">Note</label>
            <input
              required
              value={chargeNote}
              onChange={(e) => setChargeNote(e.target.value)}
              className="app-input w-full"
              placeholder="July subscription"
            />
          </div>
          <button type="submit" disabled={savingCharge} className="btn-primary">
            {savingCharge ? "Adding…" : "Add charge"}
          </button>
        </form>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="pb-3 font-semibold text-xs uppercase">Date</th>
              <th className="pb-3 font-semibold text-xs uppercase">Note</th>
              <th className="pb-3 font-semibold text-xs uppercase">Amount</th>
              <th className="pb-3 font-semibold text-xs uppercase">Status</th>
              <th className="pb-3 font-semibold text-xs uppercase text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {charges.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-muted">
                  No charges yet.
                </td>
              </tr>
            )}
            {charges.map((c) => (
              <tr key={c.id} className="border-b border-black/[0.04] last:border-0">
                <td className="py-3 text-slate-muted">
                  {new Date(c.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="py-3">{c.note}</td>
                <td className="py-3 font-semibold">{formatINR(Number(c.amount))}</td>
                <td className="py-3">
                  <span className={`pill ${c.status === "paid" ? "pill-success" : "pill-warning"}`}>
                    {c.status}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => markChargeStatus(c, c.status === "paid" ? "pending" : "paid")}
                    className="text-xs font-semibold text-saffron-deep hover:underline"
                  >
                    {c.status === "paid" ? "Mark unpaid" : "Mark paid"}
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
