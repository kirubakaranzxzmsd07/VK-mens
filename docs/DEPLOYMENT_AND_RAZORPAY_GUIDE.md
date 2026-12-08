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

## 5. Vercel & Custom Domain Deployment

1. Push this repository to **GitHub** (ensure `.env.local` is excluded via `.gitignore`).
2. Run all four Supabase migrations (`001` through `004`) in order.
3. Import the repository into **Vercel**.
4. Add all variables from `.env.example` in **Vercel -> Project Settings -> Environment Variables**.
   - Never expose `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, `PIXABAY_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SHIPROCKET_PASSWORD`, or `RESEND_API_KEY` with a `NEXT_PUBLIC_` prefix.
5. Set `NEXT_PUBLIC_SITE_URL` to your production custom domain (e.g., `https://vkformen.in`).
6. Deploy and attach your custom domain in **Vercel -> Domains**.
7. Update your **Supabase -> Authentication -> URL Configuration** (`Site URL` and `Redirect URLs`) to include `https://vkformen.in/**`.
