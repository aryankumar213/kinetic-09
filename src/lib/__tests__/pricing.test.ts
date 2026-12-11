import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  getAvailableStock,
  isValidStatusTransition,
} from "../pricing";

describe("KINETIC // 09 pricing engine", () => {
  it("unlocks free standard shipping at $250+ subtotal", () => {
    const res = calculateOrderTotals(
      [{ unitPriceCents: 28500, quantity: 1 }],
      null,
      "standard"
    );
    expect(res.subtotalCents).toBe(28500);
    expect(res.freeShippingUnlocked).toBe(true);
    expect(res.shippingCents).toBe(0);
    expect(res.taxCents).toBe(2280);
    expect(res.totalCents).toBe(30780);
  });

  it("charges $18 standard shipping below $250 threshold", () => {
    const res = calculateOrderTotals(
      [{ unitPriceCents: 18500, quantity: 1 }],
      null,
      "standard"
    );
    expect(res.freeShippingUnlocked).toBe(false);
    expect(res.amountToFreeShippingCents).toBe(6500);
    expect(res.shippingCents).toBe(1800);
    expect(res.taxCents).toBe(1480);
    expect(res.totalCents).toBe(21780);
  });

  it("applies percentage promo code KINETIC15 when minimum is met", () => {
    const res = calculateOrderTotals(
      [{ unitPriceCents: 20000, quantity: 1 }],
      {
        code: "KINETIC15",
        discountType: "percent",
        discountValue: 15,
        minOrderCents: 10000,
        active: true,
      },
      "express"
    );
    expect(res.discountCents).toBe(3000);
    expect(res.shippingCents).toBe(3500);
    expect(res.taxCents).toBe(1360); // 8% of (20000 - 3000)
    expect(res.totalCents).toBe(21860);
  });

  it("ignores promo code if subtotal is below minOrderCents", () => {
    const res = calculateOrderTotals(
      [{ unitPriceCents: 5000, quantity: 1 }],
      {
        code: "DROP09",
        discountType: "fixed",
        discountValue: 3000,
        minOrderCents: 20000,
        active: true,
      },
      "standard"
    );
    expect(res.discountCents).toBe(0);
  });
});

describe("inventory & order state machine", () => {
  it("computes available stock safely without going negative", () => {
    expect(getAvailableStock(10, 3)).toBe(7);
    expect(getAvailableStock(2, 5)).toBe(0);
  });

  it("enforces valid forward order status transitions", () => {
    expect(isValidStatusTransition("pending", "paid")).toBe(true);
    expect(isValidStatusTransition("paid", "shipped")).toBe(true);
    expect(isValidStatusTransition("shipped", "paid")).toBe(false);
    expect(isValidStatusTransition("delivered", "cancelled")).toBe(false);
    expect(isValidStatusTransition("paid", "cancelled")).toBe(true);
  });
});
