import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import {
  CURATED_COLLECTIONS,
  getCollectionBySlug,
  resolveCollectionSlug,
} from "@/lib/catalog/nova-collections";
import { ShopCatalogClient } from "@/components/shop/shop-catalog-client";

export function generateStaticParams() {
  return CURATED_COLLECTIONS.map((col) => ({ slug: col.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug.toLowerCase() === "all") {
    return { title: "All Menswear" };
  }
  const col = getCollectionBySlug(resolveCollectionSlug(slug));
  if (!col) return { title: "Collection Not Found" };

  return {
    title: `${col.title} · Curated Collection`,
    description: col.description,
  };
}

async function CollectionContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const clean = slug.toLowerCase().trim();
  if (clean === "all") {
    redirect("/shop");
  }

  const canonical = resolveCollectionSlug(clean);
  if (canonical !== clean) {
    redirect(`/collections/${canonical}`);
  }

  const collection = getCollectionBySlug(canonical);
  if (!collection) notFound();

  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const matchedProducts = products.filter(collection.matchProduct);

  return (
    <ShopCatalogClient
      key={canonical}
      initialProducts={matchedProducts}
      categories={categories}
      initialSort={
        canonical === "best-sellers"
          ? "best_sellers"
          : canonical === "sale"
          ? "discount"
          : "newest"
      }
      collectionTitle={collection.title}
      collectionEyebrow={collection.eyebrow}
      collectionDescription={collection.description}
      bannerImage={collection.bannerImage}
      hideCategoryPills
    />
  );
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Loading Curated Edit...
        </div>
      }
    >
      <CollectionContent params={params} />
    </Suspense>
  );
}
