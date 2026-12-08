-- ==============================================================================
-- VK FOR MEN — 005: NØVA Full-Stack E-commerce Ecosystem Extensions
-- Adds: reviews, persistent carts & wishlists, refunds, inventory_logs,
--       notifications, admin_activity_logs, product video/collection tags,
--       category banners/subcategories, and customer account lock controls.
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Extend existing tables cleanly
alter table if exists public.profiles
  add column if not exists is_blocked boolean not null default false;

alter table if exists public.categories
  add column if not exists banner_url text,
  add column if not exists subcategory_tags text[] not null default '{}';

alter table if exists public.products
  add column if not exists video_url text,
  add column if not exists collection_tags text[] not null default '{}',
  add column if not exists fit_type text,
  add column if not exists popularity_score integer not null default 100;

alter table if exists public.orders
  add column if not exists cancelled_at timestamptz;

create index if not exists idx_products_collection_tags
  on public.products using gin (collection_tags);

create index if not exists idx_products_popularity
  on public.products (popularity_score desc);

-- 2. Reviews (Customer product ratings & verified reviews)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reviewer_name text not null,
  reviewer_email text,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text not null,
  comment text not null,
  fit_feedback text check (fit_feedback in ('runs_small', 'true_to_size', 'runs_large')),
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  helpful_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reviews_product_approved
  on public.reviews (product_id, is_approved, created_at desc);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews"
  on public.reviews for select
  using (is_approved = true or public.is_admin());

drop policy if exists "Customers and guests can submit reviews" on public.reviews;
create policy "Customers and guests can submit reviews"
  on public.reviews for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Admins manage reviews" on public.reviews;
create policy "Admins manage reviews"
  on public.reviews for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Persistent Carts & Cart Items
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  coupon_code text,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0 and quantity <= 20),
  created_at timestamptz not null default timezone('utc', now()),
  unique (cart_id, variant_id)
);

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

drop policy if exists "Users manage own cart" on public.carts;
create policy "Users manage own cart"
  on public.carts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own cart items" on public.cart_items;
create policy "Users manage own cart items"
  on public.cart_items for all
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  );

-- 4. Persistent Wishlists & Wishlist Items
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (wishlist_id, product_id)
);

alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;

drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist"
  on public.wishlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own wishlist items" on public.wishlist_items;
create policy "Users manage own wishlist items"
  on public.wishlist_items for all
  using (
    exists (
      select 1 from public.wishlists w
      where w.id = wishlist_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.wishlists w
      where w.id = wishlist_id and w.user_id = auth.uid()
    )
  );

-- 5. Refunds Ledger
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  razorpay_refund_id text unique,
  amount numeric(10, 2) not null check (amount > 0),
  reason text,
  status text not null default 'processed' check (status in ('pending', 'processed', 'failed')),
  processed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_refunds_order on public.refunds (order_id, created_at desc);

alter table public.refunds enable row level security;

drop policy if exists "Customers read own refunds and admins manage" on public.refunds;
create policy "Customers read own refunds and admins manage"
  on public.refunds for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Admins insert update refunds" on public.refunds;
create policy "Admins insert update refunds"
  on public.refunds for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Inventory Adjustment History
create table if not exists public.inventory_logs (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  sku text not null,
  previous_quantity integer not null,
  new_quantity integer not null,
  delta integer not null,
  reason text not null default 'manual_adjustment',
  actor_email text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_inventory_logs_variant
  on public.inventory_logs (variant_id, created_at desc);

alter table public.inventory_logs enable row level security;

drop policy if exists "Admins read write inventory logs" on public.inventory_logs;
create policy "Admins read write inventory logs"
  on public.inventory_logs for all
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Notifications Audit Table
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  event_type text not null,
  channel text not null default 'email',
  subject text,
  status text not null default 'sent',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.notifications enable row level security;

drop policy if exists "Admins view notifications" on public.notifications;
create policy "Admins view notifications"
  on public.notifications for all
  using (public.is_admin())
  with check (public.is_admin());

-- 8. Admin Activity Logs (Audit Trail)
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_admin_activity_created
  on public.admin_activity_logs (created_at desc);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "Admins read write activity logs" on public.admin_activity_logs;
create policy "Admins read write activity logs"
  on public.admin_activity_logs for all
  using (public.is_admin())
  with check (public.is_admin());
