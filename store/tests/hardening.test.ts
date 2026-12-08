import { afterEach, describe, expect, it, vi } from "vitest";
import { escapeHtml, isPreviewAllowed, normalizePhone } from "@/lib/utils";
import {
  getChargeableWeightKg,
  isFullyRefunded,
  isWithinReturnWindow,
  mapShiprocketStatus,
} from "@/lib/orders/order-rules";
import {
  buildLifecycleEmail,
  buildOrderConfirmationEmail,
} from "@/lib/email/templates";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Shiprocket status mapping", () => {
  it("treats only an exact DELIVERED as delivered", () => {
    expect(mapShiprocketStatus("Delivered")).toBe("delivered");
    expect(mapShiprocketStatus("UNDELIVERED")).toBeNull();
    expect(mapShiprocketStatus("RTO Delivered")).toBe("returning");
    expect(mapShiprocketStatus("RTO In Transit")).toBe("returning");
  });

  it("maps on-the-way statuses to shipped", () => {
    expect(mapShiprocketStatus("PICKED UP")).toBe("shipped");
    expect(mapShiprocketStatus("In Transit")).toBe("shipped");
    expect(mapShiprocketStatus("OUT FOR DELIVERY")).toBe("shipped");
    expect(mapShiprocketStatus("")).toBeNull();
  });
});

describe("Shipping weight", () => {
  it("uses the higher of real and volumetric weight", () => {
    // Default box 30 x 25 x 5 cm = 0.75 kg volumetric
    expect(getChargeableWeightKg(300)).toBe(0.75);
    expect(getChargeableWeightKg(1800)).toBe(1.8);
  });

  it("follows the box size from the environment", () => {
    vi.stubEnv("SHIPROCKET_BOX_LENGTH_CM", "36");
    vi.stubEnv("SHIPROCKET_BOX_BREADTH_CM", "28");
    vi.stubEnv("SHIPROCKET_BOX_HEIGHT_CM", "8");
    expect(getChargeableWeightKg(450)).toBe(1.61);
  });
});

describe("Return window", () => {
  it("allows returns only within the window after delivery", () => {
    const delivered = "2026-12-01T10:00:00Z";
    expect(isWithinReturnWindow(delivered, new Date("2026-12-07T10:00:00Z"), 7)).toBe(true);
    expect(isWithinReturnWindow(delivered, new Date("2026-12-09T10:00:00Z"), 7)).toBe(false);
    expect(isWithinReturnWindow(null, new Date(), 7)).toBe(false);
  });
});

describe("Refund rules", () => {
  it("tells a partial refund from a full one", () => {
    expect(isFullyRefunded(89900, 10000)).toBe(false);
    expect(isFullyRefunded(89900, 89900)).toBe(true);
  });
});

describe("Email safety", () => {
  it("escapes customer text so links and markup can't be injected", () => {
    const html = buildOrderConfirmationEmail({
      orderNumber: "VK261208-AB12C",
      customerName: '<a href="https://evil.example">Claim refund</a>',
      items: [{ productName: "Shirt <b>", variantLabel: "M", quantity: 1, lineTotal: 899 }],
      subtotal: 899,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 899,
      paymentMethod: "cod",
    });
    expect(html).not.toContain('<a href="https://evil.example">');
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;");
    expect(html).toContain("Shirt &lt;b&gt;");
  });

  it("escapes lifecycle messages and button links", () => {
    const html = buildLifecycleEmail({
      eyebrow: "Update",
      headline: "Hello",
      orderNumber: "VK1",
      message: "<script>alert(1)</script>",
      ctaLabel: "Open",
      ctaUrl: 'https://a.example/"onmouseover="x',
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&quot;onmouseover=&quot;");
    expect(escapeHtml("Tom & 'Jerry'")).toBe("Tom &amp; &#39;Jerry&#39;");
  });
});

describe("Helpers", () => {
  it("keeps the last 10 digits of a phone number", () => {
    expect(normalizePhone("+91 98765 43210")).toBe("9876543210");
  });

  it("blocks preview mode in production unless switched on", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isPreviewAllowed()).toBe(false);
    vi.stubEnv("ALLOW_PREVIEW_MODE", "true");
    expect(isPreviewAllowed()).toBe(true);
  });
});
