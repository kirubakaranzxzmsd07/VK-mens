# VK FOR MEN — Full-Stack Luxury Menswear E-Commerce

Production-ready Next.js App Router e-commerce platform built for **VK FOR MEN** (`@vk_for_men`), organized as separate `store/` (`http://localhost:3000`) and `admin/` (`http://localhost:3001`) workspace apps sharing Supabase PostgreSQL with Row Level Security, Razorpay Standard Checkout + Webhooks, Shiprocket logistics & tracking, Resend transactional emails, and the Atelier Admin Console.

> **Catalog Transparency Note:** No product catalog files were present locally in the workspace, and live Instagram scraping of `@vk_for_men` was unavailable without browser remote debugging. Therefore, the seeded catalog in `supabase/migrations/003_seed_editorial_catalog.sql` and `src/lib/catalog/fallback-data.ts` uses **clearly labeled test/sample menswear items** (`is_sample_catalog = true`) paired with real curated Unsplash menswear photography in `public/images/catalog/` strictly across the 7 requested categories (`Shirts`, `T-Shirts`, `Trousers`, `Pants`, `Polo T-Shirts`, `Hoodies`, `Gym Wear`). Replace these test items with live brand SKUs, pricing, and photography via `/admin` or by placing images inside `public/images/instagram/`.

---

## Technology Stack

- **Framework:** Next.js 16.5 (App Router, React 19, TypeScript)
- **Styling & UI:** Tailwind CSS v4, shadcn-style primitives, Lucide icons
- **Animations:** Framer Motion + GSAP (`ScrollTrigger` horizontal lookbook & hero parallax) with `prefers-reduced-motion` support
- **Database, Auth & Media Storage:** Supabase PostgreSQL, Supabase Auth, Supabase Storage (`product-media` fallback bucket), Cloudinary CDN (`mens-brand/products|banners|categories|lookbooks`, WebP/AVIF auto-optimization), Row Level Security
- **Payments:** Razorpay Standard Checkout, Orders API, HMAC-SHA256 verification, idempotent webhook processing (`webhook_events` deduplication)
- **Shipping & Logistics:** Shiprocket serviceability, courier quote, ad-hoc shipment creation, AWB assignment, tracking & return pickup
- **Email Notifications:** Resend with branded luxury HTML templates
- **Validation & Security:** Zod schemas, `server-only` guards, rate limiting, atomic PostgreSQL inventory locking (`FOR UPDATE`)

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` into `store/.env.local` and `admin/.env.local` and populate your Supabase, Razorpay (Test Mode), Shiprocket, and Resend credentials (`NEXT_PUBLIC_STORE_URL=http://localhost:3000`, `NEXT_PUBLIC_ADMIN_URL=http://localhost:3001`).

## Workspace Structure
- `store/` — Customer Storefront + Store backend APIs (`http://localhost:3000`)
- `admin/` — Standalone Atelier Admin Console + Admin backend APIs (`http://localhost:3001`)
- `supabase/` — Shared SQL schema, RLS policies, functions, and seed migrations

### 3. Run Supabase Migrations
Apply all six SQL files in `supabase/migrations/` in order using the Supabase SQL Editor or Supabase CLI:
1. `supabase/migrations/001_initial_schema.sql` — All 20+ normalized tables, foreign keys, constraints, and indexes.
2. `supabase/migrations/002_rls_and_functions.sql` — Row Level Security policies, auth signup trigger, `product-media` storage bucket, and concurrency-safe RPCs (`confirm_order_and_deduct_inventory`, `restore_order_inventory`).
3. `supabase/migrations/003_seed_editorial_catalog.sql` — Sample test catalog (36 Under-INR-999 products across the 7 categories), coupons, homepage banners, and lookbook plates.
4. `supabase/migrations/004_cloudinary_gallery_schema.sql` — Cloudinary `public_id` tracking, 4–6 image gallery `image_type`/`is_approved` enforcement, `set_primary_product_image` RPC, `image_discovery_cache`, and strict active+approved-image RLS.
5. `supabase/migrations/005_nova_ecosystem_extensions.sql` — Extended schema additions and policies for the unified catalog and fulfillment flow.
6. `supabase/migrations/006_security_and_data_fixes.sql` — **Required, run it before deploying the code.** Locks the order/stock functions to the server, safer order confirmation, shared rate limits, and data fixes.

After the migrations, fill the new values in `.env.example` (`SHIPROCKET_WEBHOOK_TOKEN`, parcel size, return address, business details). Leave `ALLOW_PREVIEW_MODE` empty on the live site.

### 4. Grant Admin Privileges
Sign up an account on `/account`, then promote that user to `admin` in the Supabase SQL Editor:
```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from public.profiles
where email = 'your-admin@vkformen.in'
on conflict (user_id, role) do nothing;
```

### 5. Run Development Servers & Verification
```bash
npm run dev          # Starts both store (:3000) and admin (:3001)
npm run dev:store    # Starts only store/ (:3000)
npm run dev:admin    # Starts only admin/ (:3001)
npm run typecheck    # Runs next typegen + tsc across store & admin
npm run test         # Runs store Vitest suite
npm run lint         # Runs ESLint across store & admin
npm run build        # Builds both store & admin
```

### 6. Vercel Deployment
- **Single-Project Root Deploy (Default, Vercel Services Beta):** Root [vercel.json](vercel.json) maps `/` to `store/` and `/admin` to `admin/`, so importing the repository root deploys both apps together without `[STATIC_BUILD_NO_OUT_DIR]`.
- **Two-Project Monorepo Deploy:** Alternatively, import the repo into two Vercel projects with **Root Directory** set to `store` and `admin` respectively (Vercel auto-detects Next.js in each workspace).

---

## Documentation
See [docs/DEPLOYMENT_AND_RAZORPAY_GUIDE.md](docs/DEPLOYMENT_AND_RAZORPAY_GUIDE.md) for detailed instructions on Razorpay Test Mode, Webhooks, Shiprocket, Resend, and Vercel deployment.
