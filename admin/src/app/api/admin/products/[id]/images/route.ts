import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { deleteCloudinaryAsset } from "@/lib/media/cloudinary-server";
import { isValidCloudinaryPublicId } from "@/lib/media/cloudinary-urls";
import {
  productImageInputSchema,
  productImageTypeSchema,
} from "@/lib/validation/schemas";

const patchImageBodySchema = z.object({
  action: z.enum(["set_primary", "reorder", "update"]).default("update"),
  imageId: z.string().uuid().optional(),
  orderedIds: z.array(z.string().uuid()).min(1).max(6).optional(),
  url: z.string().trim().min(1).optional(),
  cloudinary_public_id: z.string().trim().max(300).nullable().optional(),
  image_type: productImageTypeSchema.optional(),
  alt_text: z.string().trim().max(240).nullable().optional(),
  colour: z.string().trim().max(60).nullable().optional(),
  is_approved: z.boolean().optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const { id: productId } = await context.params;
  try {
    const body = await request.json();
    const parsed = productImageInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid image metadata", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: existingImages } = await admin
      .from("product_images")
      .select("id, is_primary, sort_order")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true });

    if ((existingImages?.length ?? 0) >= 6) {
      return NextResponse.json(
        { error: "Maximum 6 gallery images allowed per product." },
        { status: 400 }
      );
    }

    const shouldBePrimary =
      parsed.data.is_primary || (existingImages?.length ?? 0) === 0;

    if (shouldBePrimary) {
      await admin
        .from("product_images")
        .update({ is_primary: false })
        .eq("product_id", productId)
        .eq("is_primary", true);
    }

    const { data: inserted, error } = await admin
      .from("product_images")
      .insert({
        product_id: productId,
        url: parsed.data.url,
        cloudinary_public_id: parsed.data.cloudinary_public_id ?? null,
        image_type: parsed.data.image_type,
        is_approved: parsed.data.is_approved,
        source: parsed.data.source,
        alt_text: parsed.data.alt_text ?? null,
        colour: parsed.data.colour ?? null,
        sort_order: shouldBePrimary ? 0 : (existingImages?.length ?? 0),
        is_primary: shouldBePrimary,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, image: inserted });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const { id: productId } = await context.params;
  try {
    const body = await request.json();
    const parsed = patchImageBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid image update payload" }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();

    if (parsed.data.action === "set_primary" && parsed.data.imageId) {
      await admin
        .from("product_images")
        .update({ is_primary: false })
        .eq("product_id", productId)
        .eq("is_primary", true);

      const { data, error } = await admin
        .from("product_images")
        .update({ is_primary: true, sort_order: 0 })
        .eq("id", parsed.data.imageId)
        .eq("product_id", productId)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, image: data });
    }

    if (parsed.data.action === "reorder" && parsed.data.orderedIds) {
      for (let i = 0; i < parsed.data.orderedIds.length; i++) {
        await admin
          .from("product_images")
          .update({ sort_order: i })
          .eq("id", parsed.data.orderedIds[i])
          .eq("product_id", productId);
      }
      return NextResponse.json({ ok: true });
    }

    if (!parsed.data.imageId) {
      return NextResponse.json({ error: "imageId required" }, { status: 400 });
    }

    const { data: oldImage } = await admin
      .from("product_images")
      .select("id, cloudinary_public_id")
      .eq("id", parsed.data.imageId)
      .eq("product_id", productId)
      .maybeSingle();

    if (!oldImage) {
      return NextResponse.json({ error: "Product image not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.url !== undefined) updates.url = parsed.data.url;
    if (parsed.data.cloudinary_public_id !== undefined) {
      updates.cloudinary_public_id = parsed.data.cloudinary_public_id;
    }
    if (parsed.data.image_type !== undefined) updates.image_type = parsed.data.image_type;
    if (parsed.data.alt_text !== undefined) updates.alt_text = parsed.data.alt_text;
    if (parsed.data.colour !== undefined) updates.colour = parsed.data.colour;
    if (parsed.data.is_approved !== undefined) updates.is_approved = parsed.data.is_approved;

    const { data: updated, error } = await admin
      .from("product_images")
      .update(updates)
      .eq("id", parsed.data.imageId)
      .eq("product_id", productId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // If image was replaced with a different Cloudinary asset, remove old owned asset safely
    if (
      oldImage.cloudinary_public_id &&
      parsed.data.cloudinary_public_id &&
      oldImage.cloudinary_public_id !== parsed.data.cloudinary_public_id &&
      isValidCloudinaryPublicId(oldImage.cloudinary_public_id)
    ) {
      await deleteCloudinaryAsset(oldImage.cloudinary_public_id).catch(() => null);
    }

    return NextResponse.json({ ok: true, image: updated });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const { id: productId } = await context.params;
  const imageId = request.nextUrl.searchParams.get("imageId");
  if (!imageId) {
    return NextResponse.json({ error: "imageId required" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: target } = await admin
    .from("product_images")
    .select("*")
    .eq("id", imageId)
    .eq("product_id", productId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Product image not found" }, { status: 404 });
  }

  const { error } = await admin
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", productId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (
    target.cloudinary_public_id &&
    isValidCloudinaryPublicId(target.cloudinary_public_id)
  ) {
    await deleteCloudinaryAsset(target.cloudinary_public_id).catch(() => null);
  }

  // Promote next remaining image if deleted image was primary
  if (target.is_primary) {
    const { data: nextImg } = await admin
      .from("product_images")
      .select("id")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextImg) {
      await admin
        .from("product_images")
        .update({ is_primary: true, sort_order: 0 })
        .eq("id", nextImg.id);
    }
  }

  return NextResponse.json({ ok: true });
}
