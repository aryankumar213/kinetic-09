import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { markOrderPaidAndCommitStock } from "@/lib/inventory";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  reservationIds: z.array(z.string()).default([]),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Razorpay verification payload." },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      razorpaySignature: parsed.data.razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Razorpay signature verification failed." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsed.data.orderId));
    const order = rows[0];
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    await markOrderPaidAndCommitStock(db, {
      orderId: order.id,
      stripePaymentIntentId: parsed.data.razorpayPaymentId,
      reservationIds: parsed.data.reservationIds,
    });

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: "paid",
    });
  } catch (error) {
    console.error("Razorpay verify error:", error);
    return NextResponse.json(
      { error: "Unable to verify Razorpay payment." },
      { status: 500 }
    );
  }
}
