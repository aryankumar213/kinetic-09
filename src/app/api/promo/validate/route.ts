import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { promoCodes } from "@/db/schema";

const promoSchema = z.object({
  code: z.string().min(2).max(40),
  subtotalCents: z.number().int().min(0),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = promoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid promo request." }, { status: 400 });
    }

    const db = await getDb();
    const normalized = parsed.data.code.trim().toUpperCase();
    const rows = await db
      .select()
      .from(promoCodes)
      .where(eq(promoCodes.code, normalized));
    const promo = rows[0];

    if (!promo || !promo.active) {
      return NextResponse.json(
        { error: "Promo code not found or expired." },
        { status: 404 }
      );
    }

    if (parsed.data.subtotalCents < promo.minOrderCents) {
      return NextResponse.json(
        {
          error: `Minimum order of $${(promo.minOrderCents / 100).toFixed(0)} required for ${promo.code}.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      promo: {
        code: promo.code,
        discountType: promo.discountType as "percent" | "fixed",
        discountValue: promo.discountValue,
        minOrderCents: promo.minOrderCents,
        active: promo.active,
      },
    });
  } catch (error) {
    console.error("Promo validation error:", error);
    return NextResponse.json(
      { error: "Unable to validate promo code." },
      { status: 500 }
    );
  }
}
