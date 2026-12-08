"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Business details that Indian e-commerce rules ask you to show
// (legal name, address, customer care and grievance officer).
// Fill these in .env.local; empty values are simply not shown.
const BUSINESS = {
  legalName: process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME,
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE,
  grievanceName: process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME,
  grievanceEmail: process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_EMAIL,
};

const REPORT_TYPES = [
  { value: "inquiry", label: "General Concierge Inquiry" },
  { value: "order_issue", label: "Report Order / Item Issue" },
  { value: "defect", label: "Damaged or Defective Garment" },
  { value: "wrong_item", label: "Wrong / Missing Item Received" },
  { value: "delivery_delay", label: "Shipping / Delivery Delay" },
];

function ContactContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";
  const initialType =
    searchParams.get("type") || (initialOrder ? "order_issue" : "inquiry");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    reportType: initialType,
    orderNumber: initialOrder.toUpperCase(),
    subject: initialOrder ? `Order Issue — ${initialOrder.toUpperCase()}` : "",
    message: "",
  });
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    text?: string;
  }>({ type: "idle" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ type: "loading" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", text: data.error || "Unable to send message." });
        return;
      }
      setStatus({
        type: "success",
        text: "Your inquiry / report has been logged for our team in Atelier Admin.",
      });
      setForm({
        name: "",
        email: "",
        phone: "",
        reportType: "inquiry",
        orderNumber: "",
        subject: "",
        message: "",
      });
    } catch {
      setStatus({ type: "error", text: "Connection error. Please try again." });
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-14 lg:py-20 text-[#0D0A0C]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            Client Concierge &amp; Issue Support
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">
            Speak with Our Atelier
          </h1>
          <p className="text-sm text-[#39303C] leading-relaxed">
            For sizing guidance, private styling consultations, order status, or
            to report a garment or delivery issue, submit your message below.
          </p>
          <div className="border-t border-[#CE936D]/50 pt-6 space-y-3 text-sm text-[#39303C]">
            <p>
              <strong className="text-[#0D0A0C] uppercase text-[11px] tracking-[0.18em] block">
                Instagram
              </strong>
              @vk_for_men
            </p>
            <p>
              <strong className="text-[#0D0A0C] uppercase text-[11px] tracking-[0.18em] block">
                Hours
              </strong>
              Monday – Saturday, 10:00 AM – 7:00 PM IST
            </p>
            {BUSINESS.legalName && (
              <p>
                <strong className="text-[#0D0A0C] uppercase text-[11px] tracking-[0.18em] block">
                  Business
                </strong>
                {BUSINESS.legalName}
                {BUSINESS.address && (
                  <>
                    <br />
                    {BUSINESS.address}
                  </>
                )}
              </p>
            )}
            {(BUSINESS.supportEmail || BUSINESS.supportPhone) && (
              <p>
                <strong className="text-[#0D0A0C] uppercase text-[11px] tracking-[0.18em] block">
                  Customer Care
                </strong>
                {[BUSINESS.supportEmail, BUSINESS.supportPhone].filter(Boolean).join(" · ")}
              </p>
            )}
            {BUSINESS.grievanceName && (
              <p>
                <strong className="text-[#0D0A0C] uppercase text-[11px] tracking-[0.18em] block">
                  Grievance Officer
                </strong>
                {[BUSINESS.grievanceName, BUSINESS.grievanceEmail].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 sm:p-8 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Full Name *
              </label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Arjun Kapoor"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Email *
              </label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="arjun@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Inquiry / Report Type
              </label>
              <select
                value={form.reportType}
                onChange={(e) => setForm({ ...form, reportType: e.target.value })}
                className="h-11 w-full border border-[#CE936D]/70 bg-white px-3 text-sm text-[#0D0A0C] focus:border-[#D44725] focus:outline-none"
              >
                {REPORT_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Order Number (Optional)
              </label>
              <Input
                value={form.orderNumber}
                onChange={(e) =>
                  setForm({ ...form, orderNumber: e.target.value.toUpperCase() })
                }
                placeholder="VK-202612-XXXX"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Phone
              </label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98XXXXXXXX"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                Subject *
              </label>
              <Input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Tailoring Fit Consultation"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
              Message *
            </label>
            <textarea
              required
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="How may our atelier assist you?"
              className="w-full border border-[#CE936D]/70 bg-white p-3.5 text-sm text-[#0D0A0C] placeholder:text-[#39303C]/55 focus:border-[#D44725] focus:outline-none"
            />
          </div>

          {status.text && (
            <p
              className={`text-xs ${
                status.type === "error" ? "text-red-700" : "text-emerald-800"
              }`}
            >
              {status.text}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={status.type === "loading"}
            className="w-full sm:w-auto"
          >
            {status.type === "loading" ? "Dispatching..." : "Send Inquiry / Report"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-8 py-20 text-center text-xs uppercase tracking-[0.22em] text-[#39303C]">
          Loading Concierge Form...
        </div>
      }
    >
      <ContactContent />
    </Suspense>
  );
}
