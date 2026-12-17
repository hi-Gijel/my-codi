-- 체형 타입 테스트: 테이블, 권한, 통계. Supabase의 SQL Editor에 붙여넣고 실행한다. 다시 실행해도 안전하다.
-- 읽기: 누구나 공개된 콘텐츠만 볼 수 있다. 쓰기: 브라우저에서는 콘텐츠를 바꿀 수 없다.
begin;

-- 1. 콘텐츠 ---------------------------------------------------------------

create table if not exists public.body_types (
  id text primary key check (id in ('S', 'W', 'N')),
  sort int not null,
  name text not null,
  short text not null,
  lead text not null,
  nick text not null,
  good text not null,
  avoid text not null,
  intro text not null,
  hero_look text not null,
  fit_good_look text not null,
  fit_good_why text not null,
  fit_bad_look text not null,
  fit_bad_why text not null
);

create table if not exists public.situations (
  id text primary key check (id ~ '^[a-z]+$' and id <> 'style'),
  sort int not null,
  name text not null,
  full_name text not null,
  description text not null
);

-- 패션 스타일: is_active를 끄면 화면에서 사라진다.
create table if not exists public.styles (
  id text primary key check (id ~ '^[a-z]+$'),
  sort int not null,
  is_active boolean not null default true,
  name text not null,
  short text not null,
  description text not null
);

-- 코디: id는 'W-daily-1'(상황) 또는 'W-style-ballet'(스타일) 형식이다. 화면 주소와 공유 링크에도 쓴다.
create table if not exists public.looks (
  id text primary key,
  gender text not null default 'F' check (gender in ('F', 'M')),
  body_type text not null references public.body_types (id),
  situation text references public.situations (id),
  style text references public.styles (id),
  sort int not null default 1,
  is_active boolean not null default true,
  title text not null,
  why text not null default '',
  avoid text not null,
  details jsonb not null default '[]',   -- 스타일 코디의 디테일: [["소재", "설명"], ...]
  notes jsonb not null default '[]',     -- 사진 위 메모: [["글", "l|r", 높이, 가리키는 가로, 세로], ...] 사진을 10으로 본 비율
  image text not null,                   -- 'images/looks/...' 또는 https 주소. 1170x1680
  source_url text,                       -- 사진 출처
  check (num_nonnulls(situation, style) = 1),
  check (id = body_type || '-' || coalesce(situation || '-' || sort, 'style-' || style))
);

create table if not exists public.look_items (
  look text not null references public.looks (id) on delete cascade on update cascade,
  sort int not null,
  kind text not null,
  color text not null,
  name text not null,
  fit text,
  length text,
  material text,
  season text,
  note text not null,
  image text not null,
  in_photo boolean not null default true, -- 코디 사진에 나오지 않는 아이템이면 false
  source_url text,                        -- 별도 사진을 쓸 때만
  primary key (look, sort)
);

-- 나이대 팁: 상황 또는 스타일 중 하나에 속한다.
create table if not exists public.age_tips (
  id bigint generated always as identity primary key,
  gender text not null default 'F' check (gender in ('F', 'M')),
  body_type text not null references public.body_types (id),
  situation text references public.situations (id),
  style text references public.styles (id),
  age text not null check (age in ('a20', 'a30', 'a40', 'a50')),
  tip text not null,
  check (num_nonnulls(situation, style) = 1),
  unique nulls not distinct (gender, body_type, situation, style, age)
);

-- 보완 팁: 고민 부위, 실루엣, 키. 키는 max_height 이하인 첫 줄을 쓴다.
create table if not exists public.extra_tips (
  kind text not null check (kind in ('concern', 'silhouette', 'height')),
  id text not null,
  sort int not null,
  label text not null,
  tip text not null,
  max_height int,
  primary key (kind, id),
  check ((kind = 'height') = (max_height is not null))
);

-- 화면이 필요한 콘텐츠를 한 번에 돌려준다. 호출한 사람의 권한으로 실행되어 아래 공개 규칙을 그대로 따른다.
create or replace function public.content(p_gender text default 'F') returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'types', (select jsonb_agg(to_jsonb(t) order by t.sort) from public.body_types t),
    'situations', (select jsonb_agg(to_jsonb(s) order by s.sort) from public.situations s),
    'styles', (select jsonb_agg(to_jsonb(s) order by s.sort) from public.styles s),
    'looks', (select jsonb_agg(to_jsonb(l) || jsonb_build_object('items',
        (select coalesce(jsonb_agg(to_jsonb(i) - 'look' order by i.sort), '[]') from public.look_items i where i.look = l.id))
        order by l.body_type, l.situation, l.sort) from public.looks l where l.gender = p_gender),
    'age_tips', (select jsonb_agg(to_jsonb(a) - 'id') from public.age_tips a where a.gender = p_gender),
    'extra_tips', (select jsonb_agg(to_jsonb(e) order by e.kind, e.sort) from public.extra_tips e)
  );
$$;

-- 2. 공개 규칙 -------------------------------------------------------------

alter table public.body_types enable row level security;
alter table public.situations enable row level security;
alter table public.styles enable row level security;
alter table public.looks enable row level security;
alter table public.look_items enable row level security;
alter table public.age_tips enable row level security;
alter table public.extra_tips enable row level security;

revoke all on public.body_types, public.situations, public.styles, public.looks, public.look_items, public.age_tips, public.extra_tips from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.body_types, public.situations, public.styles, public.looks, public.look_items, public.age_tips, public.extra_tips to anon, authenticated;

drop policy if exists "공개" on public.body_types;
drop policy if exists "공개" on public.situations;
drop policy if exists "공개" on public.styles;
drop policy if exists "공개" on public.looks;
drop policy if exists "공개" on public.look_items;
drop policy if exists "공개" on public.age_tips;
drop policy if exists "공개" on public.extra_tips;
create policy "공개" on public.body_types for select to anon, authenticated using (true);
create policy "공개" on public.situations for select to anon, authenticated using (true);
create policy "공개" on public.styles for select to anon, authenticated using (is_active);
create policy "공개" on public.looks for select to anon, authenticated using (is_active);
create policy "공개" on public.look_items for select to anon, authenticated using (exists (select 1 from public.looks l where l.id = look));
create policy "공개" on public.age_tips for select to anon, authenticated using (true);
create policy "공개" on public.extra_tips for select to anon, authenticated using (true);

revoke all on function public.content(text) from public;
grant execute on function public.content(text) to anon, authenticated;

-- 3. 익명 이용 기록 ---------------------------------------------------------
-- 키, 설문 답변, 결과 타입, 고민 부위, 나이대, 가진 아이템은 받을 칸 자체가 없다 (PRD 8장).
-- stats 스키마는 API로 공개되지 않으므로 Supabase 대시보드에서만 볼 수 있다.

create schema if not exists stats;
revoke all on schema stats from public, anon, authenticated;

create table if not exists stats.events (
  run uuid not null,              -- 테스트 한 번마다 새로 만드는 임의의 번호. 사람이나 기기를 알 수 없다
  name text not null,
  target text not null default '', -- 코디 id 또는 원하는 기능
  value text not null default '',  -- 만족도(good, bad), 설문에 걸린 초
  at timestamptz not null default now(),
  primary key (run, name, target)
);
create index if not exists events_at on stats.events (at);
alter table stats.events enable row level security;

-- 브라우저가 기록을 남기는 유일한 길. 정해진 이름과 값만 받고, 같은 행동은 마지막 값 하나만 남긴다.
create or replace function public.log_event(p_run uuid, p_name text, p_target text default '', p_value text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_run is null or p_name is null or p_target is null or p_value is null then raise exception 'bad event' using errcode = '22023'; end if;
  if p_name in ('start', 'looks', 'styles', 'share') then
    if p_target <> '' or p_value <> '' then raise exception 'bad event' using errcode = '22023'; end if;
  elsif p_name = 'done' then
    if p_target <> '' or p_value !~ '^[0-9]{1,6}$' then raise exception 'bad event' using errcode = '22023'; end if;
  elsif p_name in ('feedback', 'try') then
    if not exists (select 1 from public.looks where id = p_target) or p_value not in ('', case p_name when 'try' then 'yes' else 'good' end, case p_name when 'try' then 'yes' else 'bad' end)
    then raise exception 'bad event' using errcode = '22023'; end if;
  elsif p_name = 'want' then
    if p_target not in ('size', 'photo') or p_value not in ('', 'yes') then raise exception 'bad event' using errcode = '22023'; end if;
  else raise exception 'bad event' using errcode = '22023';
  end if;
  insert into stats.events as e (run, name, target, value) values (p_run, p_name, p_target, p_value)
  on conflict (run, name, target) do update set value = excluded.value where p_name in ('feedback', 'try', 'want');
end $$;
revoke all on function public.log_event(uuid, text, text, text) from public;
grant execute on function public.log_event(uuid, text, text, text) to anon, authenticated;

-- 4. 지표 (PRD 3장) --------------------------------------------------------
-- SQL Editor에서: select * from stats.summary;   select * from stats.looks;

create or replace view stats.runs as
select run, min(at) as first_at,
  bool_or(name = 'start') as started, bool_or(name = 'done') as done,
  max(case when name = 'done' then value::int end) as secs,
  bool_or(name = 'looks') as looks, bool_or(name = 'styles') as styles, bool_or(name = 'share') as shared,
  bool_or(name = 'try' and value = 'yes') as tried,
  count(*) filter (where name = 'feedback' and value = 'good') as good,
  count(*) filter (where name = 'feedback' and value = 'bad') as bad
from stats.events group by run;

create or replace view stats.summary as
with c as (
  select count(*) filter (where started) as started, count(*) filter (where started and done) as finished,
    count(*) filter (where done) as done, count(*) filter (where done and shared) as shared,
    count(*) filter (where done and looks) as looks, count(*) filter (where looks) as seen,
    count(*) filter (where looks and tried) as tried, count(*) filter (where looks and styles) as styles,
    count(*) filter (where secs <= 60) as fast,
    coalesce(sum(good), 0) as good, coalesce(sum(good + bad), 0) as votes
  from stats.runs)
select v."지표", v."해당", v."전체", round(100.0 * v."해당" / nullif(v."전체", 0), 1) as "비율(%)", v."목표(%)"
from c, lateral (values
  (1, '공유율', shared, done, 15), (2, '입어보기 의향률', tried, seen, 30), (3, '코디 탐색률', looks, done, 60),
  (4, '더 보기 진입률', styles, seen, 40), (5, '설문 완료율', finished, started, 70), (6, '60초 안에 완료', fast, done, 50),
  (7, '코디 만족도', good, votes, 70)
) as v(n, "지표", "해당", "전체", "목표(%)") order by v.n;

create or replace view stats.looks as
select l.id, l.title,
  count(*) filter (where e.name = 'feedback' and e.value = 'good') as "마음에 들어요",
  count(*) filter (where e.name = 'feedback' and e.value = 'bad') as "별로예요",
  count(*) filter (where e.name = 'try' and e.value = 'yes') as "입어볼래요"
from public.looks l left join stats.events e on e.target = l.id and e.name in ('feedback', 'try')
group by l.id, l.title order by 3 desc, 5 desc, 1;

revoke all on all tables in schema stats from public, anon, authenticated;

commit;
