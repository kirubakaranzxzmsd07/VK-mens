"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useStore } from "@/context/store-context";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";

export function QuickViewModal() {
  const router = useRouter();
  const { quickViewProduct, closeQuickView, addToCart } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );
  const [slideIdx, setSlideIdx] = useState(0);
  const [slideOwnerId, setSlideOwnerId] = useState<string | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  if (quickViewProduct && slideOwnerId !== quickViewProduct.id) {
    setSlideOwnerId(quickViewProduct.id);
    setSlideIdx(0);
    setSelectedVariantId(null);
  }

  const galleryImages = useMemo(() => {
    if (!quickViewProduct) return [];
    const sorted = [...quickViewProduct.images].sort(
      (a, b) => a.sort_order - b.sort_order
    );
    const primaryIdx = sorted.findIndex((i) => i.is_primary);
    if (primaryIdx > 0) {
      const [primary] = sorted.splice(primaryIdx, 1);
      sorted.unshift(primary);
    }
    return sorted;
  }, [quickViewProduct]);

  const safeSlideIdx =
    galleryImages.length > 0 ? Math.min(slideIdx, galleryImages.length - 1) : 0;
  const activeImage = galleryImages[safeSlideIdx]?.url ?? null;

  function stepSlide(delta: -1 | 1) {
    if (galleryImages.length <= 1) return;
    setSlideIdx((prev) => (prev + delta + galleryImages.length) % galleryImages.length);
  }

  const activeVariant = useMemo(() => {
    if (!quickViewProduct) return null;
    return (
      quickViewProduct.variants.find((v) => v.id === selectedVariantId) ??
      quickViewProduct.variants.find((v) => v.is_available) ??
      quickViewProduct.variants[0] ??
      null
    );
  }, [quickViewProduct, selectedVariantId]);

  const primaryImage =
    galleryImages[0]?.url ??
    quickViewProduct?.images[0]?.url ??
    null;

  const stockCount = activeVariant?.inventory?.quantity ?? 0;

  function buildPayload() {
    if (!quickViewProduct || !activeVariant || stockCount <= 0) return null;
    return {
      variantId: activeVariant.id,
      productId: quickViewProduct.id,
      productSlug: quickViewProduct.slug,
      productName: quickViewProduct.name,
      size: activeVariant.size,
      colour: activeVariant.colour,
      colourHex: activeVariant.colour_hex,
      sku: activeVariant.sku,
      unitPrice: Number(activeVariant.price),
      quantity: 1,
      maxStock: stockCount,
      imageUrl: primaryImage,
    };
  }

  function handleAdd() {
    const payload = buildPayload();
    if (!payload) return;
    addToCart(payload, true);
    closeQuickView();
  }

  function handleBuyNow() {
    const payload = buildPayload();
    if (!payload) return;
    addToCart(payload, false);
    closeQuickView();
    router.push("/checkout");
  }

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          key={quickViewProduct.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={closeQuickView}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0A0C]/65 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-3xl max-h-[92dvh] overflow-y-auto grid-cols-1 md:grid-cols-2 bg-[#EAE1D5] text-[#0D0A0C] shadow-2xl border border-[#CE936D]"
          >
            <button
              type="button"
              onClick={closeQuickView}
              className="absolute right-3 top-3 sm:right-4 sm:top-4 z-20 bg-[#EAE1D5]/95 p-2 text-[#0D0A0C] hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
              aria-label="Close quick view"
            >
              <X className="h-4 w-4" />
            </button>

            <div
              onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return;
                const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
                if (Math.abs(dx) > 40) stepSlide(dx < 0 ? 1 : -1);
                setTouchStartX(null);
              }}
              className="relative aspect-[4/5] w-full bg-[#E7CBB4]/35 overflow-hidden shrink-0"
            >
              <div className="absolute inset-0">
                <EditorialMediaFrame
                  src={activeImage}
                  alt={galleryImages[safeSlideIdx]?.alt_text || quickViewProduct.name}
                  label={quickViewProduct.name}
                  sublabel={quickViewProduct.category?.name || "VK FOR MEN"}
                  sizes="(max-width: 768px) 100vw, 400px"
                />
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepSlide(-1)}
                    aria-label="Previous product photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSlide(1)}
                    aria-label="Next product photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-3 inset-x-0 z-10 flex items-center justify-center gap-1.5">
                    {galleryImages.map((img, i) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSlideIdx(i)}
                        aria-label={`View photo ${i + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          safeSlideIdx === i
                            ? "w-5 bg-[#D44725]"
                            : "w-2 bg-[#EAE1D5]/80 hover:bg-white"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-5 sm:p-8 flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#D44725] font-medium">
                  {quickViewProduct.category?.name || "VK FOR MEN"}
                </p>
                <h3 className="font-serif text-2xl leading-tight">
                  {quickViewProduct.name}
                </h3>
                <p className="text-lg font-medium">
                  {formatINR(
                    Number(activeVariant?.price ?? quickViewProduct.base_price)
                  )}
                </p>
                <p className="text-xs leading-relaxed text-[#39303C]">
                  {quickViewProduct.description}
                </p>

                <div className="space-y-2 pt-2">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#39303C]">
                    Select Variant ({activeVariant?.colour} &middot;{" "}
                    {activeVariant?.size})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.variants.map((v) => {
                      const selected = activeVariant?.id === v.id;
                      const available =
                        v.is_available && (v.inventory?.quantity ?? 0) > 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={!available}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                            selected
                              ? "border-[#D44725] bg-[#D44725] text-[#EAE1D5]"
                              : "border-[#CE936D] bg-white text-[#0D0A0C] hover:border-[#0D0A0C]"
                          } ${!available ? "opacity-40 line-through cursor-not-allowed" : ""}`}
                        >
                          {v.size} &middot; {v.colour.split(" ")[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    onClick={handleAdd}
                    disabled={!activeVariant || stockCount <= 0}
                  >
                    {stockCount > 0 ? "Add to Bag" : "Out of Stock"}
                  </Button>
                  <Button
                    variant="charcoal"
                    onClick={handleBuyNow}
                    disabled={!activeVariant || stockCount <= 0}
                  >
                    Buy Now
                  </Button>
                </div>
                <Link
                  href={`/product/${quickViewProduct.slug}`}
                  onClick={closeQuickView}
                  className="block text-center text-[11px] uppercase tracking-[0.2em] text-[#39303C] hover:text-[#D44725] underline underline-offset-4 pt-1"
                >
                  View Full Garment Details
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
