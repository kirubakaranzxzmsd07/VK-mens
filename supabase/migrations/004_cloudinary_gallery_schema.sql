-- ==============================================================================
-- VK FOR MEN — 004: Cloudinary Gallery, SKU/Brand Extensions, Cache & Strict RLS
-- Adapts existing normalized schema cleanly without breaking orders or carts.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend products with SKU, Brand, Discount Percentage, and Best Seller
-- ------------------------------------------------------------------------------
alter table public.products
  add column if not exists sku text,
  add column if not exists brand text not null default 'VK FOR MEN',
  add column if not exists discount_percentage integer not null default 0
    check (discount_percentage >= 0 and discount_percentage <= 95),
  add column if not exists is_best_seller boolean not null default false;

create unique index if not exists idx_products_sku_unique
  on public.products(sku)
  where sku is not null;

create index if not exists idx_products_best_seller
  on public.products(is_active, is_best_seller, base_price);

-- Backfill discount_percentage when compare_at_price > base_price
update public.products
set discount_percentage = greatest(
  0,
  least(95, round(((compare_at_price - base_price) / nullif(compare_at_price, 0)) * 100)::integer)
)
where compare_at_price is not null
  and compare_at_price > base_price
  and discount_percentage = 0;

-- ------------------------------------------------------------------------------
-- 2. Extend product_images with Cloudinary metadata, image_type, approval & timestamp
-- ------------------------------------------------------------------------------
alter table public.product_images
  add column if not exists cloudinary_public_id text,
  add column if not exists image_type text not null default 'front',
  add column if not exists is_approved boolean not null default true,
  add column if not exists source text not null default 'brand',
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

do $$ begin
  alter table public.product_images
    add constraint chk_product_images_image_type
    check (image_type in ('front', 'back', 'side', 'model', 'fabric', 'lifestyle'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.product_images
    add constraint chk_product_images_source
    check (source in ('brand', 'cloudinary', 'pixabay_inspiration', 'unsplash_inspiration'));
exception when duplicate_object then null; end $$;

create index if not exists idx_product_images_public_id
  on public.product_images(cloudinary_public_id)
  where cloudinary_public_id is not null;

create unique index if not exists idx_product_images_one_primary
  on public.product_images(product_id)
  where is_primary = true;

drop trigger if exists trg_product_images_updated_at on public.product_images;
create trigger trg_product_images_updated_at
  before update on public.product_images
  for each row execute function public.set_updated_at();

-- Support Cloudinary asset tracking on CMS/Category media too
alter table public.categories
  add column if not exists cloudinary_public_id text;

alter table public.homepage_banners
  add column if not exists cloudinary_public_id text;

alter table public.lookbook_entries
  add column if not exists cloudinary_public_id text;

-- ------------------------------------------------------------------------------
-- 3. Atomic Primary Image Switch RPC
-- ------------------------------------------------------------------------------
create or replace function public.set_primary_product_image(
  p_product_id uuid,
  p_image_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
begin
  if not public.is_admin() and auth.role() <> 'service_role' then
    raise exception 'Unauthorized';
  end if;

  select exists (
    select 1 from public.product_images
    where id = p_image_id and product_id = p_product_id
  ) into v_exists;

  if not v_exists then
    return false;
  end if;

  update public.product_images
  set is_primary = false
  where product_id = p_product_id and is_primary = true and id <> p_image_id;

  update public.product_images
  set is_primary = true, sort_order = 0
  where id = p_image_id and product_id = p_product_id;

  return true;
end;
$$;

-- ------------------------------------------------------------------------------
-- 4. Discovery API 24-Hour Cache Table (Pixabay / Unsplash admin discovery)
-- ------------------------------------------------------------------------------
create table if not exists public.image_discovery_cache (
  cache_key text primary key,
  provider text not null,
  payload jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.image_discovery_cache enable row level security;

drop policy if exists "Admins manage discovery cache" on public.image_discovery_cache;
create policy "Admins manage discovery cache" on public.image_discovery_cache
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- 5. Strengthen Customer Read Policies: Active + Approved Primary Image Required
-- ------------------------------------------------------------------------------
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (
    public.is_admin()
    or (
      is_active = true
      and exists (
        select 1 from public.product_images pi
        where pi.product_id = public.products.id
          and pi.is_primary = true
          and pi.is_approved = true
      )
    )
  );
