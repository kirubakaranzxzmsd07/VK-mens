"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Play,
  Plus,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import type { Product, ProductReview } from "@/types/database";
import { formatINR } from "@/lib/utils";
import {
  cloudinaryLoader,
  getOptimizedImageUrl,
  isCloudinaryUrl,
} from "@/lib/media/cloudinary-urls";
import { useStore } from "@/context/store-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/shop/product-card";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { EditorialReveal, LUXURY_EASE } from "@/components/ui/motion-primitives";

export function ProductDetailClient({
  product,
  relatedProducts,
  allProducts = [],
  initialReviews = [],
}: {
  product: Product;
  relatedProducts: Product[];
  allProducts?: Product[];
  initialReviews?: ProductReview[];
}) {
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    recentlyViewedIds,
    trackProductView,
  } = useStore();
  const wishlisted = isWishlisted(product.id);

  useEffect(() => {
    trackProductView(product.id);
  }, [product.id, trackProductView]);

  const images =
    product.images.length > 0
      ? product.images
      : [
          {
            id: "placeholder",
            product_id: product.id,
            url: "",
            alt_text: product.name,
            colour: null,
            sort_order: 0,
            is_primary: true,
          },
        ];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const safeImageIdx =
    images.length > 0 ? Math.min(activeImageIdx, images.length - 1) : 0;

  function stepImage(delta: -1 | 1) {
    if (images.length <= 1) return;
    setZoomed(false);
    setActiveImageIdx((prev) => (prev + delta + images.length) % images.length);
  }
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<"fabric" | "fit" | "returns">("fabric");

  // Reviews state
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewFit, setReviewFit] = useState<
    "runs_small" | "true_to_size" | "runs_large"
  >("true_to_size");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewNotice, setReviewNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.reviews && Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [product.id]);

  const colours = useMemo(
    () =>
      Array.from(
        new Map(product.variants.map((v) => [v.colour, v.colour_hex])).entries()
      ),
    [product.variants]
  );

  const [selectedColour, setSelectedColour] = useState<string>(
    colours[0]?.[0] ?? ""
  );

  const availableSizesForColour = useMemo(
    () => product.variants.filter((v) => v.colour === selectedColour),
    [product.variants, selectedColour]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    availableSizesForColour[0]?.id ?? product.variants[0]?.id ?? ""
  );

  const activeVariant = useMemo(
    () =>
      product.variants.find((v) => v.id === selectedVariantId) ??
      availableSizesForColour[0] ??
      product.variants[0],
    [product.variants, selectedVariantId, availableSizesForColour]
  );

  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const stock = activeVariant?.inventory?.quantity ?? 0;
  const inStock = Boolean(activeVariant?.is_available && stock > 0);

  // Average of real reviews only (0 when there are none yet)
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((sum, r) => sum + Number(r.rating), 0);
    return Number((total / reviews.length).toFixed(1));
  }, [reviews]);

  const recentlyViewedProducts = useMemo(() => {
    const source = allProducts.length > 0 ? allProducts : relatedProducts;
    return recentlyViewedIds
      .filter((id) => id !== product.id)
      .map((id) => source.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, allProducts, relatedProducts, product.id]);

  function handleColourSelect(colour: string) {
    setSelectedColour(colour);
    const firstMatch = product.variants.find((v) => v.colour === colour);
    if (firstMatch) {
      setSelectedVariantId(firstMatch.id);
      setQuantity(1);
    }
  }

  function handleAddToCart(redirectToCheckout = false) {
    if (!activeVariant || !inStock) return;
    addToCart(
      {
        variantId: activeVariant.id,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        size: activeVariant.size,
        colour: activeVariant.colour,
        colourHex: activeVariant.colour_hex,
        sku: activeVariant.sku,
        unitPrice: Number(activeVariant.price),
        quantity: Math.min(quantity, stock),
        maxStock: stock,
        imageUrl: images[0]?.url || null,
      },
      !redirectToCheckout
    );

    if (redirectToCheckout) {
      router.push("/checkout");
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;
    setReviewSubmitting(true);
    setReviewNotice("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          reviewerName: reviewName,
          rating: reviewRating,
          title: reviewTitle || "Client Review",
          comment: reviewComment,
          fitFeedback: reviewFit,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewNotice(data.error || "Unable to submit review.");
        return;
      }
      if (data.review) {
        setReviews((prev) => [data.review as ProductReview, ...prev]);
      }
      setReviewName("");
      setReviewTitle("");
      setReviewComment("");
      setReviewRating(5);
      setReviewNotice("Thank you — your review is now published.");
    } catch {
      setReviewNotice("Network error submitting review.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  function handleImageMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-10 lg:py-16 space-y-20 text-[#0D0A0C] overflow-x-clip">
      {/* Breadcrumb */}
      <nav className="text-[11px] uppercase tracking-[0.2em] text-[#39303C] flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-[#D44725]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#D44725]">
          Shop
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/collections/${product.category.slug}`}
              className="hover:text-[#D44725]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#0D0A0C]">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left: Gallery with Zoom & Slide Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: LUXURY_EASE }}
          className="lg:col-span-7 space-y-4"
        >
          <div
            onClick={() => images[safeImageIdx]?.url && setZoomed((z) => !z)}
            onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
              if (Math.abs(dx) > 40) stepImage(dx < 0 ? 1 : -1);
              setTouchStartX(null);
            }}
            onMouseMove={handleImageMouseMove}
            onMouseLeave={() => setZoomed(false)}
            className="relative aspect-[4/5] w-full overflow-hidden bg-[#E7CBB4]/45 cursor-zoom-in border border-[#CE936D]/60"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={images[safeImageIdx]?.id ?? safeImageIdx}
                initial={{ opacity: 0.3, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.3 }}
                transition={{ duration: 0.32, ease: LUXURY_EASE }}
                className="absolute inset-0"
              >
                <EditorialMediaFrame
                  src={images[safeImageIdx]?.url}
                  alt={images[safeImageIdx]?.alt_text || product.name}
                  label={product.name}
                  sublabel={product.category?.name || "VK FOR MEN"}
                  preset="detail"
                  preload
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  imageClassName="transition-transform duration-300 ease-out"
                  style={{
                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    transform: zoomed ? "scale(1.65)" : "scale(1)",
                  }}
                />
              </motion.div>
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepImage(-1);
                  }}
                  aria-label="Previous product image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepImage(1);
                  }}
                  aria-label="Next product image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="pointer-events-none absolute top-3 right-3 z-10 bg-[#0D0A0C]/80 px-2.5 py-0.5 text-[10px] font-mono tracking-wider text-[#EAE1D5]">
                  {safeImageIdx + 1} / {images.length}
                </span>
              </>
            )}

            {images[safeImageIdx]?.url && (
              <div className="pointer-events-none hidden sm:flex absolute bottom-4 right-4 bg-[#EAE1D5]/90 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#0D0A0C] items-center gap-1.5 backdrop-blur-xs border border-[#CE936D]/50">
                <ZoomIn className="h-3.5 w-3.5" />
                <span>{zoomed ? "Click to Reset" : "Click to Zoom"}</span>
              </div>
            )}

            {product.video_url && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setVideoOpen(true);
                }}
                className="absolute bottom-4 left-4 bg-[#0D0A0C]/85 text-[#EAE1D5] px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] flex items-center gap-1.5 hover:bg-[#D44725] transition-colors cursor-pointer"
              >
                <Play className="h-3 w-3" />
                <span>Studio Motion Look</span>
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
              {images.map((img, i) => (
                <motion.button
                  key={img.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setActiveImageIdx(i)}
                  className={`relative block w-full aspect-[3/4] overflow-hidden border bg-[#E7CBB4]/35 transition-all cursor-pointer ${
                    safeImageIdx === i
                      ? "border-[#D44725]"
                      : "border-[#CE936D]/60 opacity-70 hover:opacity-100"
                  }`}
                >
                  {img.url ? (
                    <Image
                      src={getOptimizedImageUrl(img.url, "thumb")}
                      alt={img.alt_text || product.name}
                      fill
                      unoptimized={
                        img.url.startsWith("blob:") || img.url.startsWith("data:")
                      }
                      loader={isCloudinaryUrl(img.url) ? cloudinaryLoader : undefined}
                      sizes="120px"
                      className="object-cover object-[50%_20%]"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[9px] uppercase tracking-wider text-[#39303C]">
                      View {i + 1}
                    </span>
                  )}
                  {img.image_type && (
                    <span className="absolute inset-x-0 bottom-0 bg-[#0D0A0C]/80 py-0.5 text-[8px] uppercase tracking-wider text-[#EAE1D5] text-center">
                      {img.image_type}
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Right: Info & Variant Controls */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: LUXURY_EASE }}
          className="lg:col-span-5 space-y-7"
        >
          <div className="space-y-3 border-b border-[#CE936D]/50 pb-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#D44725] font-medium">
                {product.category?.name || "VK FOR MEN"}
              </p>
              {activeVariant && (
                <span className="font-mono text-[11px] text-[#39303C]">
                  SKU: {activeVariant.sku}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-normal leading-tight">
              {product.name}
            </h1>

            {product.subtitle && (
              <p className="text-xs uppercase tracking-[0.16em] text-[#39303C]">
                {product.subtitle}
              </p>
            )}

            {/* Rating strip */}
            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-0.5 text-[#D44725]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(avgRating)
                        ? "fill-[#D44725]"
                        : "text-[#CE936D]"
                    }`}
                  />
                ))}
              </div>
              <a
                href="#reviews-section"
                className="text-xs text-[#39303C] hover:text-[#D44725] underline underline-offset-4"
              >
                {reviews.length > 0
                  ? `${avgRating} (${reviews.length} client ${reviews.length === 1 ? "review" : "reviews"})`
                  : "No reviews yet"}
              </a>
            </div>

            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-2xl font-medium text-[#0D0A0C]">
                {formatINR(Number(activeVariant?.price ?? product.base_price))}
              </span>
              {(activeVariant?.compare_at_price ?? product.compare_at_price) && (
                <span className="text-sm text-[#39303C]/70 line-through">
                  {formatINR(
                    Number(
                      activeVariant?.compare_at_price ??
                        product.compare_at_price
                    )
                  )}
                </span>
              )}
              <span className="text-[11px] text-[#6B94B6] font-medium">
                Inclusive of taxes
              </span>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#39303C]">
            {product.description}
          </p>

          {/* Colour Selector */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#0D0A0C]">
              Colour: <span className="text-[#39303C]">{selectedColour}</span>
            </p>
            <div className="flex flex-wrap gap-3">
              {colours.map(([colour, hex]) => (
                <button
                  key={colour}
                  type="button"
                  onClick={() => handleColourSelect(colour)}
                  className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs transition-all cursor-pointer ${
                    selectedColour === colour
                      ? "border-[#0D0A0C] bg-white font-medium"
                      : "border-[#CE936D]/70 bg-transparent hover:border-[#0D0A0C]/60"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-[#CE936D]"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{colour}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#0D0A0C]">
                Size:{" "}
                <span className="text-[#39303C]">{activeVariant?.size}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#39303C] hover:text-[#D44725] underline underline-offset-4 cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {availableSizesForColour.map((v) => {
                const vStock = v.inventory?.quantity ?? 0;
                const available = v.is_available && vStock > 0;
                const selected = activeVariant?.id === v.id;
                return (
                  <motion.button
                    key={v.id}
                    type="button"
                    whileTap={available ? { scale: 0.94 } : undefined}
                    disabled={!available}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`min-w-13 h-11 px-4 border text-xs uppercase tracking-wider transition-all cursor-pointer ${
                      selected
                        ? "border-[#D44725] bg-[#D44725] text-[#EAE1D5]"
                        : "border-[#CE936D]/70 bg-white text-[#0D0A0C] hover:border-[#0D0A0C]"
                    } ${!available ? "opacity-35 line-through cursor-not-allowed" : ""}`}
                  >
                    {v.size}
                  </motion.button>
                );
              })}
            </div>

            {/* Stock Indicator */}
            <p className="text-xs">
              {inStock ? (
                stock <= 4 ? (
                  <span className="text-[#D44725] font-medium">
                    Low availability — Only {stock} left in this size
                  </span>
                ) : (
                  <span className="text-emerald-800">
                    In stock &mdash; Dispatches within 24–48 hrs
                  </span>
                )
              ) : (
                <span className="text-red-700">Currently out of stock</span>
              )}
            </p>
          </div>

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 items-center border border-[#CE936D]/80 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 h-full hover:bg-[#E7CBB4]/40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, stock), q + 1))
                  }
                  className="px-3.5 h-full hover:bg-[#E7CBB4]/40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                onClick={() => handleAddToCart(false)}
                disabled={!inStock}
                className="flex-1 h-12"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Bag</span>
                  </>
                ) : inStock ? (
                  "Add to Bag"
                ) : (
                  "Sold Out"
                )}
              </Button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => toggleWishlist(product.id)}
                className="flex h-12 w-12 items-center justify-center border border-[#CE936D]/80 bg-white hover:border-[#D44725] transition-colors cursor-pointer"
                aria-label="Save to wishlist"
              >
                <Heart
                  className={`h-4 w-4 transition-transform duration-200 ${
                    wishlisted ? "fill-[#D44725] text-[#D44725] scale-110" : ""
                  }`}
                />
              </motion.button>
            </div>

            <Button
              variant="charcoal"
              size="lg"
              disabled={!inStock}
              onClick={() => handleAddToCart(true)}
              className="w-full h-12"
            >
              Buy Now — Express Checkout
            </Button>
          </div>

          {/* Interactive Detail Tabs: Fabric, Fit, Returns */}
          <div className="border-t border-[#CE936D]/50 pt-6 space-y-4">
            <div className="flex overflow-x-auto whitespace-nowrap [scrollbar-width:none] border-b border-[#CE936D]/50 gap-5 sm:gap-6 text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em]">
              {/* Short labels on phones so all three tabs fit on one line */}
              {[
                { key: "fabric", label: "Fabric & Care", short: "Fabric & Care" },
                { key: "fit", label: "Fit Architecture", short: "Fit" },
                { key: "returns", label: "Shipping & Returns", short: "Shipping" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setDetailTab(t.key as typeof detailTab)}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    detailTab === t.key
                      ? "border-[#D44725] text-[#D44725] font-medium"
                      : "border-transparent text-[#39303C] hover:text-[#0D0A0C]"
                  }`}
                >
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              ))}
            </div>

            <div className="text-xs text-[#39303C] leading-relaxed min-h-[56px]">
              {detailTab === "fabric" && (
                <p>
                  {product.fabric_care ||
                    "Milled from breathable high-density cotton with pre-shrunk finishing. Cold machine wash inside out with mild detergent."}
                </p>
              )}
              {detailTab === "fit" && (
                <p>
                  {product.fit_notes ||
                    "Tailored true to Indian menswear chest and waist proportions. Select your standard size for clean drape."}
                </p>
              )}
              {detailTab === "returns" && (
                <p>
                  Dispatched across India within 24–48 business hours. Complimentary
                  7-day size exchange or doorstep reverse pickup with Razorpay refund
                  within 5–7 business days.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 text-xs text-[#39303C]">
              <div className="flex items-center gap-2 border border-[#CE936D]/60 bg-[#E7CBB4]/30 p-3">
                <Truck className="h-4 w-4 text-[#D44725] shrink-0" />
                <span>Free Shipping Above ₹1,499</span>
              </div>
              <div className="flex items-center gap-2 border border-[#CE936D]/60 bg-[#E7CBB4]/30 p-3">
                <ShieldCheck className="h-4 w-4 text-[#6B94B6] shrink-0" />
                <span>7-Day Easy Exchanges</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Customer Reviews & Submission Section */}
      <section
        id="reviews-section"
        className="border-t border-[#CE936D]/50 pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
              Client Feedback
            </p>
            <h2 className="font-serif text-3xl font-normal">
              Reviews &amp; Fit Consensus
            </h2>
            {reviews.length > 0 ? (
              <div className="flex items-center gap-3 pt-1">
                <span className="font-serif text-4xl text-[#0D0A0C]">
                  {avgRating}
                </span>
                <div className="space-y-0.5 text-xs text-[#39303C]">
                  <div className="flex items-center gap-0.5 text-[#D44725]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < Math.round(avgRating) ? "fill-[#D44725]" : "text-[#CE936D]"
                        }`}
                      />
                    ))}
                  </div>
                  <p>
                    Based on {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="pt-1 text-xs text-[#39303C]">No reviews yet.</p>
            )}
          </div>

          <form
            onSubmit={handleSubmitReview}
            className="border border-[#CE936D]/60 bg-[#E7CBB4]/30 p-6 space-y-4"
          >
            <h3 className="font-serif text-xl">Write a Client Review</h3>
            <p className="text-xs text-[#39303C]">
              Sign in to review. Only customers who received this item can review it.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                required
                placeholder="Your Name"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                aria-label="Rating out of 5"
                className="h-11 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C]"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Review Headline"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
              />
              <select
                value={reviewFit}
                onChange={(e) =>
                  setReviewFit(
                    e.target.value as "runs_small" | "true_to_size" | "runs_large"
                  )
                }
                aria-label="Fit feedback"
                className="h-11 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C]"
              >
                <option value="true_to_size">Fit: True to Size</option>
                <option value="runs_small">Fit: Runs Small</option>
                <option value="runs_large">Fit: Runs Relaxed / Large</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your impression of fabric weight, collar/drape, and sizing..."
              className="w-full border border-[#CE936D]/70 bg-white p-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
            />
            {reviewNotice && (
              <p className="text-xs text-[#D44725] font-medium">
                {reviewNotice}
              </p>
            )}
            <Button type="submit" disabled={reviewSubmitting} size="sm">
              {reviewSubmitting ? "Publishing..." : "Publish Review"}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="border border-[#CE936D]/50 bg-[#E7CBB4]/20 p-8 text-sm text-[#39303C]">
              Be the first client to share sizing and fabric feedback for{" "}
              <strong className="text-[#0D0A0C]">{product.name}</strong>.
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="border border-[#CE936D]/50 bg-white p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[#D44725]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#D44725]" />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
                    {rev.fit_feedback && (
                      <span className="border border-[#CE936D]/60 px-2 py-0.5 text-[#39303C]">
                        {rev.fit_feedback.replaceAll("_", " ")}
                      </span>
                    )}
                    {rev.is_verified_purchase && (
                      <span className="border border-[#6B94B6]/50 px-2 py-0.5 text-[#6B94B6]">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                </div>
                {rev.title && (
                  <h4 className="font-serif text-lg text-[#0D0A0C]">
                    {rev.title}
                  </h4>
                )}
                <p className="text-xs text-[#39303C] leading-relaxed">
                  {rev.comment}
                </p>
                <p className="text-[11px] text-[#39303C]/70 pt-1">
                  — {rev.reviewer_name} &middot;{" "}
                  {new Date(rev.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Recently Viewed Rail */}
      {recentlyViewedProducts.length > 0 && (
        <section className="border-t border-[#CE936D]/50 pt-14 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#6B94B6] mb-1 font-medium">
                Continue Exploring
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal">
                Recently Viewed
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {recentlyViewedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Related / Similar Category Products */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#CE936D]/50 pt-16 space-y-8">
          <EditorialReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] mb-1 font-medium">
                  More From {product.category?.name || "This Collection"}
                </p>
                <h2 className="font-serif text-3xl font-normal">
                  Similar {product.category?.name || "Styles"}
                </h2>
              </div>
              {product.category?.slug && (
                <Link
                  href={`/collections/${product.category.slug}`}
                  className="text-xs uppercase tracking-[0.2em] text-[#D44725] hover:text-[#0D0A0C] underline underline-offset-4 font-medium"
                >
                  Explore All {product.category.name}
                </Link>
              )}
            </div>
          </EditorialReveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {relatedProducts.slice(0, 8).map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Video Modal */}
      <AnimatePresence>
        {videoOpen && product.video_url && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setVideoOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#0D0A0C] border border-[#CE936D]/50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-[#EAE1D5]">
                <span className="text-xs uppercase tracking-[0.2em]">
                  {product.name} — Runway Fit Look
                </span>
                <button
                  type="button"
                  onClick={() => setVideoOpen(false)}
                  aria-label="Close video"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <video
                src={product.video_url}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[70vh] bg-black"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Size Guide Modal */}
      <AnimatePresence>
        {sizeGuideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSizeGuideOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-[#EAE1D5] p-5 sm:p-8 border border-[#CE936D] space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#CE936D]/60 pb-4">
                <h3 className="font-serif text-2xl">
                  VK FOR MEN — Tailoring Size Matrix
                </h3>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(false)}
                  aria-label="Close size guide"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#CE936D]/60 uppercase tracking-[0.15em] text-[#39303C]">
                      <th className="py-2.5 pr-4">Size</th>
                      <th className="py-2.5 pr-4">Chest (in)</th>
                      <th className="py-2.5 pr-4">Shoulder (in)</th>
                      <th className="py-2.5">Waist (in)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CE936D]/40">
                    <tr>
                      <td className="py-2.5 font-medium">38 / S</td>
                      <td className="py-2.5">38&ndash;39</td>
                      <td className="py-2.5">17.5</td>
                      <td className="py-2.5">30</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-medium">40 / M</td>
                      <td className="py-2.5">40&ndash;41</td>
                      <td className="py-2.5">18.2</td>
                      <td className="py-2.5">32</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-medium">42 / L</td>
                      <td className="py-2.5">42&ndash;43</td>
                      <td className="py-2.5">19.0</td>
                      <td className="py-2.5">34</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-medium">44 / XL</td>
                      <td className="py-2.5">44&ndash;45</td>
                      <td className="py-2.5">19.6</td>
                      <td className="py-2.5">36</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#39303C]">
                Measurements are garment-body reference benchmarks. Need custom
                guidance? Reach our atelier concierge prior to ordering.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
