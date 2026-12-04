-- PlayPadel online backend, hosted in the Lowveld Padel Supabase project.
-- Separate game_* tables; the league tables are not touched.
-- Players are identified by a random secret kept on the phone (stored here only as a SHA-256 hash).
-- A short restore code lets a player move their saved career to a new phone.

create table if not exists public.game_players (
  id uuid primary key default gen_random_uuid(),
  secret_hash text not null,
  restore_code text not null unique,
  name text not null default 'Player' check (char_length(name) <= 40),
  country text not null default '' check (char_length(country) <= 2),
  shirt text, level int not null default 1, titles jsonb not null default '{}'::jsonb,
  wins int not null default 0, losses int not null default 0, pts int not null default 0,
  week_key text, week_xp int not null default 0, partner text,
  platform text, app_version text,
  save jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists game_players_pts_idx on public.game_players (pts desc);
create index if not exists game_players_week_idx on public.game_players (week_key, week_xp desc);

create table if not exists public.game_feedback (
  id bigint generated always as identity primary key,
  player_id uuid references public.game_players(id) on delete set null,
  rating int check (rating between 1 and 5),
  message text not null check (char_length(message) <= 8000),
  platform text, app_version text, device text,
  created_at timestamptz not null default now()
);

alter table public.game_players enable row level security;
alter table public.game_feedback enable row level security;
revoke all on public.game_players from anon, authenticated;
revoke all on public.game_feedback from anon, authenticated;
-- Leaderboard: public columns only (no secret, restore code or save)
grant select (id, name, country, shirt, level, titles, wins, losses, pts, week_key, week_xp, partner) on public.game_players to anon, authenticated;
drop policy if exists game_players_read on public.game_players;
create policy game_players_read on public.game_players for select to anon, authenticated using (true);

create or replace function public.game_hash(p text) returns text language sql immutable
  set search_path = '' as $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

create or replace function public.game_new_code() returns text language plpgsql
  set search_path = '' as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..8 loop c := c || substr(alphabet, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from public.game_players where restore_code = c);
  end loop;
  return c;
end $$;

create or replace function public.game_register(p_secret text, p_name text, p_country text, p_platform text, p_version text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.game_players;
begin
  if p_secret is null or char_length(p_secret) < 32 or char_length(p_secret) > 128 then raise exception 'bad secret'; end if;
  insert into public.game_players (secret_hash, restore_code, name, country, platform, app_version)
  values (public.game_hash(p_secret), public.game_new_code(), left(coalesce(nullif(trim(p_name), ''), 'Player'), 40),
          left(coalesce(p_country, ''), 2), left(p_platform, 20), left(p_version, 40))
  returning * into r;
  return jsonb_build_object('id', r.id, 'code', r.restore_code);
end $$;

create or replace function public.game_update(p_id uuid, p_secret text, p_data jsonb, p_save jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_save is not null and pg_column_size(p_save) > 200000 then raise exception 'save too large'; end if;
  update public.game_players set
    name = left(coalesce(nullif(trim(p_data->>'name'), ''), name), 40),
    country = left(coalesce(p_data->>'country', country), 2),
    shirt = left(p_data->>'shirt', 20),
    level = least(greatest(coalesce((p_data->>'level')::int, level), 1), 999),
    titles = case when jsonb_typeof(p_data->'titles') = 'object' and pg_column_size(p_data->'titles') < 4000 then p_data->'titles' else titles end,
    wins = greatest(coalesce((p_data->>'wins')::int, wins), 0),
    losses = greatest(coalesce((p_data->>'losses')::int, losses), 0),
    pts = greatest(coalesce((p_data->>'pts')::int, pts), 0),
    week_key = left(p_data->>'week_key', 20),
    week_xp = greatest(coalesce((p_data->>'week_xp')::int, 0), 0),
    partner = left(p_data->>'partner', 40),
    platform = left(p_data->>'platform', 20),
    app_version = left(p_data->>'app_version', 40),
    save = coalesce(p_save, save),
    updated_at = now()
  where id = p_id and secret_hash = public.game_hash(p_secret);
end $$;

-- Move a career to a new phone: the code proves ownership; a new secret replaces the old one.
create or replace function public.game_restore(p_code text, p_new_secret text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.game_players;
begin
  if p_new_secret is null or char_length(p_new_secret) < 32 then raise exception 'bad secret'; end if;
  update public.game_players set secret_hash = public.game_hash(p_new_secret), updated_at = now()
  where restore_code = upper(replace(replace(trim(p_code), '-', ''), ' ', ''))
  returning * into r;
  if r.id is null then return null; end if;
  return jsonb_build_object('id', r.id, 'code', r.restore_code, 'save', r.save);
end $$;

create or replace function public.game_feedback_send(p_id uuid, p_secret text, p_rating int, p_message text, p_platform text, p_version text, p_device text)
returns void language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  select id into pid from public.game_players where id = p_id and secret_hash = public.game_hash(p_secret);
  insert into public.game_feedback (player_id, rating, message, platform, app_version, device)
  values (pid, case when p_rating between 1 and 5 then p_rating end, left(p_message, 8000), left(p_platform, 20), left(p_version, 40), left(p_device, 300));
end $$;

revoke all on function public.game_hash(text), public.game_new_code() from public, anon, authenticated;
grant execute on function public.game_register(text, text, text, text, text) to anon, authenticated;
grant execute on function public.game_update(uuid, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.game_restore(text, text) to anon, authenticated;
grant execute on function public.game_feedback_send(uuid, text, int, text, text, text, text) to anon, authenticated;
