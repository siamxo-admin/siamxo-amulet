-- 007: Protect private profile columns (sender_address, google_email, restriction_note) from anon PostgREST reads
-- + Create private `siamxo-evidence` storage bucket + harden rls_auto_enable function.

drop policy if exists "Public read profiles" on public.profiles;
revoke select, insert, update on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to service_role;

do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'siamxo-evidence',
  'siamxo-evidence',
  false,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
