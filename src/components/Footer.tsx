import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#08080a] no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight">
              <span className="flex h-7 w-7 items-center justify-center bg-[#c8ff00] font-mono text-xs font-bold text-[#08080a]">
                09
              </span>
              <span>
                KINETIC <span className="text-[#c8ff00]">//</span> 09
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
              Limited-edition technical footwear and storm-engineered apparel.
              Powered by Next.js 15, React 19, PostgreSQL + Drizzle ORM,
              real-time SSE stock telemetry, and Stripe Checkout.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 border border-white/10 bg-[#101014] px-3 py-1.5 font-mono text-[11px] text-zinc-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#c8ff00]" />
              SYSTEM ONLINE • PROMO CODES:{" "}
              <span className="text-[#c8ff00]">KINETIC15</span> /{" "}
              <span className="text-[#c8ff00]">DROP09</span>
            </div>
          </div>

          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-white">
              NAVIGATION
            </h3>
            <ul className="mt-4 space-y-2.5 font-mono text-xs text-zinc-400">
              <li>
                <Link href="/catalog" className="hover:text-[#c8ff00]">
                  DROP // 09 CATALOG
                </Link>
              </li>
              <li>
                <Link href="/lookbook" className="hover:text-[#c8ff00]">
                  EDITORIAL LOOKBOOK
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[#c8ff00]">
                  TRACK ORDER / INVOICES
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#c8ff00]">
                  ADMIN INVENTORY CONSOLE
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-white">
              DEMO ACCESS
            </h3>
            <div className="mt-4 space-y-2 font-mono text-xs text-zinc-400">
              <p>
                Buyer:{" "}
                <span className="text-zinc-200">buyer@kinetic09.studio</span>
              </p>
              <p>
                Admin:{" "}
                <span className="text-zinc-200">admin@kinetic09.studio</span>
              </p>
              <Link
                href="/login"
                className="mt-3 inline-block border border-[#c8ff00]/40 bg-[#c8ff00]/10 px-3 py-1.5 text-[11px] uppercase tracking-wider text-[#c8ff00] hover:bg-[#c8ff00] hover:text-[#08080a]"
              >
                1-CLICK DEMO LOGIN →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 font-mono text-[11px] text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} KINETIC // 09 STUDIO. ALL RIGHTS RESERVED.</p>
          <p>ENGINEERED WITH NEXT.JS 15 • DRIZZLE POSTGRES • STRIPE</p>
        </div>
      </div>
    </footer>
  );
}
