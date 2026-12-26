-- SiamXO — Reusable Collectibles Engine Schema (Supabase / PostgreSQL + pgvector)
-- Designed to support Thai Amulets first and clone cleanly to watches, cards, toys, coins.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- 1. Vertical Plug-ins (amulet, watch, card, toy, etc.)
create table if not exists public.verticals (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_th text not null,
  route_base text not null,
  attribute_schema jsonb not null default '[]'::jsonb,
  ai_prompt_config jsonb not null default '{}'::jsonb,
  seo_templates jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Curated SEO Catalog Entities (monk / category / brand / set)
create table if not exists public.catalog_entities (
  id uuid primary key default gen_random_uuid(),
  vertical_id uuid not null references public.verticals(id) on delete cascade,
  parent_id uuid references public.catalog_entities(id) on delete set null,
  entity_type text not null check (entity_type in ('category', 'monk', 'temple', 'series', 'brand', 'set')),
  slug text not null,
  name_th text not null,
  name_en text,
  aliases text[] not null default '{}',
  region text,
  is_popular boolean not null default false,
  seo_summary text,
  seo_guide_md text,
  faq_json jsonb not null default '[]'::jsonb,
  median_price_thb numeric(12, 2),
  listing_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (vertical_id, slug)
);

-- 3. Profiles / Shops (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  shop_slug text unique,
  display_name text not null,
  line_user_id text unique,
  line_id_public text,
  phone_public text,
  province text,
  bio text,
  kyc_status text not null default 'unverified' check (kyc_status in ('unverified', 'pending', 'verified', 'rejected')),
  kyc_verified_at timestamptz,
  credit_balance integer not null default 0,
  rating_avg numeric(3, 2) not null default 0,
  review_count integer not null default 0,
  completed_sales integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Listings (multi-vertical via attributes JSONB + hybrid search embeddings)
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  public_code bigint generated always as identity (start with 100001) unique,
  vertical_id uuid not null references public.verticals(id),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  entity_id uuid references public.catalog_entities(id) on delete set null,
  title text not null,
  description text not null default '',
  price_thb numeric(12, 2) not null default 0,
  price_type text not null default 'fixed' check (price_type in ('fixed', 'negotiable', 'call', 'show')),
  status text not null default 'active' check (status in ('active', 'sold', 'hidden', 'flagged')),
  province text not null,
  region text not null,
  attributes jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  is_featured boolean not null default false,
  featured_until timestamptz,
  last_bumped_at timestamptz not null default now(),
  view_count integer not null default 0,
  contact_click_count integer not null default 0,
  text_embedding vector(768),
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_vertical_status on public.listings(vertical_id, status, is_featured desc, last_bumped_at desc);
create index if not exists idx_listings_entity on public.listings(entity_id, status);
create index if not exists idx_listings_attrs on public.listings using gin(attributes);

-- 5. Listing Media (Cloudflare R2 + pHash anti-theft + image embeddings for /scan)
create table if not exists public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  r2_key text not null,
  webp_urls jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  phash text,
  image_embedding vector(768),
  created_at timestamptz not null default now()
);

create index if not exists idx_media_phash on public.listing_media(phash);

-- 6. Credit Ledger & Auto-Boost Schedules
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_thb integer not null,
  tx_type text not null check (tx_type in ('topup_promptpay', 'bump', 'auto_boost', 'featured_7d', 'featured_14d', 'featured_30d', 'extra_post')),
  ref_listing_id uuid references public.listings(id) on delete set null,
  slip_r2_key text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.boost_schedules (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  interval_hours integer not null default 24,
  next_run_at timestamptz not null,
  remaining_runs integer not null default 0,
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  created_at timestamptz not null default now()
);

-- 7. SEO Knowledge Hub Articles
create table if not exists public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  vertical_id uuid not null references public.verticals(id) on delete cascade,
  entity_id uuid references public.catalog_entities(id) on delete set null,
  slug text not null,
  title text not null,
  excerpt text,
  content_md text not null,
  faq_json jsonb not null default '[]'::jsonb,
  read_time_minutes integer not null default 3,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (vertical_id, slug)
);

-- 8. Trust: Seller Reviews & Anti-Scam Reports
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('stolen_photo', 'suspected_fake', 'scam', 'wrong_category', 'spam')),
  details text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

-- Row Level Security (baseline)
alter table public.verticals enable row level security;
alter table public.catalog_entities enable row level security;
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.knowledge_articles enable row level security;

create policy "Public read verticals" on public.verticals for select using (true);
create policy "Public read entities" on public.catalog_entities for select using (true);
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Public read active/sold listings" on public.listings for select using (status in ('active', 'sold'));
create policy "Public read listing media" on public.listing_media for select using (true);
create policy "Public read published knowledge" on public.knowledge_articles for select using (published_at is not null);
