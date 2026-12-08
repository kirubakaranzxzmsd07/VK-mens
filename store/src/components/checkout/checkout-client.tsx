"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Check, Lock, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/context/store-context";
import { saveClientPreviewOrder } from "@/lib/orders/preview-client";
import { formatINR } from "@/lib/utils";
import type { Address } from "@/types/database";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

interface CheckoutClientProps {
  initialEmail?: string;
  savedAddresses: Address[];
  codEnabled: boolean;
  razorpayConfigured: boolean;
  supabaseConfigured: boolean;
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient({
  initialEmail = "",
  savedAddresses,
  codEnabled,
  razorpayConfigured,
  supabaseConfigured,
}: CheckoutClientProps) {
  const router = useRouter();
  const { cart, cartSubtotal, clearCart } = useStore();

  const defaultAddr =
    savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];

  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(defaultAddr?.phone ?? "");
  const [fullName, setFullName] = useState(defaultAddr?.full_name ?? "");
  const [line1, setLine1] = useState(defaultAddr?.line1 ?? "");
  const [line2, setLine2] = useState(defaultAddr?.line2 ?? "");
  const [city, setCity] = useState(defaultAddr?.city ?? "");
  const [stateName, setStateName] = useState(defaultAddr?.state ?? "");
  const [postalCode, setPostalCode] = useState(defaultAddr?.postal_code ?? "");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">(
    !razorpayConfigured && codEnabled ? "cod" : "razorpay"
  );

  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState("");

  // Shipping quote
  const [shippingQuote, setShippingQuote] = useState<{
    serviceable: boolean;
    shippingFee: number;
    estimatedDays: string;
    courierName: string;
    codAvailable: boolean;
  } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [razorpayReady, setRazorpayReady] = useState(false);

  const isValidPin = /^[1-9][0-9]{5}$/.test(postalCode.trim());
  const activeShippingQuote = isValidPin ? shippingQuote : null;

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const subtotalAfterDiscount = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee =
    activeShippingQuote?.shippingFee ??
    (subtotalAfterDiscount >= 1499
      ? paymentMethod === "cod"
        ? 49
        : 0
      : paymentMethod === "cod"
        ? 128
        : 79);
  const totalAmount = Math.max(0, subtotalAfterDiscount + shippingFee);

  function applySavedAddress(addr: Address) {
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || "");
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postal_code);
  }

  useEffect(() => {
    if (!isValidPin) {
      return;
    }

    let cancelled = false;
    async function checkPin() {
      setCheckingPin(true);
      try {
        const res = await fetch("/api/shipping/serviceability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pincode: postalCode.trim(),
            weightGrams: Math.max(500, cart.reduce((s, i) => s + i.quantity * 500, 0)),
            subtotalAfterDiscount,
            cod: paymentMethod === "cod",
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) {
          setShippingQuote(data);
        }
      } catch {
        // Silent fallback
      } finally {
        if (!cancelled) setCheckingPin(false);
      }
    }

    checkPin();
    return () => {
      cancelled = true;
    };
  }, [isValidPin, postalCode, subtotalAfterDiscount, paymentMethod, cart]);

  async function handleApplyCoupon() {
    setCouponError("");
    if (!couponInput.trim()) return;

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotal: cartSubtotal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || "Invalid coupon code");
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discountAmount: data.discountAmount,
      });
    } catch {
      setCouponError("Unable to validate coupon");
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (cart.length === 0) {
      setErrorMsg("Your bag is empty.");
      return;
    }

    if (activeShippingQuote && !activeShippingQuote.serviceable) {
      setErrorMsg(`Delivery is unavailable to PIN code ${postalCode}.`);
      return;
    }

    setSubmitting(true);

    try {
      const createRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          shippingAddress: {
            full_name: fullName,
            phone,
            line1,
            line2: line2 || null,
            city,
            state: stateName,
            postal_code: postalCode,
            country: "India",
          },
          items: cart.map((c) => ({
            variantId: c.variantId,
            quantity: c.quantity,
          })),
          couponCode: appliedCoupon?.code ?? null,
          paymentMethod,
          notes: notes || null,
        }),
      });

      const orderData = await createRes.json();
      if (!createRes.ok) {
        setErrorMsg(orderData.error || "Unable to initialize order.");
        setSubmitting(false);
        return;
      }

      if (orderData.paymentMethod === "cod" && orderData.confirmed) {
        saveClientPreviewOrder({
          id: orderData.orderId || `preview_${orderData.orderNumber}`,
          order_number: orderData.orderNumber,
          created_at: new Date().toISOString(),
          total_amount: totalAmount,
          payment_method: "cod",
          payment_status: "Pending (COD)",
          order_status: "confirmed",
          items: cart.map((c, idx) => ({
            id: `item-${idx + 1}`,
            product_name: c.productName,
            variant_label: `${c.size} / ${c.colour}`,
            sku: c.sku,
            quantity: c.quantity,
            line_total: c.unitPrice * c.quantity,
          })),
          shipments: [
            {
              awb_code: `SR-${orderData.orderNumber}`,
              courier_name: activeShippingQuote?.courierName || "VK Priority Courier",
              status: "manifested",
              tracking_url: null,
              estimated_delivery: activeShippingQuote?.estimatedDays || "3–5 business days",
            },
          ],
        });
        clearCart();
        router.push(`/checkout/success/${orderData.orderNumber}`);
        return;
      }

      // Ensure Razorpay Checkout script is loaded dynamically if needed
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded && !razorpayReady) {
        setErrorMsg(
          "Could not load https://checkout.razorpay.com/v1/checkout.js. Check your internet connection or ad-blocker."
        );
        setSubmitting(false);
        return;
      }

      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) {
        setErrorMsg("Razorpay SDK failed to initialize.");
        setSubmitting(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "VK FOR MEN",
        description: `Order ${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: fullName,
          email,
          contact: phone,
        },
        theme: {
          color: "#0D0A0C",
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setErrorMsg(
              "Payment window dismissed. Your order has not been confirmed."
            );
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: orderData.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setErrorMsg(
                verifyData.error || "Payment verification failed on server."
              );
              setSubmitting(false);
              return;
            }

            clearCart();
            router.push(`/checkout/success/${verifyData.orderNumber}`);
          } catch {
            setErrorMsg("Network error during payment verification.");
            setSubmitting(false);
          }
        },
      });

      rzp.on("payment.failed", () => {
        setSubmitting(false);
        setErrorMsg("Payment authorization failed. Please try another method.");
      });

      rzp.open();
    } catch {
      setErrorMsg("Unexpected error while creating order.");
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-5 text-[#0D0A0C]">
        <h1 className="font-serif text-4xl">Your Bag is Empty</h1>
        <p className="text-sm text-[#39303C]">
          Select garments from the collection before proceeding to checkout.
        </p>
        <Link href="/shop" className={buttonStyles({ size: "lg" })}>
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 lg:py-16 text-[#0D0A0C]">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayReady(true)}
      />

      <div className="border-b border-[#CE936D]/50 pb-6 mb-10 space-y-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium mb-1">
            Encrypted Checkout
          </p>
          <h1 className="font-serif text-4xl font-normal">
            Complete Your Order
          </h1>
        </div>

        {/* Setup hint for developers only; customers never see env variable names */}
        {!razorpayConfigured && process.env.NODE_ENV !== "production" && (
          <div className="border border-[#CE936D]/70 bg-[#E7CBB4]/35 p-4 text-xs text-[#0D0A0C] flex items-start gap-3">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#D44725]" />
            <div className="space-y-1">
              <p className="font-semibold">
                Cash on Delivery Active &middot; Instant Preview Checkout
              </p>
              <p className="text-[#39303C]">
                Cash on Delivery is selected by default so you can place and track preview orders immediately. Add{" "}
                <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code>{" "}
                in <code>.env.local</code> anytime to activate UPI &amp; Card checkout
                {!supabaseConfigured
                  ? " (and add Supabase credentials for persistent cloud order records)."
                  : "."}
              </p>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14"
      >
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-8">
          {/* Saved Address Quick Picker */}
          {savedAddresses.length > 0 && (
            <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-5 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#39303C]">
                Saved Addresses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="text-left border border-[#CE936D]/70 bg-white p-3.5 text-xs hover:border-[#D44725] transition-colors cursor-pointer"
                  >
                    <p className="font-medium uppercase tracking-wider mb-1">
                      {addr.label} &mdash; {addr.full_name}
                    </p>
                    <p className="text-[#39303C]">
                      {addr.line1}, {addr.city} {addr.postal_code}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact */}
          <section className="space-y-4">
            <h2 className="font-serif text-2xl">1. Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Email Address *
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Mobile Number (India) *
                </label>
                <Input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>
          </section>

          {/* Shipping Address */}
          <section className="space-y-4 border-t border-[#CE936D]/50 pt-8">
            <h2 className="font-serif text-2xl">2. Delivery Address</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Recipient Full Name *
                </label>
                <Input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Vikramaditya Singh"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Address Line 1 *
                </label>
                <Input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Apartment, Suite, Street Name"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Address Line 2 (Optional)
                </label>
                <Input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Landmark, Floor"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                    PIN Code *
                  </label>
                  <Input
                    required
                    maxLength={6}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400001"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                    City *
                  </label>
                  <Input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                    State *
                  </label>
                  <Input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Maharashtra"
                  />
                </div>
              </div>

              {checkingPin && (
                <p className="text-xs text-[#39303C]">
                  Checking courier serviceability for {postalCode}...
                </p>
              )}
              {activeShippingQuote && (
                <div
                  className={`p-3.5 text-xs border flex items-center gap-2.5 ${
                    activeShippingQuote.serviceable
                      ? "bg-white border-[#CE936D]/70 text-[#0D0A0C]"
                      : "bg-red-50 border-red-200 text-red-800"
                  }`}
                >
                  <Truck className="h-4 w-4 text-[#D44725] shrink-0" />
                  {activeShippingQuote.serviceable ? (
                    <span>
                      Serviceable via <strong>{activeShippingQuote.courierName}</strong>{" "}
                      &middot; Est. delivery {activeShippingQuote.estimatedDays}
                    </span>
                  ) : (
                    <span>
                      Delivery unavailable to PIN code {postalCode}.
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                  Delivery / Tailoring Notes (Optional)
                </label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred delivery window or garment note"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="space-y-4 border-t border-[#CE936D]/50 pt-8">
            <h2 className="font-serif text-2xl">3. Payment Selection</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod("razorpay")}
                className={`p-4 text-left border transition-all cursor-pointer ${
                  paymentMethod === "razorpay"
                    ? "border-[#D44725] bg-white"
                    : "border-[#CE936D]/70 bg-[#E7CBB4]/35"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs uppercase tracking-[0.16em] font-semibold">
                    Razorpay Secure
                  </span>
                  <Lock className="h-3.5 w-3.5 text-[#D44725]" />
                </div>
                <p className="text-xs text-[#39303C]">
                  UPI, Credit &amp; Debit Cards, NetBanking, Wallets.
                </p>
              </button>

              {codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cod")}
                  className={`p-4 text-left border transition-all cursor-pointer ${
                    paymentMethod === "cod"
                      ? "border-[#D44725] bg-white"
                      : "border-[#CE936D]/70 bg-[#E7CBB4]/35"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs uppercase tracking-[0.16em] font-semibold">
                      Cash on Delivery
                    </span>
                    <span className="text-[10px] text-[#39303C]">+INR 99</span>
                  </div>
                  <p className="text-xs text-[#39303C]">
                    Pay at your doorstep upon garment arrival.
                  </p>
                </button>
              )}
            </div>
          </section>

          {errorMsg && (
            <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full h-13"
          >
            {submitting
              ? "Processing Secure Order..."
              : paymentMethod === "razorpay"
                ? `Pay ${formatINR(totalAmount)} with Razorpay`
                : `Confirm COD Order (${formatINR(totalAmount)})`}
          </Button>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-6 sm:p-8 space-y-6 sticky top-28">
            <h2 className="font-serif text-2xl border-b border-[#CE936D]/50 pb-4">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.variantId} className="flex gap-3.5">
                  <div className="relative h-20 w-16 shrink-0 bg-white">
                    <EditorialMediaFrame
                      src={item.imageUrl}
                      alt={item.productName}
                      label={item.productName}
                      sublabel={item.size}
                      sizes="64px"
                    />
                  </div>
                  <div className="flex-1 text-xs space-y-1">
                    <p className="font-serif text-sm">{item.productName}</p>
                    <p className="text-[#39303C]">
                      {item.colour} &middot; {item.size} &times; {item.quantity}
                    </p>
                  </div>
                  <p className="text-xs font-medium">
                    {formatINR(item.unitPrice * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="border-t border-[#CE936D]/50 pt-5 space-y-2">
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Privilege code (e.g. ATELIER10 or VK150)"
                  className="h-10 text-xs uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyCoupon}
                  className="h-10 px-4"
                >
                  Apply
                </Button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-emerald-800 flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    Code {appliedCoupon.code} applied (
                    -{formatINR(appliedCoupon.discountAmount)})
                  </span>
                </p>
              )}
              {couponError && (
                <p className="text-xs text-red-700">{couponError}</p>
              )}
            </div>

            {/* Totals */}
            <div className="border-t border-[#CE936D]/50 pt-5 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#39303C]">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Privilege Discount</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#39303C]">
                <span>Shipping</span>
                <span>
                  {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#CE936D]/50 pt-3 text-lg font-medium">
                <span>Total</span>
                <span className="font-serif text-2xl">
                  {formatINR(totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#39303C] pt-2">
              <ShieldCheck className="h-4 w-4 text-[#D44725] shrink-0" />
              <span>
                All totals and stock availability are verified server-side prior
                to payment capture.
              </span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
