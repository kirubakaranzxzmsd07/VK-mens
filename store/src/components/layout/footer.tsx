"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Could not subscribe.");
        return;
      }
      setStatus("done");
      setMessage("Welcome to the VK FOR MEN Atelier List.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <footer className="bg-[#0D0A0C] text-[#EAE1D5] border-t border-[#CE936D]/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand + Newsletter */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="inline-block border border-[#CE936D]/60 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.26em] text-[#CE936D] mb-3 font-medium">
                Menswear Essentials
              </p>
              <h2 className="font-serif text-3xl tracking-[0.24em] uppercase text-[#EAE1D5]">
                VK FOR MEN
              </h2>
            </div>
            <p className="text-sm text-[#EAE1D5]/75 leading-relaxed max-w-md">
              Tailored proportions, dense cotton jersey, and architectural
              everyday silhouettes calibrated for lasting wear.
            </p>

            <form onSubmit={handleSubscribe} className="max-w-md space-y-3">
              <div className="flex bg-[#EAE1D5] border border-[#CE936D] focus-within:border-[#D44725] transition-colors">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Newsletter email address"
                  className="w-full bg-transparent px-3.5 py-3 text-sm text-[#0D0A0C] placeholder:text-[#39303C]/70 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex items-center gap-2 bg-[#D44725] px-5 text-[11px] uppercase tracking-[0.2em] font-medium text-[#EAE1D5] hover:bg-[#B83A1C] transition-colors cursor-pointer"
                >
                  {status === "done" ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <>
                      <span>Join</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
              {message && (
                <p
                  className={`text-xs font-medium px-2.5 py-1 inline-block ${
                    status === "error"
                      ? "bg-red-950 text-red-200"
                      : "bg-[#D44725] text-[#EAE1D5]"
                  }`}
                >
                  {message}
                </p>
              )}
            </form>
          </div>

          {/* Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="inline-block border-b-2 border-[#D44725] pb-1 text-[10px] uppercase tracking-[0.24em] text-[#CE936D] font-semibold mb-4">
                Categories
              </h3>
              <ul className="space-y-2.5 text-sm text-[#EAE1D5]/80">
                <li>
                  <Link href="/shop" className="hover:text-[#D44725] transition-colors">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link href="/collections/shirts" className="hover:text-[#D44725] transition-colors">
                    Shirts
                  </Link>
                </li>
                <li>
                  <Link href="/collections/t-shirts" className="hover:text-[#D44725] transition-colors">
                    T-Shirts
                  </Link>
                </li>
                <li>
                  <Link href="/collections/trousers" className="hover:text-[#D44725] transition-colors">
                    Trousers
                  </Link>
                </li>
                <li>
                  <Link href="/collections/pants" className="hover:text-[#D44725] transition-colors">
                    Pants
                  </Link>
                </li>
                <li>
                  <Link href="/collections/polo-t-shirts" className="hover:text-[#D44725] transition-colors">
                    Polo T-Shirts
                  </Link>
                </li>
                <li>
                  <Link href="/collections/hoodies" className="hover:text-[#D44725] transition-colors">
                    Hoodies
                  </Link>
                </li>
                <li>
                  <Link href="/collections/gym-wear" className="hover:text-[#D44725] transition-colors">
                    Gym Wear
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="inline-block border-b-2 border-[#D44725] pb-1 text-[10px] uppercase tracking-[0.24em] text-[#CE936D] font-semibold mb-4">
                Client Services
              </h3>
              <ul className="space-y-2.5 text-sm text-[#EAE1D5]/80">
                <li>
                  <Link href="/track-order" className="hover:text-[#D44725] transition-colors">
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="hover:text-[#D44725] transition-colors">
                    Account &amp; Orders
                  </Link>
                </li>
                <li>
                  <Link href="/size-guide" className="hover:text-[#D44725] transition-colors">
                    Size &amp; Fit Guide
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-[#D44725] transition-colors">
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <Link href="/policies/shipping" className="hover:text-[#D44725] transition-colors">
                    Shipping &amp; Tracking
                  </Link>
                </li>
                <li>
                  <Link href="/policies/returns" className="hover:text-[#D44725] transition-colors">
                    Returns &amp; Exchanges
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#D44725] transition-colors">
                    Contact Concierge
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="inline-block border-b-2 border-[#D44725] pb-1 text-[10px] uppercase tracking-[0.24em] text-[#CE936D] font-semibold mb-4">
                House &amp; Legal
              </h3>
              <ul className="space-y-2.5 text-sm text-[#EAE1D5]/80">
                <li>
                  <Link href="/about" className="hover:text-[#D44725] transition-colors">
                    Our Story (About)
                  </Link>
                </li>
                <li>
                  <Link href="/lookbook" className="hover:text-[#D44725] transition-colors">
                    Editorial Lookbook
                  </Link>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/vk_for_men/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#D44725] transition-colors"
                  >
                    Instagram (@vk_for_men)
                  </a>
                </li>
                <li>
                  <Link href="/policies/privacy" className="hover:text-[#D44725] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/policies/terms" className="hover:text-[#D44725] transition-colors">
                    Terms of Sale
                  </Link>
                </li>
                <li>
                  <a
                    href={
                      process.env.NEXT_PUBLIC_ADMIN_URL ||
                      (process.env.NEXT_PUBLIC_SERVICES_UNIFIED
                        ? "/admin"
                        : "http://localhost:3001")
                    }
                    className="hover:text-[#D44725] transition-colors"
                  >
                    Atelier Admin
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-[#EAE1D5]/70">
          <p>&copy; 2026 VK FOR MEN. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em]">
            Secured by Razorpay &middot; Dispatched via Shiprocket
          </p>
        </div>
      </div>
    </footer>
  );
}
