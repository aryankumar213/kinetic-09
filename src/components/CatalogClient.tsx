"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Heart, X } from "lucide-react";
import type { ProductDTO } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { useStore } from "@/components/providers/StoreProvider";

const CATEGORIES = ["ALL", "FOOTWEAR", "OUTERWEAR", "APPAREL", "ACCESSORIES"];

export function CatalogClient({
  initialProducts,
}: {
  initialProducts: ProductDTO[];
}) {
  const searchParams = useSearchParams();
  const { wishlistIds } = useStore();

  const initialCat =
    searchParams.get("category")?.toUpperCase() || "ALL";
  const initialSavedOnly = searchParams.get("saved") === "true";

  const [category, setCategory] = useState(
    CATEGORIES.includes(initialCat) ? initialCat : "ALL"
  );
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [inStockOnly, setInStockOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(initialSavedOnly);
  const [selectedSize, setSelectedSize] = useState<string>("ALL");

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    for (const p of initialProducts) {
      for (const v of p.variants) set.add(v.size);
    }
    return ["ALL", ...Array.from(set)];
  }, [initialProducts]);

  const filtered = useMemo(() => {
    let list = [...initialProducts];

    if (category !== "ALL") {
      list = list.filter((p) => p.category.toUpperCase() === category);
    }
    if (savedOnly) {
      list = list.filter((p) => wishlistIds.includes(p.id));
    }
    if (inStockOnly) {
      list = list.filter((p) => p.totalAvailable > 0);
    }
    if (selectedSize !== "ALL") {
      list = list.filter((p) =>
        p.variants.some((v) => v.size === selectedSize && v.available > 0)
      );
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.colorway.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => a.priceCents - b.priceCents);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.priceCents - a.priceCents);
    }

    return list;
  }, [
    category,
    inStockOnly,
    initialProducts,
    query,
    savedOnly,
    selectedSize,
    sortBy,
    wishlistIds,
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
          KINETIC // 09 ARCHIVE
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            DROP // 09 CATALOG
          </h1>
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">
            SHOWING {filtered.length} OF {initialProducts.length} RELEASES
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-4 border border-white/10 bg-[#101014] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                  category === cat
                    ? "bg-[#c8ff00] text-[#08080a]"
                    : "border border-white/10 bg-[#16161d] text-zinc-300 hover:border-white/30 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SKU, Gore-Tex, Carbon..."
                className="w-full border border-white/15 bg-[#0a0a0d] py-2 pl-9 pr-8 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-[#c8ff00] focus:outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "price-asc" | "price-desc"
                )
              }
              className="border border-white/15 bg-[#0a0a0d] px-3 py-2 font-mono text-xs uppercase text-zinc-200 focus:border-[#c8ff00] focus:outline-none"
            >
              <option value="featured">SORT: FEATURED</option>
              <option value="price-asc">PRICE: LOW TO HIGH</option>
              <option value="price-desc">PRICE: HIGH TO LOW</option>
            </select>
          </div>
        </div>

        {/* Secondary Size & Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 font-mono text-[10px] uppercase text-zinc-500">
              <SlidersHorizontal className="h-3 w-3" />
              SIZE:
            </span>
            {allSizes.map((sz) => (
              <button
                key={sz}
                onClick={() => setSelectedSize(sz)}
                className={`px-2 py-1 font-mono text-[10px] uppercase transition-colors ${
                  selectedSize === sz
                    ? "border border-[#c8ff00] bg-[#c8ff00]/15 text-[#c8ff00]"
                    : "border border-white/10 bg-[#0b0b0e] text-zinc-400 hover:text-white"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setInStockOnly((v) => !v)}
              className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                inStockOnly
                  ? "border-[#c8ff00] bg-[#c8ff00]/15 text-[#c8ff00]"
                  : "border-white/15 text-zinc-400 hover:text-white"
              }`}
            >
              IN STOCK ONLY
            </button>
            <button
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                savedOnly
                  ? "border-[#ff2e4c] bg-[#ff2e4c]/15 text-[#ff2e4c]"
                  : "border-white/15 text-zinc-400 hover:text-white"
              }`}
            >
              <Heart className="h-3 w-3" />
              SAVED ({wishlistIds.length})
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-12 border border-white/10 bg-[#101014] px-6 py-16 text-center">
          <p className="font-display text-xl font-bold text-white">
            NO MATCHING RELEASES FOUND
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Try clearing your size filter or search query.
          </p>
          <button
            onClick={() => {
              setCategory("ALL");
              setQuery("");
              setSelectedSize("ALL");
              setInStockOnly(false);
              setSavedOnly(false);
            }}
            className="mt-6 bg-[#c8ff00] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#08080a]"
          >
            RESET FILTERS
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
