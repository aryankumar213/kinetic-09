"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  Lock,
  Sparkles,
  Layers,
} from "lucide-react";
import type { DropDTO, ProductDTO } from "@/lib/catalog";
import { CountdownTimer } from "./CountdownTimer";
import { ProductCard } from "./ProductCard";

interface HomeClientProps {
  initialProducts: ProductDTO[];
  drops: DropDTO[];
}

export function HomeClient({ initialProducts, drops }: HomeClientProps) {
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [sseConnected, setSseConnected] = useState(false);

  const liveDrop = drops.find((d) => d.status === "live") ?? drops[0];
  const upcomingDrop = drops.find((d) => d.status === "upcoming");

  useEffect(() => {
    const es = new EventSource("/api/drops/stream");
    es.onopen = () => setSseConnected(true);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          variants: Array<{
            id: string;
            productId: string;
            available: number;
            reserved: number;
          }>;
        };
        if (!Array.isArray(data.variants)) return;
        const map = new Map(data.variants.map((v) => [v.id, v]));
        setProducts((prev) =>
          prev.map((prod) => {
            const nextVars = prod.variants.map((v) => {
              const live = map.get(v.id);
              return live
                ? { ...v, available: live.available, reserved: live.reserved }
                : v;
            });
            return {
              ...prod,
              variants: nextVars,
              totalAvailable: nextVars.reduce((s, v) => s + v.available, 0),
            };
          })
        );
      } catch {
        // ignore parse error
      }
    };
    es.onerror = () => setSseConnected(false);
    return () => es.close();
  }, []);

  const totalUnitsRemaining = products.reduce(
    (sum, p) => sum + p.totalAvailable,
    0
  );
  const featuredProducts = products.slice(0, 4);

  const categories = [
    {
      name: "FOOTWEAR",
      count: products.filter((p) => p.category === "FOOTWEAR").length,
      image: "/images/sneaker-apex-01.jpg",
      tagline: "Carbon-plate runners & GTX trail prototypes",
    },
    {
      name: "OUTERWEAR",
      count: products.filter((p) => p.category === "OUTERWEAR").length,
      image: "/images/jacket-shell-04.jpg",
      tagline: "3L GORE-TEX Pro seam-taped storm shells",
    },
    {
      name: "APPAREL",
      count: products.filter((p) => p.category === "APPAREL").length,
      image: "/images/hoodie-heavy-05.jpg",
      tagline: "520gsm French terry & Schoeller cargos",
    },
    {
      name: "ACCESSORIES",
      count: products.filter((p) => p.category === "ACCESSORIES").length,
      image: "/images/bag-sling-07.jpg",
      tagline: "Dyneema DCF slings & anodized hardware",
    },
  ];

  return (
    <div className="flex flex-col">
      {/* HERO CAMPAIGN SECTION */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src={liveDrop?.heroImage ?? "/images/hero-drop.jpg"}
            alt="KINETIC // 09 Hero Campaign"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08080a] via-[#08080a]/80 to-[#08080a]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-transparent to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="grid items-end gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-8"
            >
              <div className="mb-5 inline-flex items-center gap-2.5 border border-[#c8ff00]/40 bg-[#08080a]/80 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#c8ff00]" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff00]">
                  {liveDrop?.code ?? "DROP // 09"} — LIVE ALLOCATION
                </span>
              </div>

              <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl lg:text-8xl">
                CARBON <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c8ff00] via-white to-zinc-400">
                  VELOCITY
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                {liveDrop?.subtitle ??
                  "Engineered footwear & storm-sealed outerwear built for nocturnal urban transit."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2.5 bg-[#c8ff00] px-7 py-4 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#08080a] transition-transform hover:scale-[1.02]"
                >
                  SHOP DROP // 09
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/lookbook"
                  className="inline-flex items-center gap-2 border border-white/20 bg-[#101014]/80 px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:border-[#c8ff00] hover:text-[#c8ff00]"
                >
                  LOOKBOOK ARCHIVE
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            {/* Live Drop Telemetry Card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="lg:col-span-4"
            >
              <div className="border border-white/15 bg-[#0c0c10]/90 p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                    <Activity
                      className={`h-3.5 w-3.5 ${
                        sseConnected ? "text-[#c8ff00]" : "text-zinc-500"
                      }`}
                    />
                    LIVE DROP TELEMETRY
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#c8ff00]">
                    {sseConnected ? "SSE CONNECTED" : "SYNCING"}
                  </span>
                </div>

                <div className="mt-4">
                  {liveDrop?.endsAt && (
                    <CountdownTimer
                      targetIso={liveDrop.endsAt}
                      label="WINDOW CLOSES IN"
                    />
                  )}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-zinc-500">
                      GLOBAL STOCK LEFT
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white">
                      {totalUnitsRemaining}{" "}
                      <span className="text-xs font-normal text-[#c8ff00]">
                        UNITS
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase text-zinc-500">
                      CHECKOUT LOCK
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold text-white">
                      <Lock className="h-3.5 w-3.5 text-[#c8ff00]" />
                      10 MIN TTL
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ENGINEERING VALUE PROPS */}
      <section className="border-b border-white/10 bg-[#0b0b0e]">
        <div className="mx-auto grid max-w-7xl divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-start gap-3.5 px-6 py-5">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#c8ff00]" />
            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                ATOMIC STOCK RESERVATION
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                10-minute checkout locks prevent overselling during high-traffic
                drops.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 px-6 py-5">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#c8ff00]" />
            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                VERIFIED STRIPE CHECKOUT
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Idempotent webhook processing with instant test-mode & sandbox
                support.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 px-6 py-5">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[#c8ff00]" />
            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                REAL-TIME INVENTORY STREAM
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Server-Sent Events sync variant availability live across open
                sessions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED DROP GRID */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
              CURATED ALLOCATION
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              FEATURED DROP // 09
            </h2>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-300 transition-colors hover:text-[#c8ff00]"
          >
            VIEW ALL {products.length} PIECES
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      </section>

      {/* CATEGORY BENTO GRID */}
      <section className="border-y border-white/10 bg-[#0b0b0f] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
              TECHNICAL DIVISIONS
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-white">
              SHOP BY CATEGORY
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                href={`/catalog?category=${cat.name}`}
                className="group relative overflow-hidden border border-white/10 bg-[#121218]"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/30 to-transparent" />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#c8ff00]">
                      0{cat.count} ITEMS
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#c8ff00]" />
                  </div>
                  <h3 className="mt-1 font-display text-xl font-extrabold text-white">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{cat.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING DROP // 10 TEASER */}
      {upcomingDrop && (
        <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 border border-white/15 bg-[#101014] p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-block border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-300">
                NEXT RELEASE • {upcomingDrop.code}
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
                {upcomingDrop.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
                {upcomingDrop.subtitle} Preview the lookbook or check live
                restocks in our catalog.
              </p>
              <div className="mt-6">
                <CountdownTimer
                  targetIso={upcomingDrop.startsAt}
                  label="PROTOTYPE LAUNCH IN"
                />
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/lookbook"
                  className="inline-flex items-center gap-2 bg-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#08080a] transition-colors hover:bg-[#c8ff00]"
                >
                  PREVIEW LOOKBOOK
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 border border-white/20 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:border-[#c8ff00] hover:text-[#c8ff00]"
                >
                  UNLOCK DEMO ACCESS
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="overflow-hidden border border-white/10 bg-[#09090c]">
                <img
                  src={upcomingDrop.heroImage}
                  alt={upcomingDrop.title}
                  className="aspect-square w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
