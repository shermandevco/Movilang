-- MoviLang · кімната талісмана, кабінет учителя, бот-помічник та ідеї. Лише додавання, старі дані не змінюються.

-- ---------- 1. КІМНАТА ----------
alter table eco_items drop constraint if exists eco_items_kind_check;
alter table eco_items add constraint eco_items_kind_check check (kind in ('hint','freeze','boost','food','frame','theme','sticker','outfit','room'));

create or replace function eco_buy(p_course uuid, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it eco_items; w eco_wallets; back int := 0; ref text; adm boolean := is_admin(); keep boolean; cost int;
begin
  if uid is null then raise exception 'not logged in'; end if;
  select * into it from eco_items where course_id = p_course and item = p_item;
  if not found then raise exception 'no item'; end if;
  keep := it.kind in ('frame','theme','sticker','outfit','room');
  insert into eco_wallets(user_id, course_id) values (uid, p_course) on conflict do nothing;
  select * into w from eco_wallets where user_id = uid and course_id = p_course for update;
  if keep and p_item = any(w.owned) then raise exception 'owned'; end if;
  if not adm and w.coins < it.price then raise exception 'not enough'; end if;
  cost := case when adm then 0 else it.price end;
  ref := p_item || ':' || extract(epoch from clock_timestamp())::bigint || ':' || floor(random() * 1e6)::int;
  if not adm then insert into eco_ledger(user_id, course_id, kind, ref, amount) values (uid, p_course, 'buy', ref, -it.price); end if;
  update eco_wallets set coins = coins - cost, spent = spent + cost, updated_at = now(),
    owned = case when keep then array_append(owned, p_item) else owned end,
    boost = boost + case when it.kind = 'boost' then 1 else 0 end,
    inv = case when it.kind in ('hint','freeze') then jsonb_set(inv, array[it.kind], to_jsonb(coalesce((inv->>it.kind)::int, 0) + 1)) else inv end,
    xp = xp + case when it.kind = 'food' then eco_rule(p_course, 'food_xp', 20)::int else 0 end,
    fed_at = case when it.kind = 'food' then now() else fed_at end,
    equipped = case when it.kind in ('frame','theme','outfit') then jsonb_set(equipped, array[it.kind], to_jsonb(p_item))
                    when it.kind = 'room' then equipped || jsonb_build_object('room', coalesce(equipped->'room', '{}'::jsonb) || jsonb_build_object(p_item, true)) else equipped end
    where user_id = uid and course_id = p_course;
  if not adm and eco_rule(p_course, 'cashback_pct', 0) > 0 then
    back := floor(it.price * eco_rule(p_course, 'cashback_pct', 0) / 100)::int;
    if back > 0 then
      insert into eco_ledger(user_id, course_id, kind, ref, amount) values (uid, p_course, 'cashback', ref, back);
      update eco_wallets set coins = coins + back, spent = spent - back where user_id = uid and course_id = p_course;
    end if;
  end if;
  return eco_state(p_course) || jsonb_build_object('bought', p_item, 'kind', it.kind, 'cashback', back);
end $$;

-- поставити або прибрати річ у кімнаті
create or replace function eco_room(p_course uuid, p_item text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not logged in'; end if;
  if not exists (select 1 from eco_wallets w join eco_items i on i.course_id = w.course_id and i.item = p_item and i.kind = 'room'
                 where w.user_id = uid and w.course_id = p_course and p_item = any(w.owned)) then raise exception 'not owned'; end if;
  update eco_wallets set updated_at = now(), equipped = equipped || jsonb_build_object('room',
      case when p_on then coalesce(equipped->'room', '{}'::jsonb) || jsonb_build_object(p_item, true) else coalesce(equipped->'room', '{}'::jsonb) - p_item end)
    where user_id = uid and course_id = p_course;
  return eco_state(p_course);
end $$;

-- ---------- 2. КАБІНЕТ УЧИТЕЛЯ ---------- (таблиці закриті, доступ лише через функції)
create table if not exists teachers (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table if not exists class_groups (
  id uuid primary key default gen_random_uuid(), teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60), code text not null unique, created_at timestamptz not null default now());
create index if not exists class_groups_teacher on class_groups(teacher_id);
create table if not exists class_members (
  group_id uuid not null references class_groups(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(), primary key (group_id, user_id));
create index if not exists class_members_user on class_members(user_id);
create table if not exists class_homework (
  id uuid primary key default gen_random_uuid(), group_id uuid not null references class_groups(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade, note text not null default '' check (char_length(note) <= 300),
  due date, created_at timestamptz not null default now(), unique (group_id, lesson_id));
create index if not exists class_homework_lesson on class_homework(lesson_id);
alter table teachers enable row level security; alter table class_groups enable row level security;
alter table class_members enable row level security; alter table class_homework enable row level security;

create or replace function is_teacher() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from teachers where user_id = auth.uid()) $$;
create or replace function t_owns(p_group uuid) returns boolean language sql stable security definer set search_path = public as $$
  select is_teacher() and exists (select 1 from class_groups where id = p_group and teacher_id = auth.uid()) $$;

create or replace function t_set(p_user uuid, p_on boolean) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if p_on then insert into teachers(user_id) values (p_user) on conflict do nothing; else delete from teachers where user_id = p_user; end if;
  return p_on;
end $$;
create or replace function t_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.name, ''), p.nick, ''), 'email', p.email,
    'groups', (select count(*) from class_groups g where g.teacher_id = p.id),
    'students', (select count(distinct m.user_id) from class_members m join class_groups g on g.id = m.group_id where g.teacher_id = p.id)) order by t.created_at)
    from teachers t join profiles p on p.id = t.user_id), '[]'::jsonb);
end $$;

create or replace function t_groups() returns jsonb language sql stable security definer set search_path = public as $$
  select case when not is_teacher() then null else coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'code', g.code,
    'members', (select count(*) from class_members m where m.group_id = g.id), 'homework', (select count(*) from class_homework h where h.group_id = g.id),
    'active', (select count(distinct a.user_id) from activity a join class_members m on m.user_id = a.user_id and m.group_id = g.id where a.day > eco_today() - 7)) order by g.created_at)
    from class_groups g where g.teacher_id = auth.uid()), '[]'::jsonb) end $$;

create or replace function t_group_new(p_name text) returns uuid language plpgsql security definer set search_path = public as $$
declare c text; i uuid;
begin
  if not is_teacher() then raise exception 'teacher only'; end if;
  if (select count(*) from class_groups where teacher_id = auth.uid()) >= 30 then raise exception 'too many groups'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, n) % 31), 1), '') from (select extensions.gen_random_bytes(7) b) x, generate_series(0, 6) n);
    exit when not exists (select 1 from class_groups where code = c);
  end loop;
  insert into class_groups(teacher_id, name, code) values (auth.uid(), left(btrim(p_name), 60), c) returning id into i;
  return i;
end $$;
create or replace function t_group_rename(p_group uuid, p_name text) returns void language plpgsql security definer set search_path = public as $$
begin if not t_owns(p_group) then raise exception 'no access'; end if; update class_groups set name = left(btrim(p_name), 60) where id = p_group; end $$;
create or replace function t_group_del(p_group uuid) returns void language plpgsql security definer set search_path = public as $$
begin if not t_owns(p_group) then raise exception 'no access'; end if; delete from class_groups where id = p_group; end $$;
create or replace function t_kick(p_group uuid, p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin if not t_owns(p_group) then raise exception 'no access'; end if; delete from class_members where group_id = p_group and user_id = p_user; end $$;
create or replace function t_hw_new(p_group uuid, p_lesson uuid, p_due date, p_note text) returns uuid language plpgsql security definer set search_path = public as $$
declare i uuid;
begin
  if not t_owns(p_group) then raise exception 'no access'; end if;
  if not exists (select 1 from lessons l join courses c on c.id = l.course_id where l.id = p_lesson and c.published) then raise exception 'no lesson'; end if;
  if (select count(*) from class_homework where group_id = p_group) >= 200 then raise exception 'too many'; end if;
  insert into class_homework(group_id, lesson_id, due, note) values (p_group, p_lesson, p_due, left(coalesce(btrim(p_note), ''), 300))
    on conflict (group_id, lesson_id) do update set due = excluded.due, note = excluded.note, created_at = now() returning id into i;
  return i;
end $$;
create or replace function t_hw_del(p_hw uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from class_homework h where h.id = p_hw and t_owns(h.group_id)) then raise exception 'no access'; end if;
  delete from class_homework where id = p_hw;
end $$;

-- найкращий результат учня за урок (обидві таблиці прогресу); внутрішня
create or replace function class_score(p_user uuid, p_lesson uuid) returns int language sql stable security definer set search_path = public as $$
  select max(s) from (select greatest(score, coalesce(retry_score, 0)) s from progress where user_id = p_user and lesson_id = p_lesson
    union all select greatest(score, coalesce(retry_score, 0)) from progress_lang where user_id = p_user and lesson_id = p_lesson) x $$;

create or replace function t_group(p_group uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not t_owns(p_group) then raise exception 'no access'; end if;
  return (select jsonb_build_object('id', g.id, 'name', g.name, 'code', g.code,
    'hw', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'lesson', h.lesson_id, 'course', l.course_id, 'num', l.num, 'title', l.title, 'title_pl', l.title_pl, 'title_en', l.title_en, 'due', h.due, 'note', h.note) order by h.created_at desc)
      from class_homework h join lessons l on l.id = h.lesson_id where h.group_id = g.id), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.name, ''), p.nick, '?'),
        'done', (select count(distinct lesson_id) from (select lesson_id from progress where user_id = p.id union all select lesson_id from progress_lang where user_id = p.id) q),
        'avg', (select round(avg(score)) from (select score from progress where user_id = p.id union all select score from progress_lang where user_id = p.id) q),
        'week', (select coalesce(sum(lessons), 0) from activity where user_id = p.id and day > eco_today() - 7),
        'last', (select max(day) from activity where user_id = p.id),
        'hw', coalesce((select jsonb_object_agg(h.id, class_score(p.id, h.lesson_id)) from class_homework h where h.group_id = g.id), '{}'::jsonb)) order by coalesce(nullif(p.name, ''), p.nick))
      from class_members m join profiles p on p.id = m.user_id where m.group_id = g.id), '[]'::jsonb))
    from class_groups g where g.id = p_group);
end $$;

-- учень
create or replace function g_join(p_code text) returns text language plpgsql security definer set search_path = public as $$
declare g class_groups;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  select * into g from class_groups where code = upper(btrim(p_code));
  if g.id is null then raise exception 'no group'; end if;
  if g.teacher_id = auth.uid() then raise exception 'own group'; end if;
  if (select count(*) from class_members where group_id = g.id) >= 200 then raise exception 'group full'; end if;
  insert into class_members(group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g.name;
end $$;
create or replace function g_leave(p_group uuid) returns void language sql security definer set search_path = public as $$
  delete from class_members where group_id = p_group and user_id = auth.uid() $$;
create or replace function g_mine() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'teacher', coalesce(nullif(p.name, ''), p.nick, ''),
    'hw', coalesce((select jsonb_agg(jsonb_build_object('lesson', h.lesson_id, 'course', l.course_id, 'num', l.num, 'title', l.title, 'title_pl', l.title_pl, 'title_en', l.title_en, 'due', h.due, 'note', h.note, 'score', class_score(auth.uid(), h.lesson_id)) order by h.due nulls last, h.created_at)
      from class_homework h join lessons l on l.id = h.lesson_id where h.group_id = g.id), '[]'::jsonb)) order by m.joined_at)
    from class_members m join class_groups g on g.id = m.group_id left join profiles p on p.id = g.teacher_id where m.user_id = auth.uid()), '[]'::jsonb) $$;

-- ---------- 3. БОТ І ІДЕЇ ----------
create table if not exists helper_usage (user_id uuid not null references auth.users(id) on delete cascade, day date not null, n int not null default 0, primary key (user_id, day));
create index if not exists helper_usage_day on helper_usage(day);
create table if not exists ideas (
  id bigserial primary key, user_id uuid references auth.users(id) on delete set null, text text not null check (char_length(text) between 5 and 1000),
  page text, status text not null default 'new' check (status in ('new','plan','done','no')), created_at timestamptz not null default now());
create index if not exists ideas_user on ideas(user_id);
alter table helper_usage enable row level security; alter table ideas enable row level security;

-- 20 питань на день з акаунта і 400 на весь сайт; повертає, скільки лишилось (−1 = ліміт)
create or replace function helper_hit() returns int language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); k int;
begin
  if uid is null then raise exception 'not logged in'; end if;
  if (select coalesce(sum(n), 0) from helper_usage where day = eco_today()) >= 400 then return -1; end if;
  insert into helper_usage(user_id, day, n) values (uid, eco_today(), 1)
    on conflict (user_id, day) do update set n = helper_usage.n + 1 where helper_usage.n < 20 returning n into k;
  if k is null then return -1; end if;
  return 20 - k;
end $$;
create or replace function idea_add(p_text text, p_page text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  if (select count(*) from ideas where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'limit'; end if;
  insert into ideas(user_id, text, page) values (auth.uid(), left(btrim(p_text), 1000), left(coalesce(p_page, ''), 120));
end $$;
create or replace function ideas_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return coalesce((select jsonb_agg(x) from (select i.id, i.text, i.page, i.status, i.created_at, coalesce(nullif(p.name, ''), p.nick, p.email, '') as name from ideas i left join profiles p on p.id = i.user_id order by i.created_at desc limit 300) x), '[]'::jsonb);
end $$;
create or replace function idea_status(p_id bigint, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin if not is_admin() then raise exception 'admin only'; end if; update ideas set status = p_status where id = p_id; end $$;

-- права: внутрішні — нікому, решта — лише тим, хто увійшов
do $$ declare f record; begin
  for f in select p.oid::regprocedure::text s, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('eco_room','is_teacher','t_owns','t_set','t_list','t_groups','t_group_new','t_group_rename','t_group_del','t_kick','t_hw_new','t_hw_del','class_score','t_group','g_join','g_leave','g_mine','helper_hit','idea_add','ideas_list','idea_status')
  loop
    execute 'revoke all on function ' || f.s || ' from public, anon, authenticated';
    if f.proname not in ('t_owns','class_score') then execute 'grant execute on function ' || f.s || ' to authenticated'; end if;
  end loop;
end $$;
revoke all on teachers, class_groups, class_members, class_homework, helper_usage, ideas from anon, authenticated;

-- речі для кімнати: однакові id і ціни в усіх курсах, малюнки й назви у room.js
insert into eco_items(course_id, item, kind, price)
  select c.id, v.item, 'room', v.price from courses c cross join (values ('rm_wall', 40), ('rm_rug', 45), ('rm_art', 70), ('rm_top', 60), ('rm_left', 95), ('rm_right', 110)) v(item, price)
  where exists (select 1 from eco_rules r where r.course_id = c.id)
  on conflict (course_id, item) do update set kind = excluded.kind, price = excluded.price;
