-- Every privileged catalogue and storage policy requires a visible fs_admin row.
alter policy self_only on public.fs_admin to authenticated
using (id=(select auth.uid()) and (select auth.jwt()->>'aal')='aal2');

create schema if not exists fs_private;
revoke all on schema fs_private from public, anon, authenticated;
create table fs_private.daily_backups (
  backup_date date primary key,
  captured_at timestamptz not null default now(),
  catalog jsonb not null,
  admin_ids uuid[] not null
);
alter table fs_private.daily_backups enable row level security;
revoke all on fs_private.daily_backups from public, anon, authenticated;

create function fs_private.snapshot() returns void language plpgsql security invoker
set search_path='' as $$
declare
  today date := (now() at time zone 'Asia/Colombo')::date;
begin
  insert into fs_private.daily_backups(backup_date,catalog,admin_ids)
    select today, (select jsonb_agg(c order by c.audience) from public.fs_catalog c),
      array(select id from public.fs_admin order by id)
    on conflict (backup_date) do nothing;
  delete from fs_private.daily_backups where backup_date < today - 29;
end $$;
revoke all on function fs_private.snapshot() from public, anon, authenticated;
select fs_private.snapshot();

-- Hosted scheduler (UTC 20:30 = 02:00 in Sri Lanka).
create extension if not exists pg_cron;
select cron.schedule('flour-shower-daily','30 20 * * *','select fs_private.snapshot()');
