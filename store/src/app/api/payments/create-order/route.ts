import { NextResponse, type NextRequest } from "next/server";
import { createOrderSchema } from "@/lib/validation/schemas";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/auth/admin";
import { calculateCouponDiscount } from "@/lib/pricing";
import { SAMPLE_PRODUCTS } from "@/lib/catalog/fallback-data";
import {
  checkServiceability,
  createShiprocketShipment,
} from "@/lib/shiprocket";
import { getRazorpayClient, hasRazorpayConfig } from "@/lib/razorpay";
import { sendOrderConfirmationEmail } from "@/lib/email/resend";
import { logServerError } from "@/lib/monitoring/logger";
import {
  generateOrderNumber,
  hasSupabaseAdminEnv,
  isPreviewAllowed,
  normalizePhone,
} from "@/lib/utils";
import { hasUsedCoupon, isBlockedCustomer } from "@/lib/auth/customers";
import { savePreviewOrder } from "@/lib/orders/preview-store";

function resolvePreviewDiscount(code: string | null | undefined, subtotal: number): number {
  const upper = code?.trim().toUpperCase();
  if (!upper) return 0;
  if (upper === "VKATELIER10") return Math.min(Math.round(subtotal * 0.1), 500);
  if (upper === "ATELIER10" && subtotal >= 599) return Math.min(Math.round(subtotal * 0.1), 500);
  if (upper === "VK150" && subtotal >= 799) return 150;
  if (upper === "VKCOMBO150" && subtotal >= 1499) return 150;
  return 0;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkSharedRateLimit(`create-order:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid checkout data",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    // Saved in one format, so tracking and coupon checks can match them later
    const email = input.email.trim().toLowerCase();
    const phone = normalizePhone(input.phone);

    if (input.paymentMethod === "cod" && process.env.ENABLE_COD === "false") {
      return NextResponse.json(
        { error: "Cash on Delivery is currently disabled." },
        { status: 400 }
      );
    }

    if (input.paymentMethod === "razorpay" && !hasRazorpayConfig()) {
      return NextResponse.json(
        {
          error:
            "Razorpay keys are not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local and restart the dev server.",
        },
        { status: 503 }
      );
    }

    const supabaseReady = hasSupabaseAdminEnv();
    const isRazorpayTestMode = Boolean(
      process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")
    );

    // If Supabase isn't configured yet, verify prices against SAMPLE_PRODUCTS cleanly for COD preview or Razorpay Test Mode
    if (!supabaseReady) {
      // Never take "orders" into a local file on a live site
      if (!isPreviewAllowed()) {
        return NextResponse.json(
          { error: "The store is not fully set up yet. Please try again later." },
          { status: 503 }
        );
      }

      if (input.paymentMethod === "razorpay" && !isRazorpayTestMode) {
        return NextResponse.json(
          {
            error:
              "Razorpay keys are not configured. Choose Cash on Delivery to test checkout or configure .env.local.",
          },
          { status: 503 }
        );
      }

      const sampleVariantMap = new Map(
        SAMPLE_PRODUCTS.flatMap((p) =>
          p.variants.map((v) => [v.id, { product: p, variant: v }])
        )
      );

      let subtotal = 0;
      let totalWeightGrams = 0;
      const previewItems: Array<{
        id: string;
        product_name: string;
        variant_label: string;
        sku: string;
        quantity: number;
        line_total: number;
      }> = [];

      for (const reqItem of input.items) {
        const match = sampleVariantMap.get(reqItem.variantId);
        if (!match) {
          return NextResponse.json(
            { error: "Selected garment variant was not found." },
            { status: 400 }
          );
        }
        const stock = match.variant.inventory?.quantity ?? 0;
        if (!match.variant.is_available || stock < reqItem.quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for ${match.product.name}.` },
            { status: 409 }
          );
        }
        const lineTotal = Number(match.variant.price) * reqItem.quantity;
        subtotal += lineTotal;
        totalWeightGrams += (match.variant.weight_grams || 450) * reqItem.quantity;
        previewItems.push({
          id: `preview-item-${previewItems.length + 1}`,
          product_name: match.product.name,
          variant_label: `${match.variant.size} / ${match.variant.colour}`,
          sku: match.variant.sku,
          quantity: reqItem.quantity,
          line_total: lineTotal,
        });
      }

      const discountAmount = resolvePreviewDiscount(input.couponCode, subtotal);
      const isCod = input.paymentMethod === "cod";
      const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
      const quote = await checkServiceability({
        deliveryPincode: input.shippingAddress.postal_code,
        weightGrams: totalWeightGrams,
        subtotalAfterDiscount,
        cod: isCod,
      });

      if (!quote.serviceable) {
        return NextResponse.json(
          {
            error: `Delivery unavailable to PIN code ${input.shippingAddress.postal_code}.`,
          },
          { status: 400 }
        );
      }

      const totalAmount =
        Math.round((subtotalAfterDiscount + quote.shippingFee) * 100) / 100;
      const orderNumber = generateOrderNumber();

      savePreviewOrder({
        id: `test_${orderNumber}`,
        order_number: orderNumber,
        email: input.email,
        phone: input.phone,
        total_amount: totalAmount,
        subtotal,
        discount_amount: discountAmount,
        shipping_fee: quote.shippingFee,
        payment_method: isCod ? "cod" : "razorpay",
        payment_status: isCod ? "Pending (COD)" : "Pending",
        order_status: isCod ? "confirmed" : "pending_payment",
        created_at: new Date().toISOString(),
        notes: input.notes ?? null,
        shipping_address_snapshot: {
          full_name: input.shippingAddress.full_name,
          line1: input.shippingAddress.line1,
          line2: input.shippingAddress.line2 ?? null,
          city: input.shippingAddress.city,
          state: input.shippingAddress.state,
          postal_code: input.shippingAddress.postal_code,
        },
        courier_name: quote.courierName,
        awb_code: isCod ? `SR-${orderNumber}` : null,
        tracking_url: null,
        shipment_status: isCod ? "manifested" : "pending",
        items: previewItems,
      });

      if (isCod) {
        return NextResponse.json({
          orderId: `test_${orderNumber}`,
          orderNumber,
          paymentMethod: "cod",
          confirmed: true,
          testMode: true,
          breakdown: {
            subtotal,
            discountAmount,
            shippingFee: quote.shippingFee,
            totalAmount,
            estimatedDays: quote.estimatedDays,
          },
        });
      }

      const amountInPaise = Math.round(totalAmount * 100);
      const razorpay = getRazorpayClient();
      const rzpOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt: orderNumber,
        notes: {
          order_number: orderNumber,
          mode: "test_catalog_without_supabase",
        },
      });

      return NextResponse.json({
        orderId: `test_${orderNumber}`,
        orderNumber,
        paymentMethod: "razorpay",
        razorpayOrderId: rzpOrder.id,
        amount: amountInPaise,
        currency: "INR",
        keyId: process.env.RAZORPAY_KEY_ID,
        testMode: true,
        breakdown: {
          subtotal,
          discountAmount,
          shippingFee: quote.shippingFee,
          totalAmount,
          estimatedDays: quote.estimatedDays,
        },
      });
    }

    const admin = createSupabaseAdminClient();
    const authCtx = await getAuthContext();
    const userId = authCtx?.userId ?? null;

    if (await isBlockedCustomer(admin, { userId, email })) {
      return NextResponse.json(
        { error: "This account can't place orders. Please contact support." },
        { status: 403 }
      );
    }

    // 1. Fetch authoritative variant, product, and inventory rows from Supabase
    const variantIds = Array.from(new Set(input.items.map((i) => i.variantId)));
    const { data: variants, error: variantError } = await admin
      .from("product_variants")
      .select(
        `
        id, product_id, size, colour, sku, price, weight_grams, is_available,
        product:products(id, name, slug, is_active, images:product_images(url, is_primary, sort_order)),
        inventory(quantity)
      `
      )
      .in("id", variantIds);

    if (variantError || !variants) {
      return NextResponse.json(
        { error: "Failed to verify product catalogue." },
        { status: 500 }
      );
    }

    if (variants.length === 0) {
      return NextResponse.json(
        {
          error:
            "Selected products are not seeded in Supabase yet. Run supabase/migrations/003_seed_editorial_catalog.sql in Supabase SQL Editor.",
        },
        { status: 400 }
      );
    }

    const variantMap = new Map(variants.map((v) => [v.id, v]));

    let subtotal = 0;
    let totalWeightGrams = 0;
    const orderItemsPayload: Array<{
      product_id: string;
      variant_id: string;
      product_name: string;
      variant_label: string;
      sku: string;
      image_url: string | null;
      unit_price: number;
      quantity: number;
      line_total: number;
    }> = [];

    for (const reqItem of input.items) {
      const variant = variantMap.get(reqItem.variantId);
      const product = Array.isArray(variant?.product)
        ? variant.product[0]
        : variant?.product;

      if (!variant || !product || !product.is_active) {
        return NextResponse.json(
          { error: "One or more selected items are no longer available." },
          { status: 400 }
        );
      }

      const invRow = Array.isArray(variant.inventory)
        ? variant.inventory[0]
        : variant.inventory;
      const availableStock = invRow?.quantity ?? 0;

      if (!variant.is_available || availableStock < reqItem.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${product.name} (${variant.size} / ${variant.colour}). Available: ${availableStock}`,
          },
          { status: 409 }
        );
      }

      const unitPrice = Number(variant.price);
      const lineTotal = Math.round(unitPrice * reqItem.quantity * 100) / 100;
      subtotal += lineTotal;
      totalWeightGrams += Number(variant.weight_grams || 450) * reqItem.quantity;

      const images = (product.images ?? []) as Array<{
        url: string;
        is_primary: boolean;
        sort_order: number;
      }>;
      const primaryImage =
        images.find((img) => img.is_primary)?.url ?? images[0]?.url ?? null;

      orderItemsPayload.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        variant_label: `${variant.colour} · ${variant.size}`,
        sku: variant.sku,
        image_url: primaryImage,
        unit_price: unitPrice,
        quantity: reqItem.quantity,
        line_total: lineTotal,
      });
    }

    // 2. Validate optional coupon server-side
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    if (input.couponCode) {
      // Exact match only (ilike treated "%" and "_" as wildcards)
      const { data: coupon } = await admin
        .from("coupons")
        .select("*")
        .eq("code", input.couponCode.trim().toUpperCase())
        .maybeSingle();

      if (!coupon) {
        return NextResponse.json(
          { error: "Invalid coupon code." },
          { status: 400 }
        );
      }

      const check = calculateCouponDiscount(coupon, subtotal);
      if (!check.valid) {
        return NextResponse.json(
          { error: check.reason || "Coupon cannot be applied." },
          { status: 400 }
        );
      }

      if (
        coupon.once_per_customer &&
        (await hasUsedCoupon(admin, coupon.code, { userId, email, phone }))
      ) {
        return NextResponse.json(
          { error: "You have already used this coupon." },
          { status: 400 }
        );
      }

      discountAmount = check.discountAmount;
      appliedCouponCode = coupon.code;
    }

    const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);

    // 3. Check Shiprocket serviceability & calculate shipping fee server-side
    const quote = await checkServiceability({
      deliveryPincode: input.shippingAddress.postal_code,
      weightGrams: totalWeightGrams,
      subtotalAfterDiscount,
      cod: input.paymentMethod === "cod",
    });

    if (!quote.serviceable) {
      return NextResponse.json(
        {
          error: `Delivery is currently unavailable to PIN code ${input.shippingAddress.postal_code}.`,
        },
        { status: 400 }
      );
    }

    if (input.paymentMethod === "cod" && !quote.codAvailable) {
      return NextResponse.json(
        {
          error: `Cash on Delivery is unavailable for PIN code ${input.shippingAddress.postal_code}.`,
        },
        { status: 400 }
      );
    }

    const shippingFee = quote.shippingFee;
    const totalAmount =
      Math.round((subtotalAfterDiscount + shippingFee) * 100) / 100;
    const orderNumber = generateOrderNumber();

    // 4. Create pending internal order
    const { data: createdOrder, error: orderError } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: userId,
        email,
        phone,
        shipping_address: input.shippingAddress,
        billing_address: input.shippingAddress,
        subtotal,
        discount_amount: discountAmount,
        shipping_fee: shippingFee,
        tax_amount: 0,
        total_amount: totalAmount,
        currency: "INR",
        coupon_code: appliedCouponCode,
        total_weight_grams: totalWeightGrams,
        payment_method: input.paymentMethod,
        payment_status: "Pending",
        order_status: "pending_payment",
        notes: input.notes ?? null,
      })
      .select("*")
      .single();

    if (orderError || !createdOrder) {
      await logServerError("create-order.insert-order", orderError);
      return NextResponse.json(
        { error: "Unable to create order." },
        { status: 500 }
      );
    }

    const { error: itemsError } = await admin.from("order_items").insert(
      orderItemsPayload.map((item) => ({
        ...item,
        order_id: createdOrder.id,
      }))
    );

    if (itemsError) {
      await admin.from("orders").delete().eq("id", createdOrder.id);
      await logServerError("create-order.insert-items", itemsError);
      return NextResponse.json(
        { error: "Unable to save order line items." },
        { status: 500 }
      );
    }

    // 5A. COD Flow
    if (input.paymentMethod === "cod") {
      const { data: rpcResult, error: rpcError } = await admin.rpc(
        "confirm_order_and_deduct_inventory",
        {
          p_order_id: createdOrder.id,
          p_razorpay_order_id: null,
          p_razorpay_payment_id: null,
          p_razorpay_signature: null,
          p_payment_method: "cod",
          p_raw_payload: { source: "cod_checkout" },
        }
      );

      if (rpcError || !rpcResult?.ok) {
        await admin.from("orders").delete().eq("id", createdOrder.id);
        return NextResponse.json(
          { error: rpcResult?.error || "Stock verification failed for COD order." },
          { status: 409 }
        );
      }

      try {
        const sr = await createShiprocketShipment({
          orderNumber,
          orderDateIso: createdOrder.created_at,
          email,
          phone,
          shippingAddress: input.shippingAddress,
          items: orderItemsPayload.map((i) => ({
            name: i.product_name,
            sku: i.sku,
            quantity: i.quantity,
            unitPrice: i.unit_price,
          })),
          subtotal: totalAmount,
          paymentMethod: "cod",
          weightGrams: totalWeightGrams,
        });

        await admin.from("shipments").insert({
          order_id: createdOrder.id,
          shiprocket_order_id: sr.shiprocketOrderId,
          shiprocket_shipment_id: sr.shiprocketShipmentId,
          awb_code: sr.awbCode,
          courier_name: sr.courierName ?? quote.courierName,
          courier_company_id: quote.courierCompanyId,
          status: sr.configured ? "created" : "pending_configuration",
          estimated_delivery: quote.estimatedDays,
          raw_response: sr.raw,
        });
      } catch (err) {
        await logServerError("create-order.cod-shiprocket", err, {
          orderNumber,
        });
      }

      await sendOrderConfirmationEmail({
        to: email,
        orderNumber,
        customerName: input.shippingAddress.full_name,
        items: orderItemsPayload.map((i) => ({
          productName: i.product_name,
          variantLabel: i.variant_label,
          quantity: i.quantity,
          lineTotal: i.line_total,
        })),
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        paymentMethod: "cod",
      });

      return NextResponse.json({
        orderId: createdOrder.id,
        orderNumber,
        paymentMethod: "cod",
        confirmed: true,
        totalAmount,
      });
    }

    // 5B. Razorpay Order Creation
    const razorpay = getRazorpayClient();
    const amountInPaise = Math.round(totalAmount * 100);
    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: orderNumber,
      notes: {
        internal_order_id: createdOrder.id,
        order_number: orderNumber,
      },
    });

    await admin.from("payments").insert({
      order_id: createdOrder.id,
      razorpay_order_id: rzpOrder.id,
      amount: totalAmount,
      currency: "INR",
      status: "Pending",
      raw_payload: rzpOrder as unknown as Record<string, unknown>,
    });

    return NextResponse.json({
      orderId: createdOrder.id,
      orderNumber,
      paymentMethod: "razorpay",
      razorpayOrderId: rzpOrder.id,
      amount: amountInPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      breakdown: {
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        estimatedDays: quote.estimatedDays,
      },
    });
  } catch (error) {
    await logServerError("api.payments.create-order", error);
    return NextResponse.json(
      { error: "Unable to initiate checkout order." },
      { status: 500 }
    );
  }
}
