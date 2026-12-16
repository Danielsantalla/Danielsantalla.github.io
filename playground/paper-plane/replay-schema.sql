-- Applied separately in Supabase as paper_plane_replays_v1. Cosmetic public replays; no ranking writes.
create table public.paper_plane_replays_v1 (
 id uuid primary key, created_at timestamptz not null default now(),
 seed integer not null check (seed in (17391,48127,92653)),
 skin text not null check (skin ~ '^[a-zA-Z0-9_-]{1,24}$'),
 score integer not null check (score between 0 and 10000),
 frames jsonb not null check (jsonb_typeof(frames)='array' and jsonb_array_length(frames) between 2 and 1802 and octet_length(frames::text)<=85000)
);
alter table public.paper_plane_replays_v1 enable row level security;
revoke all on public.paper_plane_replays_v1 from public, anon, authenticated;
grant select on public.paper_plane_replays_v1 to anon, authenticated;
grant insert (id,seed,skin,score,frames) on public.paper_plane_replays_v1 to anon, authenticated;
create policy replay_read on public.paper_plane_replays_v1 for select to anon, authenticated using (created_at > now()-interval '14 days');
create policy replay_insert on public.paper_plane_replays_v1 for insert to anon, authenticated with check (created_at >= now()-interval '1 minute');
create index paper_plane_replay_seed_recent on public.paper_plane_replays_v1(seed, created_at desc);

-- Subsequent migration: public pilot alias for recorded flights.
alter table public.paper_plane_replays_v1 add column pilot_name text not null default 'Pilot' check (char_length(pilot_name) between 1 and 16 and octet_length(pilot_name)<=64 and pilot_name !~ '[[:cntrl:]]');
grant insert(pilot_name) on public.paper_plane_replays_v1 to anon, authenticated;
