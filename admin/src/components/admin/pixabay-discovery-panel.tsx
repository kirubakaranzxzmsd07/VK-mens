"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AlertTriangle, Check, ExternalLink, ImagePlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { PixabayPhotoResult, PixabaySearchResponse } from "@/lib/media/pixabay";

const FASHION_PRESETS = [
  "mens shirt fashion",
  "men t-shirt streetwear",
  "mens trousers tailoring",
  "men chino pants",
  "men polo shirt",
  "men hoodie studio",
  "men gym workout sportswear",
];

interface PixabayDiscoveryPanelProps {
  onSelectForProduct: (photo: PixabayPhotoResult) => void;
  onSelectForBanner: (photo: PixabayPhotoResult) => void;
  onSelectForCategory: (photo: PixabayPhotoResult) => void;
  demoMode?: boolean;
}

const PREVIEW_PIXABAY_HITS: PixabayPhotoResult[] = [
  { id: 9001, img: "/images/catalog/shirt-ivory-linen.jpg", slug: "shirts", tags: "mens shirt fashion poplin tailoring", orientation: "portrait", w: 900, h: 1200 },
  { id: 9002, img: "/images/catalog/tee-black-atelier.jpg", slug: "t-shirts", tags: "men t-shirt streetwear jersey crew", orientation: "portrait", w: 900, h: 1200 },
  { id: 9003, img: "/images/catalog/trouser-atelier-charcoal.jpg", slug: "trousers", tags: "mens trousers tailoring pleated", orientation: "portrait", w: 900, h: 1200 },
  { id: 9004, img: "/images/catalog/pants-limestone-chino.jpg", slug: "pants", tags: "men chino pants cargo tapered", orientation: "portrait", w: 900, h: 1200 },
  { id: 9005, img: "/images/catalog/polo-slate-pique.jpg", slug: "polo-t-shirts", tags: "men polo shirt knitwear collar", orientation: "portrait", w: 900, h: 1200 },
  { id: 9006, img: "/images/catalog/hoodie-black-fleece.jpg", slug: "hoodies", tags: "men hoodie studio fleece", orientation: "portrait", w: 900, h: 1200 },
  { id: 9007, img: "/images/catalog/gym-charcoal-lifting.jpg", slug: "gym-wear", tags: "men gym workout sportswear training", orientation: "portrait", w: 900, h: 1200 },
  { id: 9008, img: "/images/catalog/banner-campaign-detail.jpg", slug: "lookbook", tags: "men fashion banner editorial campaign", orientation: "landscape", w: 1600, h: 900 },
].map((item) => ({
  id: item.id,
  previewURL: item.img,
  webformatURL: item.img,
  largeImageURL: item.img,
  imageWidth: item.w,
  imageHeight: item.h,
  orientation: item.orientation as "portrait" | "landscape",
  tags: item.tags,
  photographer: "VK Atelier Studio",
  photographerId: 0,
  sourcePageUrl: item.slug === "lookbook" ? "https://vkformen.in/lookbook" : `https://vkformen.in/collections/${item.slug}`,
  licenseNote: "Curated VK FOR MEN atelier studio asset preview (add PIXABAY_API_KEY in .env.local for live Pixabay search).",
}));

export function PixabayDiscoveryPanel({
  onSelectForProduct,
  onSelectForBanner,
  onSelectForCategory,
  demoMode = false,
}: PixabayDiscoveryPanelProps) {
  const [query, setQuery] = useState("mens shirt fashion");
  const [orientation, setOrientation] = useState<"all" | "vertical" | "horizontal">("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PixabaySearchResponse | null>(null);
  const [licenseAcknowledged, setLicenseAcknowledged] = useState(false);

  async function runSearch(targetPage = 1, customQuery?: string) {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setLoading(true);
    setError("");
    try {
      if (demoMode) {
        const lower = q.toLowerCase();
        const filtered = PREVIEW_PIXABAY_HITS.filter((item) => {
          const matchesOrient =
            orientation === "all" ||
            (orientation === "vertical" && item.orientation === "portrait") ||
            (orientation === "horizontal" && item.orientation === "landscape");
          const matchesText = item.tags.toLowerCase().includes(lower) || lower.split(" ").some((w) => w.length > 2 && item.tags.toLowerCase().includes(w));
          return matchesOrient && matchesText;
        });
        const hits = filtered.length > 0 ? filtered : PREVIEW_PIXABAY_HITS;
        setResult({
          configured: true,
          cached: false,
          totalHits: hits.length,
          page: 1,
          perPage: 12,
          query: q,
          orientation,
          hits,
        });
        setPage(1);
        return;
      }

      const qs = new URLSearchParams({
        q,
        page: String(targetPage),
        perPage: "12",
        orientation,
      });
      const res = await fetch(`/api/admin/pixabay?${qs.toString()}`);
      const data = (await res.json()) as PixabaySearchResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Pixabay discovery request failed.");
      }
      setResult(data);
      setPage(targetPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pixabay query error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 text-[#0D0A0C]">
      <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#D44725] font-medium">
              Pixabay API &middot; 24-Hour Cached Discovery
            </p>
            <h2 className="font-serif text-2xl">
              Fashion Stock Image Discovery
            </h2>
          </div>
          {result && (
            <Badge variant={result.cached ? "bronze" : "default"}>
              {result.cached ? "24h Cache Hit" : "Live API Response"} &middot;{" "}
              {result.totalHits} hits
            </Badge>
          )}
        </div>

        {/* Licensing Notice */}
        <div className="bg-[#EAE1D5] border-l-2 border-[#D44725] p-4 space-y-2 text-xs text-[#0D0A0C]">
          <p className="font-medium flex items-center gap-2 text-[#D44725]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Licensing &amp; Brand Integrity Policy (Pixabay Inspiration Only)
            </span>
          </p>
          <p className="text-[#39303C] leading-relaxed">
            Pixabay photographs are permitted for temporary inspiration, banners,
            editorial lookbooks, and test catalog placeholders. Never represent a
            stock photograph as an actual photograph of a product manufactured by
            your brand.
          </p>
          <label className="inline-flex items-center gap-2 pt-1 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={licenseAcknowledged}
              onChange={(e) => setLicenseAcknowledged(e.target.checked)}
              className="accent-[#D44725]"
            />
            <span>
              I acknowledge these images are for temporary banners/inspiration only
              and will attribute photographers where applicable.
            </span>
          </label>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#39303C]/65" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  runSearch(1);
                }
              }}
              placeholder="Search men fashion, shirts, hoodies, trousers..."
              className="pl-10"
            />
          </div>

          <select
            value={orientation}
            onChange={(e) =>
              setOrientation(
                e.target.value as "all" | "vertical" | "horizontal"
              )
            }
            aria-label="Filter image orientation"
            className="h-11 border border-[#CE936D]/70 bg-white px-3 text-xs"
          >
            <option value="all">All Orientations</option>
            <option value="vertical">Portrait (3:4 Product Cards)</option>
            <option value="horizontal">Landscape (Banners)</option>
          </select>

          <Button
            type="button"
            onClick={() => runSearch(1)}
            disabled={loading}
          >
            {loading ? "Searching..." : "Search Pixabay"}
          </Button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-2">
          {FASHION_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQuery(preset);
                runSearch(1, preset);
              }}
              className="border border-[#CE936D]/70 bg-white px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-[#39303C] hover:border-[#D44725] hover:text-[#D44725] cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-white border border-red-200 p-3">
            {error}
          </p>
        )}
        {result?.warning && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3">
            {result.warning}
          </p>
        )}
      </div>

      {/* Results Grid */}
      {result && result.hits.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {result.hits.map((photo) => (
              <div
                key={photo.id}
                className="bg-white border border-[#CE936D]/60 flex flex-col justify-between overflow-hidden"
              >
                <div className="relative aspect-[3/4] w-full bg-[#E7CBB4]/40">
                  <Image
                    src={photo.webformatURL}
                    alt={photo.tags || "Pixabay fashion preview"}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover"
                  />
                  <span className="absolute left-2 top-2 bg-[#0D0A0C]/85 px-2 py-0.5 text-[9px] uppercase tracking-wider text-[#EAE1D5]">
                    {photo.orientation} &middot; {photo.imageWidth}x
                    {photo.imageHeight}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium truncate">
                      By {photo.photographer}
                    </span>
                    <a
                      href={photo.sourcePageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-[#D44725] hover:underline shrink-0"
                    >
                      <span>Pixabay</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="text-[11px] text-[#39303C]/70 line-clamp-1">
                    {photo.tags}
                  </p>

                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={!licenseAcknowledged}
                      onClick={() => onSelectForProduct(photo)}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#D44725] bg-[#D44725] px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-[#EAE1D5] disabled:opacity-40 cursor-pointer"
                    >
                      <ImagePlus className="h-3 w-3" />
                      <span>Use as Sample Gallery</span>
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={!licenseAcknowledged}
                        onClick={() => onSelectForBanner(photo)}
                        className="border border-[#CE936D]/70 px-2 py-1 text-[10px] uppercase tracking-wider hover:border-[#0D0A0C] disabled:opacity-40 cursor-pointer"
                      >
                        Banner
                      </button>
                      <button
                        type="button"
                        disabled={!licenseAcknowledged}
                        onClick={() => onSelectForCategory(photo)}
                        className="border border-[#CE936D]/70 px-2 py-1 text-[10px] uppercase tracking-wider hover:border-[#0D0A0C] disabled:opacity-40 cursor-pointer"
                      >
                        Category
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-[#CE936D]/50 pt-4 text-xs">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => runSearch(page - 1)}
            >
              Previous Page
            </Button>
            <span className="text-[#39303C]">
              Page {page} &middot; {result.hits.length} results shown
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || result.hits.length < 12}
              onClick={() => runSearch(page + 1)}
            >
              Next Page <Check className="h-3 w-3 ml-1 hidden" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
