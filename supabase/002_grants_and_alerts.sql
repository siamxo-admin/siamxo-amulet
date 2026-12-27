-- SiamXO Patch 002: Explicit API Grants (required when auto-grant is disabled)
-- + stock_alerts table for /scan demand capture ("แจ้งเตือนเมื่อมีของเข้า")
-- + public blacklist/report fields on reports table

-- 1. Grant schema & table access cleanly
grant usage on schema public to anon, authenticated, service_role;

grant select on table
  public.verticals,
  public.catalog_entities,
  public.profiles,
  public.listings,
  public.listing_media,
  public.knowledge_articles,
  public.reviews
to anon, authenticated;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- 2. Extend reports table for public credit lookup (phone / LINE ID / bank account)
alter table public.reports
  add column if not exists target_type text check (target_type in ('phone', 'line_id', 'bank_account')),
  add column if not exists target_value text,
  add column if not exists seller_alias text,
  add column if not exists evidence_count integer not null default 1;

create index if not exists idx_reports_target_value on public.reports(target_value);

alter table public.reports enable row level security;
drop policy if exists "Public read verified blacklist reports" on public.reports;
create policy "Public read verified blacklist reports"
  on public.reports for select
  using (status in ('reviewing', 'resolved'));

-- 3. Demand capture table for /scan ("ยังไม่มีรุ่นนี้ — แจ้งเตือนเมื่อมีของเข้าใหม่")
create table if not exists public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  vertical_slug text not null default 'amulet',
  entity_slug text not null,
  query_hint text,
  contact_channel text not null,
  status text not null default 'active' check (status in ('active', 'notified', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.stock_alerts enable row level security;
grant all privileges on table public.stock_alerts to service_role;
