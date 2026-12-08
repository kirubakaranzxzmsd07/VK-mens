import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SAMPLE_REVIEWS } from "@/lib/catalog/nova-collections";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { hasSupabaseAdminEnv, hasSupabaseEnv } from "@/lib/utils";

const reviewSchema = z.object({
  productId: z.string().trim().min(3).max(80),
  reviewerName: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120).optional().or(z.literal("")),
  comment: z.string().trim().min(6).max(1000),
  fitFeedback: z
    .enum(["runs_small", "true_to_size", "runs_large"])
    .default("true_to_size"),
});

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId") || "";
  const fallbackForProduct = SAMPLE_REVIEWS.filter(
    (r) => !productId || r.product_id === productId
  );

  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ reviews: fallbackForProduct, mode: "local" });
  }

  try {
    const admin = createSupabaseAdminClient();
    let query = admin
      .from("reviews")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(30);

    if (productId) {
      query = query.eq("product_id", productId);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return NextResponse.json({ reviews: fallbackForProduct, mode: "fallback" });
    }
    return NextResponse.json({ reviews: data, mode: "supabase" });
  } catch {
    return NextResponse.json({ reviews: fallbackForProduct, mode: "fallback" });
  }
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`review:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many review submissions. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    const reviewPayload = {
      id: `rev-${Date.now()}`,
      product_id: parsed.data.productId,
      reviewer_name: parsed.data.reviewerName,
      rating: parsed.data.rating,
      title: parsed.data.title || "Verified Client Review",
      comment: parsed.data.comment,
      fit_feedback: parsed.data.fitFeedback,
      is_verified_purchase: false,
      is_approved: true,
      helpful_count: 0,
      created_at: new Date().toISOString(),
    };

    if (!hasSupabaseAdminEnv()) {
      return NextResponse.json(
        { review: reviewPayload, saved: "local" },
        { status: 201 }
      );
    }

    let userId: string | null = null;
    if (hasSupabaseEnv()) {
      try {
        const supabase = await createSupabaseServerClient();
        const { data } = await supabase.auth.getUser();
        userId = data.user?.id ?? null;
      } catch {
        userId = null;
      }
    }

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("reviews")
      .insert({
        product_id: parsed.data.productId,
        user_id: userId,
        reviewer_name: parsed.data.reviewerName,
        rating: parsed.data.rating,
        title: parsed.data.title || "Verified Client Review",
        comment: parsed.data.comment,
        fit_feedback: parsed.data.fitFeedback,
        is_verified_purchase: Boolean(userId),
        is_approved: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { review: reviewPayload, saved: "local" },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { review: data, saved: "supabase" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to publish review right now." },
      { status: 500 }
    );
  }
}
