import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const db = await getDb();
    const session = await getSession();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");
    const orderNumber = searchParams.get("orderNumber")?.trim();

    let orderRows;
    if (session?.role === "admin" && scope === "all") {
      orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    } else if (orderNumber) {
      orderRows = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber.toUpperCase()));
    } else if (session) {
      orderRows = await db
        .select()
        .from(orders)
        .where(eq(orders.userId, session.userId))
        .orderBy(desc(orders.createdAt));
    } else {
      return NextResponse.json({ orders: [] });
    }

    if (orderRows.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const orderIds = orderRows.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrder = new Map<string, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return NextResponse.json({
      orders: orderRows.map((o) => ({
        ...o,
        shippingAddress: (() => {
          try {
            return JSON.parse(o.shippingAddress);
          } catch {
            return {};
          }
        })(),
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
        items: itemsByOrder.get(o.id) ?? [],
      })),
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders." },
      { status: 500 }
    );
  }
}
