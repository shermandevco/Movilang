-- Учитель: звіт про помилки учнів своєї групи + заявки на доступ учителя (2026-12-30)
-- Нічого не видаляє. Помилки лежать у task_times.per_task: [{type, ok, c:{навичка:к-сть пунктів}, e:[[навичка, питання, відповідь учня, правильно], …]}]

create index if not exists task_times_user on task_times(user_id, created_at desc);

create table if not exists teacher_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'new' check (status in ('new','no')),
  created_at timestamptz not null default now());
alter table teacher_requests enable row level security;
revoke all on teacher_requests from anon, authenticated;

-- проходження уроків учнями групи за p_days днів (найновіші 200); лише завдання, де є розбір
create or replace function t_errors(p_group uuid, p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not t_owns(p_group) then raise exception 'no access'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('u', x.user_id, 'l', x.lesson_id, 'co', l.course_id, 'num', l.num, 'title', l.title, 'title_pl', l.title_pl, 'title_en', l.title_en,
      'tg', x.target, 'score', x.score, 'at', x.created_at,
      't', (select coalesce(jsonb_agg(jsonb_build_object('c', p->'c', 'e', p->'e')), '[]'::jsonb)
            from jsonb_array_elements(case when jsonb_typeof(x.per_task) = 'array' and pg_column_size(x.per_task) < 60000 then x.per_task else '[]'::jsonb end) p
            where jsonb_typeof(p) = 'object' and p ? 'c')) order by x.created_at desc)
    from (select tt.* from task_times tt join class_members m on m.user_id = tt.user_id and m.group_id = p_group
          where tt.created_at > now() - make_interval(days => least(greatest(p_days, 1), 90)) order by tt.created_at desc limit 200) x
    join lessons l on l.id = x.lesson_id), '[]'::jsonb);
end $$;

-- заявка: стан бачить лише сам користувач
create or replace function t_apply(p_note text) returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  if is_teacher() then return 'yes'; end if;
  insert into teacher_requests(user_id, note) values (auth.uid(), left(coalesce(btrim(p_note), ''), 300)) on conflict (user_id) do nothing;
  return (select status from teacher_requests where user_id = auth.uid());
end $$;
create or replace function t_apply_state() returns text language sql stable security definer set search_path = public as $$
  select case when is_teacher() then 'yes' else (select status from teacher_requests where user_id = auth.uid()) end $$;
create or replace function t_requests() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.name, ''), p.nick, ''), 'email', p.email, 'note', r.note, 'at', r.created_at) order by r.created_at)
    from teacher_requests r join profiles p on p.id = r.user_id where r.status = 'new'), '[]'::jsonb);
end $$;
create or replace function t_answer(p_user uuid, p_ok boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if p_ok then insert into teachers(user_id) values (p_user) on conflict do nothing; delete from teacher_requests where user_id = p_user;
  else update teacher_requests set status = 'no' where user_id = p_user; end if;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure::text s from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('t_errors','t_apply','t_apply_state','t_requests','t_answer') loop
    execute 'revoke all on function ' || f.s || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f.s || ' to authenticated';
  end loop;
end $$;
