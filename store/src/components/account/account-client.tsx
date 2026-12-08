"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  Check,
  Edit3,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useStore } from "@/context/store-context";
import { buildOrderTimeline } from "@/lib/orders/timeline";
import {
  getPreviewAddressesServerSnapshot,
  getPreviewAddressesSnapshot,
  getPreviewOrdersServerSnapshot,
  getPreviewOrdersSnapshot,
  getPreviewProfileServerSnapshot,
  getPreviewProfileSnapshot,
  getPreviewSessionServerSnapshot,
  getPreviewSessionSnapshot,
  loadClientPreviewProfile,
  saveClientPreviewAddresses,
  saveClientPreviewProfile,
  savePreviewSessionFlag,
  subscribePreviewStore,
  updateClientPreviewOrderStatus,
} from "@/lib/orders/preview-client";
import { formatINR } from "@/lib/utils";
import type { Address, Product } from "@/types/database";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/shop/product-card";

interface OrderRecord {
  id: string;
  order_number: string;
  created_at: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  items: Array<{
    id: string;
    product_name: string;
    variant_label: string;
    sku: string;
    quantity: number;
    line_total: number;
  }>;
  shipments: Array<{
    awb_code: string | null;
    courier_name: string | null;
    status: string;
    tracking_url: string | null;
    estimated_delivery: string | null;
  }>;
}

interface AccountClientProps {
  supabaseConfigured: boolean;
  initialTab?: "orders" | "profile" | "addresses" | "wishlist";
  nextPath?: string | null;
  authError?: string | null;
  user: { id: string; email: string; isAdmin: boolean } | null;
  profile: { full_name: string | null; phone: string | null } | null;
  initialAddresses: Address[];
  orders: OrderRecord[];
  allProducts: Product[];
}

export function AccountClient({
  supabaseConfigured,
  initialTab = "orders",
  nextPath = null,
  authError = null,
  user,
  profile,
  initialAddresses,
  orders,
  allProducts,
}: AccountClientProps) {
  const router = useRouter();
  const { wishlistIds } = useStore();
  const previewActive = useSyncExternalStore(
    subscribePreviewStore,
    getPreviewSessionSnapshot,
    getPreviewSessionServerSnapshot
  );
  const previewOrders = useSyncExternalStore(
    subscribePreviewStore,
    getPreviewOrdersSnapshot,
    getPreviewOrdersServerSnapshot
  );
  const previewProfile = useSyncExternalStore(
    subscribePreviewStore,
    getPreviewProfileSnapshot,
    getPreviewProfileServerSnapshot
  );
  const previewAddresses = useSyncExternalStore(
    subscribePreviewStore,
    getPreviewAddressesSnapshot,
    getPreviewAddressesServerSnapshot
  );
  const previewSession = !supabaseConfigured && !user && previewActive;

  const [tab, setTab] = useState<"orders" | "profile" | "addresses" | "wishlist">(
    initialTab
  );

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register" | "reset">(
    "login"
  );
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authMsg, setAuthMsg] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Profile & password state (override values while user types when in preview mode)
  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const fullName = fullNameDraft ?? (previewSession ? previewProfile.full_name : (profile?.full_name ?? ""));
  const phone = phoneDraft ?? (previewSession ? previewProfile.phone : (profile?.phone ?? ""));
  const setFullName = (val: string) => setFullNameDraft(val);
  const setPhone = (val: string) => setPhoneDraft(val);
  const [profileMsg, setProfileMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  // Orders & Addresses state
  const [liveAddresses, setLiveAddresses] = useState<Address[]>(initialAddresses);
  const ordersState: OrderRecord[] = previewSession ? previewOrders : orders;
  const addresses: Address[] = previewSession ? previewAddresses : liveAddresses;
  const setAddresses = (updater: Address[] | ((prev: Address[]) => Address[])) => {
    if (previewSession) {
      const next = typeof updater === "function" ? updater(previewAddresses) : updater;
      saveClientPreviewAddresses(next);
    } else {
      setLiveAddresses(updater);
    }
  };

  function activatePreviewPortal(customName?: string, customEmail?: string) {
    const baseProfile = loadClientPreviewProfile();
    const resolvedProfile = {
      email: customEmail?.trim() || baseProfile.email,
      full_name: customName?.trim() || baseProfile.full_name,
      phone: baseProfile.phone,
    };
    saveClientPreviewProfile(resolvedProfile);
    savePreviewSessionFlag(true);
    setFullNameDraft(null);
    setPhoneDraft(null);
  }

  const effectiveUser =
    user ??
    (previewSession
      ? {
          id: "preview-user",
          email: previewProfile.email,
          isAdmin: true,
        }
      : null);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    full_name: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
  });
  const [addrMsg, setAddrMsg] = useState("");

  // Cancel Order modal state
  const [cancelOrder, setCancelOrder] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState("Ordered wrong size / colour");
  const [cancelMsg, setCancelMsg] = useState("");

  // Return / Report request state
  const [returnOrder, setReturnOrder] = useState<OrderRecord | null>(null);
  const [returnType, setReturnType] = useState<"return" | "exchange" | "issue_report">("exchange");
  const [returnReason, setReturnReason] = useState("");
  const [returnDetails, setReturnDetails] = useState("");
  const [returnMsg, setReturnMsg] = useState("");

  const wishlistedProducts = allProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) {
      if (authMode === "reset") {
        setAuthMsg("Preview Mode: Use 'Enter Preview Client Portal' to manage profile & orders without database keys.");
        return;
      }
      activatePreviewPortal(
        authMode === "register" ? authFullName : undefined,
        authEmail
      );
      return;
    }
    setAuthBusy(true);
    setAuthMsg("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (authMode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
          router.push(nextPath);
        }
        router.refresh();
      } else if (authMode === "register") {
        const { error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
          options: { data: { full_name: authFullName } },
        });
        if (error) throw error;
        setAuthMsg(
          "Account created. Check your inbox if email confirmation is enabled, or sign in."
        );
        router.refresh();
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(authEmail, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (error) throw error;
        setAuthMsg("Password reset instructions sent to your email.");
      }
    } catch (err) {
      setAuthMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabaseConfigured) {
      savePreviewSessionFlag(false);
      setFullNameDraft(null);
      setPhoneDraft(null);
      return;
    }
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveUser) return;
    if (!supabaseConfigured) {
      const current = loadClientPreviewProfile();
      saveClientPreviewProfile({
        email: current.email,
        full_name: fullName,
        phone,
      });
      setProfileMsg("Profile updated in Preview Mode.");
      return;
    }
    setProfileMsg("Saving...");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone })
        .eq("id", effectiveUser.id);
      if (error) throw error;
      setProfileMsg("Profile updated.");
      router.refresh();
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Update failed.");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveUser || newPassword.length < 6) {
      setPasswordMsg("Password must be at least 6 characters.");
      return;
    }
    if (!supabaseConfigured) {
      setNewPassword("");
      setPasswordMsg("Preview Mode: Password changes activate once Supabase Auth is connected.");
      return;
    }
    setPasswordMsg("Updating password...");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword("");
      setPasswordMsg("Password updated securely.");
    } catch (err) {
      setPasswordMsg(
        err instanceof Error ? err.message : "Unable to update password."
      );
    }
  }

  function startEditingAddress(addr: Address) {
    setEditingAddressId(addr.id);
    setNewAddr({
      label: addr.label,
      full_name: addr.full_name,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || "",
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
    });
    setAddrMsg("");
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveUser) return;
    if (!supabaseConfigured) {
      let nextList: Address[];
      if (editingAddressId) {
        nextList = addresses.map((a) =>
          a.id === editingAddressId
            ? {
                ...a,
                ...newAddr,
                line2: newAddr.line2 || null,
              }
            : a
        );
        setEditingAddressId(null);
        setAddrMsg("Address updated in Preview Mode.");
      } else {
        const created: Address = {
          id: `preview-addr-${Date.now()}`,
          user_id: "preview-user",
          label: newAddr.label || "Home",
          full_name: newAddr.full_name,
          phone: newAddr.phone,
          line1: newAddr.line1,
          line2: newAddr.line2 || null,
          city: newAddr.city,
          state: newAddr.state,
          postal_code: newAddr.postal_code,
          country: "India",
          is_default: addresses.length === 0,
        };
        nextList = [created, ...addresses];
        setAddrMsg("Address saved in Preview Mode.");
      }
      setAddresses(nextList);
      saveClientPreviewAddresses(nextList);
      setNewAddr({
        label: "Home",
        full_name: fullName,
        phone,
        line1: "",
        line2: "",
        city: "",
        state: "",
        postal_code: "",
      });
      return;
    }
    setAddrMsg(editingAddressId ? "Updating address..." : "Saving address...");
    try {
      if (editingAddressId) {
        const res = await fetch("/api/account/addresses", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingAddressId,
            ...newAddr,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        setAddresses((prev) =>
          prev.map((a) => (a.id === editingAddressId ? data.address : a))
        );
        setEditingAddressId(null);
        setAddrMsg("Address updated.");
      } else {
        const res = await fetch("/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...newAddr,
            is_default: addresses.length === 0,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Save failed");
        setAddresses((prev) => [data.address, ...prev]);
        setAddrMsg("Address saved.");
      }

      setNewAddr({
        label: "Home",
        full_name: fullName,
        phone,
        line1: "",
        line2: "",
        city: "",
        state: "",
        postal_code: "",
      });
    } catch (err) {
      setAddrMsg(err instanceof Error ? err.message : "Failed to save address.");
    }
  }

  async function handleDeleteAddress(id: string) {
    if (!supabaseConfigured) {
      const next = addresses.filter((a) => a.id !== id);
      setAddresses(next);
      saveClientPreviewAddresses(next);
      setAddrMsg("Address removed from Preview Mode.");
      return;
    }
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function handleCancelOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelOrder) return;
    setCancelMsg("Cancelling order...");
    try {
      const res = await fetch("/api/account/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: cancelOrder.id,
          orderNumber: cancelOrder.order_number,
          reason: cancelReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to cancel");
      if (!supabaseConfigured) {
        updateClientPreviewOrderStatus(cancelOrder.id, "cancelled");
      }
      setCancelMsg("Order cancelled and logged for Atelier Admin.");
      setTimeout(() => {
        setCancelOrder(null);
        setCancelMsg("");
        if (supabaseConfigured) router.refresh();
      }, 1000);
    } catch (err) {
      setCancelMsg(err instanceof Error ? err.message : "Cancellation failed.");
    }
  }

  async function handleSubmitReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnOrder) return;
    setReturnMsg("Submitting...");
    try {
      const res = await fetch("/api/account/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: returnOrder.id,
          orderNumber: returnOrder.order_number,
          email: effectiveUser?.email || "client@vkformen.in",
          type: returnType,
          reason: returnReason,
          details: returnDetails,
          items: returnOrder.items.map((i) => ({
            sku: i.sku,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setReturnMsg("Submitted. Visible to our team in Atelier Admin.");
      setReturnReason("");
      setReturnDetails("");
      setTimeout(() => {
        setReturnOrder(null);
        setReturnMsg("");
      }, 1200);
    } catch (err) {
      setReturnMsg(err instanceof Error ? err.message : "Submission failed.");
    }
  }

  if (!effectiveUser) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-8 py-14 lg:py-20 space-y-16 text-[#0D0A0C]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-8 space-y-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] mb-1 font-medium">
                VK FOR MEN Client Portal
              </p>
              <h1 className="font-serif text-3xl font-normal">
                {authMode === "login"
                  ? "Client Sign In"
                  : authMode === "register"
                    ? "Create Client Account"
                    : "Reset Password"}
              </h1>
            </div>

            {authError === "unauthorized" && (
              <div className="border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                Administrator permissions are required for the requested console.
                Sign in with an authorized account or manage roles in Supabase.
              </div>
            )}

            {!supabaseConfigured && (
              <div className="border border-[#6B94B6] bg-[#6B94B6]/10 p-4 text-xs text-[#0D0A0C] space-y-3">
                <p>
                  Running in <strong>Local Preview Mode</strong> (Supabase is not configured in{" "}
                  <code>.env.local</code>). Open the full Client Portal below to explore Orders,
                  Profile, Saved Addresses, and Wishlist, or use{" "}
                  <Link href="/track-order" className="underline text-[#D44725]">
                    Track Order
                  </Link>.
                </p>
                <Button
                  type="button"
                  variant="bronze"
                  size="sm"
                  onClick={() => activatePreviewPortal()}
                >
                  Enter Preview Client Portal
                </Button>
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {authMode === "register" && (
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                    Full Name
                  </label>
                  <Input
                    required
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    placeholder="Vikramaditya Singh"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Email Address
                </label>
                <Input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="client@example.com"
                />
              </div>

              {authMode !== "reset" && (
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                    Password
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
              )}

              {authMsg && <p className="text-xs text-[#D44725]">{authMsg}</p>}

              <Button type="submit" size="lg" disabled={authBusy} className="w-full">
                {authBusy
                  ? "Authenticating..."
                  : authMode === "login"
                    ? "Sign In"
                    : authMode === "register"
                      ? "Create Account"
                      : "Send Reset Link"}
              </Button>
            </form>

            <div className="flex flex-wrap gap-4 text-xs text-[#39303C] pt-2 border-t border-[#CE936D]/50">
              {authMode !== "login" && (
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className="underline cursor-pointer hover:text-[#D44725]"
                >
                  Sign In
                </button>
              )}
              {authMode !== "register" && (
                <button
                  type="button"
                  onClick={() => setAuthMode("register")}
                  className="underline cursor-pointer hover:text-[#D44725]"
                >
                  Create Account
                </button>
              )}
              {authMode !== "reset" && (
                <button
                  type="button"
                  onClick={() => setAuthMode("reset")}
                  className="underline cursor-pointer hover:text-[#D44725]"
                >
                  Forgot Password?
                </button>
              )}
            </div>
          </div>

          {/* Local Wishlist Preview */}
          <div
            id="saved-wishlist-panel"
            className={`lg:col-span-6 space-y-5 ${
              initialTab === "wishlist"
                ? "border border-[#D44725] bg-[#EAE1D5] p-6"
                : ""
            }`}
          >
            <h2 className="font-serif text-2xl">
              Saved Wishlist ({wishlistedProducts.length})
            </h2>
            {wishlistedProducts.length === 0 ? (
              <p className="text-sm text-[#39303C]">
                Pieces you save with the heart icon appear here for quick access.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-5">
                {wishlistedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 lg:py-16 space-y-10 text-[#0D0A0C]">
      {/* Header */}
      <div className="border-b border-[#CE936D]/50 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] mb-1 font-medium">
            Client Account
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal">
            Welcome, {fullName || effectiveUser.email}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {effectiveUser.isAdmin && (
            <a
              href={
                process.env.NEXT_PUBLIC_ADMIN_URL ||
                (process.env.NEXT_PUBLIC_SERVICES_UNIFIED
                  ? "/admin"
                  : "http://localhost:3001")
              }
            >
              <Button variant="bronze" size="sm">
                <Shield className="h-3.5 w-3.5" />
                <span>Admin Dashboard</span>
              </Button>
            </a>
          )}
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-3.5 w-3.5" />
            <span>{supabaseConfigured ? "Sign Out" : "Exit Preview"}</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#CE936D]/50 pb-4">
        {[
          { key: "orders", label: "Orders & Tracking", icon: Package },
          { key: "profile", label: "Profile & Security", icon: User },
          { key: "addresses", label: "Saved Addresses", icon: MapPin },
          { key: "wishlist", label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer ${
              tab === key
                ? "bg-[#D44725] text-[#EAE1D5]"
                : "bg-[#E7CBB4]/45 text-[#0D0A0C] hover:bg-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="space-y-6">
          {ordersState.length === 0 ? (
            <div className="border border-[#CE936D]/60 bg-[#E7CBB4]/35 p-12 text-center space-y-4">
              <p className="font-serif text-2xl">No Orders Yet</p>
              <Link href="/shop" className={buttonStyles()}>
                Explore Collection
              </Link>
            </div>
          ) : (
            ordersState.map((order) => {
              const shipment = order.shipments?.[0];
              const stages = buildOrderTimeline(
                order.order_status,
                shipment?.status
              );
              const canCancel = [
                "pending_payment",
                "confirmed",
                "processing",
              ].includes(order.order_status);

              return (
                <div
                  key={order.id}
                  className="border border-[#CE936D]/60 bg-white p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CE936D]/40 pb-4">
                    <div>
                      <p className="font-mono text-sm font-semibold">
                        {order.order_number}
                      </p>
                      <p className="text-xs text-[#39303C]">
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="bronze">
                        Order: {order.order_status.replace("_", " ")}
                      </Badge>
                      <Badge variant="outline">
                        Payment: {order.payment_status}
                      </Badge>
                      <span className="font-serif text-xl ml-2">
                        {formatINR(Number(order.total_amount))}
                      </span>
                    </div>
                  </div>

                  {/* Visual Stage Timeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {stages.map((st, idx) => (
                      <div
                        key={st.key}
                        className={`border px-2.5 py-2 text-[10px] uppercase tracking-[0.12em] flex items-center gap-1.5 ${
                          st.active
                            ? "border-[#D44725] bg-[#D44725]/10 text-[#D44725] font-medium"
                            : st.completed
                            ? "border-[#6B94B6]/60 bg-[#6B94B6]/10 text-[#0D0A0C]"
                            : "border-[#CE936D]/40 bg-[#EAE1D5]/40 text-[#39303C]/50"
                        }`}
                      >
                        <Check
                          className={`h-3 w-3 shrink-0 ${
                            st.completed ? "opacity-100" : "opacity-20"
                          }`}
                        />
                        <span className="truncate">
                          {idx + 1}. {st.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>
                          {item.product_name} ({item.variant_label}) &times;{" "}
                          {item.quantity}
                        </span>
                        <span className="font-medium">
                          {formatINR(Number(item.line_total))}
                        </span>
                      </div>
                    ))}
                  </div>

                  {shipment && (
                    <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/50 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="uppercase tracking-wider text-[#39303C]">
                          Shipment:
                        </span>{" "}
                        <strong>{shipment.status}</strong>
                        {shipment.awb_code && (
                          <span className="ml-3 font-mono">
                            AWB: {shipment.awb_code} ({shipment.courier_name})
                          </span>
                        )}
                      </div>
                      {shipment.tracking_url && (
                        <a
                          href={shipment.tracking_url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline uppercase tracking-wider text-[#D44725] font-medium"
                        >
                          Live Track
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    {canCancel && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCancelOrder(order);
                          setCancelMsg("");
                        }}
                      >
                        <Ban className="h-3.5 w-3.5 text-[#D44725]" />
                        <span>Cancel Order</span>
                      </Button>
                    )}

                    {["delivered", "shipped"].includes(order.order_status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setReturnType("exchange");
                          setReturnOrder(order);
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Request Return / Exchange</span>
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setReturnType("issue_report");
                        setReturnOrder(order);
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-[#D44725]" />
                      <span>Report Issue</span>
                    </Button>
                  </div>
                </div>
              );
            })
          )}

          {cancelOrder && (
            <form
              onSubmit={handleCancelOrder}
              className="border border-[#D44725] bg-[#E7CBB4]/45 p-6 space-y-4 max-w-xl"
            >
              <h3 className="font-serif text-xl">
                Cancel Order {cancelOrder.order_number}
              </h3>
              <Input
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation"
              />
              {cancelMsg && (
                <p className="text-xs text-[#D44725] font-medium">{cancelMsg}</p>
              )}
              <div className="flex gap-3">
                <Button type="submit" size="sm">
                  Confirm Cancellation
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCancelOrder(null)}
                >
                  Close
                </Button>
              </div>
            </form>
          )}

          {returnOrder && (
            <form
              onSubmit={handleSubmitReturn}
              className="border border-[#0D0A0C] bg-[#E7CBB4]/45 p-6 space-y-4 max-w-xl"
            >
              <h3 className="font-serif text-xl">
                {returnType === "issue_report"
                  ? `Report Issue for ${returnOrder.order_number}`
                  : `Return / Exchange for ${returnOrder.order_number}`}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={returnType}
                  onChange={(e) =>
                    setReturnType(
                      e.target.value as "return" | "exchange" | "issue_report"
                    )
                  }
                  className="h-10 border border-[#CE936D] bg-white px-3 text-xs"
                >
                  <option value="exchange">Size Exchange</option>
                  <option value="return">Full Return</option>
                  <option value="issue_report">Report Order / Quality Issue</option>
                </select>
                <Input
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="Reason (e.g. Size 40 needed)"
                  className="h-10 text-xs"
                />
              </div>
              <textarea
                rows={3}
                value={returnDetails}
                onChange={(e) => setReturnDetails(e.target.value)}
                placeholder="Additional details for our concierge"
                className="w-full border border-[#CE936D] bg-white p-3 text-xs"
              />
              {returnMsg && (
                <p className="text-xs text-[#D44725] font-medium">{returnMsg}</p>
              )}
              <div className="flex gap-3">
                <Button type="submit" size="sm">
                  Submit Request
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReturnOrder(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Profile & Security Tab */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form
            onSubmit={handleSaveProfile}
            className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl">Personal Details</h2>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Email
              </label>
              <Input disabled value={effectiveUser.email} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Full Name
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Phone
              </label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            {profileMsg && (
              <p className="text-xs text-[#D44725]">{profileMsg}</p>
            )}
            <Button type="submit">Save Profile</Button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#D44725]" />
              <h2 className="font-serif text-2xl">Update Password</h2>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                New Password (min 6 characters)
              </label>
              <Input
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {passwordMsg && (
              <p className="text-xs text-[#D44725]">{passwordMsg}</p>
            )}
            <Button type="submit" variant="outline">
              Change Password
            </Button>
          </form>
        </div>
      )}

      {/* Addresses Tab */}
      {tab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-serif text-2xl">Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-[#39303C]">No saved addresses yet.</p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="border border-[#CE936D]/60 bg-white p-4 flex justify-between items-start gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="uppercase tracking-wider font-semibold">
                      {addr.label} &mdash; {addr.full_name}
                    </p>
                    <p className="text-[#39303C]">
                      {addr.line1} {addr.line2}
                    </p>
                    <p className="text-[#39303C]">
                      {addr.city}, {addr.state} &ndash; {addr.postal_code}
                    </p>
                    <p className="text-[#39303C]">{addr.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditingAddress(addr)}
                      className="text-[#39303C] hover:text-[#D44725] cursor-pointer"
                      aria-label="Edit address"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-[#39303C] hover:text-red-700 cursor-pointer"
                      aria-label="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSaveAddress}
            className="lg:col-span-6 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl">
                {editingAddressId ? "Edit Address" : "Add New Address"}
              </h3>
              {editingAddressId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddressId(null);
                    setNewAddr({
                      label: "Home",
                      full_name: fullName,
                      phone,
                      line1: "",
                      line2: "",
                      city: "",
                      state: "",
                      postal_code: "",
                    });
                  }}
                  className="text-xs underline text-[#D44725] cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Label (Home / Office)"
                value={newAddr.label}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, label: e.target.value })
                }
              />
              <Input
                required
                placeholder="Full Name"
                value={newAddr.full_name}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, full_name: e.target.value })
                }
              />
            </div>
            <Input
              required
              placeholder="Phone (+91 98XXXXXXXX)"
              value={newAddr.phone}
              onChange={(e) =>
                setNewAddr({ ...newAddr, phone: e.target.value })
              }
            />
            <Input
              required
              placeholder="Address Line 1"
              value={newAddr.line1}
              onChange={(e) =>
                setNewAddr({ ...newAddr, line1: e.target.value })
              }
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                required
                placeholder="City"
                value={newAddr.city}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, city: e.target.value })
                }
              />
              <Input
                required
                placeholder="State"
                value={newAddr.state}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, state: e.target.value })
                }
              />
              <Input
                required
                placeholder="PIN Code"
                maxLength={6}
                value={newAddr.postal_code}
                onChange={(e) =>
                  setNewAddr({ ...newAddr, postal_code: e.target.value })
                }
              />
            </div>
            {addrMsg && <p className="text-xs text-[#D44725]">{addrMsg}</p>}
            <Button type="submit">
              {editingAddressId ? "Update Address" : "Save Address"}
            </Button>
          </form>
        </div>
      )}

      {/* Wishlist Tab */}
      {tab === "wishlist" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistedProducts.length === 0 ? (
            <p className="col-span-full text-sm text-[#39303C]">
              Your wishlist is empty.
            </p>
          ) : (
            wishlistedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))
          )}
        </div>
      )}
    </div>
  );
}
