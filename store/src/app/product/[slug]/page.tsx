import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getApprovedReviews,
  getProductBySlug,
  getProducts,
} from "@/lib/catalog/queries";
import { ProductDetailClient } from "@/components/product/product-detail-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Piece Not Found" };

  return {
    title: product.name,
    description: product.subtitle || product.description.slice(0, 150),
  };
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    getProductBySlug(slug),
    getProducts(),
  ]);

  if (!product) notFound();

  const sameCategory = allProducts.filter(
    (p) =>
      p.id !== product.id &&
      (p.category_id === product.category_id ||
        (product.category?.slug && p.category?.slug === product.category.slug))
  );
  const related =
    sameCategory.length >= 4
      ? sameCategory.slice(0, 8)
      : [
          ...sameCategory,
          ...allProducts.filter(
            (p) => p.id !== product.id && p.category_id !== product.category_id
          ),
        ].slice(0, 8);

  // Real, approved reviews only
  const productReviews = await getApprovedReviews({ productId: product.id });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vkformen.in";
  const primaryImg = product.images[0]?.url
    ? product.images[0].url.startsWith("http")
      ? product.images[0].url
      : `${siteUrl}${product.images[0].url}`
    : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: primaryImg ? [primaryImg] : undefined,
    sku: product.variants[0]?.sku || product.slug,
    brand: {
      "@type": "Brand",
      name: "VK FOR MEN",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: Number(product.base_price),
      availability: product.variants.some(
        (v) => v.is_available && (v.inventory?.quantity ?? 0) > 0
      )
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}/product/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // "<" is escaped so text from a product can never close this script tag
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetailClient
        key={product.id}
        product={product}
        relatedProducts={related}
        allProducts={allProducts}
        initialReviews={productReviews}
      />
    </>
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Loading Garment Details...
        </div>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}
