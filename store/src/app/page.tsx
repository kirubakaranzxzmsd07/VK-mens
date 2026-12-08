import { Suspense } from "react";
import {
  getApprovedReviews,
  getCategories,
  getHomepageBanners,
  getLookbookEntries,
  getProducts,
} from "@/lib/catalog/queries";
import { HomeEditorial } from "@/components/home/home-editorial";

async function HomeContent() {
  const [categories, allProducts, banners, lookbook, reviews] = await Promise.all([
    getCategories(),
    getProducts(),
    getHomepageBanners(),
    getLookbookEntries(),
    getApprovedReviews({ limit: 6 }), // real reviews only; the section hides if none
  ]);

  const newArrivals = allProducts.filter((p) => p.is_new_arrival);
  const featured = allProducts.filter((p) => p.is_featured);
  const bestSellers = [...allProducts]
    .filter((p) => p.is_best_seller || p.is_featured)
    .sort((a, b) => (b.popularity_score ?? 0) - (a.popularity_score ?? 0));

  return (
    <HomeEditorial
      categories={categories}
      newArrivals={newArrivals.length > 0 ? newArrivals : allProducts.slice(0, 8)}
      featured={featured.length > 0 ? featured : allProducts.slice(0, 8)}
      bestSellers={bestSellers.length > 0 ? bestSellers : allProducts.slice(0, 8)}
      banners={banners}
      lookbook={lookbook}
      reviews={reviews}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EAE1D5] flex items-center justify-center text-xs uppercase tracking-[0.28em] text-[#39303C]">
          Loading VK FOR MEN Atelier...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
