# VK FOR MEN — Deployment, Razorpay, Shiprocket & Testing Guide

## 1. Razorpay Configuration Guide (Test Mode -> Live)

1. Log in to the **Razorpay Dashboard** and switch to **Test Mode**.
2. Go to **Account & Settings -> API Keys** and generate a Test Key Pair:
   - `RAZORPAY_KEY_ID` (`rzp_test_...`)
   - `RAZORPAY_KEY_SECRET` (server-only)
3. Configure Webhooks under **Account & Settings -> Webhooks -> + Add New Webhook**:
   - **Webhook URL:** `https://your-domain.com/api/webhooks/razorpay` (for local testing, use a secure tunnel such as `ngrok` or Vercel preview URL)
   - **Secret:** Set a strong secret and copy it to `RAZORPAY_WEBHOOK_SECRET`
   - **Active Events:**
     - `payment.authorized`
     - `payment.captured`
     - `order.paid`
     - `payment.failed`
     - `refund.created`
     - `refund.processed`
4. **How Payment Security Works in This Codebase:**
   - `POST /api/payments/create-order` ignores any client-submitted prices or totals, fetches authoritative variant prices & stock from Supabase, validates coupons & Shiprocket PIN serviceability, creates an internal order in `Pending` status, and opens a Razorpay Order.
   - `POST /api/payments/verify` verifies the HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id`) using `crypto.timingSafeEqual`, cross-checks payment status/amount directly with Razorpay's server API, and invokes `confirm_order_and_deduct_inventory` (`SELECT ... FOR UPDATE` row locking) so inventory is never deducted twice.
   - `POST /api/webhooks/razorpay` verifies `x-razorpay-signature` on the raw request body, deduplicates `x-razorpay-event-id` in `public.webhook_events`, and handles delayed captures, failures, and refunds idempotently.

---

## 2. Shiprocket Configuration

1. In Shiprocket Dashboard, go to **Settings -> API -> Configure** and create an **API User** (separate from your primary login).
2. Add `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION` (exact nickname from Shiprocket pickup addresses, e.g. `Primary`), and `SHIPROCKET_PICKUP_PINCODE` to `.env.local` / Vercel.
3. Configure Shiprocket Webhooks to point to `https://your-domain.com/api/webhooks/shiprocket` with header `x-api-key` matching `SHIPROCKET_WEBHOOK_TOKEN`.

---

## 3. Resend Email Configuration

1. Verify your sending domain in **Resend Dashboard -> Domains**.
2. Add `RESEND_API_KEY` and `RESEND_FROM_EMAIL="VK FOR MEN <concierge@yourdomain.com>"`.
3. Emails are dispatched automatically on order confirmation, payment capture, AWB dispatch, delivery updates, and cancellation/refunds.

---

## 4. Cloudinary & Pixabay Image Pipeline

1. Create a free Cloudinary account and copy your **Cloud Name**, **API Key**, and **API Secret** into `.env.local` (server-only):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET` (never expose in `NEXT_PUBLIC_` vars)
2. Assets uploaded in `/admin` are stored deterministically under `mens-brand/products/`, `mens-brand/categories/`, `mens-brand/banners/`, and `mens-brand/lookbooks/` with `f_auto,q_auto` WebP/AVIF delivery.
3. Add a free `PIXABAY_API_KEY` in `.env.local` to enable **Admin -> Pixabay Discovery** (24-hour cached, rate-limited stock fashion inspiration search). Never use stock photos to falsely represent brand-owned apparel.

---

## 5. Vercel & Custom Domain Deployment (Two-Project Monorepo)

This repository is an **npm workspaces monorepo** containing two separate Next.js 16 apps:
- `store/` — Customer Storefront & store APIs
- `admin/` — Atelier Admin Console & admin APIs

> **Important (Avoiding `[STATIC_BUILD_NO_OUT_DIR]`):** Never leave Vercel's **Root Directory** blank (`.`). Because the root `package.json` only orchestrates workspaces and has no `next` dependency, leaving Root Directory blank causes Vercel to treat the root as a static site and fail with `No Output Directory named "public" found`. Instead, import the same Git repository into **two separate Vercel projects** (`store` and `admin`).

1. Push this repository to **GitHub** (ensure `.env.local` and `node_modules` are excluded via `.gitignore`).
2. Run all five Supabase migrations (`001` through `005` in `supabase/migrations/`) in order so the Storefront and Admin Console share live orders, returns, and messages in production.
3. **Create Vercel Project 1 (Storefront):**
   - Import your GitHub repository in **Vercel**.
   - In **Project Settings -> Build & Deployment -> Root Directory**, set it to **`store`** (leave *"Include source files outside of the Root Directory in the Build Step"* enabled; `store/vercel.json` enforces `"framework": "nextjs"`).
   - Leave **Build Command**, **Install Command**, and **Output Directory** as Next.js defaults (do **not** set Output Directory to `public`).
   - Add all variables from `.env.example` under **Environment Variables** (keep `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, `PIXABAY_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SHIPROCKET_PASSWORD`, and `RESEND_API_KEY` server-only).
   - Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_STORE_URL` to your storefront domain (e.g., `https://vkformen.in`), and `NEXT_PUBLIC_ADMIN_URL` to your admin domain (e.g., `https://admin.vkformen.in`).
4. **Create Vercel Project 2 (Admin Console):**
   - Import the same GitHub repository as a second Vercel project.
   - Set **Root Directory** to **`admin`** (`admin/vercel.json` enforces `"framework": "nextjs"`).
   - Leave **Build Command**, **Install Command**, and **Output Directory** as Next.js defaults.
   - Add the matching Supabase, Cloudinary, Pixabay, Shiprocket, and Resend environment variables, set `NEXT_PUBLIC_ADMIN_URL` to your admin domain, and point `NEXT_PUBLIC_SITE_URL` + `NEXT_PUBLIC_STORE_URL` to your storefront domain.
5. Attach custom domains in **Vercel -> Domains** and point Razorpay (`https://<store-domain>/api/webhooks/razorpay`) and Shiprocket (`https://<store-domain>/api/webhooks/shiprocket`) webhooks to the Storefront domain.
6. Update your **Supabase -> Authentication -> URL Configuration** (`Site URL` and `Redirect URLs`) to include both `https://vkformen.in/**` and `https://admin.vkformen.in/**`.
