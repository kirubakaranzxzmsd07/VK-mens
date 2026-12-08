"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import type {
  Category,
  HomepageBanner,
  LookbookEntry,
  Product,
  ProductReview,
} from "@/types/database";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";
import { ProductCard } from "@/components/shop/product-card";
import { Button, buttonStyles } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import {
  EditorialReveal,
  ImageCurtainReveal,
  LUXURY_EASE,
  MarqueeTicker,
} from "@/components/ui/motion-primitives";

interface HomeEditorialProps {
  categories: Category[];
  newArrivals: Product[];
  featured: Product[];
  bestSellers?: Product[];
  banners: HomepageBanner[];
  lookbook: LookbookEntry[];
  instagramImages?: string[];
  reviews?: ProductReview[];
}

const DEFAULT_IG_TILES = [
  { src: "/images/catalog/cat-shirts.jpg", alt: "VK FOR MEN Shirts" },
  { src: "/images/catalog/cat-t-shirts.jpg", alt: "VK FOR MEN T-Shirts" },
  { src: "/images/catalog/cat-trousers.jpg", alt: "VK FOR MEN Trousers" },
  { src: "/images/catalog/cat-pants.jpg", alt: "VK FOR MEN Pants" },
  { src: "/images/catalog/cat-polo-t-shirts.jpg", alt: "VK FOR MEN Polo T-Shirts" },
  { src: "/images/catalog/cat-hoodies.jpg", alt: "VK FOR MEN Hoodies" },
];

const FEATURED_COLLECTION_SLUGS = [
  "oversized-t-shirts",
  "streetwear",
  "casual-wear",
  "sale",
];

const CATEGORY_HINTS: Record<string, string> = {
  shirts: "Poplin & Oxford",
  "t-shirts": "240 GSM Jersey",
  trousers: "Pleated Drape",
  pants: "Chinos & Cargos",
  "polo-t-shirts": "Mercerized Knit",
  hoodies: "420 GSM Fleece",
  "gym-wear": "Active Stretch",
};

export function HomeEditorial({
  categories,
  newArrivals,
  featured,
  bestSellers = [],
  banners,
  lookbook,
  instagramImages,
  reviews = [],
}: HomeEditorialProps) {
  const prefersReducedMotion = useReducedMotion();
  const heroImgRef = useRef<HTMLDivElement>(null);
  const lookbookTrackRef = useRef<HTMLDivElement>(null);
  const lookbookSectionRef = useRef<HTMLElement>(null);
  const bestSellersRailRef = useRef<HTMLDivElement>(null);
  const [nlEmail, setNlEmail] = useState("");
  const [nlState, setNlState] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  const heroBanners = banners.filter((b) => b.placement === "hero");
  const effectiveHeroBanners =
    heroBanners.length > 0 ? heroBanners : banners.slice(0, 1);
  const heroBanner =
    effectiveHeroBanners[
      effectiveHeroBanners.length > 0
        ? heroSlideIdx % effectiveHeroBanners.length
        : 0
    ] ?? banners[0];
  const campaignBanner =
    banners.find((b) => b.placement === "campaign") ?? banners[1];

  const trendingCollections = CURATED_COLLECTIONS.filter((c) =>
    FEATURED_COLLECTION_SLUGS.includes(c.slug)
  );
  const bestSellerItems =
    bestSellers.length > 0 ? bestSellers.slice(0, 8) : featured.slice(0, 8);

  // Desktop-only scroll effects. GSAP (~50 KB) is loaded only on large screens
  // and only after the page is interactive, so phones never download it.
  useEffect(() => {
    if (prefersReducedMotion) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    let cancelled = false;
    let revert: (() => void) | undefined;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const mm = gsap.matchMedia();
      revert = () => mm.revert();

      mm.add("(min-width: 1024px)", () => {
        if (heroImgRef.current) {
          gsap.to(heroImgRef.current, {
            yPercent: 12,
            ease: "none",
            scrollTrigger: {
              trigger: heroImgRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }

        if (lookbookTrackRef.current && lookbookSectionRef.current) {
          const track = lookbookTrackRef.current;
          const scrollDistance = track.scrollWidth - window.innerWidth + 96;
          if (scrollDistance > 0) {
            gsap.to(track, {
              x: -scrollDistance,
              ease: "none",
              scrollTrigger: {
                trigger: lookbookSectionRef.current,
                start: "top 15%",
                end: () => `+=${scrollDistance}`,
                scrub: 0.8,
                pin: true,
                anticipatePin: 1,
              },
            });
          }
        }
      });
    })();

    return () => {
      cancelled = true;
      revert?.();
    };
  }, [prefersReducedMotion]);

  async function submitHomeNewsletter(e: React.FormEvent) {
    e.preventDefault();
    if (!nlEmail.trim()) return;
    setNlState("Submitting...");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: nlEmail, source: "home_editorial" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNlState(data.error || "Unable to subscribe.");
        return;
      }
      setNlState("Confirmed — Welcome to VK FOR MEN.");
      setNlEmail("");
    } catch {
      setNlState("Connection error. Please try again.");
    }
  }

  function copyCoupon(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2400);
  }

  function scrollBestSellers(direction: "left" | "right") {
    if (!bestSellersRailRef.current) return;
    const step = Math.round(bestSellersRailRef.current.clientWidth * 0.72);
    bestSellersRailRef.current.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  }

  function scrollLookbook(direction: "left" | "right") {
    if (
      typeof window !== "undefined" &&
      window.innerWidth >= 1024 &&
      !prefersReducedMotion
    ) {
      window.scrollBy({
        top: direction === "left" ? -380 : 380,
        behavior: "smooth",
      });
      return;
    }
    if (!lookbookTrackRef.current) return;
    const step = Math.round(lookbookTrackRef.current.clientWidth * 0.78);
    lookbookTrackRef.current.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  }

  const igTiles =
    instagramImages && instagramImages.length > 0
      ? instagramImages.slice(0, 6).map((src, idx) => ({
          src,
          alt: `VK FOR MEN Instagram Post ${idx + 1}`,
        }))
      : DEFAULT_IG_TILES;

  return (
    <div className="bg-[#EAE1D5] text-[#0D0A0C] overflow-x-clip">
      {/* 1. CINEMATIC FULL-SCREEN HERO */}
      <section className="relative min-h-[480px] sm:min-h-[580px] lg:min-h-[calc(100vh-138px)] w-full overflow-hidden bg-[#0D0A0C] text-[#EAE1D5] flex items-end">
        <div
          ref={heroImgRef}
          className="absolute inset-0 sm:scale-105 will-change-transform"
        >
          <EditorialMediaFrame
            src={heroBanner?.image_url}
            alt={heroBanner?.title || "VK FOR MEN Hero Campaign"}
            label="VK FOR MEN — Campaign"
            sublabel="@vk_for_men"
            preload
            dark
            sizes="100vw"
            imageClassName="opacity-80 object-[50%_22%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C] via-[#0D0A0C]/45 to-transparent" />
        </div>

        {effectiveHeroBanners.length > 1 && (
          <div className="absolute top-5 right-4 sm:right-8 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setHeroSlideIdx(
                  (prev) =>
                    (prev - 1 + effectiveHeroBanners.length) %
                    effectiveHeroBanners.length
                )
              }
              aria-label="Previous hero banner"
              className="h-9 w-9 border border-[#EAE1D5]/30 bg-[#0D0A0C]/65 text-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setHeroSlideIdx(
                  (prev) => (prev + 1) % effectiveHeroBanners.length
                )
              }
              aria-label="Next hero banner"
              className="h-9 w-9 border border-[#EAE1D5]/30 bg-[#0D0A0C]/65 text-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-8 pb-12 sm:pb-16 pt-20 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: LUXURY_EASE }}
            className="max-w-2xl space-y-6"
          >
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: LUXURY_EASE }}
              className="inline-flex items-center gap-2 border border-[#CE936D]/45 bg-[#0D0A0C]/65 backdrop-blur-sm px-3.5 py-1.5 text-[10px] uppercase tracking-[0.28em] text-[#CE936D] font-medium"
            >
              <Sparkles className="h-3 w-3 text-[#D44725]" />
              <span>{heroBanner?.eyebrow || "VK FOR MEN · AUTUMN / WINTER EDITION"}</span>
            </motion.p>
            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.2, ease: LUXURY_EASE }}
              className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal leading-[1.02] tracking-tight"
            >
              {heroBanner?.title || "Precision in Every Silhouette"}
            </motion.h1>
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: LUXURY_EASE }}
              className="text-sm sm:text-base text-[#EAE1D5]/85 max-w-xl leading-relaxed"
            >
              {heroBanner?.subtitle ||
                "Tailored proportions in breathable cotton poplin, heavyweight jersey, structured fleece, and performance activewear."}
            </motion.p>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.4, ease: LUXURY_EASE }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Link
                href={heroBanner?.cta_href || "/shop"}
                className={buttonStyles({ variant: "default", size: "lg" })}
              >
                {heroBanner?.cta_label || "Shop Full Collection"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/collections/oversized-t-shirts"
                className={buttonStyles({ variant: "ivory", size: "lg" })}
              >
                Oversized Drop
              </Link>
              <Link
                href="/lookbook"
                className={buttonStyles({ variant: "ghost", size: "lg", className: "text-[#EAE1D5] border border-[#EAE1D5]/30 hover:bg-[#EAE1D5]/10" })}
              >
                View Lookbook
              </Link>
            </motion.div>
          </motion.div>

          {/* Right asymmetric hero proof badge & scroll cue */}
          <div className="flex items-end gap-8">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.7, ease: LUXURY_EASE }}
              className="hidden sm:block border border-[#CE936D]/35 bg-[#0D0A0C]/75 backdrop-blur-md p-5 max-w-xs space-y-2.5"
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#CE936D]">
                <span>07 Core Lines</span>
                <span className="text-[#D44725]">Under ₹999</span>
              </div>
              <p className="font-serif text-lg leading-snug text-[#EAE1D5]">
                Combed 240 GSM Jersey to 420 GSM Loopback Fleece.
              </p>
              <Link
                href="/collections/best-sellers"
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#6B94B6] hover:text-[#EAE1D5] transition-colors"
              >
                <span>Shop Best Sellers</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </motion.div>

            {!prefersReducedMotion && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.75, duration: 0.6 }}
                className="hidden md:flex flex-col items-center gap-2 text-[#EAE1D5]/75"
              >
                <span className="text-[9px] uppercase tracking-[0.28em]">
                  Scroll
                </span>
                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-8 w-[1px] bg-gradient-to-b from-[#D44725] to-transparent"
                />
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL MARQUEE TICKER */}
      <MarqueeTicker
        items={[
          "Shirts",
          "T-Shirts",
          "Trousers",
          "Pants",
          "Polo T-Shirts",
          "Hoodies",
          "Gym Wear",
          "Free Shipping Above ₹1,499",
          "Promo Code ATELIER10",
        ]}
      />

      {/* 3. SHOP BY CATEGORY (7 CORE CATEGORIES) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-20 lg:py-24">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-2">
                Core Wardrobe
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#0D0A0C]">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D44725] hover:text-[#0D0A0C] transition-colors font-medium"
            >
              <span>All Categories</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </EditorialReveal>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4 sm:gap-5">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: idx * 0.06, ease: LUXURY_EASE }}
              whileHover={prefersReducedMotion ? undefined : { y: -5 }}
            >
              <Link
                href={`/collections/${cat.slug}`}
                className="group block space-y-3"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E7CBB4] border border-[#CE936D]/60 transition-colors duration-300 group-hover:border-[#D44725]">
                  <EditorialMediaFrame
                    src={cat.image_url}
                    alt={cat.name}
                    label={cat.name}
                    sublabel={cat.slug}
                    sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, 180px"
                    imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.08]"
                  />
                  {cat.image_url && (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C]/80 via-[#0D0A0C]/15 to-transparent transition-opacity duration-300 group-hover:opacity-90" />
                  )}
                  <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-0.5">
                    <span
                      className={`text-[11px] uppercase tracking-[0.22em] font-medium ${
                        cat.image_url ? "text-[#EAE1D5]" : "text-[#0D0A0C]"
                      }`}
                    >
                      {cat.name}
                    </span>
                    <span
                      className={`text-[9px] uppercase tracking-[0.18em] ${
                        cat.image_url ? "text-[#E7CBB4]" : "text-[#39303C]"
                      }`}
                    >
                      {CATEGORY_HINTS[cat.slug] ?? "Menswear"}
                    </span>
                    <span className="mt-1 h-[1.5px] w-0 bg-[#D44725] transition-all duration-300 group-hover:w-full" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. TRENDING CURATED COLLECTIONS (ASYMMETRIC BENTO) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pb-20 lg:pb-24">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#6B94B6] font-medium mb-2">
                Seasonal Edits
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
                Trending Collections
              </h2>
            </div>
            <Link
              href="/collections/new-arrivals"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#0D0A0C] hover:text-[#D44725] transition-colors font-medium"
            >
              <span>Browse New Drop</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {trendingCollections.map((col, idx) => {
            const spanClass =
              idx === 0 || idx === 3 ? "md:col-span-7" : "md:col-span-5";
            return (
              <motion.div
                key={col.slug}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: idx * 0.08, ease: LUXURY_EASE }}
                className={spanClass}
              >
                <Link
                  href={`/collections/${col.slug}`}
                  className="group relative flex h-[320px] sm:h-[360px] overflow-hidden border border-[#CE936D]/60 bg-[#0D0A0C] text-[#EAE1D5]"
                >
                  <EditorialMediaFrame
                    src={col.bannerImage}
                    alt={col.title}
                    label={col.title}
                    sublabel={col.eyebrow}
                    dark
                    sizes="(max-width: 768px) 100vw, 55vw"
                    imageClassName="opacity-70 transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C] via-[#0D0A0C]/45 to-transparent" />
                  <div className="relative z-10 mt-auto p-6 sm:p-8 flex w-full items-end justify-between gap-4">
                    <div className="space-y-2 max-w-md">
                      <p className="text-[10px] uppercase tracking-[0.26em] text-[#CE936D] font-medium">
                        {col.eyebrow}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl font-normal">
                        {col.title}
                      </h3>
                      <p className="text-xs text-[#EAE1D5]/80 line-clamp-2">
                        {col.description}
                      </p>
                    </div>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#EAE1D5]/40 bg-[#0D0A0C]/60 text-[#EAE1D5] transition-colors group-hover:border-[#D44725] group-hover:bg-[#D44725]">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. NEW ARRIVALS — Warm Sand Studio Band (#E7CBB4) */}
      <section className="bg-[#E7CBB4]/45 border-y border-[#CE936D]/50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <EditorialReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="inline-block bg-[#EAE1D5] border border-[#CE936D]/60 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-3">
                  Just Landed
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
                  New Arrivals
                </h2>
              </div>
              <Link
                href="/collections/new-arrivals"
                className={buttonStyles({ variant: "default", size: "sm" })}
              >
                <span>Shop New Arrivals</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {newArrivals.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. BEST SELLERS HORIZONTAL CAROUSEL */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-20 lg:py-24">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-2">
                Most Requested Silhouettes
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
                Best Sellers
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollBestSellers("left")}
                aria-label="Scroll best sellers left"
                className="h-10 w-10 border border-[#CE936D] bg-[#EAE1D5] flex items-center justify-center text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBestSellers("right")}
                aria-label="Scroll best sellers right"
                className="h-10 w-10 border border-[#CE936D] bg-[#EAE1D5] flex items-center justify-center text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/collections/best-sellers"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#D44725] hover:text-[#0D0A0C] ml-2 font-medium"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </EditorialReveal>

        <div
          ref={bestSellersRailRef}
          className="flex gap-5 sm:gap-7 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth [scrollbar-width:none]"
        >
          {bestSellerItems.map((product) => (
            <div
              key={product.id}
              className="w-[70vw] sm:w-[44vw] lg:w-[23%] shrink-0 snap-start"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </section>

      {/* 7. EDITORIAL CAMPAIGN SECTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <ImageCurtainReveal className="lg:col-span-7 relative aspect-[4/3] w-full overflow-hidden bg-[#0D0A0C] border border-[#CE936D]/60">
            <EditorialMediaFrame
              src={campaignBanner?.image_url}
              alt={campaignBanner?.title || "VK FOR MEN Editorial Campaign"}
              label={campaignBanner?.title || "Editorial Campaign"}
              sublabel="@vk_for_men Campaign"
              dark
              sizes="(max-width: 1024px) 100vw, 58vw"
              imageClassName="transition-transform duration-1000 hover:scale-105"
            />
          </ImageCurtainReveal>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-5 space-y-6"
          >
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
              {campaignBanner?.eyebrow || "EDITORIAL CAMPAIGN"}
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-tight text-[#0D0A0C]">
              {campaignBanner?.title || "The Tailored Trouser Study"}
            </h2>
            <p className="text-sm sm:text-base text-[#39303C] leading-relaxed">
              {campaignBanner?.subtitle ||
                "Vertical-ribbed suiting, heavyweight jersey, and clean architectural proportions crafted for quiet confidence."}
            </p>
            <p className="text-xs uppercase tracking-[0.16em] text-[#39303C] border-l-2 border-[#D44725] bg-[#E7CBB4]/45 pl-4 pr-3 py-3">
              Precision tailoring in pre-shrunk cotton poplin, brushed fleece, and
              four-way performance knits.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href={campaignBanner?.cta_href || "/lookbook"}
                className={buttonStyles({ variant: "default", size: "lg" })}
              >
                {campaignBanner?.cta_label || "View Lookbook"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className={buttonStyles({ variant: "outline", size: "lg" })}
              >
                Our Craft Story
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 8. BRAND STORY & ATELIER STANDARDS */}
      <section className="border-y border-[#CE936D]/50 bg-[#E7CBB4]/30 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#6B94B6] font-medium">
              The House Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-[#0D0A0C]">
              Minimal Luxury Without the Markup.
            </h2>
            <p className="text-sm text-[#39303C] leading-relaxed">
              Founded for modern Indian wardrobes, VK FOR MEN mills combed
              cotton, brushed 420 GSM fleece, and four-way performance textiles directly
              from vetted workshops — eliminating retail markups.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { value: "240–420", label: "GSM Fabric Density" },
              { value: "< ₹999", label: "Fair Direct Pricing" },
              { value: "7", label: "Focused Menswear Lines" },
              { value: "7 Days", label: "Easy Size Exchanges" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="border border-[#CE936D]/60 bg-[#EAE1D5] p-5 space-y-1.5"
              >
                <p className="font-serif text-2xl sm:text-3xl text-[#D44725]">
                  {stat.value}
                </p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#39303C] leading-relaxed">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. LOOKBOOK HORIZONTAL SCROLL (GSAP ScrollTrigger) */}
      <section
        ref={lookbookSectionRef}
        className="bg-[#0D0A0C] text-[#EAE1D5] py-20 lg:py-24 overflow-hidden"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#CE936D] font-medium mb-2">
              Visual Study
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal">
              Seasonal Lookbook
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => scrollLookbook("left")}
              aria-label="Scroll lookbook left"
              className="h-10 w-10 border border-[#EAE1D5]/30 bg-[#191417] flex items-center justify-center text-[#EAE1D5] hover:border-[#D44725] hover:text-[#CE936D] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollLookbook("right")}
              aria-label="Scroll lookbook right"
              className="h-10 w-10 border border-[#EAE1D5]/30 bg-[#191417] flex items-center justify-center text-[#EAE1D5] hover:border-[#D44725] hover:text-[#CE936D] transition-colors cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/lookbook"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#CE936D] hover:text-[#EAE1D5] transition-colors ml-1"
            >
              <span>Open Full Lookbook</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div
          ref={lookbookTrackRef}
          className="flex gap-5 sm:gap-6 px-4 sm:px-8 scroll-px-4 sm:scroll-px-8 overflow-x-auto lg:overflow-visible pb-4 snap-x snap-mandatory scroll-smooth [scrollbar-width:none]"
        >
          {lookbook.map((entry) => (
            <Link
              key={entry.id}
              href={
                entry.featured_product_slugs[0]
                  ? `/product/${entry.featured_product_slugs[0]}`
                  : "/lookbook"
              }
              className="group w-[82vw] sm:w-[46vw] lg:w-[34vw] shrink-0 snap-start space-y-4 block"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#191417] border border-[#EAE1D5]/15 transition-colors duration-300 group-hover:border-[#D44725]">
                <EditorialMediaFrame
                  src={entry.image_url}
                  alt={entry.title}
                  label={entry.title}
                  sublabel={entry.season}
                  dark
                  sizes="(max-width: 639px) 82vw, (max-width: 1023px) 46vw, 34vw"
                  imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#CE936D]">
                  {entry.season}
                </p>
                <h3 className="font-serif text-2xl transition-colors group-hover:text-[#CE936D]">
                  {entry.title}
                </h3>
                {entry.caption && (
                  <p className="text-xs text-[#EAE1D5]/75 leading-relaxed">
                    {entry.caption}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. SPECIAL OFFERS & PROMO CODES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pt-20">
        <div className="bg-[#39303C] text-[#EAE1D5] border border-[#CE936D]/40 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#CE936D] font-medium">
              Member Offers &middot; Stackable Savings
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">
              Extra Privilege at Checkout
            </h2>
            <p className="text-sm text-[#EAE1D5]/80 max-w-xl">
              Apply a verified promo code in your bag or checkout page — with
              complimentary express shipping above ₹1,499.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { code: "ATELIER10", perk: "10% off orders ₹599+" },
              { code: "VK150", perk: "₹150 off orders ₹799+" },
            ].map((offer) => (
              <div
                key={offer.code}
                className="border border-[#EAE1D5]/25 bg-[#0D0A0C]/45 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-sm tracking-[0.18em] text-[#CE936D]">
                    {offer.code}
                  </p>
                  <p className="text-xs text-[#EAE1D5]/80 mt-1">{offer.perk}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCoupon(offer.code)}
                  className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#EAE1D5] hover:text-[#D44725] transition-colors cursor-pointer"
                >
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FEATURED COLLECTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-20 lg:py-24">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-2">
                Signature Pieces
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
                Featured Collection
              </h2>
            </div>
            <Link
              href="/shop?sort=featured"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D44725] hover:text-[#0D0A0C] transition-colors font-medium"
            >
              <span>View All Pieces</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </EditorialReveal>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
          {featured.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 12. CUSTOMER REVIEWS & FIT PROOF */}
      {reviews.length > 0 && (
        <section className="border-t border-[#CE936D]/50 bg-[#EAE1D5] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <EditorialReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-[#6B94B6] font-medium mb-2">
                    Verified Wearers
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
                    Client Fit & Fabric Reviews
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#39303C]">
                  <ShieldCheck className="h-4 w-4 text-[#6B94B6]" />
                  <span>
                    {(
                      reviews.reduce((sum, r) => sum + Number(r.rating), 0) /
                      reviews.length
                    ).toFixed(1)}{" "}
                    / 5 from {reviews.length} customer{" "}
                    {reviews.length === 1 ? "review" : "reviews"}
                  </span>
                </div>
              </div>
            </EditorialReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="border border-[#CE936D]/60 bg-[#E7CBB4]/25 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[#D44725]">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-3.5 w-3.5 fill-[#D44725]"
                          />
                        ))}
                      </div>
                      {rev.is_verified_purchase && (
                        <span className="text-[9px] uppercase tracking-[0.18em] px-2 py-0.5 border border-[#6B94B6]/50 text-[#6B94B6]">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    {rev.title && (
                      <h3 className="font-serif text-xl text-[#0D0A0C]">
                        “{rev.title}”
                      </h3>
                    )}
                    <p className="text-xs text-[#39303C] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                  <div className="border-t border-[#CE936D]/40 pt-3 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#0D0A0C]">
                      {rev.reviewer_name}
                    </span>
                    {rev.fit_feedback && (
                      <span className="uppercase tracking-[0.16em] text-[#39303C]/80">
                        {rev.fit_feedback.replaceAll("_", " ")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 13. INSTAGRAM @vk_for_men — Warm Sand Band */}
      <section className="bg-[#E7CBB4]/50 border-t border-[#CE936D]/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
            <div>
              <p className="inline-block bg-[#EAE1D5] border border-[#CE936D]/60 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-2">
                Social Journal
              </p>
              <h2 className="font-serif text-3xl font-normal text-[#0D0A0C]">
                @vk_for_men on Instagram
              </h2>
            </div>
            <a
              href="https://www.instagram.com/vk_for_men/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-[#D44725] bg-[#D44725] px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#EAE1D5] hover:bg-[#B8381A] transition-colors"
            >
              <Camera className="h-4 w-4" />
              <span>Follow @vk_for_men</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {igTiles.map((tile, i) => (
              <motion.a
                key={i}
                href="https://www.instagram.com/vk_for_men/"
                target="_blank"
                rel="noreferrer"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: i * 0.06, ease: LUXURY_EASE }}
                whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                className="group relative block aspect-square w-full overflow-hidden bg-[#0D0A0C] border border-[#CE936D]/60"
              >
                <EditorialMediaFrame
                  src={tile.src}
                  alt={tile.alt}
                  label={tile.alt}
                  sublabel="Instagram"
                  dark
                  sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 16vw"
                  imageClassName="transition-transform duration-700 group-hover:scale-110 group-hover:opacity-75"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-[#0D0A0C]/90 to-transparent p-2.5 text-[9px] uppercase tracking-[0.18em] text-[#EAE1D5] transition-transform duration-300 group-hover:translate-y-0">
                  View on Instagram &rarr;
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* 14. PRIVATE ATELIER NEWSLETTER BAND */}
      <section className="border-t border-[#CE936D]/50 bg-[#EAE1D5] py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center space-y-6">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            Private Dispatch
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#0D0A0C]">
            Join the VK FOR MEN List
          </h2>
          <p className="text-sm text-[#39303C]">
            Early access to new drops, restocks, and seasonal lookbooks.
          </p>
          <form
            onSubmit={submitHomeNewsletter}
            className="mx-auto flex max-w-md flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              required
              value={nlEmail}
              onChange={(e) => setNlEmail(e.target.value)}
              placeholder="Your email address"
              aria-label="Atelier dispatch email"
              className="h-12 w-full sm:flex-1 border border-[#CE936D]/70 bg-white px-4 text-sm text-[#0D0A0C] placeholder:text-[#39303C]/55 focus:border-[#D44725] focus:outline-none"
            />
            <Button type="submit" size="lg" className="h-12">
              Subscribe
            </Button>
          </form>
          {nlState && (
            <p className="text-xs uppercase tracking-[0.16em] text-[#D44725]">
              {nlState}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
