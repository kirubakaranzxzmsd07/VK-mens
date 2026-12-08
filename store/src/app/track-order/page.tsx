"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, ExternalLink, Package, Search, Truck } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";

interface TrackOrderResult {
  order_number: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total_amount: number;
  created_at: string;
  city: string | null;
  state: string | null;
  courier_name: string | null;
  awb_code: string | null;
  tracking_url: string | null;
  items: Array<{
    id: string;
    product_name: string;
    variant_label: string;
    quantity: number;
    line_total: number;
  }>;
  timeline: Array<{
    key: string;
    label: string;
    completed: boolean;
    active: boolean;
  }>;
}

function OrderParamSync({ onOrder }: { onOrder: (value: string) => void }) {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order")?.trim() ?? "";

  useEffect(() => {
    if (initialOrder) {
      onOrder(initialOrder);
    }
  }, [initialOrder, onOrder]);

  return null;
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<TrackOrderResult | null>(null);
  const [modeNote, setModeNote] = useState("");

  async function submitLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setModeNote("");

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setErrorMsg(data.error || "Unable to locate order.");
        return;
      }
      setResult(data.order);
      if (data.mode === "demo") {
        setModeNote("Demo Tracking Preview — connect Supabase for live customer orders.");
      }
    } catch {
      setErrorMsg("Network error while tracking order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 lg:py-20 space-y-10 text-[#0D0A0C]">
      <Suspense fallback={null}>
        <OrderParamSync onOrder={setOrderNumber} />
      </Suspense>
      <div className="border-b border-[#CE936D]/50 pb-6 space-y-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Shipment Concierge
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Track Your Order
        </h1>
        <p className="text-sm text-[#39303C]">
          Enter your VK FOR MEN order number along with the email address or mobile
          number used at checkout for real-time dispatch milestones.
        </p>
      </div>

      <form
        onSubmit={submitLookup}
        className="border border-[#CE936D]/60 bg-[#E7CBB4]/30 p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
              Order Number *
            </label>
            <Input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. VK-2026-1042 or VK-DEMO-2026"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
              Email or 10-Digit Phone *
            </label>
            <Input
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="client@example.com or 98XXXXXXXX"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setOrderNumber("VK-DEMO-2026");
              setContact("client@vkformen.in");
            }}
            className="text-xs text-[#6B94B6] hover:text-[#D44725] underline underline-offset-4 cursor-pointer"
          >
            Fill Sample Tracking Number (VK-DEMO-2026)
          </button>

          <Button type="submit" disabled={loading}>
            <Search className="h-4 w-4" />
            <span>{loading ? "Searching..." : "Track Shipment"}</span>
          </Button>
        </div>

        {errorMsg && (
          <p className="text-xs text-[#D44725] bg-[#D44725]/10 border border-[#D44725]/30 p-3">
            {errorMsg}
          </p>
        )}
      </form>

      {result && (
        <div className="border border-[#CE936D]/60 bg-white p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CE936D]/40 pb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#D44725] font-medium">
                {result.status.replaceAll("_", " ")}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl mt-1">
                Order {result.order_number}
              </h2>
              <p className="text-xs text-[#39303C] mt-1">
                Placed {new Date(result.created_at).toLocaleDateString("en-IN")}
                {result.city ? ` · Destination: ${result.city}, ${result.state}` : ""}
              </p>
              {modeNote && (
                <p className="text-[11px] text-[#6B94B6] mt-1">{modeNote}</p>
              )}
            </div>

            <div className="text-right space-y-1">
              <p className="font-serif text-xl">{formatINR(result.total_amount)}</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#39303C]">
                {result.payment_method.toUpperCase()} &middot; {result.payment_status}
              </p>
            </div>
          </div>

          {/* 7-Stage / Active Timeline */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#39303C] font-medium">
              Dispatch Progress
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {result.timeline.map((step, idx) => (
                <div
                  key={step.key}
                  className={`border p-3 space-y-2 ${
                    step.active
                      ? "border-[#D44725] bg-[#D44725]/10"
                      : step.completed
                      ? "border-[#6B94B6] bg-[#6B94B6]/10"
                      : "border-[#CE936D]/40 bg-[#EAE1D5]/40 opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#39303C]">
                      0{idx + 1}
                    </span>
                    {step.completed ? (
                      <Check
                        className={`h-3.5 w-3.5 ${
                          step.active ? "text-[#D44725]" : "text-[#6B94B6]"
                        }`}
                      />
                    ) : (
                      <Package className="h-3.5 w-3.5 text-[#39303C]/40" />
                    )}
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.12em] font-medium leading-tight">
                    {step.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Courier Details */}
          {(result.courier_name || result.awb_code) && (
            <div className="bg-[#EAE1D5] border border-[#CE936D]/50 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-[#D44725]" />
                <div className="text-xs">
                  <p className="font-medium text-[#0D0A0C]">
                    Courier: {result.courier_name || "Atelier Partner"}
                  </p>
                  <p className="text-[#39303C] font-mono">
                    AWB Code: {result.awb_code}
                  </p>
                </div>
              </div>
              {result.tracking_url && (
                <a
                  href={result.tracking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#D44725] hover:underline font-medium"
                >
                  <span>Courier Live Link</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Items */}
          <div className="space-y-2 border-t border-[#CE936D]/40 pt-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#39303C] font-medium">
              Items in Shipment
            </p>
            {result.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs py-2 border-b border-[#CE936D]/25 last:border-b-0"
              >
                <div>
                  <p className="font-medium text-[#0D0A0C]">{item.product_name}</p>
                  <p className="text-[#39303C]">
                    {item.variant_label} &times; {item.quantity}
                  </p>
                </div>
                <span className="font-medium">{formatINR(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/account"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Manage in Account
            </Link>
            <Link
              href="/contact"
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Need Concierge Help?
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
