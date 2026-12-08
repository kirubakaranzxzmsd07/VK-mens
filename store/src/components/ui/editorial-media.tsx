"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  cloudinaryLoader,
  getOptimizedImageUrl,
  isCloudinaryUrl,
  type CloudinaryPreset,
} from "@/lib/media/cloudinary-urls";

interface EditorialMediaFrameProps {
  src?: string | null;
  alt: string;
  label?: string;
  sublabel?: string;
  sizes?: string;
  preload?: boolean;
  dark?: boolean;
  preset?: CloudinaryPreset;
  className?: string;
  imageClassName?: string;
  style?: React.CSSProperties;
}

function ImageWithFallback({
  resolvedSrc,
  alt,
  label,
  sublabel,
  sizes,
  preload,
  dark,
  className,
  imageClassName,
  style,
}: {
  resolvedSrc: string;
  alt: string;
  label?: string;
  sublabel: string;
  sizes: string;
  preload: boolean;
  dark: boolean;
  className?: string;
  imageClassName?: string;
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);

  if (!failed && resolvedSrc) {
    const unoptimized =
      resolvedSrc.startsWith("blob:") || resolvedSrc.startsWith("data:");
    return (
      <Image
        src={resolvedSrc}
        alt={alt}
        fill
        unoptimized={unoptimized}
        loader={isCloudinaryUrl(resolvedSrc) ? cloudinaryLoader : undefined}
        preload={preload}
        loading={preload ? undefined : "lazy"}
        sizes={sizes}
        style={style}
        onError={() => setFailed(true)}
        className={cn("object-cover object-[50%_20%]", imageClassName)}
      />
    );
  }

  return (
    <div
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none border",
        dark
          ? "bg-[#0D0A0C] border-white/10 text-[#EAE1D5]"
          : "bg-[#E7CBB4]/45 border-[#CE936D] text-[#0D0A0C]",
        className
      )}
    >
      <div className="h-8 w-px bg-[#D44725] mb-4" />
      <p className="text-[9px] uppercase tracking-[0.28em] text-[#CE936D] mb-2">
        {sublabel}
      </p>
      <p className="font-serif text-lg sm:text-xl font-normal leading-snug max-w-[18ch]">
        {label || alt}
      </p>
      <p
        className={cn(
          "mt-3 text-[10px] uppercase tracking-[0.18em]",
          dark ? "text-[#EAE1D5]/55" : "text-[#39303C]"
        )}
      >
        {failed ? "Image Unavailable" : "Brand Photo Pending"}
      </p>
    </div>
  );
}

export function EditorialMediaFrame({
  src,
  alt,
  label,
  sublabel = "@vk_for_men",
  sizes = "(max-width: 768px) 50vw, 25vw",
  preload = false,
  dark = false,
  preset = "card",
  className,
  imageClassName,
  style,
}: EditorialMediaFrameProps) {
  const optimized = getOptimizedImageUrl(src, preset);

  return (
    <ImageWithFallback
      key={optimized || "empty"}
      resolvedSrc={optimized}
      alt={alt}
      label={label}
      sublabel={sublabel}
      sizes={sizes}
      preload={preload}
      dark={dark}
      className={className}
      imageClassName={imageClassName}
      style={style}
    />
  );
}
