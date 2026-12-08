import "server-only";
import {
  normalizeCloudinaryFolder,
  signCloudinaryParams,
  type CloudinaryFolderType,
} from "@/lib/media/cloudinary-crypto";
import {
  getOptimizedImageUrl,
  isValidCloudinaryPublicId,
} from "@/lib/media/cloudinary-urls";

function getCloudinaryCredentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  return { cloudName, apiKey, apiSecret };
}

export function hasCloudinaryConfig(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !cloudName.includes("your-") &&
      !apiSecret.includes("your-")
  );
}

export function createCloudinarySignedUploadPayload(params: {
  folderType: CloudinaryFolderType;
  entityId?: string | null;
  overwritePublicId?: string | null;
}) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!hasCloudinaryConfig()) {
    throw new Error("Cloudinary environment variables are not configured.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = normalizeCloudinaryFolder(params.folderType, params.entityId);
  const publicId =
    params.overwritePublicId && isValidCloudinaryPublicId(params.overwritePublicId)
      ? params.overwritePublicId
      : `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

  const signFields: Record<string, string | number | boolean | undefined> = {
    invalidate: params.overwritePublicId ? true : undefined,
    overwrite: params.overwritePublicId ? true : undefined,
    public_id: publicId,
    timestamp,
  };

  const signature = signCloudinaryParams(signFields, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    publicId,
    overwrite: Boolean(params.overwritePublicId),
    invalidate: Boolean(params.overwritePublicId),
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  };
}

export async function uploadImageToCloudinary(params: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  folderType: CloudinaryFolderType;
  entityId?: string | null;
  overwritePublicId?: string | null;
}): Promise<{
  publicId: string;
  secureUrl: string;
  cardUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}> {
  const signed = createCloudinarySignedUploadPayload({
    folderType: params.folderType,
    entityId: params.entityId,
    overwritePublicId: params.overwritePublicId,
  });

  const form = new FormData();
  const blob = new Blob([new Uint8Array(params.buffer)], {
    type: params.mimeType,
  });
  form.append("file", blob, params.filename);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("public_id", signed.publicId);
  form.append("signature", signed.signature);
  if (signed.overwrite) {
    form.append("overwrite", "true");
    form.append("invalidate", "true");
  }

  const response = await fetch(signed.uploadUrl, {
    method: "POST",
    body: form,
  });

  const payload = (await response.json()) as {
    public_id?: string;
    secure_url?: string;
    width?: number;
    height?: number;
    format?: string;
    bytes?: number;
    error?: { message?: string };
  };

  if (!response.ok || !payload.secure_url || !payload.public_id) {
    throw new Error(
      payload.error?.message || `Cloudinary upload failed (${response.status})`
    );
  }

  return {
    publicId: payload.public_id,
    secureUrl: payload.secure_url,
    cardUrl: getOptimizedImageUrl(payload.secure_url, "card"),
    thumbnailUrl: getOptimizedImageUrl(payload.secure_url, "thumb"),
    width: payload.width ?? 0,
    height: payload.height ?? 0,
    format: payload.format ?? "jpg",
    bytes: payload.bytes ?? params.buffer.length,
  };
}

export async function deleteCloudinaryAsset(publicId: string): Promise<{
  ok: boolean;
  result?: string;
  error?: string;
}> {
  if (!isValidCloudinaryPublicId(publicId)) {
    return {
      ok: false,
      error: "Rejected invalid Cloudinary public ID outside mens-brand folders.",
    };
  }

  if (!hasCloudinaryConfig()) {
    return {
      ok: false,
      error: "Cloudinary credentials are not configured.",
    };
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { invalidate: true, public_id: publicId, timestamp },
    apiSecret
  );

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("invalidate", "true");
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
    { method: "POST", body: form }
  );
  const data = (await response.json()) as {
    result?: string;
    error?: { message?: string };
  };

  if (!response.ok || (data.result !== "ok" && data.result !== "not found")) {
    return {
      ok: false,
      error: data.error?.message || `Destroy failed (${data.result ?? response.status})`,
    };
  }

  return { ok: true, result: data.result };
}
