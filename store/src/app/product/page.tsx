import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/shop/product-card";

export const metadata: Metadata = {
  title: "Menswear Catalogue",
  description:
    "Browse signature VK FOR MEN silhouettes under ₹999 across 7 tailored menswear categories.",
};

async function ProductDirectoryContent() {
  const [products, categories] = await Promise.all([
    getProducts({ sort: "featured" }),
    getCategories(),
  ]);
  const highlighted = products.slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 lg:py-16 space-y-12 text-[#0D0A0C]">
      <div className="border-b border-[#CE936D]/60 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            VK FOR MEN · Catalogue Index
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            Explore Signature Silhouettes
          </h1>
          <p className="text-sm text-[#39303C]">
            Every garment across our 7 core categories is priced under ₹999.
          </p>
        </div>
        <Link href="/shop">
          <Button size="lg">
            <span>Open Full Shop Filters</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/collections/${cat.slug}`}
            className="border border-[#CE936D]/70 bg-[#E7CBB4]/35 px-4 py-2 text-xs uppercase tracking-[0.18em] hover:border-[#D44725] hover:text-[#D44725] transition-colors"
          >
            {cat.name}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        {highlighted.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

export default function ProductIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Loading Menswear Catalogue...
        </div>
      }
    >
      <ProductDirectoryContent />
    </Suspense>
  );
}
