"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/store-context";
import {
  CANONICAL_CATEGORY_ORDER,
  SAMPLE_PRODUCTS,
} from "@/lib/catalog/fallback-data";
import { formatINR } from "@/lib/utils";
import { Button, buttonStyles } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";

const FREE_SHIPPING_THRESHOLD = 1499;

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    closeCart,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    updateCartVariant,
    removeFromCart,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponPreview, setCouponPreview] = useState<{
    code: string;
    discountAmount: number;
    message?: string;
  } | null>(null);
  const [couponErr, setCouponErr] = useState("");

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - cartSubtotal
  );
  const progress = Math.min(100, (cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const recommended = useMemo(() => {
    const inBagProductIds = new Set(cart.map((c) => c.productId));
    const inBagCats = new Set(
      cart
        .map((c) => SAMPLE_PRODUCTS.find((p) => p.id === c.productId)?.category?.slug)
        .filter((s): s is string => Boolean(s))
    );
    const orderedSlugs = [
      ...CANONICAL_CATEGORY_ORDER.filter((s) => !inBagCats.has(s)),
      ...CANONICAL_CATEGORY_ORDER.filter((s) => inBagCats.has(s)),
    ];
    const picks: typeof SAMPLE_PRODUCTS = [];
    for (const slug of orderedSlugs) {
      if (picks.length >= 3) break;
      const candidate = SAMPLE_PRODUCTS.find(
        (p) =>
          p.category?.slug === slug &&
          !inBagProductIds.has(p.id) &&
          !picks.some((x) => x.id === p.id) &&
          Number(p.base_price) <= 799
      );
      if (candidate) picks.push(candidate);
    }
    return picks;
  }, [cart]);

  async function applyDrawerCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponErr("");
    if (!couponInput.trim()) return;
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim().toUpperCase(),
          subtotal: cartSubtotal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponErr(data.error || "Invalid code");
        setCouponPreview(null);
        return;
      }
      setCouponPreview({
        code: data.code,
        discountAmount: data.discountAmount,
        message: data.description,
      });
    } catch {
      setCouponErr("Unable to validate code right now.");
    }
  }

  const estimatedTotal = Math.max(
    0,
    cartSubtotal - (couponPreview?.discountAmount ?? 0)
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-[#0D0A0C]/60 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping Bag"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#EAE1D5] text-[#0D0A0C] shadow-2xl border-l border-[#CE936D]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#CE936D] px-6 py-5 bg-[#E7CBB4]/45">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 stroke-[1.5] text-[#D44725]" />
                <h2 className="font-serif text-xl tracking-wide">
                  Your Selection ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="p-1.5 text-[#39303C] hover:text-[#D44725] cursor-pointer"
                aria-label="Close bag"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping bar */}
            <div className="bg-[#6B94B6]/15 px-6 py-3 border-b border-[#CE936D]">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#39303C] mb-2">
                {remainingForFreeShipping === 0
                  ? "Unlocked complimentary express shipping."
                  : `Add ${formatINR(remainingForFreeShipping)} more for complimentary shipping.`}
              </p>
              <div className="h-1.5 w-full bg-[#E7CBB4] overflow-hidden">
                <motion.div
                  className="h-full bg-[#D44725]"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>

            {/* Items & Recommendations */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-8 space-y-4">
                  <ShoppingBag className="h-10 w-10 text-[#CE936D] stroke-[1.2]" />
                  <div className="space-y-1">
                    <p className="font-serif text-xl">Your bag is empty</p>
                    <p className="text-xs text-[#39303C]">
                      Add garments from any category to get started.
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className={buttonStyles({ variant: "default" })}
                  >
                    Explore Shop
                  </Link>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {cart.map((item) => {
                    const catalogProduct = SAMPLE_PRODUCTS.find(
                      (p) => p.id === item.productId
                    );
                    const availableVariants =
                      catalogProduct?.variants.filter(
                        (v) =>
                          v.is_available && (v.inventory?.quantity ?? 1) > 0
                      ) ?? [];

                    return (
                      <motion.div
                        key={item.variantId}
                        layout
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{
                          opacity: 0,
                          x: 32,
                          height: 0,
                          marginBottom: 0,
                          paddingBottom: 0,
                        }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="flex gap-4 border-b border-[#CE936D]/65 pb-5"
                      >
                        <Link
                          href={`/product/${item.productSlug}`}
                          onClick={closeCart}
                          className="relative h-28 w-21 shrink-0 overflow-hidden bg-[#E7CBB4]/35 border border-[#CE936D]"
                        >
                          <EditorialMediaFrame
                            src={item.imageUrl}
                            alt={item.productName}
                            label={item.productName}
                            sublabel={item.size}
                            sizes="96px"
                          />
                        </Link>

                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/product/${item.productSlug}`}
                                onClick={closeCart}
                                className="font-serif text-base leading-snug hover:text-[#D44725] transition-colors"
                              >
                                {item.productName}
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.variantId)}
                                className="text-[#39303C] hover:text-red-700 cursor-pointer"
                                aria-label={`Remove ${item.productName}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#39303C]">
                              <span>{item.colour}</span>
                              {availableVariants.length > 1 ? (
                                <select
                                  aria-label={`Change size for ${item.productName}`}
                                  value={item.variantId}
                                  onChange={(e) => {
                                    const nextVar = availableVariants.find(
                                      (v) => v.id === e.target.value
                                    );
                                    if (!nextVar) return;
                                    updateCartVariant(item.variantId, {
                                      ...item,
                                      variantId: nextVar.id,
                                      size: nextVar.size,
                                      colour: nextVar.colour,
                                      colourHex: nextVar.colour_hex,
                                      sku: nextVar.sku,
                                      unitPrice: Number(nextVar.price),
                                      maxStock:
                                        nextVar.inventory?.quantity ?? 10,
                                    });
                                  }}
                                  className="border border-[#CE936D] bg-white px-2 py-0.5 text-[10px] uppercase text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
                                >
                                  {availableVariants.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      Size {v.size}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span>&middot; Size {item.size}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-3">
                            <div className="inline-flex items-center border border-[#CE936D] bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(
                                    item.variantId,
                                    item.quantity - 1
                                  )
                                }
                                className="p-1.5 hover:bg-[#E7CBB4]/50 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 text-xs font-medium">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(
                                    item.variantId,
                                    item.quantity + 1
                                  )
                                }
                                className="p-1.5 hover:bg-[#E7CBB4]/50 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <p className="text-sm font-medium text-[#0D0A0C]">
                              {formatINR(item.unitPrice * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}

              {/* Recommended Essentials Inside Drawer */}
              {recommended.length > 0 && (
                <div className="pt-2 space-y-3">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#39303C] font-medium">
                    Complete the Wardrobe
                  </p>
                  <div className="space-y-2.5">
                    {recommended.map((p) => {
                      const v = p.variants[0];
                      const img = p.images[0]?.url ?? null;
                      return (
                        <div
                          key={p.id}
                          className="flex items-center gap-3 border border-[#D5C1AD] bg-white/75 p-2"
                        >
                          <div className="relative h-14 w-11 shrink-0 overflow-hidden bg-[#E7CBB4]/35">
                            <EditorialMediaFrame
                              src={img}
                              alt={p.name}
                              label={p.name}
                              sublabel={p.category?.name || "VK"}
                              sizes="56px"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/product/${p.slug}`}
                              onClick={closeCart}
                              className="block font-serif text-sm truncate hover:text-[#D44725]"
                            >
                              {p.name}
                            </Link>
                            <p className="text-xs text-[#39303C]">
                              {formatINR(Number(p.base_price))}
                            </p>
                          </div>
                          {v && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                addToCart(
                                  {
                                    variantId: v.id,
                                    productId: p.id,
                                    productSlug: p.slug,
                                    productName: p.name,
                                    size: v.size,
                                    colour: v.colour,
                                    colourHex: v.colour_hex,
                                    sku: v.sku,
                                    unitPrice: Number(v.price),
                                    quantity: 1,
                                    maxStock: v.inventory?.quantity ?? 10,
                                    imageUrl: img,
                                  },
                                  false
                                )
                              }
                            >
                              + Add
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t border-[#CE936D] bg-[#E7CBB4]/65 px-6 py-5 space-y-3.5">
                <form onSubmit={applyDrawerCoupon} className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (ATELIER10)"
                    className="h-9 flex-1 border border-[#CE936D] bg-white px-3 text-xs uppercase text-[#0D0A0C] placeholder:text-[#665B63] focus:border-[#D44725] focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="charcoal">
                    <Tag className="h-3 w-3" />
                    Apply
                  </Button>
                </form>
                {couponErr && <p className="text-[11px] text-red-700">{couponErr}</p>}
                {couponPreview && (
                  <p className="text-[11px] text-[#0D0A0C] bg-[#EAE1D5] border border-[#CE936D] px-2.5 py-1">
                    <strong>{couponPreview.code}</strong> saves{" "}
                    {formatINR(couponPreview.discountAmount)}
                  </p>
                )}

                <div className="flex items-center justify-between text-sm pt-1">
                  <span className="uppercase tracking-[0.16em] text-xs text-[#39303C]">
                    Estimated Total
                  </span>
                  <span className="font-serif text-xl text-[#0D0A0C]">
                    {formatINR(estimatedTotal)}
                  </span>
                </div>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className={buttonStyles({ size: "lg", className: "w-full" })}
                >
                  Proceed to Checkout
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
