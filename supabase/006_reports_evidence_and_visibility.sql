-- 006: Private Report Evidence, Account Visibility Restriction (No Public Shaming), and Seller Appeal Flow
-- Safe to run multiple times (idempotent).

alter table public.profiles
  add column if not exists visibility_status text not null default 'normal'
    check (visibility_status in ('normal', 'restricted', 'suspended')),
  add column if not exists restriction_note text,
  add column if not exists restricted_at timestamptz;

alter table public.reports
  add column if not exists target_type text,
  add column if not exists target_value text,
  add column if not exists target_seller_id uuid references public.profiles(id) on delete set null,
  add column if not exists listing_public_code text,
  add column if not exists evidence_paths text[] not null default '{}',
  add column if not exists appeal_note text,
  add column if not exists appeal_evidence_paths text[] not null default '{}',
  add column if not exists appealed_at timestamptz,
  add column if not exists admin_note text,
  add column if not exists resolved_at timestamptz;

-- Widen legacy 002 target_type check constraint so 'listing' and 'shop' are accepted
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type is null or target_type in ('listing', 'shop', 'phone', 'line_id', 'bank_account'));

-- Remove legacy 002 public blacklist read policy so reports remain strictly private (PDPA/defamation safe)
alter table public.reports enable row level security;
drop policy if exists "Public read verified blacklist reports" on public.reports;
revoke select on public.reports from anon, authenticated;

create index if not exists idx_reports_status_created on public.reports(status, created_at desc);
create index if not exists idx_reports_target_seller on public.reports(target_seller_id);
create index if not exists idx_profiles_visibility on public.profiles(visibility_status);

grant select, insert, update on public.reports to service_role;
grant select, insert, update on public.profiles to authenticated, service_role;
