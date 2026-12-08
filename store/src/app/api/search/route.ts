import { NextResponse, type NextRequest } from "next/server";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const limitParam = Number(request.nextUrl.searchParams.get("limit") || "12");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 36) : 12;

  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  if (!q) {
    return NextResponse.json({
      query: "",
      products: products.slice(0, limit),
      collections: CURATED_COLLECTIONS.slice(0, 6).map((c) => ({
        slug: c.slug,
        title: c.title,
        eyebrow: c.eyebrow,
      })),
      categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    });
  }

  const matchedProducts = products
    .filter((p) => {
      const haystack = `${p.name} ${p.subtitle ?? ""} ${p.description} ${p.category?.name ?? ""} ${p.fit_type ?? ""} ${p.collection_tags?.join(" ") ?? ""}`.toLowerCase();
      return haystack.includes(q);
    })
    .slice(0, limit);

  const matchedCollections = CURATED_COLLECTIONS.filter(
    (c) =>
      c.title.toLowerCase().includes(q) ||
      c.eyebrow.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
  ).map((c) => ({
    slug: c.slug,
    title: c.title,
    eyebrow: c.eyebrow,
  }));

  const matchedCategories = categories
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    )
    .map((c) => ({ slug: c.slug, name: c.name }));

  return NextResponse.json({
    query: q,
    products: matchedProducts,
    collections: matchedCollections,
    categories: matchedCategories,
  });
}
