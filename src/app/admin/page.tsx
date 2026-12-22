"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  DollarSign,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import type { ProductDTO } from "@/lib/catalog";
import { formatCurrency, formatCurrencyExact, formatShortDate } from "@/lib/format";

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  totalCents: number;
  status: string;
  trackingNumber: string | null;
  createdAt: string;
}

export default function AdminPage() {
  const { user, authLoading, refreshAuth, notify } = useStore();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Create product form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSku, setNewSku] = useState("KN09-NEW-010");
  const [newTagline, setNewTagline] = useState("");
  const [newCategory, setNewCategory] = useState<
    "FOOTWEAR" | "OUTERWEAR" | "APPAREL" | "ACCESSORIES"
  >("FOOTWEAR");
  const [newPriceDollars, setNewPriceDollars] = useState("295");
  const [newColorway, setNewColorway] = useState("Obsidian / Volt");
  const [newMaterial, setNewMaterial] = useState("Ballistic Ripstop");
  const [newImage, setNewImage] = useState("/images/sneaker-apex-01.jpg");

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [pRes, oRes] = await Promise.all([
        fetch("/api/products?all=true", { cache: "no-store" }),
        fetch("/api/orders?scope=all", { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setProducts(pData.products ?? []);
      }
      if (oRes.ok) {
        const oData = await oRes.json();
        setOrders(oData.orders ?? []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAdminData();
    }
  }, [loadAdminData, user]);

  async function handleOneClickAdmin() {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoRole: "admin" }),
    });
    if (res.ok) {
      await refreshAuth();
      notify("Signed in as Demo Admin", "volt");
    }
  }

  async function handleOrderStatusChange(orderId: string, status: string) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      notify(`Order updated to ${status.toUpperCase()}`, "volt");
    } else {
      notify(data.error ?? "Invalid transition", "crimson");
    }
  }

  async function handleVariantStockBump(
    productId: string,
    variantId: string,
    nextStock: number
  ) {
    const safeStock = Math.max(0, nextStock);
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantUpdates: [{ variantId, stock: safeStock }],
      }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const nextVars = p.variants.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  stock: safeStock,
                  available: Math.max(0, safeStock - v.reserved),
                }
              : v
          );
          return {
            ...p,
            variants: nextVars,
            totalAvailable: nextVars.reduce((s, v) => s + v.available, 0),
          };
        })
      );
      notify("Variant inventory updated", "volt");
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        sku: newSku,
        tagline: newTagline,
        description: `${newTagline} Engineered in limited quantities for Drop // 09.`,
        category: newCategory,
        priceCents: Math.round(Number(newPriceDollars) * 100),
        colorway: newColorway,
        material: newMaterial,
        image: newImage,
        sizes: [
          { size: "S", stock: 5 },
          { size: "M", stock: 8 },
          { size: "L", stock: 6 },
        ],
        featured: true,
      }),
    });
    if (res.ok) {
      setShowNewForm(false);
      setNewName("");
      setNewTagline("");
      notify("New drop SKU published!", "volt");
      void loadAdminData();
    } else {
      const data = await res.json();
      notify(data.error ?? "Failed to create product", "crimson");
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 font-mono text-xs uppercase text-zinc-400">
        VERIFYING ADMIN CLEARANCE...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-[#c8ff00]" />
        <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-white">
          ADMIN CONSOLE LOCKED
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Recruiter or portfolio reviewer? Unlock the full Inventory, Drop
          Creator, and Order State Machine console in one click:
        </p>
        <button
          onClick={handleOneClickAdmin}
          className="mt-6 bg-[#c8ff00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-[#08080a] hover:bg-[#d8ff4d]"
        >
          1-CLICK DEMO ADMIN ACCESS
        </button>
      </div>
    );
  }

  const grossRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.totalCents, 0);
  const lowStockCount = products.filter((p) => p.totalAvailable <= 8).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8ff00]">
            KINETIC // 09 COMMAND CENTER
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white">
            ADMIN & INVENTORY CONSOLE
          </h1>
        </div>
        <button
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-2 bg-[#c8ff00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#08080a] hover:bg-[#d8ff4d]"
        >
          <Plus className="h-4 w-4" />
          {showNewForm ? "CLOSE FORM" : "NEW DROP SKU"}
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-white/10 bg-[#101014] p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">
              GROSS REVENUE
            </span>
            <DollarSign className="h-4 w-4 text-[#c8ff00]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            {formatCurrencyExact(grossRevenue)}
          </p>
        </div>
        <div className="border border-white/10 bg-[#101014] p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">
              TOTAL ORDERS
            </span>
            <ShoppingBag className="h-4 w-4 text-[#c8ff00]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            {orders.length}
          </p>
        </div>
        <div className="border border-white/10 bg-[#101014] p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">ACTIVE SKUS</span>
            <Package className="h-4 w-4 text-[#c8ff00]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            {products.length}
          </p>
        </div>
        <div className="border border-white/10 bg-[#101014] p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="font-mono text-[10px] uppercase">
              LOW STOCK ALERTS
            </span>
            <AlertTriangle className="h-4 w-4 text-[#ff2e4c]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#ff2e4c]">
            {lowStockCount}
          </p>
        </div>
      </div>

      {/* Create New Product Modal/Panel */}
      {showNewForm && (
        <form
          onSubmit={handleCreateProduct}
          className="mt-8 grid gap-4 border border-[#c8ff00]/50 bg-[#101014] p-6 sm:grid-cols-2"
        >
          <h2 className="sm:col-span-2 font-display text-xl font-bold uppercase text-[#c8ff00]">
            PUBLISH NEW DROP // 09 PRODUCT
          </h2>
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Product Name (e.g., TITAN CARBON VEST)"
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 text-sm text-white"
          />
          <input
            required
            value={newSku}
            onChange={(e) => setNewSku(e.target.value)}
            placeholder="SKU (e.g., KN09-OUT-010)"
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 font-mono text-sm text-white"
          />
          <input
            required
            value={newTagline}
            onChange={(e) => setNewTagline(e.target.value)}
            placeholder="Short technical tagline"
            className="sm:col-span-2 border border-white/15 bg-[#08080a] px-3 py-2.5 text-sm text-white"
          />
          <select
            value={newCategory}
            onChange={(e) =>
              setNewCategory(
                e.target.value as
                  | "FOOTWEAR"
                  | "OUTERWEAR"
                  | "APPAREL"
                  | "ACCESSORIES"
              )
            }
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 font-mono text-xs text-white"
          >
            <option value="FOOTWEAR">FOOTWEAR</option>
            <option value="OUTERWEAR">OUTERWEAR</option>
            <option value="APPAREL">APPAREL</option>
            <option value="ACCESSORIES">ACCESSORIES</option>
          </select>
          <input
            required
            type="number"
            min="10"
            value={newPriceDollars}
            onChange={(e) => setNewPriceDollars(e.target.value)}
            placeholder="Price (USD)"
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 font-mono text-sm text-white"
          />
          <input
            required
            value={newColorway}
            onChange={(e) => setNewColorway(e.target.value)}
            placeholder="Colorway"
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 text-sm text-white"
          />
          <select
            value={newImage}
            onChange={(e) => setNewImage(e.target.value)}
            className="border border-white/15 bg-[#08080a] px-3 py-2.5 font-mono text-xs text-white"
          >
            <option value="/images/sneaker-apex-01.jpg">Studio Sneaker</option>
            <option value="/images/jacket-shell-04.jpg">Studio Parka</option>
            <option value="/images/hoodie-heavy-05.jpg">Studio Hoodie</option>
            <option value="/images/cargo-tech-06.jpg">Studio Cargo</option>
            <option value="/images/bag-sling-07.jpg">Studio Sling Bag</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 bg-[#c8ff00] py-3 font-mono text-xs font-bold uppercase text-[#08080a]"
          >
            PUBLISH TO LIVE DROP
          </button>
        </form>
      )}

      {/* Order Fulfillment Table */}
      <section className="mt-10">
        <h2 className="mb-4 font-display text-2xl font-extrabold uppercase text-white">
          ORDER FULFILLMENT STATE MACHINE
        </h2>
        <div className="overflow-x-auto border border-white/10 bg-[#101014]">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#15151c] text-zinc-400">
                <th className="px-4 py-3">ORDER</th>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">DATE</th>
                <th className="px-4 py-3">TOTAL</th>
                <th className="px-4 py-3">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-bold text-[#c8ff00]">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-white">
                    {order.customerName}{" "}
                    <span className="text-zinc-500">({order.email})</span>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {formatShortDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-bold text-white">
                    {formatCurrencyExact(order.totalCents)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void handleOrderStatusChange(order.id, e.target.value)
                      }
                      className="border border-white/15 bg-[#08080a] px-2.5 py-1 text-xs uppercase text-white focus:border-[#c8ff00] focus:outline-none"
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="packed">packed</option>
                      <option value="shipped">shipped</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loadingData && orders.length === 0 && (
            <p className="p-6 text-center font-mono text-xs text-zinc-500">
              NO ORDERS YET.
            </p>
          )}
        </div>
      </section>

      {/* Variant Inventory Matrix */}
      <section className="mt-10">
        <h2 className="mb-4 font-display text-2xl font-extrabold uppercase text-white">
          LIVE VARIANT INVENTORY MATRIX
        </h2>
        <div className="space-y-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="border border-white/10 bg-[#101014] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    className="h-10 w-10 object-cover"
                  />
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {p.name}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-400">
                      {p.sku} • {formatCurrency(p.priceCents)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#c8ff00]">
                  TOTAL AVAILABLE: {p.totalAvailable}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {p.variants.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center gap-2 border border-white/10 bg-[#0a0a0d] px-3 py-1.5 font-mono text-xs"
                  >
                    <span className="text-zinc-400">{v.size}:</span>
                    <button
                      onClick={() =>
                        void handleVariantStockBump(p.id, v.id, v.stock - 1)
                      }
                      className="px-1 text-zinc-400 hover:text-white"
                    >
                      -
                    </button>
                    <span className="font-bold text-white">{v.stock}</span>
                    <button
                      onClick={() =>
                        void handleVariantStockBump(p.id, v.id, v.stock + 1)
                      }
                      className="px-1 text-[#c8ff00] hover:text-white"
                    >
                      +
                    </button>
                    {v.reserved > 0 && (
                      <span className="text-[10px] text-amber-400">
                        ({v.reserved} lock)
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
