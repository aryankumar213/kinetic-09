export interface PricedLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface PromoRule {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderCents: number;
  active: boolean;
}

export interface OrderPricingBreakdown {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  freeShippingUnlocked: boolean;
  amountToFreeShippingCents: number;
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 25000; // $250.00
export const STANDARD_SHIPPING_CENTS = 1800; // $18.00
export const TAX_RATE = 0.08; // 8%

export function calculateOrderTotals(
  items: PricedLineItem[],
  promo?: PromoRule | null,
  shippingMethod: "standard" | "express" = "standard"
): OrderPricingBreakdown {
  const subtotalCents = items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.quantity));
    return sum + Math.max(0, item.unitPriceCents) * qty;
  }, 0);

  let discountCents = 0;
  if (promo && promo.active && subtotalCents >= promo.minOrderCents) {
    if (promo.discountType === "percent") {
      discountCents = Math.round(
        (subtotalCents * Math.min(100, Math.max(0, promo.discountValue))) / 100
      );
    } else {
      discountCents = Math.min(subtotalCents, Math.max(0, promo.discountValue));
    }
  }

  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const freeShippingUnlocked = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const amountToFreeShippingCents = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents
  );

  let shippingCents = 0;
  if (subtotalCents > 0) {
    if (shippingMethod === "express") {
      shippingCents = 3500;
    } else {
      shippingCents = freeShippingUnlocked ? 0 : STANDARD_SHIPPING_CENTS;
    }
  }

  const taxCents = Math.round(discountedSubtotal * TAX_RATE);
  const totalCents = discountedSubtotal + shippingCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
    freeShippingUnlocked,
    amountToFreeShippingCents,
  };
}

export function getAvailableStock(stock: number, reserved: number): number {
  return Math.max(0, stock - Math.max(0, reserved));
}

export const ORDER_STATUS_FLOW = [
  "pending",
  "paid",
  "packed",
  "shipped",
  "delivered",
] as const;

export type OrderStatus = (typeof ORDER_STATUS_FLOW)[number] | "cancelled";

export function isValidStatusTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (current === next) return true;
  if (current === "cancelled" || current === "delivered") return false;
  if (next === "cancelled") {
    return current === "pending" || current === "paid" || current === "packed";
  }
  const currentIdx = ORDER_STATUS_FLOW.indexOf(
    current as (typeof ORDER_STATUS_FLOW)[number]
  );
  const nextIdx = ORDER_STATUS_FLOW.indexOf(
    next as (typeof ORDER_STATUS_FLOW)[number]
  );
  if (currentIdx === -1 || nextIdx === -1) return false;
  return nextIdx > currentIdx;
}
