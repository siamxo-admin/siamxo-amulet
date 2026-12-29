-- 014: Phase 4 — 77-Province Amulet Services Directory & Verified Buyer Reviews.

-- 1. Extend profiles with service/craft shop fields (kept strictly separate from /amulet listings)
alter table public.profiles
  add column if not exists shop_type text not null default 'amulet_shop',
  add column if not exists service_categories text[] not null default '{}',
  add column if not exists service_starting_price_thb integer,
  add column if not exists service_tags text[] not null default '{}',
  add column if not exists service_portfolio jsonb not null default '[]'::jsonb,
  add column if not exists service_featured_province boolean not null default false;

alter table public.profiles
  drop constraint if exists profiles_shop_type_check;

alter table public.profiles
  add constraint profiles_shop_type_check
    check (shop_type in ('amulet_shop', 'service_shop', 'both'));

create index if not exists idx_profiles_service_directory
  on public.profiles(shop_type, province, service_featured_province desc)
  where shop_type in ('service_shop', 'both');

-- 2. Verified Buyer Reviews (only on sold listings, one review per buyer per listing, no self-reviews)
create table if not exists public.seller_reviews (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  accuracy_rating integer not null check (accuracy_rating between 1 and 5),
  shipping_rating integer not null check (shipping_rating between 1 and 5),
  overall_rating numeric(3, 2) not null check (overall_rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  constraint seller_reviews_no_self check (seller_id <> reviewer_id),
  constraint seller_reviews_unique_listing_reviewer unique (listing_id, reviewer_id)
);

create index if not exists idx_seller_reviews_seller_created
  on public.seller_reviews(seller_id, created_at desc);

alter table public.seller_reviews enable row level security;
revoke all on public.seller_reviews from anon, authenticated;
grant select, insert, delete on public.seller_reviews to service_role;
