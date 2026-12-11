import { Suspense } from "react";
import { getCatalogProducts } from "@/lib/catalog";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const products = await getCatalogProducts();
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 font-mono text-xs uppercase text-zinc-400">
          LOADING DROP // 09 CATALOG...
        </div>
      }
    >
      <CatalogClient initialProducts={products} />
    </Suspense>
  );
}
