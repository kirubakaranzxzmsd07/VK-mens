import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CURATED_COLLECTIONS } from "@/lib/catalog/nova-collections";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import { EditorialReveal } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Collections & Categories",
  description:
    "Browse all 7 core menswear categories and seasonal curated edits from VK FOR MEN under ₹999.",
};

export default function CollectionsIndexPage() {
  const categoryCollections = CURATED_COLLECTIONS.filter(
    (c) => c.kind === "category"
  );
  const editorialCollections = CURATED_COLLECTIONS.filter(
    (c) => c.kind === "edit"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 lg:py-20 space-y-16 text-[#0D0A0C]">
      <EditorialReveal>
        <div className="border-b border-[#CE936D]/50 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
              Archive &amp; Capsules
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal">
              Collections Directory
            </h1>
            <p className="text-sm text-[#39303C]">
              Explore every menswear category and curated seasonal capsule under
              ₹999.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D44725] hover:text-[#0D0A0C] font-medium"
          >
            <span>Browse Full Catalogue</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </EditorialReveal>

      <section className="space-y-6">
        <h2 className="font-serif text-2xl sm:text-3xl font-normal">
          Core Menswear Categories
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {categoryCollections.map((col) => (
            <Link
              key={col.slug}
              href={`/collections/${col.slug}`}
              className="group block border border-[#CE936D]/60 bg-[#0D0A0C] text-[#EAE1D5] overflow-hidden"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden">
                <EditorialMediaFrame
                  src={col.bannerImage}
                  alt={col.title}
                  label={col.title}
                  sublabel={col.eyebrow}
                  dark
                  sizes="(max-width: 768px) 50vw, 25vw"
                  imageClassName="opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C] via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.22em] text-[#CE936D]">
                      {col.eyebrow}
                    </p>
                    <p className="font-serif text-xl mt-0.5">{col.title}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#CE936D] group-hover:text-[#D44725] shrink-0" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-6 border-t border-[#CE936D]/50 pt-12">
        <h2 className="font-serif text-2xl sm:text-3xl font-normal">
          Curated Seasonal Edits
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {editorialCollections.map((col) => (
            <Link
              key={col.slug}
              href={`/collections/${col.slug}`}
              className="group relative flex h-72 overflow-hidden border border-[#CE936D]/60 bg-[#0D0A0C] text-[#EAE1D5]"
            >
              <EditorialMediaFrame
                src={col.bannerImage}
                alt={col.title}
                label={col.title}
                sublabel={col.eyebrow}
                dark
                sizes="(max-width: 768px) 100vw, 33vw"
                imageClassName="opacity-65 transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C] via-[#0D0A0C]/40 to-transparent" />
              <div className="relative z-10 mt-auto p-6 flex w-full items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#CE936D]">
                    {col.eyebrow}
                  </p>
                  <h3 className="font-serif text-2xl">{col.title}</h3>
                  <p className="text-xs text-[#EAE1D5]/80 line-clamp-2">
                    {col.description}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#CE936D] group-hover:text-[#D44725]" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
