"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Check,
  Heart,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
  X,
  Zap,
} from "lucide-react";
import type { ProductDTO } from "@/lib/catalog";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "./ProductCard";

interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  fitFeedback: string;
  comment: string;
  verified: boolean;
  createdAt: string;
}

interface ProductDetailClientProps {
  initialProduct: ProductDTO;
  initialReviews: ReviewDTO[];
  relatedProducts: ProductDTO[];
}

export function ProductDetailClient({
  initialProduct,
  initialReviews,
  relatedProducts,
}: ProductDetailClientProps) {
  const { addToCart, wishlistIds, toggleWishlist, user, notify } = useStore();
  const [product, setProduct] = useState<ProductDTO>(initialProduct);
  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);

  const firstInStock =
    product.variants.find((v) => v.available > 0) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstInStock?.id ?? ""
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showCadOverlay, setShowCadOverlay] = useState(false);

  // Restock alert form
  const [restockEmail, setRestockEmail] = useState(user?.email ?? "");
  const [restockSubmitted, setRestockSubmitted] = useState<string | null>(null);

  // Review form
  const [reviewAuthor, setReviewAuthor] = useState(user?.name ?? "");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewFit, setReviewFit] = useState<
    "Runs Small" | "True to Size" | "Oversized"
  >("True to Size");
  const [reviewComment, setReviewComment] = useState("");
  const [postingReview, setPostingReview] = useState(false);

  useEffect(() => {
    const es = new EventSource("/api/drops/stream");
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
        const map = new Map(
          data.variants
            .filter((v) => v.productId === product.id)
            .map((v) => [v.id, v])
        );
        if (map.size === 0) return;
        setProduct((prev) => {
          const nextVars = prev.variants.map((v) => {
            const live = map.get(v.id);
            return live
              ? { ...v, available: live.available, reserved: live.reserved }
              : v;
          });
          return {
            ...prev,
            variants: nextVars,
            totalAvailable: nextVars.reduce((s, v) => s + v.available, 0),
          };
        });
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [product.id]);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const isWishlisted = wishlistIds.includes(product.id);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        ).toFixed(1)
      : "5.0";

  async function handleRestockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedVariant) return;
    const res = await fetch("/api/restock-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: restockEmail,
        productId: product.id,
        size: selectedVariant.size,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRestockSubmitted(data.message);
      notify("Restock alert registered!", "volt");
    } else {
      notify(data.error ?? "Failed to save alert", "crimson");
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPostingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: user?.name || reviewAuthor || "Verified Runner",
          rating: reviewRating,
          fitFeedback: reviewFit,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setReviewComment("");
        notify("Review published!", "volt");
      } else {
        notify(data.error ?? "Unable to publish review", "crimson");
      }
    } finally {
      setPostingReview(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-8 flex items-center justify-between">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-400 transition-colors hover:text-[#c8ff00]"
        >
          <ArrowLeft className="h-4 w-4" />
          BACK TO DROP // 09
        </Link>
        <span className="font-mono text-xs text-zinc-500">{product.sku}</span>
      </div>

      {/* Main Split Layout */}
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left Studio Gallery */}
        <div className="lg:col-span-7">
          <div className="relative aspect-square overflow-hidden border border-white/15 bg-[#0e0e12]">
            <img
              src={product.images[0] ?? "/images/sneaker-apex-01.jpg"}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />

            {/* Top Tag */}
            <div className="absolute left-4 top-4 flex gap-2">
              {product.badge && (
                <span className="bg-[#08080a]/90 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#c8ff00] backdrop-blur-md">
                  {product.badge}
                </span>
              )}
            </div>

            {/* CAD Telemetry Overlay Toggle */}
            <button
              onClick={() => setShowCadOverlay((v) => !v)}
              className={`absolute bottom-4 right-4 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest backdrop-blur-md transition-colors ${
                showCadOverlay
                  ? "border-[#c8ff00] bg-[#c8ff00] text-[#08080a]"
                  : "border-white/20 bg-[#08080a]/80 text-white hover:border-[#c8ff00]"
              }`}
            >
              {showCadOverlay ? "HIDE SPEC OVERLAY" : "SPEC TELEMETRY"}
            </button>

            {showCadOverlay && (
              <div className="pointer-events-none absolute inset-4 flex flex-col justify-end border border-[#c8ff00]/30 p-4">
                <div className="grid grid-cols-2 gap-2 border border-[#c8ff00]/30 bg-[#08080a]/85 p-3 font-mono text-[11px] backdrop-blur-md">
                  <div>
                    <span className="text-zinc-500">MATERIAL:</span>{" "}
                    <span className="text-white">{product.material}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">COLORWAY:</span>{" "}
                    <span className="text-[#c8ff00]">{product.colorway}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Technical Specs Grid */}
          <div className="mt-6 border border-white/10 bg-[#101014] p-6">
            <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff00]">
              TECHNICAL SPECIFICATIONS
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {Object.entries(product.specs).map(([key, val]) => (
                <div
                  key={key}
                  className="border-b border-white/10 pb-3"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {key}
                  </p>
                  <p className="mt-1 font-mono text-xs font-medium text-white">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Purchase Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 border border-white/10 bg-[#101014] p-6 sm:p-8">
            <div className="flex items-center justify-between font-mono text-xs text-zinc-400">
              <span>{product.category}</span>
              <span className="flex items-center gap-1 text-[#c8ff00]">
                <Star className="h-3.5 w-3.5 fill-current" />
                {avgRating} ({reviews.length})
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight text-white">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-zinc-300">{product.tagline}</p>

            {/* Price */}
            <div className="mt-5 flex items-baseline gap-3 border-b border-white/10 pb-5">
              <span className="font-mono text-3xl font-bold text-white">
                {formatCurrency(product.priceCents)}
              </span>
              {product.compareAtCents && (
                <span className="font-mono text-base text-zinc-500 line-through">
                  {formatCurrency(product.compareAtCents)}
                </span>
              )}
              <span className="ml-auto font-mono text-[11px] uppercase text-zinc-400">
                {product.colorway}
              </span>
            </div>

            {/* Size Selector */}
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  SELECT SIZE
                </span>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-zinc-400 underline decoration-zinc-600 underline-offset-4 hover:text-[#c8ff00]"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  SIZE GUIDE
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {product.variants.map((v) => {
                  const selected = v.id === selectedVariant?.id;
                  const out = v.available === 0;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`relative flex flex-col items-center justify-center border py-2.5 font-mono text-xs transition-all ${
                        selected
                          ? "border-[#c8ff00] bg-[#c8ff00]/15 text-[#c8ff00]"
                          : out
                            ? "border-white/10 bg-[#0b0b0e] text-zinc-600 hover:border-white/25"
                            : "border-white/15 bg-[#15151c] text-white hover:border-white/40"
                      }`}
                    >
                      <span className={out ? "line-through" : "font-bold"}>
                        {v.size}
                      </span>
                      <span className="mt-0.5 text-[9px] uppercase">
                        {out
                          ? "OUT"
                          : v.available <= 3
                            ? `${v.available} LEFT`
                            : `${v.available} IN STOCK`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedVariant && selectedVariant.reserved > 0 && (
                <p className="mt-2.5 flex items-center gap-1.5 font-mono text-[11px] text-amber-400">
                  <Zap className="h-3.5 w-3.5" />
                  {selectedVariant.reserved} unit
                  {selectedVariant.reserved > 1 ? "s" : ""} currently locked in
                  active checkouts.
                </p>
              )}
            </div>

            {/* Add to Bag OR Restock Alert */}
            <div className="mt-6">
              {selectedVariant && selectedVariant.available > 0 ? (
                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      addToCart({
                        variantId: selectedVariant.id,
                        productId: product.id,
                        slug: product.slug,
                        name: product.name,
                        image:
                          product.images[0] ?? "/images/sneaker-apex-01.jpg",
                        size: selectedVariant.size,
                        priceCents: product.priceCents,
                        maxStock: selectedVariant.available,
                      })
                    }
                    className="flex-1 bg-[#c8ff00] py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#08080a] transition-all hover:bg-[#d8ff4d]"
                  >
                    ADD TO BAG — {formatCurrency(product.priceCents)}
                  </button>
                  <button
                    onClick={() => void toggleWishlist(product.id)}
                    aria-label="Save to wishlist"
                    className={`flex w-14 items-center justify-center border transition-colors ${
                      isWishlisted
                        ? "border-[#ff2e4c] bg-[#ff2e4c]/15 text-[#ff2e4c]"
                        : "border-white/15 bg-[#14141a] text-white hover:border-white/40"
                    }`}
                  >
                    <Heart
                      className="h-5 w-5"
                      fill={isWishlisted ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              ) : (
                <div className="border border-[#ff2e4c]/40 bg-[#ff2e4c]/10 p-4">
                  <p className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#ff2e4c]">
                    <Bell className="h-4 w-4" />
                    SIZE {selectedVariant?.size} IS SOLD OUT — NOTIFY ON RESTOCK
                  </p>
                  {restockSubmitted ? (
                    <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-[#c8ff00]">
                      <Check className="h-4 w-4" />
                      {restockSubmitted}
                    </p>
                  ) : (
                    <form
                      onSubmit={handleRestockSubmit}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        type="email"
                        required
                        value={restockEmail}
                        onChange={(e) => setRestockEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="flex-1 border border-white/15 bg-[#08080a] px-3 py-2 font-mono text-xs text-white focus:border-[#c8ff00] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-[#08080a] hover:bg-[#c8ff00]"
                      >
                        ALERT ME
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Description & Trust Badges */}
            <p className="mt-6 text-sm leading-relaxed text-zinc-400">
              {product.description}
            </p>

            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 font-mono text-[11px] text-zinc-300">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#c8ff00]" />
                Free express shipping on orders over $250
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#c8ff00]" />
                10-minute checkout inventory reservation guarantee
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Fit Feedback */}
      <section className="mt-16 border-t border-white/10 pt-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
              FIELD TESTING
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold uppercase text-white">
              VERIFIED REVIEWS ({reviews.length})
            </h2>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 space-y-4 border border-white/10 bg-[#101014] p-5"
            >
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                SUBMIT FIT REPORT
              </h3>
              {!user && (
                <input
                  type="text"
                  required
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Your name (e.g., Alex M.)"
                  className="w-full border border-white/15 bg-[#08080a] px-3 py-2 font-mono text-xs text-white focus:border-[#c8ff00] focus:outline-none"
                />
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                    RATING
                  </label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full border border-white/15 bg-[#08080a] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value={5}>5 / 5 ★</option>
                    <option value={4}>4 / 5 ★</option>
                    <option value={3}>3 / 5 ★</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                    FIT FEEDBACK
                  </label>
                  <select
                    value={reviewFit}
                    onChange={(e) =>
                      setReviewFit(
                        e.target.value as
                          | "Runs Small"
                          | "True to Size"
                          | "Oversized"
                      )
                    }
                    className="w-full border border-white/15 bg-[#08080a] px-3 py-2 font-mono text-xs text-white"
                  >
                    <option value="True to Size">True to Size</option>
                    <option value="Runs Small">Runs Small</option>
                    <option value="Oversized">Oversized</option>
                  </select>
                </div>
              </div>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share build quality, weatherproofing, or sizing notes..."
                className="w-full border border-white/15 bg-[#08080a] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#c8ff00] focus:outline-none"
              />
              <button
                type="submit"
                disabled={postingReview}
                className="w-full bg-white py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#08080a] hover:bg-[#c8ff00] disabled:opacity-50"
              >
                {postingReview ? "PUBLISHING..." : "POST REVIEW"}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="border border-white/10 bg-[#101014] p-8 text-center font-mono text-xs text-zinc-400">
                NO REVIEWS YET FOR THIS RELEASE. BE THE FIRST TO REPORT FIT.
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="border border-white/10 bg-[#101014] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-white">
                        {rev.authorName}
                      </span>
                      {rev.verified && (
                        <span className="bg-[#c8ff00]/15 px-2 py-0.5 font-mono text-[10px] uppercase text-[#c8ff00]">
                          VERIFIED
                        </span>
                      )}
                      <span className="border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                        {rev.fitFeedback}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {formatShortDate(rev.createdAt)}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-0.5 text-[#c8ff00]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-zinc-300">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Drops */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-12">
          <h2 className="mb-6 font-display text-2xl font-extrabold uppercase text-white">
            COMPLETE THE KIT
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item, idx) => (
              <ProductCard key={item.id} product={item} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg border border-white/20 bg-[#101014] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold uppercase text-white">
                KINETIC // 09 SIZING MATRIX
              </h3>
              <button
                onClick={() => setSizeGuideOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400">
                    <th className="py-2">US</th>
                    <th className="py-2">EU</th>
                    <th className="py-2">FOOT (CM)</th>
                    <th className="py-2">APPAREL CHEST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-200">
                  <tr>
                    <td className="py-2">US 8 / S</td>
                    <td className="py-2">41</td>
                    <td className="py-2">26.0 cm</td>
                    <td className="py-2">36–38 in</td>
                  </tr>
                  <tr>
                    <td className="py-2">US 9 / M</td>
                    <td className="py-2">42.5</td>
                    <td className="py-2">27.0 cm</td>
                    <td className="py-2">39–41 in</td>
                  </tr>
                  <tr>
                    <td className="py-2">US 10 / L</td>
                    <td className="py-2">44</td>
                    <td className="py-2">28.0 cm</td>
                    <td className="py-2">42–44 in</td>
                  </tr>
                  <tr>
                    <td className="py-2">US 11 / XL</td>
                    <td className="py-2">45</td>
                    <td className="py-2">29.0 cm</td>
                    <td className="py-2">45–47 in</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
