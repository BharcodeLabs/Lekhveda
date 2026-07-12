"use client";

import { useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  barcode: string | null;
  price: string;
  stock: number;
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/portal/products");
    const data = await res.json();
    setProducts(data.products ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/portal/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, barcode, price: Number(price), stock: Number(stock) }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not add product.");
      return;
    }

    setName("");
    setBarcode("");
    setPrice("");
    setStock("0");
    setShowForm(false);
    load();
  }

  async function deleteProduct(id: string) {
    await fetch(`/api/portal/products/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1 className="text-3xl font-display font-bold mt-3">🏷️ Products</h1>
          <p className="text-slate-muted text-sm mt-1">
            Give each product a barcode so store staff can scan it at the POS.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ New Product"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="app-card p-6 mb-6 space-y-4">
          {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">Product name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-input w-full"
                placeholder="Cotton T-Shirt"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Barcode (optional)
              </label>
              <input
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="app-input w-full"
                placeholder="8901030811..."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">Price (₹)</label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="app-input w-full"
                placeholder="499"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">Stock</label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="app-input w-full"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Adding…" : "Add product"}
          </button>
        </form>
      )}

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="px-6 py-4 font-semibold text-xs uppercase">Name</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Barcode</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Price</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Stock</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">Loading…</td>
              </tr>
            )}
            {!loading && products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">
                  No products yet. Add your first one above.
                </td>
              </tr>
            )}
            {products.map((p) => (
              <tr key={p.id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-6 py-4 font-semibold">{p.name}</td>
                <td className="px-6 py-4 font-mono text-xs text-slate-muted">{p.barcode ?? "—"}</td>
                <td className="px-6 py-4">{formatINR(Number(p.price))}</td>
                <td className="px-6 py-4">{p.stock}</td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => deleteProduct(p.id)}
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Delete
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
