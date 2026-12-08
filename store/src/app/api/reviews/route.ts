import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SAMPLE_REVIEWS } from "@/lib/catalog/nova-collections";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { isBlockedCustomer } from "@/lib/auth/customers";
import { hasSupabaseAdminEnv, hasSupabaseEnv, isPreviewAllowed } from "@/lib/utils";

// Public review fields (never the reviewer's email or account id)
const PUBLIC_REVIEW_COLUMNS =
  "id, product_id, reviewer_name, rating, title, comment, fit_feedback, is_verified_purchase, is_approved, helpful_count, created_at";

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

  // Sample reviews exist only for local preview without a database
  if (!hasSupabaseAdminEnv()) {
    const samples = isPreviewAllowed()
      ? SAMPLE_REVIEWS.filter((r) => !productId || r.product_id === productId)
      : [];
    return NextResponse.json({ reviews: samples, mode: "local" });
  }

  try {
    const admin = createSupabaseAdminClient();
    let query = admin
      .from("reviews")
      .select(PUBLIC_REVIEW_COLUMNS)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(30);

    if (productId) {
      query = query.eq("product_id", productId);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ reviews: [], mode: "supabase" });
    }
    return NextResponse.json({ reviews: data ?? [], mode: "supabase" });
  } catch {
    return NextResponse.json({ reviews: [], mode: "supabase" });
  }
}

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`review:${getClientIp(request)}`, 10, 60_000);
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

    if (!hasSupabaseAdminEnv() || !hasSupabaseEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json(
          { error: "Reviews are unavailable right now." },
          { status: 503 }
        );
      }
      // Local preview only: echo the review back without saving it
      return NextResponse.json(
        {
          review: {
            id: `rev-${Date.now()}`,
            product_id: parsed.data.productId,
            reviewer_name: parsed.data.reviewerName,
            rating: parsed.data.rating,
            title: parsed.data.title || "Client Review",
            comment: parsed.data.comment,
            fit_feedback: parsed.data.fitFeedback,
            is_verified_purchase: false,
            is_approved: true,
            helpful_count: 0,
            created_at: new Date().toISOString(),
          },
          saved: "local",
        },
        { status: 201 }
      );
    }

    // Only signed-in customers who received this product can review it.
    // This keeps every review on the site real ("Verified Purchase").
    const supabase = await createSupabaseServerClient();
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to write a review." },
        { status: 401 }
      );
    }

    const admin = createSupabaseAdminClient();

    if (await isBlockedCustomer(admin, { userId: user.id, email: user.email ?? "" })) {
      return NextResponse.json(
        { error: "This account can't post reviews." },
        { status: 403 }
      );
    }

    const { data: deliveredOrders } = await admin
      .from("orders")
      .select("id")
      .eq("user_id", user.id)
      .eq("order_status", "delivered");

    const deliveredOrderIds = (deliveredOrders ?? []).map((o) => o.id);
    let boughtIt = false;
    if (deliveredOrderIds.length > 0) {
      const { data: purchasedItems } = await admin
        .from("order_items")
        .select("id")
        .eq("product_id", parsed.data.productId)
        .in("order_id", deliveredOrderIds)
        .limit(1);
      boughtIt = (purchasedItems ?? []).length > 0;
    }

    if (!boughtIt) {
      return NextResponse.json(
        { error: "Only customers who received this item can review it." },
        { status: 403 }
      );
    }

    const { data: existingReview } = await admin
      .from("reviews")
      .select("id")
      .eq("product_id", parsed.data.productId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already reviewed this item." },
        { status: 409 }
      );
    }

    const { data, error } = await admin
      .from("reviews")
      .insert({
        product_id: parsed.data.productId,
        user_id: user.id,
        reviewer_name: parsed.data.reviewerName,
        rating: parsed.data.rating,
        title: parsed.data.title || "Client Review",
        comment: parsed.data.comment,
        fit_feedback: parsed.data.fitFeedback,
        is_verified_purchase: true,
        is_approved: true,
      })
      .select(PUBLIC_REVIEW_COLUMNS)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Unable to publish review right now." },
        { status: 500 }
      );
    }

    return NextResponse.json({ review: data, saved: "supabase" }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to publish review right now." },
      { status: 500 }
    );
  }
}
