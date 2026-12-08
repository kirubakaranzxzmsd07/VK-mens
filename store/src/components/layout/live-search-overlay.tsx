"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Flame, Search, Trash2, X } from "lucide-react";
import { useStore } from "@/context/store-context";
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/catalog/fallback-data";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";
import { formatINR } from "@/lib/utils";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { LUXURY_EASE } from "@/components/ui/motion-primitives";

const POPULAR_SEARCHES = [
  "Dress Shirt",
  "Oversized Tee",
  "Pleated Trousers",
  "Cargo Pants",
  "Piqué Polo",
  "Loopback Hoodie",
  "Gym Tank",
];

export function LiveSearchOverlay() {
  const router = useRouter();
  const {
    isSearchOpen,
    closeSearch,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  } = useStore();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      const id = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(id);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isSearchOpen) closeSearch();
      } else if (e.key === "Escape" && isSearchOpen) {
        closeSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, closeSearch]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return SAMPLE_PRODUCTS.filter((p) => {
      const variantMatch = p.variants.some(
        (v) =>
          v.colour.toLowerCase().includes(q) ||
          v.sku.toLowerCase().includes(q) ||
          v.size.toLowerCase() === q
      );
      return (
        p.name.toLowerCase().includes(q) ||
        (p.subtitle?.toLowerCase().includes(q) ?? false) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        (p.category?.name.toLowerCase().includes(q) ?? false) ||
        variantMatch
      );
    }).slice(0, 6);
  }, [query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    addRecentSearch(cleaned);
    closeSearch();
    router.push(`/search?q=${encodeURIComponent(cleaned)}`);
  }

  function runQuickTerm(term: string) {
    addRecentSearch(term);
    closeSearch();
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSearch}
            className="fixed inset-0 z-50 bg-[#0D0A0C]/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ y: -28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            role="dialog"
            aria-label="Search Catalogue"
            className="fixed inset-x-0 top-0 z-50 border-b border-[#CE936D] bg-[#EAE1D5] text-[#0D0A0C] shadow-2xl"
          >
            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-6 sm:py-8 space-y-6">
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-3 border-b-2 border-[#0D0A0C] pb-3"
              >
                <Search className="h-5 w-5 text-[#D44725]" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by garment, category, colour (Terracotta, Navy), or SKU..."
                  className="flex-1 bg-transparent text-base sm:text-xl font-serif text-[#0D0A0C] placeholder:text-[#665B63] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-xs uppercase tracking-[0.18em] text-[#39303C] hover:text-[#D44725] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="Close search"
                  className="p-1.5 text-[#39303C] hover:text-[#D44725] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {query.trim() ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#39303C]">
                    <span>
                      {matches.length} Live Match{matches.length === 1 ? "" : "es"}
                    </span>
                    <button
                      type="button"
                      onClick={() => runQuickTerm(query.trim())}
                      className="inline-flex items-center gap-1.5 text-[#D44725] font-medium hover:underline cursor-pointer"
                    >
                      <span>View all results</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {matches.length === 0 ? (
                    <div className="border border-[#CE936D] bg-[#E7CBB4]/35 p-6 text-center space-y-2">
                      <p className="font-serif text-lg">
                        No direct match for &ldquo;{query.trim()}&rdquo;
                      </p>
                      <p className="text-xs text-[#39303C]">
                        Try Shirts, Hoodies, Trousers, Polo T-Shirts, Gym Wear,
                        or a colour like Olive or Slate.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
                      {matches.map((product) => {
                        const primary =
                          product.images.find((i) => i.is_primary) ??
                          product.images[0];
                        return (
                          <Link
                            key={product.id}
                            href={`/product/${product.slug}`}
                            onClick={() => {
                              addRecentSearch(query.trim());
                              closeSearch();
                            }}
                            className="flex items-center gap-3.5 border border-[#D5C1AD] bg-white/75 p-2.5 hover:border-[#D44725] transition-colors"
                          >
                            <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-[#E7CBB4]/30 border border-[#D5C1AD]">
                              <EditorialMediaFrame
                                src={primary?.url}
                                alt={product.name}
                                label={product.name}
                                sublabel={product.category?.name || "VK"}
                                sizes="64px"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[9px] uppercase tracking-[0.2em] text-[#D44725]">
                                {product.category?.name} &middot; {product.sku}
                              </p>
                              <p className="font-serif text-sm text-[#0D0A0C] truncate">
                                {product.name}
                              </p>
                              <p className="text-xs font-medium text-[#39303C]">
                                {formatINR(Number(product.base_price))}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {recentSearches.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#39303C]">
                          <Clock className="h-3.5 w-3.5 text-[#CE936D]" />
                          Recent Searches
                        </p>
                        <button
                          type="button"
                          onClick={clearRecentSearches}
                          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-[#665B63] hover:text-[#D44725] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => runQuickTerm(term)}
                            className="border border-[#CE936D] bg-white/80 px-3 py-1.5 text-xs text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                      <div className="space-y-3">
                    <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#39303C]">
                      <Flame className="h-3.5 w-3.5 text-[#D44725]" />
                      Popular Searches
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {POPULAR_SEARCHES.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => runQuickTerm(term)}
                          className="border border-[#D5C1AD] bg-[#E7CBB4]/45 px-3 py-1.5 text-xs text-[#0D0A0C] hover:bg-[#D44725] hover:text-[#EAE1D5] hover:border-[#D44725] transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>

                    <div className="pt-2 space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#6B94B6]">
                        Browse Categories &amp; Edits
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SAMPLE_CATEGORIES.map((c) => (
                          <Link
                            key={c.id}
                            href={`/collections/${c.slug}`}
                            onClick={closeSearch}
                            className="border border-[#CE936D]/60 bg-white px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors"
                          >
                            {c.name}
                          </Link>
                        ))}
                        {CURATED_COLLECTIONS.filter((c) => c.kind === "edit")
                          .slice(0, 4)
                          .map((c) => (
                            <Link
                              key={c.slug}
                              href={`/collections/${c.slug}`}
                              onClick={closeSearch}
                              className="border border-[#6B94B6]/60 bg-[#6B94B6]/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors"
                            >
                              {c.title}
                            </Link>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
