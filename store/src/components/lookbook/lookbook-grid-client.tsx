"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { LookbookEntry } from "@/types/database";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";
import {
  EditorialReveal,
  ImageCurtainReveal,
  LUXURY_EASE,
} from "@/components/ui/motion-primitives";

export function LookbookGridClient({ entries }: { entries: LookbookEntry[] }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 lg:py-20 space-y-16 text-[#0D0A0C]">
      <EditorialReveal>
        <div className="max-w-2xl space-y-3 border-b border-[#CE936D]/45 pb-8">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            Editorial Archive
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            The VK FOR MEN Lookbook
          </h1>
          <p className="text-sm text-[#39303C] leading-relaxed">
            Studies in proportion, natural cotton weights, and restrained seasonal tones.
          </p>
        </div>
      </EditorialReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
        {entries.map((entry, idx) => (
          <motion.article
            key={entry.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{
              duration: 0.65,
              delay: (idx % 2) * 0.12,
              ease: LUXURY_EASE,
            }}
            className="group space-y-5"
          >
            <ImageCurtainReveal
              delay={(idx % 2) * 0.1}
              className="relative aspect-[3/4] w-full overflow-hidden bg-[#E7CBB4] border border-[#CE936D]/50 transition-colors duration-300 group-hover:border-[#D44725]"
            >
              <Link
                href={
                  entry.featured_product_slugs[0]
                    ? `/product/${entry.featured_product_slugs[0]}`
                    : "/shop"
                }
                className="absolute inset-0 block"
              >
                <EditorialMediaFrame
                  src={entry.image_url}
                  alt={entry.title}
                  label={entry.title}
                  sublabel={entry.season}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </Link>
            </ImageCurtainReveal>
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#6B94B6] font-medium">
                {entry.season}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl transition-colors group-hover:text-[#D44725]">
                {entry.title}
              </h2>
              {entry.caption && (
                <p className="text-sm text-[#39303C] leading-relaxed">
                  {entry.caption}
                </p>
              )}
              {entry.featured_product_slugs.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-4">
                  {entry.featured_product_slugs.map((slug) => (
                    <Link
                      key={slug}
                      href={`/product/${slug}`}
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#D44725] hover:text-[#0D0A0C] underline underline-offset-4 font-medium"
                    >
                      <span>Shop Look Piece</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}
