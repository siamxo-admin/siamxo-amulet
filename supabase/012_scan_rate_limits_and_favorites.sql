-- 012: Phase 1 — AI scan daily rate limits, favorites, and atomic view/contact counters.

-- 1. Daily AI Scan usage counter (per user UUID or hashed guest IP, keyed by Asia/Bangkok date)
create table if not exists public.ai_scan_usage (
  subject_key text not null,
  usage_date date not null,
  scan_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (subject_key, usage_date)
);

create index if not exists idx_ai_scan_usage_date on public.ai_scan_usage(usage_date);

alter table public.ai_scan_usage enable row level security;
revoke all on public.ai_scan_usage from anon, authenticated;
grant select, insert, update, delete on public.ai_scan_usage to service_role;

-- Atomic check-and-increment helper for AI scan rate limiting.
-- Pass p_daily_limit = null for unlimited (admin).
create or replace function public.consume_ai_scan_quota(
  p_subject_key text,
  p_usage_date date,
  p_daily_limit integer
)
returns table (
  allowed boolean,
  used_count integer,
  remaining integer
)
language plpgsql
security definer
as $$
declare
  v_count integer;
begin
  if p_daily_limit is null then
    insert into public.ai_scan_usage (subject_key, usage_date, scan_count, updated_at)
    values (p_subject_key, p_usage_date, 1, now())
    on conflict (subject_key, usage_date)
    do update set
      scan_count = public.ai_scan_usage.scan_count + 1,
      updated_at = now()
    returning scan_count into v_count;

    return query select true, v_count, null::integer;
    return;
  end if;

  insert into public.ai_scan_usage (subject_key, usage_date, scan_count, updated_at)
  values (p_subject_key, p_usage_date, 0, now())
  on conflict (subject_key, usage_date) do nothing;

  update public.ai_scan_usage
  set scan_count = scan_count + 1,
      updated_at = now()
  where subject_key = p_subject_key
    and usage_date = p_usage_date
    and scan_count < p_daily_limit
  returning scan_count into v_count;

  if found then
    return query select true, v_count, greatest(0, p_daily_limit - v_count);
  else
    select scan_count into v_count
    from public.ai_scan_usage
    where subject_key = p_subject_key
      and usage_date = p_usage_date;
    return query select false, coalesce(v_count, p_daily_limit), 0;
  end if;
end;
$$;

revoke all on function public.consume_ai_scan_quota(text, date, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_scan_quota(text, date, integer) to service_role;

-- 2. Saved / Favorited listings per logged-in user
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists idx_favorites_user_created on public.favorites(user_id, created_at desc);

alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to service_role;

-- 3. Atomic counters for listing views & seller contact clicks
create or replace function public.increment_listing_view(p_listing_id uuid)
returns integer
language plpgsql
security definer
as $$
declare
  v_count integer;
begin
  update public.listings
  set view_count = coalesce(view_count, 0) + 1
  where id = p_listing_id
  returning view_count into v_count;

  return coalesce(v_count, 0);
end;
$$;

create or replace function public.increment_listing_contact_click(p_listing_id uuid)
returns integer
language plpgsql
security definer
as $$
declare
  v_count integer;
begin
  update public.listings
  set contact_click_count = coalesce(contact_click_count, 0) + 1
  where id = p_listing_id
  returning contact_click_count into v_count;

  return coalesce(v_count, 0);
end;
$$;

revoke all on function public.increment_listing_view(uuid) from public, anon, authenticated;
revoke all on function public.increment_listing_contact_click(uuid) from public, anon, authenticated;
grant execute on function public.increment_listing_view(uuid) to service_role;
grant execute on function public.increment_listing_contact_click(uuid) to service_role;
