import { createClient } from "@supabase/supabase-js";
import { hasSupabaseAdminEnv, hasSupabaseEnv, isPreviewAllowed } from "@/lib/utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  CANONICAL_CATEGORY_ORDER,
  SAMPLE_BANNERS,
  SAMPLE_CATEGORIES,
  SAMPLE_LOOKBOOK,
  SAMPLE_PRODUCTS,
} from "@/lib/catalog/fallback-data";
import { getLocalInstagramImageOverrides } from "@/lib/catalog/brand-images";
import { SAMPLE_REVIEWS } from "@/lib/catalog/nova-collections";
import type {
  Category,
  HomepageBanner,
  LookbookEntry,
  Product,
  ProductReview,
} from "@/types/database";

function createPublicCatalogClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

/** Product cards must show what checkout charges: the lowest variant price. */
function lowestVariantPrice(variants: Array<{ price?: unknown }>): number | null {
  const prices = variants
    .map((v) => Number(v.price))
    .filter((price) => Number.isFinite(price) && price > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

const PRODUCT_SELECT = `
  *,
  category:categories(*),
  images:product_images(*),
  variants:product_variants(*, inventory(*))
`;

export async function getCategories(): Promise<Category[]> {
  const overrides = getLocalInstagramImageOverrides();
  let categories = SAMPLE_CATEGORIES;

  if (hasSupabaseEnv()) {
    try {
      const supabase = createPublicCatalogClient();
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      // Every active category is shown, including new ones created in admin
      if (!error && data && data.length > 0) {
        categories = data as Category[];
      }
    } catch {
      categories = SAMPLE_CATEGORIES;
    }
  }

  const orderLookup = new Map<string, number>(
    CANONICAL_CATEGORY_ORDER.map((slug, index) => [slug, index])
  );
  categories = [...categories].sort(
    (a, b) => (orderLookup.get(a.slug) ?? 99) - (orderLookup.get(b.slug) ?? 99)
  );

  if (!overrides.hasCustomInstagramImages) return categories;

  return categories.map((cat) => {
    const customList = overrides.byCategory[cat.slug];
    if (customList && customList.length > 0) {
      return { ...cat, image_url: customList[0] };
    }
    return cat;
  });
}

export async function getProducts(filters?: {
  categorySlug?: string;
  search?: string;
  size?: string;
  colour?: string;
  inStockOnly?: boolean;
  includeInactive?: boolean;
  includeUnapproved?: boolean;
  allowAllCategories?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "featured" | "best_sellers";
}): Promise<Product[]> {
  // Sample products are only for local preview. A live store never shows them,
  // because they can't be bought (their ids don't exist in the database).
  const fallbackProducts = isPreviewAllowed() ? SAMPLE_PRODUCTS : [];
  let products: Product[] = fallbackProducts;

  if (hasSupabaseEnv()) {
    try {
      const supabase =
        (filters?.includeInactive || filters?.includeUnapproved) &&
        hasSupabaseAdminEnv()
          ? createSupabaseAdminClient()
          : createPublicCatalogClient();

      let query = supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .order("created_at", { ascending: false });

      if (!filters?.includeInactive) {
        query = query.eq("is_active", true);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        const mapped = data
          .map((row) => {
            const variants = (row.variants ?? []).map(
              (v: Record<string, unknown>) => ({
                ...v,
                inventory: Array.isArray(v.inventory)
                  ? v.inventory[0] ?? null
                  : v.inventory,
              })
            );
            return {
              ...row,
              base_price: lowestVariantPrice(variants) ?? row.base_price,
              variants,
              images: [...(row.images ?? [])].sort(
                (a: { sort_order: number }, b: { sort_order: number }) =>
                  a.sort_order - b.sort_order
              ),
            } as Product;
          })
          .filter((p) =>
            filters?.allowAllCategories ? true : Boolean(p.category?.slug)
          );

        if (mapped.length > 0) {
          products = mapped;
        }
      }
    } catch {
      products = fallbackProducts;
    }
  }

  // Filter out inactive products and products lacking an approved primary image for customer queries
  if (!filters?.includeInactive) {
    products = products.filter((p) => p.is_active);
  }
  if (!filters?.includeUnapproved) {
    products = products.filter((p) =>
      p.images.some((img) => img.is_primary && img.is_approved !== false && Boolean(img.url))
    );
  }

  const overrides = getLocalInstagramImageOverrides();
  if (overrides.hasCustomInstagramImages) {
    const categoryCounters: Record<string, number> = {};
    products = products.map((product) => {
      const catSlug = product.category?.slug || "";
      const pool = overrides.byCategory[catSlug];
      // Only sample products borrow these photos; real products keep their own
      if (!pool || pool.length === 0 || !product.is_sample_catalog) return product;
      const idx = categoryCounters[catSlug] ?? 0;
      categoryCounters[catSlug] = idx + 1;
      const chosenUrl = pool[idx % pool.length];
      return {
        ...product,
        images: [
          {
            id: `ig-${product.id}`,
            product_id: product.id,
            url: chosenUrl,
            alt_text: product.name,
            colour: product.variants[0]?.colour ?? null,
            sort_order: 0,
            is_primary: true,
          },
          ...product.images.slice(1),
        ],
      };
    });
  }

  if (!filters) return products;

  let filtered = [...products];

  if (filters.categorySlug && filters.categorySlug !== "all") {
    filtered = filtered.filter(
      (p) => p.category?.slug === filters.categorySlug
    );
  }

  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.subtitle ?? "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.category?.name ?? "").toLowerCase().includes(q)
    );
  }

  if (filters.size) {
    filtered = filtered.filter((p) =>
      p.variants.some((v) => v.size === filters.size && v.is_available)
    );
  }

  if (filters.colour) {
    filtered = filtered.filter((p) =>
      p.variants.some(
        (v) => v.colour.toLowerCase() === filters.colour!.toLowerCase()
      )
    );
  }

  if (filters.inStockOnly) {
    filtered = filtered.filter((p) =>
      p.variants.some(
        (v) => v.is_available && (v.inventory?.quantity ?? 1) > 0
      )
    );
  }

  switch (filters.sort) {
    case "price_asc":
      filtered.sort((a, b) => Number(a.base_price) - Number(b.base_price));
      break;
    case "price_desc":
      filtered.sort((a, b) => Number(b.base_price) - Number(a.base_price));
      break;
    case "featured":
      filtered.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
      break;
    case "best_sellers":
      filtered.sort(
        (a, b) => Number(Boolean(b.is_best_seller)) - Number(Boolean(a.is_best_seller))
      );
      break;
    default:
      filtered.sort(
        (a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival)
      );
      break;
  }

  return filtered;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getHomepageBanners(): Promise<HomepageBanner[]> {
  let banners = SAMPLE_BANNERS;
  if (hasSupabaseEnv()) {
    try {
      const supabase = createPublicCatalogClient();
      const { data, error } = await supabase
        .from("homepage_banners")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!error && data && data.length > 0) {
        banners = data as HomepageBanner[];
      }
    } catch {
      banners = SAMPLE_BANNERS;
    }
  }

  const overrides = getLocalInstagramImageOverrides();
  if (overrides.hero.length > 0) {
    return banners.map((b, i) => ({
      ...b,
      image_url: overrides.hero[i % overrides.hero.length],
    }));
  }
  return banners;
}

export async function getLookbookEntries(): Promise<LookbookEntry[]> {
  let entries = SAMPLE_LOOKBOOK;
  if (hasSupabaseEnv()) {
    try {
      const supabase = createPublicCatalogClient();
      const { data, error } = await supabase
        .from("lookbook_entries")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!error && data && data.length > 0) {
        entries = data as LookbookEntry[];
      }
    } catch {
      entries = SAMPLE_LOOKBOOK;
    }
  }

  const overrides = getLocalInstagramImageOverrides();
  if (overrides.lookbook.length > 0) {
    return entries.map((e, i) => ({
      ...e,
      image_url: overrides.lookbook[i % overrides.lookbook.length],
    }));
  }
  return entries;
}

/**
 * Approved customer reviews. A live store shows only real reviews; the sample
 * reviews are used only in local preview mode without Supabase.
 */
export async function getApprovedReviews(
  options: { productId?: string; limit?: number } = {}
): Promise<ProductReview[]> {
  const limit = options.limit ?? 30;

  if (!hasSupabaseEnv()) {
    if (!isPreviewAllowed()) return [];
    return SAMPLE_REVIEWS.filter(
      (r) => !options.productId || r.product_id === options.productId
    ).slice(0, limit);
  }

  try {
    let query = createPublicCatalogClient()
      .from("reviews")
      .select(
        "id, product_id, reviewer_name, rating, title, comment, fit_feedback, is_verified_purchase, is_approved, helpful_count, created_at"
      )
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (options.productId) {
      query = query.eq("product_id", options.productId);
    }

    const { data, error } = await query;
    return error || !data ? [] : (data as ProductReview[]);
  } catch {
    return [];
  }
}
