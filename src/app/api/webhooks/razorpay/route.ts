import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, webhookEvents } from "@/db/schema";
import { markOrderPaidAndCommitStock } from "@/lib/inventory";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  const signature = req.headers.get("x-razorpay-signature");
  if (!signature || !process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json(
      { error: "Razorpay webhook not configured or signature missing." },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  const valid = verifyRazorpayWebhookSignature({ rawBody, signature });
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 400 }
    );
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          notes?: Record<string, string>;
        };
      };
      order?: {
        entity?: {
          id?: string;
          notes?: Record<string, string>;
        };
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const eventName = payload.event ?? "unknown";
  const paymentEntity = payload.payload?.payment?.entity;
  const orderEntity = payload.payload?.order?.entity;
  const eventKey = `rzp_${eventName}_${paymentEntity?.id ?? orderEntity?.id ?? Date.now()}`;

  const db = await getDb();
  const existing = await db
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.id, eventKey));
  if (existing.length > 0) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    if (eventName === "payment.captured" || eventName === "order.paid") {
      const notes = paymentEntity?.notes ?? orderEntity?.notes ?? {};
      let orderId = notes.orderId;
      const razorpayOrderId = paymentEntity?.order_id ?? orderEntity?.id;

      if (!orderId && razorpayOrderId) {
        const found = await db
          .select()
          .from(orders)
          .where(eq(orders.razorpayOrderId, razorpayOrderId));
        orderId = found[0]?.id;
      }

      let reservationIds: string[] = [];
      try {
        reservationIds = JSON.parse(notes.reservationIds ?? "[]");
      } catch {
        reservationIds = [];
      }

      if (orderId) {
        await markOrderPaidAndCommitStock(db, {
          orderId,
          stripePaymentIntentId: paymentEntity?.id ?? null,
          reservationIds,
        });
      }
    }

    await db.insert(webhookEvents).values({
      id: eventKey,
      type: eventName,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json(
      { error: "Razorpay webhook processing failed." },
      { status: 500 }
    );
  }
}
