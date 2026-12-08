import "server-only";
import { Resend } from "resend";
import {
  buildLifecycleEmail,
  buildOrderConfirmationEmail,
} from "@/lib/email/templates";
import { logServerError } from "@/lib/monitoring/logger";

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key || key.includes("xxxxxxxx")) return null;
  return new Resend(key);
}

function getFromEmail(): string {
  return process.env.RESEND_FROM_EMAIL || "VK FOR MEN <onboarding@resend.dev>";
}

async function sendEmailSafe(params: {
  to: string;
  subject: string;
  html: string;
}) {
  const resend = getResendClient();
  if (!resend) {
    console.info(`[Resend skipped - no API key] To: ${params.to} | ${params.subject}`);
    return { sent: false as const, reason: "RESEND_API_KEY not configured" };
  }

  try {
    const res = await resend.emails.send({
      from: getFromEmail(),
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
    // Resend reports most failures in `error` instead of throwing
    if (res.error) {
      await logServerError("resend.send", res.error, { to: params.to, subject: params.subject });
      return { sent: false as const, reason: "Email dispatch failed" };
    }
    return { sent: true as const, id: res.data?.id ?? null };
  } catch (error) {
    await logServerError("resend.send", error, { to: params.to, subject: params.subject });
    return { sent: false as const, reason: "Email dispatch failed" };
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  items: Array<{
    productName: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
}) {
  const html = buildOrderConfirmationEmail(params);
  return sendEmailSafe({
    to: params.to,
    subject: `VK FOR MEN — Order Confirmed (${params.orderNumber})`,
    html,
  });
}

export async function sendPaymentConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  paymentId: string;
  amountFormatted: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return sendEmailSafe({
    to: params.to,
    subject: `Payment Received — ${params.orderNumber}`,
    html: buildLifecycleEmail({
      eyebrow: "Payment Receipt",
      headline: "Payment Verified & Captured",
      orderNumber: params.orderNumber,
      message:
        "Your payment has been verified and captured securely. Our studio is now preparing your garments for dispatch.",
      metaLines: [
        { label: "Payment Reference", value: params.paymentId },
        { label: "Amount Captured", value: params.amountFormatted },
      ],
      ctaLabel: "Track Order",
      ctaUrl: `${siteUrl}/account`,
    }),
  });
}

export async function sendDispatchEmail(params: {
  to: string;
  orderNumber: string;
  courierName: string;
  awbCode: string;
  trackingUrl?: string | null;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return sendEmailSafe({
    to: params.to,
    subject: `Order Dispatched — ${params.orderNumber}`,
    html: buildLifecycleEmail({
      eyebrow: "Shipment Dispatched",
      headline: "Your Order Is On Its Way",
      orderNumber: params.orderNumber,
      message:
        "Your VK FOR MEN garments have left our atelier and are now in transit with our courier partner.",
      metaLines: [
        { label: "Courier Partner", value: params.courierName },
        { label: "AWB Tracking Code", value: params.awbCode },
      ],
      ctaLabel: "Track Shipment",
      ctaUrl: params.trackingUrl || `${siteUrl}/account`,
    }),
  });
}

export async function sendDeliveryEmail(params: {
  to: string;
  orderNumber: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return sendEmailSafe({
    to: params.to,
    subject: `Delivered — ${params.orderNumber}`,
    html: buildLifecycleEmail({
      eyebrow: "Delivery Confirmation",
      headline: "Your Order Has Been Delivered",
      orderNumber: params.orderNumber,
      message:
        "Your VK FOR MEN order has been delivered. Should you require tailoring adjustments, an exchange, or a return, you can initiate a request from your client account.",
      ctaLabel: "Manage Order",
      ctaUrl: `${siteUrl}/account`,
    }),
  });
}

export async function sendCancellationOrRefundEmail(params: {
  to: string;
  orderNumber: string;
  type: "cancelled" | "refunded";
  note?: string;
}) {
  const isRefund = params.type === "refunded";
  return sendEmailSafe({
    to: params.to,
    subject: isRefund
      ? `Refund Processed — ${params.orderNumber}`
      : `Order Cancelled — ${params.orderNumber}`,
    html: buildLifecycleEmail({
      eyebrow: isRefund ? "Refund Update" : "Order Cancellation",
      headline: isRefund
        ? "Your Refund Has Been Initiated"
        : "Your Order Has Been Cancelled",
      orderNumber: params.orderNumber,
      message:
        params.note ||
        (isRefund
          ? "Your refund has been processed and will reflect in your original payment method within 5–7 business days."
          : "Your order has been cancelled and reserved inventory has been released."),
    }),
  });
}
