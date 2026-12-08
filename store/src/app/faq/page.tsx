"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

const FAQ_ITEMS = [
  {
    q: "Are all products on VK FOR MEN genuinely under ₹999?",
    a: "Yes. Every item across our seven categories — Shirts, T-Shirts, Trousers, Pants, Polo T-Shirts, Hoodies, and Gym Wear — is priced strictly below ₹999, with stackable savings available via promo codes.",
  },
  {
    q: "How do I choose between Slim, Tailored, and Oversized fits?",
    a: "We recommend checking the Size & Fit Guide tab on any product page. Oversized T-Shirts and Drop-Shoulder Hoodies feature wider chests and relaxed sleeves, while Dress Shirts and Trousers follow true waist/chest tailoring.",
  },
  {
    q: "How long does shipping take across India?",
    a: "Orders are inspected and dispatched within 24–48 business hours via Shiprocket courier partners. Metro cities typically receive orders in 2–4 business days; other PIN codes take 4–6 business days.",
  },
  {
    q: "Can I cancel my order or request a size exchange?",
    a: "Orders can be cancelled directly from your Client Account before they are shipped. After delivery, unworn garments with original tags are eligible for a 7-day return or size exchange with doorstep reverse pickup.",
  },
  {
    q: "How do Razorpay refunds work?",
    a: "For cancelled prepaid orders or approved returns, Razorpay refunds are initiated immediately to your original UPI, Card, or NetBanking source and reflect within 5–7 business days.",
  },
  {
    q: "Is Cash on Delivery (COD) available?",
    a: "Yes, Cash on Delivery is available across serviceable Indian PIN codes and is verified automatically at checkout when you enter your 6-digit PIN code.",
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-8 py-14 lg:py-20 space-y-10 text-[#0D0A0C]">
      <div className="border-b border-[#CE936D]/50 pb-6 space-y-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Client Knowledge Base
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-[#39303C]">
          Answers on sizing, fabric care, shipping timelines, cancellations, and
          Razorpay refunds.
        </p>
      </div>

      <div className="divide-y divide-[#CE936D]/50 border-y border-[#CE936D]/50">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="py-4">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left py-1 cursor-pointer"
              >
                <span className="font-serif text-xl text-[#0D0A0C]">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#D44725] transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pt-3 text-sm text-[#39303C] leading-relaxed">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Still need styling help?</h2>
          <p className="text-xs text-[#39303C] mt-1">
            Speak directly with the VK FOR MEN Concierge Monday to Saturday.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/track-order" className={buttonStyles({ variant: "outline" })}>
            Track Order
          </Link>
          <Link href="/contact" className={buttonStyles()}>
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
