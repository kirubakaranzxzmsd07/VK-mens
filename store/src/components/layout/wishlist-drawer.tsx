"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/store-context";
import { SAMPLE_PRODUCTS } from "@/lib/catalog/fallback-data";
import { formatINR } from "@/lib/utils";
import { Button, buttonStyles } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { Badge } from "@/components/ui/badge";

export function WishlistDrawer() {
  const {
    wishlistIds,
    isWishlistOpen,
    closeWishlist,
    toggleWishlist,
    addToCart,
  } = useStore();

  const items = wishlistIds
    .map((id) => SAMPLE_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  function handleMoveToCart(product: (typeof items)[number]) {
    const firstAvailable =
      product.variants.find(
        (v) => v.is_available && (v.inventory?.quantity ?? 1) > 0
      ) ?? product.variants[0];
    if (!firstAvailable) return;
    const stock = firstAvailable.inventory?.quantity ?? 10;
    if (!firstAvailable.is_available || stock <= 0) return;

    const primaryImg =
      product.images.find((i) => i.is_primary) ?? product.images[0];

    addToCart(
      {
        variantId: firstAvailable.id,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        size: firstAvailable.size,
        colour: firstAvailable.colour,
        colourHex: firstAvailable.colour_hex,
        sku: firstAvailable.sku,
        unitPrice: Number(firstAvailable.price),
        quantity: 1,
        maxStock: stock,
        imageUrl: primaryImg?.url ?? null,
      },
      true
    );
    toggleWishlist(product.id);
  }

  return (
    <AnimatePresence>
      {isWishlistOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeWishlist}
            className="fixed inset-0 z-50 bg-[#0D0A0C]/60 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Saved Wishlist"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#EAE1D5] text-[#0D0A0C] shadow-2xl border-l border-[#CE936D]"
          >
            <div className="flex items-center justify-between border-b border-[#CE936D] px-6 py-5 bg-[#E7CBB4]/45">
              <div className="flex items-center gap-2.5">
                <Heart className="h-4 w-4 stroke-[1.6] text-[#D44725] fill-[#D44725]" />
                <h2 className="font-serif text-xl tracking-wide">
                  Saved Wishlist ({items.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeWishlist}
                className="p-1.5 text-[#39303C] hover:text-[#D44725] cursor-pointer"
                aria-label="Close wishlist"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12 space-y-4">
                  <Heart className="h-10 w-10 text-[#CE936D] stroke-[1.2]" />
                  <div className="space-y-1">
                    <p className="font-serif text-xl">No Saved Garments Yet</p>
                    <p className="text-xs text-[#39303C] max-w-xs">
                      Tap the heart on any piece to curate your personal seasonal
                      wardrobe list.
                    </p>
                  </div>
                  <Link href="/shop" onClick={closeWishlist} className={buttonStyles()}>
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                items.map((product) => {
                  const primary =
                    product.images.find((i) => i.is_primary) ??
                    product.images[0];
                  const inStock = product.variants.some(
                    (v) => v.is_available && (v.inventory?.quantity ?? 1) > 0
                  );

                  return (
                    <div
                      key={product.id}
                      className="flex gap-4 border-b border-[#CE936D]/60 pb-4"
                    >
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeWishlist}
                        className="relative h-28 w-21 shrink-0 overflow-hidden bg-[#E7CBB4]/40 border border-[#CE936D]"
                      >
                        <EditorialMediaFrame
                          src={primary?.url}
                          alt={product.name}
                          label={product.name}
                          sublabel={product.category?.name || "VK FOR MEN"}
                          sizes="96px"
                        />
                      </Link>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${product.slug}`}
                              onClick={closeWishlist}
                              className="font-serif text-base leading-snug hover:text-[#D44725] transition-colors"
                            >
                              {product.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(product.id)}
                              className="text-[#39303C] hover:text-red-700 cursor-pointer"
                              aria-label={`Remove ${product.name} from wishlist`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="text-xs font-medium text-[#0D0A0C]">
                              {formatINR(Number(product.base_price))}
                            </span>
                            {!inStock ? (
                              <Badge variant="danger">Sold Out</Badge>
                            ) : (
                              <Badge variant="blue">In Stock</Badge>
                            )}
                          </div>
                        </div>
                        <div className="pt-2">
                          <Button
                            size="sm"
                            variant={inStock ? "default" : "outline"}
                            disabled={!inStock}
                            onClick={() => handleMoveToCart(product)}
                            className="w-full"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {inStock ? "Move to Bag" : "Unavailable"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-[#CE936D] bg-[#E7CBB4]/60 px-6 py-4 flex items-center justify-between gap-3">
              <Link
                href="/account?tab=wishlist"
                onClick={closeWishlist}
                className={buttonStyles({ variant: "charcoal", className: "w-full" })}
              >
                View Full Wishlist in Account
              </Link>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
