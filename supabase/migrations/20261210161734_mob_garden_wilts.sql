create table public.mob_garden_wilts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null,
  day date not null check (day between '1900-01-01' and '2199-12-31'),
  primary key (user_id, id)
);

alter table public.mob_garden_wilts enable row level security;
revoke all on public.mob_garden_wilts from public, anon, authenticated;
grant select, insert on public.mob_garden_wilts to authenticated;
create policy mob_garden_read_own on public.mob_garden_wilts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy mob_garden_add_own on public.mob_garden_wilts for insert to authenticated
  with check ((select auth.uid()) = user_id);
