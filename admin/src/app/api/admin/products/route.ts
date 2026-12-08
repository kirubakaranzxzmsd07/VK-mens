import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { productAdminSchema } from "@/lib/validation/schemas";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { deleteCloudinaryAsset } from "@/lib/media/cloudinary-server";
import { isValidCloudinaryPublicId } from "@/lib/media/cloudinary-urls";

const productPatchSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(2).max(160).optional(),
  sku: z.string().trim().min(2).max(64).nullable().optional(),
  brand: z.string().trim().min(2).max(80).optional(),
  category_id: z.string().uuid().nullable().optional(),
  subtitle: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(5000).optional(),
  fabric_care: z.string().trim().max(1000).nullable().optional(),
  fit_notes: z.string().trim().max(500).nullable().optional(),
  base_price: z.number().nonnegative().optional(),
  compare_at_price: z.number().nonnegative().nullable().optional(),
  discount_percentage: z.number().int().min(0).max(95).optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  is_best_seller: z.boolean().optional(),
  video_url: z.string().trim().max(500).nullable().optional(),
  collection_tags: z.array(z.string().trim().max(60)).optional(),
  fit_type: z.string().trim().max(60).nullable().optional(),
});

export async function POST(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Supabase service key missing" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = productAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation error", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { image_url, images, variants, ...productFields } = parsed.data;

    // Auto-calculate discount_percentage if compare_at_price exceeds base_price
    const computedDiscount =
      productFields.compare_at_price &&
      productFields.compare_at_price > productFields.base_price
        ? Math.round(
            ((productFields.compare_at_price - productFields.base_price) /
              productFields.compare_at_price) *
              100
          )
        : productFields.discount_percentage;

    const { data: product, error } = await admin
      .from("products")
      .insert({
        ...productFields,
        discount_percentage: computedDiscount,
        is_sample_catalog: false,
      })
      .select("*")
      .single();

    if (error || !product) {
      return NextResponse.json(
        { error: error?.message || "Failed to create product" },
        { status: 400 }
      );
    }

    const normalizedImages =
      images && images.length > 0
        ? images.slice(0, 6)
        : image_url
          ? [
              {
                url: image_url,
                cloudinary_public_id: null,
                image_type: "front" as const,
                is_approved: true,
                source: "brand" as const,
                alt_text: product.name,
                colour: null,
                sort_order: 0,
                is_primary: true,
              },
            ]
          : [];

    // If any part fails, remove the half-made product so nothing broken is left
    // behind (images, sizes and stock are deleted with it).
    const undoProduct = async (message: string) => {
      await admin.from("products").delete().eq("id", product.id);
      return NextResponse.json({ error: message }, { status: 400 });
    };

    if (normalizedImages.length > 0) {
      const hasPrimary = normalizedImages.some((i) => i.is_primary);
      const { error: imagesError } = await admin.from("product_images").insert(
        normalizedImages.map((img, idx) => ({
          product_id: product.id,
          url: img.url,
          cloudinary_public_id: img.cloudinary_public_id ?? null,
          image_type: img.image_type ?? "front",
          is_approved: img.is_approved ?? true,
          source: img.source ?? "brand",
          alt_text: img.alt_text || product.name,
          colour: img.colour ?? null,
          sort_order: idx,
          is_primary: hasPrimary ? img.is_primary : idx === 0,
        }))
      );
      if (imagesError) {
        return undoProduct(`Images could not be saved: ${imagesError.message}`);
      }
    }

    if (variants && variants.length > 0) {
      for (const v of variants) {
        const { data: createdVar, error: variantError } = await admin
          .from("product_variants")
          .insert({
            product_id: product.id,
            size: v.size,
            colour: v.colour,
            colour_hex: v.colour_hex,
            sku: v.sku,
            price: v.price,
            compare_at_price:
              v.compare_at_price ?? productFields.compare_at_price ?? null,
            weight_grams: v.weight_grams,
            is_available: v.quantity > 0,
          })
          .select("id")
          .single();

        if (variantError || !createdVar) {
          return undoProduct(
            `Size ${v.size} / ${v.colour} (SKU ${v.sku}) could not be saved: ${
              variantError?.message ?? "unknown error"
            }`
          );
        }

        const { error: stockError } = await admin.from("inventory").insert({
          variant_id: createdVar.id,
          quantity: v.quantity,
          low_stock_threshold: 4,
        });
        if (stockError) {
          return undoProduct(`Stock for SKU ${v.sku} could not be saved: ${stockError.message}`);
        }
      }

      // The price on product cards is the lowest size price (what checkout charges)
      const lowestPrice = Math.min(...variants.map((v) => v.price));
      if (lowestPrice !== product.base_price) {
        await admin.from("products").update({ base_price: lowestPrice }).eq("id", product.id);
      }
    }

    return NextResponse.json({ ok: true, product });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Supabase service key missing" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = productPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { id, ...updates } = parsed.data;
    const { data, error } = await admin
      .from("products")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Checkout charges the size (variant) price, so keep it in step with the product price
    const variantUpdate: { price?: number; compare_at_price?: number | null } = {};
    if (typeof updates.base_price === "number") {
      variantUpdate.price = updates.base_price;
    }
    if (updates.compare_at_price !== undefined) {
      variantUpdate.compare_at_price = updates.compare_at_price;
    }
    if (Object.keys(variantUpdate).length > 0) {
      await admin.from("product_variants").update(variantUpdate).eq("product_id", id);
    }

    return NextResponse.json({ ok: true, product: data });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Supabase service key missing" },
      { status: 503 }
    );
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Product ID required" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: imgs } = await admin
    .from("product_images")
    .select("cloudinary_public_id")
    .eq("product_id", id);

  const { error } = await admin.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Clean up owned Cloudinary assets safely
  for (const row of imgs ?? []) {
    if (
      row.cloudinary_public_id &&
      isValidCloudinaryPublicId(row.cloudinary_public_id)
    ) {
      await deleteCloudinaryAsset(row.cloudinary_public_id).catch(() => null);
    }
  }

  return NextResponse.json({ ok: true });
}
