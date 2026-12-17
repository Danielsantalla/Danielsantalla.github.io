-- Additive, independent of classic ranking and replay tables.
-- Apply only once via Supabase migration with the name paper_plane_daily_v1.
create table public.paper_plane_daily_runs_v1 (
  scope text not null check (scope in ('live','preview')),
  player text not null check (player ~ '^[a-f0-9]{64}$'),
  course_day date not null,
  run uuid not null,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  primary key (scope, player, course_day)
);
create table public.paper_plane_daily_best_v1 (
  scope text not null check (scope in ('live','preview')),
  player text not null check (player ~ '^[a-f0-9]{64}$'),
  course_day date not null,
  name text not null check (char_length(name) between 1 and 16),
  score integer not null check (score between 0 and 99999),
  achieved_at timestamptz not null default clock_timestamp(),
  primary key (scope, player, course_day)
);
create index paper_plane_daily_order_v1 on public.paper_plane_daily_best_v1 (scope, course_day, score desc, achieved_at, player);
alter table public.paper_plane_daily_runs_v1 enable row level security;
alter table public.paper_plane_daily_best_v1 enable row level security;
revoke all on public.paper_plane_daily_runs_v1, public.paper_plane_daily_best_v1 from public, anon, authenticated;
grant select,insert,update on public.paper_plane_daily_runs_v1, public.paper_plane_daily_best_v1 to service_role;

create function public.paper_plane_daily_start_v1(p_scope text,p_player text,p_day date,p_run uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if p_day is null or p_day > (now() at time zone 'UTC')::date or p_day < date '2026-01-01' then return jsonb_build_object('ok',false); end if;
  insert into public.paper_plane_daily_runs_v1(scope,player,course_day,run)
  values(p_scope,p_player,p_day,p_run)
  on conflict(scope,player,course_day) do update
  set run=excluded.run,started_at=clock_timestamp(),finished_at=null
  where paper_plane_daily_runs_v1.started_at <= clock_timestamp()-interval '1 second';
  get diagnostics n=row_count;
  return jsonb_build_object('ok',n=1);
end;
$$;

create function public.paper_plane_daily_finish_v1(p_scope text,p_player text,p_day date,p_run uuid,p_name text,p_score integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare started timestamptz; n integer; elapsed double precision;
begin
  if p_score is null or p_score<0 or p_score>99999 or p_name is null or char_length(p_name) not between 1 and 16 then return jsonb_build_object('ok',false); end if;
  select started_at into started from public.paper_plane_daily_runs_v1 where scope=p_scope and player=p_player and course_day=p_day and run=p_run and finished_at is null for update;
  if started is null then return jsonb_build_object('ok',false); end if;
  elapsed=extract(epoch from clock_timestamp()-started);
  -- Basic sanity bound: not an authoritative simulation or comprehensive anti-cheat.
  if elapsed<0.35 or elapsed>7200 or p_score>ceil(elapsed*2.5)+3 then return jsonb_build_object('ok',false); end if;
  update public.paper_plane_daily_runs_v1 set finished_at=clock_timestamp()
   where scope=p_scope and player=p_player and course_day=p_day and run=p_run and finished_at is null;
  get diagnostics n=row_count;
  if n<>1 then return jsonb_build_object('ok',false); end if;
  insert into public.paper_plane_daily_best_v1(scope,player,course_day,name,score)
  values(p_scope,p_player,p_day,p_name,p_score)
  on conflict(scope,player,course_day) do update set score=excluded.score,name=excluded.name,achieved_at=clock_timestamp()
  where paper_plane_daily_best_v1.score<excluded.score;
  return jsonb_build_object('ok',true);
end;
$$;

create function public.paper_plane_daily_rank_v1(p_scope text,p_player text,p_day date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with ranked as (
    select player,name,score,row_number() over(order by score desc,achieved_at,player) as rank
    from public.paper_plane_daily_best_v1 where scope=p_scope and course_day=p_day
  )
  select jsonb_build_object(
    'top',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'name',name,'score',score,'you',player=p_player) order by rank) from (select * from ranked order by rank limit 100) top),'[]'::jsonb),
    'me',(select jsonb_build_object('rank',rank,'name',name,'score',score,'you',true) from ranked where player=p_player)
  );
$$;
revoke execute on function public.paper_plane_daily_start_v1(text,text,date,uuid) from public,anon,authenticated;
revoke execute on function public.paper_plane_daily_finish_v1(text,text,date,uuid,text,integer) from public,anon,authenticated;
revoke execute on function public.paper_plane_daily_rank_v1(text,text,date) from public,anon,authenticated;
grant execute on function public.paper_plane_daily_start_v1(text,text,date,uuid) to service_role;
grant execute on function public.paper_plane_daily_finish_v1(text,text,date,uuid,text,integer) to service_role;
grant execute on function public.paper_plane_daily_rank_v1(text,text,date) to service_role;
