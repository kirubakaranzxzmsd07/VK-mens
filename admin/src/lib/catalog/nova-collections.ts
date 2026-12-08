import type { Product, ProductReview } from "@/types/database";

export interface CuratedCollection {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  bannerImage: string;
  accentHex: string;
  kind: "category" | "edit";
  /** How to match products from the master catalog */
  matchProduct: (product: Product) => boolean;
}

/**
 * Canonical order:
 * 1-7: Core categories (Shirts -> T-Shirts -> Trousers -> Pants -> Polo T-Shirts -> Hoodies -> Gym Wear)
 * 8-13: Curated style & promotional edits
 */
export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    slug: "shirts",
    title: "Shirts",
    eyebrow: "Tailored Poplin & Oxford",
    description:
      "Crisp spread-collar dress shirts, brushed checks, and relaxed resort cuts.",
    bannerImage: "/images/catalog/cat-shirts.jpg",
    accentHex: "#6B94B6",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "shirts",
  },
  {
    slug: "t-shirts",
    title: "T-Shirts",
    eyebrow: "240 GSM Combed Jersey",
    description:
      "Heavyweight crew-neck and Supima cotton tees built for crisp everyday drape.",
    bannerImage: "/images/catalog/cat-t-shirts.jpg",
    accentHex: "#D44725",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "t-shirts",
  },
  {
    slug: "trousers",
    title: "Trousers",
    eyebrow: "Pleated & Straight Drape",
    description:
      "Architectural formal trousers with clean front pleats and balanced break.",
    bannerImage: "/images/catalog/trouser-atelier-charcoal.jpg",
    accentHex: "#39303C",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "trousers",
  },
  {
    slug: "pants",
    title: "Pants",
    eyebrow: "Chinos, Cargos & Twill",
    description:
      "Tapered stretch chinos, five-pocket canvas pants, and articulated utility cargos.",
    bannerImage: "/images/catalog/cat-pants.jpg",
    accentHex: "#CE936D",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "pants",
  },
  {
    slug: "polo-t-shirts",
    title: "Polo T-Shirts",
    eyebrow: "Mercerized Piqué & Knit",
    description:
      "Structured collar zip-placket, honeycomb, and open-knit cotton polos.",
    bannerImage: "/images/catalog/cat-polo-t-shirts.jpg",
    accentHex: "#6B94B6",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "polo-t-shirts",
  },
  {
    slug: "hoodies",
    title: "Hoodies",
    eyebrow: "420 GSM Loopback Fleece",
    description:
      "Minimalist heavyweight pullovers and full-zip fleece hoodies with structured hoods.",
    bannerImage: "/images/catalog/cat-hoodies.jpg",
    accentHex: "#D44725",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "hoodies",
  },
  {
    slug: "gym-wear",
    title: "Gym Wear",
    eyebrow: "Performance Activewear",
    description:
      "Four-way stretch tanks, breathable singlets, training sets, and athletic shorts.",
    bannerImage: "/images/catalog/cat-gym-wear.jpg",
    accentHex: "#0D0A0C",
    kind: "category",
    matchProduct: (p) => p.category?.slug === "gym-wear",
  },
  {
    slug: "oversized-t-shirts",
    title: "Oversized T-Shirts",
    eyebrow: "Relaxed Studio Fit",
    description:
      "Drop-shoulder silhouettes spun with extra chest room and reinforced rib collars.",
    bannerImage: "/images/catalog/banner-tees-editorial.jpg",
    accentHex: "#CE936D",
    kind: "edit",
    matchProduct: (p) =>
      p.collection_tags?.includes("oversized-t-shirts") ||
      (p.category?.slug === "t-shirts" &&
        (p.fit_notes?.toLowerCase().includes("oversized") ||
          p.name.toLowerCase().includes("drop") ||
          p.name.toLowerCase().includes("heavyweight"))),
  },
  {
    slug: "streetwear",
    title: "Streetwear",
    eyebrow: "Modern Utility Edit",
    description:
      "Boxy fleece hoodies, drop-shoulder tees, and utility cargo silhouettes.",
    bannerImage: "/images/catalog/hoodie-terracotta-knit.jpg",
    accentHex: "#D44725",
    kind: "edit",
    matchProduct: (p) =>
      p.collection_tags?.includes("streetwear") ||
      ["hoodies", "t-shirts"].includes(p.category?.slug ?? "") ||
      p.name.toLowerCase().includes("cargo"),
  },
  {
    slug: "casual-wear",
    title: "Casual Wear",
    eyebrow: "Daily Rotation",
    description:
      "Versatile smart-casual chinos, combed piqué polos, and washed cotton essentials.",
    bannerImage: "/images/catalog/banner-pants-editorial.jpg",
    accentHex: "#CE936D",
    kind: "edit",
    matchProduct: (p) =>
      p.collection_tags?.includes("casual-wear") ||
      ["pants", "polo-t-shirts", "t-shirts"].includes(p.category?.slug ?? ""),
  },
  {
    slug: "new-arrivals",
    title: "New Arrivals",
    eyebrow: "Latest Drop",
    description:
      "Fresh seasonal additions across tailoring, casuals, knitwear, and performance lines.",
    bannerImage: "/images/catalog/banner-knit-olive-polo.jpg",
    accentHex: "#D44725",
    kind: "edit",
    matchProduct: (p) => Boolean(p.is_new_arrival),
  },
  {
    slug: "best-sellers",
    title: "Best Sellers",
    eyebrow: "Client Favorites",
    description:
      "Most requested silhouettes rated for fabric structure, fit consistency, and value.",
    bannerImage: "/images/catalog/banner-outerwear-corridor.jpg",
    accentHex: "#6B94B6",
    kind: "edit",
    matchProduct: (p) => Boolean(p.is_best_seller || p.is_featured),
  },
  {
    slug: "sale",
    title: "Seasonal Offers",
    eyebrow: "Value Picks · ₹799 & Under",
    description:
      "Special markdowns and essential wardrobe staples priced at ₹799 or below.",
    bannerImage: "/images/catalog/pants-olive-cargo.jpg",
    accentHex: "#D44725",
    kind: "edit",
    matchProduct: (p) =>
      Number(p.base_price) <= 799 || (p.discount_percentage ?? 0) >= 20,
  },
];

export const COLLECTION_ALIASES: Record<string, string> = {
  shirt: "shirts",
  tshirt: "t-shirts",
  tshirts: "t-shirts",
  "t-shirt": "t-shirts",
  trouser: "trousers",
  pant: "pants",
  chinos: "pants",
  polo: "polo-t-shirts",
  polos: "polo-t-shirts",
  "polo-t-shirt": "polo-t-shirts",
  hoodie: "hoodies",
  gym: "gym-wear",
  activewear: "gym-wear",
  oversized: "oversized-t-shirts",
  "oversized-tshirts": "oversized-t-shirts",
  offers: "sale",
  casual: "casual-wear",
  "new-in": "new-arrivals",
  bestsellers: "best-sellers",
};

export function resolveCollectionSlug(raw: string): string {
  const clean = raw.toLowerCase().trim();
  return COLLECTION_ALIASES[clean] ?? clean;
}

export function getCollectionBySlug(slug: string): CuratedCollection | null {
  return CURATED_COLLECTIONS.find((c) => c.slug === slug) ?? null;
}

export const SAMPLE_REVIEWS: ProductReview[] = [
  {
    id: "rev-01",
    product_id: "22222222-2222-4222-8222-222222222201",
    reviewer_name: "Arjun Malhotra",
    rating: 5,
    title: "Crisp collar holds up all day",
    comment:
      "Opaque cotton poplin with structured collar points and clean stitching throughout.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 14,
    created_at: "2026-11-18T10:30:00Z",
  },
  {
    id: "rev-02",
    product_id: "22222222-2222-4222-8222-222222222227",
    reviewer_name: "Rohan Deshmukh",
    rating: 5,
    title: "Substantial 420 GSM fleece weight",
    comment:
      "The oatmeal colour matches the photography cleanly and the double-lined hood keeps its shape.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 21,
    created_at: "2026-11-22T15:10:00Z",
  },
  {
    id: "rev-03",
    product_id: "22222222-2222-4222-8222-222222222215",
    reviewer_name: "Siddharth Nair",
    rating: 5,
    title: "Clean double-pleated drape",
    comment:
      "Midnight navy pairs easily with crisp Oxford shirts or crew tees without pulling at the knee.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 18,
    created_at: "2026-11-25T09:15:00Z",
  },
  {
    id: "rev-04",
    product_id: "22222222-2222-4222-8222-222222222225",
    reviewer_name: "Kabir Verma",
    rating: 5,
    title: "Structured knit collar",
    comment:
      "Slate-charcoal tone looks sharp with stone chinos and stays flat after washing.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 11,
    created_at: "2026-11-29T18:40:00Z",
  },
  {
    id: "rev-05",
    product_id: "22222222-2222-4222-8222-222222222211",
    reviewer_name: "Vikramaditya Rao",
    rating: 5,
    title: "Heavyweight tee with thick rib neck",
    comment:
      "Dense matte cotton that holds shape around the neck and shoulders.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 16,
    created_at: "2026-12-01T12:00:00Z",
  },
  {
    id: "rev-06",
    product_id: "22222222-2222-4222-8222-222222222232",
    reviewer_name: "Neeraj Chauhan",
    rating: 4,
    title: "Breathable fabric for training",
    comment:
      "Moves easily during heavy sessions and dries quickly afterwards.",
    fit_feedback: "true_to_size",
    is_verified_purchase: true,
    is_approved: true,
    helpful_count: 9,
    created_at: "2026-12-03T11:20:00Z",
  },
];
