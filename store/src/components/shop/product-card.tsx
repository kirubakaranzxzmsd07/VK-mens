"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Heart } from "lucide-react";
import type { Product } from "@/types/database";
import { formatINR } from "@/lib/utils";
import { useStore } from "@/context/store-context";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { LUXURY_EASE } from "@/components/ui/motion-primitives";

export function ProductCard({ product }: { product: Product }) {
  const { openQuickView, toggleWishlist, isWishlisted } = useStore();
  const wishlisted = isWishlisted(product.id);

  const primary =
    product.images.find((i) => i.is_primary) ?? product.images[0];

  const discountPct =
    product.compare_at_price &&
    Number(product.compare_at_price) > Number(product.base_price)
      ? Math.round(
          ((Number(product.compare_at_price) - Number(product.base_price)) /
            Number(product.compare_at_price)) *
            100
        )
      : product.discount_percentage ?? 0;

  const colours = Array.from(
    new Map(product.variants.map((v) => [v.colour, v.colour_hex])).entries()
  );

  const inStock = product.variants.some(
    (v) => v.is_available && (v.inventory?.quantity ?? 1) > 0
  );

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: LUXURY_EASE }}
      className="group flex flex-col border border-[#D5C1AD] bg-[#EAE1D5] p-2.5 sm:p-3 transition-all duration-300 hover:-translate-y-1 hover:border-[#D44725] hover:shadow-md"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E7CBB4]/35 border border-[#D5C1AD]">
        <Link
          href={`/product/${product.slug}`}
          className="absolute inset-0 block"
        >
          <EditorialMediaFrame
            src={primary?.url}
            alt={primary?.alt_text || product.name}
            label={product.name}
            sublabel={product.category?.name || "VK FOR MEN"}
            // Product grids are 2 columns below 1024px and 4 columns above
            // (the "- 24px" leaves out the page padding and the gap)
            sizes="(max-width: 1023px) calc(50vw - 24px), (max-width: 1280px) 25vw, 320px"
            imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges. right-10 keeps them clear of the wishlist button on small cards */}
        <div className="pointer-events-none absolute left-2 right-10 top-2 sm:left-3 sm:right-14 sm:top-3 flex flex-col items-start gap-1.5">
          {!inStock ? (
            <span className="bg-[#EAE1D5]/95 px-1.5 sm:px-2.5 py-1 text-[9px] leading-tight uppercase tracking-[0.08em] sm:tracking-[0.2em] text-[#0D0A0C] border border-[#CE936D]">
              Sold Out
            </span>
          ) : product.is_best_seller ? (
            <span className="bg-[#0D0A0C] px-1.5 sm:px-2.5 py-1 text-[9px] leading-tight uppercase tracking-[0.08em] sm:tracking-[0.2em] text-[#EAE1D5]">
              Best Seller
            </span>
          ) : product.is_new_arrival ? (
            <span className="bg-[#D44725] px-1.5 sm:px-2.5 py-1 text-[9px] leading-tight uppercase tracking-[0.08em] sm:tracking-[0.2em] text-[#EAE1D5]">
              New
            </span>
          ) : null}
          {inStock && discountPct > 0 && (
            <span className="bg-[#EAE1D5]/95 px-1.5 sm:px-2.5 py-1 text-[9px] leading-tight uppercase tracking-[0.08em] sm:tracking-[0.2em] text-[#D44725] font-medium border border-[#CE936D]">
              {discountPct}% Off
            </span>
          )}
        </div>

        {/* Wishlist */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          whileHover={{ scale: 1.08 }}
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2 top-2 sm:right-3 sm:top-3 flex h-8 w-8 items-center justify-center bg-[#EAE1D5]/95 text-[#0D0A0C] backdrop-blur-xs transition-colors hover:bg-[#D44725] hover:text-[#EAE1D5] cursor-pointer"
        >
          <Heart
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              wishlisted
                ? "fill-[#D44725] text-[#D44725] scale-110 group-hover:text-current"
                : ""
            }`}
          />
        </motion.button>

        {/* Quick View Bar — visible on touch/mobile, hover-reveal on desktop */}
        <button
          type="button"
          onClick={() => openQuickView(product)}
          className="absolute inset-x-2.5 sm:inset-x-3 bottom-2.5 sm:bottom-3 flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D0A0C]/85 py-2 sm:py-2.5 text-[9px] sm:text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#EAE1D5] opacity-100 translate-y-0 sm:opacity-0 sm:translate-y-3 transition-all duration-300 ease-out sm:group-hover:opacity-100 sm:group-hover:translate-y-0 hover:bg-[#D44725] hover:text-[#EAE1D5] cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Quick View</span>
        </button>
      </div>

      {/* Meta */}
      <div className="pt-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#39303C]">
            {product.category?.name || "Atelier"}
          </p>
          <div className="flex items-center gap-1.5">
            {colours.map(([colour, hex]) => (
              <span
                key={colour}
                title={colour}
                className="h-2.5 w-2.5 rounded-full border border-[#0D0A0C]/25 transition-transform duration-200 group-hover:scale-110"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="block font-serif text-lg leading-snug text-[#0D0A0C] hover:text-[#D44725] transition-colors"
        >
          {product.name}
        </Link>

        <div className="flex items-center gap-2.5 text-sm">
          <span className="font-medium text-[#0D0A0C]">
            {formatINR(Number(product.base_price))}
          </span>
          {product.compare_at_price && (
            <span className="text-xs text-[#665B63] line-through">
              {formatINR(Number(product.compare_at_price))}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
