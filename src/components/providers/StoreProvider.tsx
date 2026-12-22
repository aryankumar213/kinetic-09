"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  priceCents: number;
  quantity: number;
  maxStock: number;
}

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: "buyer" | "admin";
}

interface ToastItem {
  id: string;
  message: string;
  tone: "volt" | "crimson" | "neutral";
}

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotalCents: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  user: AuthUser | null;
  authLoading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  notify: (message: string, tone?: "volt" | "crimson" | "neutral") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = "kinetic09_cart_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, tone: "volt" | "crimson" | "neutral" = "volt") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        if (data.user) {
          const wRes = await fetch("/api/wishlist", { cache: "no-store" });
          if (wRes.ok) {
            const wData = await wRes.json();
            setWishlistIds(wData.productIds ?? []);
          }
        } else {
          setWishlistIds([]);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore invalid storage
    }
    setHydrated(true);
    void refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart, hydrated]);

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((c) => c.variantId === item.variantId);
        if (existing) {
          const nextQty = Math.min(item.maxStock, existing.quantity + qty);
          return prev.map((c) =>
            c.variantId === item.variantId ? { ...c, quantity: nextQty } : c
          );
        }
        return [
          ...prev,
          { ...item, quantity: Math.min(item.maxStock, Math.max(1, qty)) },
        ];
      });
      setIsCartOpen(true);
      notify(`Added ${item.name} (${item.size}) to bag`, "volt");
    },
    [notify]
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((c) => c.variantId !== variantId);
      }
      return prev.map((c) =>
        c.variantId === variantId
          ? { ...c, quantity: Math.min(c.maxStock, quantity) }
          : c
      );
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((c) => c.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWishlistIds([]);
    notify("Signed out of KINETIC // 09", "neutral");
  }, [notify]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        notify("Sign in (or use 1-Click Demo) to save drops", "crimson");
        return;
      }
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds((prev) =>
          data.saved
            ? [...new Set([...prev, productId])]
            : prev.filter((id) => id !== productId)
        );
        notify(
          data.saved ? "Saved to your Drop Vault" : "Removed from Drop Vault",
          "volt"
        );
      }
    },
    [notify, user]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotalCents = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    cart,
    cartCount,
    cartSubtotalCents,
    isCartOpen,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    user,
    authLoading,
    refreshAuth,
    logout,
    wishlistIds,
    toggleWishlist,
    notify,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Brutalist Toast Stack */}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2 no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto border px-4 py-3 font-mono text-xs uppercase tracking-wider shadow-2xl backdrop-blur-md transition-all ${
              t.tone === "volt"
                ? "border-[#c8ff00]/60 bg-[#101014]/95 text-[#c8ff00]"
                : t.tone === "crimson"
                  ? "border-[#ff2e4c]/60 bg-[#101014]/95 text-[#ff2e4c]"
                  : "border-white/20 bg-[#101014]/95 text-white"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
