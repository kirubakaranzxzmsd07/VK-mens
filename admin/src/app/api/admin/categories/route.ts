import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { categoryAdminSchema } from "@/lib/validation/schemas";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { deleteCloudinaryAsset } from "@/lib/media/cloudinary-server";
import { isValidCloudinaryPublicId } from "@/lib/media/cloudinary-urls";

const categoryPatchSchema = categoryAdminSchema.partial().extend({
  id: z.string().uuid(),
  cloudinary_public_id: z.string().trim().max(300).nullable().optional(),
});

export async function POST(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const body = await request.json();
  const parsed = categoryAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category input" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("categories")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, category: data });
}

export async function PATCH(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = categoryPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category update" }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { id, ...updates } = parsed.data;
    const { data, error } = await admin
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, category: data });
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
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Category ID required" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: cat } = await admin
    .from("categories")
    .select("cloudinary_public_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await admin.from("categories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (
    cat?.cloudinary_public_id &&
    isValidCloudinaryPublicId(cat.cloudinary_public_id)
  ) {
    await deleteCloudinaryAsset(cat.cloudinary_public_id).catch(() => null);
  }

  return NextResponse.json({ ok: true });
}
