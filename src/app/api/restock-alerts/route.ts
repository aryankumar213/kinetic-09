import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { restockAlerts } from "@/db/schema";

const alertSchema = z.object({
  email: z.string().email(),
  productId: z.string().min(1),
  size: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = alertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid email and size are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await db.insert(restockAlerts).values({
      id: `rst-${crypto.randomUUID()}`,
      email: parsed.data.email.trim().toLowerCase(),
      productId: parsed.data.productId,
      size: parsed.data.size,
    });

    return NextResponse.json({
      ok: true,
      message: `Alert locked for ${parsed.data.size}. We'll notify ${parsed.data.email.trim().toLowerCase()} first.`,
    });
  } catch (error) {
    console.error("POST /api/restock-alerts error:", error);
    return NextResponse.json(
      { error: "Could not register restock alert." },
      { status: 500 }
    );
  }
}
