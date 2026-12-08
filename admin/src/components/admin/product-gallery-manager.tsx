"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  Product,
  ProductImageSource,
  ProductImageType,
} from "@/types/database";
import { formatINR } from "@/lib/utils";
import { getOptimizedImageUrl } from "@/lib/media/cloudinary-urls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export interface StagedProductImage {
  tempId: string;
  dbId?: string;
  url: string;
  cloudinary_public_id?: string | null;
  image_type: ProductImageType;
  is_approved: boolean;
  source: ProductImageSource;
  alt_text: string;
  colour: string;
  sort_order: number;
  is_primary: boolean;
}

function SafeGalleryImage({
  src,
  alt,
  preset,
  sizes,
  className = "object-cover object-[50%_20%]",
}: {
  src: string;
  alt: string;
  preset: "thumb" | "detail" | "card";
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = getOptimizedImageUrl(src, preset);

  if (!resolved || failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#E7CBB4]/45 px-2 text-center text-[10px] uppercase tracking-wider text-[#39303C]">
        {failed ? "Preview Error" : "No Image"}
      </div>
    );
  }

  return (
    <Image
      src={resolved}
      alt={alt}
      fill
      unoptimized={resolved.startsWith("blob:") || resolved.startsWith("data:")}
      sizes={sizes}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const IMAGE_TYPE_OPTIONS: Array<{ value: ProductImageType; label: string }> = [
  { value: "front", label: "Front View" },
  { value: "back", label: "Back View" },
  { value: "side", label: "Side View" },
  { value: "model", label: "Model Wearing" },
  { value: "fabric", label: "Fabric Close-Up" },
  { value: "lifestyle", label: "Lifestyle Image" },
];

export function StagedGalleryEditor({
  images,
  onChange,
  entitySlug,
  onFeedback,
  demoMode = false,
}: {
  images: StagedProductImage[];
  onChange: (next: StagedProductImage[]) => void;
  entitySlug: string;
  onFeedback: (msg: string) => void;
  demoMode?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  async function uploadFiles(files: FileList | null, replaceIndex?: number) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const next = [...images];
      const maxRemaining = replaceIndex !== undefined ? 1 : 6 - next.length;
      const toUpload = Array.from(files).slice(0, Math.max(0, maxRemaining));

      for (const file of toUpload) {
        let uploadedUrl = "";
        let uploadedPublicId: string | null = null;
        let uploadedProvider = "brand";

        if (demoMode) {
          uploadedUrl = URL.createObjectURL(file);
        } else {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("folderType", "products");
          if (entitySlug) fd.append("entityId", entitySlug);
          if (
            replaceIndex !== undefined &&
            next[replaceIndex]?.cloudinary_public_id
          ) {
            fd.append(
              "replacePublicId",
              next[replaceIndex].cloudinary_public_id!
            );
          }

          const res = await fetch("/api/admin/upload", {
            method: "POST",
            body: fd,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Upload failed");
          uploadedUrl = data.url;
          uploadedPublicId = data.publicId ?? null;
          uploadedProvider = data.provider || "brand";
        }

        const entry: StagedProductImage = {
          tempId:
            replaceIndex !== undefined
              ? next[replaceIndex].tempId
              : crypto.randomUUID(),
          url: uploadedUrl,
          cloudinary_public_id: uploadedPublicId,
          image_type:
            replaceIndex !== undefined
              ? next[replaceIndex].image_type
              : IMAGE_TYPE_OPTIONS[next.length % IMAGE_TYPE_OPTIONS.length].value,
          is_approved: true,
          source: uploadedProvider === "cloudinary" ? "cloudinary" : "brand",
          alt_text:
            replaceIndex !== undefined
              ? next[replaceIndex].alt_text
              : `${entitySlug || "Garment"} view`,
          colour:
            replaceIndex !== undefined ? next[replaceIndex].colour : "Primary",
          sort_order: replaceIndex ?? next.length,
          is_primary:
            replaceIndex !== undefined
              ? next[replaceIndex].is_primary
              : next.length === 0,
        };

        if (replaceIndex !== undefined) {
          next[replaceIndex] = entry;
        } else {
          next.push(entry);
        }
      }

      onChange(
        next.map((img, i) => ({
          ...img,
          sort_order: i,
          is_primary: next.some((n) => n.is_primary) ? img.is_primary : i === 0,
        }))
      );
      onFeedback("Uploaded and optimized gallery image(s).");
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploading(false);
    }
  }

  function addByUrl() {
    if (!manualUrl.trim()) {
      onFeedback("Enter a valid image URL first.");
      return;
    }
    if (images.length >= 6) {
      onFeedback("Maximum 6 images per garment.");
      return;
    }
    const next = [
      ...images,
      {
        tempId: crypto.randomUUID(),
        url: manualUrl.trim(),
        cloudinary_public_id: null,
        image_type:
          IMAGE_TYPE_OPTIONS[images.length % IMAGE_TYPE_OPTIONS.length].value,
        is_approved: true,
        source: "brand" as const,
        alt_text: `${entitySlug || "Menswear"} angle ${images.length + 1}`,
        colour: "Default",
        sort_order: images.length,
        is_primary: images.length === 0,
      },
    ];
    onChange(next);
    setManualUrl("");
  }

  function setPrimary(idx: number) {
    onChange(images.map((img, i) => ({ ...img, is_primary: i === idx })));
  }

  function move(idx: number, delta: -1 | 1) {
    const target = idx + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next.map((img, i) => ({ ...img, sort_order: i })));
  }

  function removeAt(idx: number) {
    const filtered = images.filter((_, i) => i !== idx);
    onChange(
      filtered.map((img, i) => ({
        ...img,
        sort_order: i,
        is_primary: filtered.some((f) => f.is_primary)
          ? img.is_primary
          : i === 0,
      }))
    );
  }

  return (
    <div className="space-y-3 border border-[#CE936D]/60 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#D44725] font-medium">
            Product Image Gallery ({images.length}/6)
          </p>
          <p className="text-[11px] text-[#39303C]">
            Supports 4–6 3:4 portrait views: Front, Back, Side, Model, Fabric &amp;
            Lifestyle.
          </p>
        </div>
        <label className="inline-flex items-center gap-1.5 bg-[#D44725] text-[#EAE1D5] px-3 py-2 text-[10px] uppercase tracking-wider cursor-pointer shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? "Uploading..." : "Upload Files"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            disabled={uploading || images.length >= 6}
            onChange={(e) => uploadFiles(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex gap-2">
        <Input
          placeholder="Or paste Cloudinary / local image URL..."
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addByUrl}
          disabled={images.length >= 6}
        >
          Add URL
        </Button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {images.map((img, idx) => (
            <div
              key={img.tempId}
              className={`border p-2.5 space-y-2 text-xs ${
                img.is_primary
                  ? "border-[#D44725] bg-[#E7CBB4]/35"
                  : "border-[#CE936D]/60 bg-[#EAE1D5]/40"
              }`}
            >
              <div className="flex gap-2.5">
                <div className="relative h-24 w-20 shrink-0 bg-[#E7CBB4]/40 border border-[#CE936D]/60 overflow-hidden">
                  <SafeGalleryImage
                    src={img.url}
                    alt={img.alt_text || "Preview"}
                    preset="thumb"
                    sizes="80px"
                  />
                </div>
                <div className="flex-1 space-y-1.5 min-w-0">
                  <select
                    value={img.image_type}
                    onChange={(e) => {
                      const next = [...images];
                      next[idx] = {
                        ...img,
                        image_type: e.target.value as ProductImageType,
                      };
                      onChange(next);
                    }}
                    className="w-full h-8 border border-[#CE936D]/70 bg-white px-2 text-[11px]"
                  >
                    {IMAGE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={img.alt_text}
                    placeholder="Alt text..."
                    onChange={(e) => {
                      const next = [...images];
                      next[idx] = { ...img, alt_text: e.target.value };
                      onChange(next);
                    }}
                    className="w-full h-8 border border-[#CE936D]/70 bg-white px-2 text-[11px]"
                  />
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setPrimary(idx)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                        img.is_primary
                          ? "bg-[#D44725] text-[#EAE1D5]"
                          : "border border-[#CE936D]/70 bg-white"
                      }`}
                    >
                      <Star className="h-2.5 w-2.5" />
                      <span>{img.is_primary ? "Primary" : "Make Primary"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      className="border border-[#CE936D]/70 bg-white p-1 disabled:opacity-30 cursor-pointer"
                      aria-label="Move image up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === images.length - 1}
                      className="border border-[#CE936D]/70 bg-white p-1 disabled:opacity-30 cursor-pointer"
                      aria-label="Move image down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <label
                      className="border border-[#CE936D]/70 bg-white p-1 cursor-pointer"
                      title="Replace image"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => uploadFiles(e.target.files, idx)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => removeAt(idx)}
                      className="border border-red-200 bg-white p-1 text-red-700 cursor-pointer"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductEditPreviewModal({
  product,
  categories,
  onClose,
  onUpdated,
  onFeedback,
  demoMode = false,
  onLocalProductUpdate,
}: {
  product: Product;
  categories: Array<{ id: string; name: string }>;
  onClose: () => void;
  onUpdated: () => void;
  onFeedback: (msg: string) => void;
  demoMode?: boolean;
  onLocalProductUpdate?: (updated: Product) => void;
}) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [name, setName] = useState(product.name);
  const [sku, setSku] = useState(product.sku ?? "");
  const [brand, setBrand] = useState(product.brand ?? "VK FOR MEN");
  const [categoryId, setCategoryId] = useState(product.category_id ?? "");
  const [basePrice, setBasePrice] = useState(Number(product.base_price));
  const [comparePrice, setComparePrice] = useState<string>(
    product.compare_at_price ? String(product.compare_at_price) : ""
  );
  const [description, setDescription] = useState(product.description);
  const [isActive, setIsActive] = useState(product.is_active);
  const [isFeatured, setIsFeatured] = useState(product.is_featured);
  const [isNewArrival, setIsNewArrival] = useState(product.is_new_arrival);
  const [isBestSeller, setIsBestSeller] = useState(Boolean(product.is_best_seller));
  const [saving, setSaving] = useState(false);
  const [busyImgId, setBusyImgId] = useState<string | null>(null);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const sortedImages = [...product.images].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const safePreviewIdx =
    sortedImages.length > 0
      ? Math.min(activePreviewIdx, sortedImages.length - 1)
      : 0;

  function stepPreview(delta: -1 | 1) {
    if (sortedImages.length <= 1) return;
    setActivePreviewIdx(
      (prev) => (prev + delta + sortedImages.length) % sortedImages.length
    );
  }

  async function saveMetadata(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const mrp = comparePrice ? Number(comparePrice) : null;
      const discount =
        mrp && mrp > basePrice ? Math.round(((mrp - basePrice) / mrp) * 100) : 0;

      if (demoMode && onLocalProductUpdate) {
        onLocalProductUpdate({
          ...product,
          name,
          sku: sku || null,
          brand,
          category_id: categoryId || null,
          base_price: Number(basePrice),
          compare_at_price: mrp,
          discount_percentage: discount,
          description,
          is_active: isActive,
          is_featured: isFeatured,
          is_new_arrival: isNewArrival,
          is_best_seller: isBestSeller,
        });
        onFeedback("Product details updated in Preview Mode.");
        onUpdated();
        return;
      }

      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          name,
          sku: sku || null,
          brand,
          category_id: categoryId || null,
          base_price: Number(basePrice),
          compare_at_price: mrp,
          discount_percentage: discount,
          description,
          is_active: isActive,
          is_featured: isFeatured,
          is_new_arrival: isNewArrival,
          is_best_seller: isBestSeller,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      onFeedback("Product details saved.");
      onUpdated();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function uploadGalleryImages(
    files: FileList | null,
    replaceImage?: (typeof sortedImages)[number]
  ) {
    if (!files || files.length === 0) return;
    setBusyImgId(replaceImage?.id ?? "new");
    try {
      if (demoMode && onLocalProductUpdate) {
        const nextImages = [...product.images];
        for (const file of Array.from(files).slice(0, replaceImage ? 1 : 6)) {
          const url = URL.createObjectURL(file);
          if (replaceImage) {
            const idx = nextImages.findIndex((img) => img.id === replaceImage.id);
            if (idx >= 0) {
              nextImages[idx] = { ...nextImages[idx], url };
            }
          } else {
            nextImages.push({
              id: `preview-img-${crypto.randomUUID()}`,
              product_id: product.id,
              url,
              image_type: "front",
              is_approved: true,
              source: "brand",
              alt_text: name,
              colour: product.variants[0]?.colour ?? "Primary",
              sort_order: nextImages.length,
              is_primary: nextImages.length === 0,
            });
          }
        }
        onLocalProductUpdate({ ...product, images: nextImages });
        onFeedback(replaceImage ? "Image replaced in Preview Mode." : "Gallery image added in Preview Mode.");
        return;
      }

      for (const file of Array.from(files).slice(0, replaceImage ? 1 : 6)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folderType", "products");
        fd.append("entityId", product.slug);
        if (replaceImage?.cloudinary_public_id) {
          fd.append("replacePublicId", replaceImage.cloudinary_public_id);
        }

        const upRes = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const upData = await upRes.json();
        if (!upRes.ok) throw new Error(upData.error || "Upload failed");

        if (replaceImage) {
          const patchRes = await fetch(`/api/admin/products/${product.id}/images`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "update",
              imageId: replaceImage.id,
              url: upData.url,
              cloudinary_public_id: upData.publicId ?? null,
            }),
          });
          if (!patchRes.ok) throw new Error("Failed to update image row");
        } else {
          const addRes = await fetch(`/api/admin/products/${product.id}/images`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              url: upData.url,
              cloudinary_public_id: upData.publicId ?? null,
              image_type: "front",
              is_approved: true,
              source: upData.provider === "cloudinary" ? "cloudinary" : "brand",
              alt_text: name,
              sort_order: sortedImages.length,
              is_primary: sortedImages.length === 0,
            }),
          });
          if (!addRes.ok) {
            const errJson = await addRes.json();
            throw new Error(errJson.error || "Failed to save image row");
          }
        }
      }
      onFeedback(replaceImage ? "Image replaced cleanly." : "Gallery image added.");
      onUpdated();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setBusyImgId(null);
    }
  }

  async function setPrimary(imageId: string) {
    if (demoMode && onLocalProductUpdate) {
      onLocalProductUpdate({
        ...product,
        images: product.images.map((img) => ({
          ...img,
          is_primary: img.id === imageId,
        })),
      });
      onFeedback("Primary product image updated in Preview Mode.");
      return;
    }
    setBusyImgId(imageId);
    const res = await fetch(`/api/admin/products/${product.id}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_primary", imageId }),
    });
    setBusyImgId(null);
    if (res.ok) {
      onFeedback("Primary product image updated.");
      onUpdated();
    } else {
      const err = await res.json().catch(() => null);
      onFeedback(err?.error || "Could not update primary image.");
    }
  }

  async function updateImageMeta(
    imageId: string,
    updates: { image_type?: ProductImageType; alt_text?: string; is_approved?: boolean }
  ) {
    if (demoMode && onLocalProductUpdate) {
      onLocalProductUpdate({
        ...product,
        images: product.images.map((img) =>
          img.id === imageId ? { ...img, ...updates } : img
        ),
      });
      onFeedback("Image metadata saved in Preview Mode.");
      return;
    }
    const res = await fetch(`/api/admin/products/${product.id}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update", imageId, ...updates }),
    });
    if (res.ok) {
      onFeedback("Image metadata saved.");
      onUpdated();
    } else {
      const err = await res.json().catch(() => null);
      onFeedback(err?.error || "Could not save image metadata.");
    }
  }

  async function deleteImage(imageId: string) {
    if (demoMode && onLocalProductUpdate) {
      const next = product.images.filter((img) => img.id !== imageId);
      onLocalProductUpdate({
        ...product,
        images: next.map((img, i) => ({
          ...img,
          is_primary: next.some((n) => n.is_primary) ? img.is_primary : i === 0,
        })),
      });
      onFeedback("Image removed cleanly in Preview Mode.");
      return;
    }
    setBusyImgId(imageId);
    const res = await fetch(
      `/api/admin/products/${product.id}/images?imageId=${imageId}`,
      { method: "DELETE" }
    );
    setBusyImgId(null);
    if (res.ok) {
      onFeedback("Image removed cleanly.");
      onUpdated();
    } else {
      const err = await res.json().catch(() => null);
      onFeedback(err?.error || "Could not delete image.");
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0A0C]/75 p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-[#EAE1D5] border border-[#CE936D] shadow-2xl max-h-[92dvh] overflow-y-auto p-4 sm:p-8 space-y-6 text-[#0D0A0C]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CE936D]/60 pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#D44725]">
              Product &amp; Gallery Manager
            </p>
            <h3 className="font-serif text-2xl">{product.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "edit" ? "default" : "outline"}
              onClick={() => setMode("edit")}
            >
              Edit &amp; Gallery
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "preview" ? "default" : "outline"}
              onClick={() => setMode("preview")}
            >
              <Eye className="h-3.5 w-3.5 mr-1" /> Customer Preview
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:text-[#D44725] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {mode === "preview" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div className="space-y-3">
              <div
                onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
                onTouchEnd={(e) => {
                  if (touchStartX === null) return;
                  const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
                  if (Math.abs(dx) > 40) stepPreview(dx < 0 ? 1 : -1);
                  setTouchStartX(null);
                }}
                className="relative aspect-[3/4] w-full bg-[#E7CBB4]/40 border border-[#CE936D]/60 overflow-hidden"
              >
                {sortedImages[safePreviewIdx]?.url ? (
                  <SafeGalleryImage
                    src={sortedImages[safePreviewIdx].url}
                    alt={sortedImages[safePreviewIdx].alt_text || name}
                    preset="detail"
                    sizes="(max-width: 768px) 100vw, 480px"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[#39303C]/65">
                    No Primary Image Set
                  </div>
                )}

                {sortedImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepPreview(-1)}
                      aria-label="Previous product photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepPreview(1)}
                      aria-label="Next product photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-[#EAE1D5]/90 text-[#0D0A0C] border border-[#CE936D]/70 hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#0D0A0C]/80 px-2.5 py-0.5 text-[10px] font-mono tracking-wider text-[#EAE1D5]">
                      {safePreviewIdx + 1} / {sortedImages.length}
                    </span>
                  </>
                )}
              </div>
              {sortedImages.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {sortedImages.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActivePreviewIdx(i)}
                      className={`relative block w-full aspect-[3/4] border overflow-hidden cursor-pointer ${
                        safePreviewIdx === i
                          ? "border-[#D44725]"
                          : "border-[#CE936D]/60 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <SafeGalleryImage
                        src={img.url}
                        alt={img.alt_text || name}
                        preset="thumb"
                        sizes="100px"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Badge variant={isActive ? "success" : "danger"}>
                  {isActive ? "Published" : "Draft / Inactive"}
                </Badge>
                {isFeatured && <Badge variant="bronze">Featured</Badge>}
                {isBestSeller && <Badge>Best Seller</Badge>}
              </div>
              <h4 className="font-serif text-3xl">{name}</h4>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-medium">
                  {formatINR(Number(basePrice))}
                </span>
                {comparePrice && Number(comparePrice) > Number(basePrice) && (
                  <span className="text-sm text-[#39303C]/70 line-through">
                    {formatINR(Number(comparePrice))}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#39303C] leading-relaxed">
                {description}
              </p>
              <p className="text-xs font-mono text-[#39303C]/70">
                SKU: {sku || product.variants[0]?.sku || "N/A"} &middot; Brand:{" "}
                {brand}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={saveMetadata} className="lg:col-span-5 space-y-3 text-xs">
              <h4 className="font-serif text-xl">Product Details</h4>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product Name"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Product SKU"
                />
                <Input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Brand"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-11 border border-[#CE936D]/70 bg-white px-2 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  placeholder="Selling Price"
                  required
                />
                <Input
                  type="number"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  placeholder="MRP / Original"
                />
              </div>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-[#CE936D]/70 bg-white p-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#D44725]"
                  />
                  <span>Published (Active)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#D44725]"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="accent-[#D44725]"
                  />
                  <span>New Arrival</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                    className="accent-[#D44725]"
                  />
                  <span>Best Seller</span>
                </label>
              </div>
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Saving..." : "Save Product Changes"}
              </Button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-serif text-xl">
                  Gallery ({sortedImages.length}/6)
                </h4>
                <label className="inline-flex items-center gap-1.5 bg-[#D44725] text-[#EAE1D5] px-3 py-2 text-[10px] uppercase tracking-wider cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {busyImgId === "new" ? "Uploading..." : "Add Photos"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    disabled={sortedImages.length >= 6 || busyImgId !== null}
                    onChange={(e) => uploadGalleryImages(e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sortedImages.map((img) => (
                  <div
                    key={img.id}
                    className={`border bg-white p-3 space-y-2 text-xs ${
                      img.is_primary ? "border-[#D44725]" : "border-[#CE936D]/60"
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className="relative h-24 w-20 shrink-0 bg-[#E7CBB4]/40 border border-[#CE936D]/60 overflow-hidden">
                        <SafeGalleryImage
                          src={img.url}
                          alt={img.alt_text || name}
                          preset="thumb"
                          sizes="80px"
                        />
                      </div>
                      <div className="flex-1 space-y-1.5 min-w-0">
                        <select
                          defaultValue={img.image_type ?? "front"}
                          onChange={(e) =>
                            updateImageMeta(img.id, {
                              image_type: e.target.value as ProductImageType,
                            })
                          }
                          className="w-full h-8 border border-[#CE936D]/70 bg-white px-2 text-[11px]"
                        >
                          {IMAGE_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          defaultValue={img.alt_text || ""}
                          onBlur={(e) =>
                            updateImageMeta(img.id, {
                              alt_text: e.target.value,
                            })
                          }
                          placeholder="Alt text..."
                          className="w-full h-8 border border-[#CE936D]/70 bg-white px-2 text-[11px]"
                        />
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          <button
                            type="button"
                            disabled={img.is_primary || busyImgId !== null}
                            onClick={() => setPrimary(img.id)}
                            className={`px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                              img.is_primary
                                ? "bg-[#D44725] text-[#EAE1D5]"
                                : "border border-[#CE936D]/70"
                            }`}
                          >
                            {img.is_primary ? "Primary" : "Set Primary"}
                          </button>
                          <label className="border border-[#CE936D]/70 px-2 py-0.5 text-[10px] uppercase cursor-pointer">
                            Replace
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              onChange={(e) =>
                                uploadGalleryImages(e.target.files, img)
                              }
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={busyImgId !== null}
                            onClick={() => deleteImage(img.id)}
                            className="border border-red-200 px-2 py-0.5 text-[10px] uppercase text-red-700 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
