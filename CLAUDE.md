# MoviLang — instrukcje dla Claude

## Nowy kurs = zawsze według PROMPT.md
Każdy nowy kurs (film / serial) tworzysz WYŁĄCZNIE według `tools/course-std/PROMPT.md`.
Przeczytaj cały plik przed rozpoczęciem pracy i stosuj wszystkie sekcje oznaczone
„OBOWIĄZKOWE”, bramki G1–G5 (akceptacja właściciela po biblii, planie i lekcji pilotażowej)
oraz autokontrolę przed oddaniem każdej lekcji. Jeśli właściciel poda tylko tytuł filmu,
wypełnij sekcję 0 propozycjami i zacznij od G1.

Powiązane: `tools/course-std/SPEC.md` (format danych), `tools/course-std/PROGRESS.md`
(stan prac — aktualizuj), generator lekcji `tri.py` + `lib.py`, publikacja `publish.sh`.

## Limity Supabase — pilnuj ZAWSZE (plan Free)
Właściciel prosi: pilnuj limitów i zatrzymaj się, zanim się zbliżymy.
- Przed każdą większą operacją na bazie (masowe UPDATE/INSERT lekcji, kopie w `lesson_backups`, import kursu, nowe tabele)
  sprawdź: `select public.usage_report();` (baza 500 MB, Storage 1 GB, MAU 50 000).
- Transfer (egress 5 GB/mies.) i wywołania funkcji Edge (500 000/mies.) widać tylko w panelu Supabase → Usage;
  lekcje i plakaty idą przez kopię w Cloudflare R2 (`functions/l`), żeby oszczędzać transfer — nie omijaj jej.
- Progi: **≥ 70%** dowolnego limitu → powiedz właścicielowi wprost i zaproponuj sprzątanie (np. stare kopie w `lesson_backups`);
  **≥ 80%** → ZATRZYMAJ pracę, która zwiększa zużycie, i czekaj na decyzję właściciela.
- Masowa zmiana lekcji = najpierw oszacuj przyrost (kopia ≈ rozmiar zmienianych wierszy), potem działaj.

## Збірка / build (вигляд «Екран»)
Сайт вантажить стиснуті файли: `app.min.js`, `world.min.js`, `pets.min.js`, `eco.min.js`, `app.min.css`.
Після КОЖНОЇ правки `app.js`, `world.js`, `pets.js`, `eco.js` або `styles*.css`: `sh tools/build.sh`, потім підняти `?v=` в index.html.
Новий вигляд — `styles-ekran.css` + блок «ЕКРАН» в app.js + `#ekHero` в index.html; вимикач `localStorage ml_ek = "0"`.
Новий постер курсу: додати легкі копії в `assets/posters/s/` (`<slug>-160/360/600.webp`).

## Покажчик уроків (швидкість входу)
Головна, кабінет, адмінка й сторінка курсу беруть назви уроків із `content/lesson-index.json` (`API.listLessonsIdx`), а НЕ повні уроки (~6 МБ на курс).
Не викликай `API.listLessons` там, де потрібні лише назви/номери. Після додавання курсу чи перейменування уроків:
`python3 tools/build_lesson_index.py`, підняти `LIDX_V` в app.js, далі звичайна збірка.

## Ігровий режим уроку (`play.js`, `play.css`)
Готові завдання уроку розігруються як міні-ігри (дуель, ключі, зілля, погоня…), дані в базі не змінюються. Вантажиться лише для курсів зі списку `PLAY_ON` в app.js.
Новий курс: додати slug у `PLAY_ON` і оформлення в `SKINS` (play.js). Після правок play.* — збірка і підняти `PLAY_V` в app.js. Вимикач учня: «Без ігор» (`ml_play = 0`).
Анімації — `play-fx.js` (canvas-рушій `MLFX`: персонажі `drawHero`/`FO`, сцени `SC`, частинки, камера). Новий ворог — функція у `FO` + кольори у `FC`.
Сцени над звичайними завданнями (квест, вибір, говоріння, твір, вступ) додає `dress()` у play.js.
`app.css` — ЗГЕНЕРОВАНИЙ файл: правити лише `styles*.css` (творчі завдання — `styles-cx.css`), інакше правки зникнуть при збірці.
Бали рахує звичайний програвач (`done()`), тож прогрес, монети й аналітика ті самі; реванш може зарахувати провалене завдання.
