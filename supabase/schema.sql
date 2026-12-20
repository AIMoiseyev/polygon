-- «Полигон» — таблицы для входа, профиля и избранного.
-- Как применить: Supabase → SQL Editor → New query → вставить весь файл → Run.
-- Можно запускать повторно: всё создаётся «если нет», политики пересоздаются.
--
-- Безопасность:
--   * в браузере только anon key; каждая таблица под RLS — человек видит и меняет только свои строки;
--   * ключ service_role сайту не нужен и нигде не используется;
--   * у anon (не вошедших) доступа к таблицам нет вообще.

-- ───────────── Профиль атлета ─────────────
create table if not exists public.profiles (
	id         uuid primary key references auth.users (id) on delete cascade,
	name       text check (char_length(name) <= 80),
	city       text check (char_length(city) <= 80),
	-- уровни как в фильтрах сайта (src/lib/filters.ts)
	level      text check (level in ('novice', 'amateur', 'rx', 'elite', 'masters', 'kids')),
	club       text check (char_length(club) <= 120),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

-- ───────────── Избранное ─────────────
-- event_id — ID турнира из таблицы «Полигона» (как в адресе /t/{id}/)
create table if not exists public.favorites (
	user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
	event_id   text not null check (event_id ~ '^[A-Za-z0-9-]{1,80}$'),
	created_at timestamptz not null default now(),
	primary key (user_id, event_id)
);

-- ───────────── «Я участвую» / план сезона (шаг 9) ─────────────
create table if not exists public.participations (
	user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
	event_id   text not null check (event_id ~ '^[A-Za-z0-9-]{1,80}$'),
	status     text not null default 'going' check (status in ('planned', 'going', 'done')),
	result     text check (char_length(result) <= 200),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	primary key (user_id, event_id)
);

-- ───────────── RLS: только свои строки ─────────────
alter table public.profiles       enable row level security;
alter table public.favorites      enable row level security;
alter table public.participations enable row level security;

-- (select auth.uid()) вместо auth.uid() — Postgres вычисляет его один раз на запрос, а не на каждую строку
drop policy if exists "profiles: свой профиль — чтение"    on public.profiles;
drop policy if exists "profiles: свой профиль — создание"  on public.profiles;
drop policy if exists "profiles: свой профиль — изменение" on public.profiles;
create policy "profiles: свой профиль — чтение"    on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: свой профиль — создание"  on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: свой профиль — изменение" on public.profiles for update to authenticated
	using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "favorites: свои — чтение"   on public.favorites;
drop policy if exists "favorites: свои — создание" on public.favorites;
drop policy if exists "favorites: свои — удаление" on public.favorites;
create policy "favorites: свои — чтение"   on public.favorites for select to authenticated using ((select auth.uid()) = user_id);
create policy "favorites: свои — создание" on public.favorites for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "favorites: свои — удаление" on public.favorites for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "participations: свои — чтение"    on public.participations;
drop policy if exists "participations: свои — создание"  on public.participations;
drop policy if exists "participations: свои — изменение" on public.participations;
drop policy if exists "participations: свои — удаление"  on public.participations;
create policy "participations: свои — чтение"    on public.participations for select to authenticated using ((select auth.uid()) = user_id);
create policy "participations: свои — создание"  on public.participations for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "participations: свои — изменение" on public.participations for update to authenticated
	using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "participations: свои — удаление"  on public.participations for delete to authenticated using ((select auth.uid()) = user_id);

-- Права: не вошедшим — ничего, вошедшим — только нужные операции (остальное отсекает RLS)
revoke all on public.profiles, public.favorites, public.participations from anon;
grant select, insert, update         on public.profiles       to authenticated;
grant select, insert, delete         on public.favorites      to authenticated;
grant select, insert, update, delete on public.participations to authenticated;

-- ───────────── Профиль создаётся сам при регистрации ─────────────
-- Имя берём из данных регистрации (options.data.name на сайте)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	insert into public.profiles (id, name)
	values (new.id, left(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 80))
	on conflict (id) do nothing;
	return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_user();

-- updated_at обновляется сам
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
	for each row execute function public.touch_updated_at();
drop trigger if exists participations_touch on public.participations;
create trigger participations_touch before update on public.participations
	for each row execute function public.touch_updated_at();
