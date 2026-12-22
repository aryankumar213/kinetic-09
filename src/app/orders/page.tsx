"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Package,
  Printer,
  Search,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrencyExact, formatShortDate } from "@/lib/format";
import { ORDER_STATUS_FLOW } from "@/lib/pricing";

interface OrderRecord {
  id: string;
  orderNumber: string;
  email: string;
  customerName: string;
  shippingAddress: {
    line1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  promoCode: string | null;
  status: string;
  paymentProvider: string;
  trackingNumber: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    productImage: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
  }>;
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const placedOrder = searchParams.get("placed");
  const { user } = useStore();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [lookupNumber, setLookupNumber] = useState(placedOrder ?? "");
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async (orderNum?: string) => {
    setLoading(true);
    try {
      const url = orderNum?.trim()
        ? `/api/orders?orderNumber=${encodeURIComponent(orderNum.trim())}`
        : "/api/orders";
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders(placedOrder ?? undefined);
  }, [loadOrders, placedOrder, user]);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    void loadOrders(lookupNumber);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {placedOrder && (
        <div className="mb-8 flex items-center justify-between gap-4 border border-[#c8ff00]/60 bg-[#c8ff00]/10 p-5 no-print">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[#c8ff00]" />
            <div>
              <p className="font-mono text-xs font-bold uppercase text-[#c8ff00]">
                ORDER CONFIRMED • {placedOrder}
              </p>
              <p className="text-sm text-zinc-200">
                Payment verified and inventory permanently committed. Your
                invoice and live tracking timeline are below.
              </p>
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex shrink-0 items-center gap-2 border border-white/20 bg-[#08080a] px-4 py-2 font-mono text-xs uppercase text-white hover:border-[#c8ff00]"
          >
            <Printer className="h-4 w-4" />
            PRINT INVOICE
          </button>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end no-print">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
            FULFILLMENT & INVOICES
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white">
            ORDER TRACKING
          </h1>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={lookupNumber}
              onChange={(e) => setLookupNumber(e.target.value)}
              placeholder="Lookup KN09-4092..."
              className="border border-white/15 bg-[#101014] py-2 pl-9 pr-3 font-mono text-xs uppercase text-white placeholder:text-zinc-500 focus:border-[#c8ff00] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-[#08080a] hover:bg-[#c8ff00]"
          >
            TRACK
          </button>
        </form>
      </div>

      {loading ? (
        <div className="py-16 text-center font-mono text-xs uppercase text-zinc-400">
          LOADING ORDER TELEMETRY...
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 border border-white/10 bg-[#101014] p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-zinc-500" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            NO ORDERS FOUND
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in with the 1-Click Demo Buyer account (or search{" "}
            <code className="text-[#c8ff00]">KN09-4092</code>) to inspect a
            seeded order.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="bg-[#c8ff00] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#08080a]"
            >
              DEMO SIGN IN
            </Link>
            <button
              onClick={() => void loadOrders("KN09-4092")}
              className="border border-white/20 px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:border-[#c8ff00]"
            >
              VIEW SAMPLE KN09-4092
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {orders.map((order) => {
            const currentStepIdx = ORDER_STATUS_FLOW.indexOf(
              order.status as (typeof ORDER_STATUS_FLOW)[number]
            );
            return (
              <div
                key={order.id}
                className="border border-white/15 bg-[#101014] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-lg font-bold text-white">
                        {order.orderNumber}
                      </span>
                      <span className="bg-[#c8ff00]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#c8ff00]">
                        {order.status}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-zinc-400">
                      {formatShortDate(order.createdAt)} • {order.customerName} (
                      {order.email})
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-lg font-bold text-white">
                      {formatCurrencyExact(order.totalCents)}
                    </p>
                    {order.trackingNumber && (
                      <p className="flex items-center justify-end gap-1 font-mono text-[11px] text-zinc-400">
                        <Truck className="h-3.5 w-3.5 text-[#c8ff00]" />
                        {order.trackingNumber}
                      </p>
                    )}
                  </div>
                </div>

                {/* 5-Step Fulfillment Timeline */}
                {order.status !== "cancelled" && (
                  <div className="my-6 grid grid-cols-5 gap-2">
                    {ORDER_STATUS_FLOW.map((step, idx) => {
                      const active = idx <= currentStepIdx;
                      return (
                        <div key={step} className="flex flex-col gap-1.5">
                          <div
                            className={`h-1.5 w-full ${
                              active ? "bg-[#c8ff00]" : "bg-white/10"
                            }`}
                          />
                          <span
                            className={`font-mono text-[10px] uppercase ${
                              active ? "text-[#c8ff00]" : "text-zinc-500"
                            }`}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Items */}
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 border border-white/5 bg-[#0b0b0e] p-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-12 w-12 object-cover"
                        />
                        <div>
                          <p className="font-display text-sm font-bold text-white">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-400">
                            SIZE {item.size} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">
                        {formatCurrencyExact(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Invoice Summary */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 font-mono text-xs text-zinc-400">
                  <span>
                    SHIP TO: {order.shippingAddress.line1},{" "}
                    {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                    {order.shippingAddress.postalCode}
                  </span>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-[#c8ff00] no-print"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    DOWNLOAD / PRINT INVOICE
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 font-mono text-xs uppercase text-zinc-400">
          LOADING ORDERS...
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
