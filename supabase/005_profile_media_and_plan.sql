-- 005: Profile Avatar, Storefront Cover Banner, and Plan Tier (Free / Pro / Admin)
-- Safe to run multiple times (idempotent).

alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists cover_url text,
  add column if not exists plan_tier text not null default 'free'
    check (plan_tier in ('free', 'pro', 'admin')),
  add column if not exists plan_expires_at timestamptz;

grant select, insert, update on public.profiles to authenticated, service_role;
