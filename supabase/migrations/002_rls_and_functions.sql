-- ==============================================================================
-- VK FOR MEN — 002: Row Level Security, Auth Triggers, Storage & Atomic RPCs
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper: Check if current or given user has admin/super_admin role
-- ------------------------------------------------------------------------------
create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = check_user_id
      and ur.role in ('admin', 'super_admin')
  );
$$;

-- ------------------------------------------------------------------------------
-- Auth Trigger: Automatically provision profile + customer role on signup
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name);

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;

  insert into public.wishlists (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- Atomic Order Confirmation & Inventory Deduction RPC (Concurrency-safe)
-- ------------------------------------------------------------------------------
create or replace function public.confirm_order_and_deduct_inventory(
  p_order_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_razorpay_signature text,
  p_payment_method text default 'razorpay',
  p_raw_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_inv public.inventory%rowtype;
begin
  -- Lock order row to serialize concurrent verify/webhook calls
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Order not found');
  end if;

  -- Idempotency guard: if already confirmed/deducted, never deduct twice
  if v_order.inventory_deducted and v_order.payment_status = 'Captured' then
    return jsonb_build_object(
      'ok', true,
      'already_processed', true,
      'order_number', v_order.order_number
    );
  end if;

  -- Lock inventory rows in deterministic order to avoid deadlocks
  for v_item in
    select oi.variant_id, oi.quantity, oi.sku
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.variant_id is not null
    order by oi.variant_id
  loop
    select * into v_inv
    from public.inventory
    where variant_id = v_item.variant_id
    for update;

    if not found or v_inv.quantity < v_item.quantity then
      return jsonb_build_object(
        'ok', false,
        'error', format('Insufficient inventory for SKU %s', v_item.sku)
      );
    end if;

    update public.inventory
    set quantity = quantity - v_item.quantity
    where variant_id = v_item.variant_id;

    -- Automatically mark variant unavailable if stock drops to zero
    update public.product_variants
    set is_available = (v_inv.quantity - v_item.quantity) > 0
    where id = v_item.variant_id;
  end loop;

  -- Update order status
  update public.orders
  set payment_status = case when p_payment_method = 'cod' then 'Pending'::public.payment_status_enum else 'Captured'::public.payment_status_enum end,
      order_status = 'confirmed',
      inventory_deducted = true
  where id = p_order_id;

  -- Update payment record if Razorpay payment
  if p_razorpay_order_id is not null then
    update public.payments
    set razorpay_payment_id = coalesce(p_razorpay_payment_id, razorpay_payment_id),
        razorpay_signature = coalesce(p_razorpay_signature, razorpay_signature),
        status = 'Captured',
        method = coalesce(p_payment_method, method),
        raw_payload = coalesce(p_raw_payload, raw_payload),
        verified_at = timezone('utc', now())
    where order_id = p_order_id
      and razorpay_order_id = p_razorpay_order_id;
  end if;

  -- Increment coupon usage if applied
  if v_order.coupon_code is not null then
    update public.coupons
    set used_count = used_count + 1
    where upper(code) = upper(v_order.coupon_code);
  end if;

  return jsonb_build_object(
    'ok', true,
    'already_processed', false,
    'order_number', v_order.order_number
  );
end;
$$;

-- ------------------------------------------------------------------------------
-- Atomic Inventory Restoration RPC (for cancellations / refunds)
-- ------------------------------------------------------------------------------
create or replace function public.restore_order_inventory(
  p_order_id uuid,
  p_order_status public.order_status_enum default 'cancelled',
  p_payment_status public.payment_status_enum default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Order not found');
  end if;

  if v_order.inventory_deducted then
    for v_item in
      select oi.variant_id, oi.quantity
      from public.order_items oi
      where oi.order_id = p_order_id
        and oi.variant_id is not null
      order by oi.variant_id
    loop
      update public.inventory
      set quantity = quantity + v_item.quantity
      where variant_id = v_item.variant_id;

      update public.product_variants
      set is_available = true
      where id = v_item.variant_id;
    end loop;
  end if;

  update public.orders
  set order_status = p_order_status,
      payment_status = coalesce(p_payment_status, payment_status),
      inventory_deducted = false
  where id = p_order_id;

  return jsonb_build_object('ok', true, 'restored', v_order.inventory_deducted);
end;
$$;

-- ------------------------------------------------------------------------------
-- Enable Row Level Security on ALL Tables
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.shipments enable row level security;
alter table public.returns enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.webhook_events enable row level security;
alter table public.homepage_banners enable row level security;
alter table public.lookbook_entries enable row level security;

-- ------------------------------------------------------------------------------
-- Policies: profiles & user_roles
-- ------------------------------------------------------------------------------
drop policy if exists "Users read own profile or admin" on public.profiles;
create policy "Users read own profile or admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "Users read own roles or admin" on public.user_roles;
create policy "Users read own roles or admin" on public.user_roles
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage roles" on public.user_roles;
create policy "Admins manage roles" on public.user_roles
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- Policies: Catalog & CMS (Public read for active items, Admin full write)
-- ------------------------------------------------------------------------------
drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories" on public.categories
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.is_active = true or public.is_admin())
    )
  );
drop policy if exists "Admins manage product images" on public.product_images;
create policy "Admins manage product images" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants" on public.product_variants
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.is_active = true or public.is_admin())
    )
  );
drop policy if exists "Admins manage product variants" on public.product_variants;
create policy "Admins manage product variants" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read inventory" on public.inventory;
create policy "Public read inventory" on public.inventory
  for select using (true);
drop policy if exists "Admins manage inventory" on public.inventory;
create policy "Admins manage inventory" on public.inventory
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active banners" on public.homepage_banners;
create policy "Public read active banners" on public.homepage_banners
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins manage banners" on public.homepage_banners;
create policy "Admins manage banners" on public.homepage_banners
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active lookbook" on public.lookbook_entries;
create policy "Public read active lookbook" on public.lookbook_entries
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admins manage lookbook" on public.lookbook_entries;
create policy "Admins manage lookbook" on public.lookbook_entries
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- Policies: Addresses, Carts, Wishlists
-- ------------------------------------------------------------------------------
drop policy if exists "Users manage own addresses" on public.addresses;
create policy "Users manage own addresses" on public.addresses
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users manage own carts" on public.carts;
create policy "Users manage own carts" on public.carts
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users manage own cart items" on public.cart_items;
create policy "Users manage own cart items" on public.cart_items
  for all using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist" on public.wishlists
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users manage own wishlist items" on public.wishlist_items;
create policy "Users manage own wishlist items" on public.wishlist_items
  for all using (
    exists (
      select 1 from public.wishlists w
      where w.id = wishlist_id and (w.user_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.wishlists w
      where w.id = wishlist_id and (w.user_id = auth.uid() or public.is_admin())
    )
  );

-- ------------------------------------------------------------------------------
-- Policies: Orders, Order Items, Payments, Shipments, Returns
-- (Writes happen exclusively via trusted server routes using service_role)
-- ------------------------------------------------------------------------------
drop policy if exists "Users read own orders or admin" on public.orders;
create policy "Users read own orders or admin" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own order items or admin" on public.order_items;
create policy "Users read own order items or admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Users read own payments or admin" on public.payments;
create policy "Users read own payments or admin" on public.payments
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Users read own shipments or admin" on public.shipments;
create policy "Users read own shipments or admin" on public.shipments
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists "Admins manage shipments" on public.shipments;
create policy "Admins manage shipments" on public.shipments
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read and create own returns" on public.returns;
create policy "Users read and create own returns" on public.returns
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Users insert own returns" on public.returns;
create policy "Users insert own returns" on public.returns
  for insert with check (auth.uid() = user_id);
drop policy if exists "Admins manage returns" on public.returns;
create policy "Admins manage returns" on public.returns
  for update using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- Policies: Coupons, Contact, Newsletter, Webhooks
-- ------------------------------------------------------------------------------
drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public insert contact messages" on public.contact_messages;
create policy "Public insert contact messages" on public.contact_messages
  for insert with check (true);
drop policy if exists "Admins manage contact messages" on public.contact_messages;
create policy "Admins manage contact messages" on public.contact_messages
  for select using (public.is_admin());
drop policy if exists "Admins update contact messages" on public.contact_messages;
create policy "Admins update contact messages" on public.contact_messages
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public insert newsletter" on public.newsletter_subscribers;
create policy "Public insert newsletter" on public.newsletter_subscribers
  for insert with check (true);
drop policy if exists "Admins manage newsletter" on public.newsletter_subscribers;
create policy "Admins manage newsletter" on public.newsletter_subscribers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read webhook events" on public.webhook_events;
create policy "Admins read webhook events" on public.webhook_events
  for select using (public.is_admin());

-- ------------------------------------------------------------------------------
-- Supabase Storage Bucket: product-media
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-media', 'product-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read product media" on storage.objects;
create policy "Public read product media" on storage.objects
  for select using (bucket_id = 'product-media');

drop policy if exists "Admins upload product media" on storage.objects;
create policy "Admins upload product media" on storage.objects
  for insert with check (bucket_id = 'product-media' and public.is_admin());

drop policy if exists "Admins delete product media" on storage.objects;
create policy "Admins delete product media" on storage.objects
  for delete using (bucket_id = 'product-media' and public.is_admin());
