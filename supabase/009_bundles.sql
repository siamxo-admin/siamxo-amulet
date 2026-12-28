-- 009_bundles.sql
-- Steam-style relational Bundles: Pro/Admin sellers group 2+ existing active listings
-- into a discounted promotional bundle. Buyers see bundles on /bundles, /bundles/[id],
-- and automatically recommended on any constituent listing's /item/[id] page.

create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  bundle_price_thb integer not null check (bundle_price_thb > 0),
  status text not null default 'active' check (status in ('active', 'sold', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bundle_items (
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (bundle_id, listing_id)
);

create index if not exists idx_bundles_seller_status
  on public.bundles(seller_id, status, created_at desc);

create index if not exists idx_bundle_items_listing
  on public.bundle_items(listing_id);

alter table public.bundles enable row level security;
alter table public.bundle_items enable row level security;

revoke all on public.bundles from anon, authenticated;
revoke all on public.bundle_items from anon, authenticated;
