-- 011_premium_plus_tier.sql
-- Adds 'premium_plus' (฿499/mo, 500 active listings) tier to profiles and subscription_payments.

alter table public.profiles
  drop constraint if exists profiles_plan_tier_check;

alter table public.profiles
  add constraint profiles_plan_tier_check
    check (plan_tier in ('free', 'pro', 'premium', 'premium_plus', 'admin'));

alter table public.subscription_payments
  drop constraint if exists subscription_payments_target_plan_check;

alter table public.subscription_payments
  add constraint subscription_payments_target_plan_check
    check (target_plan in ('pro', 'premium', 'premium_plus'));
