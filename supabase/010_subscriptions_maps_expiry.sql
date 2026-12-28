-- 010_subscriptions_maps_expiry.sql
-- Adds Premium tier, Google Maps storefront link, listing expiry & paused status,
-- subscription_payments table (PromptPay QR + Slip review), and private siamxo-payments bucket.

-- 1. Widen profiles.plan_tier to include 'premium' + add google_maps_url
alter table public.profiles
  drop constraint if exists profiles_plan_tier_check;

alter table public.profiles
  add constraint profiles_plan_tier_check
    check (plan_tier in ('free', 'pro', 'premium', 'admin'));

alter table public.profiles
  add column if not exists google_maps_url text,
  add column if not exists plan_expires_at timestamptz;

-- 2. Widen listings.status to include 'paused' (distinct from soft-deleted 'hidden') + add expires_at
alter table public.listings
  drop constraint if exists listings_status_check;

alter table public.listings
  add constraint listings_status_check
    check (status in ('active', 'paused', 'sold', 'hidden', 'flagged'));

alter table public.listings
  add column if not exists expires_at timestamptz;

update public.listings
  set expires_at = coalesce(created_at, now()) + interval '60 days'
  where expires_at is null and status = 'active';

create index if not exists idx_listings_status_expires
  on public.listings(status, expires_at);

-- 3. Subscription payments table (PromptPay QR + bank transfer slip review)
create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  target_plan text not null check (target_plan in ('pro', 'premium')),
  billing_cycle text not null check (billing_cycle in ('monthly', 'yearly')),
  amount_thb integer not null check (amount_thb > 0),
  slip_path text not null,
  transfer_note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscription_payments_profile
  on public.subscription_payments(profile_id, created_at desc);

create index if not exists idx_subscription_payments_status
  on public.subscription_payments(status, created_at desc);

alter table public.subscription_payments enable row level security;
revoke all on public.subscription_payments from anon, authenticated;

-- 4. Private Storage bucket for bank transfer slips (never public!)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'siamxo-payments',
  'siamxo-payments',
  false,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
