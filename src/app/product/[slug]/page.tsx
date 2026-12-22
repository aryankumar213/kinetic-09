import { notFound } from "next/navigation";
import { getCatalogProducts, getProductBySlug } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, allProducts] = await Promise.all([
    getProductBySlug(slug),
    getCatalogProducts(),
  ]);

  if (!data) {
    notFound();
  }

  const related = allProducts
    .filter((p) => p.id !== data.product.id)
    .slice(0, 4);

  return (
    <ProductDetailClient
      initialProduct={data.product}
      initialReviews={data.reviews}
      relatedProducts={related}
    />
  );
}
