# VK FOR MEN — API & Testing Guide

## 1. Environment & Database Setup

Copy `.env.example` to `.env.local` and configure:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`

Apply SQL migrations in order in Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_functions.sql`
3. `supabase/migrations/003_seed_editorial_catalog.sql`
4. `supabase/migrations/004_cloudinary_gallery_schema.sql`
5. `supabase/migrations/005_nova_ecosystem_extensions.sql`
6. `supabase/migrations/006_security_and_data_fixes.sql`

> **Graceful Demo Mode**: Without `.env.local`, the storefront, curated `/collections/[slug]` pages, live `/search`, cart & wishlist drawers, `/api/coupons/validate` (`ATELIER10`, `VK150`, `VKATELIER10`, `VKCOMBO150`), `/api/reviews`, and `/track-order` (`VK-DEMO-2026`) all run directly against the curated catalog and verified test helpers.

---

## 2. Storefront & API Endpoints

| Route | Method | Description |
| :--- | :--- | :--- |
| `/api/search` | `GET` | Instant product, collection & category lookup (`?q=...&limit=...`). |
| `/api/reviews` | `GET` / `POST` | Fetch approved product reviews (`?productId=...`) and publish Zod-validated client reviews + fit feedback. |
| `/api/orders/track` | `POST` | Lookup non-PII 6-stage order dispatch timeline & AWB shipment link (`{ orderNumber, contact }`). |
| `/api/coupons/validate` | `POST` | Server-side discount verification (`ATELIER10`, `VK150`, `VKATELIER10`, `VKCOMBO150` or Supabase `coupons`). |
| `/api/account/addresses` | `POST`/`PATCH`/`DELETE` | Customer address CRUD (`addresses.full_name`). |
| `/api/account/orders/cancel` | `POST` | Self-service pre-dispatch cancellation invoking `restore_order_inventory` + confirmation email. |
| `/api/payments/create-order` | `POST` | Server-verified Razorpay / COD order creation & atomic stock reservation. |
| `/api/payments/verify` | `POST` | HMAC-SHA256 Razorpay signature verification, Shiprocket dispatch creation & email receipt. |
| `/api/admin/refunds` | `POST` | Admin Razorpay `payments.refund` trigger, inventory restoration & audit logging. |
| `/api/admin/customers` | `PATCH` | Admin block / unblock client account (`profiles.is_blocked`) + audit log. |
| `/api/admin/activity` | `GET` | Fetch recent `admin_activity_logs` & `inventory_logs`. |

---

## 3. Running Automated Checks

Stop any running `next dev` server before running a production build on Windows:

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```
