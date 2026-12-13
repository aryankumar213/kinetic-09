import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  orders,
  orderItems,
  productVariants,
  products,
  promoCodes,
} from "@/db/schema";
import { getOrCreateGuestToken, getSession } from "@/lib/auth";
import { parseJsonArray } from "@/lib/format";
import {
  InsufficientStockError,
  releaseSessionReservations,
  reserveStockForSession,
} from "@/lib/inventory";
import { calculateOrderTotals, type PromoRule } from "@/lib/pricing";
import {
  createRazorpayOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
  usdCentsToInrPaise,
} from "@/lib/razorpay";
import { getStripeClient } from "@/lib/stripe";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1),
  customerName: z.string().min(2).max(100),
  email: z.string().email(),
  shippingMethod: z.enum(["standard", "express"]).default("standard"),
  paymentMethod: z.enum(["gpay", "razorpay", "stripe"]).default("gpay"),
  forceSandbox: z.boolean().optional(),
  promoCode: z.string().max(40).optional(),
  shippingAddress: z.object({
    line1: z.string().min(4).max(200),
    city: z.string().min(2).max(100),
    state: z.string().min(2).max(100),
    postalCode: z.string().min(3).max(30),
    country: z.string().min(2).max(60),
  }),
});

export async function POST(req: Request) {
  let activeGuestToken: string | null = null;
  let createdOrderId: string | null = null;

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all shipping and contact fields." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const session = await getSession();
    const guestToken = await getOrCreateGuestToken();
    activeGuestToken = guestToken;

    const variantIds = parsed.data.items.map((i) => i.variantId);
    const variantRows = await db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.id, variantIds));

    if (variantRows.length !== variantIds.length) {
      return NextResponse.json(
        { error: "One or more selected sizes are no longer available." },
        { status: 400 }
      );
    }

    const productIds = [...new Set(variantRows.map((v) => v.productId))];
    const productRows = await db
      .select()
      .from(products)
      .where(inArray(products.id, productIds));

    const variantMap = new Map(variantRows.map((v) => [v.id, v]));
    const productMap = new Map(productRows.map((p) => [p.id, p]));

    const resolvedItems = parsed.data.items.map((item) => {
      const variant = variantMap.get(item.variantId)!;
      const product = productMap.get(variant.productId);
      if (!product || !product.active) {
        throw new InsufficientStockError("Selected product is unavailable.");
      }
      const images = parseJsonArray(product.images);
      return {
        variantId: variant.id,
        productId: product.id,
        productName: product.name,
        productImage: images[0] ?? "/images/sneaker-apex-01.jpg",
        size: variant.size,
        quantity: item.quantity,
        unitPriceCents: product.priceCents,
        label: `${product.name} (${variant.size})`,
      };
    });

    let promoRule: PromoRule | null = null;
    if (parsed.data.promoCode?.trim()) {
      const promoRows = await db
        .select()
        .from(promoCodes)
        .where(eq(promoCodes.code, parsed.data.promoCode.trim().toUpperCase()));
      const found = promoRows[0];
      if (found && found.active) {
        promoRule = {
          code: found.code,
          discountType: found.discountType as "percent" | "fixed",
          discountValue: found.discountValue,
          minOrderCents: found.minOrderCents,
          active: found.active,
        };
      }
    }

    const totals = calculateOrderTotals(
      resolvedItems.map((i) => ({
        unitPriceCents: i.unitPriceCents,
        quantity: i.quantity,
      })),
      promoRule,
      parsed.data.shippingMethod
    );

    const { reservationIds, expiresAt } = await reserveStockForSession(db, {
      sessionToken: guestToken,
      userId: session?.userId ?? null,
      items: resolvedItems.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        label: i.label,
      })),
    });

    const orderId = `ord-${crypto.randomUUID()}`;
    createdOrderId = orderId;
    const orderNumber = `KN09-${Math.floor(1000 + Math.random() * 9000)}`;
    const chosenMethod = parsed.data.paymentMethod;
    const useSandboxOnly = Boolean(parsed.data.forceSandbox);
    const stripe =
      !useSandboxOnly && chosenMethod === "stripe" ? getStripeClient() : null;
    const razorpayLive =
      !useSandboxOnly &&
      (chosenMethod === "razorpay" || chosenMethod === "gpay") &&
      isRazorpayConfigured();

    const paymentProviderLabel =
      chosenMethod === "stripe"
        ? stripe
          ? "stripe"
          : "sandbox"
        : razorpayLive
          ? chosenMethod
          : "sandbox";

    await db.insert(orders).values({
      id: orderId,
      orderNumber,
      userId: session?.userId ?? null,
      email: parsed.data.email.trim().toLowerCase(),
      customerName: parsed.data.customerName.trim(),
      shippingAddress: JSON.stringify(parsed.data.shippingAddress),
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      shippingCents: totals.shippingCents,
      taxCents: totals.taxCents,
      totalCents: totals.totalCents,
      promoCode: totals.discountCents > 0 ? promoRule?.code ?? null : null,
      status: "pending",
      paymentProvider: paymentProviderLabel,
      trackingNumber: `KN-TRK-${Math.floor(100000 + Math.random() * 900000)}`,
    });

    for (const item of resolvedItems) {
      await db.insert(orderItems).values({
        id: `oi-${crypto.randomUUID()}`,
        orderId,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        productImage: item.productImage,
        size: item.size,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
      });
    }

    // 1. Razorpay / Google Pay (UPI) live gateway
    if (chosenMethod === "razorpay" || chosenMethod === "gpay") {
      const currency =
        process.env.RAZORPAY_CURRENCY?.trim().toUpperCase() === "USD"
          ? "USD"
          : "INR";
      const razorpayAmount =
        currency === "INR"
          ? usdCentsToInrPaise(totals.totalCents)
          : totals.totalCents;

      if (razorpayLive) {
        const rzpOrder = await createRazorpayOrder({
          amountSubunits: razorpayAmount,
          currency,
          receipt: orderNumber,
          notes: {
            orderId,
            orderNumber,
            preferredMethod: chosenMethod,
          },
        });

        await db
          .update(orders)
          .set({ razorpayOrderId: rzpOrder.id })
          .where(eq(orders.id, orderId));

        return NextResponse.json({
          mode: "razorpay",
          preferredMethod: chosenMethod === "gpay" ? "upi" : "all",
          razorpayKeyId: getRazorpayKeyId(),
          razorpayOrderId: rzpOrder.id,
          razorpayAmount: rzpOrder.amount,
          razorpayCurrency: rzpOrder.currency,
          orderId,
          orderNumber,
          reservationIds,
          expiresAt: expiresAt.toISOString(),
          totals,
        });
      }

      const inrRupees = (usdCentsToInrPaise(totals.totalCents) / 100).toFixed(2);
      const upiUri = `upi://pay?pa=kinetic09@okaxis&pn=KINETIC%2009&tr=${orderNumber}&tn=Drop09%20${orderNumber}&am=${inrRupees}&cu=INR`;

      return NextResponse.json({
        mode: chosenMethod === "gpay" ? "gpay_sandbox" : "razorpay_sandbox",
        inrAmountPaise: usdCentsToInrPaise(totals.totalCents),
        upiUri,
        orderId,
        orderNumber,
        reservationIds,
        expiresAt: expiresAt.toISOString(),
        totals,
      });
    }

    // 2. Stripe Checkout live gateway
    if (stripe) {
      const origin =
        req.headers.get("origin") ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "http://localhost:3000";

      const lineItems = resolvedItems.map((item) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: `${item.productName} — ${item.size}`,
          },
          unit_amount: item.unitPriceCents,
        },
        quantity: item.quantity,
      }));

      if (totals.shippingCents > 0) {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name:
                parsed.data.shippingMethod === "express"
                  ? "Express Air Courier"
                  : "Standard Ground Shipping",
            },
            unit_amount: totals.shippingCents,
          },
          quantity: 1,
        });
      }

      if (totals.taxCents > 0) {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: "Estimated Tax (8%)",
            },
            unit_amount: totals.taxCents,
          },
          quantity: 1,
        });
      }

      let discountCouponId: string | undefined;
      if (totals.discountCents > 0) {
        const coupon = await stripe.coupons.create({
          amount_off: totals.discountCents,
          currency: "usd",
          duration: "once",
          name: promoRule?.code ?? "KINETIC PROMO",
        });
        discountCouponId = coupon.id;
      }

      const stripeSession = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: parsed.data.email.trim().toLowerCase(),
        line_items: lineItems,
        ...(discountCouponId
          ? { discounts: [{ coupon: discountCouponId }] }
          : {}),
        metadata: {
          orderId,
          orderNumber,
          reservationIds: JSON.stringify(reservationIds),
        },
        success_url: `${origin}/orders?placed=${orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout?cancelled=1`,
      });

      await db
        .update(orders)
        .set({ stripeSessionId: stripeSession.id })
        .where(eq(orders.id, orderId));

      return NextResponse.json({
        mode: "stripe",
        url: stripeSession.url,
        orderId,
        orderNumber,
        reservationIds,
        expiresAt: expiresAt.toISOString(),
        totals,
      });
    }

    return NextResponse.json({
      mode: "sandbox",
      orderId,
      orderNumber,
      reservationIds,
      expiresAt: expiresAt.toISOString(),
      totals,
    });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    try {
      const db = await getDb();
      if (activeGuestToken) {
        await releaseSessionReservations(db, activeGuestToken);
      }
      if (createdOrderId) {
        await db
          .update(orders)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(eq(orders.id, createdOrderId));
      }
    } catch {
      // ignore rollback errors
    }
    console.error("POST /api/checkout error:", error);
    const reason =
      error instanceof Error && error.message
        ? error.message
        : "Checkout initialization failed.";
    return NextResponse.json({ error: reason }, { status: 500 });
  }
}
