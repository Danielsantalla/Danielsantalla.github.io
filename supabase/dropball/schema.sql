-- Server-only data. One current session per device and mode. Retain one best per UTC day.
create table public.dropball_session_v1 (
 scope text not null check(scope in ('live','preview')),
 player text not null check(player ~ '^[0-9a-f]{64}$'),
 course text not null,
 run uuid not null,
 started timestamptz not null default clock_timestamp(),
 finished boolean not null default false,
 primary key(scope,player,course)
);
create table public.dropball_score_v1 (
 scope text not null, player text not null, course text not null, played date not null,
 name text not null check(char_length(name) between 1 and 16),
 skin text not null, score integer not null check(score between 0 and 99999),
 achieved timestamptz not null default clock_timestamp(),
 primary key(scope,player,course,played)
);
create index dropball_board_v1 on public.dropball_score_v1(scope,course,played,score desc);
create table public.dropball_replay_v1 (
 scope text not null, id uuid primary key, pilot_id uuid not null,
 seed int not null check(seed in (17391,48127,92653)), skin text not null, pilot_name text not null,
 score int not null, frames jsonb not null check(jsonb_array_length(frames) between 2 and 1802 and octet_length(frames::text)<90000),
 created_at timestamptz not null default clock_timestamp()
);
create index dropball_recent_v1 on public.dropball_replay_v1(scope,seed,created_at desc);
alter table public.dropball_session_v1 enable row level security;
alter table public.dropball_score_v1 enable row level security;
alter table public.dropball_replay_v1 enable row level security;
revoke all on public.dropball_session_v1,public.dropball_score_v1,public.dropball_replay_v1 from public,anon,authenticated;
grant select,insert,update on public.dropball_session_v1,public.dropball_score_v1 to service_role;
grant select,insert,delete on public.dropball_replay_v1 to service_role;

-- Existing installations only need the function and permissions below.
create or replace function public.dropball_v1(s text, p text, b jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 c text:=coalesce(b->>'day','classic');
 d date:=(now() at time zone 'UTC')::date;
 t timestamptz; elapsed float; pts int; n int; res jsonb; rec jsonb:=b->'replay';
begin
 if c<>'classic' then
   if c::date>d or c::date<date '2026-01-01' then return '{"ok":false}'; end if;
   d:=c::date;
 end if;
 case b->>'action'
 when 'start' then
   insert into public.dropball_session_v1(scope,player,course,run) values(s,p,c,(b->>'run')::uuid)
   on conflict(scope,player,course) do update set run=excluded.run,started=clock_timestamp(),finished=false
   where dropball_session_v1.started<clock_timestamp()-interval '0.4 seconds';
   get diagnostics n=row_count;
   return jsonb_build_object('ok',n=1);
 when 'finish' then
   select started into t from public.dropball_session_v1
    where scope=s and player=p and course=c and run=(b->>'run')::uuid and not finished for update;
   elapsed:=extract(epoch from clock_timestamp()-t);
   pts:=(b->>'score')::int;
   -- Overdrive is available on both courses. At 60 Hz the speed limit is
   -- 60 * 28 * (W / 360.8) / (0.16 * W) = 29.102 floors/second.
   if t is null or elapsed<0.25 or elapsed>7200 or pts<0 or pts>ceil(elapsed*30)+4 then return '{"ok":false}'; end if;
   update public.dropball_session_v1 set finished=true where scope=s and player=p and course=c;
   insert into public.dropball_score_v1(scope,player,course,played,name,skin,score)
    values(s,p,c,d,b->>'name',b->>'skin',pts)
    on conflict(scope,player,course,played) do update
     set score=greatest(excluded.score,dropball_score_v1.score),name=excluded.name,
         achieved=case when excluded.score>dropball_score_v1.score then excluded.achieved else dropball_score_v1.achieved end,
         skin=case when excluded.score>=dropball_score_v1.score then excluded.skin else dropball_score_v1.skin end;
   if c='classic' and rec is not null and jsonb_typeof(rec)='object' then
     delete from public.dropball_replay_v1 where created_at<now()-interval '14 days';
     insert into public.dropball_replay_v1(scope,id,pilot_id,seed,skin,pilot_name,score,frames)
      values(s,(b->>'run')::uuid,(rec->>'pilot_id')::uuid,(rec->>'seed')::int,b->>'skin',b->>'name',pts,rec->'frames')
      on conflict do nothing;
   end if;
   return '{"ok":true}';
 when 'replays' then
   select coalesce(jsonb_agg(x),'[]') into res from (
     select id,pilot_id,seed,skin,pilot_name,score,frames from public.dropball_replay_v1
      where scope=s and seed=(b->>'seed')::int and pilot_id<>(b->>'pilot_id')::uuid and created_at>now()-interval '14 days'
      order by created_at desc limit 8
   ) x;
   return res;
 when 'rank' then
   with best as (
     select distinct on (player) player,name,skin,score,achieved from public.dropball_score_v1
      where scope=s and course=c and played>=case b->>'period' when 'day' then d when 'week' then date_trunc('week',d::timestamp)::date else date '2026-01-01' end
      order by player,score desc,achieved
   ), ranked as (
     select row_number() over(order by score desc,achieved,player) as rank,name,skin,score,player=p as you from best
   )
   select jsonb_build_object('top',coalesce(jsonb_agg(r order by rank) filter(where rank<=100),'[]'),
     'me',(select to_jsonb(m) from ranked m where you)) into res from ranked r;
   return res;
 else return '{"ok":false}';
 end case;
end;
$$;
revoke execute on function public.dropball_v1(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.dropball_v1(text,text,jsonb) to service_role;
