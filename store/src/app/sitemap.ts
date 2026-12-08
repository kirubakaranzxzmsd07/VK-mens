import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/catalog/queries";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vkformen.in";
  const products = await getProducts();

  const staticRoutes = [
    "",
    "/shop",
    "/collections",
    "/lookbook",
    "/about",
    "/faq",
    "/track-order",
    "/search",
    "/contact",
    "/size-guide",
    "/policies",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
    "/policies/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const collectionRoutes = CURATED_COLLECTIONS.map((col) => ({
    url: `${baseUrl}/collections/${col.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...collectionRoutes, ...productRoutes];
}
