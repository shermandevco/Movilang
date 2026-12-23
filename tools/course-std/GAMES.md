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
| `rings` gramatyka (3 opcje) | `rings`, `lanes` |
| `lift` ułóż kwestię | `lift`, `stack` |
| `torch` wpisz słowo | `torch`, `safe`, `race` |
| `door` pytania do tekstu | `door`, `board`, `safe` |
| `duel` wstaw słowo | `duel`, `race`, `traps`, `board`, `safe` |
| `stairs` pisz i układaj | `stairs`, `race`, `stack`, `safe`, `lift`, `traps`, `duel` |
| `chase` słowa lekcji (na czas) | `chase`, `rise` |
| `match` pary słów | kolejność: `keys`, `memory`, `potion`, `wires` |

`roles` = listy; scena zmienia się co lekcję, a w obrębie lekcji się nie powtarza. Każda rola (poza jedną) ma mieć ≥ 2 sceny.

## Pola motywu
- Tło: `img` (plakat 600 px), `py` (kadr 0–1) i `ph` (jaka część wysokości plakatu może być widoczna; **bez rozpoznawalnych postaci**), `nt` (rgb nocy), `fl`, `wall`, `door` + `dk` (`room`/`garage`), `void`/`step`/`voidc`, `hall`, `open`, `far`/`mid`/`city`, `road`/`side`/`grass`, `fog`, `dust`, `mote`.
- Bohater `hero`: `hat` (`wizard`, `cap`, `beanie`, `hood`, `helmet`, `fedora`, `police`, `long`, `quiff`), `hc`, `coat`, `cape`, `scarf`, `leg`, `sleeve`, `tool` (przedmiot z `I`), `tr`/`ts`/`tx`, `deco`.
- Walka: `mag`, `shot`, `shot2`, `nospin`, `foes:[{to:<do lekcji>, k:<FO>, n:'ukr|pol|eng'}]` — jeden wróg na łuk.
- Rekwizyty: `stack`, `lift` (+`rope`/`liftsky`), `lamp` (`candle`, `street`, `neon`, `garland`, `globe`, `desk`, `brazier`), `sign`, `vessel` (`cup`, `tank`, `flask`, `goblet`, `pan`), `pot`, `nofire`, `ing` (5 przedmiotów), `fly`, `slot`, `cards`, `ball` + `tgt`, `bird`, `spirit`, `spark`, `race`, `ride`, `prop`, `rise`, `board`, `run`.
- `tx`: `scena:[nazwa, zasady, wygrana, przegrana]`; pusty tekst = ogólny z `TX` w `play.js`.

## Zasady jakości
- Własne rysunki. Bez wizerunków znanych postaci, logotypów i charakterystycznych projektów z filmu; bohaterem jest uczeń.
- Zdjęcia ani wideo nie są potrzebne (tylko plakat jako tło). Wszystkie pliki gry razem ≤ 130 KB po kompresji.
- 60 kl./s, `prefers-reduced-motion`, bez silnych błysków. Każda dobra odpowiedź daje widoczny skutek w ≤ 0,6 s.
