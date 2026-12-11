import { getAllDrops, getCatalogProducts } from "@/lib/catalog";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, drops] = await Promise.all([
    getCatalogProducts(),
    getAllDrops(),
  ]);

  return <HomeClient initialProducts={products} drops={drops} />;
}
