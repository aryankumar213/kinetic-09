import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, productVariants } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getCatalogProducts } from "@/lib/catalog";

const createProductSchema = z.object({
  name: z.string().min(2).max(120),
  sku: z.string().min(3).max(40),
  tagline: z.string().min(4).max(200),
  description: z.string().min(10).max(2000),
  category: z.enum(["FOOTWEAR", "OUTERWEAR", "APPAREL", "ACCESSORIES"]),
  priceCents: z.number().int().positive(),
  compareAtCents: z.number().int().positive().nullable().optional(),
  colorway: z.string().min(2).max(80),
  material: z.string().min(2).max(120),
  badge: z.string().max(40).nullable().optional(),
  image: z.string().min(1),
  sizes: z.array(
    z.object({
      size: z.string().min(1),
      stock: z.number().int().min(0),
    })
  ).min(1),
  featured: z.boolean().optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") ?? undefined;
    const query = searchParams.get("q") ?? undefined;
    const featuredOnly = searchParams.get("featured") === "true";
    const includeInactive = searchParams.get("all") === "true";

    const items = await getCatalogProducts({
      category,
      query,
      featuredOnly,
      includeInactive,
    });

    return NextResponse.json({ products: items });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to load products." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product payload.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = await getDb();
    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") + `-${id.slice(-4)}`;

    await db.insert(products).values({
      id,
      slug,
      sku: parsed.data.sku.trim().toUpperCase(),
      name: parsed.data.name.trim().toUpperCase(),
      tagline: parsed.data.tagline.trim(),
      description: parsed.data.description.trim(),
      category: parsed.data.category,
      dropId: "drop-09",
      priceCents: parsed.data.priceCents,
      compareAtCents: parsed.data.compareAtCents ?? null,
      colorway: parsed.data.colorway.trim(),
      material: parsed.data.material.trim(),
      badge: parsed.data.badge?.trim() || "NEW DROP",
      images: JSON.stringify([parsed.data.image.trim()]),
      specs: JSON.stringify({
        Material: parsed.data.material.trim(),
        Colorway: parsed.data.colorway.trim(),
        Release: "DROP // 09",
      }),
      featured: parsed.data.featured ?? false,
      active: true,
    });

    for (const s of parsed.data.sizes) {
      await db.insert(productVariants).values({
        id: `var-${crypto.randomUUID().slice(0, 8)}`,
        productId: id,
        size: s.size.trim(),
        stock: s.stock,
        reserved: 0,
      });
    }

    return NextResponse.json({ id, slug }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}
