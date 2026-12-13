import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  getAvailableStock,
  isValidStatusTransition,
} from "../pricing";
import {
  usdCentsToInrPaise,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../razorpay";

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

describe("Razorpay & Google Pay (UPI) verification", () => {
  it("converts USD cents to INR paise accurately", () => {
    expect(usdCentsToInrPaise(10000, 85)).toBe(850000); // $100 -> Rs. 8500 (850000 paise)
  });

  it("verifies valid Razorpay payment HMAC-SHA256 signatures and rejects tampering", () => {
    const secret = "rzp_test_secret_key_123";
    const orderId = "order_KN09Test123";
    const paymentId = "pay_GPayTest456";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: sig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "0".repeat(sig.length),
        secret,
      })
    ).toBe(false);
  });

  it("verifies Razorpay webhook payload signatures", () => {
    const webhookSecret = "whsec_rzp_999";
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    expect(
      verifyRazorpayWebhookSignature({
        rawBody,
        signature: sig,
        webhookSecret,
      })
    ).toBe(true);
  });
});
