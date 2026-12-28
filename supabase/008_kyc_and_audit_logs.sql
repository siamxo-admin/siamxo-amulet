-- 008: Hybrid KYC (Selfie kept privately for traceability, ID card photo deleted after review, HMAC hash only)
-- + audit_logs table for Thai Computer Crime Act traffic logging (>= 90 days retention).

alter table public.profiles
  add column if not exists kyc_method text check (kyc_method is null or kyc_method in ('manual', 'thaid')),
  add column if not exists verified_legal_name text,
  add column if not exists id_card_last4 text,
  add column if not exists id_card_hash text,
  add column if not exists kyc_bank_name text;

create unique index if not exists idx_profiles_id_card_hash_unique
  on public.profiles (id_card_hash)
  where id_card_hash is not null;

create table if not exists public.kyc_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  method text not null default 'manual' check (method in ('manual', 'thaid')),
  legal_name text not null,
  id_last4 text not null,
  id_card_hash text not null,
  bank_name text,
  selfie_path text not null,
  id_card_path text,
  consent_at timestamptz not null default now(),
  submitted_ip text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_kyc_status_created on public.kyc_submissions(status, created_at desc);
create index if not exists idx_kyc_user on public.kyc_submissions(user_id, created_at desc);

alter table public.kyc_submissions enable row level security;
revoke all on public.kyc_submissions from anon, authenticated;
grant select, insert, update on public.kyc_submissions to service_role;

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  target_type text,
  target_id text,
  ip_address text,
  user_agent text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id, created_at desc);

alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from anon, authenticated;
grant select, insert on public.audit_logs to service_role;
grant usage, select on sequence public.audit_logs_id_seq to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'siamxo-kyc',
  'siamxo-kyc',
  false,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
