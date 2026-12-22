import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getCatalogProducts } from "@/lib/catalog";
import { formatCurrency } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LookbookPage() {
  const products = await getCatalogProducts();
  const findById = (id: string) => products.find((p) => p.id === id);

  const looks = [
    {
      code: "LOOK // 01",
      title: "NOCTURNAL TRANSIT SYSTEM",
      description:
        "3-Layer Gore-Tex storm protection paired with articulated Schoeller cargos and dual-density carbon runners for wet-pavement velocity.",
      hero: "/images/jacket-shell-04.jpg",
      pieces: [
        findById("prod-shell-04"),
        findById("prod-cargo-06"),
        findById("prod-apex-01"),
      ].filter(Boolean),
    },
    {
      code: "LOOK // 02",
      title: "HEAVYWEIGHT CONCRETE UNIFORM",
      description:
        "520gsm enzyme-washed French terry anchored by waterproof Dyneema EDC storage and Vibram trail traction.",
      hero: "/images/hoodie-heavy-05.jpg",
      pieces: [
        findById("prod-hoodie-05"),
        findById("prod-bag-07"),
        findById("prod-monolith-03"),
      ].filter(Boolean),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
          EDITORIAL ARCHIVE
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-6xl">
          DROP // 09 LOOKBOOK
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-zinc-400">
          Modular technical silhouettes engineered to layer seamlessly across
          inclement urban environments. Click any piece below to inspect specs
          or add directly to your bag.
        </p>
      </div>

      <div className="mt-12 space-y-16">
        {looks.map((look) => (
          <section
            key={look.code}
            className="grid gap-8 border border-white/10 bg-[#101014] p-6 lg:grid-cols-12 lg:p-8"
          >
            <div className="lg:col-span-6">
              <div className="relative aspect-square overflow-hidden border border-white/10 bg-[#0b0b0e]">
                <img
                  src={look.hero}
                  alt={look.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-4 top-4 bg-[#08080a]/90 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#c8ff00]">
                  {look.code}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                  {look.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {look.description}
                </p>

                <div className="mt-8 space-y-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                    FEATURED GARMENTS IN THIS LOOK
                  </p>
                  {look.pieces.map((piece) =>
                    piece ? (
                      <Link
                        key={piece.id}
                        href={`/product/${piece.slug}`}
                        className="group flex items-center justify-between gap-4 border border-white/10 bg-[#15151c] p-3 transition-colors hover:border-[#c8ff00]"
                      >
                        <div className="flex items-center gap-3.5">
                          <img
                            src={piece.images[0]}
                            alt={piece.name}
                            className="h-14 w-14 border border-white/10 object-cover"
                          />
                          <div>
                            <p className="font-display text-sm font-bold text-white group-hover:text-[#c8ff00]">
                              {piece.name}
                            </p>
                            <p className="font-mono text-[11px] text-zinc-400">
                              {piece.colorway} • {piece.totalAvailable} left
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                          <span>{formatCurrency(piece.priceCents)}</span>
                          <ArrowUpRight className="h-4 w-4 text-[#c8ff00]" />
                        </div>
                      </Link>
                    ) : null
                  )}
                </div>
              </div>

              <div className="mt-8">
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2 bg-[#c8ff00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-[#08080a] hover:bg-[#d8ff4d]"
                >
                  SHOP FULL ARCHIVE
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
