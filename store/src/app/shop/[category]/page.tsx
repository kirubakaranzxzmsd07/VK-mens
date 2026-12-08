import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import {
  CURATED_COLLECTIONS,
  getCollectionBySlug,
  resolveCollectionSlug,
} from "@/lib/catalog/nova-collections";
import { ShopCatalogClient } from "@/components/shop/shop-catalog-client";

export function generateStaticParams() {
  return CURATED_COLLECTIONS.map((col) => ({ category: col.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const clean = category.toLowerCase().trim();
  if (clean === "all") return { title: "Shop All Menswear" };
  const col = getCollectionBySlug(resolveCollectionSlug(clean));
  return {
    title: col ? `${col.title} · VK FOR MEN` : "Shop Category · VK FOR MEN",
    description: col?.description,
  };
}

async function ShopCategoryContent({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const clean = category.toLowerCase().trim();
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  if (clean === "all") {
    return (
      <ShopCatalogClient
        key="shop-all"
        initialProducts={products}
        categories={categories}
        collectionEyebrow="Full Catalogue"
        collectionTitle="All Menswear Under ₹999"
        collectionDescription="Structured essentials across Shirts, T-Shirts, Trousers, Pants, Polo T-Shirts, Hoodies, and Gym Wear."
      />
    );
  }

  const canonical = resolveCollectionSlug(clean);
  const collection = getCollectionBySlug(canonical);
  if (!collection) {
    notFound();
  }

  const matched = products.filter(collection.matchProduct);
  return (
    <ShopCatalogClient
      key={`shop-cat-${canonical}`}
      initialProducts={matched}
      categories={categories}
      initialCategory={collection.kind === "category" ? canonical : undefined}
      collectionEyebrow={collection.eyebrow}
      collectionTitle={collection.title}
      collectionDescription={collection.description}
    />
  );
}

export default function ShopCategorySubPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Loading Category Catalogue...
        </div>
      }
    >
      <ShopCategoryContent params={params} />
    </Suspense>
  );
}
