-- Keep individual Android sessions without counting their old aggregate twice.
alter table public.mob_focus_sessions add column if not exists android_device_id uuid;
create index if not exists mob_focus_sessions_user_day_idx on public.mob_focus_sessions (user_id, day);

create or replace function mob_internal.leaderboard()
returns table(username text, minutes bigint, "position" bigint)
language sql stable security definer set search_path=''
as $$
  with migrated as (
    select user_id, android_device_id, sum(minutes)::bigint as minutes
    from public.mob_focus_sessions
    where android_device_id is not null
    group by user_id, android_device_id
  ), contributions as (
    select user_id, sum(minutes)::bigint as minutes from public.mob_focus_sessions group by user_id
    union all
    select legacy.user_id, greatest(0, legacy.minutes - coalesce(migrated.minutes, 0))
    from mob_internal.android_focus_scores legacy
    left join migrated on migrated.user_id = legacy.user_id and migrated.android_device_id = legacy.device_id
  ), scores as (
    select user_id, sum(c.minutes)::bigint as minutes from contributions c group by user_id
  )
  select h.username, coalesce(c.minutes, 0), rank() over(order by coalesce(c.minutes, 0) desc)
  from public.mob_handles h
  join public.mob_settings s using(user_id)
  left join scores c using(user_id)
  where (select auth.uid()) is not null and s.share_score
  order by coalesce(c.minutes, 0) desc, h.username
  limit 100;
$$;
revoke all on function mob_internal.leaderboard() from public, anon, authenticated;
grant execute on function mob_internal.leaderboard() to authenticated;

alter table public.mob_profile_photos add column if not exists photo_etag text generated always as (md5(photo)) stored;

create or replace function public.mob_profile_identity()
returns jsonb language sql stable security invoker set search_path=''
as $$
  select jsonb_build_object(
    'username', coalesce((select username from public.mob_handles where user_id = (select auth.uid())), ''),
    'photo_etag', coalesce((select photo_etag from public.mob_profile_photos where user_id = (select auth.uid())), '')
  );
$$;
revoke all on function public.mob_profile_identity() from public, anon, authenticated;
grant execute on function public.mob_profile_identity() to authenticated;
