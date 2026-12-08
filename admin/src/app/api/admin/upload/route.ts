import { NextResponse, type NextRequest } from "next/server";
import { assertAdminApi } from "@/lib/auth/admin";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import {
  createCloudinarySignedUploadPayload,
  deleteCloudinaryAsset,
  hasCloudinaryConfig,
  uploadImageToCloudinary,
} from "@/lib/media/cloudinary-server";
import type { CloudinaryFolderType } from "@/lib/media/cloudinary-crypto";
import {
  isSupportedImageMagicBytes,
  isValidCloudinaryPublicId,
} from "@/lib/media/cloudinary-urls";
import { hasPixabayConfig } from "@/lib/media/pixabay";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const ALLOWED_FOLDERS = new Set<CloudinaryFolderType>([
  "products",
  "banners",
  "categories",
  "lookbooks",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function parseFolder(raw: string | null | undefined): CloudinaryFolderType {
  if (raw && ALLOWED_FOLDERS.has(raw as CloudinaryFolderType)) {
    return raw as CloudinaryFolderType;
  }
  return "products";
}

export async function GET(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const action = request.nextUrl.searchParams.get("action");
  if (action === "status") {
    return NextResponse.json({
      cloudinaryConfigured: hasCloudinaryConfig(),
      supabaseStorageConfigured: hasSupabaseAdminEnv(),
      pixabayConfigured: hasPixabayConfig(),
    });
  }

  if (action === "sign") {
    if (!hasCloudinaryConfig()) {
      return NextResponse.json(
        {
          error:
            "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.",
        },
        { status: 503 }
      );
    }

    const folderType = parseFolder(request.nextUrl.searchParams.get("folderType"));
    const entityId = request.nextUrl.searchParams.get("entityId");
    const overwritePublicId = request.nextUrl.searchParams.get("replacePublicId");

    if (overwritePublicId && !isValidCloudinaryPublicId(overwritePublicId)) {
      return NextResponse.json(
        { error: "Invalid replacement Cloudinary public ID." },
        { status: 400 }
      );
    }

    const signed = createCloudinarySignedUploadPayload({
      folderType,
      entityId,
      overwritePublicId,
    });
    return NextResponse.json({ ok: true, ...signed });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`admin-upload:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderType = parseFolder(formData.get("folderType")?.toString());
    const entityId = formData.get("entityId")?.toString() || null;
    const replacePublicId = formData.get("replacePublicId")?.toString() || null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file required" }, { status: 400 });
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, and AVIF images are permitted." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isSupportedImageMagicBytes(buffer, file.type)) {
      return NextResponse.json(
        { error: "Image file header does not match declared MIME type." },
        { status: 400 }
      );
    }

    if (replacePublicId && !isValidCloudinaryPublicId(replacePublicId)) {
      return NextResponse.json(
        { error: "Invalid Cloudinary replacement public ID." },
        { status: 400 }
      );
    }

    // Prefer Cloudinary CDN when configured
    if (hasCloudinaryConfig()) {
      const uploaded = await uploadImageToCloudinary({
        buffer,
        filename: file.name,
        mimeType: file.type,
        folderType,
        entityId,
        overwritePublicId: replacePublicId,
      });

      return NextResponse.json({
        ok: true,
        provider: "cloudinary",
        url: uploaded.secureUrl,
        cardUrl: uploaded.cardUrl,
        thumbnailUrl: uploaded.thumbnailUrl,
        publicId: uploaded.publicId,
        width: uploaded.width,
        height: uploaded.height,
        format: uploaded.format,
      });
    }

    // Fallback to Supabase Storage if Cloudinary is not yet configured
    if (!hasSupabaseAdminEnv()) {
      return NextResponse.json(
        {
          error:
            "Neither Cloudinary nor Supabase Storage credentials are configured in .env.local.",
        },
        { status: 503 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const storagePath = `mens-brand/${folderType}/${safeName}`;

    const admin = createSupabaseAdminClient();
    const { error: uploadError } = await admin.storage
      .from("product-media")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const {
      data: { publicUrl },
    } = admin.storage.from("product-media").getPublicUrl(storagePath);

    return NextResponse.json({
      ok: true,
      provider: "supabase",
      url: publicUrl,
      cardUrl: publicUrl,
      thumbnailUrl: publicUrl,
      publicId: null,
      path: storagePath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const publicId = request.nextUrl.searchParams.get("publicId")?.trim() || "";
  if (!publicId || !isValidCloudinaryPublicId(publicId)) {
    return NextResponse.json(
      { error: "Valid owned Cloudinary publicId required." },
      { status: 400 }
    );
  }

  // Verify database ownership before destroying any remote asset when DB is active
  if (hasSupabaseAdminEnv()) {
    const admin = createSupabaseAdminClient();
    const [{ count: prodImgCount }, { count: catCount }, { count: bannerCount }, { count: lookCount }] =
      await Promise.all([
        admin
          .from("product_images")
          .select("*", { count: "exact", head: true })
          .eq("cloudinary_public_id", publicId),
        admin
          .from("categories")
          .select("*", { count: "exact", head: true })
          .eq("cloudinary_public_id", publicId),
        admin
          .from("homepage_banners")
          .select("*", { count: "exact", head: true })
          .eq("cloudinary_public_id", publicId),
        admin
          .from("lookbook_entries")
          .select("*", { count: "exact", head: true })
          .eq("cloudinary_public_id", publicId),
      ]);

    const totalRefs =
      (prodImgCount ?? 0) +
      (catCount ?? 0) +
      (bannerCount ?? 0) +
      (lookCount ?? 0);

    // Allow deletion only if owned by DB OR matching explicit admin temporary cleanup?
    // Enforce DB ownership or require `unlinked` confirmation when zero refs
    const allowUnlinked = request.nextUrl.searchParams.get("unlinked") === "true";
    if (totalRefs === 0 && !allowUnlinked) {
      return NextResponse.json(
        { error: "Asset ownership record not found in catalogue database." },
        { status: 403 }
      );
    }
  }

  const res = await deleteCloudinaryAsset(publicId);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, result: res.result });
}
