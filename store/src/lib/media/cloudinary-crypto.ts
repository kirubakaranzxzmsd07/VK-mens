import crypto from "node:crypto";

export type CloudinaryFolderType =
  | "products"
  | "banners"
  | "categories"
  | "lookbooks";

export function normalizeCloudinaryFolder(
  folderType: CloudinaryFolderType,
  entityIdentifier?: string | null
): string {
  const base = `mens-brand/${folderType}`;
  if (!entityIdentifier) return base;
  const safeSlug = entityIdentifier
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return safeSlug ? `${base}/${safeSlug}` : base;
}

/**
 * Computes Cloudinary's canonical SHA-1 upload/destroy signature.
 * Per Cloudinary docs: exclude `file`, `cloud_name`, `resource_type`, `api_key`,
 * sort keys alphabetically, join `k=v` with `&`, append `apiSecret`, hash SHA-1 hex.
 */
export function signCloudinaryParams(
  params: Record<string, string | number | boolean | undefined>,
  apiSecret: string
): string {
  const excluded = new Set(["file", "cloud_name", "resource_type", "api_key"]);
  const filtered = Object.entries(params)
    .filter(([k, v]) => !excluded.has(k) && v !== undefined && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  return crypto.createHash("sha1").update(`${filtered}${apiSecret}`).digest("hex");
}
