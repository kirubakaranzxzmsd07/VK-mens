import type { ImageLoaderProps } from "next/image";

export type CloudinaryPreset = "card" | "detail" | "thumb" | "hero" | "blur";

const PRESET_TRANSFORMS: Record<CloudinaryPreset, string> = {
  card: "f_auto,q_auto:good,c_fill,g_auto,ar_3:4,w_640,dpr_auto",
  thumb: "f_auto,q_auto:eco,c_fill,g_auto,ar_3:4,w_220",
  detail: "f_auto,q_auto:best,c_limit,w_1400,dpr_auto",
  hero: "f_auto,q_auto:good,c_fill,g_auto,w_1800,dpr_auto",
  blur: "f_auto,q_10,e_blur:800,w_60",
};

const CLOUDINARY_PREFIX_RE =
  /^mens-brand\/(products|banners|categories|lookbooks)\/[a-zA-Z0-9/_-]+$/;

export function isValidCloudinaryPublicId(publicId: string): boolean {
  if (!publicId || publicId.includes("..") || publicId.startsWith("/")) {
    return false;
  }
  return CLOUDINARY_PREFIX_RE.test(publicId.trim());
}

/**
 * Injects Cloudinary automatic WebP/AVIF (`f_auto`), compression (`q_auto`),
 * and responsive sizing transformations into res.cloudinary.com URLs.
 * Non-Cloudinary URLs (such as curated local `/images/catalog/*` assets) pass through untouched.
 */
export function getOptimizedImageUrl(
  url: string | null | undefined,
  preset: CloudinaryPreset = "card"
): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const marker = "/image/upload/";
  if (!trimmed.includes("res.cloudinary.com/") || !trimmed.includes(marker)) {
    return trimmed;
  }

  const [prefix, rest] = trimmed.split(marker);
  if (!rest) return trimmed;

  const transform = PRESET_TRANSFORMS[preset];
  const cleanRest = rest.replace(/^([a-z]+_[^/]+,)*[a-z]+_[^/]+\//, (seg) => {
    // Strip existing transformation segment while keeping version/folder path intact
    return /^v\d+\/$/.test(seg) ? seg : "";
  });

  return `${prefix}${marker}${transform}/${cleanRest}`;
}

export function isCloudinaryUrl(url: string): boolean {
  return url.includes("res.cloudinary.com/") && url.includes("/image/upload/");
}

/**
 * next/image loader for Cloudinary URLs. It keeps our preset (crop, quality)
 * and only swaps in the width next/image asks for. Cloudinary's CDN then makes
 * each size, so our own server never resizes the image a second time.
 */
export function cloudinaryLoader({ src, width }: ImageLoaderProps): string {
  const marker = "/image/upload/";
  const [prefix, rest] = src.split(marker);
  if (!rest) return src;

  const [transform, ...path] = rest.split("/");
  if (!/(^|,)w_\d+/.test(transform)) {
    // No size in the URL yet, so add a plain resize in front
    return `${prefix}${marker}f_auto,q_auto,c_limit,w_${width}/${rest}`;
  }

  // dpr_auto is dropped because next/image already picks the size per screen
  const sized = transform
    .split(",")
    .filter((part) => part !== "dpr_auto")
    .map((part) => (part.startsWith("w_") ? `w_${width}` : part))
    .join(",");
  return `${prefix}${marker}${[sized, ...path].join("/")}`;
}

export function isSupportedImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;

  // JPEG: FF D8 FF
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  // PNG: 89 50 4E 47
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  // WebP: RIFF....WEBP
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  // AVIF: ....ftypavif / ftypavis
  if (mimeType === "image/avif") {
    const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    return ftyp === "ftyp" && (brand === "avif" || brand === "avis" || brand === "mif1");
  }
  return false;
}
