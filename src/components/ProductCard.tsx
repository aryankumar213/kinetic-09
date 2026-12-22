"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Plus, Zap } from "lucide-react";
import type { ProductDTO } from "@/lib/catalog";
import { formatCurrency } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";

interface ProductCardProps {
  product: ProductDTO;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { addToCart, wishlistIds, toggleWishlist } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const availableVariants = product.variants.filter((v) => v.available > 0);
  const lowStock = product.totalAvailable > 0 && product.totalAvailable <= 6;
  const soldOut = product.totalAvailable === 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
      className="group relative flex flex-col border border-white/10 bg-[#101014] transition-colors hover:border-white/25"
    >
      {/* Image Frame */}
      <div className="relative aspect-square overflow-hidden bg-[#0c0c0f]">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={product.images[0] ?? "/images/sneaker-apex-01.jpg"}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.badge && (
            <span className="bg-[#08080a]/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#c8ff00] backdrop-blur-md">
              {product.badge}
            </span>
          )}
          {lowStock && (
            <span className="flex items-center gap-1 bg-[#ff2e4c] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              <Zap className="h-2.5 w-2.5" />
              {product.totalAvailable} LEFT
            </span>
          )}
          {soldOut && (
            <span className="bg-zinc-900/95 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              SOLD OUT
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          onClick={() => void toggleWishlist(product.id)}
          aria-label="Save to wishlist"
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center border backdrop-blur-md transition-colors ${
            isWishlisted
              ? "border-[#ff2e4c] bg-[#ff2e4c]/20 text-[#ff2e4c]"
              : "border-white/15 bg-[#08080a]/75 text-zinc-300 hover:border-white/40 hover:text-white"
          }`}
        >
          <Heart
            className="h-3.5 w-3.5"
            fill={isWishlisted ? "currentColor" : "none"}
          />
        </button>

        {/* Hover Quick-Add Size Bar */}
        {!soldOut && (
          <div className="absolute inset-x-0 bottom-0 translate-y-full border-t border-white/10 bg-[#08080a]/92 p-3 backdrop-blur-md transition-transform duration-200 group-hover:translate-y-0">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              <span>QUICK ADD SIZE</span>
              <span className="text-[#c8ff00]">+ BAG</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableVariants.slice(0, 5).map((v) => (
                <button
                  key={v.id}
                  onClick={() =>
                    addToCart({
                      variantId: v.id,
                      productId: product.id,
                      slug: product.slug,
                      name: product.name,
                      image: product.images[0] ?? "/images/sneaker-apex-01.jpg",
                      size: v.size,
                      priceCents: product.priceCents,
                      maxStock: v.available,
                    })
                  }
                  className="inline-flex items-center gap-1 border border-white/15 bg-[#16161d] px-2 py-1 font-mono text-[10px] font-medium text-white transition-colors hover:border-[#c8ff00] hover:bg-[#c8ff00] hover:text-[#08080a]"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {v.size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            <span>{product.category}</span>
            <span>{product.sku}</span>
          </div>
          <Link
            href={`/product/${product.slug}`}
            className="mt-1.5 block font-display text-base font-bold tracking-tight text-white transition-colors group-hover:text-[#c8ff00]"
          >
            {product.name}
          </Link>
          <p className="mt-1 line-clamp-1 text-xs text-zinc-400">
            {product.tagline}
          </p>
        </div>

        <div className="mt-4 flex items-baseline justify-between border-t border-white/5 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-base font-bold text-white">
              {formatCurrency(product.priceCents)}
            </span>
            {product.compareAtCents && (
              <span className="font-mono text-xs text-zinc-500 line-through">
                {formatCurrency(product.compareAtCents)}
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] uppercase text-zinc-400">
            {product.colorway.split("/")[0].trim()}
          </span>
        </div>
      </div>
    </motion.article>
  );
}
