import { Suspense } from "react";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { ShopCatalogClient } from "@/components/shop/shop-catalog-client";

export const metadata: Metadata = {
  title: "Search Menswear",
  description:
    "Search VK FOR MEN shirts, T-shirts, polo T-shirts, trousers, pants, hoodies, and gym wear under ₹999.",
};

async function SearchContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q || "").trim();
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  return (
    <ShopCatalogClient
      key={`search-${query}`}
      initialProducts={products}
      categories={categories}
      initialSearch={query}
      collectionEyebrow="Catalogue Search"
      collectionTitle={
        query ? `Results for “${query}”` : "Search VK FOR MEN"
      }
      collectionDescription="Find menswear by garment name, fabric, fit, or colourway."
    />
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Searching Catalogue...
        </div>
      }
    >
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}
