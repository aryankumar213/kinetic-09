import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { drops, products, productVariants, reviews } from "@/db/schema";
import { parseJsonArray, parseJsonRecord } from "./format";
import { releaseExpiredReservations } from "./inventory";
import { getAvailableStock } from "./pricing";

export interface ProductVariantDTO {
  id: string;
  productId: string;
  size: string;
  stock: number;
  reserved: number;
  available: number;
}

export interface ProductDTO {
  id: string;
  slug: string;
  sku: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  dropId: string | null;
  priceCents: number;
  compareAtCents: number | null;
  colorway: string;
  material: string;
  badge: string | null;
  images: string[];
  specs: Record<string, string>;
  featured: boolean;
  active: boolean;
  variants: ProductVariantDTO[];
  totalAvailable: number;
}

export interface DropDTO {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  heroImage: string;
}

export async function getAllDrops(): Promise<DropDTO[]> {
  const db = await getDb();
  const rows = await db.select().from(drops);
  return rows.map((d) => ({
    id: d.id,
    code: d.code,
    title: d.title,
    subtitle: d.subtitle,
    status: d.status,
    startsAt: d.startsAt.toISOString(),
    endsAt: d.endsAt ? d.endsAt.toISOString() : null,
    heroImage: d.heroImage,
  }));
}

export async function getCatalogProducts(options?: {
  category?: string;
  query?: string;
  featuredOnly?: boolean;
  includeInactive?: boolean;
}): Promise<ProductDTO[]> {
  const db = await getDb();
  await releaseExpiredReservations(db);

  const productRows = await db
    .select()
    .from(products)
    .orderBy(desc(products.featured), desc(products.createdAt));

  const variantRows = await db.select().from(productVariants);
  const variantsByProduct = new Map<string, ProductVariantDTO[]>();

  for (const v of variantRows) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push({
      id: v.id,
      productId: v.productId,
      size: v.size,
      stock: v.stock,
      reserved: v.reserved,
      available: getAvailableStock(v.stock, v.reserved),
    });
    variantsByProduct.set(v.productId, list);
  }

  let mapped: ProductDTO[] = productRows.map((p) => {
    const variants = variantsByProduct.get(p.id) ?? [];
    const totalAvailable = variants.reduce((sum, v) => sum + v.available, 0);
    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      category: p.category,
      dropId: p.dropId,
      priceCents: p.priceCents,
      compareAtCents: p.compareAtCents,
      colorway: p.colorway,
      material: p.material,
      badge: p.badge,
      images: parseJsonArray(p.images),
      specs: parseJsonRecord(p.specs),
      featured: p.featured,
      active: p.active,
      variants,
      totalAvailable,
    };
  });

  if (!options?.includeInactive) {
    mapped = mapped.filter((p) => p.active);
  }
  if (options?.featuredOnly) {
    mapped = mapped.filter((p) => p.featured);
  }
  if (options?.category && options.category !== "ALL") {
    const cat = options.category.toUpperCase();
    mapped = mapped.filter((p) => p.category.toUpperCase() === cat);
  }
  if (options?.query?.trim()) {
    const q = options.query.trim().toLowerCase();
    mapped = mapped.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.colorway.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q)
    );
  }

  return mapped;
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  await releaseExpiredReservations(db);

  const rows = await db
    .select()
    .from(products)
    .where(eq(products.slug, slug));
  const p = rows[0];
  if (!p) return null;

  const variantRows = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, p.id));

  const reviewRows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, p.id))
    .orderBy(desc(reviews.createdAt));

  const variants: ProductVariantDTO[] = variantRows.map((v) => ({
    id: v.id,
    productId: v.productId,
    size: v.size,
    stock: v.stock,
    reserved: v.reserved,
    available: getAvailableStock(v.stock, v.reserved),
  }));

  const product: ProductDTO = {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    category: p.category,
    dropId: p.dropId,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    colorway: p.colorway,
    material: p.material,
    badge: p.badge,
    images: parseJsonArray(p.images),
    specs: parseJsonRecord(p.specs),
    featured: p.featured,
    active: p.active,
    variants,
    totalAvailable: variants.reduce((sum, v) => sum + v.available, 0),
  };

  return {
    product,
    reviews: reviewRows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      fitFeedback: r.fitFeedback,
      comment: r.comment,
      verified: r.verified,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
