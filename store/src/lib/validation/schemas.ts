import { z } from "zod";

export const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit Indian PIN code");

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, "Please enter a valid Indian mobile number");

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  phone: indianPhoneSchema,
  line1: z.string().trim().min(4, "Address line 1 is required").max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  postal_code: indianPincodeSchema,
  country: z.string().trim().min(2).max(60).default("India"),
  is_default: z.boolean().optional().default(false),
});

export const checkoutItemSchema = z.object({
  variantId: z.string().uuid("Invalid variant ID"),
  quantity: z.number().int().min(1).max(20),
});

export const createOrderSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  phone: indianPhoneSchema,
  shippingAddress: addressSchema.omit({ label: true, is_default: true }),
  items: z.array(checkoutItemSchema).min(1, "Cart cannot be empty").max(50),
  couponCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(["razorpay", "cod"]).default("razorpay"),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().trim().min(5),
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  source: z.string().trim().max(40).default("footer"),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().max(20).optional().nullable(),
  subject: z.string().trim().min(3, "Subject is required").max(160),
  reportType: z.string().trim().max(60).optional().nullable(),
  orderNumber: z.string().trim().max(40).optional().nullable(),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});

export const returnRequestSchema = z.object({
  orderId: z.string().trim().min(2).max(120),
  orderNumber: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().optional().nullable(),
  type: z.enum(["return", "exchange", "issue_report"]),
  reason: z.string().trim().min(3).max(200),
  details: z.string().trim().max(1500).optional().nullable(),
  items: z
    .array(
      z.object({
        sku: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export const productImageTypeSchema = z.enum([
  "front",
  "back",
  "side",
  "model",
  "fabric",
  "lifestyle",
]);

export const productImageInputSchema = z.object({
  url: z.string().trim().min(1),
  cloudinary_public_id: z.string().trim().max(300).nullable().optional(),
  image_type: productImageTypeSchema.default("front"),
  is_approved: z.boolean().default(true),
  source: z
    .enum(["brand", "cloudinary", "pixabay_inspiration", "unsplash_inspiration"])
    .default("brand"),
  alt_text: z.string().trim().max(240).nullable().optional(),
  colour: z.string().trim().max(60).nullable().optional(),
  sort_order: z.number().int().min(0).max(20).default(0),
  is_primary: z.boolean().default(false),
});

export const productAdminSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160),
  sku: z.string().trim().min(2).max(64).nullable().optional(),
  brand: z.string().trim().min(2).max(80).default("VK FOR MEN"),
  category_id: z.string().uuid().nullable().optional(),
  subtitle: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(5000).default(""),
  fabric_care: z.string().trim().max(1000).nullable().optional(),
  fit_notes: z.string().trim().max(500).nullable().optional(),
  base_price: z.number().nonnegative(),
  compare_at_price: z.number().nonnegative().nullable().optional(),
  discount_percentage: z.number().int().min(0).max(95).default(0),
  is_featured: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_active: z.boolean().default(true),
  video_url: z.string().trim().max(500).nullable().optional(),
  collection_tags: z.array(z.string().trim().max(60)).optional(),
  fit_type: z.string().trim().max(60).nullable().optional(),
  image_url: z.string().trim().min(1).optional(),
  images: z.array(productImageInputSchema).max(6).optional(),
  variants: z
    .array(
      z.object({
        size: z.string().trim().min(1).max(20),
        colour: z.string().trim().min(1).max(40),
        colour_hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default("#111111"),
        sku: z.string().trim().min(2).max(64),
        price: z.number().nonnegative(),
        compare_at_price: z.number().nonnegative().nullable().optional(),
        price_adjustment: z.number().default(0),
        quantity: z.number().int().min(0).default(10),
        weight_grams: z.number().int().min(50).default(450),
      })
    )
    .optional(),
});

export const categoryAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  image_url: z.string().trim().nullable().optional(),
  banner_url: z.string().trim().nullable().optional(),
  subcategory_tags: z.array(z.string().trim().max(60)).optional(),
  display_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const couponAdminSchema = z.object({
  code: z.string().trim().min(3).max(40).transform((s) => s.toUpperCase()),
  description: z.string().trim().max(240).nullable().optional(),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.number().positive(),
  min_order_amount: z.number().min(0).default(0),
  max_discount_amount: z.number().min(0).nullable().optional(),
  usage_limit: z.number().int().positive().nullable().optional(),
  once_per_customer: z.boolean().default(false),
  is_active: z.boolean().default(true),
});
