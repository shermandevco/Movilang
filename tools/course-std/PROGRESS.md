# Postęp (wznowienie)
- Auta: kompletne (36×3), opublikowane.
- Harry Potter (B1): pliki h01..hNN.py, generator tri.py (CSLUG=harry-potter-1 CIMG=castle CWORDS=60), uruchom: bash hrun.sh hNN.py; publikacja: bash publish.sh "msg".
- Harry Potter: kompletne (36×3), opublikowane.
- Friends (A2–B1): pliki f01..f36.py, bash frun.sh fNN.py. GOTOWE CAŁY KURS 1-36 (opublikowane).
- Vampire Diaries (B1–B2): pliki v01..v36.py, bash vrun.sh vNN.py (img=diary, 70 słów). Rola: nowy uczeń, siedzi obok Eleny, pisze pamiętnik. GOTOWE CAŁY KURS 1-36 (opublikowane).
- HIMYM (B1–B2): pliki m01..m36.py, bash mrun.sh mNN.py (img=ring, 70 słów). Rola: nowy barman w MacLaren's, słyszy wszystkie historie. GOTOWE CAŁY KURS 1-36 (opublikowane).
- Home Alone (A2): pliki a01..a36.py, bash arun.sh aNN.py (img=stairs, 40 słów). Rola: sąsiad-rówieśnik Kevina z krótkofalówką. Gotowe 1-36 (KOMPLET).
- Zootopia (A1–A2): pliki z01..z36.py, bash zrun.sh zNN.py (img=train, 30 słów). Rola: młody kadet/partner Judy. Gotowe 1-36 (KOMPLET).
- Potem: STRESS TEST wszystkich kursów (prośba usera, raport na 6:00).
- UWAGA Zootopia: luki UA muszą testować formy ukraińskie (rodzaj/przypadek/czas), nie „—” dla być.
- Dune Part One (B1–B2): dune-1/d01..d36.py. KOMPLET, opublikowane.
- The Mentalist S1 (B2–C1): mentalist-1/m01..m36.py, ./mrun.sh N (img=letter, 100 słów, bossy 120, egzamin 150). Rola: stażysta w zespole Lisbon (CBI). KOMPLET 1-36 + journal-mentalist.js, plakat, world.js, migration-mentalist.sql. Czeka na merge i ładowanie do bazy (decyzja właściciela).
- 09.12.2026 Harry Potter: KREATYWNE ZADANIA (sekcja 9a PROMPT.md) wgrane do bazy dla 36 lekcji × 3 języki:
  cold open + echo wyboru, „Ty decydujesz”, cliffhanger, 3 zadania z puli (kto to powiedział / dubbing / napraw scenariusz /
  montażysta / szybka runda / przesłuchanie w lekcjach 14,18,24,27,28,32), „dziennik postaci” w finale.
  Źródła: harry-potter-1/creative.py → gen_creative.py → tools/fixes/hp-creative.json → tools/fixes/2026-12-09-hp-creative.sql
  (kto/dubbing budowane w SQL z glosariuszy; tabela pomocnicza tmp_hp_names). Kopia: lesson_backups note='pre-creative-2026-12-09'.
  UWAGA: NIE importuj ponownie content/std/harry-potter-1 (nadpisze karty „cx”).
- 09.12.2026 KREATYWNE ZADANIA dla WSZYSTKICH 10 kursów (36 × 3 języki): himym-s1, friends-s1, vampire-diaries-1, home-alone,
  zootopia, game-of-thrones-1, dune-1, mentalist-1, cars (+ harry-potter-1). Ogólny pipeline: <slug>/creative.py →
  `python3 gen_creative.py <slug> <prefix>` → tools/fixes/creative-<slug>.json → push → w bazie
  `select public.apply_creative('<slug>','<raw url @sha>')` (kopia note='pre-creative', pomija lekcje z „cx”). Potem podbij BUST w functions/l.
  UWAGA: NIE importuj ponownie content/std dla tych kursów (nadpisze karty „cx”). Baza po wszystkim: ~26% limitu.

## Podnoszenie kursów B2 (decyzja właściciela 2026-12-30)
Kursy: game-of-thrones-1, himym-s1, dune-1, mentalist-1. Nowe słówka, sceny, czytanie, pytania + `rtext` w 3 językach. Wzorzec: `game-of-thrones-1/b2/l33.py`; składanie `python3 b2/build.py <slug> NN` (wspólne `tools/course-std/b2/`: build, chk, post; żywa lekcja ŚWIEŻO z bazy w /tmp/lv/<slug>/live/NN.json), dane do bazy w `tools/fixes/b2/<kurs>/NN.json`, kopie `lesson_backups` note `pre-b2-2026-12-31`. Po zapisie w bazie podnieś `BUST` w `functions/l`.
- Zasady: 18 nowych słów B2 bez powtórek w kursie, zdania scen 2 mają 3–9 słów, zdania w 3 językach znaczą to samo, czytanie ok. 14 słów/zdanie PL/UA, `rtext` 180–260 słów w innym gatunku niż czytanie, wypracowanie 120+.
- KOMPLET (2026-12-31): Gra o tron, HIMYM, Diuna i Mentalista 1–36 na B2, w bazie i na stronie (EN, PL, UA). Kopie: `lesson_backups`, note `pre-b2-2026-12-30` / `pre-b2-2026-12-31`. Do sprawdzenia przez człowieka: wyrywkowe czytanie PL i UA.
- UWAGA: tuż przed składaniem pobierz lekcje z bazy jeszcze raz — inne sesje poprawiają treść (np. `noc-2026-12-31`); gramatyka, quest, dziennik itd. idą z bazy bez zmian.
