import { NextResponse, type NextRequest } from "next/server";
import { assertAdminApi } from "@/lib/auth/admin";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import {
  buildPixabayCacheKey,
  getFromPixabayMemoryCache,
  hasPixabayConfig,
  normalizePixabayHit,
  PIXABAY_CACHE_TTL_MS,
  setInPixabayMemoryCache,
  type PixabaySearchResponse,
} from "@/lib/media/pixabay";

export async function GET(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`admin-pixabay:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Pixabay search rate limit reached. Try again shortly." },
      { status: 429 }
    );
  }

  const rawQuery = request.nextUrl.searchParams.get("q")?.trim() || "men fashion";
  const page = Math.max(
    1,
    Math.min(25, Number(request.nextUrl.searchParams.get("page") || "1"))
  );
  const perPage = Math.max(
    6,
    Math.min(30, Number(request.nextUrl.searchParams.get("perPage") || "12"))
  );
  const rawOrientation = request.nextUrl.searchParams.get("orientation");
  const orientation: "all" | "vertical" | "horizontal" =
    rawOrientation === "vertical" || rawOrientation === "horizontal"
      ? rawOrientation
      : "all";

  if (!hasPixabayConfig()) {
    return NextResponse.json({
      configured: false,
      cached: false,
      totalHits: 0,
      page,
      perPage,
      query: rawQuery,
      orientation,
      hits: [],
      warning:
        "PIXABAY_API_KEY is not configured in .env.local. Add a free Pixabay API key to search curated stock fashion imagery.",
    } satisfies PixabaySearchResponse);
  }

  const cacheKey = buildPixabayCacheKey(rawQuery, page, perPage, orientation);

  // 1. Check 24h in-memory cache
  const memHit = getFromPixabayMemoryCache(cacheKey);
  if (memHit) {
    return NextResponse.json(memHit);
  }

  // 2. Check Supabase 24h cache table if DB is connected
  if (hasSupabaseAdminEnv()) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: cachedRow } = await admin
        .from("image_discovery_cache")
        .select("payload, expires_at")
        .eq("cache_key", cacheKey)
        .maybeSingle();

      if (
        cachedRow &&
        new Date(cachedRow.expires_at).getTime() > Date.now() &&
        cachedRow.payload
      ) {
        const parsedPayload = cachedRow.payload as Omit<
          PixabaySearchResponse,
          "cached"
        >;
        setInPixabayMemoryCache(cacheKey, parsedPayload);
        return NextResponse.json({ ...parsedPayload, cached: true });
      }
    } catch {
      // Cache table may not exist prior to migration 004; proceed gracefully
    }
  }

  // 3. Query live Pixabay REST API (server-side key only)
  try {
    const apiKey = process.env.PIXABAY_API_KEY!.trim();
    const qs = new URLSearchParams({
      key: apiKey,
      q: rawQuery,
      image_type: "photo",
      category: "fashion",
      orientation,
      safesearch: "true",
      page: String(page),
      per_page: String(perPage),
    });

    const upstream = await fetch(`https://pixabay.com/api/?${qs.toString()}`, {
      next: { revalidate: 0 },
    });

    if (upstream.status === 429) {
      return NextResponse.json(
        { error: "Pixabay upstream rate limit exceeded. Please try again later." },
        { status: 429 }
      );
    }

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Pixabay API error (${upstream.status}).` },
        { status: 502 }
      );
    }

    const rawData = (await upstream.json()) as {
      totalHits?: number;
      hits?: Array<Parameters<typeof normalizePixabayHit>[0]>;
    };

    const hits = (rawData.hits ?? []).map(normalizePixabayHit);
    const resultPayload: Omit<PixabaySearchResponse, "cached"> = {
      configured: true,
      totalHits: rawData.totalHits ?? hits.length,
      page,
      perPage,
      query: rawQuery,
      orientation,
      hits,
    };

    setInPixabayMemoryCache(cacheKey, resultPayload);

    if (hasSupabaseAdminEnv()) {
      try {
        const admin = createSupabaseAdminClient();
        await admin.from("image_discovery_cache").upsert({
          cache_key: cacheKey,
          provider: "pixabay",
          payload: resultPayload,
          expires_at: new Date(Date.now() + PIXABAY_CACHE_TTL_MS).toISOString(),
        });
      } catch {
        // Non-fatal if cache table is absent before migration
      }
    }

    return NextResponse.json({ ...resultPayload, cached: false });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to query Pixabay discovery API",
      },
      { status: 500 }
    );
  }
}
