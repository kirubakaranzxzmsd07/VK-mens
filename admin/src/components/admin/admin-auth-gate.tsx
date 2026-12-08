"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AdminAuthGateProps {
  supabaseReady: boolean;
  serviceKeyReady: boolean;
  signedInEmail: string | null;
  isAdmin: boolean;
}

export function AdminAuthGate({
  supabaseReady,
  serviceKeyReady,
  signedInEmail,
  isAdmin,
}: AdminAuthGateProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseReady) return;
    setBusy(true);
    setErrorMsg("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Administrator sign-in failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabaseReady) return;
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8 text-[#0D0A0C]">
      <div className="border-b border-[#CE936D]/50 pb-6 space-y-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Protected Operations Console
        </p>
        <h1 className="font-serif text-4xl font-normal">
          VK FOR MEN — Atelier Admin
        </h1>
        <p className="text-sm text-[#39303C]">
          Role-based server authentication is enforced for all catalogue,
          inventory, order, payment, and Shiprocket operations.
        </p>
      </div>

      {/* Setup help. Only shown while keys are missing, so never on the live site */}
      {(!supabaseReady || !serviceKeyReady) && (
        <div className="bg-[#E7CBB4]/45 border border-[#CE936D]/60 p-6 space-y-4">
          <h2 className="font-serif text-xl">Environment Readiness</h2>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              {supabaseReady ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-700" />
              )}
              <span>
                <code>NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>:{" "}
                <strong>{supabaseReady ? "Configured" : "Missing in .env.local"}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              {serviceKeyReady ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-700" />
              )}
              <span>
                <code>SUPABASE_SERVICE_ROLE_KEY</code>:{" "}
                <strong>{serviceKeyReady ? "Configured" : "Missing in .env.local"}</strong>
              </span>
            </div>
          </div>

          <div className="bg-[#EAE1D5] border border-[#CE936D]/60 p-4 text-xs text-[#39303C] space-y-2">
            <p className="font-medium text-[#0D0A0C]">
              Steps to unlock the live Admin Dashboard:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Copy <code>.env.example</code> to <code>.env.local</code> and add
                your Supabase project URL, Anon Key, and Service Role Key.
              </li>
              <li>
                Run <code>supabase/migrations/001_initial_schema.sql</code>,{" "}
                <code>002_rls_and_functions.sql</code>,{" "}
                <code>003_seed_editorial_catalog.sql</code>,{" "}
                <code>004_cloudinary_gallery_schema.sql</code>,{" "}
                <code>005_nova_ecosystem_extensions.sql</code> and{" "}
                <code>006_security_and_data_fixes.sql</code> in Supabase SQL Editor.
              </li>
              <li>
                Sign up at{" "}
                <a
                  href={`${
                    process.env.NEXT_PUBLIC_STORE_URL ||
                    (process.env.NEXT_PUBLIC_SERVICES_UNIFIED
                      ? ""
                      : "http://localhost:3000")
                  }/account`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-[#D44725]"
                >
                  /account
                </a>
                ,
                promote your user to <code>admin</code> in{" "}
                <code>public.user_roles</code>, and restart <code>npm run dev</code>.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* Sign-in / Role Guard */}
      {supabaseReady && serviceKeyReady && !signedInEmail && (
        <form
          onSubmit={handleLogin}
          className="bg-[#EAE1D5] border border-[#CE936D]/60 p-8 space-y-5 max-w-md"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#D44725]" />
            <h2 className="font-serif text-2xl">Administrator Sign In</h2>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
              Admin Email
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@vkformen.in"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
              Password
            </label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Verifying..." : "Enter Admin Dashboard"}
          </Button>
        </form>
      )}

      {supabaseReady && serviceKeyReady && signedInEmail && !isAdmin && (
        <div className="bg-[#EAE1D5] border border-red-300 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-red-800">
            <ShieldAlert className="h-5 w-5" />
            <h2 className="font-serif text-xl">
              Administrator Privileges Required
            </h2>
          </div>
          <p className="text-[#39303C]">
            You are signed in as <strong>{signedInEmail}</strong>, which currently
            only has the <code>customer</code> role. Grant administrator access in
            your Supabase SQL Editor:
          </p>
          <pre className="bg-[#0D0A0C] text-[#EAE1D5] p-4 overflow-x-auto font-mono text-[11px]">
{`insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from public.profiles
where email = '${signedInEmail}'
on conflict (user_id, role) do nothing;`}
          </pre>
          <div className="flex gap-3">
            <Button variant="outline" size="sm" onClick={() => router.refresh()}>
              Re-check Permissions
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
