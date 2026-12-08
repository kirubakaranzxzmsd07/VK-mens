import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";

const bannerSchema = z.object({
  kind: z.literal("banner"),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(300).nullable().optional(),
  eyebrow: z.string().trim().max(80).nullable().optional(),
  cta_label: z.string().trim().min(1).max(60).default("Explore"),
  cta_href: z.string().trim().min(1).max(200).default("/shop"),
  image_url: z.string().trim().min(1),
  placement: z.enum(["hero", "campaign", "announcement"]).default("hero"),
  sort_order: z.number().int().default(1),
});

const lookbookSchema = z.object({
  kind: z.literal("lookbook"),
  title: z.string().trim().min(2).max(160),
  season: z.string().trim().min(2).max(80).default("Collection 01"),
  caption: z.string().trim().max(400).nullable().optional(),
  image_url: z.string().trim().min(1),
  sort_order: z.number().int().default(1),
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
  const admin = createSupabaseAdminClient();

  if (body.kind === "banner") {
    const parsed = bannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid banner payload" }, { status: 400 });
    }
    const { kind: _k, ...fields } = parsed.data;
    void _k;
    const { data, error } = await admin
      .from("homepage_banners")
      .insert(fields)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, banner: data });
  }

  if (body.kind === "lookbook") {
    const parsed = lookbookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid lookbook payload" }, { status: 400 });
    }
    const { kind: _k, ...fields } = parsed.data;
    void _k;
    const { data, error } = await admin
      .from("lookbook_entries")
      .insert(fields)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, lookbook: data });
  }

  return NextResponse.json({ error: "Unknown CMS resource kind" }, { status: 400 });
}

export async function DELETE(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const kind = request.nextUrl.searchParams.get("kind");
  const id = request.nextUrl.searchParams.get("id");
  if (!kind || !id) {
    return NextResponse.json({ error: "Missing kind or id" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const table = kind === "banner" ? "homepage_banners" : "lookbook_entries";
  await admin.from(table).delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
