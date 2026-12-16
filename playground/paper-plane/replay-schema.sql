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

-- Subsequent migration: validate untrusted public recordings and bound storage.
create schema if not exists paper_plane_internal;
revoke all on schema paper_plane_internal from public, anon, authenticated;
create or replace function paper_plane_internal.guard_replay_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f jsonb; t numeric; x numeric; y numeric; a numeric; fx numeric; previous_t numeric := -1; previous_y numeric := -1; i integer := 0; n integer;
begin
 if pg_catalog.jsonb_typeof(new.frames) is distinct from 'array' then raise exception 'Invalid replay'; end if;
 n := pg_catalog.jsonb_array_length(new.frames);
 if n < 2 or n > 1802 or pg_catalog.octet_length(new.frames::text)>85000 then raise exception 'Invalid replay size'; end if;
 for f in select value from pg_catalog.jsonb_array_elements(new.frames) loop
  i := i+1;
  if pg_catalog.jsonb_typeof(f) is distinct from 'array' then raise exception 'Invalid replay frame'; end if;
  if pg_catalog.jsonb_array_length(f)<>5 or exists(select 1 from pg_catalog.jsonb_array_elements(f) v where pg_catalog.jsonb_typeof(v) is distinct from 'number') then raise exception 'Invalid replay frame'; end if;
  t:=(f->>0)::numeric; x:=(f->>1)::numeric; y:=(f->>2)::numeric; a:=(f->>3)::numeric; fx:=(f->>4)::numeric;
  if t<>pg_catalog.trunc(t) or t<=previous_t or t>180000 or x<0 or x>375 or y<0 or y>1000000 or y<previous_y or a<0 or a>8 or fx not in (0,1,2) or (i=1 and t<>0) or (i<n and fx=2) or (i=n and (fx<>2 or t<400)) then raise exception 'Invalid replay trajectory'; end if;
  previous_t:=t; previous_y:=y;
 end loop;
 perform pg_catalog.pg_advisory_xact_lock(17391, 92653);
 if (select count(*) from public.paper_plane_replays_v1 where created_at>now()-interval '1 minute')>=60 then raise exception 'Replay upload limit'; end if;
 if (select count(*) from public.paper_plane_replays_v1 where seed=new.seed)>=3000 then raise exception 'Replay storage limit'; end if;
 return new;
end $$;
revoke all on function paper_plane_internal.guard_replay_insert() from public, anon, authenticated;
create trigger paper_plane_replay_guard before insert on public.paper_plane_replays_v1 for each row execute function paper_plane_internal.guard_replay_insert();
create index paper_plane_replay_created_at on public.paper_plane_replays_v1(created_at);
create extension if not exists pg_cron;
select cron.schedule('paper-plane-replay-retention','17 * * * *',$cleanup$delete from public.paper_plane_replays_v1 where created_at < now()-interval '14 days' or id in (select id from (select id,row_number() over(partition by seed order by created_at desc,id) as rn from public.paper_plane_replays_v1) r where rn>1000);$cleanup$);

-- Subsequent migration: public browser identity, not a login or ranking token.
alter table public.paper_plane_replays_v1 add column pilot_id uuid;
grant insert(pilot_id) on public.paper_plane_replays_v1 to anon, authenticated;
comment on column public.paper_plane_replays_v1.pilot_id is 'Public pseudonymous browser identifier solely for excluding own recordings; not an authentication credential. Legacy null rows are excluded by new clients.';
