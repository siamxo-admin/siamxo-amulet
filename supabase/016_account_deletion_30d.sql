-- 016: 30-day Deactivation -> Auto Anonymization account deletion flow (PDPA + anti-fraud grace window).

alter table public.profiles
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists deletion_scheduled_at timestamptz,
  add column if not exists deleted_at timestamptz;

create index if not exists idx_profiles_deletion_scheduled
  on public.profiles (deletion_scheduled_at)
  where deletion_scheduled_at is not null and deleted_at is null;
