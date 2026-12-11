"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ShoppingBag,
  Search,
  User,
  Menu,
  X,
  ShieldCheck,
  Heart,
  LogOut,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export function Navbar() {
  const { cartCount, openCart, user, logout, wishlistIds } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/catalog", label: "DROP // 09" },
    { href: "/catalog?category=FOOTWEAR", label: "FOOTWEAR" },
    { href: "/catalog?category=OUTERWEAR", label: "OUTERWEAR" },
    { href: "/lookbook", label: "LOOKBOOK" },
    { href: "/orders", label: "ORDERS" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full no-print">
      {/* Kinetic Marquee Ticker */}
      <div className="overflow-hidden border-b border-white/10 bg-[#c8ff00] py-1.5 text-[#08080a]">
        <div className="animate-marquee font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
          <span className="mx-6">
            DROP // 09 CARBON VELOCITY IS LIVE • LIMITED QUANTITIES
          </span>
          <span className="mx-6">
            FREE EXPRESS SHIPPING OVER $250 • USE CODE KINETIC15 FOR 15% OFF
          </span>
          <span className="mx-6">
            10-MINUTE CHECKOUT STOCK LOCK ACTIVE • STRIPE VERIFIED
          </span>
          <span className="mx-6">
            DROP // 09 CARBON VELOCITY IS LIVE • LIMITED QUANTITIES
          </span>
          <span className="mx-6">
            FREE EXPRESS SHIPPING OVER $250 • USE CODE KINETIC15 FOR 15% OFF
          </span>
          <span className="mx-6">
            10-MINUTE CHECKOUT STOCK LOCK ACTIVE • STRIPE VERIFIED
          </span>
        </div>
      </div>

      {/* Main Glass Navigation */}
      <div className="border-b border-white/10 bg-[#08080a]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-white"
          >
            <span className="flex h-7 w-7 items-center justify-center bg-[#c8ff00] font-mono text-xs font-bold text-[#08080a] transition-transform group-hover:rotate-6">
              09
            </span>
            <span className="tracking-wider">
              KINETIC <span className="text-[#c8ff00]">//</span> 09
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400 transition-colors hover:text-[#c8ff00]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-200 transition-colors hover:border-[#c8ff00]/60 hover:text-[#c8ff00]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#c8ff00]" />
              ADMIN
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/catalog"
              aria-label="Search catalog"
              className="flex h-9 w-9 items-center justify-center border border-white/10 bg-[#101014] text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
            >
              <Search className="h-4 w-4" />
            </Link>

            <Link
              href="/catalog?saved=true"
              aria-label="Saved drops"
              className="relative hidden h-9 w-9 items-center justify-center border border-white/10 bg-[#101014] text-zinc-300 transition-colors hover:border-white/30 hover:text-white sm:flex"
            >
              <Heart className="h-4 w-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center bg-[#ff2e4c] font-mono text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href={user.role === "admin" ? "/admin" : "/orders"}
                  className="flex h-9 items-center gap-2 border border-white/10 bg-[#101014] px-3 font-mono text-xs text-zinc-200 transition-colors hover:border-[#c8ff00]/60"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c8ff00]" />
                  <span className="max-w-[100px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                </Link>
                <button
                  onClick={() => void logout()}
                  title="Sign out"
                  className="flex h-9 w-9 items-center justify-center border border-white/10 bg-[#101014] text-zinc-400 transition-colors hover:border-[#ff2e4c]/60 hover:text-[#ff2e4c]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden h-9 items-center gap-1.5 border border-white/10 bg-[#101014] px-3 font-mono text-xs uppercase tracking-wider text-zinc-200 transition-colors hover:border-[#c8ff00]/60 hover:text-[#c8ff00] sm:flex"
              >
                <User className="h-3.5 w-3.5" />
                SIGN IN
              </Link>
            )}

            <button
              onClick={openCart}
              aria-label="Open bag"
              className="flex h-9 items-center gap-2 border border-[#c8ff00]/40 bg-[#c8ff00]/10 px-3 font-mono text-xs font-bold uppercase tracking-wider text-[#c8ff00] transition-all hover:bg-[#c8ff00] hover:text-[#08080a]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>BAG ({cartCount})</span>
            </button>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="flex h-9 w-9 items-center justify-center border border-white/10 bg-[#101014] text-zinc-200 md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#0c0c10] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-mono text-xs uppercase tracking-widest text-zinc-300 hover:text-[#c8ff00]"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="font-mono text-xs uppercase tracking-widest text-[#c8ff00]"
              >
                ADMIN CONSOLE
              </Link>
              <div className="mt-2 border-t border-white/10 pt-3">
                {user ? (
                  <button
                    onClick={() => {
                      void logout();
                      setMobileOpen(false);
                    }}
                    className="font-mono text-xs uppercase text-[#ff2e4c]"
                  >
                    SIGN OUT ({user.email})
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="font-mono text-xs uppercase text-white"
                  >
                    SIGN IN / DEMO ACCOUNTS →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
