"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Receipt, { type ReceiptOrder } from "@/components/Receipt";

export default function PortalReceiptPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/portal/orders/${params.id}`)
      .then((r) => r.json())
      .then((d) => setOrder(d.order ?? null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <div className="text-slate-muted text-sm text-center">Loading…</div>;
  if (!order) return <div className="text-slate-muted text-sm text-center">Order not found.</div>;

  return <Receipt order={order} backHref="/portal/orders" />;
}
