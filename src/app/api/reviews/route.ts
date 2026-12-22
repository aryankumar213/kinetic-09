import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { getSession } from "@/lib/auth";

const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  fitFeedback: z.enum(["Runs Small", "True to Size", "Oversized"]),
  comment: z.string().min(6).max(600),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide rating, fit feedback, and review comment." },
        { status: 400 }
      );
    }

    const session = await getSession();
    const db = await getDb();
    const id = `rev-${crypto.randomUUID()}`;

    await db.insert(reviews).values({
      id,
      productId: parsed.data.productId,
      userId: session?.userId ?? null,
      authorName: session?.name ?? parsed.data.authorName.trim(),
      rating: parsed.data.rating,
      fitFeedback: parsed.data.fitFeedback,
      comment: parsed.data.comment.trim(),
      verified: Boolean(session),
    });

    return NextResponse.json(
      {
        review: {
          id,
          authorName: session?.name ?? parsed.data.authorName.trim(),
          rating: parsed.data.rating,
          fitFeedback: parsed.data.fitFeedback,
          comment: parsed.data.comment.trim(),
          verified: Boolean(session),
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json(
      { error: "Unable to post review." },
      { status: 500 }
    );
  }
}
