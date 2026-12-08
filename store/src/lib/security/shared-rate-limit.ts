import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { checkRateLimit, type RateLimitResult } from "@/lib/security/rate-limit";

/**
 * Rate limit that is shared by every server instance (the counter lives in
 * Supabase, see migration 006). On Vercel each instance has its own memory,
 * so the in-memory limiter alone is easy to get around.
 * Falls back to the in-memory limiter if Supabase isn't set up.
 */
export async function checkSharedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  if (hasSupabaseAdminEnv()) {
    try {
      const windowSeconds = Math.max(1, Math.round(windowMs / 1000));
      const { data, error } = await createSupabaseAdminClient().rpc("hit_rate_limit", {
        p_key: key,
        p_window_seconds: windowSeconds,
      });

      if (!error && typeof data === "number") {
        const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
        return {
          allowed: data <= maxRequests,
          remaining: Math.max(0, maxRequests - data),
          resetAt: windowStart + windowMs,
        };
      }
    } catch {
      // Use the in-memory limiter below
    }
  }

  return checkRateLimit(key, maxRequests, windowMs);
}
