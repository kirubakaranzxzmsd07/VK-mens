import fs from "node:fs";
import path from "node:path";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function readImagesInDir(absDir: string, urlPrefix: string): string[] {
  try {
    if (!fs.existsSync(absDir)) return [];
    return fs
      .readdirSync(absDir, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          IMAGE_EXT.has(path.extname(entry.name).toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => `${urlPrefix}/${entry.name}`);
  } catch {
    return [];
  }
}

export interface LocalBrandImageOverrides {
  hasCustomInstagramImages: boolean;
  byCategory: Record<string, string[]>;
  hero: string[];
  lookbook: string[];
  all: string[];
}

const CATEGORY_FOLDERS = [
  "shirts",
  "t-shirts",
  "trousers",
  "pants",
  "polo-t-shirts",
  "hoodies",
  "gym-wear",
];

/**
 * Scans `public/images/instagram/` so real @vk_for_men photos placed locally
 * override the curated catalog photos automatically.
 */
export function getLocalInstagramImageOverrides(): LocalBrandImageOverrides {
  const root = path.join(process.cwd(), "public", "images", "instagram");

  const byCategory: Record<string, string[]> = {};
  for (const cat of CATEGORY_FOLDERS) {
    byCategory[cat] = readImagesInDir(
      path.join(root, cat),
      `/images/instagram/${cat}`
    );
  }

  const hero = readImagesInDir(
    path.join(root, "hero"),
    "/images/instagram/hero"
  );
  const lookbook = readImagesInDir(
    path.join(root, "lookbook"),
    "/images/instagram/lookbook"
  );
  const rootFlat = readImagesInDir(root, "/images/instagram");

  const all = [
    ...hero,
    ...lookbook,
    ...CATEGORY_FOLDERS.flatMap((c) => byCategory[c]),
    ...rootFlat,
  ];

  if (rootFlat.length > 0) {
    CATEGORY_FOLDERS.forEach((cat, idx) => {
      if (byCategory[cat].length === 0) {
        byCategory[cat] = [rootFlat[idx % rootFlat.length]];
      }
    });
  }

  return {
    hasCustomInstagramImages: all.length > 0,
    byCategory,
    hero: hero.length > 0 ? hero : rootFlat.slice(0, 2),
    lookbook: lookbook.length > 0 ? lookbook : all.slice(0, 6),
    all,
  };
}
