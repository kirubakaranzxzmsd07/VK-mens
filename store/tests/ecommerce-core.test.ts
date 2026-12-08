import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALLOWED_CATEGORY_SLUGS,
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
} from "@/lib/catalog/fallback-data";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay-crypto";
import {
  calculateCouponDiscount,
  calculateTieredShippingFee,
} from "@/lib/pricing";
import {
  createOrderSchema,
  indianPhoneSchema,
  indianPincodeSchema,
} from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  normalizeCloudinaryFolder,
  signCloudinaryParams,
} from "@/lib/media/cloudinary-crypto";
import {
  getOptimizedImageUrl,
  isSupportedImageMagicBytes,
  isValidCloudinaryPublicId,
} from "@/lib/media/cloudinary-urls";
import {
  buildPixabayCacheKey,
  getFromPixabayMemoryCache,
  normalizePixabayHit,
  PIXABAY_CACHE_TTL_MS,
  setInPixabayMemoryCache,
} from "@/lib/media/pixabay";
import {
  CURATED_COLLECTIONS,
  getCollectionBySlug,
  SAMPLE_REVIEWS,
} from "@/lib/catalog/nova-collections";
import { buildOrderTimeline } from "@/lib/orders/timeline";

describe("Razorpay Cryptographic Verification", () => {
  const secret = "test_rzp_secret_12345";
  const orderId = "order_TestOrder001";
  const paymentId = "pay_TestPay001";

  it("accepts a valid HMAC-SHA256 payment signature", () => {
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
        secret,
      })
    ).toBe(true);
  });

  it("rejects tampered payment IDs or forged signatures", () => {
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: "pay_Tampered999",
        razorpaySignature: validSig,
        secret,
      })
    ).toBe(false);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "deadbeef",
        secret,
      })
    ).toBe(false);
  });

  it("validates webhook signatures against raw payload", () => {
    const webhookSecret = "whsec_test_999";
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    expect(
      verifyRazorpayWebhookSignature({
        rawBody,
        signatureHeader: sig,
        webhookSecret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawBody + " ",
        signatureHeader: sig,
        webhookSecret,
      })
    ).toBe(false);
  });
});

describe("Pricing, Coupons & Shipping", () => {
  it("applies percentage coupon with max discount cap", () => {
    const res = calculateCouponDiscount(
      {
        discount_type: "percentage",
        discount_value: 20,
        min_order_amount: 5000,
        max_discount_amount: 2500,
        usage_limit: 100,
        used_count: 5,
        starts_at: null,
        expires_at: null,
        is_active: true,
      },
      20000
    );

    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(2500);
  });

  it("rejects coupons below minimum order or past expiry", () => {
    const lowOrder = calculateCouponDiscount(
      {
        discount_type: "fixed",
        discount_value: 1000,
        min_order_amount: 10000,
        max_discount_amount: null,
        usage_limit: null,
        used_count: 0,
        starts_at: null,
        expires_at: null,
        is_active: true,
      },
      5000
    );
    expect(lowOrder.valid).toBe(false);

    const expired = calculateCouponDiscount(
      {
        discount_type: "fixed",
        discount_value: 500,
        min_order_amount: 0,
        max_discount_amount: null,
        usage_limit: null,
        used_count: 0,
        starts_at: null,
        expires_at: "2020-01-01T00:00:00Z",
        is_active: true,
      },
      5000
    );
    expect(expired.valid).toBe(false);
  });

  it("computes tiered shipping fees accurately", () => {
    expect(calculateTieredShippingFee(1499, false)).toBe(0);
    expect(calculateTieredShippingFee(899, false)).toBe(79);
    expect(calculateTieredShippingFee(1499, true)).toBe(49);
    expect(calculateTieredShippingFee(899, true)).toBe(128);
  });

  it("keeps every catalog garment and variant strictly under INR 1,000", () => {
    expect(SAMPLE_PRODUCTS.length).toBeGreaterThanOrEqual(35);
    for (const product of SAMPLE_PRODUCTS) {
      expect(Number(product.base_price)).toBeLessThan(1000);
      expect(Number(product.base_price)).toBeGreaterThan(0);
      if (product.compare_at_price !== null) {
        expect(Number(product.compare_at_price)).toBeLessThan(1000);
      }
      for (const variant of product.variants) {
        expect(Number(variant.price)).toBeLessThan(1000);
      }
    }
  });

  it("provides multiple similar garments for every one of the 7 categories with existing images", () => {
    expect(SAMPLE_CATEGORIES.map((c) => c.slug).sort()).toEqual(
      Array.from(ALLOWED_CATEGORY_SLUGS).sort()
    );
    for (const slug of ALLOWED_CATEGORY_SLUGS) {
      const inCategory = SAMPLE_PRODUCTS.filter((p) => p.category?.slug === slug);
      expect(inCategory.length).toBeGreaterThanOrEqual(5);
    }

    const imgPaths = new Set<string>();
    SAMPLE_CATEGORIES.forEach((c) => c.image_url && imgPaths.add(c.image_url));
    SAMPLE_PRODUCTS.forEach((p) =>
      p.images.forEach((img) => img.url && imgPaths.add(img.url))
    );
    for (const relUrl of imgPaths) {
      const diskPath = path.join(process.cwd(), "public", relUrl.replace(/^\//, ""));
      expect(fs.existsSync(diskPath), `Missing image on disk: ${relUrl}`).toBe(true);
    }
  });
});

describe("Cloudinary Media Security, Signatures & Optimization", () => {
  it("computes deterministic Cloudinary SHA-1 upload signatures cleanly", () => {
    const sig = signCloudinaryParams(
      { timestamp: 1700000000, public_id: "mens-brand/products/shirt-01/img1", overwrite: true },
      "my_api_secret"
    );
    const expected = crypto
      .createHash("sha1")
      .update(
        "overwrite=true&public_id=mens-brand/products/shirt-01/img1&timestamp=1700000000my_api_secret"
      )
      .digest("hex");
    expect(sig).toBe(expected);
  });

  it("enforces owned mens-brand Cloudinary folders and rejects path traversal", () => {
    expect(normalizeCloudinaryFolder("products", "Crisp White Shirt!")).toBe(
      "mens-brand/products/crisp-white-shirt"
    );
    expect(isValidCloudinaryPublicId("mens-brand/products/tee/front-01")).toBe(true);
    expect(isValidCloudinaryPublicId("mens-brand/products/../secret")).toBe(false);
    expect(isValidCloudinaryPublicId("other-tenant/products/x")).toBe(false);
  });

  it("injects responsive WebP/AVIF transformations on Cloudinary URLs only", () => {
    const raw =
      "https://res.cloudinary.com/demo-cloud/image/upload/v17000/mens-brand/products/tee.jpg";
    const card = getOptimizedImageUrl(raw, "card");
    const thumb = getOptimizedImageUrl(raw, "thumb");
    expect(card).toContain("/image/upload/f_auto,q_auto:good,c_fill,g_auto,ar_3:4,w_640,dpr_auto/");
    expect(thumb).toContain("w_220");
    expect(getOptimizedImageUrl("/images/catalog/cat-shirts.jpg", "card")).toBe(
      "/images/catalog/cat-shirts.jpg"
    );
  });

  it("validates image magic bytes matching JPEG and PNG signatures", () => {
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const spoofedText = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0, 0, 0, 0, 0]);
    expect(isSupportedImageMagicBytes(jpegHeader, "image/jpeg")).toBe(true);
    expect(isSupportedImageMagicBytes(spoofedText, "image/jpeg")).toBe(false);
  });
});

describe("Pixabay Discovery Normalization & 24-Hour Cache", () => {
  it("normalizes orientation and retains photographer & licensing note", () => {
    const portrait = normalizePixabayHit({
      id: 101,
      previewURL: "https://cdn.pixabay.com/p.jpg",
      webformatURL: "https://cdn.pixabay.com/w.jpg",
      largeImageURL: "https://cdn.pixabay.com/l.jpg",
      imageWidth: 900,
      imageHeight: 1200,
      tags: "men, shirt, fashion",
      user: "StudioPhotographer",
      user_id: 55,
      pageURL: "https://pixabay.com/photos/101",
    });
    expect(portrait.orientation).toBe("portrait");
    expect(portrait.photographer).toBe("StudioPhotographer");
    expect(portrait.licenseNote).toContain("temporary inspiration");
  });

  it("serves 24-hour cached Pixabay responses and expires stale cache entries", () => {
    const key = buildPixabayCacheKey("mens hoodie", 1, 12, "vertical");
    const now = 1_700_000_000_000;
    setInPixabayMemoryCache(
      key,
      {
        configured: true,
        totalHits: 1,
        page: 1,
        perPage: 12,
        query: "mens hoodie",
        orientation: "vertical",
        hits: [],
      },
      now
    );

    const hit = getFromPixabayMemoryCache(key, now + 60_000);
    expect(hit?.cached).toBe(true);

    const expired = getFromPixabayMemoryCache(key, now + PIXABAY_CACHE_TTL_MS + 1);
    expect(expired).toBeNull();
  });
});

describe("Zod Validation & Rate Limiting", () => {
  it("validates Indian PIN codes and mobile numbers", () => {
    expect(indianPincodeSchema.safeParse("400001").success).toBe(true);
    expect(indianPincodeSchema.safeParse("012345").success).toBe(false);
    expect(indianPhoneSchema.safeParse("+91 9876543210").success).toBe(true);
    expect(indianPhoneSchema.safeParse("12345").success).toBe(false);
  });

  it("rejects empty checkout carts", () => {
    const parsed = createOrderSchema.safeParse({
      email: "client@vkformen.in",
      phone: "9876543210",
      shippingAddress: {
        full_name: "Arjun",
        phone: "9876543210",
        line1: "Marine Drive",
        city: "Mumbai",
        state: "Maharashtra",
        postal_code: "400001",
      },
      items: [],
    });
    expect(parsed.success).toBe(false);
  });

  it("enforces sliding window rate limits", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(false);
  });
});

describe("NØVA Collections, Catalog Constraints & Tracking Timeline", () => {
  it("keeps all products strictly under INR 1,000 across the 7 allowed categories with valid local imagery", () => {
    expect(SAMPLE_CATEGORIES).toHaveLength(7);
    expect(SAMPLE_CATEGORIES.map((c) => c.slug)).toEqual([
      "shirts",
      "t-shirts",
      "trousers",
      "pants",
      "polo-t-shirts",
      "hoodies",
      "gym-wear",
    ]);
    expect(
      CURATED_COLLECTIONS.filter((c) => c.kind === "category").map((c) => c.slug)
    ).toEqual([
      "shirts",
      "t-shirts",
      "trousers",
      "pants",
      "polo-t-shirts",
      "hoodies",
      "gym-wear",
    ]);
    expect(SAMPLE_PRODUCTS.length).toBeGreaterThanOrEqual(30);

    for (const product of SAMPLE_PRODUCTS) {
      expect(Number(product.base_price)).toBeLessThan(1000);
      expect(ALLOWED_CATEGORY_SLUGS.has(product.category?.slug || "")).toBe(true);
      for (const variant of product.variants) {
        expect(Number(variant.price)).toBeLessThan(1000);
      }
      for (const img of product.images) {
        expect(img.url).not.toContain("myntassets");
        if (img.url.startsWith("/images/")) {
          const diskPath = path.join(process.cwd(), "public", img.url);
          expect(fs.existsSync(diskPath)).toBe(true);
        }
      }
    }
  });

  it("matches curated collections including Oversized T-Shirts, Streetwear, Best Sellers & Sale", () => {
    expect(CURATED_COLLECTIONS.length).toBeGreaterThanOrEqual(13);
    for (const slug of [
      "oversized-t-shirts",
      "streetwear",
      "casual-wear",
      "new-arrivals",
      "best-sellers",
      "sale",
    ]) {
      const col = getCollectionBySlug(slug);
      expect(col).not.toBeNull();
      const matched = SAMPLE_PRODUCTS.filter((p) => col!.matchProduct(p));
      expect(matched.length).toBeGreaterThan(0);
    }
    expect(SAMPLE_REVIEWS.length).toBeGreaterThan(0);
  });

  it("builds progressive 6-stage tracking timelines and cancelled/refunded states", () => {
    const shippedSteps = buildOrderTimeline("shipped", "in_transit");
    expect(shippedSteps).toHaveLength(6);
    expect(shippedSteps.find((s) => s.key === "shipped")?.active).toBe(true);
    expect(shippedSteps.find((s) => s.key === "delivered")?.completed).toBe(false);

    const outSteps = buildOrderTimeline("shipped", "out_for_delivery");
    expect(outSteps.find((s) => s.key === "out_for_delivery")?.active).toBe(true);

    const cancelledSteps = buildOrderTimeline("cancelled");
    expect(cancelledSteps).toHaveLength(2);
    expect(cancelledSteps[1]?.key).toBe("cancelled");
  });
});
