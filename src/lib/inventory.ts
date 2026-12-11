import { and, eq, lt, sql } from "drizzle-orm";
import type { KineticDb } from "@/db";
import { productVariants, stockReservations, orders, orderItems } from "@/db/schema";

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientStockError";
  }
}

export const RESERVATION_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function releaseExpiredReservations(db: KineticDb): Promise<number> {
  const now = new Date();
  const expired = await db
    .select()
    .from(stockReservations)
    .where(
      and(
        eq(stockReservations.status, "active"),
        lt(stockReservations.expiresAt, now)
      )
    );

  if (expired.length === 0) return 0;

  await db.transaction(async (tx) => {
    for (const res of expired) {
      const updated = await tx
        .update(stockReservations)
        .set({ status: "released" })
        .where(
          and(
            eq(stockReservations.id, res.id),
            eq(stockReservations.status, "active")
          )
        )
        .returning();

      if (updated.length > 0) {
        await tx
          .update(productVariants)
          .set({
            reserved: sql`GREATEST(0, ${productVariants.reserved} - ${res.quantity})`,
          })
          .where(eq(productVariants.id, res.variantId));
      }
    }
  });

  return expired.length;
}

export async function releaseSessionReservations(
  db: KineticDb,
  sessionToken: string
): Promise<void> {
  const active = await db
    .select()
    .from(stockReservations)
    .where(
      and(
        eq(stockReservations.sessionToken, sessionToken),
        eq(stockReservations.status, "active")
      )
    );

  if (active.length === 0) return;

  await db.transaction(async (tx) => {
    for (const res of active) {
      const updated = await tx
        .update(stockReservations)
        .set({ status: "released" })
        .where(
          and(
            eq(stockReservations.id, res.id),
            eq(stockReservations.status, "active")
          )
        )
        .returning();

      if (updated.length > 0) {
        await tx
          .update(productVariants)
          .set({
            reserved: sql`GREATEST(0, ${productVariants.reserved} - ${res.quantity})`,
          })
          .where(eq(productVariants.id, res.variantId));
      }
    }
  });
}

export async function reserveStockForSession(
  db: KineticDb,
  params: {
    sessionToken: string;
    userId: string | null;
    items: Array<{ variantId: string; quantity: number; label: string }>;
  }
): Promise<{ reservationIds: string[]; expiresAt: Date }> {
  await releaseExpiredReservations(db);
  await releaseSessionReservations(db, params.sessionToken);

  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);
  const reservationIds: string[] = [];

  await db.transaction(async (tx) => {
    for (const item of params.items) {
      const rows = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, item.variantId));
      const variant = rows[0];
      if (!variant) {
        throw new InsufficientStockError(`Variant not found for ${item.label}.`);
      }

      const available = Math.max(0, variant.stock - variant.reserved);
      if (available < item.quantity) {
        throw new InsufficientStockError(
          `${item.label} only has ${available} unit${available === 1 ? "" : "s"} left in stock.`
        );
      }

      await tx
        .update(productVariants)
        .set({
          reserved: sql`${productVariants.reserved} + ${item.quantity}`,
        })
        .where(eq(productVariants.id, item.variantId));

      const resId = `res-${crypto.randomUUID()}`;
      reservationIds.push(resId);

      await tx.insert(stockReservations).values({
        id: resId,
        sessionToken: params.sessionToken,
        userId: params.userId,
        variantId: item.variantId,
        quantity: item.quantity,
        status: "active",
        expiresAt,
      });
    }
  });

  return { reservationIds, expiresAt };
}

export async function markOrderPaidAndCommitStock(
  db: KineticDb,
  params: {
    orderId: string;
    stripePaymentIntentId?: string | null;
    reservationIds?: string[];
  }
): Promise<{ updated: boolean }> {
  let didUpdate = false;

  await db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, params.orderId));
    const existing = existingRows[0];
    if (!existing) return;
    if (existing.status !== "pending") return;

    await tx
      .update(orders)
      .set({
        status: "paid",
        stripePaymentIntentId:
          params.stripePaymentIntentId ?? existing.stripePaymentIntentId,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, params.orderId));

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, params.orderId));

    const resIds = params.reservationIds ?? [];
    for (const resId of resIds) {
      const consumed = await tx
        .update(stockReservations)
        .set({ status: "consumed" })
        .where(
          and(
            eq(stockReservations.id, resId),
            eq(stockReservations.status, "active")
          )
        )
        .returning();

      if (consumed[0]) {
        await tx
          .update(productVariants)
          .set({
            reserved: sql`GREATEST(0, ${productVariants.reserved} - ${consumed[0].quantity})`,
          })
          .where(eq(productVariants.id, consumed[0].variantId));
      }
    }

    for (const item of items) {
      await tx
        .update(productVariants)
        .set({
          stock: sql`GREATEST(0, ${productVariants.stock} - ${item.quantity})`,
        })
        .where(eq(productVariants.id, item.variantId));
    }

    didUpdate = true;
  });

  return { updated: didUpdate };
}
