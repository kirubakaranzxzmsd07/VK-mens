import type {
  Category,
  HomepageBanner,
  LookbookEntry,
  Product,
} from "@/types/database";

export const CANONICAL_CATEGORY_ORDER = [
  "shirts",
  "t-shirts",
  "trousers",
  "pants",
  "polo-t-shirts",
  "hoodies",
  "gym-wear",
] as const;

export const ALLOWED_CATEGORY_SLUGS = new Set<string>(CANONICAL_CATEGORY_ORDER);

/**
 * Curated menswear catalog restricted exclusively to:
 * Shirts, T-Shirts, Trousers, Pants, Polo T-Shirts, Hoodies, and Gym Wear.
 * Every piece is priced strictly under INR 1,000 (INR 449 - INR 999).
 */
export const SAMPLE_CATEGORIES: Category[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Shirts",
    slug: "shirts",
    description: "Crisp French-cuff poplin, band-collar linen, brushed check, and everyday Oxford shirts.",
    image_url: "/images/catalog/cat-shirts.jpg",
    parent_id: null,
    display_order: 1,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "T-Shirts",
    slug: "t-shirts",
    description: "Heavyweight combed-cotton crew-neck, sandstone ribbed, and drop-shoulder essentials.",
    image_url: "/images/catalog/cat-t-shirts.jpg",
    parent_id: null,
    display_order: 2,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    name: "Trousers",
    slug: "trousers",
    description: "Double-pleated wool blend, tapered formal, and tailored linen trousers.",
    image_url: "/images/catalog/cat-trousers.jpg",
    parent_id: null,
    display_order: 3,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    name: "Pants",
    slug: "pants",
    description: "Relaxed stone chinos, multi-pocket olive cargos, and five-pocket everyday pants.",
    image_url: "/images/catalog/cat-pants.jpg",
    parent_id: null,
    display_order: 4,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    name: "Polo T-Shirts",
    slug: "polo-t-shirts",
    description: "Textured piqué cotton, knit open-collar, and tipped smart casual polos.",
    image_url: "/images/catalog/cat-polo-t-shirts.jpg",
    parent_id: null,
    display_order: 5,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    name: "Hoodies",
    slug: "hoodies",
    description: "Heavyweight brushed-fleece minimalist pullover and streetwear hoodies.",
    image_url: "/images/catalog/cat-hoodies.jpg",
    parent_id: null,
    display_order: 6,
    is_active: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    name: "Gym Wear",
    slug: "gym-wear",
    description: "Moisture-wicking training tees, athletic shorts, and compression tanks.",
    image_url: "/images/catalog/cat-gym-wear.jpg",
    parent_id: null,
    display_order: 7,
    is_active: true,
  },
];

interface ProductSpec {
  index: number;
  categoryIndex: number;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  fabricCare: string;
  fitNotes: string;
  price: number;
  compareAtPrice: number | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  primaryImage: string;
  secondaryImage?: string;
  sizes: string[];
  colour: string;
  colourHex: string;
  altColour?: { colour: string; hex: string };
  skuPrefix: string;
  weightGrams: number;
}

const CATEGORY_GALLERY_POOL: Record<string, string[]> = {
  shirts: [
    "/images/catalog/cat-shirts.jpg",
    "/images/catalog/shirt-oxford-rolled.jpg",
    "/images/catalog/shirt-ivory-linen.jpg",
    "/images/catalog/shirt-espresso-drape.jpg",
    "/images/catalog/shirt-oxblood-check.jpg",
    "/images/catalog/shirt-olive-poplin.jpg",
  ],
  "t-shirts": [
    "/images/catalog/cat-t-shirts.jpg",
    "/images/catalog/tee-heather-grey.jpg",
    "/images/catalog/tee-sandstone-rib.jpg",
    "/images/catalog/tee-oversized-white.jpg",
    "/images/catalog/tee-black-atelier.jpg",
  ],
  trousers: [
    "/images/catalog/cat-trousers.jpg",
    "/images/catalog/trouser-atelier-charcoal.jpg",
    "/images/catalog/trouser-obsidian-tailored.jpg",
    "/images/catalog/trouser-navy-tapered.jpg",
    "/images/catalog/trouser-ivory-linen.jpg",
  ],
  pants: [
    "/images/catalog/cat-pants.jpg",
    "/images/catalog/pants-olive-cargo.jpg",
    "/images/catalog/pants-obsidian-tapered.jpg",
    "/images/catalog/pants-umber-twill.jpg",
    "/images/catalog/banner-pants-editorial.jpg",
  ],
  "polo-t-shirts": [
    "/images/catalog/cat-polo-t-shirts.jpg",
    "/images/catalog/polo-obsidian-pique.jpg",
    "/images/catalog/polo-slate-pique.jpg",
    "/images/catalog/polo-terracotta-knit.jpg",
    "/images/catalog/banner-knit-olive-polo.jpg",
  ],
  hoodies: [
    "/images/catalog/cat-hoodies.jpg",
    "/images/catalog/hoodie-black-fleece.jpg",
    "/images/catalog/hoodie-olive-terry.jpg",
    "/images/catalog/hoodie-terracotta-knit.jpg",
    "/images/catalog/hoodie-slate-zip.jpg",
  ],
  "gym-wear": [
    "/images/catalog/cat-gym-wear.jpg",
    "/images/catalog/gym-black-tank.jpg",
    "/images/catalog/gym-monochrome-training.jpg",
  ],
};

function buildSampleProduct(spec: ProductSpec): Product {
  const num = String(spec.index).padStart(2, "0");
  const productId = `22222222-2222-4222-8222-2222222222${num}`;
  const category = SAMPLE_CATEGORIES[spec.categoryIndex];

  const discountPct =
    spec.compareAtPrice && spec.compareAtPrice > spec.price
      ? Math.round(
          ((spec.compareAtPrice - spec.price) / spec.compareAtPrice) * 100
        )
      : 0;

  const pool = (CATEGORY_GALLERY_POOL[category.slug] ?? []).filter(
    (u) => u !== spec.primaryImage && u !== spec.secondaryImage
  );
  const rotatedPool =
    pool.length > 0
      ? pool.map((_, i) => pool[(i + spec.index) % pool.length])
      : [];
  const companionUrls = [
    ...(spec.secondaryImage ? [spec.secondaryImage] : []),
    ...rotatedPool,
  ].slice(0, 3);
  const companionTypes = ["model", "side", "fabric"] as const;
  const companionLabels = ["Model Fit", "Side Silhouette", "Fabric Detail"];

  const images = [
    {
      id: `img-${num}-a`,
      product_id: productId,
      url: spec.primaryImage,
      cloudinary_public_id: null,
      image_type: "front" as const,
      is_approved: true,
      source: "brand" as const,
      alt_text: spec.name,
      colour: spec.colour,
      sort_order: 0,
      is_primary: true,
    },
    ...companionUrls.map((url, idx) => ({
      id: `img-${num}-${String.fromCharCode(98 + idx)}`,
      product_id: productId,
      url,
      cloudinary_public_id: null,
      image_type: companionTypes[idx % companionTypes.length],
      is_approved: true,
      source: "brand" as const,
      alt_text: `${spec.name} — ${companionLabels[idx % companionLabels.length]}`,
      colour: idx === 0 && spec.altColour ? spec.altColour.colour : spec.colour,
      sort_order: idx + 1,
      is_primary: false,
    })),
  ];

  const variants = spec.sizes.map((size, vIdx) => {
    const useAlt = spec.altColour && vIdx === spec.sizes.length - 1;
    const varColour = useAlt ? spec.altColour!.colour : spec.colour;
    const varHex = useAlt ? spec.altColour!.hex : spec.colourHex;
    const vCode = `${num}0${vIdx + 1}`;
    const variantId = `33333333-3333-4333-8333-33333333${vCode}`;

    return {
      id: variantId,
      product_id: productId,
      size,
      colour: varColour,
      colour_hex: varHex,
      sku: `${spec.skuPrefix}-${useAlt ? "ALT-" : ""}${size}`,
      price: spec.price,
      compare_at_price: spec.compareAtPrice,
      weight_grams: spec.weightGrams,
      is_available: true,
      inventory: {
        id: `inv-${vCode}`,
        variant_id: variantId,
        quantity: 12 + ((spec.index + vIdx) % 8),
        reserved_quantity: 0,
        low_stock_threshold: 4,
      },
    };
  });

  const subtitleClean = spec.subtitle.replace(/^Sample Test Item\s*—\s*/i, "");
  const slug = category.slug;
  const derivedTags = new Set<string>([slug]);
  if (spec.isNewArrival) derivedTags.add("new-arrivals");
  if (spec.isFeatured || spec.index % 3 === 1) derivedTags.add("best-sellers");
  if (spec.price <= 799 || discountPct >= 20) derivedTags.add("sale");
  if (
    slug === "t-shirts" &&
    (spec.fitNotes.toLowerCase().includes("oversized") ||
      spec.name.toLowerCase().includes("heavyweight") ||
      spec.name.toLowerCase().includes("drop-shoulder"))
  ) {
    derivedTags.add("oversized-t-shirts");
  }
  if (slug === "hoodies" || slug === "t-shirts" || spec.name.toLowerCase().includes("cargo")) {
    derivedTags.add("streetwear");
  }
  if (["shirts", "pants", "polo-t-shirts", "t-shirts"].includes(slug)) {
    derivedTags.add("casual-wear");
  }
  if (slug === "trousers" || spec.name.toLowerCase().includes("formal")) {
    derivedTags.add("formal-tailoring");
  }

  return {
    id: productId,
    category_id: category.id,
    name: spec.name,
    slug: spec.slug,
    sku: spec.skuPrefix,
    brand: "VK FOR MEN",
    subtitle: subtitleClean,
    description: spec.description,
    fabric_care: spec.fabricCare,
    fit_notes: spec.fitNotes,
    base_price: spec.price,
    compare_at_price: spec.compareAtPrice,
    discount_percentage: discountPct,
    is_featured: spec.isFeatured,
    is_new_arrival: spec.isNewArrival,
    is_best_seller: spec.isFeatured || spec.index % 3 === 1,
    is_active: true,
    is_sample_catalog: true,
    fit_type: spec.fitNotes,
    collection_tags: Array.from(derivedTags),
    popularity_score: 120 - spec.index + (spec.isFeatured ? 30 : 0),
    category,
    images,
    variants,
  };
}

const PRODUCT_SPECS: ProductSpec[] = [
  // ================= SHIRTS (0) =================
  {
    index: 1,
    categoryIndex: 0,
    name: "Crisp White French-Cuff Shirt",
    slug: "crisp-white-french-cuff-shirt",
    subtitle: "Long-Staple Cotton Poplin",
    description:
      "Tailored formal shirt in crisp white cotton poplin featuring a structured spread collar and double-button cuffs.",
    fabricCare: "100% Cotton Poplin. Machine wash cold, line dry.",
    fitNotes: "Tailored modern cut.",
    price: 899,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/cat-shirts.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Crisp White",
    colourHex: "#FFFFFF",
    skuPrefix: "VK-SHT-01",
    weightGrams: 320,
  },
  {
    index: 2,
    categoryIndex: 0,
    name: "Rolled-Sleeve Everyday Oxford Shirt",
    slug: "rolled-sleeve-everyday-oxford-shirt",
    subtitle: "Breathable Washed Oxford",
    description:
      "Versatile casual button-down Oxford shirt washed for soft all-day comfort from desk to evening.",
    fabricCare: "100% Combed Oxford Cotton. Cold gentle wash.",
    fitNotes: "Relaxed smart-casual silhouette.",
    price: 799,
    compareAtPrice: 949,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/shirt-oxford-rolled.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Warm Alabaster",
    colourHex: "#F7F5F0",
    skuPrefix: "VK-SHT-02",
    weightGrams: 330,
  },
  {
    index: 3,
    categoryIndex: 0,
    name: "Ivory Band-Collar Linen Shirt",
    slug: "sky-pinstripe-formal-shirt",
    subtitle: "Sunlit Washed Linen Blend",
    description:
      "Minimalist ivory band-collar shirt with rolled sleeves crafted in breathable long-staple linen cotton.",
    fabricCare: "70% Cotton, 30% Linen. Cold machine wash.",
    fitNotes: "Structured slim-regular tailoring.",
    price: 849,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/shirt-ivory-linen.jpg",
    sizes: ["S", "M", "L"],
    colour: "Warm Ivory",
    colourHex: "#EDE6DC",
    skuPrefix: "VK-SHT-03",
    weightGrams: 310,
  },
  {
    index: 4,
    categoryIndex: 0,
    name: "Espresso Silk-Weave Drape Shirt",
    slug: "indigo-slate-check-poplin-shirt",
    subtitle: "Matte Tailored Overshirt",
    description:
      "Deep espresso button-down woven with a fluid drape designed for architectural smart-casual layering.",
    fabricCare: "100% Mercerized Cotton Twill. Machine wash cold.",
    fitNotes: "Everyday tapered fit.",
    price: 749,
    compareAtPrice: 949,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/shirt-espresso-drape.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Espresso Umber",
    colourHex: "#3D312A",
    skuPrefix: "VK-SHT-04",
    weightGrams: 325,
  },
  {
    index: 5,
    categoryIndex: 0,
    name: "Oxblood & Obsidian Check Shirt",
    slug: "oxblood-obsidian-check-shirt",
    subtitle: "Brushed Heritage Flannel",
    description:
      "Bold burgundy-crimson and obsidian buffalo-check button-down woven in soft brushed cotton flannel.",
    fabricCare: "100% Brushed Cotton Flannel. Cold wash separately.",
    fitNotes: "Relaxed overshirt cut.",
    price: 899,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/shirt-oxblood-check.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Heritage Oxblood",
    colourHex: "#5A1E28",
    skuPrefix: "VK-SHT-05",
    weightGrams: 380,
  },
  {
    index: 6,
    categoryIndex: 0,
    name: "Sage Olive Poplin Button-Down Shirt",
    slug: "botanical-navy-short-sleeve-resort-shirt",
    subtitle: "Matte Combed Cotton Poplin",
    description:
      "Crisp matte olive dress button-down woven in breathable cotton poplin with tonal buttons.",
    fabricCare: "100% Combed Cotton Poplin. Machine wash cold.",
    fitNotes: "Tailored regular drape.",
    price: 699,
    compareAtPrice: 899,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/shirt-olive-poplin.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Deep Olive",
    colourHex: "#4B5338",
    skuPrefix: "VK-SHT-06",
    weightGrams: 280,
  },

  // ================= T-SHIRTS (1) =================
  {
    index: 7,
    categoryIndex: 1,
    name: "Essential Heavyweight Crew T-Shirt",
    slug: "essential-heavyweight-crew-t-shirt",
    subtitle: "240 GSM Combed Supima Cotton",
    description:
      "Clean architectural crew-neck t-shirt cut in dense 240 GSM combed cotton jersey with a reinforced rib collar.",
    fabricCare: "100% Combed Cotton. Machine wash cold inside out.",
    fitNotes: "Regular structured tee block.",
    price: 599,
    compareAtPrice: 799,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/cat-t-shirts.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Alabaster White",
    colourHex: "#F7F5F0",
    skuPrefix: "VK-TEE-07",
    weightGrams: 260,
  },
  {
    index: 8,
    categoryIndex: 1,
    name: "Heather Grey Supima Crew Tee",
    slug: "athletic-stretch-supima-white-tee",
    subtitle: "Contour Jersey Knit",
    description:
      "Tapered everyday heather grey crew t-shirt with clean sleeve hem and soft elastane recovery for athletic proportions.",
    fabricCare: "95% Cotton, 5% Elastane. Cold wash.",
    fitNotes: "Athletic contoured fit.",
    price: 499,
    compareAtPrice: 699,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/tee-heather-grey.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Heather Grey",
    colourHex: "#9E9D99",
    skuPrefix: "VK-TEE-08",
    weightGrams: 230,
  },
  {
    index: 9,
    categoryIndex: 1,
    name: "Sandstone Ribbed Knit Crew T-Shirt",
    slug: "sage-olive-combed-cotton-t-shirt",
    subtitle: "Combed Micro-Rib Knit",
    description:
      "Warm sandstone-beige ribbed knit crew-neck t-shirt delivering structured collar recovery and soft drape.",
    fabricCare: "100% Bio-Washed Combed Cotton. Dry flat.",
    fitNotes: "Classic everyday regular fit.",
    price: 549,
    compareAtPrice: 749,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/tee-sandstone-rib.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Warm Sandstone",
    colourHex: "#DCCBB5",
    skuPrefix: "VK-TEE-09",
    weightGrams: 245,
  },
  {
    index: 10,
    categoryIndex: 1,
    name: "Relaxed Drop-Shoulder Studio Tee",
    slug: "relaxed-drop-shoulder-studio-tee",
    subtitle: "Boxy Oversized 260 GSM",
    description:
      "Architectural oversized studio t-shirt with dropped shoulders, thick bound neckline, and clean boxy drape.",
    fabricCare: "100% Heavy Jersey Cotton. Machine wash cold.",
    fitNotes: "Relaxed oversized street fit.",
    price: 649,
    compareAtPrice: 849,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/tee-oversized-white.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Chalk White",
    colourHex: "#EFECE6",
    skuPrefix: "VK-TEE-10",
    weightGrams: 290,
  },
  {
    index: 11,
    categoryIndex: 1,
    name: "Monochrome Obsidian Crew T-Shirt",
    slug: "monochrome-obsidian-crew-t-shirt",
    subtitle: "Deep Dyed Matte Black",
    description:
      "Deep-dyed obsidian black crew t-shirt tailored as a refined standalone tee or base layer.",
    fabricCare: "100% Ring-Spun Cotton. Wash dark colours separately.",
    fitNotes: "Slim-regular tailored block.",
    price: 499,
    compareAtPrice: 699,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/tee-black-atelier.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Obsidian Ink",
    colourHex: "#1A1A1A",
    skuPrefix: "VK-TEE-11",
    weightGrams: 240,
  },

  // ================= TROUSERS (2) =================
  {
    index: 12,
    categoryIndex: 2,
    name: "Studio Pleated Wool-Blend Trouser",
    slug: "studio-ribbed-twill-dress-trouser",
    subtitle: "Crisp Tailored Blend Twill",
    description:
      "Relaxed full-length double-pleated charcoal trouser crafted for sharp drape over leather footwear.",
    fabricCare: "Structured Poly-Viscose Twill. Dry clean or gentle cold cycle.",
    fitNotes: "Mid-rise with wide tailored drape.",
    price: 999,
    compareAtPrice: null,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/trouser-atelier-charcoal.jpg",
    sizes: ["30", "32", "34", "36"],
    colour: "Charcoal Stone",
    colourHex: "#383735",
    skuPrefix: "VK-TRS-12",
    weightGrams: 490,
  },
  {
    index: 13,
    categoryIndex: 2,
    name: "Travertine Double-Pleated Trouser",
    slug: "classic-tailored-charcoal-trouser",
    subtitle: "Pressed Center Crease",
    description:
      "Refined tailored medium-grey double-pleated trouser crafted to drape cleanly over leather loafers.",
    fabricCare: "Breathable Suiting Twill. Cold delicate wash.",
    fitNotes: "Tailored straight formal leg.",
    price: 949,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/cat-trousers.jpg",
    sizes: ["30", "32", "34"],
    colour: "Travertine Grey",
    colourHex: "#6B6D70",
    skuPrefix: "VK-TRS-13",
    weightGrams: 460,
  },
  {
    index: 14,
    categoryIndex: 2,
    name: "Obsidian Architectural Suit Trouser",
    slug: "slate-relaxed-pleated-trouser",
    subtitle: "Matte Wool-Touch Tailoring",
    description:
      "Sharp midnight-charcoal tailored trouser structured with a crisp front crease and generous thigh ease.",
    fabricCare: "Brushed Cotton-Blend Weave. Machine wash cold.",
    fitNotes: "Relaxed ankle-tapered leg.",
    price: 849,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/trouser-obsidian-tailored.jpg",
    sizes: ["30", "32", "34"],
    colour: "Midnight Charcoal",
    colourHex: "#1F2024",
    skuPrefix: "VK-TRS-14",
    weightGrams: 440,
  },
  {
    index: 15,
    categoryIndex: 2,
    name: "Midnight Navy Tapered Formal Trouser",
    slug: "houndstooth-formal-ankle-trouser",
    subtitle: "Micro-Crease Tailoring",
    description:
      "Crisp midnight navy tapered ankle dress trouser crafted for clean pairing with dress shirts or knit polos.",
    fabricCare: "Structured Cotton Blend. Gentle wash or dry clean.",
    fitNotes: "Clean slim ankle length.",
    price: 949,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/trouser-navy-tapered.jpg",
    sizes: ["30", "32", "34"],
    colour: "Midnight Navy",
    colourHex: "#1E283A",
    skuPrefix: "VK-TRS-15",
    weightGrams: 450,
  },
  {
    index: 16,
    categoryIndex: 2,
    name: "Ivory Tailored Colonnade Trouser",
    slug: "midnight-ink-straight-dress-trouser",
    subtitle: "Double-Pleat Linen Tailoring",
    description:
      "Relaxed ivory tailored formal trouser finished with deep double pleats, belt loops, and side pockets.",
    fabricCare: "Linen-Cotton Suiting Blend. Cold delicate wash.",
    fitNotes: "Modern tailored straight cut.",
    price: 899,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/trouser-ivory-linen.jpg",
    sizes: ["30", "32", "34", "36"],
    colour: "Tailored Ivory",
    colourHex: "#EDE6D9",
    skuPrefix: "VK-TRS-16",
    weightGrams: 470,
  },

  // ================= PANTS (3) =================
  {
    index: 17,
    categoryIndex: 3,
    name: "Sandstone Relaxed Everyday Chino Pants",
    slug: "ochre-tapered-chino-pants",
    subtitle: "Soft Washed Cotton Twill",
    description:
      "Relaxed light-stone cotton twill pants cut cleanly for pairing with knitwear, coats, or studio tees.",
    fabricCare: "98% Cotton, 2% Elastane. Cold gentle wash.",
    fitNotes: "Tapered slim-regular fit.",
    price: 799,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/cat-pants.jpg",
    sizes: ["30", "32", "34", "36"],
    colour: "Light Stone",
    colourHex: "#DCD7CE",
    skuPrefix: "VK-PNT-17",
    weightGrams: 460,
  },
  {
    index: 18,
    categoryIndex: 3,
    name: "Olive Utility Multi-Pocket Cargo Pants",
    slug: "olive-utility-multi-pocket-cargo-pants",
    subtitle: "Structured Ripstop Cotton",
    description:
      "Clean-profile olive green utility cargo pants featuring low-bulk bellows pockets, articulated knees, and tapered hems.",
    fabricCare: "100% Combed Twill Ripstop. Cold machine wash.",
    fitNotes: "Relaxed utility taper.",
    price: 899,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/pants-olive-cargo.jpg",
    sizes: ["30", "32", "34"],
    colour: "Field Olive",
    colourHex: "#4A5238",
    skuPrefix: "VK-PNT-18",
    weightGrams: 510,
  },
  {
    index: 19,
    categoryIndex: 3,
    name: "Raw Obsidian 5-Pocket Everyday Pants",
    slug: "raw-slate-five-pocket-everyday-pants",
    subtitle: "Soft Washed Stretch Twill",
    description:
      "Durable five-pocket straight everyday pants with clean matte obsidian black finish and ankle taper.",
    fabricCare: "99% Cotton, 1% Elastane. Cold gentle wash.",
    fitNotes: "Classic straight 5-pocket cut.",
    price: 749,
    compareAtPrice: 949,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/pants-obsidian-tapered.jpg",
    sizes: ["30", "32", "34", "36"],
    colour: "Charcoal Black",
    colourHex: "#1A1A1C",
    skuPrefix: "VK-PNT-19",
    weightGrams: 480,
  },
  {
    index: 20,
    categoryIndex: 3,
    name: "Warm Umber Relaxed Twill Pants",
    slug: "charcoal-drawstring-lounge-pants",
    subtitle: "Brushed Earth-Tone Wide Twill",
    description:
      "Structured espresso-umber relaxed casual pants crafted in brushed cotton twill for weekend travel and city wear.",
    fabricCare: "100% Brushed Cotton Twill. Cold wash.",
    fitNotes: "Easy relaxed tapered cut.",
    price: 699,
    compareAtPrice: 899,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/pants-umber-twill.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Warm Umber",
    colourHex: "#5E4638",
    skuPrefix: "VK-PNT-20",
    weightGrams: 430,
  },
  {
    index: 21,
    categoryIndex: 3,
    name: "Warm Stone Smart-Fit Chino Pants",
    slug: "warm-stone-smart-fit-chino-pants",
    subtitle: "Peached Cotton Twill",
    description:
      "Peached neutral stone chinos cut cleanly through the hip and knee for daily wear under polos or tees.",
    fabricCare: "98% Cotton, 2% Lycra. Cold wash.",
    fitNotes: "Tapered smart casual.",
    price: 849,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/pants-limestone-chino.jpg",
    sizes: ["30", "32", "34"],
    colour: "Warm Cream",
    colourHex: "#EAE2D3",
    skuPrefix: "VK-PNT-21",
    weightGrams: 440,
  },

  // ================= POLO T-SHIRTS (4) =================
  {
    index: 22,
    categoryIndex: 4,
    name: "Midnight Navy Textured Piqué Polo",
    slug: "signature-zip-collar-pique-polo",
    subtitle: "Honeycomb Mercerized Piqué",
    description:
      "Textured midnight navy short-sleeve piqué polo knitted with crisp tailored ribbing and breathable weave.",
    fabricCare: "100% Mercerized Cotton. Gentle cold wash.",
    fitNotes: "Tailored athletic-slim silhouette.",
    price: 799,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/cat-polo-t-shirts.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Midnight Navy",
    colourHex: "#1E2738",
    skuPrefix: "VK-PLO-22",
    weightGrams: 310,
  },
  {
    index: 23,
    categoryIndex: 4,
    name: "Pure White Knit-Collar Polo T-Shirt",
    slug: "pure-white-knit-collar-polo",
    subtitle: "Breathable Honeycomb Knit",
    description:
      "Crisp pure white knitted polo crafted with an open structured collar and fitted ribbed cuffs.",
    fabricCare: "100% Combed Cotton Knit. Lay flat to dry.",
    fitNotes: "Classic tailored smart-casual fit.",
    price: 699,
    compareAtPrice: 899,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/polo-white-knit.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Pure White",
    colourHex: "#F4F1EA",
    skuPrefix: "VK-PLO-23",
    weightGrams: 295,
  },
  {
    index: 24,
    categoryIndex: 4,
    name: "Obsidian Piqué Three-Button Polo",
    slug: "obsidian-pique-three-button-polo",
    subtitle: "Matte Charcoal-Black Piqué",
    description:
      "Timeless obsidian black cotton piqué polo finished with dyed tonal buttons and breathable side vents.",
    fabricCare: "100% Double-Knit Piqué Cotton. Cold wash.",
    fitNotes: "Clean structured chest and bicep cut.",
    price: 749,
    compareAtPrice: 949,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/polo-obsidian-pique.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Obsidian Black",
    colourHex: "#161618",
    skuPrefix: "VK-PLO-24",
    weightGrams: 300,
  },
  {
    index: 25,
    categoryIndex: 4,
    name: "Slate-Charcoal Knit Collar Polo",
    slug: "ice-mist-honeycomb-collar-polo",
    subtitle: "Breathable Piqué Knit",
    description:
      "Airy micro-honeycomb piqué polo in slate charcoal tones crafted for warm summers and smart evening dinners.",
    fabricCare: "100% Breathable Cotton. Gentle wash.",
    fitNotes: "Regular smart cut.",
    price: 649,
    compareAtPrice: 849,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/polo-slate-pique.jpg",
    sizes: ["S", "M", "L"],
    colour: "Slate Charcoal",
    colourHex: "#43494E",
    skuPrefix: "VK-PLO-25",
    weightGrams: 280,
  },
  {
    index: 26,
    categoryIndex: 4,
    name: "Terracotta Combed-Cotton Smart Polo",
    slug: "everyday-combed-cotton-smart-polo",
    subtitle: "Tipped Two-Button Placket",
    description:
      "Ultra-soft combed-cotton polo in dusty terracotta with contrast white collar tipping engineered to hold shape.",
    fabricCare: "100% Cotton Piqué. Machine wash cold.",
    fitNotes: "True-to-size regular fit.",
    price: 599,
    compareAtPrice: 799,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/polo-terracotta-knit.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Terracotta Rose",
    colourHex: "#C98A7B",
    skuPrefix: "VK-PLO-26",
    weightGrams: 275,
  },

  // ================= HOODIES (5) =================
  {
    index: 27,
    categoryIndex: 5,
    name: "Stone Oatmeal Heavyweight Fleece Hoodie",
    slug: "alabaster-heavyweight-fleece-hoodie",
    subtitle: "420 GSM Loopback Cotton",
    description:
      "Minimalist stone oatmeal pullover hoodie constructed in 420 GSM brushed loopback cotton with double-layered hood and kangaroo pocket.",
    fabricCare: "100% Cotton Fleece. Cold gentle wash, dry flat.",
    fitNotes: "Relaxed dropped-shoulder block.",
    price: 949,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/cat-hoodies.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Stone Oatmeal",
    colourHex: "#DCD7CE",
    skuPrefix: "VK-HOD-27",
    weightGrams: 680,
  },
  {
    index: 28,
    categoryIndex: 5,
    name: "Obsidian Heavyweight Pullover Hoodie",
    slug: "minimalist-chalk-kangaroo-hoodie",
    subtitle: "Brushed Interior Drawcord",
    description:
      "Jet-black essential pullover hoodie featuring matte black cord tips, wide ribbed cuffs, kangaroo pocket, and warm brushed fleece.",
    fabricCare: "85% Cotton, 15% Polyester Fleece. Cold wash.",
    fitNotes: "Structured regular hoodie fit.",
    price: 899,
    compareAtPrice: 999,
    isFeatured: true,
    isNewArrival: false,
    primaryImage: "/images/catalog/hoodie-black-fleece.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Obsidian Black",
    colourHex: "#181818",
    skuPrefix: "VK-HOD-28",
    weightGrams: 620,
  },
  {
    index: 29,
    categoryIndex: 5,
    name: "Botanical Olive Loopback Hoodie",
    slug: "winter-brushed-fleece-crew-pullover",
    subtitle: "Thick Brushed Loopback Hoodie",
    description:
      "Minimalist sage-olive pullover hoodie cut in heavyweight loopback fleece with structured two-piece hood and wide ribbing.",
    fabricCare: "100% Cotton Fleece. Machine wash cold.",
    fitNotes: "Relaxed everyday fleece cut.",
    price: 849,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/hoodie-olive-terry.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Botanical Olive",
    colourHex: "#6F7A5B",
    skuPrefix: "VK-HOD-29",
    weightGrams: 580,
  },
  {
    index: 30,
    categoryIndex: 5,
    name: "Terracotta Rust Heavyweight Hoodie",
    slug: "amber-street-drop-fleece-hoodie",
    subtitle: "Burnt Clay Streetwear Fleece",
    description:
      "Rich terracotta-rust heavyweight pullover hoodie finished with clean double-needle seams and structured kangaroo pocket.",
    fabricCare: "100% Loopback Cotton. Wash inside out cold.",
    fitNotes: "Oversized street silhouette.",
    price: 949,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/hoodie-terracotta-knit.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Burnt Terracotta",
    colourHex: "#D44725",
    skuPrefix: "VK-HOD-30",
    weightGrams: 660,
  },
  {
    index: 31,
    categoryIndex: 5,
    name: "Slate Charcoal Full-Zip Hoodie",
    slug: "obsidian-drop-shoulder-fleece-pullover",
    subtitle: "Heavyweight Full-Zip Fleece Layer",
    description:
      "Charcoal-slate full-zip brushed fleece hoodie crafted with twin front welt pockets for easy everyday layering.",
    fabricCare: "100% Heavy Cotton Fleece. Cold wash.",
    fitNotes: "Drop-shoulder relaxed drape.",
    price: 799,
    compareAtPrice: 999,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/hoodie-slate-zip.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Slate Charcoal",
    colourHex: "#42464B",
    skuPrefix: "VK-HOD-31",
    weightGrams: 610,
  },

  // ================= GYM WEAR (6) =================
  {
    index: 32,
    categoryIndex: 6,
    name: "Sandstone & Black Performance Gym Set",
    slug: "oxblood-charcoal-performance-gym-set",
    subtitle: "Quick-Dry Performance Blend",
    description:
      "Moisture-wicking stone training tee paired with black four-way stretch athletic shorts.",
    fabricCare: "90% Performance Poly, 10% Elastane. Cold wash.",
    fitNotes: "Athletic contoured fit.",
    price: 749,
    compareAtPrice: 949,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/cat-gym-wear.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Sandstone Slate",
    colourHex: "#D2C7B8",
    skuPrefix: "VK-GYM-32",
    weightGrams: 280,
  },
  {
    index: 33,
    categoryIndex: 6,
    name: "Dry-Fit Compression Training Tank",
    slug: "dry-fit-compression-training-tank",
    subtitle: "Lightweight Sweat-Wicking Tank",
    description:
      "Featherweight matte black ribbed training tank engineered for unrestricted upper-body mobility during strength sessions.",
    fabricCare: "88% Recycled Poly, 12% Spandex. Do not iron.",
    fitNotes: "Fitted athletic compression block.",
    price: 449,
    compareAtPrice: 649,
    isFeatured: true,
    isNewArrival: true,
    primaryImage: "/images/catalog/gym-black-tank.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Obsidian Black",
    colourHex: "#18181A",
    skuPrefix: "VK-GYM-33",
    weightGrams: 190,
  },
  {
    index: 34,
    categoryIndex: 6,
    name: "Matte Charcoal Performance Tee & Shorts",
    slug: "aero-weave-seven-inch-gym-shorts",
    subtitle: "Four-Way Stretch Training Kit",
    description:
      "Quick-dry matte charcoal performance training tee and 7-inch black athletic shorts built for barbell training.",
    fabricCare: "92% Nylon Stretch, 8% Spandex. Cold gentle wash.",
    fitNotes: "Athletic above-knee 7-inch cut.",
    price: 549,
    compareAtPrice: 749,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/gym-charcoal-lifting.jpg",
    sizes: ["M", "L", "XL"],
    colour: "Charcoal Black",
    colourHex: "#252629",
    skuPrefix: "VK-GYM-34",
    weightGrams: 220,
  },
  {
    index: 35,
    categoryIndex: 6,
    name: "Concrete Studio Aero Performance Tee",
    slug: "heavy-lift-breathable-mesh-gym-tee",
    subtitle: "Lightweight Sweat-Wicking Jersey",
    description:
      "Fitted charcoal athletic crewneck t-shirt built for high-output conditioning and minimal studio sessions.",
    fabricCare: "86% Technical Nylon, 14% Elastane. Line dry.",
    fitNotes: "Athletic performance cut.",
    price: 699,
    compareAtPrice: 899,
    isFeatured: false,
    isNewArrival: false,
    primaryImage: "/images/catalog/gym-concrete-tee.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Concrete Charcoal",
    colourHex: "#383A3D",
    skuPrefix: "VK-GYM-35",
    weightGrams: 240,
  },
  {
    index: 36,
    categoryIndex: 6,
    name: "Monochrome Endurance Training Shorts",
    slug: "ultra-light-wicking-gym-singlet",
    subtitle: "Stretch Mobility Calisthenics Shorts",
    description:
      "Minimalist obsidian training shorts engineered with side mobility vents for bar pull-ups and endurance sessions.",
    fabricCare: "65% Combed Cotton, 30% Poly, 5% Spandex. Cold wash.",
    fitNotes: "Trim active fit.",
    price: 499,
    compareAtPrice: 699,
    isFeatured: false,
    isNewArrival: true,
    primaryImage: "/images/catalog/gym-monochrome-training.jpg",
    sizes: ["S", "M", "L", "XL"],
    colour: "Noir Black",
    colourHex: "#1E1E20",
    skuPrefix: "VK-GYM-36",
    weightGrams: 200,
  },
];

export const SAMPLE_PRODUCTS: Product[] = PRODUCT_SPECS.map(buildSampleProduct);

export const SAMPLE_BANNERS: HomepageBanner[] = [
  {
    id: "banner-1",
    title: "Modern Menswear Essentials",
    subtitle:
      "Tailored proportions in breathable cotton poplin, heavyweight jersey, structured fleece, and performance activewear.",
    eyebrow: "SEASON 01 · ALL PIECES UNDER ₹999",
    cta_label: "Explore Collection",
    cta_href: "/shop",
    image_url: "/images/catalog/hero-campaign.jpg",
    placement: "hero",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "banner-2",
    title: "The Tailored Trouser Study",
    subtitle:
      "Vertical-ribbed dress trousers and stretch chinos shaped for effortless desk-to-evening drape.",
    eyebrow: "EDITORIAL CAMPAIGN",
    cta_label: "View Lookbook",
    cta_href: "/lookbook",
    image_url: "/images/catalog/trouser-atelier-charcoal.jpg",
    placement: "campaign",
    sort_order: 2,
    is_active: true,
  },
];

export const SAMPLE_LOOKBOOK: LookbookEntry[] = [
  {
    id: "lb-1",
    title: "Look 01 — Midnight Navy Piqué Polo",
    season: "Chapter I · Structured Piqué",
    caption:
      "Textured midnight navy piqué polo styled cleanly with warm khaki tapered chinos.",
    image_url: "/images/catalog/cat-polo-t-shirts.jpg",
    featured_product_slugs: ["signature-zip-collar-pique-polo"],
    sort_order: 1,
    is_active: true,
  },
  {
    id: "lb-2",
    title: "Look 02 — Rolled Oxford & Dark Pants",
    season: "Chapter II · Crisp Shirting",
    caption:
      "Breathable washed Oxford button-down worn with cuffs rolled over dark trousers.",
    image_url: "/images/catalog/shirt-oxford-rolled.jpg",
    featured_product_slugs: ["rolled-sleeve-everyday-oxford-shirt"],
    sort_order: 2,
    is_active: true,
  },
  {
    id: "lb-3",
    title: "Look 03 — Stone Oatmeal Heavy Fleece",
    season: "Chapter III · Brushed Weight",
    caption:
      "420 GSM loopback hoodie proportioned for clean off-duty layering.",
    image_url: "/images/catalog/cat-hoodies.jpg",
    featured_product_slugs: ["alabaster-heavyweight-fleece-hoodie"],
    sort_order: 3,
    is_active: true,
  },
  {
    id: "lb-4",
    title: "Look 04 — Sandstone Performance Training",
    season: "Chapter IV · Monolith Motion",
    caption:
      "Sandstone performance tee and matte black shorts built for high-intensity training.",
    image_url: "/images/catalog/cat-gym-wear.jpg",
    featured_product_slugs: ["oxblood-charcoal-performance-gym-set"],
    sort_order: 4,
    is_active: true,
  },
];
