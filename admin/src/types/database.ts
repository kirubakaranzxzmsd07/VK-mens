export type AppRole = "customer" | "admin" | "super_admin";
export type PaymentStatus = "Pending" | "Authorized" | "Captured" | "Failed" | "Refunded";
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";
export type ReturnType = "return" | "exchange";
export type ReturnStatus =
  | "requested"
  | "approved"
  | "pickup_scheduled"
  | "received"
  | "refunded"
  | "rejected";

export type ProductImageType =
  | "front"
  | "back"
  | "side"
  | "model"
  | "fabric"
  | "lifestyle";

export type ProductImageSource =
  | "brand"
  | "cloudinary"
  | "pixabay_inspiration"
  | "unsplash_inspiration";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  banner_url?: string | null;
  subcategory_tags?: string[];
  cloudinary_public_id?: string | null;
  parent_id: string | null;
  display_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  cloudinary_public_id?: string | null;
  image_type?: ProductImageType;
  is_approved?: boolean;
  source?: ProductImageSource;
  alt_text: string | null;
  colour: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface InventoryRecord {
  id: string;
  variant_id: string;
  quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  colour: string;
  colour_hex: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  price_adjustment?: number;
  weight_grams: number;
  is_available: boolean;
  inventory?: InventoryRecord | null;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku?: string | null;
  brand?: string;
  subtitle: string | null;
  description: string;
  fabric_care: string | null;
  fit_notes: string | null;
  base_price: number;
  compare_at_price: number | null;
  discount_percentage?: number;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller?: boolean;
  is_active: boolean;
  is_sample_catalog?: boolean;
  video_url?: string | null;
  collection_tags?: string[];
  fit_type?: string | null;
  popularity_score?: number;
  created_at?: string;
  updated_at?: string;
  category?: Category | null;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface HomepageBanner {
  id: string;
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  cta_label: string;
  cta_href: string;
  image_url: string | null;
  placement: "hero" | "campaign" | "announcement";
  sort_order: number;
  is_active: boolean;
}

export interface LookbookEntry {
  id: string;
  title: string;
  season: string;
  caption: string | null;
  image_url: string | null;
  featured_product_slugs: string[];
  sort_order: number;
  is_active: boolean;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export interface CartItemLocal {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  size: string;
  colour: string;
  colourHex: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  imageUrl: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  /** Each customer (email, phone or account) can use it only once */
  once_per_customer?: boolean;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id?: string | null;
  reviewer_name: string;
  reviewer_email?: string | null;
  rating: number;
  title: string;
  comment: string;
  fit_feedback?: "runs_small" | "true_to_size" | "runs_large" | null;
  is_verified_purchase: boolean;
  is_approved: boolean;
  helpful_count: number;
  created_at: string;
}

export interface RefundRecord {
  id: string;
  order_id: string;
  payment_id: string | null;
  razorpay_refund_id: string | null;
  amount: number;
  reason: string | null;
  status: "pending" | "processed" | "failed";
  created_at: string;
}

export interface AdminActivityLog {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
