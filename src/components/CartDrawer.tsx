"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, Trash2, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrency } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/pricing";

export function CartDrawer() {
  const {
    cart,
    cartSubtotalCents,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
  } = useStore();

  const progressPct = Math.min(
    100,
    Math.round((cartSubtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100)
  );
  const remainingForFree = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - cartSubtotalCents
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#0c0c10] text-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8ff00]">
                  DROP // 09 ALLOCATION
                </p>
                <h2 className="font-display text-xl font-bold tracking-tight">
                  YOUR BAG ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                onClick={closeCart}
                aria-label="Close bag"
                className="flex h-9 w-9 items-center justify-center border border-white/15 bg-[#14141a] text-zinc-400 transition-colors hover:border-white hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free shipping progress */}
            <div className="border-b border-white/10 bg-[#111116] px-6 py-3.5">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Truck className="h-3.5 w-3.5 text-[#c8ff00]" />
                  {remainingForFree === 0
                    ? "FREE EXPRESS SHIPPING UNLOCKED"
                    : `ADD ${formatCurrency(remainingForFree)} FOR FREE SHIPPING`}
                </span>
                <span className="text-[#c8ff00]">{progressPct}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden bg-white/10">
                <div
                  className="h-full bg-[#c8ff00] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center border border-white/10 bg-[#14141a] font-mono text-sm text-zinc-500">
                    00
                  </div>
                  <p className="font-display text-lg font-bold">
                    YOUR BAG IS EMPTY
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-zinc-400">
                    Secure limited-edition Drop // 09 pieces before stock
                    allocations run out.
                  </p>
                  <Link
                    href="/catalog"
                    onClick={closeCart}
                    className="mt-6 inline-flex items-center gap-2 bg-[#c8ff00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#08080a] transition-transform hover:scale-[1.02]"
                  >
                    EXPLORE DROP // 09
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-4 border border-white/10 bg-[#121218] p-3"
                    >
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="h-24 w-24 shrink-0 overflow-hidden border border-white/10 bg-[#0b0b0e]"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeCart}
                              className="font-display text-sm font-bold leading-tight hover:text-[#c8ff00]"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-1 font-mono text-[11px] uppercase text-zinc-400">
                              SIZE: <span className="text-white">{item.size}</span>
                            </p>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.variantId)}
                            aria-label={`Remove ${item.name}`}
                            className="text-zinc-500 transition-colors hover:text-[#ff2e4c]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-white/15 bg-[#0a0a0d]">
                            <button
                              onClick={() =>
                                updateQuantity(item.variantId, item.quantity - 1)
                              }
                              className="flex h-7 w-7 items-center justify-center text-zinc-400 hover:text-white"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.variantId, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.maxStock}
                              className="flex h-7 w-7 items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-bold text-white">
                            {formatCurrency(item.priceCents * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t border-white/10 bg-[#101014] p-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-mono text-xs uppercase text-zinc-400">
                    SUBTOTAL
                  </span>
                  <span className="font-mono text-lg font-bold text-white">
                    {formatCurrency(cartSubtotalCents)}
                  </span>
                </div>
                <p className="mb-4 flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#c8ff00]" />
                  Stock is locked for 10 minutes once you initiate checkout.
                </p>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="flex w-full items-center justify-center gap-2 bg-[#c8ff00] py-3.5 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#08080a] transition-all hover:bg-[#d8ff4d]"
                >
                  PROCEED TO CHECKOUT
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
