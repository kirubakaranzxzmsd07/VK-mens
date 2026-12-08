"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, Tag, X } from "lucide-react";
import type { Category, Product } from "@/types/database";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";
import { ProductCard } from "@/components/shop/product-card";
import { Button } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { EditorialReveal, LUXURY_EASE } from "@/components/ui/motion-primitives";

interface ShopCatalogClientProps {
  initialProducts: Product[];
  categories: Category[];
  initialCategory?: string;
  initialSort?: string;
  initialSearch?: string;
  collectionTitle?: string;
  collectionEyebrow?: string;
  collectionDescription?: string;
  bannerImage?: string;
  hideCategoryPills?: boolean;
}

const ITEMS_PER_PAGE = 12;

export function ShopCatalogClient({
  initialProducts,
  categories,
  initialCategory = "all",
  initialSort = "newest",
  initialSearch = "",
  collectionTitle,
  collectionEyebrow,
  collectionDescription,
  bannerImage,
  hideCategoryPills = false,
}: ShopCatalogClientProps) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSize, setSelectedSize] = useState("all");
  const [selectedColour, setSelectedColour] = useState("all");
  const [selectedFit, setSelectedFit] = useState("all");
  const [maxPrice, setMaxPrice] = useState<"all" | "599" | "799" | "899">("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sort, setSort] = useState(initialSort);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) ?? null,
    [categories, selectedCategory]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialProducts.forEach((p) => {
      const slug = p.category?.slug;
      if (slug) counts[slug] = (counts[slug] ?? 0) + 1;
    });
    return counts;
  }, [initialProducts]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => p.variants.forEach((v) => set.add(v.size)));
    return Array.from(set);
  }, [initialProducts]);

  const allColours = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => p.variants.forEach((v) => set.add(v.colour)));
    return Array.from(set);
  }, [initialProducts]);

  const allFits = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => {
      if (p.fit_type) set.add(p.fit_type);
    });
    return Array.from(set);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = initialProducts.filter((product) => {
      if (
        !hideCategoryPills &&
        selectedCategory !== "all" &&
        product.category?.slug !== selectedCategory
      ) {
        return false;
      }

      if (q) {
        const hay = `${product.name} ${product.subtitle ?? ""} ${product.description} ${product.category?.name ?? ""} ${product.collection_tags?.join(" ") ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedSize !== "all") {
        if (!product.variants.some((v) => v.size === selectedSize)) return false;
      }

      if (selectedColour !== "all") {
        if (!product.variants.some((v) => v.colour === selectedColour))
          return false;
      }

      if (selectedFit !== "all") {
        if (product.fit_type !== selectedFit) return false;
      }

      if (maxPrice !== "all") {
        if (Number(product.base_price) > Number(maxPrice)) return false;
      }

      if (inStockOnly) {
        const hasStock = product.variants.some(
          (v) => v.is_available && (v.inventory?.quantity ?? 1) > 0
        );
        if (!hasStock) return false;
      }

      if (onSaleOnly) {
        const hasDiscount =
          (product.discount_percentage ?? 0) >= 15 ||
          Number(product.compare_at_price ?? 0) > Number(product.base_price);
        if (!hasDiscount) return false;
      }

      return true;
    });

    switch (sort) {
      case "price_asc":
        list.sort((a, b) => Number(a.base_price) - Number(b.base_price));
        break;
      case "price_desc":
        list.sort((a, b) => Number(b.base_price) - Number(a.base_price));
        break;
      case "featured":
        list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        break;
      case "best_sellers":
        list.sort(
          (a, b) =>
            (b.popularity_score ?? 0) - (a.popularity_score ?? 0) ||
            Number(Boolean(b.is_best_seller)) - Number(Boolean(a.is_best_seller))
        );
        break;
      case "discount":
        list.sort(
          (a, b) => (b.discount_percentage ?? 0) - (a.discount_percentage ?? 0)
        );
        break;
      default:
        list.sort(
          (a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival)
        );
        break;
    }

    return list;
  }, [
    initialProducts,
    hideCategoryPills,
    search,
    selectedCategory,
    selectedSize,
    selectedColour,
    selectedFit,
    maxPrice,
    inStockOnly,
    onSaleOnly,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const displayed = filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  function resetFilters() {
    setSearch("");
    setSelectedCategory(hideCategoryPills ? initialCategory : "all");
    setSelectedSize("all");
    setSelectedColour("all");
    setSelectedFit("all");
    setMaxPrice("all");
    setInStockOnly(false);
    setOnSaleOnly(false);
    setSort("newest");
    setCurrentPage(1);
  }

  function handlePageChange(page: number) {
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  }

  const hasActiveFilters =
    (!hideCategoryPills && selectedCategory !== "all") ||
    selectedSize !== "all" ||
    selectedColour !== "all" ||
    selectedFit !== "all" ||
    maxPrice !== "all" ||
    inStockOnly ||
    onSaleOnly ||
    search.trim().length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 lg:py-16 space-y-10 text-[#0D0A0C]">
      {/* Optional Collection Hero Banner */}
      {bannerImage && (
        <div className="relative h-56 sm:h-72 w-full overflow-hidden border border-[#CE936D]/60 bg-[#0D0A0C] text-[#EAE1D5]">
          <EditorialMediaFrame
            src={bannerImage}
            alt={collectionTitle || "VK FOR MEN Collection"}
            label={collectionTitle || "Collection"}
            sublabel={collectionEyebrow}
            dark
            sizes="100vw"
            imageClassName="opacity-65 object-[50%_22%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C] via-[#0D0A0C]/45 to-transparent" />
          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#CE936D] font-medium">
              {collectionEyebrow || "Seasonal Selection"}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal">
              {collectionTitle}
            </h1>
            {collectionDescription && (
              <p className="text-xs sm:text-sm text-[#EAE1D5]/80 max-w-2xl">
                {collectionDescription}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <EditorialReveal>
        <div className="border-b border-[#CE936D]/50 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          {!bannerImage ? (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
                {collectionEyebrow || "VK FOR MEN Catalogue"}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal">
                {collectionTitle ||
                  (activeCategoryObj ? `${activeCategoryObj.name}` : "All Menswear")}
              </h1>
              <p className="text-sm text-[#39303C] max-w-xl">
                {collectionDescription ||
                  (activeCategoryObj
                    ? `${activeCategoryObj.description ?? ""} Showing ${filteredProducts.length} styles.`
                    : "Filter across Shirts, T-Shirts, Trousers, Pants, Polo T-Shirts, Hoodies, and Gym Wear.")}
              </p>
            </div>
          ) : (
            <div className="text-xs uppercase tracking-[0.2em] text-[#39303C]">
              {filteredProducts.length} styles available
            </div>
          )}

          {/* Search & Mobile Filter Trigger */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#39303C]/60" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search shirts, polos, hoodies, gym wear..."
                aria-label="Search garments"
                className="h-11 w-full border border-[#CE936D]/70 bg-white pl-10 pr-4 text-sm text-[#0D0A0C] placeholder:text-[#39303C]/55 focus:border-[#D44725] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex h-11 items-center gap-2 border border-[#0D0A0C] bg-[#0D0A0C] px-4 text-[11px] uppercase tracking-[0.18em] text-[#EAE1D5] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
            </button>
          </div>
        </div>
      </EditorialReveal>

      {/* Filter Bar (Desktop) */}
      <div className="flex flex-col gap-4 bg-[#E7CBB4]/35 p-4 border border-[#CE936D]/60">
        {!hideCategoryPills && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setCurrentPage(1);
              }}
              className={`relative border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "border-[#D44725] text-[#EAE1D5]"
                  : "border-[#CE936D]/70 bg-[#EAE1D5] text-[#0D0A0C] hover:border-[#0D0A0C]"
              }`}
            >
              {selectedCategory === "all" && (
                <motion.span
                  layoutId="shop-cat-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 bg-[#D44725]"
                />
              )}
              <span className="relative z-10">All ({initialProducts.length})</span>
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setCurrentPage(1);
                  }}
                  className={`relative border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                    active
                      ? "border-[#D44725] text-[#EAE1D5]"
                      : "border-[#CE936D]/70 bg-[#EAE1D5] text-[#0D0A0C] hover:border-[#0D0A0C]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="shop-cat-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 bg-[#D44725]"
                    />
                  )}
                  <span className="relative z-10">
                    {cat.name} ({categoryCounts[cat.slug] ?? 0})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Select Controls */}
        <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#39303C]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#D44725]" />
              <span>Filter:</span>
            </div>

            <select
              value={selectedSize}
              onChange={(e) => {
                setSelectedSize(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by size"
              className="h-9 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
            >
              <option value="all">All Sizes</option>
              {allSizes.map((s) => (
                <option key={s} value={s}>
                  Size {s}
                </option>
              ))}
            </select>

            <select
              value={selectedColour}
              onChange={(e) => {
                setSelectedColour(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by colour"
              className="h-9 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
            >
              <option value="all">All Colours</option>
              {allColours.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {allFits.length > 0 && (
              <select
                value={selectedFit}
                onChange={(e) => {
                  setSelectedFit(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by fit"
                className="h-9 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none capitalize"
              >
                <option value="all">All Fits</option>
                {allFits.map((f) => (
                  <option key={f} value={f} className="capitalize">
                    {f} Fit
                  </option>
                ))}
              </select>
            )}

            <select
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value as "all" | "599" | "799" | "899");
                setCurrentPage(1);
              }}
              aria-label="Filter by price"
              className="h-9 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
            >
              <option value="all">All Under ₹999</option>
              <option value="599">Under ₹599</option>
              <option value="799">Under ₹799</option>
              <option value="899">Under ₹899</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer px-2 text-[#0D0A0C]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                className="accent-[#D44725]"
              />
              <span>In Stock</span>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer px-2 text-[#0D0A0C]">
              <input
                type="checkbox"
                checked={onSaleOnly}
                onChange={(e) => {
                  setOnSaleOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                className="accent-[#D44725]"
              />
              <Tag className="h-3 w-3 text-[#D44725]" />
              <span>Markdowns</span>
            </label>
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort products"
            className="h-9 border border-[#CE936D]/70 bg-white px-3 text-xs text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
          >
            <option value="newest">Sort: New Arrivals</option>
            <option value="best_sellers">Sort: Best Sellers</option>
            <option value="featured">Sort: Featured</option>
            <option value="discount">Sort: Highest Savings</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results count & Mobile Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#39303C]">
        <p>
          Showing {filteredProducts.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + ITEMS_PER_PAGE, filteredProducts.length)} of{" "}
          {filteredProducts.length} pieces
        </p>

        <div className="flex items-center gap-4">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Mobile sort products"
            className="lg:hidden h-8 border border-[#CE936D]/70 bg-white px-2 text-xs text-[#0D0A0C]"
          >
            <option value="newest">New Arrivals</option>
            <option value="best_sellers">Best Sellers</option>
            <option value="price_asc">Price: Low–High</option>
            <option value="price_desc">Price: High–Low</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#D44725] underline underline-offset-4 cursor-pointer font-medium"
            >
              <X className="h-3 w-3" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {displayed.length === 0 ? (
        <div className="border border-[#CE936D]/60 bg-[#E7CBB4]/35 py-20 text-center space-y-4">
          <p className="font-serif text-2xl">No garments match your selection</p>
          <p className="text-sm text-[#39303C]">
            Adjust your size, colour, fit, or search filters to explore more pieces.
          </p>
          <Button onClick={resetFilters} variant="outline">
            Reset All Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7">
          {displayed.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Numbered Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 1}
            onClick={() => handlePageChange(safePage - 1)}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }).map((_, idx) => {
            const page = idx + 1;
            const active = page === safePage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => handlePageChange(page)}
                className={`h-9 w-9 text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? "border-[#D44725] bg-[#D44725] text-[#EAE1D5]"
                    : "border-[#CE936D] bg-[#EAE1D5] text-[#0D0A0C] hover:border-[#0D0A0C]"
                }`}
              >
                {page}
              </button>
            );
          })}
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === totalPages}
            onClick={() => handlePageChange(safePage + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Explore Collections & Core Categories */}
      <section className="border-t border-[#CE936D]/50 pt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-normal">
            Explore Curated Edits &amp; Categories
          </h2>
          <Link
            href="/shop"
            onClick={() => setSelectedCategory("all")}
            className="text-xs uppercase tracking-[0.18em] text-[#D44725] hover:underline"
          >
            View All Styles
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {CURATED_COLLECTIONS.filter((col) => col.kind === "edit").map((col) => (
            <Link
              key={col.slug}
              href={`/collections/${col.slug}`}
              className="border border-[#6B94B6]/60 bg-[#6B94B6]/10 px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] text-[#0D0A0C] hover:border-[#D44725] hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors"
            >
              {col.title}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/collections/${cat.slug}`}
              className={`border p-3 text-left transition-colors ${
                selectedCategory === cat.slug
                  ? "border-[#D44725] bg-[#D44725]/10 text-[#D44725]"
                  : "border-[#CE936D]/60 bg-[#E7CBB4]/35 hover:border-[#0D0A0C]"
              }`}
            >
              <p className="text-[11px] uppercase tracking-[0.16em] font-medium">
                {cat.name}
              </p>
              <p className="text-[11px] text-[#39303C] mt-1">
                {categoryCounts[cat.slug] ?? 0} styles
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-[#0D0A0C]/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              className="relative z-10 w-full max-w-xs bg-[#EAE1D5] border-l border-[#CE936D] p-6 overflow-y-auto space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#CE936D]/50 pb-4">
                <h2 className="font-serif text-xl">Filter Catalogue</h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#39303C] mb-1.5">
                    Size
                  </label>
                  <select
                    value={selectedSize}
                    onChange={(e) => {
                      setSelectedSize(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-10 w-full border border-[#CE936D] bg-white px-3 text-xs"
                  >
                    <option value="all">All Sizes</option>
                    {allSizes.map((s) => (
                      <option key={s} value={s}>
                        Size {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#39303C] mb-1.5">
                    Colour
                  </label>
                  <select
                    value={selectedColour}
                    onChange={(e) => {
                      setSelectedColour(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-10 w-full border border-[#CE936D] bg-white px-3 text-xs"
                  >
                    <option value="all">All Colours</option>
                    {allColours.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {allFits.length > 0 && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#39303C] mb-1.5">
                      Silhouette Fit
                    </label>
                    <select
                      value={selectedFit}
                      onChange={(e) => {
                        setSelectedFit(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="h-10 w-full border border-[#CE936D] bg-white px-3 text-xs capitalize"
                    >
                      <option value="all">All Fits</option>
                      {allFits.map((f) => (
                        <option key={f} value={f} className="capitalize">
                          {f} Fit
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-[#39303C] mb-1.5">
                    Maximum Price
                  </label>
                  <select
                    value={maxPrice}
                    onChange={(e) => {
                      setMaxPrice(e.target.value as "all" | "599" | "799" | "899");
                      setCurrentPage(1);
                    }}
                    className="h-10 w-full border border-[#CE936D] bg-white px-3 text-xs"
                  >
                    <option value="all">All Under ₹999</option>
                    <option value="599">Under ₹599</option>
                    <option value="799">Under ₹799</option>
                    <option value="899">Under ₹899</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => {
                      setInStockOnly(e.target.checked);
                      setCurrentPage(1);
                    }}
                    className="accent-[#D44725]"
                  />
                  <span>In Stock Only</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onSaleOnly}
                    onChange={(e) => {
                      setOnSaleOnly(e.target.checked);
                      setCurrentPage(1);
                    }}
                    className="accent-[#D44725]"
                  />
                  <span>Markdowns &amp; Offers Only</span>
                </label>
              </div>

              <div className="pt-4 space-y-2 border-t border-[#CE936D]/50">
                <Button
                  className="w-full"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  Apply ({filteredProducts.length} Results)
                </Button>
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      resetFilters();
                      setMobileFilterOpen(false);
                    }}
                  >
                    Clear All Filters
                  </Button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
