import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { wishlistItems } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ productIds: [] });
  }

  const db = await getDb();
  const rows = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, session.userId));

  return NextResponse.json({
    productIds: rows.map((r) => r.productId),
  });
}

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to save drops." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid productId." }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db
    .select()
    .from(wishlistItems)
    .where(
      and(
        eq(wishlistItems.userId, session.userId),
        eq(wishlistItems.productId, parsed.data.productId)
      )
    );

  if (existing.length > 0) {
    await db
      .delete(wishlistItems)
      .where(eq(wishlistItems.id, existing[0].id));
    return NextResponse.json({ saved: false });
  }

  await db.insert(wishlistItems).values({
    id: `wish-${crypto.randomUUID()}`,
    userId: session.userId,
    productId: parsed.data.productId,
  });

  return NextResponse.json({ saved: true });
}
