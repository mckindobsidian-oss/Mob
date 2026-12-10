-- Additive migration for recurring tasks, task checklists, streak rest days, and local-timezone Flow reports.
begin;

alter table public.mob_tasks
  add column if not exists recurrence text not null default '' check (recurrence in ('', 'daily', 'weekdays', 'weekly', 'monthly')),
  add column if not exists subtasks jsonb not null default '[]'::jsonb check (jsonb_typeof(subtasks) = 'array' and octet_length(subtasks::text) <= 4096);

alter table public.mob_settings
  add column if not exists rest_days smallint[] not null default '{}' check (cardinality(rest_days) <= 7 and rest_days <@ array[0,1,2,3,4,5,6]::smallint[]);

create or replace function mob_internal.flow_report_tz(device uuid, usage_range text, tz_offset integer default 0)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select least(840, greatest(-720, coalesce(tz_offset, 0))) * interval '1 minute' as shift
  ), request as (
    select auth.uid() as owner,
      ((now() + (select shift from params)) at time zone 'UTC')::date as local_today,
      (now() at time zone 'UTC')::date as utc_today,
      case usage_range when '7-days' then 7 when '30-days' then 30 else 1 end as days,
      (select shift from params) as shift
    where usage_range in ('today', 'yesterday', '7-days', '30-days')
  ), bounds as (
    select owner, local_today, utc_today, days, shift,
      (((local_today - case when usage_range = 'yesterday' then 1 else days - 1 end)::timestamp at time zone 'UTC') - shift) as start_at,
      (((local_today + case when usage_range = 'yesterday' then 0 else 1 end)::timestamp at time zone 'UTC') - shift) as end_at
    from request where owner is not null
  ), prefs as (
    select p.cleared_at, p.hidden
    from mob_internal.flow_preferences p join bounds b on p.user_id = b.owner
  ), visible as (
    select a.*
    from mob_internal.flow_activity a join bounds b on a.user_id = b.owner
    where a.hour >= b.start_at and a.hour < b.end_at
      and not ((a.source || ':' || a.label) = any(coalesce((select hidden from prefs), '{}')))
  ), buckets as (
    select extract(epoch from case when (select days from bounds) = 1 then hour
      else ((date_trunc('day', (hour + (select shift from bounds)) at time zone 'UTC')::timestamp at time zone 'UTC') - (select shift from bounds)) end)::bigint as stamp,
      source, sum(seconds) as seconds
    from visible group by 1, 2
  ), labels as (
    select source, label, sum(seconds) as seconds, sum(visits) as visits
    from visible group by 1, 2 order by 3 desc, 1, 2 limit 100
  ), recent as (
    select a.* from mob_internal.flow_activity a join bounds b on a.user_id = b.owner
    where a.hour >= now() - interval '7 days'
  ), catalog as (
    select distinct source, label from recent
    where source in ('app', 'desktop', 'website') order by source, label limit 500
  ), today_totals as (
    select source, label, sum(seconds) as seconds
    from recent where hour >= ((select utc_today from bounds)::timestamp at time zone 'UTC')
    group by 1, 2
  )
  select jsonb_build_object(
    'range', usage_range, 'day', b.local_today, 'utcDay', b.utc_today, 'epoch', coalesce((select cleared_at from prefs), 0),
    'hidden', coalesce((select hidden from prefs), '{}'),
    'hours', coalesce((select jsonb_agg(jsonb_build_array(stamp, source, seconds) order by stamp, source) from buckets), '[]'),
    'items', coalesce((select jsonb_agg(jsonb_build_array(source, label, seconds, visits) order by seconds desc, source, label) from labels), '[]'),
    'devices', (select count(distinct device_id) from visible),
    'ownVisible', exists (select 1 from visible where device_id = device),
    'visits', (select coalesce(sum(visits), 0) from visible),
    'own', coalesce((select jsonb_agg(jsonb_build_array(extract(epoch from hour)::bigint, source, label, seconds, visits))
      from recent where device_id = device and ((hour >= b.start_at and hour < b.end_at)
        or hour >= (b.utc_today::timestamp at time zone 'UTC'))), '[]'),
    'catalog', coalesce((select jsonb_agg(jsonb_build_array(source, label)) from catalog), '[]'),
    'totals', coalesce((select jsonb_agg(jsonb_build_array(source, label, seconds)) from today_totals), '[]')
  ) from bounds b
$$;

create or replace function public.mob_flow_report_tz(device uuid, usage_range text, tz_offset integer default 0)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select mob_internal.flow_report_tz(device, usage_range, tz_offset) $$;

revoke all on function mob_internal.flow_report_tz(uuid, text, integer), public.mob_flow_report_tz(uuid, text, integer) from public, anon, authenticated;
grant execute on function mob_internal.flow_report_tz(uuid, text, integer), public.mob_flow_report_tz(uuid, text, integer) to authenticated;

commit;
