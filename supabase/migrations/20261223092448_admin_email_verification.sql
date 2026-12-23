create table fs_private.email_checks (
  admin_id uuid references public.fs_admin(id) on delete cascade,
  password_session uuid primary key,
  ticket uuid unique default gen_random_uuid() not null,
  started timestamptz default now() not null,
  email_session uuid unique,
  expires timestamptz
);
alter table fs_private.email_checks enable row level security;
revoke all on fs_private.email_checks from public, anon, authenticated;

create function public.fs_begin_email() returns uuid language plpgsql security definer
set search_path='' as $$
declare
  result uuid;
  claims jsonb := auth.jwt();
begin
  if not exists(select 1 from public.fs_admin where id=auth.uid())
    or not exists(select 1 from jsonb_array_elements(claims->'amr') a
      where a->>'method'='password' and (a->>'timestamp')::bigint >= extract(epoch from now())-120)
    then raise exception 'Sign in again'; end if;
  delete from fs_private.email_checks where started < now()-interval '1 day';
  insert into fs_private.email_checks(admin_id,password_session)
    values(auth.uid(),(claims->>'session_id')::uuid) returning ticket into result;
  return result;
end $$;

create function public.fs_finish_email(proof uuid) returns void language plpgsql security definer
set search_path='' as $$
declare claims jsonb := auth.jwt();
begin
  update fs_private.email_checks c
    set email_session=(claims->>'session_id')::uuid, expires=now()+interval '8 hours'
    where c.ticket=proof and c.admin_id=auth.uid() and c.email_session is null
      and c.password_session<>(claims->>'session_id')::uuid
      and c.started>now()-interval '10 minutes'
      and exists(select 1 from jsonb_array_elements(claims->'amr') a
        where a->>'method'='otp' and (a->>'timestamp')::bigint >= floor(extract(epoch from c.started)));
  if not found then raise exception 'Sign in again'; end if;
end $$;

create function fs_private.email_verified() returns boolean language sql stable security definer
set search_path='' as $$
  select exists(select 1 from fs_private.email_checks
    where admin_id=auth.uid() and email_session=(auth.jwt()->>'session_id')::uuid and expires>now())
$$;
revoke execute on function public.fs_begin_email(), public.fs_finish_email(uuid), fs_private.email_verified() from public, anon;
grant execute on function public.fs_begin_email(), public.fs_finish_email(uuid), fs_private.email_verified() to authenticated;
alter policy self_only on public.fs_admin to authenticated
using (id=(select auth.uid()) and ((select fs_private.email_verified()) or (select auth.jwt()->>'aal')='aal2'));
