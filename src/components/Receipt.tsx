"use client";

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export type ReceiptOrder = {
  orderNumber: string;
  amount: string | number;
  status: string;
  createdAt: string;
  business: { name: string };
  party: { name: string } | null;
  items: { name: string; price: string | number; quantity: number; lineTotal: string | number }[];
};

export default function Receipt({ order, backHref }: { order: ReceiptOrder; backHref: string }) {
  return (
    <div className="max-w-sm mx-auto">
      <div className="no-print flex items-center justify-between mb-4">
        <a href={backHref} className="text-sm text-slate-muted hover:text-saffron-deep">
          ← Back
        </a>
        <button onClick={() => window.print()} className="btn-primary">
          🖨️ Print Receipt
        </button>
      </div>

      <div className="receipt-print app-card p-6 font-mono text-sm">
        <div className="text-center mb-4">
          <div className="font-display font-bold text-lg text-saffron-deep">LEKHVEDA</div>
          <div className="text-xs text-slate-muted">{order.business.name}</div>
        </div>

        <div className="border-t border-dashed border-black/20 my-3" />

        <div className="text-xs space-y-1 mb-3">
          <div className="flex justify-between">
            <span>Order</span>
            <span>{order.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>Date</span>
            <span>{new Date(order.createdAt).toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer</span>
            <span>{order.party?.name ?? "Walk-in"}</span>
          </div>
          <div className="flex justify-between">
            <span>Status</span>
            <span className="capitalize">{order.status}</span>
          </div>
        </div>

        <div className="border-t border-dashed border-black/20 my-3" />

        {order.items.length > 0 ? (
          <div className="space-y-2 mb-3">
            {order.items.map((item, i) => (
              <div key={i}>
                <div className="flex justify-between">
                  <span>{item.name}</span>
                  <span>{formatINR(Number(item.lineTotal))}</span>
                </div>
                <div className="text-[11px] text-slate-muted">
                  {item.quantity} × {formatINR(Number(item.price))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-muted mb-3">No itemized lines for this order.</div>
        )}

        <div className="border-t border-dashed border-black/20 my-3" />

        <div className="flex justify-between font-bold text-base">
          <span>TOTAL</span>
          <span>{formatINR(Number(order.amount))}</span>
        </div>

        <div className="text-center text-[11px] text-slate-muted mt-5">
          Thank you for your business!
        </div>
      </div>
    </div>
  );
}
