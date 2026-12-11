import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { products, productVariants } from "@/db/schema";
import { getSession } from "@/lib/auth";

const patchProductSchema = z.object({
  priceCents: z.number().int().positive().optional(),
  active: z.boolean().optional(),
  featured: z.boolean().optional(),
  badge: z.string().max(40).nullable().optional(),
  variantUpdates: z
    .array(
      z.object({
        variantId: z.string().min(1),
        stock: z.number().int().min(0),
      })
    )
    .optional(),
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
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const db = await getDb();
    const updates: Partial<typeof products.$inferInsert> = {};
    if (parsed.data.priceCents !== undefined) updates.priceCents = parsed.data.priceCents;
    if (parsed.data.active !== undefined) updates.active = parsed.data.active;
    if (parsed.data.featured !== undefined) updates.featured = parsed.data.featured;
    if (parsed.data.badge !== undefined) updates.badge = parsed.data.badge;

    if (Object.keys(updates).length > 0) {
      await db.update(products).set(updates).where(eq(products.id, id));
    }

    if (parsed.data.variantUpdates) {
      for (const v of parsed.data.variantUpdates) {
        await db
          .update(productVariants)
          .set({ stock: v.stock })
          .where(eq(productVariants.id, v.variantId));
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const db = await getDb();
    await db.delete(products).where(eq(products.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
