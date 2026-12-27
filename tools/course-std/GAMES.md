# Gry i animacje kursu — specyfikacja techniczna

Każdy kurs MoviLang ma tryb gry. Dane lekcji się nie zmieniają: gra rozgrywa gotowe zadania.
Kod: `play.js` (logika), `play-fx.js` (silnik canvas, `MLFX`), `play-kit.js` (przedmioty, wrogowie, pojazdy, sceny), `play-themes.js` (**wszystko, co zależy od fabuły**), `play.css`.

## Nowy kurs krok po kroku
1. `play-themes.js`: nowy wpis `'<slug>'` w `MLTH` (pola niżej). Teksty zawsze `'ukr|pol|eng'`.
2. `play-kit.js`: 3–6 nowych rysunków, których w innych kursach nie ma — przedmioty w `I`, wrogowie w `FO` + kolory cząsteczek w `FC`, w razie potrzeby pojazd w `VEH` (z boku) i `REAR` (od tyłu).
3. `app.js`: slug w `PLAY_ON`, podnieś `PLAY_V`; `index.html`: podnieś `?v=`; `sh tools/build.sh`.
4. Test: filmy scen i przejście 3 lekcji (po jednej w każdym języku nauki) na telefonie 390×844.

## Role zadań → sceny
| Rola (typ zadania) | Dozwolone sceny |
|---|---|
| `duel` wstaw słowo | **firmowa gra kursu** (`play-sig.js`), `duel` |
| `rings` gramatyka (3 opcje) | `rings` (własny cel i pocisk), `lanes` |
| `lift` ułóż kwestię | `lift`, `stack` |
| `torch` wpisz słowo | `torch` (własna `lamp`), `safe` |
| `door` pytania do tekstu | `door`, `board` (własny styl `st`) |
| `stairs` pisz i układaj | `stairs`, `duel`, firmowa gra |
| `chase` słowa lekcji (na czas) | `chase`, `rise` (własne `bg`) |
| `match` pary słów | kolejność: `keys`, `memory`, `potion`, `wires` |

Firmowe gry (każda należy do jednego kursu, nie używać ponownie): `chess` Potter, `race` Auta, `ride` Diuna, `cafe` Przyjaciele, `joust` Gra o tron, `sneak` Jak poznałem waszą matkę, `traps` Kevin, `sun` Pamiętniki wampirów, `lie` Mentalista, `train` Zwierzogród.
Nowa scena: funkcja w `SC` w `play-sig.js` z metodami `hit(ok, k, n, combo)` i `end(win)`, wpis w `SC` w `play.js`.

`roles` = listy; scena zmienia się co lekcję, a w obrębie lekcji się nie powtarza. Różnorodność ma wynikać z firmowej gry i własnych rekwizytów, nie z pożyczania scen innych kursów.

## Pola motywu
- Tło: `img` (plakat 600 px), `py` (kadr 0–1) i `ph` (jaka część wysokości plakatu może być widoczna; **bez rozpoznawalnych postaci**), `nt` (rgb nocy), `fl`, `wall`, `door` + `dk` (`room`/`garage`), `void`/`step`/`voidc`, `hall`, `open`, `far`/`mid`/`city`, `road`/`side`/`grass`, `fog`, `dust`, `mote`.
- Bohater `hero`: `hat` (`wizard`, `cap`, `beanie`, `hood`, `helmet`, `fedora`, `police`, `long`, `quiff`), `hc`, `coat`, `cape`, `scarf`, `leg`, `sleeve`, `tool` (przedmiot z `I`), `tr`/`ts`/`tx`, `deco`.
- Walka: `mag`, `shot`, `shot2`, `nospin`, `foes:[{to:<do lekcji>, k:<FO>, n:'ukr|pol|eng'}]` — jeden wróg na łuk.
- Rekwizyty: `stack`, `lift` (+`rope`/`liftsky`), `lamp` (`candle`, `street`, `neon`, `garland`, `globe`, `desk`, `brazier`), `sign`, `vessel` (`cup`, `tank`, `flask`, `goblet`, `pan`), `pot`, `nofire`, `ing` (5 przedmiotów), `fly`, `slot`, `cards`, `ball` + `tgt`, `bird`, `spirit`, `spark`, `race`, `ride`, `prop`, `rise`, `board`, `run`.
- Wygląd karty: `acc` (akcent), `wood`, `pap` [papier, atrament], `intro`/`rule`/`mark` (przedmioty), `fk` (`sign`/`door`), `dsk` [lewy, prawy], `vc`; kolory tła i kształty przycisków, kafelków i kartki — blok `[data-th=<slug>]` w `play.css`.
- `tx`: `scena:[nazwa, zasady, wygrana, przegrana]`; pusty tekst = ogólny z `TX` w `play.js`.

## Zasady jakości
- Własne rysunki. Bez wizerunków znanych postaci, logotypów i charakterystycznych projektów z filmu; bohaterem jest uczeń.
- Zdjęcia ani wideo nie są potrzebne (tylko plakat jako tło). Wszystkie pliki gry razem ≤ 150 KB po kompresji.
- 60 kl./s, `prefers-reduced-motion`, bez silnych błysków. Każda dobra odpowiedź daje widoczny skutek w ≤ 0,6 s.

## «Дії» — відповідь жестом у сцені (`play-acts.js`)
Кожен курс має дві власні механіки: `K.SC['a_<slug>']` (вибір з трьох) і `K.SC['b_<slug>']` (складання речення; вміє й вибір).
- Інтерфейс: `ask(ops, seq, pick)`, `res(ok, i, right)` → проміс, `take(i, done, total)`, `deny(i)`, `full()`, `down/move/up(x, y)`; `pan:1` — якщо вертикальне гортання сторінки можна лишити. Основа — `Base(st, o)`.
- Ролі в `play-themes.js`: `'A'` і `'B'` можна ставити в `roles` і `match`. `duel` має містити `'A'`, `lift` — `'B'`.
- Тексти: `window.MLAT[slug] = {a:[назва, правило, перемога], b:[…]}`.
- Дотик до відповіді теж має працювати (запасний шлях), а прихованими кнопками відповідають з клавіатури та зчитувача екрана.
- Довгі варіанти самі стають літерами A/B/C з розшифровкою над сценою.
- Анімація результату — до 1 с: у граматиці 12 пунктів поспіль.

## «Шлях» (`play-way.js`, `play-worlds.js`, `play-way-tx.js`)
Урок розкладено на місця (сцени 1–3, граматика, голос, помилки, слова, діалог, читання, порядок подій). Учень обирає, куди йти; залежності — `PRE` у `play-way.js`. Дані уроку не змінюються, порядок зберігається у `ml_lp_<урок>_<мова>` (`way`).
- Світ: `K.SC['w_<slug>'](st, W)` → `{go(k), ev(±1, що), fin(0..2), pick(x, y)}`; `go` — до 3 с.
- Тексти: `window.MLWT[slug]`: `t, r, i, q, one, p, ev, f0, f`. Додаткові правила: `traps` (пастки спрацьовують у фіналі), `sus` (викреслювання підозрюваних).
