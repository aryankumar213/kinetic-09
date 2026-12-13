import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { markOrderPaidAndCommitStock } from "@/lib/inventory";

const confirmSchema = z.object({
  orderId: z.string().min(1),
  reservationIds: z.array(z.string()).default([]),
  gateway: z.enum(["gpay", "razorpay", "stripe"]).default("gpay"),
  upiId: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid confirmation payload." },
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

    const prefix =
      parsed.data.gateway === "gpay"
        ? "gpay_upi"
        : parsed.data.gateway === "razorpay"
          ? "pay_rzp"
          : "pi_sandbox";

    await db
      .update(orders)
      .set({
        paymentProvider: `${parsed.data.gateway}-sandbox`,
      })
      .where(eq(orders.id, order.id));

    await markOrderPaidAndCommitStock(db, {
      orderId: order.id,
      stripePaymentIntentId: `${prefix}_${crypto.randomUUID().slice(0, 12)}`,
      reservationIds: parsed.data.reservationIds,
    });

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      gateway: parsed.data.gateway,
      status: "paid",
    });
  } catch (error) {
    console.error("Sandbox confirm error:", error);
    return NextResponse.json(
      { error: "Unable to confirm sandbox payment." },
      { status: 500 }
    );
  }
}
