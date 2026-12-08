import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv, hasSupabaseEnv } from "@/lib/utils";
import type { AppRole } from "@/types/database";

export interface AuthSessionContext {
  userId: string;
  email: string;
  roles: AppRole[];
  isAdmin: boolean;
}

export async function getAuthContext(): Promise<AuthSessionContext | null> {
  if (!hasSupabaseEnv()) return null;

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const reader = hasSupabaseAdminEnv()
      ? createSupabaseAdminClient()
      : supabase;

    const { data: roleRows } = await reader
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    const roles = (roleRows?.map((r) => r.role as AppRole) ?? ["customer"]);
    const isAdmin = roles.includes("admin") || roles.includes("super_admin");

    return {
      userId: user.id,
      email: user.email ?? "",
      roles,
      isAdmin,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthSessionContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/account?next=/account");
  }
  return ctx;
}

export async function requireAdmin(): Promise<AuthSessionContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/account");
  }
  if (!ctx.isAdmin) {
    redirect("/account?error=unauthorized");
  }
  return ctx;
}

export async function assertAdminApi(): Promise<
  { ok: true; ctx: AuthSessionContext } | { ok: false; status: number; error: string }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  if (!ctx.isAdmin) {
    return { ok: false, status: 403, error: "Administrator privileges required" };
  }
  return { ok: true, ctx };
}
