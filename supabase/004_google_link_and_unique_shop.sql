-- 004: Google OAuth linking + case-insensitive unique shop/display name on public.profiles
-- Safe to run multiple times (idempotent).

alter table public.profiles
  add column if not exists google_sub text,
  add column if not exists google_email text;

create unique index if not exists idx_profiles_google_sub_unique
  on public.profiles (google_sub)
  where google_sub is not null;

create unique index if not exists idx_profiles_google_email_unique
  on public.profiles (lower(google_email))
  where google_email is not null;

-- Note: If duplicate display_name rows already exist, resolve them first before creating this index.
-- Check with:
--   select lower(btrim(display_name)) as norm, count(*) from public.profiles group by 1 having count(*) > 1;
create unique index if not exists idx_profiles_display_name_unique
  on public.profiles (lower(btrim(display_name)));

grant select, insert, update on public.profiles to authenticated, service_role;
