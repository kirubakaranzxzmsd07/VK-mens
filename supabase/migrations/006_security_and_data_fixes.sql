-- ==============================================================================
-- VK FOR MEN — 006: Security & data fixes
-- Run after 001–005 in the Supabase SQL Editor. Safe to run more than once.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Order confirmation
--    - checks ALL items first, so a failed order never takes stock for some items
--    - never takes stock twice (also for COD orders)
--    - never confirms an order that was already cancelled or refunded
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
  v_stock integer;
begin
  -- Lock the order so the payment page and the webhook can't run this at the same time
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Order not found');
  end if;

  -- Stock was already taken for this order: nothing more to do
  if v_order.inventory_deducted then
    return jsonb_build_object(
      'ok', true,
      'already_processed', true,
      'order_number', v_order.order_number
    );
  end if;

  if v_order.order_status in ('cancelled', 'refunded') then
    return jsonb_build_object('ok', false, 'error', 'This order was cancelled');
  end if;

  -- Pass 1: lock and check every item before changing anything
  for v_item in
    select oi.variant_id, sum(oi.quantity)::integer as quantity, min(oi.sku) as sku
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.variant_id is not null
    group by oi.variant_id
    order by oi.variant_id
  loop
    select quantity into v_stock
    from public.inventory
    where variant_id = v_item.variant_id
    for update;

    if not found or v_stock < v_item.quantity then
      return jsonb_build_object(
        'ok', false,
        'error', format('Insufficient inventory for SKU %s', v_item.sku)
      );
    end if;
  end loop;

  -- Pass 2: take the stock (rows are still locked from pass 1)
  for v_item in
    select oi.variant_id, sum(oi.quantity)::integer as quantity
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.variant_id is not null
    group by oi.variant_id
    order by oi.variant_id
  loop
    update public.inventory
    set quantity = quantity - v_item.quantity
    where variant_id = v_item.variant_id
    returning quantity into v_stock;

    update public.product_variants
    set is_available = v_stock > 0
    where id = v_item.variant_id;
  end loop;

  update public.orders
  set payment_status = case
        when p_payment_method = 'cod' then 'Pending'::public.payment_status_enum
        else 'Captured'::public.payment_status_enum
      end,
      order_status = 'confirmed',
      inventory_deducted = true
  where id = p_order_id;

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
-- 2. Only the server (service role key) may run the order and stock functions.
--    Without this, anyone with the public anon key could call them through
--    /rest/v1/rpc and mark an unpaid order as paid.
-- ------------------------------------------------------------------------------
revoke execute on function public.confirm_order_and_deduct_inventory(uuid, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.confirm_order_and_deduct_inventory(uuid, text, text, text, text, jsonb)
  to service_role;

revoke execute on function public.restore_order_inventory(uuid, public.order_status_enum, public.payment_status_enum)
  from public, anon, authenticated;
grant execute on function public.restore_order_inventory(uuid, public.order_status_enum, public.payment_status_enum)
  to service_role;

-- ------------------------------------------------------------------------------
-- 3. No direct inserts from the browser. The server saves these rows with the
--    service key after validating them and applying rate limits.
-- ------------------------------------------------------------------------------
drop policy if exists "Public insert contact messages" on public.contact_messages;
drop policy if exists "Public insert newsletter" on public.newsletter_subscribers;
drop policy if exists "Customers and guests can submit reviews" on public.reviews;
drop policy if exists "Users insert own returns" on public.returns;

-- ------------------------------------------------------------------------------
-- 4. Customers cannot unblock themselves
-- ------------------------------------------------------------------------------
create or replace function public.protect_profile_block_flag()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.is_blocked is distinct from old.is_blocked
     and current_user in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'Only an admin can change is_blocked';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_block_flag on public.profiles;
create trigger trg_profiles_protect_block_flag
  before update on public.profiles
  for each row execute function public.protect_profile_block_flag();

-- ------------------------------------------------------------------------------
-- 5. Accept the values the app already uses
-- ------------------------------------------------------------------------------
alter type public.return_type_enum add value if not exists 'issue_report';

alter table public.contact_messages
  drop constraint if exists contact_messages_status_check;
alter table public.contact_messages
  add constraint contact_messages_status_check
  check (status in ('new', 'in_review', 'resolved', 'read', 'replied'));

-- ------------------------------------------------------------------------------
-- 6. New columns
-- ------------------------------------------------------------------------------
alter table public.orders
  add column if not exists delivered_at timestamptz,
  add column if not exists total_weight_grams integer;

alter table public.coupons
  add column if not exists once_per_customer boolean not null default false;

-- ------------------------------------------------------------------------------
-- 7. Shared rate limit counter (works across every Vercel server instance)
-- ------------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

-- RLS on with no policies: only the server can use this table
alter table public.rate_limits enable row level security;

create or replace function public.hit_rate_limit(p_key text, p_window_seconds integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz;
  v_hits integer;
begin
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;

  -- Remove old rows now and then
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits;
end;
$$;

revoke execute on function public.hit_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer) to service_role;

-- ------------------------------------------------------------------------------
-- 8. One-time clean-up of existing data
-- ------------------------------------------------------------------------------
-- Coupon codes are now matched exactly, in upper case
update public.coupons
set code = upper(code)
where code <> upper(code);

-- The price shown on product cards must equal the price checkout charges
update public.products p
set base_price = v.min_price
from (
  select product_id, min(price) as min_price
  from public.product_variants
  group by product_id
) v
where v.product_id = p.id
  and p.base_price <> v.min_price;

-- Orders already delivered get a delivered date for the return window
update public.orders
set delivered_at = updated_at
where order_status = 'delivered'
  and delivered_at is null;
