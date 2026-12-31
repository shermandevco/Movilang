# MoviLang — instrukcje dla Claude

## Nowy kurs = zawsze według PROMPT.md
Każdy nowy kurs (film / serial) tworzysz WYŁĄCZNIE według `tools/course-std/PROMPT.md`.
Przeczytaj cały plik przed rozpoczęciem pracy i stosuj wszystkie sekcje oznaczone
„OBOWIĄZKOWE”, bramki G1–G5 (akceptacja właściciela po biblii, planie i lekcji pilotażowej)
oraz autokontrolę przed oddaniem każdej lekcji. Jeśli właściciel poda tylko tytuł filmu,
wypełnij sekcję 0 propozycjami i zacznij od G1.

Powiązane: `tools/course-std/SPEC.md` (format danych), `tools/course-std/PROGRESS.md`
(stan prac — aktualizuj), generator lekcji `tri.py` + `lib.py`, publikacja `publish.sh`.

## Publikacja — zawsze na main (decyzja właściciela, 2026-12-29)
Zmiany, o które prosi właściciel, po sprawdzeniu publikuj od razu na `main` (żywa strona), bez pytania o osobne „push”.
Na gałąź rezerwową `sub` wysyłaj tylko wtedy, gdy właściciel wyraźnie o to poprosi.
Nie dotyczy to usuwania danych, zmian w bazie i płatnościach — tam nadal pytaj. Bramki G1–G5 dla nowych kursów zostają.
Перед push: `git fetch`, злити свіжий `origin/main` (без force push), збірка, перевірка.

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

## Картки слів: речення = переклад
У словничку `line` (репліка фільму) і `who` (інше речення трьома мовами) — РІЗНІ речення, показувати їх поруч як переклад не можна.
Програвач сам бере пару з однієї трійки (`glossFix` в app.js): `who_*`, а якщо там немає слова — трійку з `content/gloss/<slug>.json`.
Новий курс: `line` має дорівнювати `who` мовою навчання, містити саме слово й мати переклади `who`, `who_pl`, `who_en`. Після правок json підняти `GLOSS_V`.

## Початок курсу: навчання й тест на команду (обов'язково для всіх курсів)
Перед першим уроком `viewLesson` показує міні-навчання (`startSlides`) і тест на команду (`wRitual`); без команди урок не відкривається.
Новий курс: запис у `world.js` (ритуал, 4 команди) та `eco.js` (талісман, валюта) і свій світлий тон у `CPAL` (app.js), не схожий на інші.

## Ігровий режим уроку (усі курси)
Готові завдання уроку розігруються як міні-ігри за сюжетом курсу; дані в базі не змінюються. Вантажиться лише для slug зі списку `PLAY_ON` в app.js.
Файли: `play.js` (логіка), `play-fx.js` (canvas-рушій `MLFX`: `drawHero`, `SC`, частинки, камера), `play-kit.js` (предмети `I`, вороги `FO`/`FC`, транспорт, сюжетні сцени), `play-sig.js` (фірмова гра й вороги кожного курсу), `play-themes.js` (оформлення кожного курсу: герой, вороги, предмети, тексти, чергування ігор), `play.css`.
Ще файли: `play-acts.js` (дві власні механіки-жести на курс), `play-way.js` + `play-worlds.js` + `play-way-tx.js` («Шлях»: учень обирає, куди йти далі; порядок завдань змінюється лише в браузері).
**Новий курс — ОБОВ’ЯЗКОВО зі своїм світом ігор**: PROMPT.md §9B (вимоги) + `tools/course-std/GAMES.md` (поля й кроки). Сцени мають відповідати сюжету й не повторюватись в уроці. Курси НЕ мають бути схожі: у кожного своя фірмова гра, вороги, предмети, кольори й форма кнопок; перевірка — `node tools/course-std/uniq.js`.
Після правок play* — `sh tools/build.sh` і підняти `PLAY_V` в app.js. Вимикач учня: «Без ігор» (`ml_play = 0`).
Без відомих персонажів і логотипів: усе намальовано власноруч, герой — сам учень, постер лише як тло без персонажів (`py`).
`app.css` — ЗГЕНЕРОВАНИЙ файл: правити лише `styles*.css` (творчі завдання — `styles-cx.css`), інакше правки зникнуть при збірці.
Бали рахує звичайний програвач (`done()`), тож прогрес, монети й аналітика ті самі; реванш може зарахувати провалене завдання.

## Кімната талісмана, учитель, картка «Поділитися», помічник
Новий курс: набір меблів і декору у `room.js` (6 предметів за сюжетом, без відомих персонажів), потім `node tools/eco_seed.js` і вставка нових рядків у `eco_items`.
Картка «Поділитися» (`shareCanvas`) бере кімнату, талісмана й команду сама. Учителів вмикає лише власник: Адмін → «Учителі».
Помічник: edge-функція `helper` (факти про сайт у її промпті, оновлювати разом із новими функціями) + готові відповіді `hbFaq` в app.js. Ліміт рахує база (`helper_hit`).

## Помилки учнів, заявка вчителя, навчання (2026-12-30)
Програвач пише помилки в `task_times.per_task`: `c` — скільки пунктів на навичку, `e` — `[навичка, питання, відповідь учня, правильно]` (`errAdd`/`errIt` в app.js, `note`/`noteRaw` у play.js).
Новий тип завдання або нова гра: виклич `note(it, відповідь)` там, де відповідь неправильна, і додай навичку в `SK_TYPE`/`SK_TAG`. Реванш і режим адміна не записуються.
Звіт учителя — `teLoad` (RPC `t_errors`), заявка — `tchApply` (RPC `t_apply`, `t_answer`), міграція `20261230b_teacher_errors_requests.sql`.
Кожне нове навчання додавай у `hbTours()`: усі навчання можна відкрити знову через FAQ (жовта кнопка помічника або Меню → «FAQ і навчання»).

## Екран уроку: читабельність (перевіряти для кожного нового курсу)
Нічого не накладається на текст: смуга уроку непрозора, талісман і підказки стоять у ній (`barDock`), предмети гри не закривають слів.
У сцені всі відповіді одного шрифту й кегля (`wrap` у play-acts.js); довгі слова — дві колонки або літери A/B/C, а не дрібний чи вузький шрифт.
Читання (`page()` у play.js) показує весь текст одразу з номерами пропусків. Правило уроку (`isRuleText`) у базі лише мовою навчання, тож `ruleTr` перекладає його мовою інтерфейсу; у нових курсах краще одразу дати справжні `q_pl` і `q_en`.
Урок завжди в темній темі (`applyTheme`).

## Безкоштовний лише перший урок «Гаррі Поттера» (рішення власника, 2026-12-31)
`courses.free_first = true` має тільки `harry-potter-1`; новий курс завжди `false`. Не пиши на сайті, у FAQ, помічнику чи `kursy/*.html`, що перший урок кожного курсу безкоштовний.

## Тексти уроків і друга спроба (нічна перевірка, 2026-12-31)
Правильна відповідь — рівно одна: перевір, чи інший варіант теж не підходить до речення. Хибні варіанти — реальні помилки учнів, а не нісенітниці («meet yesterday»), без дублів.
Імена персонажів — однакові в усіх уроках (UA: Джоуї, Даєнерис, Лісабон, Ґурні, Стілґар, Олена, Візлі, Боґо; PL: Zwierzogród, Caladan). Польські імена для карток персонажів — `CARD_PL` в app.js: новий курс додає туди своїх.
Підписи завдань у базі КАПСОМ; сайт сам робить звичайний регістр, а імена лишає з великої (`NAMES`, `PHR` в app.js) — імена нового курсу додай туди.
Перша помилка в складанні речення, літерах і введенні тексту дає підказку й другу спробу (`hint2` у play.js, `tryAgain` в app.js). `fitView` підкручує сторінку, щоб відповіді не ховалися за нижньою панеллю.
