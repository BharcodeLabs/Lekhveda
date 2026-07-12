"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Party = { id: string; name: string };
type Product = { id: string; name: string; price: string; barcode: string | null; stock: number };
type CartLine = { productId?: string | null; name: string; price: number; quantity: number };

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export default function PosPage() {
  const router = useRouter();
  const [parties, setParties] = useState<Party[]>([]);
  const [partyId, setPartyId] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [barcode, setBarcode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scannerSupported, setScannerSupported] = useState(false);

  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/portal/parties")
      .then((r) => r.json())
      .then((d) => setParties(d.parties ?? []));
    setScannerSupported(typeof window !== "undefined" && "BarcodeDetector" in window);
  }, []);

  async function lookupBarcode(code: string) {
    setError("");
    if (!code.trim()) return;
    const res = await fetch(`/api/portal/products/scan?barcode=${encodeURIComponent(code.trim())}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Product not found for that barcode.");
      return;
    }
    addToCart(data.product);
    setBarcode("");
  }

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === product.id);
      if (existing) {
        return prev.map((l) =>
          l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { productId: product.id, name: product.name, price: Number(product.price), quantity: 1 }];
    });
  }

  function addCustomItem(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(customPrice);
    if (!customName.trim() || !price || price <= 0) return;
    setCart((prev) => [...prev, { name: customName.trim(), price, quantity: 1 }]);
    setCustomName("");
    setCustomPrice("");
  }

  function updateQty(index: number, delta: number) {
    setCart((prev) =>
      prev
        .map((l, i) => (i === index ? { ...l, quantity: Math.max(1, l.quantity + delta) } : l))
        .filter((l) => l.quantity > 0)
    );
  }

  function removeLine(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  const total = cart.reduce((sum, l) => sum + l.price * l.quantity, 0);

  async function startScanner() {
    setError("");
    if (!scannerSupported) {
      setError("Camera barcode scanning isn't supported in this browser. Type the barcode instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);

      // @ts-expect-error - BarcodeDetector isn't in the default TS DOM lib yet
      const detector = new window.BarcodeDetector();
      const loop = async () => {
        if (!videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0) {
            const value = codes[0].rawValue;
            stopScanner();
            lookupBarcode(value);
            return;
          }
        } catch {
          // keep trying on transient decode errors
        }
        scanLoopRef.current = requestAnimationFrame(loop);
      };
      scanLoopRef.current = requestAnimationFrame(loop);
    } catch {
      setError("Couldn't access the camera. Check browser permissions, or type the barcode instead.");
    }
  }

  function stopScanner() {
    if (scanLoopRef.current) cancelAnimationFrame(scanLoopRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  useEffect(() => {
    return () => stopScanner();
  }, []);

  async function completeSale() {
    setError("");
    if (cart.length === 0) {
      setError("Add at least one item to the cart first.");
      return;
    }

    setSaving(true);
    const res = await fetch("/api/portal/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partyId: partyId || null,
        fulfillNow: true,
        items: cart.map((l) => ({
          productId: l.productId ?? null,
          name: l.name,
          price: l.price,
          quantity: l.quantity,
        })),
      }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not complete sale.");
      return;
    }

    router.push(`/portal/pos/receipt/${data.order.id}`);
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="mb-6 text-center">
        <span className="eyebrow">Point of Sale</span>
        <h1 className="text-3xl font-display font-bold mt-3">🧾 Quick Sale</h1>
      </div>

      {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm mb-4 text-center">{error}</div>}

      <div className="app-card p-5 mb-4">
        <label className="block text-xs font-semibold text-slate-muted mb-2">
          Scan or type a barcode
        </label>
        <div className="flex gap-2">
          <input
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") lookupBarcode(barcode);
            }}
            className="app-input flex-1"
            placeholder="Scan or enter barcode, then Enter"
            autoFocus
          />
          <button
            onClick={() => (scanning ? stopScanner() : startScanner())}
            className="btn-ghost px-4"
            type="button"
          >
            {scanning ? "Stop" : "📷"}
          </button>
        </div>
        <p className="text-[11px] text-slate-muted mt-1.5">
          A USB/Bluetooth barcode scanner works here too — it just types into this box
          and presses Enter automatically.
        </p>

        {scanning && (
          <div className="mt-3 rounded-2xl overflow-hidden border border-black/10">
            <video ref={videoRef} className="w-full aspect-square object-cover" muted playsInline />
          </div>
        )}
      </div>

      <form onSubmit={addCustomItem} className="app-card p-5 mb-4">
        <label className="block text-xs font-semibold text-slate-muted mb-2">
          Add an item without a barcode
        </label>
        <div className="flex gap-2">
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="app-input flex-1"
            placeholder="Item name"
          />
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={customPrice}
            onChange={(e) => setCustomPrice(e.target.value)}
            className="app-input w-24"
            placeholder="₹"
          />
          <button type="submit" className="btn-ghost px-4">
            +
          </button>
        </div>
      </form>

      <div className="app-card p-5 mb-4">
        <div className="text-[11px] font-bold tracking-widest uppercase text-slate-muted mb-3">
          Cart
        </div>
        {cart.length === 0 && (
          <p className="text-sm text-slate-muted text-center py-4">Cart is empty. Scan or add an item.</p>
        )}
        <div className="space-y-3">
          {cart.map((line, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{line.name}</div>
                <div className="text-xs text-slate-muted">{formatINR(line.price)} each</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => updateQty(i, -1)} className="btn-ghost w-8 h-8 !p-0 flex items-center justify-center">
                  −
                </button>
                <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
                <button onClick={() => updateQty(i, 1)} className="btn-ghost w-8 h-8 !p-0 flex items-center justify-center">
                  +
                </button>
              </div>
              <div className="w-20 text-right text-sm font-semibold shrink-0">
                {formatINR(line.price * line.quantity)}
              </div>
              <button onClick={() => removeLine(i)} className="text-red-500 text-xs shrink-0">
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="app-card p-5 mb-4">
        <label className="block text-xs font-semibold text-slate-muted mb-2">
          Customer (optional)
        </label>
        <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="app-input w-full">
          <option value="">Walk-in customer</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="app-card p-5 mb-4 flex items-center justify-between">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-muted">Total</span>
        <span className="text-2xl font-extrabold">{formatINR(total)}</span>
      </div>

      <button onClick={completeSale} disabled={saving} className="btn-primary w-full text-lg py-4">
        {saving ? "Processing…" : "Complete Sale"}
      </button>
    </div>
  );
}
