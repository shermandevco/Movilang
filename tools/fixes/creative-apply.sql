-- Szablon: wstawia kreatywne karty kursu __SLUG__ (dane: tools/fixes/creative-__SLUG__.json). Bezpieczne do ponownego uruchomienia (pomija lekcje z "cx").
-- Renderuj: python3 tools/fixes/creative_sql.py <slug> <commit>
insert into lesson_backups(lesson_id,tasks,variants,note)
select l.id,l.tasks,l.variants,'pre-creative' from lessons l join courses c on c.id=l.course_id
where c.slug='__SLUG__' and not exists (select 1 from lesson_backups b where b.lesson_id=l.id and b.note='pre-creative');

do $$
declare
  j jsonb; e jsonb; nms jsonb; cst text[]; tg text; lid uuid; arr jsonb; gl jsonb; who jsonb; dub jsonb; slots jsonb := '{}'; used text[]; typ text; card jsonb;
  sl text; i int; el jsonb; outa jsonb; pend jsonb; iCards int; iA int; iB int; iC int; iQ int; nm text;
  VERBS text := '(says|asks|shouts|tells|whispers|explains|warns|replies|answers|admits|announces|cries|yells|mutters|snaps|insists|promises|reminds|calls|boasts|complains|sighs|laughs|hisses|declares|orders|confirms|wonders|notes|grumbles|jokes|groans|roars|booms|adds|begs|demands|protests|gasps|murmurs|exclaims|repeats|agrees|suggests|teases|threatens|lies|reads|writes|squeaks|stammers|screams|bellows|growls)';
  OK70 jsonb := '{"tip":"Потрібно 70%+.","tip_pl":"Potrzeba 70%+.","tip_en":"You need 70%+."}';
begin
  j := (select content::jsonb from extensions.http_get('__URL__'));
  nms := j->'names'; cst := array(select jsonb_array_elements_text(j->'cast'));
  for e in select * from jsonb_array_elements(j->'lessons') loop
    tg := e->>'tg';
    select l.id, case when tg='en' then l.tasks else l.variants->tg end into lid, arr
      from lessons l join courses c on c.id=l.course_id where c.slug='__SLUG__' and l.num=(e->>'num')::int;
    if arr is null or exists (select 1 from jsonb_array_elements(arr) x where x ? 'cx') then continue; end if;
    gl := coalesce((select jsonb_agg(gi) from jsonb_array_elements(arr) x, jsonb_array_elements(x->'items') gi where x->>'type'='glossary' and coalesce(gi->>'line','')<>''), '[]');
    -- KTO TO POWIEDZIAŁ
    who := null;
    with s as (
      select gi, (select n.canon from jsonb_to_recordset(nms) n(en text, pl text, uk text, canon text) where gi->>'who_en' ~ ('^' || n.en || ',? (\w+ )?' || VERBS) order by length(n.en) desc limit 1) spk
      from jsonb_array_elements(gl) gi),
    s2 as (select distinct on (gi->>'line') gi, spk from s where spk is not null order by gi->>'line'),
    s3 as (select gi, spk, row_number() over (order by md5(gi->>'line' || tg)) rn from s2),
    it as (
      select rn, gi, spk,
        (select array_agg(d order by md5(d || (gi->>'line'))) from (select distinct c0 d from unnest(cst) c0 where c0<>spk) z) dis
      from s3 where rn<=6),
    it2 as (select rn, gi, array[spk, dis[1], dis[2]] ops from it),
    it3 as (select rn, gi, ops, (select array_agg(o order by md5(o || (gi->>'line') || 'x')) from unnest(ops) o) sh from it2)
    select case when count(*)>=4 then jsonb_build_object('type','drill','kind','set','fx','who','cx',1,
        'label','ХТО ЦЕ СКАЗАВ?','label_pl','KTO TO POWIEDZIAŁ?','label_en','WHO SAID IT?',
        'q','Хто з героїв це сказав?','q_pl','Kto z bohaterów to powiedział?','q_en','Which character said this?',
        'ins','Впізнай героя за голосом','ins_pl','Rozpoznaj bohatera po głosie','ins_en','Recognise the character by their voice',
        'items', jsonb_agg(jsonb_build_object('q', gi->>'line',
          'options', (select jsonb_agg(case when tg='en' then n.en when tg='pl' then n.pl else n.uk end order by k) from unnest(sh) with ordinality u(o,k) join lateral (select * from jsonb_to_recordset(nms) x(en text, pl text, uk text, canon text) where x.en=o limit 1) n on true),
          'answer', array_position(sh, ops[1]) - 1,
          'exp', gi->>'who', 'exp_pl', gi->>'who_pl', 'exp_en', gi->>'who_en',
          'tag','Хто це сказав?','tag_pl','Kto to powiedział?','tag_en','Who said it?') order by rn)) || OK70 end
    into who from it3;
    -- DUBBING
    dub := null;
    with s as (select distinct on (gi->>'line') gi from jsonb_array_elements(gl) gi where coalesce(gi->>'who','')<>'' order by gi->>'line'),
    s2 as (select gi, row_number() over (order by md5(tg || (gi->>'line'))) rn from s),
    it as (select a.rn, a.gi,
        array[a.gi->>'line'] || (select array_agg(b.gi->>'line' order by md5((b.gi->>'line') || (a.gi->>'line'))) from (select * from s2 b where b.rn<>a.rn order by md5((b.gi->>'line') || (a.gi->>'line')) limit 2) b) ops
      from s2 a where a.rn<=6),
    it2 as (select rn, gi, ops, (select array_agg(o order by md5(o || 'd')) from unnest(ops) o) sh from it where array_length(ops,1)=3)
    select case when count(*)>=4 then jsonb_build_object('type','drill','kind','set','fx','dub','cx',1,
        'label','ДУБЛЯЖ','label_pl','DUBBING','label_en','DUBBING',
        'q','Озвуч сцену: яка репліка пасує до ситуації?','q_pl','Zdubbinguj scenę: która kwestia pasuje do sytuacji?','q_en','Dub the scene: which line fits the situation?',
        'ins','Прочитай ситуацію й обери репліку героя','ins_pl','Przeczytaj sytuację i wybierz kwestię bohatera','ins_en','Read the situation and choose the character''s line',
        'items', jsonb_agg(jsonb_build_object('q', gi->>'who', 'q_pl', gi->>'who_pl', 'q_en', gi->>'who_en',
          'options', to_jsonb(sh), 'answer', array_position(sh, ops[1]) - 1,
          'exp', gi->>'line', 'exp_pl', gi->>'line', 'exp_en', gi->>'line',
          'tag','Дубляж','tag_pl','Dubbing','tag_en','Dubbing') order by rn)) || OK70 end
    into dub from it2;
    -- sloty
    used := array[]::text[]; slots := '{}';
    foreach sl in array array['A','B','C'] loop
      typ := e->'slots'->>sl; card := null;
      if typ = 'who' then card := who; elsif typ = 'dub' then card := dub; elsif typ is not null then card := e->'cards'->typ; end if;
      if card is null and typ = 'who' and not ('dub' = any(used)) and not exists (select 1 from jsonb_each_text(e->'slots') z where z.value='dub') then card := dub; typ := 'dub'; end if;
      if card is null then
        foreach nm in array array['speed','montage','fix'] loop
          if not (nm = any(used)) and not exists (select 1 from jsonb_each_text(e->'slots') z where z.value=nm) then card := e->'cards'->nm; typ := nm; exit; end if;
        end loop;
      end if;
      if card is not null then slots := slots || jsonb_build_object(sl, card); used := used || typ; end if;
    end loop;
    -- pozycje
    select min(n-1) filter (where x->>'type'='cards'), min(n-1) filter (where x->>'type'='drill' and x->>'label_en' like 'SCENE 1 ·%'),
           min(n-1) filter (where x->>'label_en'='GRAMMAR'), min(n-1) filter (where x->>'label_en'='READING CHECK'), min(n-1) filter (where x->>'type'='quest')
      into iCards, iA, iB, iC, iQ from jsonb_array_elements(arr) with ordinality t(x,n);
    outa := '[]'; pend := '[]';
    if iCards is null then outa := jsonb_build_array(e->'cold'); end if;
    if iA is null and slots ? 'A' then pend := pend || jsonb_build_array(slots->'A'); end if;
    if iB is null and slots ? 'B' then pend := pend || jsonb_build_array(slots->'B'); end if;
    if iC is null and slots ? 'C' then pend := pend || jsonb_build_array(slots->'C'); end if;
    if iQ is null then pend := pend || jsonb_build_array(e->'choice'); end if;
    i := 0;
    for el in select x from jsonb_array_elements(arr) with ordinality t(x,n) order by n loop
      if el->>'type'='final' then outa := outa || pend; pend := '[]'; el := el || jsonb_build_object('alt', e->'alt'); end if;
      outa := outa || jsonb_build_array(el);
      if i = iCards then outa := outa || jsonb_build_array(e->'cold'); end if;
      if i = iA and slots ? 'A' then outa := outa || jsonb_build_array(slots->'A'); end if;
      if i = iB and slots ? 'B' then outa := outa || jsonb_build_array(slots->'B'); end if;
      if i = iC and slots ? 'C' then outa := outa || jsonb_build_array(slots->'C'); end if;
      if i = iQ then outa := outa || jsonb_build_array(e->'choice'); end if;
      i := i + 1;
    end loop;
    outa := outa || pend || jsonb_build_array(e->'cliff');
    if tg='en' then update lessons set tasks=outa where id=lid;
    else update lessons set variants=jsonb_set(variants, array[tg], outa) where id=lid; end if;
  end loop;
end $$;
