import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { isValidStatusTransition, type OrderStatus } from "@/lib/pricing";

const patchOrderSchema = z.object({
  status: z.enum([
    "pending",
    "paid",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  trackingNumber: z.string().max(80).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status update." }, { status: 400 });
    }

    const db = await getDb();
    const rows = await db.select().from(orders).where(eq(orders.id, id));
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const currentStatus = existing.status as OrderStatus;
    const nextStatus = parsed.data.status as OrderStatus;

    if (!isValidStatusTransition(currentStatus, nextStatus)) {
      return NextResponse.json(
        {
          error: `Cannot transition order from '${currentStatus}' to '${nextStatus}'.`,
        },
        { status: 400 }
      );
    }

    await db
      .update(orders)
      .set({
        status: nextStatus,
        trackingNumber:
          parsed.data.trackingNumber?.trim() || existing.trackingNumber,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id));

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update order." },
      { status: 500 }
    );
  }
}
