"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Layers,
  Percent,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  Upload,
  Users,
  X,
} from "lucide-react";
import { formatINR, slugify } from "@/lib/utils";
import { getOptimizedImageUrl } from "@/lib/media/cloudinary-urls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ProductEditPreviewModal,
  StagedGalleryEditor,
  type StagedProductImage,
} from "@/components/admin/product-gallery-manager";
import type {
  Category,
  Coupon,
  HomepageBanner,
  LookbookEntry,
  Product,
} from "@/types/database";

function nextDemoAwbCode(): string {
  return `SR-IND-${Date.now().toString().slice(-6)}`;
}

interface AdminOrderRow {
  id: string;
  order_number: string;
  email: string;
  phone?: string | null;
  total_amount: number;
  subtotal?: number;
  discount_amount?: number;
  shipping_fee?: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  notes?: string | null;
  shipping_address_snapshot?: {
    full_name?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
  } | null;
  created_at: string;
  items?: Array<{
    id: string;
    product_name: string;
    variant_label: string;
    sku?: string;
    quantity: number;
    line_total: number;
  }>;
  payments?: Array<{
    razorpay_order_id: string | null;
    razorpay_payment_id: string | null;
    status: string;
    method: string | null;
  }>;
  shipments?: Array<{
    id: string;
    awb_code: string | null;
    courier_name: string | null;
    status: string;
    shiprocket_shipment_id: string | null;
  }>;
}

interface AdminProps {
  adminEmail: string;
  demoMode?: boolean;
  products: Product[];
  categories: Category[];
  orders: AdminOrderRow[];
  customers: Array<{
    id: string;
    email: string;
    full_name: string | null;
    phone: string | null;
    is_blocked?: boolean;
    created_at: string;
  }>;
  coupons: Coupon[];
  returns: Array<{
    id: string;
    order_number?: string;
    type: string;
    reason: string;
    details?: string | null;
    email?: string | null;
    status: string;
    created_at: string;
    order?: { order_number: string } | null;
  }>;
  banners: HomepageBanner[];
  lookbook: LookbookEntry[];
  subscribers: Array<{
    id: string;
    email: string;
    status: string;
    source: string;
    created_at: string;
  }>;
  messages: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    subject: string;
    report_type?: string | null;
    order_number?: string | null;
    message: string;
    status?: string;
    created_at: string;
  }>;
}

type AdminTab =
  | "overview"
  | "products"
  | "inventory"
  | "orders"
  | "customers"
  | "coupons"
  | "cms";

export function AdminDashboardClient(props: AdminProps) {
  const router = useRouter();
  const isDemo = Boolean(props.demoMode);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [feedback, setFeedback] = useState("");

  // Live reactive workspace state
  const [productsState, setProductsState] = useState<Product[]>(props.products);
  const [categoriesState, setCategoriesState] = useState<Category[]>(props.categories);
  const [ordersState, setOrdersState] = useState<AdminOrderRow[]>(props.orders);
  const [customersState, setCustomersState] = useState(props.customers);
  const [couponsState, setCouponsState] = useState<Coupon[]>(props.coupons);
  const [returnsState, setReturnsState] = useState(props.returns);
  const [bannersState, setBannersState] = useState<HomepageBanner[]>(props.banners);
  const [lookbookState, setLookbookState] = useState<LookbookEntry[]>(props.lookbook);
  const [messagesState, setMessagesState] = useState(props.messages);
  const [subscribersState, setSubscribersState] = useState(props.subscribers);
  const [syncing, setSyncing] = useState(false);

  // Filters
  const [productQuery, setProductQuery] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("all");
  const [productStatusFilter, setProductStatusFilter] = useState<"all" | "active" | "draft">("all");
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderSubView, setOrderSubView] = useState<"orders" | "returns">("orders");
  const [customerQuery, setCustomerQuery] = useState("");

  // Product Form
  const [newProd, setNewProd] = useState({
    name: "",
    slug: "",
    category_id: props.categories[0]?.id ?? "",
    brand: "VK FOR MEN",
    subtitle: "",
    description: "",
    fabric_care: "",
    base_price: 799,
    compare_at_price: 999,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: false,
    size: "M",
    colour: "Obsidian Black",
    colour_hex: "#11100F",
    sku: "",
    quantity: 12,
  });
  const [stagedImages, setStagedImages] = useState<StagedProductImage[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [assetUploading, setAssetUploading] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderRow | null>(null);
  const [refundOrder, setRefundOrder] = useState<AdminOrderRow | null>(null);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState("Customer refund requested");

  // Category Form
  const [newCat, setNewCat] = useState({
    name: "",
    slug: "",
    description: "",
    image_url: "",
    display_order: props.categories.length + 1,
  });

  // Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: 10,
    min_order_amount: 599,
    once_per_customer: false,
  });

  // CMS Forms
  const [newBanner, setNewBanner] = useState({
    title: "",
    subtitle: "",
    eyebrow: "VK FOR MEN",
    image_url: "",
    placement: "hero" as "hero" | "campaign",
  });
  const [newLook, setNewLook] = useState({
    title: "",
    season: "Collection 01",
    caption: "",
    image_url: "",
  });
  const [bannerSlideIdx, setBannerSlideIdx] = useState(0);
  const [lookbookSlideIdx, setLookbookSlideIdx] = useState(0);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(""), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  const syncFromStore = useCallback(async (manual = false) => {
    if (manual) setSyncing(true);
    try {
      const res = await fetch("/api/admin/sync", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.orders)) setOrdersState(data.orders);
      if (Array.isArray(data.returns)) setReturnsState(data.returns);
      if (Array.isArray(data.messages)) setMessagesState(data.messages);
      if (Array.isArray(data.subscribers)) setSubscribersState(data.subscribers);
      if (Array.isArray(data.customers)) setCustomersState(data.customers);
      if (manual) setFeedback("Synced latest orders, returns & reports from Store.");
    } catch {
      if (manual) setFeedback("Sync failed. Verify admin server is running.");
    } finally {
      if (manual) setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void syncFromStore(false);
      }
    }, 30000); // every 30 s is enough and keeps database load low
    return () => clearInterval(interval);
  }, [syncFromStore]);

  async function postPreviewSync(payload: Record<string, unknown>) {
    await fetch("/api/admin/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }

  // Derived analytics metrics
  const validOrders = ordersState.filter(
    (o) => !["cancelled", "refunded", "pending_payment"].includes(o.order_status)
  );
  const confirmedRevenue = validOrders.reduce(
    (sum, o) => sum + Number(o.total_amount),
    0
  );
  const [nowTs] = useState<number>(() => Date.now());
  const todayStr = new Date(nowTs).toISOString().slice(0, 10);
  const todayRevenue = validOrders
    .filter((o) => o.created_at.slice(0, 10) === todayStr)
    .reduce((sum, o) => sum + Number(o.total_amount), 0);
  const monthlyRevenue = validOrders
    .filter((o) => nowTs - new Date(o.created_at).getTime() <= 30 * 86_400_000)
    .reduce((sum, o) => sum + Number(o.total_amount), 0);
  const cancelledOrdersCount = ordersState.filter((o) =>
    ["cancelled", "refunded"].includes(o.order_status)
  ).length;

  const dailyChartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(nowTs - (6 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const rev = validOrders
      .filter((o) => o.created_at.slice(0, 10) === key)
      .reduce((sum, o) => sum + Number(o.total_amount), 0);
    return {
      label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      revenue: rev,
    };
  });
  const maxDailyRevenue = Math.max(1000, ...dailyChartData.map((d) => d.revenue));

  const allVariants = productsState.flatMap((p) =>
    p.variants.map((v) => ({ ...v, productName: p.name }))
  );
  const lowStockVariants = allVariants.filter(
    (v) => (v.inventory?.quantity ?? 0) <= (v.inventory?.low_stock_threshold ?? 4)
  );

  // Filtered collections for workspaces
  const filteredProducts = productsState.filter((p) => {
    const q = productQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.sku ?? "").toLowerCase().includes(q) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(q));
    const matchesCat =
      productCatFilter === "all" || p.category?.id === productCatFilter;
    const matchesStatus =
      productStatusFilter === "all" ||
      (productStatusFilter === "active" && p.is_active) ||
      (productStatusFilter === "draft" && !p.is_active);
    return matchesQ && matchesCat && matchesStatus;
  });

  const filteredInventory = allVariants.filter((v) => {
    const q = inventoryQuery.trim().toLowerCase();
    const qty = v.inventory?.quantity ?? 0;
    const matchesQ =
      !q ||
      v.sku.toLowerCase().includes(q) ||
      v.productName.toLowerCase().includes(q) ||
      v.colour.toLowerCase().includes(q);
    const matchesLow = !lowStockOnly || qty <= (v.inventory?.low_stock_threshold ?? 4);
    return matchesQ && matchesLow;
  });

  const filteredOrders = ordersState.filter((o) => {
    const q = orderQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      (o.shipping_address_snapshot?.full_name ?? "").toLowerCase().includes(q);
    const matchesStatus =
      orderStatusFilter === "all" || o.order_status === orderStatusFilter;
    return matchesQ && matchesStatus;
  });

  const filteredCustomers = customersState.filter((c) => {
    const q = customerQuery.trim().toLowerCase();
    return (
      !q ||
      (c.full_name ?? "").toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone ?? "").includes(q)
    );
  });

  // Action Handlers
  async function uploadSingleFolderAsset(
    file: File | undefined,
    folderType: "categories" | "banners" | "lookbooks",
    entityId: string,
    onUrl: (url: string) => void
  ) {
    if (!file) return;
    if (isDemo) {
      onUrl(URL.createObjectURL(file));
      setFeedback(`Loaded local ${folderType} image preview.`);
      return;
    }
    setAssetUploading(folderType);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folderType", folderType);
      fd.append("entityId", entityId);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onUrl(data.url);
      setFeedback(`Uploaded to ${folderType}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Upload error");
    } finally {
      setAssetUploading(null);
    }
  }

  async function submitNewProduct(publishNow: boolean) {
    if (!newProd.name.trim()) {
      setFeedback("Product name is required.");
      return;
    }
    if (Number(newProd.base_price) > 999) {
      setFeedback("Keep selling price at or under ₹999 to match store pricing.");
      return;
    }
    setFeedback(publishNow ? "Publishing product..." : "Saving draft...");
    const productSlug = newProd.slug || slugify(newProd.name);
    const skuCode =
      newProd.sku.trim() || `VK-${Date.now().toString().slice(-6)}`;

    if (isDemo) {
      const matchedCat =
        categoriesState.find((c) => c.id === newProd.category_id) ??
        categoriesState[0] ??
        null;
      const prodId = `demo-prod-${Date.now()}`;
      const newEntry: Product = {
        id: prodId,
        category_id: matchedCat?.id ?? null,
        name: newProd.name,
        slug: productSlug,
        sku: skuCode,
        brand: newProd.brand || "VK FOR MEN",
        subtitle: newProd.subtitle || null,
        description: newProd.description || "Editorial VK FOR MEN silhouette.",
        fabric_care: newProd.fabric_care || null,
        fit_notes: null,
        base_price: Number(newProd.base_price),
        compare_at_price: newProd.compare_at_price
          ? Number(newProd.compare_at_price)
          : null,
        is_featured: newProd.is_featured,
        is_new_arrival: newProd.is_new_arrival,
        is_best_seller: newProd.is_best_seller,
        is_active: publishNow,
        category: matchedCat,
        images: stagedImages.map((img, i) => ({
          id: `demo-img-${Date.now()}-${i}`,
          product_id: prodId,
          url: img.url,
          image_type: img.image_type,
          is_approved: img.is_approved,
          source: img.source,
          alt_text: img.alt_text || newProd.name,
          colour: img.colour || newProd.colour,
          sort_order: i,
          is_primary: img.is_primary,
        })),
        variants: [
          {
            id: `demo-var-${Date.now()}`,
            product_id: prodId,
            size: newProd.size,
            colour: newProd.colour,
            colour_hex: newProd.colour_hex,
            sku: skuCode,
            price: Number(newProd.base_price),
            compare_at_price: newProd.compare_at_price
              ? Number(newProd.compare_at_price)
              : null,
            weight_grams: 450,
            is_available: Number(newProd.quantity) > 0,
            inventory: {
              id: `demo-inv-${Date.now()}`,
              variant_id: `demo-var-${Date.now()}`,
              quantity: Number(newProd.quantity),
              reserved_quantity: 0,
              low_stock_threshold: 4,
            },
          },
        ],
      };
      setProductsState((prev) => [newEntry, ...prev]);
      setFeedback(publishNow ? "Product published." : "Saved as draft.");
      setNewProd({
        ...newProd,
        name: "",
        slug: "",
        sku: "",
        subtitle: "",
        description: "",
      });
      setStagedImages([]);
      return;
    }

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProd.name,
        slug: productSlug,
        sku: skuCode,
        brand: newProd.brand || "VK FOR MEN",
        category_id: newProd.category_id || null,
        subtitle: newProd.subtitle || null,
        description: newProd.description,
        fabric_care: newProd.fabric_care || null,
        base_price: Number(newProd.base_price),
        compare_at_price: newProd.compare_at_price
          ? Number(newProd.compare_at_price)
          : null,
        is_featured: newProd.is_featured,
        is_new_arrival: newProd.is_new_arrival,
        is_best_seller: newProd.is_best_seller,
        is_active: publishNow,
        images: stagedImages.map((img, i) => ({
          url: img.url,
          cloudinary_public_id: img.cloudinary_public_id ?? null,
          image_type: img.image_type,
          is_approved: img.is_approved,
          source: img.source,
          alt_text: img.alt_text || newProd.name,
          colour: img.colour || newProd.colour,
          sort_order: i,
          is_primary: img.is_primary,
        })),
        variants: [
          {
            size: newProd.size,
            colour: newProd.colour,
            colour_hex: newProd.colour_hex,
            sku: skuCode,
            price: Number(newProd.base_price),
            quantity: Number(newProd.quantity),
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Failed to create product");
      return;
    }
    setFeedback(publishNow ? "Product published live." : "Product saved as Draft.");
    setNewProd({
      ...newProd,
      name: "",
      slug: "",
      sku: "",
      subtitle: "",
      description: "",
    });
    setStagedImages([]);
    router.refresh();
  }

  async function handleToggleProductActive(product: Product) {
    if (isDemo) {
      setProductsState((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: !p.is_active } : p))
      );
      setFeedback(!product.is_active ? "Product published." : "Moved to draft.");
      return;
    }
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: product.id, is_active: !product.is_active }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(!product.is_active ? "Product published." : "Product disabled.");
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to update product status.");
    }
  }

  async function handleDeleteProduct(id: string) {
    if (isDemo) {
      setProductsState((prev) => prev.filter((p) => p.id !== id));
      setFeedback("Product deleted.");
      return;
    }
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback("Product deleted.");
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to delete product.");
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (isDemo) {
      const cat: Category = {
        id: `demo-cat-${Date.now()}`,
        name: newCat.name,
        slug: newCat.slug || slugify(newCat.name),
        description: newCat.description || null,
        image_url: newCat.image_url || null,
        parent_id: null,
        display_order: Number(newCat.display_order) || categoriesState.length + 1,
        is_active: true,
      };
      setCategoriesState((prev) => [...prev, cat]);
      setNewCat({ ...newCat, name: "", slug: "", description: "", image_url: "" });
      setFeedback("Category created.");
      return;
    }
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newCat,
        slug: newCat.slug || slugify(newCat.name),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback("Category created.");
      setNewCat({ ...newCat, name: "", slug: "", description: "", image_url: "" });
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to create category.");
    }
  }

  async function handleDeleteCategory(id: string) {
    if (isDemo) {
      setCategoriesState((prev) => prev.filter((c) => c.id !== id));
      setFeedback("Category removed.");
      return;
    }
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback("Category removed.");
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to delete category.");
    }
  }

  async function handleUpdateInventory(variantId: string, quantity: number) {
    if (isDemo) {
      setProductsState((prev) =>
        prev.map((p) => ({
          ...p,
          variants: p.variants.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  is_available: quantity > 0,
                  inventory: {
                    id: v.inventory?.id ?? `inv-${variantId}`,
                    variant_id: variantId,
                    quantity,
                    reserved_quantity: v.inventory?.reserved_quantity ?? 0,
                    low_stock_threshold: v.inventory?.low_stock_threshold ?? 4,
                  },
                }
              : v
          ),
        }))
      );
      setFeedback(`Stock updated to ${quantity} units.`);
      return;
    }
    const res = await fetch("/api/admin/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, quantity }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback("Inventory updated.");
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to update inventory.");
    }
  }

  async function handleUpdateOrderStatus(orderId: string, orderStatus: string) {
    if (isDemo) {
      setOrdersState((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, order_status: orderStatus } : o))
      );
      await postPreviewSync({ action: "order_status", orderId, orderStatus });
      setFeedback(`Order status updated to ${orderStatus}.`);
      return;
    }
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, orderStatus }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(`Order status updated to ${orderStatus}.`);
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to update order status.");
    }
  }

  async function handleShipmentAction(
    shipmentId: string,
    action: "assign_awb" | "refresh_tracking",
    orderId?: string
  ) {
    if (isDemo) {
      const nextStatus = action === "assign_awb" ? "awb_assigned" : "in_transit";
      const targetOrder = ordersState.find(
        (o) =>
          (orderId && o.id === orderId) ||
          o.shipments?.some((s) => s.id === shipmentId)
      );
      if (targetOrder) {
        const existingShip = targetOrder.shipments?.[0];
        const finalAwb = existingShip?.awb_code || nextDemoAwbCode();
        const finalCourier = existingShip?.courier_name || "Blue Dart Air Express";
        setOrdersState((prev) =>
          prev.map((o) =>
            o.id === targetOrder.id
              ? {
                  ...o,
                  order_status: action === "assign_awb" ? "shipped" : o.order_status,
                  shipments:
                    o.shipments && o.shipments.length > 0
                      ? o.shipments.map((s) =>
                          s.id === shipmentId || (orderId && o.id === orderId)
                            ? {
                                ...s,
                                awb_code: finalAwb,
                                courier_name: finalCourier,
                                status: nextStatus,
                              }
                            : s
                        )
                      : [
                          {
                            id: shipmentId,
                            awb_code: finalAwb,
                            courier_name: finalCourier,
                            status: nextStatus,
                            shiprocket_shipment_id: `SR-${o.order_number}`,
                          },
                        ],
                }
              : o
          )
        );
        await postPreviewSync({
          action: "shipment_awb",
          orderId: targetOrder.id,
          awbCode: finalAwb,
          courierName: finalCourier,
          shipmentStatus: nextStatus,
        });
      }
      setFeedback(
        action === "assign_awb" ? "AWB assigned & order marked shipped." : "Tracking status refreshed."
      );
      return;
    }
    const res = await fetch("/api/admin/shipments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shipmentId, action }),
    });
    const data = await res.json();
    setFeedback(
      res.ok ? `Shipment action completed (${action}).` : data.error || "Failed"
    );
    router.refresh();
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = newCoupon.code.trim().toUpperCase();
    if (!code) return;
    if (isDemo) {
      setCouponsState((prev) => [
        {
          id: `demo-cp-${Date.now()}`,
          code,
          description: newCoupon.description || null,
          discount_type: newCoupon.discount_type,
          discount_value: Number(newCoupon.discount_value),
          min_order_amount: Number(newCoupon.min_order_amount),
          max_discount_amount: null,
          usage_limit: 500,
          used_count: 0,
          starts_at: null,
          expires_at: null,
          is_active: true,
          once_per_customer: newCoupon.once_per_customer,
        },
        ...prev,
      ]);
      setFeedback(`Coupon ${code} created.`);
      setNewCoupon({ ...newCoupon, code: "", description: "" });
      return;
    }
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newCoupon,
        code,
        discount_value: Number(newCoupon.discount_value),
        min_order_amount: Number(newCoupon.min_order_amount),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback("Coupon created.");
      setNewCoupon({ ...newCoupon, code: "", description: "" });
      router.refresh();
    } else {
      setFeedback(data?.error || "Failed to create coupon.");
    }
  }

  async function handleCmsCreate(kind: "banner" | "lookbook", e: React.FormEvent) {
    e.preventDefault();
    if (isDemo) {
      if (kind === "banner") {
        setBannersState((prev) => [
          ...prev,
          {
            id: `demo-banner-${Date.now()}`,
            title: newBanner.title,
            subtitle: newBanner.subtitle || null,
            eyebrow: newBanner.eyebrow,
            cta_label: "Explore Collection",
            cta_href: "/shop",
            image_url: newBanner.image_url,
            placement: newBanner.placement,
            sort_order: prev.length + 1,
            is_active: true,
          },
        ]);
        setNewBanner({ ...newBanner, title: "", subtitle: "", image_url: "" });
      } else {
        setLookbookState((prev) => [
          ...prev,
          {
            id: `demo-look-${Date.now()}`,
            title: newLook.title,
            season: newLook.season,
            caption: newLook.caption || null,
            image_url: newLook.image_url,
            featured_product_slugs: [],
            sort_order: prev.length + 1,
            is_active: true,
          },
        ]);
        setNewLook({ ...newLook, title: "", caption: "", image_url: "" });
      }
      setFeedback(`Published ${kind} update.`);
      return;
    }
    const payload =
      kind === "banner"
        ? { kind: "banner", ...newBanner }
        : { kind: "lookbook", ...newLook };
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(`CMS ${kind} published.`);
      if (kind === "banner") {
        setNewBanner({ ...newBanner, title: "", subtitle: "", image_url: "" });
      } else {
        setNewLook({ ...newLook, title: "", caption: "", image_url: "" });
      }
      router.refresh();
    } else {
      setFeedback(data?.error || `Failed to publish ${kind}.`);
    }
  }

  async function handleDeleteCms(kind: "banner" | "lookbook", id: string) {
    if (isDemo) {
      if (kind === "banner") {
        setBannersState((prev) => prev.filter((item) => item.id !== id));
      } else {
        setLookbookState((prev) => prev.filter((item) => item.id !== id));
      }
      setFeedback(`Removed ${kind}.`);
      return;
    }
    const res = await fetch(
      `/api/admin/cms?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(`Removed ${kind}.`);
      router.refresh();
    } else {
      setFeedback(data?.error || `Failed to remove ${kind}.`);
    }
  }

  async function handleSubmitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundOrder) return;
    if (isDemo) {
      setOrdersState((prev) =>
        prev.map((o) =>
          o.id === refundOrder.id
            ? { ...o, order_status: "refunded", payment_status: "Refunded" }
            : o
        )
      );
      await postPreviewSync({ action: "refund", orderId: refundOrder.id });
      setFeedback(`Refund logged for ${refundOrder.order_number}.`);
      setRefundOrder(null);
      return;
    }
    setFeedback("Processing refund...");
    const res = await fetch("/api/admin/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: refundOrder.id,
        amount: Number(refundAmount),
        reason: refundReason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Refund failed");
      return;
    }
    setFeedback(
      `Refund processed${data.razorpayRefundId ? ` (${data.razorpayRefundId})` : ""}.`
    );
    setRefundOrder(null);
    router.refresh();
  }

  async function handleToggleCustomerBlock(userId: string, isBlocked: boolean) {
    if (isDemo) {
      setCustomersState((prev) =>
        prev.map((c) => (c.id === userId ? { ...c, is_blocked: !isBlocked } : c))
      );
      await postPreviewSync({
        action: "customer_block",
        userId,
        isBlocked: !isBlocked,
      });
      setFeedback(!isBlocked ? "Customer blocked." : "Customer unblocked.");
      return;
    }
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isBlocked: !isBlocked }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(!isBlocked ? "Customer blocked." : "Customer unblocked.");
      router.refresh();
    } else {
      setFeedback(data.error || "Failed to update customer status");
    }
  }

  async function handleUpdateMessageStatus(
    messageId: string,
    status: "new" | "in_review" | "resolved"
  ) {
    setMessagesState((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, status } : m))
    );
    const res = await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, status }),
    });
    const d = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(`Report marked ${status.replace("_", " ")}.`);
      if (!isDemo) router.refresh();
    } else {
      setFeedback(d?.error || "Failed to update report status.");
    }
  }

  async function handleUpdateReturnStatus(returnId: string, status: string) {
    if (isDemo) {
      setReturnsState((prev) =>
        prev.map((ret) => (ret.id === returnId ? { ...ret, status } : ret))
      );
      await postPreviewSync({ action: "return_status", returnId, status });
      setFeedback(`Return / report status updated to ${status}.`);
      return;
    }
    const res = await fetch("/api/admin/returns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnId, status }),
    });
    const d = await res.json().catch(() => null);
    if (res.ok) {
      setFeedback(`Return status updated to ${status}.`);
      router.refresh();
    } else {
      setFeedback(d?.error || "Failed to update return.");
    }
  }

  const unreadReportsCount =
    messagesState.filter((m) => !m.status || m.status === "new").length +
    returnsState.filter((r) => r.status === "requested").length;

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "products", label: `Products (${productsState.length})`, icon: Box },
    { id: "inventory", label: "Inventory & Categories", icon: Layers },
    {
      id: "orders",
      label: `Orders & Returns (${ordersState.length}/${returnsState.length})`,
      icon: ShoppingCart,
    },
    {
      id: "customers",
      label: `Customers & Inbox (${customersState.length}/${messagesState.length})`,
      icon: Users,
    },
    { id: "coupons", label: `Coupons (${couponsState.length})`, icon: Percent },
    { id: "cms", label: "Storefront CMS", icon: Truck },
  ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8 text-[#0D0A0C]">
      {feedback && (
        <div
          role="status"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex items-center justify-between gap-3 border border-[#CE936D] bg-[#0D0A0C] text-[#EAE1D5] px-4 py-3 text-xs shadow-xl sm:max-w-sm"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            aria-label="Dismiss notification"
            className="text-[#EAE1D5]/70 hover:text-white cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-[#CE936D]/60 pb-5 sm:pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            VK FOR MEN &middot; Store Operations
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal">
            Atelier Admin Console
          </h1>
          <p className="text-xs text-[#39303C]">
            {isDemo
              ? "Live Sync Preview Workspace (receives orders & reports from Store automatically)"
              : `Signed in as administrator: ${props.adminEmail}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {unreadReportsCount > 0 && (
            <button
              type="button"
              onClick={() => setTab("customers")}
              className="inline-flex items-center gap-1.5 border border-[#D44725] bg-[#D44725]/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#D44725] font-medium hover:bg-[#D44725] hover:text-[#EAE1D5] transition-colors cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{unreadReportsCount} New Report(s)</span>
            </button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={syncing}
            onClick={() => syncFromStore(true)}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : "Sync Latest"}</span>
          </Button>
          {tab !== "products" && (
            <Button
              type="button"
              size="sm"
              onClick={() => setTab("products")}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Product</span>
            </Button>
          )}
        </div>
      </div>

      {/* Navigation Tabs — Single row on desktop, horizontal scroll on mobile */}
      <div className="border-b border-[#CE936D]/45 pb-3">
        <nav
          aria-label="Admin Console Sections"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === id
                  ? "bg-[#D44725] text-[#EAE1D5]"
                  : "bg-[#E7CBB4]/45 text-[#0D0A0C] border border-[#CE936D]/60 hover:bg-[#EAE1D5]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* 1. OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#39303C]">
                Today&apos;s Revenue
              </p>
              <p className="font-serif text-3xl mt-2 text-[#D44725]">
                {formatINR(todayRevenue)}
              </p>
              <p className="text-[11px] text-[#39303C] mt-1">
                30-Day: {formatINR(monthlyRevenue)}
              </p>
            </div>
            <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#39303C]">
                Confirmed Revenue
              </p>
              <p className="font-serif text-3xl mt-2">{formatINR(confirmedRevenue)}</p>
              <p className="text-[11px] text-[#39303C] mt-1">
                {validOrders.length} active orders
              </p>
            </div>
            <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#39303C]">
                Total Orders
              </p>
              <p className="font-serif text-3xl mt-2">{ordersState.length}</p>
              <p className="text-[11px] text-[#39303C] mt-1">
                {cancelledOrdersCount} cancelled / refunded
              </p>
            </div>
            <div className="bg-[#E7CBB4]/40 border border-[#CE936D]/60 p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#39303C]">
                Inventory Health
              </p>
              <p className="font-serif text-3xl mt-2">
                {allVariants.length} SKUs
              </p>
              <p className="text-[11px] text-[#D44725] mt-1 font-medium">
                {lowStockVariants.length} low-stock alert(s)
              </p>
            </div>
          </div>

          {/* 7-Day Revenue Bar Chart */}
          <div className="bg-[#F5EFE6] border border-[#CE936D]/60 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D44725]">
                  7-Day Sales Velocity
                </p>
                <h2 className="font-serif text-2xl">Daily Store Revenue</h2>
              </div>
              <span className="text-xs text-[#39303C]">
                {productsState.length} products &middot; {customersState.length} clients
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 700 180"
                className="w-full min-w-[520px] h-44"
                role="img"
                aria-label="7-Day Revenue Bar Chart"
              >
                {dailyChartData.map((d, idx) => {
                  const barH = Math.max(
                    6,
                    Math.round((d.revenue / maxDailyRevenue) * 110)
                  );
                  const x = idx * 96 + 32;
                  const y = 135 - barH;
                  return (
                    <g key={d.label}>
                      <rect
                        x={x}
                        y={y}
                        width={46}
                        height={barH}
                        fill={d.revenue > 0 ? "#D44725" : "#E7CBB4"}
                        rx={2}
                      />
                      <text
                        x={x + 23}
                        y={y - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#0D0A0C"
                      >
                        ₹{d.revenue}
                      </text>
                      <text
                        x={x + 23}
                        y={158}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#39303C"
                      >
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Action Queue: Recent Orders + Customer Reports + Low Stock Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl">Recent Orders</h3>
                <Button size="sm" variant="outline" onClick={() => setTab("orders")}>
                  Manage All
                </Button>
              </div>
              <div className="space-y-3">
                {ordersState.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    className="bg-[#EAE1D5] border border-[#CE936D]/50 p-3.5 flex items-center justify-between text-xs gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-semibold truncate">{o.order_number}</p>
                      <p className="text-[#39303C] truncate">
                        {o.shipping_address_snapshot?.full_name || o.email} &middot;{" "}
                        {o.payment_method.toUpperCase()}
                      </p>
                    </div>
                    <div className="text-right space-y-1 shrink-0">
                      <p className="font-medium">{formatINR(Number(o.total_amount))}</p>
                      <Badge variant="bronze">{o.order_status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl">Customer Reports</h3>
                <Button size="sm" variant="outline" onClick={() => setTab("customers")}>
                  View Inbox
                </Button>
              </div>
              <div className="space-y-3">
                {messagesState.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#EAE1D5] border border-[#CE936D]/50 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold truncate">{m.subject}</p>
                      <Badge
                        variant={
                          m.status === "resolved"
                            ? "success"
                            : m.status === "in_review"
                              ? "bronze"
                              : "danger"
                        }
                      >
                        {m.status || "new"}
                      </Badge>
                    </div>
                    <p className="text-[#39303C] truncate">
                      {m.name} ({m.email})
                      {m.order_number ? ` · ${m.order_number}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl">Low Stock Alerts</h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setLowStockOnly(true);
                    setTab("inventory");
                  }}
                >
                  Open Inventory
                </Button>
              </div>
              {lowStockVariants.length === 0 ? (
                <p className="text-xs text-[#39303C] py-6">
                  All {allVariants.length} variants are comfortably stocked.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {lowStockVariants.slice(0, 5).map((v) => {
                    const qty = v.inventory?.quantity ?? 0;
                    return (
                      <div
                        key={v.id}
                        className="bg-[#EAE1D5] border border-[#CE936D]/50 p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{v.productName}</p>
                          <p className="text-[#39303C]">
                            {v.sku} &middot; {v.colour} / {v.size}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="danger">{qty} left</Badge>
                          <button
                            type="button"
                            onClick={() => handleUpdateInventory(v.id, qty + 5)}
                            className="border border-[#CE936D] bg-[#F5EFE6] px-2.5 py-1 hover:bg-[#D44725] hover:text-[#EAE1D5] cursor-pointer"
                          >
                            +5 Stock
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS */}
      {tab === "products" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitNewProduct(true);
            }}
            className="lg:col-span-5 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4 h-fit"
          >
            <h2 className="font-serif text-2xl">Add New Product</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) =>
                  setNewProd({
                    ...newProd,
                    name: e.target.value,
                    slug: slugify(e.target.value),
                  })
                }
              />
              <Input
                placeholder="Brand (e.g. VK FOR MEN)"
                value={newProd.brand}
                onChange={(e) =>
                  setNewProd({ ...newProd, brand: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newProd.category_id}
                onChange={(e) =>
                  setNewProd({ ...newProd, category_id: e.target.value })
                }
                className="h-11 border border-[#CE936D]/70 bg-[#F5EFE6] px-3 text-xs"
              >
                {categoriesState.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                required
                max={999}
                placeholder="Price (≤ ₹999)"
                value={newProd.base_price}
                onChange={(e) =>
                  setNewProd({ ...newProd, base_price: Number(e.target.value) })
                }
              />
              <Input
                type="number"
                placeholder="MRP"
                value={newProd.compare_at_price}
                onChange={(e) =>
                  setNewProd({
                    ...newProd,
                    compare_at_price: Number(e.target.value),
                  })
                }
              />
            </div>

            <Input
              placeholder="Subtitle / Fabric Weight"
              value={newProd.subtitle}
              onChange={(e) =>
                setNewProd({ ...newProd, subtitle: e.target.value })
              }
            />
            <textarea
              rows={3}
              placeholder="Product Description"
              value={newProd.description}
              onChange={(e) =>
                setNewProd({ ...newProd, description: e.target.value })
              }
              className="w-full border border-[#CE936D]/70 bg-[#F5EFE6] p-3 text-xs focus:border-[#D44725] focus:outline-none"
            />

            <StagedGalleryEditor
              images={stagedImages}
              onChange={setStagedImages}
              entitySlug={newProd.slug || slugify(newProd.name || "product")}
              onFeedback={setFeedback}
              demoMode={isDemo}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Input
                placeholder="Size"
                value={newProd.size}
                onChange={(e) =>
                  setNewProd({ ...newProd, size: e.target.value })
                }
              />
              <Input
                placeholder="Colour"
                value={newProd.colour}
                onChange={(e) =>
                  setNewProd({ ...newProd, colour: e.target.value })
                }
              />
              <Input
                placeholder="SKU"
                value={newProd.sku}
                onChange={(e) =>
                  setNewProd({ ...newProd, sku: e.target.value })
                }
              />
              <Input
                type="number"
                placeholder="Qty"
                value={newProd.quantity}
                onChange={(e) =>
                  setNewProd({ ...newProd, quantity: Number(e.target.value) })
                }
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newProd.is_featured}
                  onChange={(e) =>
                    setNewProd({ ...newProd, is_featured: e.target.checked })
                  }
                  className="accent-[#D44725]"
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newProd.is_new_arrival}
                  onChange={(e) =>
                    setNewProd({ ...newProd, is_new_arrival: e.target.checked })
                  }
                  className="accent-[#D44725]"
                />
                <span>New Arrival</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newProd.is_best_seller}
                  onChange={(e) =>
                    setNewProd({ ...newProd, is_best_seller: e.target.checked })
                  }
                  className="accent-[#D44725]"
                />
                <span>Best Seller</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => submitNewProduct(false)}
              >
                Save as Draft
              </Button>
              <Button type="submit">Publish Product</Button>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#39303C]" />
                <Input
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search catalogue by name or SKU..."
                  className="h-9 pl-9 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  className="h-9 border border-[#CE936D]/70 bg-[#F5EFE6] px-2.5 text-xs"
                >
                  <option value="all">All Categories</option>
                  {categoriesState.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={productStatusFilter}
                  onChange={(e) =>
                    setProductStatusFilter(e.target.value as "all" | "active" | "draft")
                  }
                  className="h-9 border border-[#CE936D]/70 bg-[#F5EFE6] px-2.5 text-xs"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
              {filteredProducts.map((p) => {
                const thumb =
                  p.images.find((i) => i.is_primary)?.url ?? p.images[0]?.url;
                const optimizedThumb = thumb
                  ? getOptimizedImageUrl(thumb, "thumb")
                  : "";
                return (
                  <div
                    key={p.id}
                    className="bg-[#F5EFE6] border border-[#CE936D]/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-16 w-12 shrink-0 bg-[#E7CBB4]/35 border border-[#CE936D]/60 overflow-hidden">
                        {optimizedThumb && (
                          <Image
                            src={optimizedThumb}
                            alt={p.name}
                            fill
                            unoptimized={
                              optimizedThumb.startsWith("blob:") ||
                              optimizedThumb.startsWith("data:")
                            }
                            sizes="60px"
                            className="object-cover object-[50%_20%]"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-serif text-base truncate">{p.name}</p>
                          <Badge variant={p.is_active ? "success" : "danger"}>
                            {p.is_active ? "Active" : "Draft"}
                          </Badge>
                        </div>
                        <p className="text-[#39303C] truncate">
                          {p.category?.name} &middot; {formatINR(Number(p.base_price))}{" "}
                          &middot; {p.images.length} imgs &middot; {p.variants.length} sizes
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(p)}
                        className="inline-flex items-center gap-1 border border-[#CE936D]/70 bg-[#EAE1D5] px-2.5 py-1.5 hover:border-[#D44725] hover:text-[#D44725] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleProductActive(p)}
                        className="border border-[#CE936D]/70 bg-[#EAE1D5] px-2.5 py-1.5 hover:border-[#0D0A0C] cursor-pointer"
                      >
                        {p.is_active ? "Disable" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="text-red-700 hover:underline p-1 cursor-pointer"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {editingProduct && (
        <ProductEditPreviewModal
          product={editingProduct}
          categories={categoriesState}
          onClose={() => setEditingProduct(null)}
          onUpdated={() => {
            setEditingProduct(null);
            if (!isDemo) router.refresh();
          }}
          onFeedback={setFeedback}
          demoMode={isDemo}
          onLocalProductUpdate={(updated) => {
            setProductsState((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setEditingProduct(updated);
          }}
        />
      )}

      {/* 3. INVENTORY & CATEGORIES */}
      {tab === "inventory" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6">
            <form onSubmit={handleCreateCategory} className="lg:col-span-4 space-y-3">
              <h2 className="font-serif text-2xl">Store Categories ({categoriesState.length})</h2>
              <Input
                required
                placeholder="New Category Name"
                value={newCat.name}
                onChange={(e) =>
                  setNewCat({
                    ...newCat,
                    name: e.target.value,
                    slug: slugify(e.target.value),
                  })
                }
              />
              <Input
                placeholder="Description"
                value={newCat.description}
                onChange={(e) =>
                  setNewCat({ ...newCat, description: e.target.value })
                }
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Banner / Image URL"
                  value={newCat.image_url}
                  onChange={(e) =>
                    setNewCat({ ...newCat, image_url: e.target.value })
                  }
                />
                <label className="inline-flex items-center gap-1.5 bg-[#D44725] text-[#EAE1D5] px-3 text-[10px] uppercase tracking-wider cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{assetUploading === "categories" ? "..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) =>
                      uploadSingleFolderAsset(
                        e.target.files?.[0],
                        "categories",
                        newCat.slug || slugify(newCat.name || "category"),
                        (url) => setNewCat((prev) => ({ ...prev, image_url: url }))
                      )
                    }
                    className="hidden"
                  />
                </label>
              </div>
              <Button type="submit" size="sm">Add Category</Button>
            </form>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
              {categoriesState.map((c) => {
                const catThumb = c.image_url
                  ? getOptimizedImageUrl(c.image_url, "thumb")
                  : "";
                return (
                  <div
                    key={c.id}
                    className="bg-[#F5EFE6] border border-[#CE936D]/60 p-3 flex justify-between items-center gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-14 w-11 shrink-0 bg-[#E7CBB4]/35 border border-[#CE936D]/60 overflow-hidden">
                        {catThumb && (
                          <Image
                            src={catThumb}
                            alt={c.name}
                            fill
                            unoptimized={
                              catThumb.startsWith("blob:") ||
                              catThumb.startsWith("data:")
                            }
                            sizes="56px"
                            className="object-cover object-[50%_20%]"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif text-base truncate">{c.name}</p>
                        <p className="text-[#39303C] truncate">/{c.slug}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="text-red-700 cursor-pointer p-1.5 shrink-0"
                      aria-label={`Remove category ${c.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-4">
              <div className="relative flex-1 max-w-md">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#39303C]" />
                <Input
                  value={inventoryQuery}
                  onChange={(e) => setInventoryQuery(e.target.value)}
                  placeholder="Search SKUs by product, colour, or SKU code..."
                  className="h-9 pl-9 text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockOnly}
                  onChange={(e) => setLowStockOnly(e.target.checked)}
                  className="accent-[#D44725]"
                />
                <span>Low Stock Only (&le; 4 units)</span>
              </label>
            </div>

            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#E7CBB4]/45 border-b border-[#CE936D]/60 uppercase tracking-[0.16em] text-[#39303C]">
                  <tr>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Variant</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5">Stock</th>
                    <th className="p-3.5">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CE936D]/40">
                  {filteredInventory.map((v) => {
                    const qty = v.inventory?.quantity ?? 0;
                    return (
                      <tr key={v.id}>
                        <td className="p-3.5 font-mono">{v.sku}</td>
                        <td className="p-3.5 font-medium">{v.productName}</td>
                        <td className="p-3.5">
                          {v.colour} / {v.size}
                        </td>
                        <td className="p-3.5">{formatINR(Number(v.price))}</td>
                        <td className="p-3.5">
                          <Badge variant={qty <= 4 ? "danger" : "success"}>
                            {qty} units
                          </Badge>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleUpdateInventory(v.id, qty + 10)}
                              className="border border-[#CE936D]/70 bg-[#EAE1D5] px-2 py-1 hover:bg-[#0D0A0C] hover:text-[#EAE1D5] cursor-pointer"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateInventory(v.id, qty + 5)}
                              className="border border-[#CE936D]/70 bg-[#EAE1D5] px-2 py-1 hover:bg-[#0D0A0C] hover:text-[#EAE1D5] cursor-pointer"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateInventory(v.id, Math.max(0, qty - 1))
                              }
                              className="border border-[#CE936D]/70 bg-[#EAE1D5] px-2 py-1 hover:bg-[#0D0A0C] hover:text-[#EAE1D5] cursor-pointer"
                            >
                              -1
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. ORDERS & RETURNS (Unified Fulfillment + Shiprocket AWB + Invoices + Refunds + Returns) */}
      {tab === "orders" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOrderSubView("orders")}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] cursor-pointer ${
                  orderSubView === "orders"
                    ? "bg-[#D44725] text-[#EAE1D5]"
                    : "bg-[#EAE1D5] border border-[#CE936D]/60 text-[#0D0A0C]"
                }`}
              >
                Orders &amp; Dispatch ({ordersState.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderSubView("returns")}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.16em] cursor-pointer ${
                  orderSubView === "returns"
                    ? "bg-[#D44725] text-[#EAE1D5]"
                    : "bg-[#EAE1D5] border border-[#CE936D]/60 text-[#0D0A0C]"
                }`}
              >
                Returns &amp; Exchanges ({returnsState.length})
              </button>
            </div>

            {orderSubView === "orders" && (
              <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#39303C]" />
                  <Input
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Order # or email..."
                    className="h-9 pl-9 text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="h-9 border border-[#CE936D]/70 bg-[#F5EFE6] px-3 text-xs"
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">confirmed</option>
                  <option value="processing">processing</option>
                  <option value="shipped">shipped</option>
                  <option value="delivered">delivered</option>
                  <option value="cancelled">cancelled</option>
                  <option value="refunded">refunded</option>
                </select>
              </div>
            )}
          </div>

          {orderSubView === "orders" ? (
            <div className="space-y-4">
              {filteredOrders.map((o) => {
                const pay = o.payments?.[0];
                const ship = o.shipments?.[0];
                return (
                  <div
                    key={o.id}
                    className="bg-[#F5EFE6] border border-[#CE936D]/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-sm font-semibold">
                          {o.order_number}
                        </p>
                        <Badge variant="bronze">{o.order_status}</Badge>
                        {ship?.awb_code && (
                          <Badge variant="outline">
                            AWB: {ship.awb_code}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[#39303C]">
                        {o.shipping_address_snapshot?.full_name || o.email} &middot;{" "}
                        {o.email} &middot; {o.payment_method.toUpperCase()} (
                        {o.payment_status})
                        {pay?.razorpay_payment_id && ` · ${pay.razorpay_payment_id}`}
                      </p>
                      {ship && (
                        <p className="text-[#39303C]">
                          Courier: <strong>{ship.courier_name || "Unassigned"}</strong>{" "}
                          &middot; Dispatch: {ship.status}
                        </p>
                      )}
                      {o.notes && (
                        <p className="text-[#D44725] font-medium">
                          Note: {o.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-lg mr-2">
                        {formatINR(Number(o.total_amount))}
                      </span>

                      {!["cancelled", "refunded"].includes(o.order_status) &&
                        !ship?.awb_code &&
                        (isDemo || Boolean(ship?.shiprocket_shipment_id)) && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              handleShipmentAction(
                                ship?.id || `ship-${o.id}`,
                                "assign_awb",
                                o.id
                              )
                            }
                          >
                            Generate AWB
                          </Button>
                        )}
                      {ship?.awb_code && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleShipmentAction(ship.id, "refresh_tracking", o.id)
                          }
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>Refresh Track</span>
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setInvoiceOrder(o)}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Invoice</span>
                      </Button>

                      {o.order_status !== "refunded" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setRefundOrder(o);
                            setRefundAmount(Number(o.total_amount));
                            setRefundReason("Client refund / order cancellation");
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-[#D44725]" />
                          <span>Refund</span>
                        </Button>
                      )}

                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          handleUpdateOrderStatus(o.id, e.target.value)
                        }
                        className="h-9 border border-[#CE936D] bg-[#EAE1D5] px-3 text-xs"
                      >
                        <option value="pending_payment">pending_payment</option>
                        <option value="confirmed">confirmed</option>
                        <option value="processing">processing</option>
                        <option value="shipped">shipped</option>
                        <option value="delivered">delivered</option>
                        <option value="cancelled">cancelled</option>
                        {/* Refunds go through the Refund button, which returns the money */}
                        <option value="refunded" disabled>
                          refunded (use Refund)
                        </option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {returnsState.map((r) => (
                <div
                  key={r.id}
                  className="bg-[#F5EFE6] border border-[#CE936D]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono font-semibold">
                        {r.order?.order_number || r.order_number} &middot;{" "}
                        {r.type.replace("_", " ").toUpperCase()}
                      </p>
                      <Badge
                        variant={
                          r.status === "approved" || r.status === "refunded"
                            ? "success"
                            : r.status === "rejected"
                              ? "danger"
                              : "bronze"
                        }
                      >
                        {r.status}
                      </Badge>
                    </div>
                    <p className="text-[#39303C]">{r.reason}</p>
                    {r.details && (
                      <p className="text-[#39303C]/80">{r.details}</p>
                    )}
                    {r.email && (
                      <p className="text-[11px] text-[#39303C]/70">From: {r.email}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {r.status === "requested" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateReturnStatus(r.id, "approved")}
                          className="border border-emerald-700 bg-emerald-700 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateReturnStatus(r.id, "rejected")}
                          className="border border-red-700 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <select
                      value={r.status}
                      onChange={(e) =>
                        handleUpdateReturnStatus(r.id, e.target.value)
                      }
                      className="h-9 border border-[#CE936D]/70 bg-[#EAE1D5] px-3 text-xs"
                    >
                      <option value="requested">requested</option>
                      <option value="approved">approved</option>
                      <option value="pickup_scheduled">pickup_scheduled</option>
                      <option value="received">received</option>
                      <option value="refunded">refunded</option>
                      <option value="rejected">rejected</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Printable Invoice Modal */}
          {invoiceOrder && (
            <div className="fixed inset-0 z-50 bg-[#0D0A0C]/65 p-3 sm:p-4 flex items-center justify-center overflow-y-auto">
              <div className="w-full max-w-2xl bg-[#EAE1D5] text-[#0D0A0C] border border-[#0D0A0C] p-5 sm:p-8 space-y-6 max-h-[92dvh] overflow-y-auto">
                <div className="flex items-start justify-between border-b border-[#CE936D] pb-4">
                  <div>
                    <p className="font-serif text-2xl tracking-[0.2em]">
                      VK FOR MEN
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#39303C]">
                      Tax Invoice / Order Dispatch Note
                    </p>
                  </div>
                  <div className="no-print flex items-center gap-2">
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => window.print()}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Print Invoice</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(null)}
                      aria-label="Close invoice"
                      className="p-1.5 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="uppercase tracking-wider text-[#39303C]">
                      Billed To
                    </p>
                    <p className="font-medium">
                      {invoiceOrder.shipping_address_snapshot?.full_name ||
                        invoiceOrder.email}
                    </p>
                    <p>{invoiceOrder.email}</p>
                    {invoiceOrder.shipping_address_snapshot?.line1 && (
                      <p>
                        {invoiceOrder.shipping_address_snapshot.line1},{" "}
                        {invoiceOrder.shipping_address_snapshot.city},{" "}
                        {invoiceOrder.shipping_address_snapshot.state} —{" "}
                        {invoiceOrder.shipping_address_snapshot.postal_code}
                      </p>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-mono font-semibold">
                      {invoiceOrder.order_number}
                    </p>
                    <p>
                      Date:{" "}
                      {new Date(invoiceOrder.created_at).toLocaleDateString(
                        "en-IN"
                      )}
                    </p>
                    <p>
                      Payment: {invoiceOrder.payment_method.toUpperCase()} (
                      {invoiceOrder.payment_status})
                    </p>
                  </div>
                </div>

                <table className="w-full text-xs text-left border-t border-b border-[#CE936D]">
                  <thead>
                    <tr className="border-b border-[#CE936D] uppercase tracking-wider text-[#39303C]">
                      <th className="py-2">Garment</th>
                      <th className="py-2">Qty</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CE936D]/30">
                    {(invoiceOrder.items || []).map((it) => (
                      <tr key={it.id}>
                        <td className="py-2">
                          {it.product_name} ({it.variant_label})
                        </td>
                        <td className="py-2">{it.quantity}</td>
                        <td className="py-2 text-right">
                          {formatINR(Number(it.line_total))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex justify-end text-sm font-medium">
                  <span>
                    Grand Total (Incl. Taxes):{" "}
                    {formatINR(Number(invoiceOrder.total_amount))}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Refund Modal */}
          {refundOrder && (
            <div className="fixed inset-0 z-50 bg-[#0D0A0C]/65 p-4 flex items-center justify-center">
              <form
                onSubmit={handleSubmitRefund}
                className="w-full max-w-md bg-[#EAE1D5] border border-[#CE936D] p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl">
                    Issue Refund — {refundOrder.order_number}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRefundOrder(null)}
                    aria-label="Close refund dialog"
                    className="cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="uppercase tracking-wider text-[#39303C]">
                    Refund Amount (INR)
                  </label>
                  <Input
                    type="number"
                    required
                    min={1}
                    max={Number(refundOrder.total_amount)}
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="uppercase tracking-wider text-[#39303C]">
                    Reason
                  </label>
                  <Input
                    required
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit">Process Refund</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRefundOrder(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 5. CUSTOMERS & INBOX */}
      {tab === "customers" && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-4">
              <h2 className="font-serif text-2xl">Client Directory</h2>
              <div className="relative w-full sm:w-72">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#39303C]" />
                <Input
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  placeholder="Search client name, email, or phone..."
                  className="h-9 pl-9 text-xs"
                />
              </div>
            </div>

            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#E7CBB4]/45 border-b border-[#CE936D]/60 uppercase tracking-[0.16em] text-[#39303C]">
                  <tr>
                    <th className="p-3.5">Client Name</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Phone</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Joined</th>
                    <th className="p-3.5 text-right">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CE936D]/40">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3.5 font-medium">{c.full_name || "—"}</td>
                      <td className="p-3.5">{c.email}</td>
                      <td className="p-3.5">{c.phone || "—"}</td>
                      <td className="p-3.5">
                        <Badge variant={c.is_blocked ? "danger" : "success"}>
                          {c.is_blocked ? "Blocked" : "Active"}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        {new Date(c.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleCustomerBlock(c.id, Boolean(c.is_blocked))
                          }
                          className="inline-flex items-center gap-1 border border-[#CE936D] bg-[#EAE1D5] px-2.5 py-1 text-[10px] uppercase tracking-wider hover:border-[#D44725] hover:text-[#D44725] cursor-pointer"
                        >
                          {c.is_blocked ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Unblock</span>
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" />
                              <span>Block</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl">
                  Customer Reports &amp; Concierge Inbox ({messagesState.length})
                </h3>
                <Badge variant={unreadReportsCount > 0 ? "danger" : "success"}>
                  {messagesState.filter((m) => !m.status || m.status === "new").length} New
                </Badge>
              </div>
              {messagesState.map((m) => (
                <div
                  key={m.id}
                  className="border border-[#CE936D]/45 bg-[#EAE1D5]/55 p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{m.subject}</p>
                      {m.report_type && (
                        <Badge variant="outline">
                          {m.report_type.replaceAll("_", " ")}
                        </Badge>
                      )}
                      {m.order_number && (
                        <Badge variant="bronze">{m.order_number}</Badge>
                      )}
                    </div>
                    <Badge
                      variant={
                        m.status === "resolved"
                          ? "success"
                          : m.status === "in_review"
                            ? "bronze"
                            : "danger"
                      }
                    >
                      {m.status || "new"}
                    </Badge>
                  </div>
                  <p className="text-[#39303C]">
                    {m.name} &middot; {m.email}
                    {m.phone ? ` · ${m.phone}` : ""}
                  </p>
                  <p className="text-[#0D0A0C] leading-relaxed">{m.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#39303C]/75">
                      {new Date(m.created_at).toLocaleString("en-IN")}
                    </span>
                    <div className="flex items-center gap-2">
                      {m.status !== "in_review" && m.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateMessageStatus(m.id, "in_review")
                          }
                          className="border border-[#CE936D] bg-[#F5EFE6] px-2.5 py-1 text-[10px] uppercase tracking-wider hover:border-[#D44725] cursor-pointer"
                        >
                          Mark In Review
                        </button>
                      )}
                      {m.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateMessageStatus(m.id, "resolved")
                          }
                          className="border border-emerald-700 bg-emerald-700 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 p-6 space-y-3 h-fit">
              <h3 className="font-serif text-2xl">
                Newsletter Subscribers ({subscribersState.length})
              </h3>
              {subscribersState.map((s) => (
                <div
                  key={s.id}
                  className="flex justify-between text-xs border-b border-[#CE936D]/40 py-2 last:border-b-0"
                >
                  <span>{s.email}</span>
                  <span className="text-[#39303C] uppercase">{s.source}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. COUPONS */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-5 bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4 h-fit"
          >
            <h2 className="font-serif text-2xl">Create Promo Coupon</h2>
            <Input
              required
              placeholder="Code (e.g. VK150)"
              value={newCoupon.code}
              onChange={(e) =>
                setNewCoupon({
                  ...newCoupon,
                  code: e.target.value.toUpperCase(),
                })
              }
            />
            <Input
              placeholder="Description"
              value={newCoupon.description}
              onChange={(e) =>
                setNewCoupon({ ...newCoupon, description: e.target.value })
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={newCoupon.discount_type}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    discount_type: e.target.value as "percentage" | "fixed",
                  })
                }
                className="h-11 border border-[#CE936D]/70 bg-[#F5EFE6] px-2 text-xs"
              >
                <option value="percentage">% Off</option>
                <option value="fixed">INR Off</option>
              </select>
              <Input
                type="number"
                required
                value={newCoupon.discount_value}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    discount_value: Number(e.target.value),
                  })
                }
              />
              <Input
                type="number"
                required
                value={newCoupon.min_order_amount}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    min_order_amount: Number(e.target.value),
                  })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#39303C]">
              <input
                type="checkbox"
                checked={newCoupon.once_per_customer}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, once_per_customer: e.target.checked })
                }
              />
              One use per customer (e.g. a first-order coupon)
            </label>
            <Button type="submit">Create Coupon</Button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {couponsState.map((cp) => (
              <div
                key={cp.id}
                className="bg-[#F5EFE6] border border-[#CE936D]/60 p-4 flex flex-wrap justify-between items-center gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-semibold text-sm">{cp.code}</p>
                    <Badge variant={cp.is_active ? "success" : "danger"}>
                      {cp.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="text-[#39303C]">
                    {cp.discount_type === "percentage"
                      ? `${cp.discount_value}% off`
                      : `${formatINR(cp.discount_value)} off`}{" "}
                    &middot; Min {formatINR(cp.min_order_amount)} &middot; Used{" "}
                    {cp.used_count} times
                    {cp.once_per_customer && <> &middot; 1 per customer</>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextActive = !cp.is_active;
                      if (isDemo) {
                        setCouponsState((prev) =>
                          prev.map((item) =>
                            item.id === cp.id ? { ...item, is_active: nextActive } : item
                          )
                        );
                        setFeedback(
                          `Coupon ${cp.code} ${nextActive ? "activated" : "paused"}.`
                        );
                        return;
                      }
                      const res = await fetch("/api/admin/coupons", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: cp.id, is_active: nextActive }),
                      });
                      const d = await res.json().catch(() => null);
                      if (res.ok) {
                        setFeedback(
                          `Coupon ${cp.code} ${nextActive ? "activated" : "paused"}.`
                        );
                        router.refresh();
                      } else {
                        setFeedback(d?.error || "Failed to update coupon.");
                      }
                    }}
                    className="border border-[#CE936D] bg-[#EAE1D5] px-2.5 py-1 text-[10px] uppercase tracking-wider hover:border-[#D44725] cursor-pointer"
                  >
                    {cp.is_active ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove coupon ${cp.code}`}
                    onClick={async () => {
                      if (isDemo) {
                        setCouponsState((prev) => prev.filter((item) => item.id !== cp.id));
                        setFeedback(`Coupon ${cp.code} removed.`);
                        return;
                      }
                      const res = await fetch(`/api/admin/coupons?id=${cp.id}`, {
                        method: "DELETE",
                      });
                      const d = await res.json().catch(() => null);
                      if (res.ok) {
                        setFeedback(`Coupon ${cp.code} removed.`);
                        router.refresh();
                      } else {
                        setFeedback(d?.error || "Failed to remove coupon.");
                      }
                    }}
                    className="text-red-700 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. STOREFRONT CMS: BANNERS & LOOKBOOK */}
      {tab === "cms" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form
            onSubmit={(e) => handleCmsCreate("banner", e)}
            className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl">Add Homepage Banner</h2>
            <Input
              required
              placeholder="Headline"
              value={newBanner.title}
              onChange={(e) =>
                setNewBanner({ ...newBanner, title: e.target.value })
              }
            />
            <Input
              placeholder="Subtitle"
              value={newBanner.subtitle}
              onChange={(e) =>
                setNewBanner({ ...newBanner, subtitle: e.target.value })
              }
            />
            <div className="flex gap-2">
              <Input
                required
                placeholder="Image URL"
                value={newBanner.image_url}
                onChange={(e) =>
                  setNewBanner({ ...newBanner, image_url: e.target.value })
                }
              />
              <label className="inline-flex items-center gap-1.5 bg-[#D44725] text-[#EAE1D5] px-3 text-[10px] uppercase tracking-wider cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>{assetUploading === "banners" ? "..." : "Upload"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) =>
                    uploadSingleFolderAsset(
                      e.target.files?.[0],
                      "banners",
                      slugify(newBanner.title || "banner"),
                      (url) =>
                        setNewBanner((prev) => ({ ...prev, image_url: url }))
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>
            <select
              value={newBanner.placement}
              onChange={(e) =>
                setNewBanner({
                  ...newBanner,
                  placement: e.target.value as "hero" | "campaign",
                })
              }
              className="h-11 w-full border border-[#CE936D]/70 bg-[#F5EFE6] px-3 text-xs"
            >
              <option value="hero">Hero Banner</option>
              <option value="campaign">Editorial Campaign</option>
            </select>
            <Button type="submit">Publish Banner</Button>
          </form>

          <form
            onSubmit={(e) => handleCmsCreate("lookbook", e)}
            className="bg-[#E7CBB4]/35 border border-[#CE936D]/60 p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl">Add Lookbook Plate</h2>
            <Input
              required
              placeholder="Look Title"
              value={newLook.title}
              onChange={(e) =>
                setNewLook({ ...newLook, title: e.target.value })
              }
            />
            <Input
              placeholder="Season (e.g. Collection 01)"
              value={newLook.season}
              onChange={(e) =>
                setNewLook({ ...newLook, season: e.target.value })
              }
            />
            <Input
              placeholder="Caption"
              value={newLook.caption}
              onChange={(e) =>
                setNewLook({ ...newLook, caption: e.target.value })
              }
            />
            <div className="flex gap-2">
              <Input
                required
                placeholder="Image URL"
                value={newLook.image_url}
                onChange={(e) =>
                  setNewLook({ ...newLook, image_url: e.target.value })
                }
              />
              <label className="inline-flex items-center gap-1.5 bg-[#D44725] text-[#EAE1D5] px-3 text-[10px] uppercase tracking-wider cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>{assetUploading === "lookbooks" ? "..." : "Upload"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) =>
                    uploadSingleFolderAsset(
                      e.target.files?.[0],
                      "lookbooks",
                      slugify(newLook.title || "lookbook"),
                      (url) =>
                        setNewLook((prev) => ({ ...prev, image_url: url }))
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>
            <Button type="submit">Publish Lookbook Entry</Button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Active Banners + Interactive Slide Preview */}
            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl">
                  Active Banners ({bannersState.length})
                </h3>
                {bannersState.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBannerSlideIdx(
                          (prev) =>
                            (prev - 1 + bannersState.length) % bannersState.length
                        )
                      }
                      aria-label="Previous banner slide"
                      className="h-8 w-8 border border-[#CE936D]/70 bg-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBannerSlideIdx(
                          (prev) => (prev + 1) % bannersState.length
                        )
                      }
                      aria-label="Next banner slide"
                      className="h-8 w-8 border border-[#CE936D]/70 bg-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {bannersState.length > 0 && (() => {
                const safeBannerIdx = Math.min(bannerSlideIdx, bannersState.length - 1);
                const activeB = bannersState[safeBannerIdx];
                const bannerUrl = activeB?.image_url
                  ? getOptimizedImageUrl(activeB.image_url, "card")
                  : "";
                return (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border border-[#CE936D]/60 bg-[#0D0A0C]">
                    {bannerUrl && (
                      <Image
                        src={bannerUrl}
                        alt={activeB.title}
                        fill
                        unoptimized={
                          bannerUrl.startsWith("blob:") ||
                          bannerUrl.startsWith("data:")
                        }
                        sizes="(max-width: 768px) 100vw, 520px"
                        className="object-cover object-[50%_20%] opacity-85"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C]/85 via-transparent to-transparent" />
                    <div className="relative z-10 flex h-full flex-col justify-end p-4 text-[#EAE1D5]">
                      <p className="text-[9px] uppercase tracking-[0.22em] text-[#CE936D]">
                        {activeB.placement} &middot; Slide {safeBannerIdx + 1}/
                        {bannersState.length}
                      </p>
                      <p className="font-serif text-lg">{activeB.title}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2.5">
                {bannersState.map((b, idx) => {
                  const thumb = b.image_url
                    ? getOptimizedImageUrl(b.image_url, "thumb")
                    : "";
                  return (
                    <div
                      key={b.id}
                      className="border border-[#CE936D]/45 bg-[#EAE1D5]/55 p-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setBannerSlideIdx(idx)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <div className="relative h-12 w-16 shrink-0 bg-[#E7CBB4]/40 border border-[#CE936D]/50 overflow-hidden">
                          {thumb && (
                            <Image
                              src={thumb}
                              alt={b.title}
                              fill
                              unoptimized={
                                thumb.startsWith("blob:") || thumb.startsWith("data:")
                              }
                              sizes="64px"
                              className="object-cover object-[50%_20%]"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{b.title}</p>
                          <p className="text-[#39303C] truncate">
                            {b.placement} &middot; {b.cta_href}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCms("banner", b.id)}
                        aria-label={`Remove banner ${b.title}`}
                        className="text-red-700 hover:underline p-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lookbook Plates + Interactive Slide Preview */}
            <div className="bg-[#F5EFE6] border border-[#CE936D]/60 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl">
                  Lookbook Plates ({lookbookState.length})
                </h3>
                {lookbookState.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLookbookSlideIdx(
                          (prev) =>
                            (prev - 1 + lookbookState.length) % lookbookState.length
                        )
                      }
                      aria-label="Previous lookbook slide"
                      className="h-8 w-8 border border-[#CE936D]/70 bg-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLookbookSlideIdx(
                          (prev) => (prev + 1) % lookbookState.length
                        )
                      }
                      aria-label="Next lookbook slide"
                      className="h-8 w-8 border border-[#CE936D]/70 bg-[#EAE1D5] flex items-center justify-center hover:border-[#D44725] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {lookbookState.length > 0 && (() => {
                const safeLookIdx = Math.min(
                  lookbookSlideIdx,
                  lookbookState.length - 1
                );
                const activeL = lookbookState[safeLookIdx];
                const lookUrl = activeL?.image_url
                  ? getOptimizedImageUrl(activeL.image_url, "card")
                  : "";
                return (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border border-[#CE936D]/60 bg-[#0D0A0C]">
                    {lookUrl && (
                      <Image
                        src={lookUrl}
                        alt={activeL.title}
                        fill
                        unoptimized={
                          lookUrl.startsWith("blob:") ||
                          lookUrl.startsWith("data:")
                        }
                        sizes="(max-width: 768px) 100vw, 520px"
                        className="object-cover object-[50%_20%] opacity-85"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A0C]/85 via-transparent to-transparent" />
                    <div className="relative z-10 flex h-full flex-col justify-end p-4 text-[#EAE1D5]">
                      <p className="text-[9px] uppercase tracking-[0.22em] text-[#CE936D]">
                        {activeL.season} &middot; Plate {safeLookIdx + 1}/
                        {lookbookState.length}
                      </p>
                      <p className="font-serif text-lg">{activeL.title}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2.5">
                {lookbookState.map((l, idx) => {
                  const thumb = l.image_url
                    ? getOptimizedImageUrl(l.image_url, "thumb")
                    : "";
                  return (
                    <div
                      key={l.id}
                      className="border border-[#CE936D]/45 bg-[#EAE1D5]/55 p-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setLookbookSlideIdx(idx)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <div className="relative h-12 w-10 shrink-0 bg-[#E7CBB4]/40 border border-[#CE936D]/50 overflow-hidden">
                          {thumb && (
                            <Image
                              src={thumb}
                              alt={l.title}
                              fill
                              unoptimized={
                                thumb.startsWith("blob:") || thumb.startsWith("data:")
                              }
                              sizes="48px"
                              className="object-cover object-[50%_20%]"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{l.title}</p>
                          <p className="text-[#39303C] truncate">{l.season}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCms("lookbook", l.id)}
                        aria-label={`Remove lookbook plate ${l.title}`}
                        className="text-red-700 hover:underline p-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
