-- 003: Seller shipping & default guarantee fields on public.profiles
alter table public.profiles
  add column if not exists sender_name text,
  add column if not exists sender_address text,
  add column if not exists default_guarantee text;

grant select, insert, update on public.profiles to authenticated, service_role;
