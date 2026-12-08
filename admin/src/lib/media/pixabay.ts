export interface PixabayPhotoResult {
  id: number;
  previewURL: string;
  webformatURL: string;
  largeImageURL: string;
  imageWidth: number;
  imageHeight: number;
  orientation: "portrait" | "landscape";
  tags: string;
  photographer: string;
  photographerId: number;
  sourcePageUrl: string;
  licenseNote: string;
}

export interface PixabaySearchResponse {
  configured: boolean;
  cached: boolean;
  totalHits: number;
  page: number;
  perPage: number;
  query: string;
  orientation: "all" | "vertical" | "horizontal";
  hits: PixabayPhotoResult[];
  warning?: string;
}

export const PIXABAY_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface MemoryCacheEntry {
  expiresAt: number;
  data: Omit<PixabaySearchResponse, "cached">;
}

const pixabayMemoryCache = new Map<string, MemoryCacheEntry>();

export function buildPixabayCacheKey(
  query: string,
  page: number,
  perPage: number,
  orientation: "all" | "vertical" | "horizontal"
): string {
  return `pixabay:${query.trim().toLowerCase()}:${orientation}:${page}:${perPage}`;
}

export function normalizePixabayHit(raw: {
  id: number;
  previewURL: string;
  webformatURL: string;
  largeImageURL: string;
  imageWidth: number;
  imageHeight: number;
  tags: string;
  user: string;
  user_id: number;
  pageURL: string;
}): PixabayPhotoResult {
  return {
    id: raw.id,
    previewURL: raw.previewURL,
    webformatURL: raw.webformatURL,
    largeImageURL: raw.largeImageURL,
    imageWidth: raw.imageWidth,
    imageHeight: raw.imageHeight,
    orientation: raw.imageHeight >= raw.imageWidth ? "portrait" : "landscape",
    tags: raw.tags,
    photographer: raw.user,
    photographerId: raw.user_id,
    sourcePageUrl: raw.pageURL,
    licenseNote:
      "Pixabay Content License — Suitable for temporary inspiration, banners, and editorial moodboards. Do not represent stock photos as real photographs of brand-owned garments.",
  };
}

export function getFromPixabayMemoryCache(
  key: string,
  now = Date.now()
): PixabaySearchResponse | null {
  const entry = pixabayMemoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    pixabayMemoryCache.delete(key);
    return null;
  }
  return { ...entry.data, cached: true };
}

export function setInPixabayMemoryCache(
  key: string,
  data: Omit<PixabaySearchResponse, "cached">,
  now = Date.now()
): void {
  // Bound cache size cleanly to 200 entries
  if (pixabayMemoryCache.size >= 200) {
    const oldest = pixabayMemoryCache.keys().next().value;
    if (oldest) pixabayMemoryCache.delete(oldest);
  }
  pixabayMemoryCache.set(key, {
    expiresAt: now + PIXABAY_CACHE_TTL_MS,
    data,
  });
}

export function hasPixabayConfig(): boolean {
  const key = process.env.PIXABAY_API_KEY?.trim() || "";
  return Boolean(key && !key.includes("your-"));
}
