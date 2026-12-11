"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  Timer,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrencyExact } from "@/lib/format";
import { calculateOrderTotals, type PromoRule } from "@/lib/pricing";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, user, clearCart, notify } = useStore();

  const [customerName, setCustomerName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [line1, setLine1] = useState("742 Mercer St, Suite 4B");
  const [city, setCity] = useState("Seattle");
  const [stateCode, setStateCode] = useState("WA");
  const [postalCode, setPostalCode] = useState("98109");
  const [country, setCountry] = useState("US");
  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">(
    "standard"
  );

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoRule | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sandbox Payment Terminal state when Stripe keys are not set
  const [sandboxSession, setSandboxSession] = useState<{
    orderId: string;
    orderNumber: string;
    reservationIds: string[];
    expiresAt: string;
    totalCents: number;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [confirmingSandbox, setConfirmingSandbox] = useState(false);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!email) setEmail(user.email);
    }
  }, [customerName, email, user]);

  useEffect(() => {
    if (!sandboxSession) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(sandboxSession.expiresAt).getTime() - Date.now()) / 1000
        )
      );
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [sandboxSession]);

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        cart.map((i) => ({
          unitPriceCents: i.priceCents,
          quantity: i.quantity,
        })),
        appliedPromo,
        shippingMethod
      ),
    [appliedPromo, cart, shippingMethod]
  );

  async function handleApplyPromo() {
    setPromoError(null);
    if (!promoInput.trim()) return;
    const res = await fetch("/api/promo/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: promoInput.trim(),
        subtotalCents: totals.subtotalCents,
      }),
    });
    const data = await res.json();
    if (res.ok && data.promo) {
      setAppliedPromo(data.promo);
      notify(`Promo ${data.promo.code} applied!`, "volt");
    } else {
      setAppliedPromo(null);
      setPromoError(data.error ?? "Invalid promo code.");
    }
  }

  async function handleInitializeCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          customerName,
          email,
          shippingMethod,
          promoCode: appliedPromo?.code,
          shippingAddress: {
            line1,
            city,
            state: stateCode,
            postalCode,
            country,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Could not initialize checkout.");
        return;
      }

      if (data.mode === "stripe" && data.url) {
        clearCart();
        window.location.href = data.url;
        return;
      }

      setSandboxSession({
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        reservationIds: data.reservationIds ?? [],
        expiresAt: data.expiresAt,
        totalCents: data.totals?.totalCents ?? totals.totalCents,
      });
      notify("Stock locked for 10 minutes! Complete payment below.", "volt");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmSandboxPayment() {
    if (!sandboxSession) return;
    setConfirmingSandbox(true);
    try {
      const res = await fetch("/api/checkout/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: sandboxSession.orderId,
          reservationIds: sandboxSession.reservationIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        clearCart();
        notify(`Order ${data.orderNumber} confirmed!`, "volt");
        router.push(`/orders?placed=${data.orderNumber}`);
      } else {
        setErrorMsg(data.error ?? "Sandbox confirmation failed.");
      }
    } finally {
      setConfirmingSandbox(false);
    }
  }

  if (cart.length === 0 && !sandboxSession) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold uppercase text-white">
          YOUR BAG IS EMPTY
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Add pieces from Drop // 09 before checking out.
        </p>
        <Link
          href="/catalog"
          className="mt-6 inline-block bg-[#c8ff00] px-6 py-3 font-mono text-xs font-bold uppercase text-[#08080a]"
        >
          RETURN TO CATALOG
        </Link>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/catalog"
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-[#c8ff00]"
      >
        <ArrowLeft className="h-4 w-4" />
        CONTINUE SHOPPING
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Shipping OR Sandbox Payment Terminal */}
        <div className="lg:col-span-7">
          {sandboxSession ? (
            <div className="border border-[#c8ff00]/50 bg-[#101014] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8ff00]">
                    STRIPE SANDBOX PAYMENT TERMINAL
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
                    AUTHORIZE ORDER {sandboxSession.orderNumber}
                  </h1>
                </div>
                <div className="flex items-center gap-2 border border-[#c8ff00]/40 bg-[#c8ff00]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#c8ff00]">
                  <Timer className="h-4 w-4" />
                  LOCK: {mm}:{ss}
                </div>
              </div>

              <p className="mt-4 text-sm text-zinc-300">
                Your inventory is atomically reserved for 10 minutes. Because no
                live <code className="text-[#c8ff00]">STRIPE_SECRET_KEY</code> is
                configured in this environment, KINETIC // 09 routes through our
                built-in Stripe Test Terminal.
              </p>

              <div className="mt-6 border border-white/15 bg-[#0a0a0d] p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                    <CreditCard className="h-4 w-4 text-[#c8ff00]" />
                    TEST CARD (VISA)
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    4242 •••• •••• 4242 | 12/29 | 424
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 font-mono text-sm">
                  <span className="text-zinc-400">AMOUNT DUE</span>
                  <span className="text-xl font-bold text-[#c8ff00]">
                    {formatCurrencyExact(sandboxSession.totalCents)}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <p className="mt-4 border border-[#ff2e4c]/50 bg-[#ff2e4c]/10 p-3 font-mono text-xs text-[#ff2e4c]">
                  {errorMsg}
                </p>
              )}

              <button
                onClick={handleConfirmSandboxPayment}
                disabled={confirmingSandbox || secondsLeft === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 bg-[#c8ff00] py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#08080a] hover:bg-[#d8ff4d] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirmingSandbox
                  ? "COMMITTING STOCK & ORDER..."
                  : `PAY ${formatCurrencyExact(sandboxSession.totalCents)} NOW`}
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleInitializeCheckout}
              className="space-y-6 border border-white/10 bg-[#101014] p-6 sm:p-8"
            >
              <div className="border-b border-white/10 pb-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8ff00]">
                  STEP 01 // SHIPPING & DISPATCH
                </p>
                <h1 className="mt-1 font-display text-2xl font-extrabold uppercase text-white">
                  CHECKOUT DETAILS
                </h1>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    FULL NAME
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Marcus Vance"
                    className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    EMAIL FOR TRACKING
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="buyer@kinetic09.studio"
                    className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                  STREET ADDRESS
                </label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    CITY
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    STATE
                  </label>
                  <input
                    required
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    ZIP
                  </label>
                  <input
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full border border-white/15 bg-[#08080a] px-3.5 py-2.5 text-sm text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                </div>
              </div>

              {/* Shipping Method */}
              <div>
                <p className="mb-2 font-mono text-[11px] uppercase text-zinc-400">
                  DELIVERY TIER
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setShippingMethod("standard")}
                    className={`flex items-center justify-between border p-3.5 text-left ${
                      shippingMethod === "standard"
                        ? "border-[#c8ff00] bg-[#c8ff00]/10"
                        : "border-white/15 bg-[#0b0b0e]"
                    }`}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-white">
                        STANDARD GROUND
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Free over $250 (3-5 days)
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#c8ff00]">
                      {totals.freeShippingUnlocked ? "FREE" : "$18.00"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod("express")}
                    className={`flex items-center justify-between border p-3.5 text-left ${
                      shippingMethod === "express"
                        ? "border-[#c8ff00] bg-[#c8ff00]/10"
                        : "border-white/15 bg-[#0b0b0e]"
                    }`}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-white">
                        EXPRESS AIR COURIER
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Priority 1-2 day dispatch
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-white">
                      $35.00
                    </span>
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="border border-[#ff2e4c]/50 bg-[#ff2e4c]/10 p-3 font-mono text-xs text-[#ff2e4c]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 bg-[#c8ff00] py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#08080a] transition-colors hover:bg-[#d8ff4d] disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? "LOCKING INVENTORY..."
                  : `LOCK STOCK & CONTINUE TO PAYMENT — ${formatCurrencyExact(totals.totalCents)}`}
              </button>
            </form>
          )}
        </div>

        {/* Right: Order Summary & Promo */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 border border-white/10 bg-[#101014] p-6">
            <h2 className="border-b border-white/10 pb-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff00]">
              ORDER SUMMARY
            </h2>

            <div className="mt-4 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center justify-between gap-3 border-b border-white/5 pb-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 border border-white/10 object-cover"
                    />
                    <div>
                      <p className="font-display text-xs font-bold text-white">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-400">
                        {item.size} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-white">
                    {formatCurrencyExact(item.priceCents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Input */}
            {!sandboxSession && (
              <div className="mt-5">
                <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase text-zinc-400">
                  <Tag className="h-3 w-3 text-[#c8ff00]" />
                  PROMO CODE (TRY <span className="text-white">KINETIC15</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="KINETIC15"
                    className="flex-1 border border-white/15 bg-[#08080a] px-3 py-2 font-mono text-xs uppercase text-white focus:border-[#c8ff00] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="border border-white/20 bg-white/10 px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-[#c8ff00] hover:text-[#08080a]"
                  >
                    APPLY
                  </button>
                </div>
                {promoError && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#ff2e4c]">
                    {promoError}
                  </p>
                )}
              </div>
            )}

            {/* Breakdown */}
            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 font-mono text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>SUBTOTAL</span>
                <span className="text-white">
                  {formatCurrencyExact(totals.subtotalCents)}
                </span>
              </div>
              {totals.discountCents > 0 && (
                <div className="flex justify-between text-[#c8ff00]">
                  <span>PROMO ({appliedPromo?.code})</span>
                  <span>-{formatCurrencyExact(totals.discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>SHIPPING</span>
                <span className="text-white">
                  {totals.shippingCents === 0
                    ? "FREE"
                    : formatCurrencyExact(totals.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>ESTIMATED TAX (8%)</span>
                <span className="text-white">
                  {formatCurrencyExact(totals.taxCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>TOTAL</span>
                <span className="text-[#c8ff00]">
                  {formatCurrencyExact(totals.totalCents)}
                </span>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 font-mono text-[10px] text-zinc-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#c8ff00]" />
              256-bit TLS encrypted payment & atomic PostgreSQL stock locking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
