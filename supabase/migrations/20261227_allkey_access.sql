-- Klucz «na wszystkie kursy» (access_keys.course_id is null) i pakiet = dostęp do KAŻDEGO kursu, także przyszłych.
-- 1) funkcja dla zalogowanego: dopisuje brakujące zapisy (wołana przy logowaniu / wejściu na stronę)
create or replace function public.sync_all_access() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  if auth.uid() is null then return 0; end if;
  if exists (select 1 from access_keys where course_id is null and activated_by = auth.uid())
     or exists (select 1 from orders where status = 'paid' and bundle and not coalesce(gift, false) and user_id = auth.uid()) then
    insert into enrollments (user_id, course_id) select auth.uid(), c.id from courses c on conflict (user_id, course_id) do nothing;
    get diagnostics n = row_count;
  end if;
  return n;
end $$;
revoke all on function public.sync_all_access() from public, anon;
grant execute on function public.sync_all_access() to authenticated;

-- 2) trigger: nowy kurs (także nieopublikowany) od razu trafia do posiadaczy klucza/pakietu
create or replace function public.enroll_bundle_owners() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into enrollments(user_id, course_id)
  select distinct u, new.id from (
    select user_id u from orders where status = 'paid' and bundle and not coalesce(gift,false) and user_id is not null
    union
    select activated_by u from access_keys where course_id is null and activated_by is not null
  ) s
  on conflict (user_id, course_id) do nothing;
  return new;
end $$;
drop trigger if exists trg_enroll_bundle_owners on public.courses;
create trigger trg_enroll_bundle_owners after insert or update of published on public.courses for each row execute function public.enroll_bundle_owners();

-- 3) uzupełnienie brakujących zapisów teraz (tylko dopisuje, nic nie usuwa)
insert into enrollments (user_id, course_id)
select distinct s.u, c.id from (
  select activated_by u from access_keys where course_id is null and activated_by is not null
  union select user_id from orders where status = 'paid' and bundle and not coalesce(gift,false) and user_id is not null
) s cross join courses c
on conflict (user_id, course_id) do nothing;
