import { Suspense } from "react";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { getCollectionBySlug } from "@/lib/catalog/nova-collections";
import { ShopCatalogClient } from "@/components/shop/shop-catalog-client";

export const metadata: Metadata = {
  title: "Shop Menswear",
  description:
    "Explore VK FOR MEN shirts, T-shirts, polo T-shirts, tailored trousers, everyday pants, hoodies, and gym wear — all curated under ₹999.",
};

async function ShopContent({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    collection?: string;
    q?: string;
  }>;
}) {
  const params = await searchParams;
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const collection = params.collection
    ? getCollectionBySlug(params.collection)
    : null;
  const scopedProducts = collection
    ? products.filter(collection.matchProduct)
    : products;

  return (
    <ShopCatalogClient
      key={`${params.category || "all"}-${params.collection || "none"}-${params.sort || "newest"}-${params.q || ""}`}
      initialProducts={scopedProducts}
      categories={categories}
      initialCategory={params.category || "all"}
      initialSort={params.sort || "newest"}
      initialSearch={params.q || ""}
      collectionTitle={collection?.title}
      collectionEyebrow={collection?.eyebrow}
      collectionDescription={collection?.description}
      bannerImage={collection?.bannerImage}
    />
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    collection?: string;
    q?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Loading Collection...
        </div>
      }
    >
      <ShopContent searchParams={searchParams} />
    </Suspense>
  );
}
