/* MoviLang — клієнтський застосунок.
   Два режими бекенду: Supabase (якщо заповнено config.js) або DEMO (localStorage). */
(function () {
'use strict';

/* ================= helpers ================= */
var $app = document.getElementById('app');
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function toast(msg, type) { type = type || 'ok'; var t = document.createElement('div'); t.className = 'toast ' + type; t.setAttribute('role', 'status'); t.innerHTML = '<span class="ti">' + (type === 'ok' ? '✓' : type === 'err' ? '!' : 'i') + '</span><span></span>'; t.lastChild.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3800); }
function uid() { return 'id' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
function fmtDate(d) { if (!d) return '—'; try { return new Date(d).toLocaleDateString(SPEECH[LANG], {day:'2-digit',month:'2-digit',year:'numeric'}); } catch (e) { return d; } }
function genCode() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 12; i++) { s += a[Math.floor(Math.random() * a.length)]; if (i === 3 || i === 7) s += '-'; } return s; }
var VOICE_CACHE = {};
function bestVoice(lang) {
  if (VOICE_CACHE[lang]) return VOICE_CACHE[lang];
  var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [], pre = lang.slice(0, 2).toLowerCase();
  var c = vs.filter(function (v) { return (v.lang || '').replace('_', '-').toLowerCase().indexOf(pre) === 0; });
  if (!c.length) return null;
  function sc(v) { var n = v.name || '', s = 0; if (/natural|neural/i.test(n)) s += 10; if (/online/i.test(n)) s += 6; if (/premium|enhanced|siri/i.test(n)) s += 6; if (/google/i.test(n)) s += 4; if ((v.lang || '').replace('_', '-').toLowerCase() === lang.toLowerCase()) s += 2; if (/compact|espeak/i.test(n)) s -= 8; return s; }
  c.sort(function (a, b) { return sc(b) - sc(a); });
  return (VOICE_CACHE[lang] = c[0]);
}
try { speechSynthesis.onvoiceschanged = function () { VOICE_CACHE = {}; }; } catch (e) {}
var TTS_OK = false, TTS_URLS = {}, TTS_AUDIO = null, TTS_SET = null;
/* цитата в цитаті: „„Tak”, mówi.” → „»Tak«, mówi.” (PL), “‘…’ …” (EN), «„…“ …» (UK) */
function nestQ(s) {
  var m = /^([^„“«]*:\s*)([„“«])([\s\S]*)([”»])(\s*)$/.exec(s = String(s == null ? '' : s)); if (!m || !/[„“«”»]/.test(m[3])) return s;
  var p = m[2] === '„' ? '»«' : m[2] === '«' ? '„“' : '‘’', o = 0;
  return m[1] + m[2] + m[3].replace(/[„“«”»]/g, function (c) { if (c === '„' || c === '«' || (c === '“' && !o)) { o = 1; return p[0]; } o = 0; return p[1]; }) + m[4] + m[5];
}
window.nestQ = nestQ;
function ttsClean(t) { return String(t || '').replace(/<[^>]+>/g, '').replace(/_{2,}/g, '…').replace(/\s+/g, ' ').trim(); }
function ttsHash(str) { var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }
function ttsPath(code, clean) { return 'g/' + code + '/' + ttsHash(code + '|v3|' + clean) + '.wav'; }
/* Wszystkie lekcje (admin) z kopii w Cloudflare R2 zamiast z Supabase — oszczędza limit transferu. */
function allLessonsIdx() { return API.listCourses(true).then(function (cs) { return Promise.all(cs.map(function (c) { return API.listLessonsIdx(c.id).catch(function () { return []; }); })); }).then(function (a) { return [].concat.apply([], a).sort(function (x, y) { return x.num - y.num; }); }); }
function allLessonsCdn() { return API.listCourses(true).then(function (cs) { return Promise.all(cs.map(function (c) { return API.listLessons(c.id).catch(function () { return []; }); })); }).then(function (a) { return [].concat.apply([], a).sort(function (x, y) { return x.num - y.num; }); }); }
function loadTtsSet() { if (!API.ttsList) return; var c = lsGet('ml_tts_set', null); if (c && c.t > Date.now() - 12 * 3600e3 && Array.isArray(c.p)) { TTS_SET = {}; c.p.forEach(function (p) { TTS_SET[p] = 1; }); return; } API.ttsList().then(function (ps) { TTS_SET = {}; ps.forEach(function (p) { TTS_SET[p] = 1; }); lsSet('ml_tts_set', {t:Date.now(), p:ps}); }).catch(function () {}); }
var SAY_LAST = {k:'', t:0};
function playClip(cl, lg) {
  var cd = lg.slice(0, 2), C0 = window.MOVILANG_CONFIG || {}, pth = cl && ttsPath(cd, cl);
  if (!(pth && TTS_SET && TTS_SET[pth] && C0.SUPABASE_URL)) return false;
  try { speechSynthesis.cancel(); } catch (e) {} if (TTS_AUDIO) { try { TTS_AUDIO.pause(); } catch (e) {} }
  TTS_AUDIO = new Audio('/a/' + pth); TTS_AUDIO._clip = 1;
  TTS_AUDIO.play().catch(function () {});
  return true;
}
function say(txt, lang) { return; /* озвучення вимкнено */
}
function sayOld(txt, lang) {
  var lg = lang || SPEECH[TARGET], cl = ttsClean(txt), now = Date.now();
  if (SAY_LAST.k === lg + cl && now - SAY_LAST.t < 700) return; SAY_LAST = {k:lg + cl, t:now};
  if (playClip(cl, lg)) return;
  lang = lang || SPEECH[TARGET]; var code = lang.slice(0, 2), clean = String(txt || '').replace(/<[^>]+>/g, '').replace(/_{2,}/g, '…').trim();
  var C = window.MOVILANG_CONFIG || {};
  if (!clean) return;
  var vsAll = (window.speechSynthesis && speechSynthesis.getVoices()) || [], noLocal = vsAll.length > 0 && !bestVoice(lang);
  if ((TTS_OK === false && !noLocal) || !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return noLocal ? noVoice(code) : sayLocal(clean, lang);
  try { speechSynthesis.cancel(); } catch (e) {} if (TTS_AUDIO) { try { TTS_AUDIO.pause(); } catch (e) {} }
  var k = code + '|' + clean, play = function (u) { TTS_AUDIO = new Audio(u); TTS_AUDIO.play().catch(function () { sayLocal(clean, lang); }); };
  if (TTS_URLS[k]) return play(TTS_URLS[k]);
  fetch(C.SUPABASE_URL + '/functions/v1/tts', {method:'POST', headers:{'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + C.SUPABASE_ANON_KEY}, body:JSON.stringify({text:clean, lang:code})})
    .then(function (r) { return r.json().then(function (j) { return {ok:r.ok, j:j}; }); })
    .then(function (x) { if (x.ok && x.j.url) { TTS_OK = true; TTS_URLS[k] = x.j.url; play(x.j.url); } else { if (x.j && x.j.error === 'no_key') TTS_OK = false; noLocal ? noVoice(code) : sayLocal(clean, lang); } })
    .catch(function () { noLocal ? noVoice(code) : sayLocal(clean, lang); });
}
function noVoice(code) { toast(tx({uk:'На цьому пристрої немає голосу для мови «' + code + '». Відкрий урок у Chrome або додай голос у налаштуваннях системи.', pl:'To urządzenie nie ma głosu dla języka „' + code + '”. Otwórz lekcję w Chrome albo dodaj głos w ustawieniach systemu.', en:'This device has no voice for “' + code + '”. Open the lesson in Chrome or add a voice in system settings.'}), 'info'); }
function sayLocal(txt, lang) { return; }
function sayLocalOld(txt, lang) { try { lang = lang || SPEECH[TARGET]; if (playClip(ttsClean(txt), lang)) return; if (TTS_AUDIO && TTS_AUDIO._clip && !TTS_AUDIO.paused && !TTS_AUDIO.ended) return; var u = new SpeechSynthesisUtterance(String(txt).replace(/_{2,}/g, '…')); u.lang = lang; var v = bestVoice(lang); if (v) u.voice = v; u.rate = v && /natural|neural|online|premium|enhanced/i.test(v.name) ? 1 : .92; u.pitch = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { toast(t('Озвучення недоступне в цьому браузері'), 'err'); } }
var TT_L = {
  uk:{intro:'СТАРТ', match:'ПАРИ', order:'ПОРЯДОК СЛІВ', type:'ВПИШИ', tf:'ПРАВДА / НІ', vocabulary:'СЛОВНИК', listening:'АУДІЮВАННЯ', subtitles:'СУБТИТРИ', grammar:'ГРАМАТИКА', speaking:'ГОВОРІННЯ', quiz:'МІНІ-КВІЗ', final:'ФІНАЛ', cards:'ПЕРСОНАЖІ', glossary:'СЛОВНИК СЦЕНИ', quest:'КВЕСТ', drill:'ТРЕНУВАННЯ'},
  pl:{intro:'START', match:'PARY', order:'SZYK ZDANIA', type:'WPISZ', tf:'PRAWDA / FAŁSZ', vocabulary:'SŁOWNICTWO', listening:'SŁUCHANIE', subtitles:'NAPISY', grammar:'GRAMATYKA', speaking:'MÓWIENIE', quiz:'MINI QUIZ', final:'FINAŁ', cards:'POSTACIE', glossary:'SŁOWNIK SCENY', quest:'QUEST', drill:'TRENING'}};
var TASK_TYPES_X = {}; TT_L.uk.reading = 'ЧИТАННЯ'; TT_L.pl.reading = 'CZYTANIE'; (function(){ var X={cold:['ХОЛОДНИЙ СТАРТ','ZIMNY START','COLD OPEN'],cliff:['ДАЛІ БУДЕ','CIĄG DALSZY','TO BE CONTINUED'],choice:['ТИ ВИРІШУЄШ','TY DECYDUJESZ','YOUR CALL'],fix:['ВИПРАВ СЦЕНАРІЙ','NAPRAW SCENARIUSZ','FIX THE SCRIPT'],montage:['МОНТАЖЕР','MONTAŻYSTA','THE EDITOR'],speed:['ШВИДКИЙ РАУНД','SZYBKA RUNDA','SPEED ROUND']}; Object.keys(X).forEach(function(k){ TT_L.uk[k]=X[k][0]; TT_L.pl[k]=X[k][1]; if (TT_L.en) TT_L.en[k]=X[k][2]; TASK_TYPES_X[k]=X[k][2]; }); })();
function ttName(k) { return (TT_L[LANG] && TT_L[LANG][k]) || TASK_TYPES[k] || TASK_TYPES_X[k] || k; }
var TASK_TYPES = { reading:'READING', intro:'START', match:'MATCH', order:'WORD ORDER', type:'TYPE IT', tf:'TRUE / FALSE', vocabulary:'VOCABULARY', listening:'LISTENING', subtitles:'SUBTITLES', grammar:'GRAMMAR', speaking:'SPEAKING', quiz:'MINI QUIZ', final:'FINAL', cards:'CHARACTERS', glossary:'SCENE GLOSSARY', quest:'QUEST', drill:'DRILL' };
function isInfo(k) { return k === 'intro' || k === 'cards' || k === 'glossary' || k === 'cold' || k === 'cliff' || k === 'choice'; }
var POSTER_CLASSES = ['p1','p2','p3','p4','p5','p6','p7','p8'];
var POSTER_ART = ['cars','game-of-thrones-1','dune-1','mentalist-1','harry-potter-1','vampire-diaries-1','home-alone','zootopia','friends-s1','himym-s1'];


/* ================= i18n + theme ================= */
var I18N_PL = {"З'єднай слова з перекладом": "Połącz słowa z tłumaczeniem", "Впиши пропущене слово": "Wpisz brakujące słowo", "Пиши мовою, яку вивчаєш…": "Pisz w języku, którego się uczysz…", "Говори…": "Mów…", "Мова навчання": "Język nauki", "Мова завдань і пояснень": "Język zadań i wyjaśnień", "Обери мови": "Wybierz języki", "Зберегти": "Zapisz", "Вивчаєш:": "Uczysz się:", "Цей урок ще недоступний обраною мовою. Скоро!": "Ta lekcja nie jest jeszcze dostępna w wybranym języku. Wkrótce!", "Підказки": "Wskazówki", "англійська": "angielski", "польська": "polski", "українська": "ukraiński", "Змінити": "Zmień", "Скоро цією мовою": "Wkrótce w tym języku", "Завдання": "Zadania","Повторна спроба: ":"Ponowna próba: ","%. Перший результат зберігається, новий показано в дужках.":"%. Pierwszy wynik zostaje, nowy pokazujemy w nawiasie.","Відповідь уже дано. Щоб змінити, пройди урок ще раз.":"Odpowiedź już udzielona. Aby ją zmienić, przejdź lekcję ponownie.","Є завдання без відповіді":"Masz zadania bez odpowiedzi","Натисни і говори":"Naciśnij i mów","Зарахувати цю спробу":"Zalicz tę próbę","Чудова вимова!":"Świetna wymowa!","Майже! Спробуй ще раз або зарахуй.":"Prawie! Spróbuj jeszcze raz albo zalicz.","Спробуй ще раз, говори чіткіше.":"Spróbuj jeszcze raz, mów wyraźniej.","Ще раз":"Jeszcze raz","Зараховано: ":"Zaliczono: ","Слухаю…":"Słucham…","Говори англійською…":"Mów po angielsku…","Дозволь доступ до мікрофона в браузері.":"Zezwól przeglądarce na dostęp do mikrofonu.","Не вдалося розпізнати. Спробуй ще раз.":"Nie udało się rozpoznać. Spróbuj ponownie.","Нічого не почуто. Спробуй ще раз.":"Nic nie usłyszano. Spróbuj ponownie.","Порівняй зі зразком (кнопка «Прослухати») і оціни себе.":"Porównaj z wzorem (przycisk „Odsłuchaj”) i oceń się.","Звучить добре":"Brzmi dobrze","Зупинити":"Zatrzymaj","Твій браузер не підтримує мікрофон. Повтори вголос і натисни «Пропустити».":"Twoja przeglądarka nie obsługuje mikrofonu. Powtórz na głos i kliknij „Pomiń”.","Обери правильне слово":"Wybierz właściwe słowo","Обери правильну форму":"Wybierz poprawną formę","Послухай і обери відповідь":"Posłuchaj i wybierz odpowiedź","Заповни пропуск у субтитрах":"Uzupełnij lukę w napisach","З'єднай англійські слова з перекладом":"Połącz angielskie słowa z tłumaczeniem","Склади речення з поданих слів":"Ułóż zdanie z podanych słów","Впиши пропущене слово англійською":"Wpisz brakujące słowo po angielsku","Правда чи неправда?":"Prawda czy fałsz?","Послухай і повтори вголос":"Posłuchaj i powtórz na głos","Питання за сюжетом":"Pytanie o fabułę","Фінальне завдання":"Zadanie końcowe","Сцена:":"Scena:","завдань":"zadań","хв":"min","Пиши англійською…":"Pisz po angielsku…","Я сказав(ла) це вголос":"Powiedziałem(-am) to na głos","Твоя відповідь":"Twoja odpowiedź","Перевірити":"Sprawdź","Натискай слова в правильному порядку…":"Klikaj słowa w odpowiedniej kolejności…","Очистити":"Wyczyść","Правда":"Prawda","Неправда":"Fałsz","Відповідь: ":"Odpowiedź: ","Правильно: ":"Poprawnie: ","Помилок: ":"Błędów: ","слів":"słów","Напиши щонайменше ":"Napisz co najmniej ","Завдання англійською · підказки":"Zadania po angielsku · wskazówki","РЕЗУЛЬТАТ":"WYNIK","Прослухати":"Odsłuchaj","Зберегти відповідь":"Zapisz odpowiedź","Пропустити":"Pomiń","Правильно! ":"Dobrze! ","Майже. ":"Prawie. ","Відповідь збережено! ":"Odpowiedź zapisana! ","Повний курс: 16 уроків B1–B2":"Pełny kurs: 16 lekcji B1–B2","Замінить поточні уроки цього курсу на нову програму (130 інтерактивних завдань з ілюстраціями).":"Zastąpi obecne lekcje tego kursu nowym programem (130 interaktywnych zadań z ilustracjami).","Завантажити 16 уроків":"Wgraj 16 lekcji","Готово! 16 уроків завантажено.":"Gotowe! Wgrano 16 lekcji.","Режим адміністратора увімкнено":"Tryb admina włączony","Ти бачиш сайт як учень":"Widzisz stronę jak uczeń","Режим адміністратора":"Tryb administratora","Адмін: увімк.":"Admin: wł.","Адмін: вимк.":"Admin: wył.","Відмінно! Ти готовий до повного марафону.":"Świetnie! Jesteś gotowy na cały maraton.","Гарний старт! Повний марафон допоможе закріпити.":"Dobry start! Pełny maraton pomoże to utrwalić.","Ще":"Jeszcze","уроків чекають на тебе:":"lekcji czeka na Ciebie:","уроків, фінальний проєкт і сертифікат":"lekcji, projekt końcowy i certyfikat","один раз · доступ на 12 місяців":"jednorazowo · dostęp na 12 miesięcy","Ілюстрація":"Ilustracja","MATCH: варіанти «слово=значення». WORD ORDER: слова в правильному порядку. TYPE IT: прийнятні відповіді. START: пункти «що вивчиш».":"MATCH: warianty „słowo=znaczenie”. WORD ORDER: słowa w poprawnej kolejności. TYPE IT: akceptowane odpowiedzi. START: punkty „czego się nauczysz”.","Логотип і значки":"Logo i ikony","Рамка логотипа ML":"Ramka logo ML","Фон усередині логотипа":"Tło wewnątrz logo","Літери ML":"Litery ML","Кружок з ініціалом":"Kółko z inicjałem","Ініціал у кружку":"Inicjał w kółku","Активна кнопка UA/PL: фон":"Aktywny przycisk UA/PL: tło","Активна кнопка UA/PL: текст":"Aktywny przycisk UA/PL: tekst","Активна кнопка UA/PL: рамка":"Aktywny przycisk UA/PL: ramka","Вибраний елемент":"Wybrany element","Зберегти як стандартний шаблон":"Zapisz jako szablon standardowy","Клікни елемент у перегляді, щоб змінити його колір":"Kliknij element w podglądzie, aby zmienić jego kolor","Вибрати елемент":"Wybierz element","Режим вибору: клікни будь-який елемент у перегляді":"Tryb wyboru: kliknij dowolny element w podglądzie","Режим вибору вимкнено":"Tryb wyboru wyłączony","Збережено як стандартний шаблон. Кнопка «Скинути до стандартних» тепер повертає до нього.":"Zapisano jako szablon standardowy. Przycisk „Przywróć domyślne” wraca teraz do niego.","<a href=\"#/admin\" style=\"color:var(--nav-admin)\">Адмін</a>":"<a href=\"#/admin\" style=\"color:var(--nav-admin)\">Admin</a>","Тло":"Tło","Текст":"Tekst","Головний екран":"Ekran główny","Меню":"Menu","Головна кнопка":"Główny przycisk","Другорядна кнопка":"Przycisk dodatkowy","Лінії та рамки":"Linie i ramki","Акценти":"Akcenty","Повідомлення":"Komunikaty","Фон сторінки":"Tło strony","Фон меню (верхня панель)":"Tło menu (górny pasek)","Фон карток і секцій":"Tło kart i sekcji","Фон елементів у картках":"Tło elementów w kartach","Фон полів вводу":"Tło pól formularza","Основний текст":"Tekst główny","Заголовки":"Nagłówki","Додатковий текст (описи)":"Tekst dodatkowy (opisy)","Приглушений текст (підказки)":"Tekst przygaszony (podpowiedzi)","Посилання":"Linki","Текст у футері":"Tekst w stopce","Надзаголовок":"Nadtytuł","Крапка перед надзаголовком":"Kropka przed nadtytułem","Заголовок: слово 1":"Nagłówek: słowo 1","Заголовок: слово 2":"Nagłówek: słowo 2","Заголовок: слово 3":"Nagłówek: słowo 3","Пункти меню":"Pozycje menu","Пункт меню при наведенні":"Pozycja menu po najechaniu","Пункт «Адмін»":"Pozycja „Admin”","Фон кнопки":"Tło przycisku","Текст кнопки":"Tekst przycisku","Рамка":"Ramka","Колір при наведенні":"Kolor po najechaniu","Рамки карток":"Ramki kart","Лінії-розділювачі":"Linie oddzielające","Рамки полів вводу":"Ramki pól formularza","Виділений тариф і стрічка":"Wyróżniony pakiet i wstążka","Значок рівня (A2–B1)":"Odznaka poziomu (A2–B1)","Прогрес: початок":"Postęp: początek","Прогрес: кінець":"Postęp: koniec","Стовпчики графіка":"Słupki wykresu","Успіх (зелений)":"Sukces (zielony)","Помилка (червоний)":"Błąd (czerwony)","Кожен елемент має власний колір. ↺ повертає стандартний.":"Każdy element ma własny kolor. ↺ przywraca domyślny.","Скинути":"Przywróć","Шаблон":"Szablon","Зберегти сюди":"Zapisz tutaj","Завантажити":"Wczytaj","порожній":"pusty","Опублікувати на сайті":"Opublikuj na stronie","Шаблони":"Szablony","Збережи поточні кольори в один із 3 слотів, щоб потім швидко повернутися до них.":"Zapisz obecne kolory w jednym z 3 slotów, aby szybko do nich wracać.","Курс":"Kurs","Урок":"Lekcja","Вхід":"Logowanie","Кабінет":"Konto","Головна":"Strona główna","Це справжній сайт: клікай і переходь між сторінками. Зміни видно лише тут, поки не натиснеш «Опублікувати».":"To prawdziwa strona: klikaj i przechodź między podstronami. Zmiany widać tylko tutaj, dopóki nie klikniesz „Opublikuj”.","Повернено стандартні значення. Натисни «Опублікувати», щоб застосувати.":"Przywrócono domyślne. Kliknij „Opublikuj”, aby zastosować.","Вигляд сайту опубліковано":"Wygląd strony opublikowany","Перезаписати? Натисни ще раз":"Nadpisać? Kliknij ponownie","Шаблон збережено":"Szablon zapisany","Шаблон завантажено в редактор. Натисни «Опублікувати», щоб застосувати на сайті.":"Szablon wczytany do edytora. Kliknij „Opublikuj”, aby zastosować na stronie.","Реєстрація":"Rejestracja","Пробний урок безкоштовно":"Darmowa lekcja próbna","Мої марафони":"Moje maratony","Пошта":"E-mail","активовано":"aktywowany","Каталог":"Katalog","Тарифи":"Cennik","Створити кабінет":"Załóż konto","Вигляд і кольори":"Wygląd i kolory","Кольори":"Kolory","Темна":"Ciemny","Світла":"Jasny","Окремі кольори для темної та світлої теми. Зміни видно у вікні попереднього перегляду одразу.":"Osobne kolory dla motywu ciemnego i jasnego. Zmiany od razu widać w oknie podglądu.","Шрифти":"Czcionki","Заголовки":"Nagłówki","Основний текст":"Tekst główny","Застосувати до всього сайту під час редагування":"Pokazuj zmiany na całej stronie podczas edycji","Зберегти вигляд":"Zapisz wygląd","Скинути до стандартних":"Przywróć domyślne","Скасувати зміни":"Anuluj zmiany","Попередній перегляд":"Podgląd","Посилання":"Link","Зміни скасовано":"Zmiany anulowane","Точно? Натисни ще раз":"Na pewno? Kliknij ponownie","Повернено стандартні значення. Натисни «Зберегти», щоб застосувати.":"Przywrócono domyślne. Kliknij „Zapisz”, aby zastosować.","Вигляд сайту збережено":"Wygląd strony zapisany","Фон сторінки":"Tło strony","Фон секцій і карток":"Tło sekcji i kart","Фон панелей і полів":"Tło paneli i pól","Рамки й лінії":"Ramki i linie","Додатковий текст":"Tekst dodatkowy","Приглушений текст":"Tekst przygaszony","Головний акцент (кнопки)":"Główny akcent (przyciski)","Текст на кнопках":"Tekst na przyciskach","Фіолетовий акцент":"Akcent fioletowy","Неоновий акцент (посилання, мітки)":"Akcent neonowy (linki, etykiety)","Виділення (рівні, значки)":"Wyróżnienia (poziomy, odznaki)","Успіх (зелений)":"Sukces (zielony)","Пошту підтверджено! Ласкаво просимо до MoviLang.":"E-mail potwierdzony! Witamy w MoviLang.","Пошту підтверджено! Тепер увійди.":"E-mail potwierdzony! Teraz się zaloguj.","Посилання недійсне або застаріле. Увійди або зареєструйся ще раз.":"Link jest nieważny lub wygasł. Zaloguj się lub zarejestruj ponownie.","Світла тема":"Jasny motyw","Темна тема":"Ciemny motyw","Потрібні права адміністратора": "Wymagane uprawnienia administratora", "Користувач з такою поштою вже існує": "Użytkownik z tym adresem e-mail już istnieje", "Невірна пошта або пароль": "Nieprawidłowy e-mail lub hasło", "Увійдіть в акаунт": "Zaloguj się na konto", "Такого ключа не знайдено. Перевір літери O та 0, I та 1.": "Nie znaleziono takiego klucza. Sprawdź litery O i 0, I i 1.", "Цей ключ уже активовано.": "Ten klucz został już aktywowany.", "Акаунт створено! Перевір пошту (і папку «Спам»), натисни посилання з листа, потім увійди.": "Konto utworzone! Sprawdź skrzynkę (i folder „Spam”), kliknij link z wiadomości, a potem się zaloguj.", "Пошту не підтверджено. Відкрий лист від Supabase і натисни посилання, потім увійди.": "E-mail niepotwierdzony. Otwórz wiadomość od Supabase, kliknij link, a potem się zaloguj.", "Невірна пошта або пароль.": "Nieprawidłowy e-mail lub hasło.", "Помилка входу: ": "Błąd logowania: ", "<a href=\"#/\">Головна</a><a href=\"#/catalog\">Каталог</a><a href=\"#/trial\">Пробний урок</a><a href=\"#/pricing\">Тарифи</a>": "<a href=\"#/\">Strona główna</a><a href=\"#/catalog\">Katalog</a><a href=\"#/trial\">Lekcja próbna</a><a href=\"#/pricing\">Cennik</a>", "<a href=\"#/cabinet\">Кабінет</a>": "<a href=\"#/cabinet\">Konto</a>", "<a href=\"#/admin\" style=\"color:var(--red)\">Адмін</a>": "<a href=\"#/admin\" style=\"color:var(--red)\">Admin</a>", "</span></a><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"logoutBtn\">Вийти</button>": "</span></a><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"logoutBtn\">Wyloguj</button>", "<a class=\"btn btn-ghost btn-sm\" href=\"#/login\">Увійти</a><a class=\"btn btn-red btn-sm\" href=\"#/register\">Реєстрація</a>": "<a class=\"btn btn-ghost btn-sm\" href=\"#/login\">Zaloguj się</a><a class=\"btn btn-red btn-sm\" href=\"#/register\">Rejestracja</a>", "Ви вийшли з акаунта": "Wylogowano", "СЕРІАЛ": "SERIAL", "ФІЛЬМ": "FILM", "<span class=\"tag new\">СКОРО</span>": "<span class=\"tag new\">WKRÓTCE</span>", "<div class=\"empty\">Курсів поки немає. Адміністратор може додати їх в адмін-панелі.</div>": "<div class=\"empty\">Na razie brak kursów. Administrator może je dodać w panelu admina.</div>", " уроків</span><b>": " lekcji</span><b>", "<span class=\"ribbon\">НАЙПОПУЛЯРНІШИЙ</span>": "<span class=\"ribbon\">NAJPOPULARNIEJSZY</span>", "\" href=\"#/buy\">Купити ключ</a></div>": "\" href=\"#/buy\">Kup klucz</a></div>", "Мій кабінет": "Moje konto", "Створити кабінет": "Załóż konto", "</a><a class=\"btn btn-ghost\" href=\"#/trial\">Пробний урок безкоштовно</a></div>": "</a><a class=\"btn btn-ghost\" href=\"#/trial\">Darmowa lekcja próbna</a></div>", "<div class=\"hero-meta\"><div><b>15 хв</b>на день</div><div><b>": "<div class=\"hero-meta\"><div><b>15 min</b>dziennie</div><div><b>", "</b>марафонів</div><div><b>6 типів</b>завдань</div></div></div>": "</b>maratonów</div><div><b>6 typów</b>zadań</div></div></div>", "<section><div class=\"sec-head\"><div class=\"eyebrow\">Як це працює</div><h2>Від квитка до першої розмови</h2></div><div class=\"steps\">": "<section><div class=\"sec-head\"><div class=\"eyebrow\">Jak to działa</div><h2>Od biletu do pierwszej rozmowy</h2></div><div class=\"steps\">", "Купуєш ключ": "Kupujesz klucz", "Обираєш фільм, пакет або підписку.": "Wybierasz film, pakiet lub subskrypcję.", "Активуєш": "Aktywujesz", "Вводиш код у кабінеті.": "Wpisujesz kod na swoim koncie.", "Відкриваєш марафон": "Otwierasz maraton", "Уроки за сценами фільму.": "Lekcje oparte na scenach z filmu.", "Виконуєш завдання": "Wykonujesz zadania", "Слова, аудіо, субтитри, граматика, говоріння.": "Słówka, audio, napisy, gramatyka, mówienie.", "Бачиш прогрес": "Widzisz postępy", "Статистика й бали в кабінеті.": "Statystyki i punkty na koncie.", "<section><div class=\"sec-head\"><div class=\"eyebrow\">Каталог</div><h2>Фільми та серіали</h2></div>": "<section><div class=\"sec-head\"><div class=\"eyebrow\">Katalog</div><h2>Filmy i seriale</h2></div>", "<section id=\"pricing\"><div class=\"sec-head\"><div class=\"eyebrow\">Тарифи</div><h2>Обери свій квиток</h2></div>": "<section id=\"pricing\"><div class=\"sec-head\"><div class=\"eyebrow\">Cennik</div><h2>Wybierz swój bilet</h2></div>", "<section><div class=\"sec-head\"><div class=\"eyebrow\">FAQ</div><h2>Питання та відповіді</h2></div>": "<section><div class=\"sec-head\"><div class=\"eyebrow\">FAQ</div><h2>Pytania i odpowiedzi</h2></div>", "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Каталог</div><h2>Фільми та серіали</h2></div>": "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Katalog</div><h2>Filmy i seriale</h2></div>", "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Тарифи</div><h2>Обери свій квиток</h2></div>": "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Cennik</div><h2>Wybierz swój bilet</h2></div>", "<div class=\"sec-head\" style=\"margin-top:30px\"><h2>Питання та відповіді</h2></div>": "<div class=\"sec-head\" style=\"margin-top:30px\"><h2>Pytania i odpowiedzi</h2></div>", "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Купівля ключа</div><h2>Як отримати ключ доступу</h2><p class=\"lead\">": "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Zakup klucza</div><h2>Jak zdobyć klucz dostępu</h2><p class=\"lead\">", "<div class=\"panel\" style=\"max-width:560px\"><h3>Уже маєш ключ?</h3><p class=\"muted\" style=\"margin-block:8px 14px\">Активуй його в особистому кабінеті.</p><a class=\"btn btn-red\" href=\"": "<div class=\"panel\" style=\"max-width:560px\"><h3>Masz już klucz?</h3><p class=\"muted\" style=\"margin-block:8px 14px\">Aktywuj go na swoim koncie.</p><a class=\"btn btn-red\" href=\"", "Перейти до кабінету": "Przejdź do konta", "Новий кабінет": "Nowe konto", "Вхід": "Logowanie", "Створи свій кабінет": "Załóż swoje konto", "З поверненням!": "Witaj ponownie!", "<label class=\"fl\" for=\"aName\">Ім'я<input class=\"inp-s\" id=\"aName\" autocomplete=\"name\" required></label>": "<label class=\"fl\" for=\"aName\">Imię<input class=\"inp-s\" id=\"aName\" autocomplete=\"name\" required></label>", "<label class=\"fl\" for=\"aEmail\">Пошта<input class=\"inp-s\" id=\"aEmail\" type=\"email\" autocomplete=\"email\" required></label>": "<label class=\"fl\" for=\"aEmail\">E-mail<input class=\"inp-s\" id=\"aEmail\" type=\"email\" autocomplete=\"email\" required></label>", "<label class=\"fl\" for=\"aPass\">Пароль": "<label class=\"fl\" for=\"aPass\">Hasło", " (мінімум 6 символів)": " (minimum 6 znaków)", "Зареєструватися": "Zarejestruj się", "Увійти": "Zaloguj się", "Вже є акаунт? <a href=\"#/login\">Увійти</a>": "Masz już konto? <a href=\"#/login\">Zaloguj się</a>", "Ще немає акаунта? <a href=\"#/register\">Створити кабінет</a>": "Nie masz jeszcze konta? <a href=\"#/register\">Załóż konto</a>", "<p class=\"hint\" style=\"margin-top:10px\">Демо: адмін admin@movielang.demo / admin123, учень olena@example.com / demo123</p>": "<p class=\"hint\" style=\"margin-top:10px\">Demo: admin admin@movielang.demo / admin123, uczeń olena@example.com / demo123</p>", "Введи коректну пошту, напр. name@gmail.com": "Wpisz poprawny e-mail, np. name@gmail.com", "Пароль має містити щонайменше 6 символів.": "Hasło musi mieć co najmniej 6 znaków.", "Вкажи своє ім'я.": "Podaj swoje imię.", "Зачекай…": "Chwileczkę…", "Кабінет створено!": "Konto utworzone!", "Вхід виконано": "Zalogowano", "Спершу увійди в акаунт": "Najpierw zaloguj się na konto", "Урок": "Lekcja", "Перший урок": "Pierwsza lekcja", "П'ять уроків": "Pięć lekcji", "Три дні навчання": "Trzy dni nauki", "Точність 90%+": "Trafność 90%+", "Два марафони": "Dwa maratony", "Марафон пройдено": "Maraton ukończony", "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Особистий кабінет</div><h2>Привіт, ": "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Moje konto</div><h2>Cześć, ", "<form class=\"form\" id=\"keyForm\" novalidate><label class=\"fl\" for=\"keyInput\">Активувати ключ<input class=\"inp\" id=\"keyInput\" placeholder=\"XXXX-XXXX-XXXX\" maxlength=\"14\" autocomplete=\"off\" style=\"font-size:15px;padding:11px 12px\"></label><button class=\"btn btn-red btn-sm\" type=\"submit\" style=\"justify-content:center\">Активувати</button><div class=\"msg small\" id=\"keyMsg\" role=\"status\"></div>": "<form class=\"form\" id=\"keyForm\" novalidate><label class=\"fl\" for=\"keyInput\">Aktywuj klucz<input class=\"inp\" id=\"keyInput\" placeholder=\"XXXX-XXXX-XXXX\" maxlength=\"14\" autocomplete=\"off\" style=\"font-size:15px;padding:11px 12px\"></label><button class=\"btn btn-red btn-sm\" type=\"submit\" style=\"justify-content:center\">Aktywuj</button><div class=\"msg small\" id=\"keyMsg\" role=\"status\"></div>", "<p class=\"hint\">Демо-ключ: HPS1-7KQ4-WZ9M</p>": "<p class=\"hint\">Klucz demo: HPS1-7KQ4-WZ9M</p>", "<a class=\"btn btn-ghost btn-sm\" href=\"#/admin\" style=\"justify-content:center\">Адмін-панель</a>": "<a class=\"btn btn-ghost btn-sm\" href=\"#/admin\" style=\"justify-content:center\">Panel admina</a>", "</b><span>уроків пройдено</span></div><div class=\"stat\"><b>": "</b><span>ukończonych lekcji</span></div><div class=\"stat\"><b>", "%</b><span>середній бал</span></div><div class=\"stat\"><b>": "%</b><span>średni wynik</span></div><div class=\"stat\"><b>", "</b><span>XP набрано</span></div><div class=\"stat\"><b>": "</b><span>zdobytych XP</span></div><div class=\"stat\"><b>", "</b><span>днів навчання</span></div></div>": "</b><span>dni nauki</span></div></div>", "<div class=\"rows\"><div class=\"box\"><h4>Мої марафони</h4>": "<div class=\"rows\"><div class=\"box\"><h4>Moje maratony</h4>", "<div class=\"empty small\">Марафонів ще немає. Активуй ключ або <a href=\"#/trial\">пройди пробний урок</a>.</div>": "<div class=\"empty small\">Nie masz jeszcze maratonów. Aktywuj klucz albo <a href=\"#/trial\">przejdź lekcję próbną</a>.</div>", "<a class=\"btn btn-ghost btn-sm\" href=\"#/catalog\" style=\"justify-self:start\">Каталог курсів</a></div>": "<a class=\"btn btn-ghost btn-sm\" href=\"#/catalog\" style=\"justify-self:start\">Katalog kursów</a></div>", "<div class=\"box\"><h4>Досягнення</h4><div class=\"ach\">": "<div class=\"box\"><h4>Osiągnięcia</h4><div class=\"ach\">", "<h4>Останні уроки</h4><div class=\"done-list\">": "<h4>Ostatnie lekcje</h4><div class=\"done-list\">", "<span class=\"muted\">Ще немає пройдених уроків</span>": "<span class=\"muted\">Brak ukończonych lekcji</span>", "Ключ має містити 12 символів.": "Klucz musi mieć 12 znaków.", "Ключ активовано! Марафон відкрито.": "Klucz aktywowany! Maraton odblokowany.", "<div class=\"page\"><div class=\"empty\">Курс не знайдено. <a href=\"#/catalog\">До каталогу</a></div></div>": "<div class=\"page\"><div class=\"empty\">Nie znaleziono kursu. <a href=\"#/catalog\">Do katalogu</a></div></div>", " уроків</span><span class=\"badge\">": " lekcji</span><span class=\"badge\">", "серіал": "serial", "фільм": "film", "<span class=\"badge\" style=\"color:var(--ok)\">доступ відкрито</span>": "<span class=\"badge\" style=\"color:var(--ok)\">dostęp odblokowany</span>", "<div class=\"row\"><a class=\"btn btn-red\" href=\"#/buy\">Купити ключ · ": "<div class=\"row\"><a class=\"btn btn-red\" href=\"#/buy\">Kup klucz · ", "<a class=\"btn btn-ghost\" href=\"#/cabinet\">Активувати ключ</a>": "<a class=\"btn btn-ghost\" href=\"#/cabinet\">Aktywuj klucz</a>", "<a class=\"btn btn-ghost\" href=\"#/register\">Створити кабінет</a>": "<a class=\"btn btn-ghost\" href=\"#/register\">Załóż konto</a>", " · безкоштовно": " · za darmo", "<div class=\"empty\" style=\"margin-top:20px\">Уроки цього марафону скоро з'являться.</div>": "<div class=\"empty\" style=\"margin-top:20px\">Lekcje tego maratonu pojawią się wkrótce.</div>", "</div><div class=\"panel\"><h3 style=\"margin-bottom:18px\">Типи завдань у курсі</h3><div class=\"task-types\">": "</div><div class=\"panel\"><h3 style=\"margin-bottom:18px\">Typy zadań w kursie</h3><div class=\"task-types\">", "</span><span class=\"tcount\">Завдання ": "</span><span class=\"tcount\">Zadanie ", " з ": " z ", "<div class=\"tscene\"><b>Сцена:</b> ": "<div class=\"tscene\"><b>Scena:</b> ", "<div><button class=\"speak\" type=\"button\" id=\"tsay\"><span class=\"play\"></span>Прослухати</button></div>": "<div><button class=\"speak\" type=\"button\" id=\"tsay\"><span class=\"play\"></span>Odsłuchaj</button></div>", "<textarea class=\"inp-s\" id=\"tfinal\" rows=\"6\" placeholder=\"My favourite scene is…\"></textarea><div class=\"row\"><button class=\"btn btn-red\" type=\"button\" id=\"tsubmit\">Зберегти відповідь</button><span class=\"hint\" id=\"wc\">0 слів</span></div>": "<textarea class=\"inp-s\" id=\"tfinal\" rows=\"6\" placeholder=\"My favourite scene is…\"></textarea><div class=\"row\"><button class=\"btn btn-red\" type=\"button\" id=\"tsubmit\">Zapisz odpowiedź</button><span class=\"hint\" id=\"wc\">0 słów</span></div>", "<div class=\"topts\"><button class=\"topt\" type=\"button\" data-s=\"1\">✓ Я повторив(ла)</button><button class=\"topt\" type=\"button\" data-s=\"0\">Пропустити</button></div>": "<div class=\"topts\"><button class=\"topt\" type=\"button\" data-s=\"1\">✓ Powtórzyłem(-am)</button><button class=\"topt\" type=\"button\" data-s=\"0\">Pomiń</button></div>", "<div class=\"tfb\" id=\"tfb\"></div><div class=\"tnav\"><span class=\"hint\">Підказки українською, завдання англійською</span><button class=\"btn btn-red\" type=\"button\" id=\"tnext\" hidden>Далі</button></div>": "<div class=\"tfb\" id=\"tfb\"></div><div class=\"tnav\"><span class=\"hint\">Wskazówki po polsku, zadania po angielsku</span><button class=\"btn btn-red\" type=\"button\" id=\"tnext\" hidden>Dalej</button></div>", " слів": " słów", "Напиши хоча б 20 слів (зараз ": "Napisz co najmniej 20 słów (teraz ", "Відповідь збережено! ": "Odpowiedź zapisana! ", "Далі": "Dalej", "Показати результат": "Pokaż wynik", "Правильно! ": "Dobrze! ", "Майже. ": "Prawie. ", "<div class=\"tres\"><span class=\"ttag\">РЕЗУЛЬТАТ</span><div class=\"big\">": "<div class=\"tres\"><span class=\"ttag\">WYNIK</span><div class=\"big\">", "</div><p class=\"lead\" style=\"text-align:center\" id=\"tresText\">Бал: ": "</div><p class=\"lead\" style=\"text-align:center\" id=\"tresText\">Wynik: ", "<div class=\"empty\">У цьому уроці ще немає завдань.</div>": "<div class=\"empty\">Ta lekcja nie ma jeszcze zadań.</div>", "<div class=\"page\"><div class=\"empty\">Урок не знайдено.</div></div>": "<div class=\"page\"><div class=\"empty\">Nie znaleziono lekcji.</div></div>", "<div class=\"page\"><div class=\"empty\">Цей урок відкривається після активації ключа. <a href=\"#/course/": "<div class=\"page\"><div class=\"empty\">Ta lekcja odblokuje się po aktywacji klucza. <a href=\"#/course/", "\">До марафону</a></div></div>": "\">Do maratonu</a></div></div>", "Марафон": "Maraton", "</a><div class=\"eyebrow\">Урок ": "</a><div class=\"eyebrow\">Lekcja ", "Бал: ": "Wynik: ", "%. Результат збережено в кабінеті.": "%. Wynik zapisany na Twoim koncie.", "%. Створи кабінет, щоб зберігати прогрес.": "%. Załóż konto, aby zapisywać postępy.", "\">Наступний урок</a>": "\">Następna lekcja</a>", "<a class=\"btn btn-red\" href=\"#/buy\">Отримати ключ доступу</a>": "<a class=\"btn btn-red\" href=\"#/buy\">Zdobądź klucz dostępu</a>", "</a><button class=\"btn btn-ghost\" type=\"button\" id=\"again\">Пройти ще раз</button>": "</a><button class=\"btn btn-ghost\" type=\"button\" id=\"again\">Przejdź jeszcze raz</button>", "<div class=\"page\"><div class=\"empty\">Пробний урок з'явиться, щойно буде створено перший курс.</div></div>": "<div class=\"page\"><div class=\"empty\">Lekcja próbna pojawi się, gdy zostanie utworzony pierwszy kurs.</div></div>", "<div class=\"page\"><div class=\"empty\">Ця сторінка доступна лише адміністратору.</div></div>": "<div class=\"page\"><div class=\"empty\">Ta strona jest dostępna tylko dla administratora.</div></div>", "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Адмін-панель</div><h2>Керування MoviLang</h2></div><div class=\"tabs\" role=\"tablist\">": "<div class=\"page\"><div class=\"sec-head\"><div class=\"eyebrow\">Panel admina</div><h2>Zarządzanie MoviLang</h2></div><div class=\"tabs\" role=\"tablist\">", "Статистика": "Statystyki", "Користувачі": "Użytkownicy", "Курси й уроки": "Kursy i lekcje", "Ключі доступу": "Klucze dostępu", "Тексти сайту": "Teksty strony", "</div><div id=\"adminBody\"><p class=\"muted\">Завантаження…</p></div></div>": "</div><div id=\"adminBody\"><p class=\"muted\">Ładowanie…</p></div></div>", "<div class=\"empty\">Помилка: ": "<div class=\"empty\">Błąd: ", "</b><span>учнів усього</span></div><div class=\"stat\"><b>": "</b><span>uczniów łącznie</span></div><div class=\"stat\"><b>", "</b><span>нових за 7 днів</span></div>": "</b><span>nowych w 7 dni</span></div>", "</b><span>активних за 7 днів</span></div><div class=\"stat\"><b>": "</b><span>aktywnych w 7 dni</span></div><div class=\"stat\"><b>", "</b><span>ключів активовано</span></div></div>": "</b><span>aktywowanych kluczy</span></div></div>", "</b><span>курсів</span></div><div class=\"stat\"><b>": "</b><span>kursów</span></div><div class=\"stat\"><b>", "</b><span>записів на курси</span></div></div>": "</b><span>zapisów na kursy</span></div></div>", "<div class=\"rows\"><div class=\"box\"><h4>Пройдені уроки за 14 днів</h4><div class=\"week\" style=\"grid-template-columns:repeat(14,1fr);height:140px\">": "<div class=\"rows\"><div class=\"box\"><h4>Ukończone lekcje w ciągu 14 dni</h4><div class=\"week\" style=\"grid-template-columns:repeat(14,1fr);height:140px\">", "</div></div><div class=\"box\"><h4>Учні за курсами</h4><div class=\"bars\">": "</div></div><div class=\"box\"><h4>Uczniowie wg kursów</h4><div class=\"bars\">", "<div><button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"resetDemo\">Скинути демо-дані</button></div>": "<div><button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"resetDemo\">Zresetuj dane demo</button></div>", "Демо-дані скинуто": "Dane demo zresetowane", "Точно скинути? Натисни ще раз": "Na pewno? Kliknij ponownie", "<span class=\"muted small\">це ви</span>": "<span class=\"muted small\">to Ty</span>", "Зробити учнем": "Zmień na ucznia", "Зробити адміном": "Nadaj rolę admina", "<p class=\"muted\" style=\"margin-bottom:14px\">Усього: ": "<p class=\"muted\" style=\"margin-bottom:14px\">Łącznie: ", "</p><div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Користувач</th><th>Роль</th><th>Реєстрація</th><th>Курсів</th><th>Уроків</th><th>Сер. бал</th><th>Активність</th><th></th></tr></thead><tbody>": "</p><div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Użytkownik</th><th>Rola</th><th>Rejestracja</th><th>Kursy</th><th>Lekcje</th><th>Śr. wynik</th><th>Aktywność</th><th></th></tr></thead><tbody>", "Роль змінено": "Rola zmieniona", "<div class=\"row\" style=\"justify-content:space-between;margin-bottom:14px\"><span class=\"muted\">Курсів: ": "<div class=\"row\" style=\"justify-content:space-between;margin-bottom:14px\"><span class=\"muted\">Kursów: ", "</span><button class=\"btn btn-red btn-sm\" type=\"button\" id=\"newCourse\">+ Новий курс</button></div>": "</span><button class=\"btn btn-red btn-sm\" type=\"button\" id=\"newCourse\">+ Nowy kurs</button></div>", "<div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Курс</th><th>Тип</th><th>Рівень</th><th>Уроків</th><th>Ціна</th><th>Статус</th><th></th></tr></thead><tbody>": "<div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Kurs</th><th>Typ</th><th>Poziom</th><th>Lekcje</th><th>Cena</th><th>Status</th><th></th></tr></thead><tbody>", "Серіал": "Serial", "Фільм": "Film", "опубліковано": "opublikowany", "чернетка": "szkic", "\">Редагувати</button></td></tr>": "\">Edytuj</button></td></tr>", "<div class=\"empty\">Курсів ще немає. <button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"importSeed\">Додати демо-курс «Гаррі Поттер»</button></div>": "<div class=\"empty\">Nie ma jeszcze kursów. <button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"importSeed\">Dodaj kurs demo „Harry Potter”</button></div>", "Демо-курс додано": "Kurs demo dodany", "<div style=\"display:grid;gap:18px\"><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"back\" style=\"justify-self:start\">← Усі курси</button>": "<div style=\"display:grid;gap:18px\"><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"back\" style=\"justify-self:start\">← Wszystkie kursy</button>", "Редагування курсу": "Edycja kursu", "Новий курс": "Nowy kurs", "<label class=\"fl\" for=\"cTitle\">Назва<input class=\"inp-s\" id=\"cTitle\" value=\"": "<label class=\"fl\" for=\"cTitle\">Tytuł<input class=\"inp-s\" id=\"cTitle\" value=\"", "<div class=\"grid3\"><label class=\"fl\" for=\"cKind\">Тип<select class=\"inp-s\" id=\"cKind\"><option value=\"film\"": "<div class=\"grid3\"><label class=\"fl\" for=\"cKind\">Typ<select class=\"inp-s\" id=\"cKind\"><option value=\"film\"", ">Фільм</option><option value=\"series\"": ">Film</option><option value=\"series\"", ">Серіал</option></select></label>": ">Serial</option></select></label>", "<label class=\"fl\" for=\"cLevel\">Рівень<input class=\"inp-s\" id=\"cLevel\" value=\"": "<label class=\"fl\" for=\"cLevel\">Poziom<input class=\"inp-s\" id=\"cLevel\" value=\"", "\"></label><label class=\"fl\" for=\"cPrice\">Ціна<input class=\"inp-s\" id=\"cPrice\" value=\"": "\"></label><label class=\"fl\" for=\"cPrice\">Cena<input class=\"inp-s\" id=\"cPrice\" value=\"", "<div class=\"grid2\"><label class=\"fl\" for=\"cPoster\">Колір постера<select class=\"inp-s\" id=\"cPoster\">": "<div class=\"grid2\"><label class=\"fl\" for=\"cPoster\">Kolor plakatu<select class=\"inp-s\" id=\"cPoster\">", "Фіолетовий": "Fioletowy", "Бордовий": "Bordowy", "Синій": "Niebieski", "Зелений": "Zielony", "Червоний": "Czerwony", "Золотий": "Złoty", "Індиго": "Indygo", "Рожевий": "Różowy", "<label class=\"fl\" for=\"cPub\">Статус<select class=\"inp-s\" id=\"cPub\"><option value=\"1\"": "<label class=\"fl\" for=\"cPub\">Status<select class=\"inp-s\" id=\"cPub\"><option value=\"1\"", ">Опубліковано</option><option value=\"0\"": ">Opublikowany</option><option value=\"0\"", ">Чернетка</option></select></label></div>": ">Szkic</option></select></label></div>", "<label class=\"fl\" for=\"cDesc\">Опис<textarea class=\"inp-s\" id=\"cDesc\">": "<label class=\"fl\" for=\"cDesc\">Opis<textarea class=\"inp-s\" id=\"cDesc\">", "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Зберегти курс</button>": "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Zapisz kurs</button>", "<button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"delC\">Видалити курс</button>": "<button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"delC\">Usuń kurs</button>", "<div class=\"panel\" style=\"display:grid;gap:14px\"><div class=\"row\" style=\"justify-content:space-between\"><h3>Уроки (": "<div class=\"panel\" style=\"display:grid;gap:14px\"><div class=\"row\" style=\"justify-content:space-between\"><h3>Lekcje (", ")</h3><button class=\"btn btn-red btn-sm\" type=\"button\" id=\"newL\">+ Новий урок</button></div>": ")</h3><button class=\"btn btn-red btn-sm\" type=\"button\" id=\"newL\">+ Nowa lekcja</button></div>", " завдань</small></span><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-l=\"": " zadań</small></span><button class=\"btn btn-ghost btn-sm\" type=\"button\" data-l=\"", "\">Редагувати</button></li>": "\">Edytuj</button></li>", "<div class=\"empty\">Додай перший урок.</div>": "<div class=\"empty\">Dodaj pierwszą lekcję.</div>", "<p class=\"muted\">Після збереження курсу можна буде додавати уроки.</p>": "<p class=\"muted\">Po zapisaniu kursu będzie można dodawać lekcje.</p>", "Вкажи назву курсу.": "Podaj tytuł kursu.", "Курс збережено": "Kurs zapisany", "Видалити разом з уроками? Натисни ще раз": "Usunąć razem z lekcjami? Kliknij ponownie", "Курс видалено": "Kurs usunięty", "\"><div class=\"row\" style=\"justify-content:space-between\"><b>Завдання ": "\"><div class=\"row\" style=\"justify-content:space-between\"><b>Zadanie ", "\">Видалити</button></div>": "\">Usuń</button></div>", "<div class=\"grid2\"><label class=\"fl\">Тип<select class=\"inp-s\" data-f=\"type\">": "<div class=\"grid2\"><label class=\"fl\">Typ<select class=\"inp-s\" data-f=\"type\">", "<label class=\"fl\">Опис сцени<input class=\"inp-s\" data-f=\"scene\" value=\"": "<label class=\"fl\">Opis sceny<input class=\"inp-s\" data-f=\"scene\" value=\"", "<label class=\"fl\">Питання / речення (пропуск позначай ____)<input class=\"inp-s\" data-f=\"q\" value=\"": "<label class=\"fl\">Pytanie / zdanie (lukę oznacz ____)<input class=\"inp-s\" data-f=\"q\" value=\"", "<div class=\"grid2\"><label class=\"fl\">Варіанти через « / »<input class=\"inp-s\" data-f=\"options\" value=\"": "<div class=\"grid2\"><label class=\"fl\">Warianty oddzielone « / »<input class=\"inp-s\" data-f=\"options\" value=\"", "<label class=\"fl\">Номер правильного варіанта (1, 2, 3…)<input class=\"inp-s\" data-f=\"answer\" type=\"number\" min=\"1\" value=\"": "<label class=\"fl\">Numer poprawnej odpowiedzi (1, 2, 3…)<input class=\"inp-s\" data-f=\"answer\" type=\"number\" min=\"1\" value=\"", "<div class=\"grid2\"><label class=\"fl\">Фраза для озвучення (необов'язково)<input class=\"inp-s\" data-f=\"say\" value=\"": "<div class=\"grid2\"><label class=\"fl\">Fraza do odsłuchu (opcjonalnie)<input class=\"inp-s\" data-f=\"say\" value=\"", "<label class=\"fl\">Пояснення після відповіді<input class=\"inp-s\" data-f=\"tip\" value=\"": "<label class=\"fl\">Wyjaśnienie po odpowiedzi<input class=\"inp-s\" data-f=\"tip\" value=\"", "<div style=\"display:grid;gap:18px\"><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"backC\" style=\"justify-self:start\">← До курсу</button>": "<div style=\"display:grid;gap:18px\"><button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"backC\" style=\"justify-self:start\">← Do kursu</button>", "Редагування уроку": "Edycja lekcji", "Новий урок": "Nowa lekcja", "<div class=\"grid3\"><label class=\"fl\" for=\"lNum\">Номер<input class=\"inp-s\" id=\"lNum\" type=\"number\" min=\"1\" value=\"": "<div class=\"grid3\"><label class=\"fl\" for=\"lNum\">Numer<input class=\"inp-s\" id=\"lNum\" type=\"number\" min=\"1\" value=\"", "\"></label><label class=\"fl\" for=\"lTitle\" style=\"grid-column:span 2\">Назва уроку<input class=\"inp-s\" id=\"lTitle\" value=\"": "\"></label><label class=\"fl\" for=\"lTitle\" style=\"grid-column:span 2\">Tytuł lekcji<input class=\"inp-s\" id=\"lTitle\" value=\"", "<div class=\"grid2\"><label class=\"fl\" for=\"lGr\">Граматика / тема<input class=\"inp-s\" id=\"lGr\" value=\"": "<div class=\"grid2\"><label class=\"fl\" for=\"lGr\">Gramatyka / temat<input class=\"inp-s\" id=\"lGr\" value=\"", "\"></label><label class=\"fl\" for=\"lScene\">Сцена (опис своїми словами)<input class=\"inp-s\" id=\"lScene\" value=\"": "\"></label><label class=\"fl\" for=\"lScene\">Scena (opis własnymi słowami)<input class=\"inp-s\" id=\"lScene\" value=\"", "<h3 style=\"margin-top:8px\">Завдання (": "<h3 style=\"margin-top:8px\">Zadanie (", "<button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"addT\" style=\"justify-self:start\">+ Додати завдання</button>": "<button class=\"btn btn-ghost btn-sm\" type=\"button\" id=\"addT\" style=\"justify-self:start\">+ Dodaj zadanie</button>", "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Зберегти урок</button>": "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Zapisz lekcję</button>", "\">Переглянути як учень</a><button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"delL\">Видалити урок</button>": "\">Zobacz jako uczeń</a><button class=\"btn btn-danger btn-sm\" type=\"button\" id=\"delL\">Usuń lekcję</button>", "Вкажи назву уроку.": "Podaj tytuł lekcji.", "У ": "W ", " завданні(ях) порожнє питання.": " zadaniu(-ach) brakuje pytania.", "Урок збережено": "Lekcja zapisana", "Точно видалити? Натисни ще раз": "Na pewno usunąć? Kliknij ponownie", "Урок видалено": "Lekcja usunięta", "<form class=\"panel form\" id=\"kForm\" novalidate style=\"margin-bottom:18px\"><h3>Згенерувати ключі</h3><div class=\"grid3\"><label class=\"fl\" for=\"kCourse\">Курс<select class=\"inp-s\" id=\"kCourse\"><option value=\"\">Усі курси (підписка)</option>": "<form class=\"panel form\" id=\"kForm\" novalidate style=\"margin-bottom:18px\"><h3>Wygeneruj klucze</h3><div class=\"grid3\"><label class=\"fl\" for=\"kCourse\">Kurs<select class=\"inp-s\" id=\"kCourse\"><option value=\"\">Wszystkie kursy (subskrypcja)</option>", "<label class=\"fl\" for=\"kN\">Кількість<input class=\"inp-s\" id=\"kN\" type=\"number\" min=\"1\" max=\"100\" value=\"5\"></label><div style=\"align-self:end\"><button class=\"btn btn-red\" type=\"submit\">Створити</button></div></div><div id=\"kNew\"></div></form>": "<label class=\"fl\" for=\"kN\">Ilość<input class=\"inp-s\" id=\"kN\" type=\"number\" min=\"1\" max=\"100\" value=\"5\"></label><div style=\"align-self:end\"><button class=\"btn btn-red\" type=\"submit\">Utwórz</button></div></div><div id=\"kNew\"></div></form>", "<div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Ключ</th><th>Курс</th><th>Створено</th><th>Статус</th><th></th></tr></thead><tbody>": "<div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>Klucz</th><th>Kurs</th><th>Utworzono</th><th>Status</th><th></th></tr></thead><tbody>", "Усі курси": "Wszystkie kursy", "<span class=\"pill ok\">активовано</span><br><span class=\"muted small\">": "<span class=\"pill ok\">aktywowany</span><br><span class=\"muted small\">", "<span class=\"pill warn\">вільний</span>": "<span class=\"pill warn\">wolny</span>", "\">Копіювати</button> <button class=\"btn btn-danger btn-sm\" type=\"button\" data-kdel=\"": "\">Kopiuj</button> <button class=\"btn btn-danger btn-sm\" type=\"button\" data-kdel=\"", "\">Видалити</button>": "\">Usuń</button>", "Створено ключів: ": "Utworzono kluczy: ", "<p class=\"muted small\" style=\"margin-top:10px\">Нові ключі:</p><pre style=\"font-family:var(--f-mono);color:var(--neon);white-space:pre-wrap;user-select:all\">": "<p class=\"muted small\" style=\"margin-top:10px\">Nowe klucze:</p><pre style=\"font-family:var(--f-mono);color:var(--neon);white-space:pre-wrap;user-select:all\">", "Скопійовано: ": "Skopiowano: ", "Ключ: ": "Klucz: ", "Точно?": "Na pewno?", "Ключ видалено": "Klucz usunięty", "Надзаголовок головної": "Nadtytuł strony głównej", "Заголовок, слово 1": "Nagłówek, słowo 1", "Заголовок, слово 2": "Nagłówek, słowo 2", "Заголовок, слово 3": "Nagłówek, słowo 3", "Опис під заголовком": "Opis pod nagłówkiem", "Тариф 1: назва": "Pakiet 1: nazwa", "Тариф 1: ціна": "Pakiet 1: cena", "Тариф 1: пункти (кожен з нового рядка)": "Pakiet 1: punkty (każdy w nowej linii)", "Тариф 2: назва": "Pakiet 2: nazwa", "Тариф 2: ціна": "Pakiet 2: cena", "Тариф 2: пункти": "Pakiet 2: punkty", "Тариф 3: назва": "Pakiet 3: nazwa", "Тариф 3: ціна": "Pakiet 3: cena", "Тариф 3: пункти": "Pakiet 3: punkty", "Як купити ключ (текст на сторінці покупки)": "Jak kupić klucz (tekst na stronie zakupu)", "FAQ: кожен рядок «Питання|Відповідь»": "FAQ: każda linia „Pytanie|Odpowiedź”", "<form class=\"panel form\" id=\"sForm\" novalidate><h3>Тексти на сайті</h3><p class=\"muted small\">Зміни одразу з'являться на головній, у тарифах і FAQ.</p>": "<form class=\"panel form\" id=\"sForm\" novalidate><h3>Teksty na stronie</h3><p class=\"muted small\">Zmiany od razu pojawią się na stronie głównej, w cenniku i FAQ.</p>", "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Зберегти зміни</button><a class=\"btn btn-ghost btn-sm\" href=\"#/\">Переглянути сайт</a></div></form>": "<div class=\"row\"><button class=\"btn btn-red\" type=\"submit\">Zapisz zmiany</button><a class=\"btn btn-ghost btn-sm\" href=\"#/\">Zobacz stronę</a></div></form>", "Тексти сайту збережено": "Teksty strony zapisane", "<div class=\"page\"><div class=\"empty\">Сторінку не знайдено. <a href=\"#/\">На головну</a></div></div>": "<div class=\"page\"><div class=\"empty\">Nie znaleziono strony. <a href=\"#/\">Na stronę główną</a></div></div>", "<div class=\"page\"><div class=\"empty\">Помилка: ": "<div class=\"page\"><div class=\"empty\">Błąd: ", "<div class=\"page\"><p class=\"muted\">Завантаження…</p></div>": "<div class=\"page\"><p class=\"muted\">Ładowanie…</p></div>", "Озвучення недоступне в цьому браузері": "Odsłuch niedostępny w tej przeglądarce"};
var I18N_EN = {"Zadania": "Tasks", "%. Pierwszy wynik zostaje, nowy pokazujemy w nawiasie.": "%. Your first score stays; the new one is shown in brackets.", "%. Wynik zapisany na Twoim koncie.": "%. Saved to your account.", "%. Załóż konto, aby zapisywać postępy.": "%. Create an account to save your progress.", " (minimum 6 znaków)": " (at least 6 characters)", "0 słów": "0 words", "15 min": "15 min", "6 typów": "6 types", "Kup klucz · ": "Buy a key · ", "Kup klucz": "Buy a key", "Do maratonu": "Back to the marathon", "Następna lekcja": "Next lesson", "Admin: wył.": "Admin: off", "Admin: wł.": "Admin: on", "Aktywuj go na swoim koncie.": "Activate it in your account.", "Aktywuj klucz": "Activate a key", "Aktywujesz": "You activate it", "Aktywuj": "Activate", "Brak ukończonych lekcji": "No lessons completed yet", "Brzmi dobrze": "Sounds good", "Błąd logowania: ": "Login error: ", "Błąd: ": "Error: ", "Błędów: ": "Mistakes: ", "Cennik": "Pricing", "Chwileczkę…": "One moment…", "Ciemny motyw": "Dark theme", "Cześć, ": "Hi, ", "Dalej": "Next", "Darmowa lekcja próbna": "Free trial lesson", "Demo: admin admin@movielang.demo / admin123, uczeń olena@example.com / demo123": "Demo: admin admin@movielang.demo / admin123, student olena@example.com / demo123", "Do katalogu": "Back to catalogue", "Dobry start! Pełny maraton pomoże to utrwalić.": "Good start! The full marathon will help you lock it in.", "Dobrze! ": "Correct! ", "Dwa maratony": "Two marathons", "E-mail niepotwierdzony. Otwórz wiadomość od Supabase, kliknij link, a potem się zaloguj.": "Email not confirmed. Open the email we sent, click the link, then log in.", "E-mail potwierdzony! Teraz się zaloguj.": "Email confirmed! Now log in.", "E-mail potwierdzony! Witamy w MoviLang.": "Email confirmed! Welcome to MoviLang.", "SERIAL": "SERIES", "FILM": "FILM", "Fałsz": "False", "Filmy i seriale": "Films & series", "Hasło musi mieć co najmniej 6 znaków.": "The password must have at least 6 characters.", "Hasło": "Password", "Imię": "Name", "Jak to działa": "How it works", "Jak zdobyć klucz dostępu": "How to get an access key", "Jasny motyw": "Light theme", "lekcji czeka na Ciebie:": "lessons are waiting for you:", "lekcji, projekt końcowy i certyfikat": "lessons, a final project and a certificate", "Jeszcze raz": "Again", "Jeszcze": "Another", "Katalog kursów": "Course catalogue", "Katalog": "Catalogue", "Klikaj słowa w odpowiedniej kolejności…": "Tap the words in the right order…", "Klucz aktywowany! Maraton odblokowany.": "Key activated! The marathon is unlocked.", "Klucz demo: ": "Demo key: ", "Klucz musi mieć 12 znaków.": "The key must have 12 characters.", "Konto utworzone! Sprawdź skrzynkę (i folder „Spam”), kliknij link z wiadomości, a potem się zaloguj.": "Account created! Check your inbox (and the spam folder), click the link in the email, then log in.", "Konto utworzone!": "Account created!", "Konto": "Account", "Kupujesz klucz": "You buy a key", "Lekcja próbna pojawi się, gdy zostanie utworzony pierwszy kurs.": "The trial lesson will appear once the first course is created.", "Lekcja próbna": "Trial lesson", "Lekcje oparte na scenach z filmu.": "Lessons built on scenes from the film.", "Lekcje tego maratonu pojawią się wkrótce.": "Lessons for this marathon are coming soon.", "Link jest nieważny lub wygasł. Zaloguj się lub zarejestruj ponownie.": "The link is invalid or expired. Log in or sign up again.", "Logowanie": "Log in", "Maraton ukończony": "Marathon completed", "Maraton": "Marathon", "Masz już klucz?": "Already have a key?", "Masz już konto? ": "Already have an account? ", "Masz zadania bez odpowiedzi": "Some tasks are still unanswered", "Moje konto": "My account", "Moje maratony": "My marathons", "Mów po angielsku…": "Speak now…", "NAJPOPULARNIEJSZY": "MOST POPULAR", "Na razie brak kursów. Administrator może je dodać w panelu admina.": "No courses yet.", "Na stronę główną": "Go to the home page", "Naciśnij i mów": "Press and speak", "Najpierw zaloguj się na konto": "Please log in first", "Napisz co najmniej ": "Write at least ", "Nic nie usłyszano. Spróbuj ponownie.": "Nothing was heard. Try again.", "Nie masz jeszcze konta? ": "No account yet? ", "Nie masz jeszcze maratonów. Aktywuj klucz albo ": "No marathons yet. Activate a key or ", "Nie udało się rozpoznać. Spróbuj ponownie.": "Couldn't recognise that. Try again.", "Nie znaleziono kursu. ": "Course not found. ", "Nie znaleziono lekcji.": "Lesson not found.", "Nie znaleziono strony. ": "Page not found. ", "Nie znaleziono takiego klucza. Sprawdź litery O i 0, I i 1.": "Key not found. Check the letters O and 0, I and 1.", "Nieprawidłowy e-mail lub hasło": "Wrong email or password", "Nowe konto": "New account", "Od biletu do pierwszej rozmowy": "From ticket to your first conversation", "Odpowiedź już udzielona. Aby ją zmienić, przejdź lekcję ponownie.": "Already answered. To change it, take the lesson again.", "Odpowiedź zapisana! ": "Answer saved! ", "Odpowiedź: ": "Answer: ", "Odsłuch niedostępny w tej przeglądarce": "Audio isn't available in this browser", "Odsłuchaj": "Listen", "Osiągnięcia": "Achievements", "Ostatnie lekcje": "Recent lessons", "Otwierasz maraton": "You open the marathon", "Pierwsza lekcja": "First lesson", "Pisz po angielsku…": "Write in the language you're learning…", "Pięć lekcji": "Five lessons", "Podaj swoje imię.": "Enter your name.", "Pokaż wynik": "Show result", "Pomiń": "Skip", "Ponowna próba: ": "Retake: ", "Poprawnie: ": "Correct: ", "Porównaj z wzorem (przycisk „Odsłuchaj”) i oceń się.": "Compare with the model (Listen button) and rate yourself.", "Posłuchaj i powtórz na głos": "Listen and repeat out loud", "Posłuchaj i wybierz odpowiedź": "Listen and choose the answer", "Powiedziałem(-am) to na głos": "I said it out loud", "Połącz angielskie słowa z tłumaczeniem": "Match the words with their meanings", "Prawda czy fałsz?": "True or false?", "Prawda": "True", "Prawie! Spróbuj jeszcze raz albo zalicz.": "Almost! Try again or accept it.", "Prawie. ": "Almost. ", "Przejdź do konta": "Go to my account", "Przejdź jeszcze raz": "Take it again", "Pytania i odpowiedzi": "Questions & answers", "Pytanie o fabułę": "Plot question", "Rejestracja": "Sign up", "Scena:": "Scene:", "Sprawdź": "Check", "Spróbuj jeszcze raz, mów wyraźniej.": "Try again and speak more clearly.", "Statystyki i punkty na koncie.": "Stats and points in your account.", "Strona główna": "Home", "Słucham…": "Listening…", "Słówka, audio, napisy, gramatyka, mówienie.": "Vocabulary, audio, subtitles, grammar, speaking.", "Ta lekcja nie ma jeszcze zadań.": "This lesson has no tasks yet.", "Ta lekcja odblokuje się po aktywacji klucza. ": "This lesson unlocks after you activate a key. ", "Trafność 90%+": "Accuracy 90%+", "Trzy dni nauki": "Three days of learning", "Twoja odpowiedź": "Your answer", "Twoja przeglądarka nie obsługuje mikrofonu. Powtórz na głos i kliknij „Pomiń”.": "Your browser doesn't support the microphone. Say it out loud and press Skip.", "Typy zadań w kursie": "Task types in this course", "Uzupełnij lukę w napisach": "Fill the gap in the subtitles", "Ułóż zdanie z podanych słów": "Build the sentence from the words", "Użytkownik z tym adresem e-mail już istnieje": "A user with this email already exists", "WKRÓTCE": "SOON", "WYNIK": "RESULT", "Widzisz postępy": "You see your progress", "Widzisz stronę jak uczeń": "You see the site as a student", "Witaj ponownie!": "Welcome back!", "Wpisujesz kod na swoim koncie.": "You enter the code in your account.", "Wpisz brakujące słowo po angielsku": "Type the missing word", "Wpisz poprawny e-mail, np. name@gmail.com": "Enter a valid email, e.g. name@gmail.com", "Wybierasz film, pakiet lub subskrypcję.": "Pick a film, a bundle or a subscription.", "Wybierz poprawną formę": "Choose the correct form", "Wybierz swój bilet": "Choose your ticket", "Wybierz właściwe słowo": "Choose the right word", "Wyczyść": "Clear", "Wykonujesz zadania": "You do the tasks", "Wylogowano": "Logged out", "Wyloguj": "Log out", "Wynik: ": "Score: ", "Zadania po angielsku · wskazówki": "Tasks in the target language · hints", "Zadanie końcowe": "Final task", "Zakup klucza": "Buy a key", "Zalicz tę próbę": "Accept this attempt", "Zaliczono: ": "Accepted: ", "Zalogowano": "Logged in", "Zaloguj się na konto": "Log in to your account", "Zaloguj się": "Log in", "Zapisz odpowiedź": "Save answer", "Zarejestruj się": "Sign up", "Zatrzymaj": "Stop", "Załóż konto": "Create account", "Załóż swoje konto": "Create your account", "Zdobądź klucz dostępu": "Get an access key", "Zezwól przeglądarce na dostęp do mikrofonu.": "Allow microphone access in your browser.", "aktywowany": "activated", "dni nauki": "days of learning", "dostęp odblokowany": "access unlocked", "dziennie": "per day", "jednorazowo · dostęp na 12 miesięcy": "one-off · 12 months of access", "kursów": "courses", "maratonów": "marathons", "przejdź lekcję próbną": "try the trial lesson", "słów": "words", "ukończonych lekcji": "lessons completed", "zadań": "tasks", "zdobytych XP": "XP earned", " · za darmo": " · free", "Ładowanie…": "Loading…", "Świetna wymowa!": "Great pronunciation!", "Świetnie! Jesteś gotowy na cały maraton.": "Great! You're ready for the full marathon.", "średni wynik": "average score", "Wskazówki po polsku, zadania po angielsku": "Hints in your language, tasks in the target language", "Serial": "Series", "serial": "series", "film": "film", "lekcji": "lessons", "Lekcja": "Lesson", "Zadanie ": "Task ", "Film": "Film", "Cześć,": "Hi,", "Wynik:": "Score:", "Błąd:": "Error:", "min": "min", "z": "of", "E-mail": "Email", "Statystyki": "Statistics", "Poziom": "Level", "Lekcje": "Lessons", "← Do kursu": "← Back to course", "← Wszystkie kursy": "← All courses", "✓ Powtórzyłem(-am)": "✓ I repeated it", "Pełny kurs: 16 lekcji B1–B2": "Full course: 16 lessons B1–B2", "Nie ma jeszcze kursów.": "No courses yet.", "Ten klucz został już aktywowany.": "This key has already been activated.", "Napisz co najmniej 20 słów (teraz": "Write at least 20 words (now", "Masz już konto?": "Already have an account?", "Nie masz jeszcze konta?": "No account yet?", "Kup klucz ·": "Buy a key ·", "Nie znaleziono kursu.": "Course not found.", "Nie znaleziono strony.": "Page not found.", "Nieprawidłowy e-mail lub hasło.": "Wrong email or password.", "Nie masz jeszcze maratonów. Aktywuj klucz albo": "No marathons yet. Activate a key or", "Klucz": "Key", "Kurs": "Course", "Opis": "Description", "Panel admina": "Admin panel", "Tryb administratora": "Admin mode", "Wszystkie kursy": "All courses", "Wszystkie kursy (subskrypcja)": "All courses (subscription)", "Użytkownicy": "Users", "Kursy": "Courses", "Połącz słowa z tłumaczeniem": "Match the words with their meanings", "Wpisz brakujące słowo": "Type the missing word", "Pisz w języku, którego się uczysz…": "Write in the language you're learning…", "Mów…": "Speak now…", "Język nauki": "Language you learn", "Język zadań i wyjaśnień": "Language of tasks & explanations", "Wybierz języki": "Choose your languages", "Zapisz": "Save", "Uczysz się:": "You learn:", "Ta lekcja nie jest jeszcze dostępna w wybranym języku. Wkrótce!": "This lesson isn't available in the chosen language yet. Coming soon!", "Uczę się": "I learn", "Wskazówki": "Hints", "angielski": "English", "polski": "Polish", "ukraiński": "Ukrainian", "Zmień": "Change", "Wkrótce w tym języku": "Coming soon in this language"};
I18N_PL['Прочитай речення вголос'] = 'Przeczytaj zdanie na głos'; I18N_PL['Прочитай і обери відповідь'] = 'Przeczytaj i wybierz odpowiedź'; I18N_PL['Послухай свій запис і оціни себе.'] = 'Odsłuchaj swoje nagranie i oceń się.';
I18N_EN['Прочитай речення вголос'] = 'Read the sentence aloud'; I18N_EN['Прочитай і обери відповідь'] = 'Read and choose the answer'; I18N_EN['Послухай свій запис і оціни себе.'] = 'Listen to your recording and rate yourself.'; I18N_EN['Przeczytaj zdanie na głos'] = 'Read the sentence aloud'; I18N_EN['Przeczytaj i wybierz odpowiedź'] = 'Read and choose the answer'; I18N_EN['Odsłuchaj swoje nagranie i oceń się.'] = 'Listen to your recording and rate yourself.';
var LANGS = ['en','pl','uk'], LANG = 'uk', TARGET = 'en', LANG_SET = false;
var NAV_L = (navigator.language || '').slice(0, 2);
try { LANG = localStorage.getItem('ml_lang') || (NAV_L === 'pl' ? 'pl' : NAV_L === 'uk' ? 'uk' : NAV_L === 'en' ? 'en' : 'uk'); TARGET = localStorage.getItem('ml_target') || 'en'; LANG_SET = !!localStorage.getItem('ml_target'); } catch (e) {}
if (LANGS.indexOf(LANG) < 0) LANG = 'uk'; if (LANGS.indexOf(TARGET) < 0) TARGET = 'en';
var SPEECH = {en:'en-GB', pl:'pl-PL', uk:'uk-UA'}, FLAG = {en:'EN', pl:'PL', uk:'UA'};
var T_CACHE = {};
function enSeg(p) { if (I18N_EN[p] != null) return I18N_EN[p]; return p.split(/(<[^>]+>)/).map(function (seg) { if (!seg || seg.charAt(0) === '<') return seg; var m = seg.match(/^(\s*)([\s\S]*?)(\s*)$/); var k = m[2], q = k.lastIndexOf('">'); if (I18N_EN[k] != null) return m[1] + I18N_EN[k] + m[3]; if (q > -1 && I18N_EN[k.slice(q + 2)] != null) return m[1] + k.slice(0, q + 2) + I18N_EN[k.slice(q + 2)] + m[3]; return seg; }).join(''); }
function t(s) {
  if (LANG === 'pl') return I18N_PL[s] != null ? I18N_PL[s] : s;
  if (LANG === 'en') { if (T_CACHE[s] != null) return T_CACHE[s]; var p = I18N_PL[s]; return (T_CACHE[s] = p == null ? s : enSeg(p)); }
  return s;
}
function langName(l) { return t({en:'англійська', pl:'польська', uk:'українська'}[l]); }
function setLang(l) { LANG = l; try { localStorage.setItem('ml_lang', l); } catch (e) {} applyStatic(); renderNav(); route(); }
function setLangs(target, sup) { TARGET = target; LANG = sup; LANG_SET = true; try { localStorage.setItem('ml_target', target); localStorage.setItem('ml_lang', sup); } catch (e) {} applyStatic(); renderNav(); route(); var af = window.ML_AFTER_LANG; if (af) { window.ML_AFTER_LANG = null; setTimeout(af, 700); } }
function lGram(l) { var v = l.variants; if (TARGET === 'en' && v && v['grammar_' + LANG]) return v['grammar_' + LANG]; return (TARGET !== 'en' && v && (v[TARGET + '_grammar_' + LANG] || v[TARGET + '_grammar'])) || l.grammar; }
var CAB_T = null, LAST_TIMES = null;
function tx(o) { return o[LANG] || o.uk; }
function mbox(html) { var old = document.getElementById('mBox'); if (old) old.remove(); var w = document.createElement('div'); w.id = 'mBox'; w.className = 'lmodal'; w.innerHTML = '<div class="lbox" role="dialog" aria-modal="true">' + html + '</div>'; w.onclick = function (e) { if (e.target === w) w.remove(); }; document.body.appendChild(w); var hc = function () { w.remove(); window.removeEventListener('hashchange', hc); }; window.addEventListener('hashchange', hc); setTimeout(function () { sheetDrag(w); }, 0); return w; }

/* ---- блокування прокрутки фону, поки відкрита будь-яка модалка/шторка ---- */
(function () {
  var locked = false, y = 0, B = document.body;
  function sync() {
    var open = !!document.querySelector('.lmodal, .eco-modal, .kr-ob');
    if (open === locked) return; locked = open;
    if (open) { y = window.scrollY; B.style.position = 'fixed'; B.style.top = -y + 'px'; B.style.left = '0'; B.style.right = '0'; B.style.width = '100%'; document.documentElement.classList.add('ml-lock'); }
    else { B.style.position = ''; B.style.top = ''; B.style.left = ''; B.style.right = ''; B.style.width = ''; document.documentElement.classList.remove('ml-lock'); window.scrollTo(0, y); }
  }
  new MutationObserver(sync).observe(B, {childList:true});
})();
/* ---- шторка знизу на телефоні: свайп униз закриває (як у меню) ---- */
function sheetDrag(w) {
  if (!w || !w.isConnected || w.classList.contains('msheetw') || !window.matchMedia('(max-width:640px)').matches) return;
  var box = w.querySelector('.lbox'); if (!box) return;
  w.classList.add('lsheet'); if (!box.querySelector('.ls-grip')) box.insertAdjacentHTML('afterbegin', '<div class="ls-grip" aria-hidden="true"></div>');
  var d = null, pos = 0;
  function set(y, anim) { pos = y; box.style.transition = anim ? 'transform .32s cubic-bezier(.22,1,.36,1)' : 'none'; box.style.transform = y ? 'translate3d(0,' + y + 'px,0)' : ''; w.style.backgroundColor = 'rgba(0,0,0,' + (0.55 * Math.max(0, 1 - y / (box.offsetHeight || 400))).toFixed(3) + ')'; }
  function close() { set(box.offsetHeight + 40, true); w.style.transition = 'opacity .3s'; w.style.opacity = '0'; setTimeout(function () { w.remove(); }, 300); }
  box.addEventListener('touchstart', function (e) { if (box.scrollTop > 0 && !e.target.closest('.ls-grip')) { d = null; return; } d = {y0:e.touches[0].clientY, s:[{y:e.touches[0].clientY, t:performance.now()}], dec:false}; }, {passive:true});
  box.addEventListener('touchmove', function (e) {
    if (!d) return; var y = e.touches[0].clientY, dy = y - d.y0;
    if (!d.dec) { if (Math.abs(dy) < 5) return; d.dec = true; if (dy < 0) { d = null; return; } }
    if (e.cancelable) e.preventDefault();
    set(Math.max(0, dy), false); d.s.push({y:y, t:performance.now()}); if (d.s.length > 5) d.s.shift();
  }, {passive:false});
  function end() { if (!d) return; var x = d; d = null; if (!x.dec) return; var a = x.s[0], z = x.s[x.s.length - 1], v = (z.t - a.t) > 0 ? (z.y - a.y) / (z.t - a.t) : 0;
    if (v > 0.5 || pos > Math.min(160, box.offsetHeight * 0.35)) close(); else set(0, true); }
  box.addEventListener('touchend', end); box.addEventListener('touchcancel', end);
  w.onclick = function (e) { if (e.target === w) close(); };
}
function pickTargetModal(title, exclude, cb) {
  var opts = LANGS.filter(function (l) { return (exclude || []).indexOf(l) < 0; });
  var w = mbox('<h3>' + esc(title) + '</h3><div class="lrow" style="margin-top:14px">' + opts.map(function (l) { return '<button type="button" class="lopt" data-pk="' + l + '"><b>' + FLAG[l] + '</b><span>' + esc(langName(l)) + '</span></button>'; }).join('') + '</div>');
  w.querySelectorAll('[data-pk]').forEach(function (b) { b.onclick = function () { w.remove(); cb(b.dataset.pk); }; });
}
function removeLangFlow(c, tg, langsOfCourse, lessonIds) {
  var name = esc(tr(c, 'title')), ln = esc(langName(tg));
  if (langsOfCourse.length > 1) {
    var w = mbox('<h3>' + tx({uk:'Точно видалити результати?', pl:'Na pewno usunąć wyniki?', en:'Delete your results?'}) + '</h3><p class="muted">' + tx({uk:'Мова «' + ln + '» у марафоні «' + name + '». Ти вже почав(-ла), а кожен урок наближає до мети. Ми в тебе віримо, ще кілька сцен, і буде результат! 💪', pl:'Język „' + ln + '” w maratonie „' + name + '”. Już zacząłeś(-ęłaś), a każda lekcja przybliża cię do celu. Wierzymy w ciebie, jeszcze kilka scen i będzie efekt! 💪', en:'“' + ln + '” in “' + name + '”. You\'ve already started, and every lesson gets you closer. We believe in you: a few more scenes and you\'ll see results! 💪'}) + '</p><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px"><button class="btn btn-ghost btn-sm" type="button" id="mDel">' + tx({uk:'Так, видалити', pl:'Tak, usuń', en:'Yes, delete'}) + '</button><button class="btn btn-red" type="button" id="mStay">' + tx({uk:'Залишаюсь і вчуся', pl:'Zostaję i się uczę', en:'I\'ll keep learning'}) + '</button></div>');
    w.querySelector('#mStay').onclick = function () { w.remove(); toast(tx({uk:'Так тримати! 🎬', pl:'Tak trzymaj! 🎬', en:'That\'s the spirit! 🎬'})); };
    w.querySelector('#mDel').onclick = function () { API.removeLang(c.id, tg).then(function () { w.remove(); toast(tx({uk:'Результати видалено', pl:'Wyniki usunięte', en:'Results deleted'})); route(); }).catch(function (e) { toast(e.message, 'err'); }); };
    return;
  }
  var w1 = mbox('<h3>' + tx({uk:'Цю мову не можна анулювати', pl:'Tego języka nie można anulować', en:'This language can\'t be removed'}) + '</h3><p class="muted">' + tx({uk:'У марафоні має бути розпочата хоча б одна мова. Можна лише видалити весь марафон «' + name + '» з кабінету.', pl:'W maratonie musi być rozpoczęty co najmniej jeden język. Możesz tylko usunąć cały maraton „' + name + '” z konta.', en:'A marathon needs at least one started language. You can only remove the whole marathon “' + name + '” from your account.'}) + '</p><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px"><button class="btn btn-red" type="button" id="mKeep">' + tx({uk:'Залишити', pl:'Zostaw', en:'Keep it'}) + '</button><button class="btn btn-ghost btn-sm" type="button" id="mNext">' + tx({uk:'Видалити весь марафон', pl:'Usuń cały maraton', en:'Remove the whole marathon'}) + '</button></div>');
  w1.querySelector('#mKeep').onclick = function () { w1.remove(); };
  w1.querySelector('#mNext').onclick = function () {
    var w2 = mbox('<h3>' + tx({uk:'Ти впевнений(-а)?', pl:'Jesteś pewien(-na)?', en:'Are you sure?'}) + '</h3><p class="muted">' + tx({uk:'Марафон зникне з кабінету разом з усіма результатами і доступом. Це не можна скасувати.', pl:'Maraton zniknie z konta razem ze wszystkimi wynikami i dostępem. Tego nie można cofnąć.', en:'The marathon will disappear from your account with all results and access. This can\'t be undone.'}) + '</p><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px"><button class="btn btn-red" type="button" id="mKeep2">' + tx({uk:'Ні, залишити', pl:'Nie, zostaw', en:'No, keep it'}) + '</button><button class="btn btn-ghost btn-sm" type="button" id="mNext2">' + tx({uk:'Так, далі', pl:'Tak, dalej', en:'Yes, continue'}) + '</button></div>');
    w2.querySelector('#mKeep2').onclick = function () { w2.remove(); };
    w2.querySelector('#mNext2').onclick = function () {
      var phrase = tx({uk:'так, хочу', pl:'tak, chcę', en:'yes, I want'});
      var w3 = mbox('<h3>' + tx({uk:'Останній крок', pl:'Ostatni krok', en:'Last step'}) + '</h3><p class="muted">' + tx({uk:'Щоб підтвердити, введи:', pl:'Aby potwierdzić, wpisz:', en:'To confirm, type:'}) + ' <b>' + esc(phrase) + '</b></p><input class="inp-s" id="mPhrase" autocomplete="off" style="width:100%;margin-top:10px"><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px"><button class="btn btn-ghost btn-sm" type="button" id="mCancel">' + tx({uk:'Скасувати', pl:'Anuluj', en:'Cancel'}) + '</button><button class="btn btn-danger btn-sm" type="button" id="mFinal" disabled>' + tx({uk:'Видалити марафон', pl:'Usuń maraton', en:'Remove marathon'}) + '</button></div>');
      var inp = w3.querySelector('#mPhrase'), fb = w3.querySelector('#mFinal'); inp.focus();
      var normP = function (s) { return s.toLowerCase().replace(/[^\p{L}\s]/gu, '').replace(/\s+/g, ' ').trim(); };
      inp.oninput = function () { fb.disabled = normP(inp.value) !== normP(phrase); };
      w3.querySelector('#mCancel').onclick = function () { w3.remove(); };
      fb.onclick = function () { API.removeCourse(c.id, langsOfCourse).then(function () { w3.remove(); toast(tx({uk:'Марафон видалено з кабінету', pl:'Maraton usunięty z konta', en:'Marathon removed'})); route(); }).catch(function (e) { toast(e.message, 'err'); }); };
    };
  };
}
function lessonTasks(l) { if (TARGET === 'en') return l.tasks || []; var v = l.variants && l.variants[TARGET]; return v && v.length ? v : null; }
function langModal(first) {
  var old = document.getElementById('langModal'); if (old) old.remove();
  var tg = TARGET, sp = LANG, w = document.createElement('div'); w.id = 'langModal'; w.className = 'lmodal';
  function opts(cur, attr) { return LANGS.map(function (l) { return '<button type="button" class="lopt' + (l === cur ? ' on' : '') + '" data-' + attr + '="' + l + '"><b>' + FLAG[l] + '</b><span>' + esc(langName(l)) + '</span></button>'; }).join(''); }
  function draw() { w.innerHTML = '<div class="lbox" role="dialog" aria-modal="true"><h3>' + t('Обери мови') + '</h3><div class="llabel">🎬 ' + t('Мова навчання') + '</div><div class="lrow">' + opts(tg, 'lt') + '</div><div class="llabel">💬 ' + t('Мова завдань і пояснень') + '</div><div class="lrow">' + opts(sp, 'ls') + '</div><div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn btn-red" type="button" id="lSave">' + t('Зберегти') + '</button></div></div>';
    w.querySelectorAll('[data-lt]').forEach(function (b) { b.onclick = function () { tg = b.dataset.lt; draw(); }; });
    w.querySelectorAll('[data-ls]').forEach(function (b) { b.onclick = function () { sp = b.dataset.ls; draw(); }; });
    w.querySelector('#lSave').onclick = function () { w.remove(); setLangs(tg, sp); }; }
  draw(); w.onclick = function (e) { if (e.target === w && !first) w.remove(); };
  document.body.appendChild(w);
}
var THEME = 'dark';
try { THEME = localStorage.getItem('ml_theme') || 'dark'; } catch (e) {}
/* урок завжди темний: картка й ігри намальовані під темне тло */
function applyTheme() { document.documentElement.setAttribute('data-theme', /^#\/lesson\//.test(location.hash) ? 'dark' : THEME); }
function toggleTheme() { THEME = THEME === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('ml_theme', THEME); } catch (e) {} applyTheme(); renderNav(); }
applyTheme();
function legalLinks() { var f = document.querySelector('footer'), o = document.getElementById('legalLinks'); if (!f) return; var h = '<span id="legalLinks" class="legal"><a href="/privacy.html">' + tx({uk:'Політика приватності', pl:'Polityka prywatności', en:'Privacy'}) + '</a> · <a href="/terms.html">' + tx({uk:'Умови', pl:'Regulamin', en:'Terms'}) + '</a> · <a href="/blog/">Blog</a> · <a href="#/support">' + tx({uk:'Допомога', pl:'Pomoc', en:'Help'}) + '</a> · <a href="#/gift">' + tx({uk:'Подарувати курс', pl:'Podaruj kurs', en:'Gift a course'}) + '</a></span>'; if (o) o.outerHTML = h; else f.insertAdjacentHTML('beforeend', h); }
function applyStatic() {
  if (document.getElementById('legalLinks')) legalLinks();
  document.documentElement.lang = LANG; document.documentElement.setAttribute('data-target', TARGET);
  var sl = tx({uk:'МОВИ ЧЕРЕЗ КІНО', pl:'JĘZYKI PRZEZ KINO', en:'LANGUAGES THROUGH CINEMA'}); var lg = document.querySelector('.logo small'); if (lg) lg.textContent = sl; var fs = document.getElementById('footSlogan'); if (fs) fs.textContent = '© 2026 MoviLang · ' + sl.charAt(0) + sl.slice(1).toLowerCase();
  var d = document.getElementById('discl'); if (d) d.textContent = LANG === 'pl' ? 'Tytuły filmów i seriali służą do opisu treści kursów; projekt nie jest powiązany z właścicielami praw.' : LANG === 'en' ? 'Film and series titles describe the content of the courses; the project is not affiliated with the rights holders.' : "Назви фільмів і серіалів використано для опису змісту курсів; проєкт не пов'язаний із правовласниками.";
  var b = document.getElementById('demoBar'); if (b) b.textContent = LANG === 'pl' ? 'Tryb demo: dane zapisują się tylko w tej przeglądarce. Admin: admin@movielang.demo / admin123' : 'Демо-режим: дані зберігаються лише в цьому браузері. Адмін: admin@movielang.demo / admin123';
}
function tr(o, k) { if (!o) return ''; if (LANG === 'pl' && o[k + '_pl']) return o[k + '_pl']; if (LANG === 'en') return o[k + '_en'] || o[k + '_pl'] || o[k]; return o[k]; }

/* ================= custom theme (admin) ================= */
var THEME_GROUPS = [
  ['Тло', [['page-bg','Фон сторінки'],['nav-bg','Фон меню (верхня панель)'],['card-bg','Фон карток і секцій'],['panel-bg','Фон елементів у картках'],['input-bg','Фон полів вводу']]],
  ['Текст', [['text','Основний текст'],['heading','Заголовки'],['text-2','Додатковий текст (описи)'],['text-3','Приглушений текст (підказки)'],['link','Посилання'],['footer-text','Текст у футері']]],
  ['Головний екран', [['eyebrow','Надзаголовок'],['eyebrow-dot','Крапка перед надзаголовком'],['hero-1','Заголовок: слово 1'],['hero-2','Заголовок: слово 2'],['hero-3','Заголовок: слово 3']]],
  ['Логотип і значки', [['logo-bg','Рамка логотипа ML'],['logo-inner','Фон усередині логотипа'],['logo-text','Літери ML'],['avatar-bg','Кружок з ініціалом'],['avatar-text','Ініціал у кружку'],['toggle-bg','Активна кнопка UA/PL: фон'],['toggle-text','Активна кнопка UA/PL: текст'],['toggle-border','Активна кнопка UA/PL: рамка']]],
  ['Меню', [['nav-link','Пункти меню'],['nav-link-hover','Пункт меню при наведенні'],['nav-admin','Пункт «Адмін»']]],
  ['Головна кнопка', [['btn-bg','Фон кнопки'],['btn-text','Текст кнопки']]],
  ['Другорядна кнопка', [['btn2-text','Текст'],['btn2-border','Рамка'],['btn2-hover','Колір при наведенні']]],
  ['Лінії та рамки', [['border','Рамки карток'],['divider','Лінії-розділювачі'],['input-border','Рамки полів вводу']]],
  ['Акценти', [['highlight','Виділений тариф і стрічка'],['badge-level','Значок рівня (A2–B1)'],['progress-1','Прогрес: початок'],['progress-2','Прогрес: кінець'],['chart-bar','Стовпчики графіка']]],
  ['Повідомлення', [['success','Успіх (зелений)'],['error','Помилка (червоний)']]]
];
var THEME_TOKENS = [];
THEME_GROUPS.forEach(function (g) { g[1].forEach(function (tk) { THEME_TOKENS.push(tk); }); });
var THEME_DEFAULTS = {
  dark: {bg:'#0b0a12',bg2:'#13111d',panel:'#1a1726',line:'#2c2840',fg:'#f3f0fa',muted:'#a39dba',dim:'#6f6987',red:'#ff3b4e',btnfg:'#ffffff',violet:'#8b5cf6',neon:'#3ee7ff',gold:'#ffd166',ok:'#3ddc97'},
  light:{bg:'#f6f4fb',bg2:'#ffffff',panel:'#efebf8',line:'#dcd6ea',fg:'#17131f',muted:'#555067',dim:'#7d7791',red:'#e11d48',btnfg:'#ffffff',violet:'#7c3aed',neon:'#0e7490',gold:'#b45309',ok:'#15803d'}
};
var FONT_CHOICES = {
  display: ['Dela Gothic One','Unbounded','Russo One','Montserrat Alternates','Rubik Mono One','Playfair Display','Oswald','Comfortaa'],
  body: ['Onest','Inter Tight','Manrope','Rubik','Nunito','Montserrat','PT Sans','Golos Text']
};
function parseCustomTheme(v) { var o = {dark:{}, light:{}, fonts:{}}; try { var p = typeof v === 'string' ? JSON.parse(v || '{}') : (v || {}); o.dark = p.dark || {}; o.light = p.light || {}; o.fonts = p.fonts || {}; } catch (e) {} return o; }
function themeCss(ct) {
  var css = '';
  ['dark','light'].forEach(function (m) {
    var vals = ct[m] || {}, parts = [];
    Object.keys(vals).forEach(function (k) { if (/^#[0-9a-fA-F]{3,8}$/.test(vals[k])) parts.push('--' + k + ':' + vals[k]); });
    if (parts.length) css += ':root[data-theme="' + m + '"]{' + parts.join(';') + '}';
  });
  var f = ct.fonts || {};
  if (f.display && FONT_CHOICES.display.indexOf(f.display) > -1) css += ':root{--f-display:"' + f.display + '","Onest",Impact,sans-serif}';
  if (f.body && FONT_CHOICES.body.indexOf(f.body) > -1) css += ':root{--f-body:"' + f.body + '",system-ui,-apple-system,"Segoe UI",sans-serif}body{font-family:var(--f-body)}';
  return css;
}
function loadFont(name) {
  if (!name || document.querySelector('link[data-font="' + name + '"]')) return;
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.font = name;
  l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + ':wght@400;600;700&display=swap';
  document.head.appendChild(l);
}
/* czcionki starszych szablonów 1 i 2 — ładowane tylko wtedy, gdy ktoś ich używa */
function legacyFonts() {
  if (document.querySelector('link[data-legacy-fonts]')) return;
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-legacy-fonts', '1');
  l.href = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=JetBrains+Mono:wght@400;600&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap';
  document.head.appendChild(l);
}
function applyCustomTheme(ct) {
  ct = ct || parseCustomTheme(SETTINGS.theme_custom);
  var el = document.getElementById('customTheme');
  if (!el) { el = document.createElement('style'); el.id = 'customTheme'; document.head.appendChild(el); }
  el.textContent = themeCss(ct);
  if (ct.fonts && !document.documentElement.hasAttribute('data-ek')) { loadFont(ct.fonts.display); loadFont(ct.fonts.body); }
}

var EN_SETTINGS = {hero_eyebrow:'Online language marathons · EN · PL · UA', hero_w1:'Watch.', hero_w2:'Understand.', hero_w3:'Speak.', hero_lead:'Learn English, Polish or Ukrainian through scenes from films and series. Pick the language you learn and the language of your hints, open a marathon and do short daily tasks: words from the scene, listening, subtitles with gaps, grammar and speaking.', plan1_name:'One film', plan1_text:'1 marathon of your choice\n7–10 lessons\nGlossary and flashcards\nCertificate after the final', plan2_name:'Film bundle', plan2_text:'3 marathons of your choice\nSpeaking tasks reviewed\nExtended glossary with audio\nKey can be given as a gift', plan3_name:'Subscription', plan3_price:'59 zł / month', plan3_text:'All marathons in the catalogue\nNew marathons every month\nOnline conversation club\nCancel in one click', buy_info:'To buy a key, write to us: info.movielang@gmail.com — the key arrives by email within an hour.', faq:'Do I need the film itself?|No. Lessons include scene descriptions and learning audio, and we create all tasks ourselves.\nWhich languages can I learn?|English, Polish and Ukrainian. Hints and explanations can be in any of the three.\nWhat is an access key?|A personal 12-character code. Enter it in your account to unlock a marathon.\nHow long is a lesson?|10–15 minutes.'};
function LS() { var o = {}; for (var k in DEFAULT_SETTINGS) { if (/_(pl|en)$/.test(k)) continue; var v = SETTINGS[k]; if (LANG === 'pl' && SETTINGS[k + '_pl']) v = SETTINGS[k + '_pl']; if (LANG === 'en') v = SETTINGS[k + '_en'] || EN_SETTINGS[k] || SETTINGS[k + '_pl'] || v; o[k] = v; } return o; }

/* ================= default content ================= */
var DEFAULT_SETTINGS = {
  theme_custom: '', theme_presets: '', theme_default: '',
  hero_eyebrow: 'Онлайн-марафони мов · EN · PL · UA',
  hero_w1: 'Дивись.', hero_w2: 'Розумій.', hero_w3: 'Говори.',
  hero_lead: 'Вчи англійську, польську чи українську на сценах з улюблених фільмів і серіалів. Обери мову навчання і мову підказок, відкрий марафон і щодня проходь короткі завдання: слова зі сцени, аудіювання, субтитри з пропусками, граматику і говоріння.',
  plan1_name: 'Один фільм', plan1_price: '49 zł', plan1_text: '1 марафон на вибір\n7–10 уроків\nСловник і картки\nСертифікат після фіналу',
  plan2_name: 'Пакет фільмів', plan2_price: '119 zł', plan2_text: '3 марафони на вибір\nПеревірка speaking-завдань\nРозширений словник з аудіо\nКлюч можна подарувати',
  plan3_name: 'Підписка', plan3_price: '59 zł / міс', plan3_text: 'Усі марафони каталогу\nНові марафони щомісяця\nРозмовний клуб онлайн\nСкасування в один клік',
  buy_info: 'Щоб купити ключ, напишіть нам: info.movielang@gmail.com — ключ надійде на пошту протягом години.',
  faq: 'Чи потрібно мати сам фільм?|Ні. Уроки містять опис сцен і навчальні аудіо, а всі завдання ми створюємо самі.\nЯкий рівень англійської потрібен?|Від A2. Кожен марафон має позначку рівня, а пояснення граматики написані українською.\nЩо таке ключ доступу?|Персональний код з 12 символів. Введи його в кабінеті, і марафон відкриється.\nСкільки часу займає урок?|10–15 хвилин. Прогрес зберігається після кожного уроку.\nЧи можна подарувати ключ?|Так. Ключ не прив\'язаний до покупця, доки його не активовано.',
  hero_eyebrow_pl: 'Maratony językowe online · EN · PL · UA',
  hero_w1_pl: 'Oglądaj.', hero_w2_pl: 'Rozumiej.', hero_w3_pl: 'Mów.',
  hero_lead_pl: 'Ucz się angielskiego, polskiego lub ukraińskiego na scenach z ulubionych filmów i seriali. Wybierz język nauki i język wskazówek, otwórz maraton i codziennie wykonuj krótkie zadania: słówka ze sceny, słuchanie, napisy z lukami, gramatykę i mówienie.',
  plan1_name_pl: 'Jeden film', plan1_price_pl: '49 zł', plan1_text_pl: '1 maraton do wyboru\n7–10 lekcji\nSłowniczek i fiszki\nCertyfikat po finale',
  plan2_name_pl: 'Pakiet filmów', plan2_price_pl: '119 zł', plan2_text_pl: '3 maratony do wyboru\nSprawdzanie zadań speaking\nRozszerzony słowniczek z audio\nKlucz można podarować',
  plan3_name_pl: 'Subskrypcja', plan3_price_pl: '59 zł / mies.', plan3_text_pl: 'Wszystkie maratony z katalogu\nNowe maratony co miesiąc\nKlub konwersacyjny online\nAnulowanie jednym kliknięciem',
  buy_info_pl: 'Aby kupić klucz, napisz do nas: info.movielang@gmail.com — klucz wyślemy e-mailem w ciągu godziny.',
  faq_pl: 'Czy muszę mieć sam film?|Nie. Lekcje zawierają opisy scen i nagrania edukacyjne, a wszystkie zadania tworzymy sami.\nJaki poziom angielskiego jest potrzebny?|Od A2. Każdy maraton ma oznaczony poziom, a gramatyka jest wyjaśniona po polsku.\nCzym jest klucz dostępu?|To osobisty kod z 12 znaków. Wpisz go na swoim koncie, a maraton się odblokuje.\nIle trwa jedna lekcja?|10–15 minut. Postępy zapisują się po każdej lekcji.\nCzy mogę podarować klucz?|Tak. Klucz nie jest przypisany do kupującego, dopóki nie zostanie aktywowany.'
};

function T(type, scene, q, options, answer, tip, extra) { var t = {type:type, scene:scene, q:q, options:options || [], answer:answer || 0, tip:tip || ''}; if (extra) for (var k in extra) t[k] = extra[k]; return t; }
var SEED_COURSES = [
  {slug:'harry-potter-1', title_pl:'Harry Potter i Kamień Filozoficzny', description_pl:'Przechodzisz historię razem z bohaterem: od dziwnego listu do finałowego zwycięstwa. Każda lekcja opiera się na jednej scenie i ćwiczy jeden temat gramatyczny.', title:'Гаррі Поттер і філософський камінь', kind:'film', level:'A2–B1', price:'49 zł', poster:'p1', published:true, description:'Проходиш історію разом з героєм: від дивного листа до фінальної перемоги. Кожен урок спирається на одну сцену і тренує одну тему граматики.'},
  {slug:'friends-s1', title_pl:'Przyjaciele. Sezon 1', description_pl:'Codzienny angielski, żarty i potoczne zwroty sześciorga przyjaciół z Nowego Jorku.', title:'Друзі. Сезон 1', kind:'series', level:'A2', price:'49 zł', poster:'p2', published:true, description:'Побутова англійська, жарти й розмовні фрази шести друзів у Нью-Йорку.'},
  {slug:'zootopia', title_pl:'Zwierzogród', description_pl:'Miasto zwierząt, historia detektywistyczna i proste, zrozumiałe słownictwo.', title:'Зоотрополіс', kind:'film', level:'A2', price:'49 zł', poster:'p3', published:true, description:'Місто тварин, детективна історія і проста зрозуміла лексика.'},
  {slug:'sherlock-s1', title_pl:'Sherlock. Sezon 1', description_pl:'Szybkie dialogi, dedukcja i brytyjski angielski na poziomie B2.', title:'Шерлок. Сезон 1', kind:'series', level:'B2', price:'59 zł', poster:'p7', published:true, description:'Швидкі діалоги, дедукція і британська англійська для рівня B2.'}
];
var SEED_HP_LESSONS = [
  {num:1, title_pl:'Zwykły dom, niezwykły chłopiec', scene_pl:'Chłopiec mieszka z ciotką, wujem i kuzynem; jego pokój jest pod schodami.', title:'Звичайний будинок, незвичайний хлопчик', grammar:'Present Simple', scene:'Хлопчик живе з тіткою, дядьком і кузеном; його кімната — під сходами.', tasks:[
    T('vocabulary','Кімната під сходами.','What does <b>stairs</b> mean?',['сходи','стіни','двері'],0,'Stairs — сходи.'),
    T('listening','Тітка дає хлопчику доручення.','Listen. What does she want Harry to do?',['clean the kitchen','cook breakfast','go to school'],1,'Cook breakfast — приготувати сніданок.',{say:'Harry, go and cook breakfast. Now!'}),
    T('grammar','Present Simple: he / she / it + -s.','Harry ____ with his aunt and uncle.',['live','lives','living'],1,'Після he/she/it додаємо -s: Harry lives.'),
    T('quiz','Питання за сюжетом.','Where does Harry sleep at the start of the story?',['in a big bedroom','under the stairs','at school'],1,'Under the stairs — під сходами.')]},
  {num:2, title_pl:'List, którego nie da się zatrzymać', scene_pl:'Przychodzą dziesiątki listów, wuj próbuje je ukryć.', title:'Лист, який не можна зупинити', grammar:'Past Simple', scene:'Приходять десятки листів, дядько намагається їх сховати.', tasks:[
    T('vocabulary','Лист з печаткою.','What is an <b>envelope</b>?',['конверт','марка','скриня'],0,'Envelope — конверт.'),
    T('subtitles','Дядько забирає лист.','Uncle Vernon ____ the letter and burned it.',['took','takes','take'],0,'Past Simple від take — took.'),
    T('quiz','Питання за сюжетом.','Where does the family go to escape the letters?',['to a small island','to London','to the zoo'],0,'To a small island — на маленький острів.')]},
  {num:3, title_pl:'Jesteś czarodziejem', scene_pl:'Olbrzym znajduje chłopca na wyspie i wyjawia mu prawdę.', title:'Ти чарівник', grammar:'to be', scene:'Велетень знаходить хлопчика на острові й розповідає правду.', tasks:[
    T('subtitles','Велетень розповідає хлопчику правду про нього.','You are a ____, Harry.',['wizard','teacher','student'],0,'Wizard — чарівник.'),
    T('listening','День народження в хатинці.','Listen. What does Hagrid bring for Harry?',['a book','a cake','a broom'],1,'A cake — торт.',{say:'Happy birthday, Harry! I brought you a cake.'}),
    T('grammar','to be: is / are / was / were.','His parents ____ wizards.',['was','were','is'],1,'Множина в минулому — were.'),
    T('speaking','Опиши героя.','Повтори вголос: <i>“Hagrid is tall and very kind.”</i>',[],0,'У повній версії система оцінює вимову.',{say:'Hagrid is tall and very kind.'})]},
  {num:4, title_pl:'Zakupy na magicznej ulicy', scene_pl:'Kupowanie szaty, książek, różdżki i sowy.', title:'Покупки на чарівній вулиці', grammar:'can / can\'t', scene:'Купівля мантії, книжок, палички та сови.', tasks:[
    T('vocabulary','Магазин паличок.','What is a <b>wand</b>?',['чарівна паличка','мантія','сова'],0,'Wand — чарівна паличка.'),
    T('grammar','can / can\'t.','Muggles ____ see the magic street.',['can','can\'t','are'],1,'Звичайні люди не бачать вулицю — can\'t.'),
    T('speaking','Рольова гра в магазині.','Повтори вголос: <i>“Can I try this one?”</i>',[],0,'Can I…? — ввічливе прохання.',{say:'Can I try this one?'})]},
  {num:5, title_pl:'Peron i pociąg', scene_pl:'Szukanie dziwnego peronu, poznanie przyjaciela w pociągu.', title:'Платформа і потяг', grammar:'Питання', scene:'Пошук дивної платформи, знайомство в потязі.', tasks:[
    T('listening','Знайомство в потязі.','Listen and choose what you hear.',['Is this seat free?','Is this street free?','Is this sweet free?'],0,'Seat — місце.',{say:'Is this seat free?'}),
    T('grammar','Порядок слів у питанні.','____ you like sweets?',['Do','Does','Are'],0,'З you — Do you…?'),
    T('quiz','Питання за сюжетом.','How do they get to the platform?',['through a wall','by car','by plane'],0,'Through a wall — крізь стіну.')]},
  {num:6, title_pl:'Tiara wybiera dom', scene_pl:'Ceremonia przydziału uczniów do domów.', title:'Капелюх обирає дім', grammar:'Прикметники', scene:'Церемонія розподілу учнів по гуртожитках.', tasks:[
    T('vocabulary','Характер.','What does <b>brave</b> mean?',['сміливий','розумний','добрий'],0,'Brave — сміливий.'),
    T('subtitles','Хлопчик хвилюється перед вибором.','Harry is ____ because he doesn\'t want the wrong house.',['nervous','bored','angry'],0,'Nervous — схвильований.'),
    T('grammar','Порівняння.','The Great Hall is ____ than the classroom.',['big','bigger','biggest'],1,'Порівняння: big → bigger.')]},
  {num:7, title_pl:'Pierwsza lekcja latania', scene_pl:'Lekcja na miotłach i pierwsza gra w powietrzu.', title:'Перший урок польотів', grammar:'Present Continuous', scene:'Урок на мітлах і перша гра в повітрі.', tasks:[
    T('grammar','Present Continuous.','Look! Harry ____ very fast.',['flies','is flying','fly'],1,'Дія зараз — is flying.'),
    T('listening','Учитель дає команду.','Listen. What must students say to the broom?',['up','go','fly'],0,'Up — вгору.',{say:'Hold your hand over the broom and say: up!'}),
    T('speaking','Коментатор матчу.','Повтори вголос: <i>“He is flying higher and higher!”</i>',[],0,'Тренуємо інтонацію.',{say:'He is flying higher and higher!'})]},
  {num:8, title_pl:'Finał: Twoja ulubiona scena', scene_pl:'Podziemne próby i finałowe spotkanie.', title:'Фінал: твоя улюблена сцена', grammar:'Повторення', scene:'Підземні випробування й фінальна зустріч.', tasks:[
    T('quiz','Питання за сюжетом.','What animal brings letters?',['an owl','a cat','a rat'],0,'An owl — сова.'),
    T('quiz','Питання за сюжетом.','What game do they play on the way to the stone?',['chess','cards','football'],0,'Chess — шахи.'),
    T('final','Фінальне завдання.','Describe your favourite scene and character in English (80–120 words). Use 3 verbs in Past Simple and can / can\'t.',[],0,'Відповідь збережеться в кабінеті.')]}
];

/* ================= DEMO backend (localStorage) ================= */
function DemoBackend() {
  var KEY = 'movielang_demo_db_v1', SKEY = 'movielang_demo_session';
  var mem = null;
  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { mem = null; }
    if (!mem) mem = seed();
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function seed() {
    var db = {users:[], courses:[], lessons:[], keys:[], enrollments:[], progress:[], settings:JSON.parse(JSON.stringify(DEFAULT_SETTINGS))};
    var now = Date.now(), day = 86400000;
    db.users.push({id:'u_admin', email:'admin@movielang.demo', password:'admin123', name:'Адміністратор', role:'admin', created_at:new Date(now - 30*day).toISOString()});
    var students = [['olena@example.com','Олена К.',20],['andrii@example.com','Андрій М.',12],['maria@example.com','Марія С.',5],['ivan@example.com','Іван П.',2]];
    SEED_COURSES.forEach(function (c, i) { var cc = JSON.parse(JSON.stringify(c)); cc.id = 'c' + (i + 1); cc.created_at = new Date(now - 25*day).toISOString(); db.courses.push(cc); });
    SEED_HP_LESSONS.forEach(function (l) { var ll = JSON.parse(JSON.stringify(l)); ll.id = 'l' + l.num; ll.course_id = 'c1'; db.lessons.push(ll); });
    students.forEach(function (s, i) {
      var id = 'u_s' + i; db.users.push({id:id, email:s[0], password:'demo123', name:s[1], role:'student', created_at:new Date(now - s[2]*day).toISOString()});
      var code = genCode(); db.keys.push({code:code, course_id:'c1', created_at:new Date(now - s[2]*day).toISOString(), activated_by:id, activated_at:new Date(now - s[2]*day + 3600000).toISOString()});
      db.enrollments.push({user_id:id, course_id:'c1', created_at:new Date(now - s[2]*day).toISOString()});
      var done = [6,4,2,1][i];
      for (var n = 1; n <= done; n++) db.progress.push({user_id:id, lesson_id:'l' + n, score:[100,88,75,92,67,100][(n + i) % 6], completed_at:new Date(now - (s[2] - n)*day).toISOString()});
    });
    for (var k = 0; k < 3; k++) db.keys.push({code:genCode(), course_id:'c1', created_at:new Date(now - day).toISOString(), activated_by:null, activated_at:null});
    db.keys.push({code:'HPS1-7KQ4-WZ9M', course_id:'c1', created_at:new Date(now).toISOString(), activated_by:null, activated_at:null});
    mem = db; save(); return db;
  }
  function me() { var id; try { id = localStorage.getItem(SKEY); } catch (e) {} var u = load().users.filter(function (x) { return x.id === id; })[0]; return u ? {id:u.id, email:u.email, name:u.name, role:u.role} : null; }
  function setSession(id) { try { if (id) localStorage.setItem(SKEY, id); else localStorage.removeItem(SKEY); } catch (e) {} }
  function needAdmin() { var u = me(); if (!u || u.role !== 'admin') throw new Error(t('Потрібні права адміністратора')); }
  function P(v) { return Promise.resolve(v); }
  return {
    mode:'demo',
    getUser: function () { return P(me()); },
    setGender: function (g) { var db = load(), u = me(); if (u) { db.users.forEach(function (x) { if (x.id === u.id) x.gender = g || ''; }); save(); } return P(g); },
    signUp: function (email, pass, name, gender) {
      var db = load(); email = email.trim().toLowerCase();
      if (db.users.some(function (u) { return u.email === email; })) return Promise.reject(new Error(t('Користувач з такою поштою вже існує')));
      var u = {id:uid(), email:email, password:pass, name:name || email.split('@')[0], role:'student', gender:gender || '', created_at:new Date().toISOString()};
      db.users.push(u); save(); setSession(u.id); return P(me());
    },
    signIn: function (email, pass) {
      var u = load().users.filter(function (x) { return x.email === email.trim().toLowerCase() && x.password === pass; })[0];
      if (!u) return Promise.reject(new Error(t('Невірна пошта або пароль')));
      setSession(u.id); return P(me());
    },
    signOut: function () { setSession(null); return P(true); },
    getSettings: function () { var s = load().settings; var o = {}; for (var k in DEFAULT_SETTINGS) o[k] = s[k] != null ? s[k] : DEFAULT_SETTINGS[k]; return P(o); },
    saveSettings: function (obj) { needAdmin(); var db = load(); for (var k in obj) db.settings[k] = obj[k]; save(); return P(true); },
    listCourses: function (all) { var db = load(); return P(db.courses.filter(function (c) { return all || c.published; }).map(function (c) { var o = JSON.parse(JSON.stringify(c)); o.lessons_count = db.lessons.filter(function (l) { return l.course_id === c.id; }).length; return o; })); },
    getCourse: function (id) { var c = load().courses.filter(function (x) { return x.id === id; })[0]; return P(c ? JSON.parse(JSON.stringify(c)) : null); },
    saveCourse: function (c) { needAdmin(); var db = load(); if (!c.id) { c.id = uid(); c.created_at = new Date().toISOString(); db.courses.push(c); } else { db.courses = db.courses.map(function (x) { return x.id === c.id ? Object.assign({}, x, c) : x; }); } save(); return P(c); },
    deleteCourse: function (id) { needAdmin(); var db = load(); db.courses = db.courses.filter(function (x) { return x.id !== id; }); db.lessons = db.lessons.filter(function (l) { return l.course_id !== id; }); save(); return P(true); },
    listLessons: function (courseId) { return P(load().lessons.filter(function (l) { return l.course_id === courseId; }).sort(function (a, b) { return a.num - b.num; }).map(function (l) { return JSON.parse(JSON.stringify(l)); })); },
    getLesson: function (id) { var l = load().lessons.filter(function (x) { return x.id === id; })[0]; return P(l ? JSON.parse(JSON.stringify(l)) : null); },
    saveLesson: function (l) { needAdmin(); var db = load(); if (!l.id) { l.id = uid(); db.lessons.push(l); } else { db.lessons = db.lessons.map(function (x) { return x.id === l.id ? l : x; }); } save(); return P(l); },
    deleteLesson: function (id) { needAdmin(); var db = load(); db.lessons = db.lessons.filter(function (x) { return x.id !== id; }); save(); return P(true); },
    myEnrollments: function () { var u = me(); if (!u) return P([]); return P(load().enrollments.filter(function (e) { return e.user_id === u.id; }).map(function (e) { return e.course_id; })); },
    ttsList: function () { return P([]); }, token: function () { return P(null); },
    knownList: function (tg) { var u = me(); if (!u) return P([]); return P((load().known || []).filter(function (k) { return k.user_id === u.id && k.target === tg; })); },
    setKnown: function (tg, word, val) { var u = me(); var db = load(); db.known = (db.known || []).filter(function (k) { return !(k.user_id === u.id && k.target === tg && k.word === word); }); if (val) db.known.push({user_id:u.id, target:tg, word:word, known:true}); save(); return P(true); },
    saveWriting: function (w) { var u = me(); var db = load(); db.writings = db.writings || []; w.id = Date.now(); w.user_id = u.id; w.created_at = new Date().toISOString(); db.writings.push(w); save(); return P(w); },
    updateWriting: function (id, patch) { var db = load(); (db.writings || []).forEach(function (w) { if (w.id === id) for (var k in patch) w[k] = patch[k]; }); save(); return P(true); },
    myWritings: function () { var u = me(); if (!u) return P([]); return P((load().writings || []).filter(function (w) { return w.user_id === u.id; }).reverse()); },
    myLangs: function () { var u = me(); if (!u) return P([]); return P((load().elangs || []).filter(function (e) { return e.user_id === u.id; })); },
    addLang: function (cid, tg, hidden) { var u = me(); var db = load(); db.elangs = db.elangs || []; var e = db.elangs.filter(function (e) { return e.user_id === u.id && e.course_id === cid && e.target === tg; })[0]; if (e) e.hidden = !!hidden; else db.elangs.push({user_id:u.id, course_id:cid, target:tg, hidden:!!hidden}); save(); return P(true); },
    saveTimes: function (lessonId, score, tm) { var u = me(); if (!u) return P(false); var db = load(); db.times = db.times || []; db.times.push({user_id:u.id, lesson_id:lessonId, target:TARGET, score:score, total_sec:tm.total, per_task:tm.per, created_at:new Date().toISOString()}); save(); return P(true); },
    adminAnalytics: function () { needAdmin(); var db = load(); return P({courses:db.courses, lessons:db.lessons, progress:db.progress.filter(function (x) { return (x.target || 'en') === 'en'; }), progress_lang:db.progress.filter(function (x) { return (x.target || 'en') !== 'en'; }), times:db.times || [], elangs:db.elangs || []}); },
    adminUser: function (uid) { needAdmin(); var db = load(); var u = db.users.filter(function (x) { return x.id === uid; })[0] || {}; var pr = db.progress.filter(function (p) { return p.user_id === uid; }); return P({user:{id:u.id, email:u.email, name:u.name, role:u.role, created_at:u.created_at}, times:(db.times || []).filter(function (x) { return x.user_id === uid; }), progress:pr.filter(function (p) { return (p.target || 'en') === 'en'; }), progress_lang:pr.filter(function (p) { return (p.target || 'en') !== 'en'; }), lessons:db.lessons, courses:db.courses}); },
    adminTimes: function () { needAdmin(); var db = load(); return P({times:(db.times || []).slice().reverse(), users:db.users, lessons:db.lessons}); },
    adminSetProgress: function (lessonIds, tg, score) { var u = me(); var db = load(); lessonIds.forEach(function (lid) { var ex = db.progress.filter(function (p) { return p.user_id === u.id && p.lesson_id === lid && (p.target || 'en') === tg; })[0]; if (ex) { ex.score = score; ex.retry_score = null; } else db.progress.push({user_id:u.id, lesson_id:lid, target:tg, score:score, completed_at:new Date().toISOString()}); }); save(); return P(true); },
    adminResetOwn: function (lessonIds, tg) { var u = me(); var db = load(); db.progress = db.progress.filter(function (p) { return !(p.user_id === u.id && (p.target || 'en') === tg && lessonIds.indexOf(p.lesson_id) > -1); }); save(); return P(true); },
    removeLang: function (cid, tg) { return this.addLang(cid, tg, true); },
    removeCourse: function (cid, langs) { var self = this; var u = me(); langs.forEach(function (l) { self.addLang(cid, l, true); }); var db = load(); db.enrollments = db.enrollments.filter(function (e) { return !(e.user_id === u.id && e.course_id === cid); }); save(); return P(true); },
    activateKey: function (code) {
      var u = me(); if (!u) return Promise.reject(new Error(t('Увійдіть в акаунт')));
      var db = load(); code = code.trim().toUpperCase();
      var k = db.keys.filter(function (x) { return x.code === code; })[0];
      if (!k) return P({ok:false, msg:t('Такого ключа не знайдено. Перевір літери O та 0, I та 1.')});
      if (k.activated_by) return P({ok:false, msg:t('Цей ключ уже активовано.')});
      k.activated_by = u.id; k.activated_at = new Date().toISOString();
      var ids = k.course_id ? [k.course_id] : db.courses.map(function (c) { return c.id; });
      ids.forEach(function (cid) { if (!db.enrollments.some(function (e) { return e.user_id === u.id && e.course_id === cid; })) db.enrollments.push({user_id:u.id, course_id:cid, created_at:new Date().toISOString()}); });
      save(); return P({ok:true, course_id:k.course_id});
    },
    myProgress: function (tg) { tg = tg || TARGET; var u = me(); if (!u) return P([]); return P(load().progress.filter(function (p) { return p.user_id === u.id && (p.target || 'en') === tg; })); },
    saveProgress: function (lessonId, score, answer) {
      var u = me(); if (!u) return P(false); var db = load();
      var ex = db.progress.filter(function (p) { return p.user_id === u.id && p.lesson_id === lessonId && (p.target || 'en') === TARGET; })[0];
      if (ex) { ex.retry_score = score; ex.retry_at = new Date().toISOString(); if (answer) ex.answer = answer; save(); return P({retry:true}); }
      db.progress.push({user_id:u.id, lesson_id:lessonId, target:TARGET, score:score, answer:answer || null, completed_at:new Date().toISOString()}); save(); return P({retry:false});
    },
    adminData: function () { needAdmin(); var db = load(); return P({users:db.users.map(function (u) { return {id:u.id, email:u.email, name:u.name, role:u.role, created_at:u.created_at}; }), keys:db.keys.slice(), enrollments:db.enrollments.slice(), progress:db.progress.slice()}); },
    createKeys: function (courseId, n) { needAdmin(); var db = load(), out = []; for (var i = 0; i < n; i++) { var k = {code:genCode(), course_id:courseId || null, created_at:new Date().toISOString(), activated_by:null, activated_at:null}; db.keys.push(k); out.push(k); } save(); return P(out); },
    deleteKey: function (code) { needAdmin(); var db = load(); db.keys = db.keys.filter(function (k) { return k.code !== code; }); save(); return P(true); },
    setRole: function (userId, role) { needAdmin(); var db = load(); db.users.forEach(function (u) { if (u.id === userId) u.role = role; }); save(); return P(true); },
    resetDemo: function () { try { localStorage.removeItem(KEY); localStorage.removeItem(SKEY); } catch (e) {} mem = null; load(); return P(true); }
  };
}

/* ================= Supabase backend ================= */
function SupabaseBackend(url, key) {
  /* Własna blokada w obrębie karty zamiast navigator.locks: w niektórych przeglądarkach (WebView, kilka kart)
     navigator.locks wisi i getSession() nigdy się nie kończy — strona stoi na «Ładowanie…». */
  var lockQ = Promise.resolve();
  function tabLock(name, timeout, fn) { var run = lockQ.then(function () { return fn(); }); lockQ = run.catch(function () {}); return run; }
  var sb = window.supabase.createClient(url, key, {auth:{lock:tabLock, persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
   var LLC = {}; function llClear() { LLC = {}; try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('ml_ll_') === 0) sessionStorage.removeItem(k); }); } catch (e) {} }
  var cachedUser;
  function ok(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  var _uP = null;
  function waitU() { if (cachedUser) return Promise.resolve(cachedUser); if (!_uP) _uP = profile().then(function (u) { cachedUser = u; _uP = null; return u; }, function () { _uP = null; return null; }); return _uP; }
  function profile() {
    return sb.auth.getUser().then(function (r) {
      var u = r.data && r.data.user; if (!u) return null;
      return sb.from('profiles').select('*').eq('id', u.id).maybeSingle().then(function (p) {
        var pr = p.data || {};
        return {id:u.id, email:u.email, name:pr.name || (u.user_metadata && u.user_metadata.name) || u.email, role:pr.role || 'student', gender:(u.user_metadata && u.user_metadata.gender) || ''};
      });
    });
  }
  var syncedAll = false;
  return {
    mode:'supabase', sb:sb,
    getUser: function () { return profile().then(function (u) { cachedUser = u;
      /* klucz «na wszystkie kursy» / pakiet = każdy kurs, także nowy: raz na sesję dopisz brakujące zapisy */
      if (u && !syncedAll) { syncedAll = true; sb.rpc('sync_all_access').then(function (r) { if (r && r.data > 0) { try { API.clearCache && API.clearCache(); } catch (e) {} if (typeof route === 'function') route(); } }, function () {}); }
      return u; }); },
    setGender: function (g) { return sb.auth.updateUser({data:{gender:g || ''}}).then(function (r) { if (r.error) throw new Error(r.error.message); if (cachedUser) cachedUser.gender = g || ''; return g; }); },
    signUp: function (email, pass, name, gender) {
      return sb.auth.signUp({email:email.trim(), password:pass, options:{data:{name:name, lang:LANG, theme:THEME, gender:gender || ''}, emailRedirectTo: location.origin + '/#/confirmed'}}).then(function (r) {
        if (r.error) throw new Error(r.error.message);
        if (!r.data.session) return {pending:true};
        return profile();
      });
    },
    signIn: function (email, pass) { return sb.auth.signInWithPassword({email:email.trim(), password:pass}).then(function (r) {
      if (r.error) { var m = (r.error.message || '').toLowerCase();
        if (m.indexOf('not confirmed') > -1) throw new Error(t('Пошту не підтверджено. Відкрий лист від Supabase і натисни посилання, потім увійди.'));
        if (m.indexOf('invalid') > -1) throw new Error(t('Невірна пошта або пароль.'));
        throw new Error(t('Помилка входу: ') + r.error.message); }
      return profile(); }); },
    signOut: function () { return sb.auth.signOut(); },
    getSettings: function () { return sb.from('site_settings').select('*').then(function (r) { var o = {}; for (var k in DEFAULT_SETTINGS) o[k] = DEFAULT_SETTINGS[k]; (r.data || []).forEach(function (x) { o[x.key] = x.value; }); return o; }); },
    saveSettings: function (obj) { var rows = Object.keys(obj).map(function (k) { return {key:k, value:obj[k]}; }); return sb.from('site_settings').upsert(rows).then(ok); },
    listCourses: function (all) {
      var q = sb.from('courses').select('*, lessons_count').order('created_at');
      if (!all) q = q.eq('published', true);
      return q.then(ok).then(function (rows) { return rows.map(function (c) { c.lessons_count = +c.lessons_count || 0; return c; }); });
    },
    getCourse: function (id) { return sb.from('courses').select('*').eq('id', id).maybeSingle().then(ok); },
    saveCourse: function (c) { var row = {slug:c.slug, title:c.title, title_pl:c.title_pl || null, description_pl:c.description_pl || null, kind:c.kind, level:c.level, price:c.price, poster:c.poster, published:!!c.published, description:c.description}; if (c.id) row.id = c.id; return sb.from('courses').upsert(row).select().single().then(ok); },
    deleteCourse: function (id) { return sb.from('courses').delete().eq('id', id).then(ok); },
    listLessons: function (courseId) {
      var k = 'ml_ll_' + TARGET + '_' + courseId, now = Date.now(), hit = LLC[k];
      if (!hit) try { hit = JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) {}
      if (hit && now - hit.t < 600000) { LLC[k] = hit; return Promise.resolve(JSON.parse(JSON.stringify(hit.r))); }
      return sb.rpc('list_lessons_lite', {p_course: courseId, p_target: TARGET}).then(ok).then(function (r) { r = r || []; var v = {t:Date.now(), r:r}; LLC[k] = v; try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return JSON.parse(JSON.stringify(r)); });
    },
    listLessonsFull: function (courseId) { return sb.from('lessons').select('*').eq('course_id', courseId).order('num').then(ok); },
    getLesson: function (id) { return sb.from('lessons').select('*').eq('id', id).maybeSingle().then(ok); },
    saveLesson: function (l) { llClear(); if (l && l._lite) return Promise.reject(new Error('lite lesson — reload page')); var row = {course_id:l.course_id, num:l.num, title:l.title, title_pl:l.title_pl || null, scene_pl:l.scene_pl || null, grammar:l.grammar}; if (l.title_en !== undefined) { row.title_en = l.title_en; row.scene_en = l.scene_en; } row = Object.assign(row, {scene:l.scene, tasks:l.tasks}); if (l.variants !== undefined) row.variants = l.variants; if (l.id) row.id = l.id; return sb.from('lessons').upsert(row).select().single().then(ok); },
    deleteLesson: function (id) { llClear(); return sb.from('lessons').delete().eq('id', id).then(ok); },
    myEnrollments: function () { return waitU().then(function () { if (!cachedUser) return []; return sb.from('enrollments').select('course_id').eq('user_id', cachedUser.id).then(ok).then(function (r) { return r.map(function (x) { return x.course_id; }); }); }); },
    ttsList: function () { var out = []; function pg(o) { return sb.from('tts_clips').select('path').range(o, o + 999).then(function (r) { if (r.error) throw r.error; out = out.concat(r.data.map(function (x) { return x.path; })); return r.data.length === 1000 ? pg(o + 1000) : out; }); } return pg(0); },
    ttsAdd: function (row) { return sb.from('tts_clips').upsert(row).then(function (r) { if (r.error) throw r.error; }); },
    token: function () { return sb.auth.getSession().then(function (r) { return r.data.session && r.data.session.access_token; }); },
    knownList: function (tg) { return waitU().then(function () { if (!cachedUser) return []; return sb.from('word_known').select('word,known').eq('user_id', cachedUser.id).eq('target', tg).then(ok); }); },
    setKnown: function (tg, word, val) { if (!cachedUser) return Promise.resolve(false); var q = val ? sb.from('word_known').upsert({user_id:cachedUser.id, target:tg, word:word, known:true, updated_at:new Date().toISOString()}) : sb.from('word_known').delete().eq('user_id', cachedUser.id).eq('target', tg).eq('word', word); return q.then(ok); },
    saveWriting: function (w) { w.user_id = cachedUser.id; return sb.from('writings').insert(w).select().single().then(ok); },
    updateWriting: function (id, patch) { return sb.from('writings').update(patch).eq('id', id).then(ok); },
    myWritings: function () { return waitU().then(function () { if (!cachedUser) return []; return sb.from('writings').select('*').eq('user_id', cachedUser.id).order('created_at', {ascending:false}).limit(50).then(ok); }); },
    myLangs: function () { return waitU().then(function () { if (!cachedUser) return []; return sb.from('enrollment_langs').select('*').eq('user_id', cachedUser.id).then(ok); }); },
    addLang: function (cid, tg, hidden) { return sb.from('enrollment_langs').upsert({user_id:cachedUser.id, course_id:cid, target:tg, hidden:!!hidden}).then(ok); },
    saveTimes: function (lessonId, score, tm) { if (!cachedUser) return Promise.resolve(false); return sb.from('task_times').insert({user_id:cachedUser.id, lesson_id:lessonId, target:TARGET, score:score, total_sec:tm.total, per_task:tm.per}).then(ok); },
    adminAnalytics: function () { return Promise.all([sb.from('courses').select('*'), allLessonsIdx().then(function (d) { return {data:d}; }), sb.from('progress').select('*'), sb.from('progress_lang').select('*'), sb.from('task_times').select('*').limit(5000), sb.from('enrollment_langs').select('*')]).then(function (r) { r.forEach(ok); return {courses:r[0].data, lessons:r[1].data, progress:r[2].data, progress_lang:r[3].data, times:r[4].data, elangs:r[5].data}; }); },
    adminUser: function (uid) { return Promise.all([sb.from('profiles').select('*').eq('id', uid).maybeSingle(), sb.from('task_times').select('*').eq('user_id', uid).order('created_at', {ascending:false}).limit(2000), sb.from('progress').select('*').eq('user_id', uid), sb.from('progress_lang').select('*').eq('user_id', uid), sb.from('lessons').select('id,num,title,title_pl,title_en,course_id'), sb.from('courses').select('id,title,title_pl,title_en'), sb.from('lesson_sessions').select('lesson_id,target,last_task,total,finished,started_at,updated_at').eq('user_id', uid).order('started_at', {ascending:false}).limit(1000)]).then(function (r) { r.forEach(ok); return {sessions:r[6].data || [], user:r[0].data, times:r[1].data || [], progress:r[2].data || [], progress_lang:r[3].data || [], lessons:r[4].data || [], courses:r[5].data || []}; }); },
    adminTimes: function () { return Promise.all([sb.from('task_times').select('*').order('created_at', {ascending:false}).limit(300), sb.from('profiles').select('id,name,email'), sb.from('lessons').select('id,num,title,title_pl,title_en,course_id')]).then(function (r) { r.forEach(ok); return {times:r[0].data, users:r[1].data, lessons:r[2].data}; }); },
    adminSetProgress: function (lessonIds, tg, score) { var uid = cachedUser.id, now = new Date().toISOString(); var rows = lessonIds.map(function (lid) { var x = {user_id:uid, lesson_id:lid, score:score, retry_score:null, completed_at:now}; if (tg !== 'en') x.target = tg; return x; }); return sb.from(tg === 'en' ? 'progress' : 'progress_lang').upsert(rows).then(ok); },
    adminResetOwn: function (lessonIds, tg) { var uid = cachedUser.id; return (tg === 'en' ? sb.from('progress').delete().eq('user_id', uid).in('lesson_id', lessonIds) : sb.from('progress_lang').delete().eq('user_id', uid).eq('target', tg).in('lesson_id', lessonIds)).then(ok); },
    removeLang: function (cid, tg) { return this.addLang(cid, tg, true); },
    removeCourse: function (cid, langs) { var uid = cachedUser.id; return sb.from('enrollment_langs').upsert(langs.map(function (l) { return {user_id:uid, course_id:cid, target:l, hidden:true}; })).then(ok).then(function () { return sb.from('enrollments').delete().eq('user_id', uid).eq('course_id', cid).then(ok); }); },
    activateKey: function (code) { return sb.rpc('activate_key', {p_code:code.trim().toUpperCase()}).then(ok); },
    myProgress: function (tg) { tg = tg || TARGET; return waitU().then(function () { if (!cachedUser) return []; var q = sb.from(tg === 'en' ? 'progress' : 'progress_lang').select('*').eq('user_id', cachedUser.id); if (tg !== 'en') q = q.eq('target', tg); return q.then(ok); }); },
    saveProgress: function (lessonId, score, answer) {
      if (!cachedUser) return Promise.resolve(false);
      var tb = TARGET === 'en' ? 'progress' : 'progress_lang', tg = TARGET;
      function f(q) { return tg === 'en' ? q : q.eq('target', tg); }
      return f(sb.from(tb).select('lesson_id').eq('user_id', cachedUser.id).eq('lesson_id', lessonId)).maybeSingle().then(function (r) {
        if (r.data) { var upd = {retry_score:score, retry_at:new Date().toISOString()}; if (answer) upd.answer = answer; return f(sb.from(tb).update(upd).eq('user_id', cachedUser.id).eq('lesson_id', lessonId)).then(ok).then(function () { return {retry:true}; }); }
        var row = {user_id:cachedUser.id, lesson_id:lessonId, score:score, answer:answer || null, completed_at:new Date().toISOString()}; if (tg !== 'en') row.target = tg;
        return sb.from(tb).insert(row).then(ok).then(function () { return {retry:false}; });
      });
    },
    adminData: function () {
      return Promise.all([sb.from('profiles').select('*').order('created_at'), sb.from('access_keys').select('*').order('created_at', {ascending:false}), sb.from('enrollments').select('*'), sb.from('progress').select('*'), sb.from('lesson_sessions').select('user_id,lesson_id,finished,updated_at').order('updated_at', {ascending:false}).limit(1000)])
        .then(function (r) { r.forEach(ok); return {sessions:r[4].data || [], users:r[0].data, keys:r[1].data, enrollments:r[2].data, progress:r[3].data}; });
    },
    createKeys: function (courseId, n) { var rows = []; for (var i = 0; i < n; i++) rows.push({code:genCode(), course_id:courseId || null}); return sb.from('access_keys').insert(rows).select().then(ok); },
    deleteKey: function (code) { return sb.from('access_keys').delete().eq('code', code).then(ok); },
    setRole: function (userId, role) { return sb.from('profiles').update({role:role}).eq('id', userId).then(ok); }
  };
}

/* ================= init ================= */
var cfg = window.MOVILANG_CONFIG || {};
var API = (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase) ? SupabaseBackend(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : DemoBackend();
/* Baza skonfigurowana, ale biblioteka Supabase się nie wczytała (bloker, sieć): nie wpadamy po cichu w tryb demo z fałszywymi kursami i kontem admina — pokazujemy komunikat. */
if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !window.supabase) API.libFail = true;
/* ---- kopia ciężkich danych w Cloudflare R2 (functions/l): lekcje i plakaty bez transferu Supabase ---- */
if (API.mode === 'supabase' && API.sb) (function () {
  function token() { return API.sb.auth.getSession().then(function (r) { return r && r.data && r.data.session ? r.data.session.access_token : null; }).catch(function () { return null; }); }
  function cdn(path, method) { return token().then(function (tk) { return fetch('/l/x/' + path, {method:method || 'GET', headers:tk ? {Authorization:'Bearer ' + tk} : {}}).then(function (r) { if (!r.ok) throw new Error('cdn ' + r.status); return r.json(); }); }); }
  var gl = API.getLesson, ll = API.listLessons, sl = API.saveLesson;
  API.getLesson = function (id) { return cdn('lesson/' + id).catch(function () { return gl.call(API, id); }); };
  API.listLessons = function (cid) { return cdn('course/' + cid).then(function (r) { if (!Array.isArray(r)) throw new Error('cdn'); return r; }).catch(function () { return ll.call(API, cid); }); };
  API.saveLesson = function (l) { return sl.apply(API, arguments).then(function (res) { if (l && l.course_id) cdnPurge(l.course_id, l.id); return res; }); };
  window.cdnPurge = function (cid, lid) { return cdn('course/' + cid + (lid ? '?lessons=' + lid : ''), 'DELETE').catch(function () {}); };
})();
function cdnPoster(u) { var m = String(u || '').match(/\/storage\/v1\/object\/public\/posters\/([A-Za-z0-9._-]+)$/); return m ? '/l/p/' + m[1] : u; }
/* ---- read cache: makes navigation instant after the first load ---- */
(function () {
  var C = {}, TTL = 5 * 60 * 1000, READS = {listCourses:1, getCourse:1, listLessons:1, getLesson:1, myEnrollments:1, myProgress:1, myLangs:1, getSettings:1, adminAnalytics:1, adminTimes:1, adminData:1};
  var INV = {saveProgress:['myProgress'], adminSetProgress:['myProgress'], adminResetOwn:['myProgress'], activateKey:['myEnrollments','myProgress','listCourses'], removeCourse:['myEnrollments','myProgress'], addLang:['myLangs'], removeLang:['myLangs'], saveSettings:['getSettings'], ttsList:[], ttsAdd:[], token:[], knownList:[], setKnown:[], saveWriting:[], updateWriting:[], myWritings:[], saveTimes:[], adminUser:[], adminData:[], createKeys:[], deleteKey:[], setRole:[], listLessonsFull:[]};
  var keep = {getUser:1, mode:1, signIn:0};
  function memo(name, fn) { return function () { var k = name + '|' + JSON.stringify([].slice.call(arguments)) + ((name === 'myProgress' && !arguments.length) || name === 'listLessons' ? '|' + TARGET : ''), e = C[k];
    if (e && Date.now() - e.t < TTL) return e.p;
    var pr = fn.apply(API, arguments); C[k] = {t:Date.now(), p:pr}; pr.catch(function () { delete C[k]; }); return pr; }; }
  Object.keys(API).forEach(function (n) {
    if (typeof API[n] !== 'function') return; var fn = API[n];
    if (READS[n]) API[n] = memo(n, fn);
    else if (n !== 'getUser') API[n] = function () {
      var inv = INV[n];
      if (!inv) { C = {}; window.CHK_CACHE = null; } else inv.forEach(function (pre) { Object.keys(C).forEach(function (k) { if (k.indexOf(pre + '|') === 0) delete C[k]; }); });
      return fn.apply(API, arguments); };
  });
  var gl = API.getLesson, gc = API.getCourse;
  API.getLesson = function (id) { if (!/^#\/admin/.test(location.hash)) for (var k in C) if (k.indexOf('listLessons|') === 0 && k.slice(-('|' + TARGET).length) === '|' + TARGET && C[k].done) { var l = C[k].done.filter(function (x) { return x.id === id; })[0]; if (l) return Promise.resolve(l); } return gl(id); };
  API.getCourse = function (id) { for (var k in C) if (k.indexOf('listCourses|') === 0 && C[k].done) { var c = C[k].done.filter(function (x) { return x.id === id; })[0]; if (c) return Promise.resolve(c); } return gc(id); };
  var ll = API.listLessons, lc = API.listCourses;
  API.listLessons = function (cid) { var p = ll(cid); var k = 'listLessons|' + JSON.stringify([cid]) + '|' + TARGET; p.then(function (r) { if (C[k]) C[k].done = r; }); return p; };
  API.listCourses = function (all) { var p = lc(all); var k = 'listCourses|' + JSON.stringify(all === undefined ? [] : [all]); p.then(function (r) { if (C[k]) C[k].done = r; }); return p; };
  /* szybki start: lista kursów z poprzedniej wizyty od razu, świeża dociąga się w tle */
  var lcNet = API.listCourses, lcSeeded = false;
  API.listCourses = function (all) {
    if (all || API.mode === 'demo') return lcNet(all);
    var p = lcNet(false); p.then(function (rows) { lsSet('ml_boot_courses', {t:Date.now(), rows:rows}); }).catch(function () {});
    if (!lcSeeded) { lcSeeded = true; var c = lsGet('ml_boot_courses', null); if (c && c.rows && c.rows.length && Date.now() - c.t < 7 * 864e5) return Promise.resolve(JSON.parse(JSON.stringify(c.rows))); }
    return p;
  };
  API.clearCache = function () { C = {}; window.CHK_CACHE = null; };
  /* Легкий покажчик уроків (content/lesson-index.json): назви й теми без завдань. Повний курс важить ~6 МБ, тож
     головна, кабінет, сторінка курсу й адмінка беруть список звідси, а повний урок вантажиться лише коли його відкривають.
     Після додавання курсу або зміни назв: python3 tools/build_lesson_index.py і підняти LIDX_V. */
  var LIDX_V = '2', lidxP = null;
  API.lessonIndex = function () {
    if (!lidxP) lidxP = API.mode === 'demo' && !window.ML_LIDX ? Promise.resolve({}) : fetch('/content/lesson-index.json?v=' + LIDX_V).then(function (r) { if (!r.ok) throw new Error('idx'); return r.json(); }).catch(function () { lidxP = null; return {}; });
    return lidxP;
  };
  API.listLessonsIdx = function (cid) {
    return API.lessonIndex().then(function (ix) {
      var a = ix[cid]; if (!a || !a.length) return API.listLessons(cid);
      return a.map(function (r) { var v = Object.assign({}, r.v); r.l.forEach(function (k) { if (k !== 'en') v[k] = [{type:'quest'}]; });
        return {id:r.id, course_id:cid, num:r.n, title:r.t[0], title_pl:r.t[1], title_en:r.t[2], grammar:r.g, scene:'', _lite:true, tasks:r.l.indexOf('en') > -1 ? [{type:'quest'}] : [], variants:v}; });
    });
  };
  API.prefetch = function () { API.listCourses(false).catch(function () {}); API.lessonIndex(); };
})();
if (API.mode === 'demo' && !API.libFail) document.getElementById('demoBar').hidden = false;
var USER = null, SETTINGS = DEFAULT_SETTINGS;
var ADMIN_MODE = true; try { ADMIN_MODE = localStorage.getItem('ml_admin_mode') !== '0'; } catch (e) {}
function isAdm() { return !!(USER && USER.role === 'admin' && ADMIN_MODE); }
function setAdminMode(on) { ADMIN_MODE = on; try { localStorage.setItem('ml_admin_mode', on ? '1' : '0'); } catch (e) {} renderNav(); if (on) location.hash = '#/admin'; else if (/^#\/admin/.test(location.hash)) location.hash = '#/'; else route(); toast(on ? t('Режим адміністратора увімкнено') : t('Ти бачиш сайт як учень'), 'info'); }

var MI = {
  home:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  cat:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
  play:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/></svg>',
  user:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  more:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};
function mActive() { var h = location.hash || '#/'; document.querySelectorAll('.mnav a[data-m]').forEach(function (a) { var m = a.dataset.m, on = m === '#/' ? (h === '#/' || h === '') : h.indexOf(m) === 0 || (m === '#/catalog' && h.indexOf('#/course') === 0) || (m === '#/trial' && h.indexOf('#/lesson') === 0); a.classList.toggle('on', on); }); }
/* роль учителя: відповідь бази запам'ятовуємо для цього акаунта, щоб пункт меню з'являвся одразу */
function tchKnown() { return !!(USER && lsGet('ml_tch', '') === USER.id); }
function tchCheck() { if (!USER || !SB()) return Promise.resolve(false); var id = USER.id; return rpc('is_teacher').then(function (t) { lsSet('ml_tch', t ? id : ''); return !!t; }).catch(function () { return tchKnown(); }); }
function tchRow() { return '<a class="mn-r" id="mnTch" href="#/teacher"><span>' + L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area') + '</span><i class="mn-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></i></a>'; }
/* меню: абонемент із кабінету + чотири великі кнопки + звичайні налаштування */
function ekMenuHtml(adm) {
  var L = L3, st = USER ? fxStreak() : null;
  var ic = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var go = '<i class="mn-go" aria-hidden="true">' + ic('<path d="M9 5l7 7-7 7"/>') + '</i>';
  var tile = function (cls, href, d, t) { return '<a class="mn-t ' + cls + '" href="' + href + '">' + ic(d) + '<b>' + t + '</b></a>'; };
  var row = function (href, t) { return '<a class="mn-r" href="' + href + '"><span>' + t + '</span>' + go + '</a>'; };
  var sw = function (id, on, t) { return '<button type="button" class="mn-r" id="' + id + '" role="switch" aria-checked="' + on + '"><span>' + t + '</span><span class="ms-sw' + (on ? ' on' : '') + '"><i></i></span></button>'; };
  var P = {chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14.5h4"/>', words:'<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v10"/><path d="M6.8 16.5 9.5 11l2.7 5.5M7.7 15h3.6"/>', book:'<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>', ppl:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>', gauge:'<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 14l4-5"/>', card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.5h18M7 15h4"/>'};
  var guide = tile('c', '#/guide', P.book, L('Граматика', 'Gramatyka', 'Grammar'));
  var top = USER
    ? '<a class="mn-p" href="#/cabinet"><span><b>' + esc(String(USER.name || USER.email || '').split(/[\s@]/)[0]) + '</b><small>' + L('Кабінет і прогрес', 'Konto i postęp', 'Account & progress') + '</small></span>' + (st ? '<span class="mn-n"><b>' + st.n + '</b><small>' + L('днів поспіль', 'dni z rzędu', 'day streak') + '</small></span>' : go) + '</a>' +
      '<div class="mn-g">' + tile('a', '#/chats', P.chat, L('Чати з героями', 'Czaty z bohaterami', 'Character chats')) + tile('b', '#/words', P.words, L('Мій словник', 'Mój słownik', 'My words')) + guide + tile('d', '#/friends', P.ppl, L('Друзі', 'Znajomi', 'Friends')) + '</div>'
    : '<div class="mn-auth"><a class="x-btn x-btn-a" href="#/register">' + L('Створити кабінет', 'Załóż konto', 'Create an account') + '</a><a class="x-btn x-btn-g" href="#/login">' + L('Увійти', 'Zaloguj się', 'Log in') + '</a></div>' +
      '<div class="mn-g">' + tile('a', '#/test', P.gauge, L('Тест рівня', 'Test poziomu', 'Level test')) + guide + '</div>';
  return '<div class="msheet mn"><div class="ms-grip" aria-hidden="true"></div>' + top + '<div class="mn-l">' +
    (USER && (adm || tchKnown()) ? tchRow() : '') +
    '<button type="button" class="mn-r" id="msFaq"><span>' + L('FAQ і навчання', 'FAQ i samouczki', 'FAQ and tours') + '</span>' + go + '</button>' +
    (adm ? row('#/admin', L('Адмін-панель', 'Panel admina', 'Admin panel')) + sw('msAdm', !!ADMIN_MODE, L('Режим адміна', 'Tryb admina', 'Admin mode')) : '') +
    row('#/pricing', USER ? L('Ціни й ключі', 'Cennik i klucze', 'Prices & keys') : L('Ціни', 'Cennik', 'Prices')) +
    '<button type="button" class="mn-r" id="msLang"><span>' + L('Мови', 'Języki', 'Languages') + '</span><em>' + esc(langName(TARGET)) + L(', підказки ', ', podpowiedzi ', ', hints ') + FLAG[LANG] + '</em>' + go + '</button>' +
    sw('msTheme', THEME !== 'dark', L('Світла тема', 'Jasny motyw', 'Light theme')) + sw('msWt', !!lsGet('ml_wt_mode', false), L('Переклад слова дотиком', 'Tłumaczenie słów dotykiem', 'Tap a word to translate')) + '</div>' +
    (USER ? '<button type="button" class="mn-out" id="msOut">' + L('Вийти', 'Wyloguj się', 'Log out') + '</button>' : '') + '</div>';
}
function renderMobileNav() {
  var n = document.getElementById('mnav'); if (!n) { n = document.createElement('nav'); n.id = 'mnav'; n.className = 'mnav'; document.body.appendChild(n); window.addEventListener('hashchange', mActive); }
  var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  n.innerHTML = '<a href="#/" data-m="#/">' + MI.home + '<span>' + L('Головна', 'Start', 'Home') + '</span></a>' +
    '<a href="#/catalog" data-m="#/catalog">' + MI.cat + '<span>' + L('Каталог', 'Katalog', 'Catalogue') + '</span></a>' +
    '<a href="#/trial" data-m="#/trial">' + MI.play + '<span>' + L('Урок', 'Lekcja', 'Lesson') + '</span></a>' +
    '<button type="button" id="mMore">' + MI.user + '<span>' + (USER ? L('Профіль', 'Profil', 'Profile') : L('Меню', 'Menu', 'Menu')) + '</span></button>';
  mActive();
  document.getElementById('mMore').onclick = function () {
    var adm = USER && USER.role === 'admin';
    var ic = function (bg, fg, d) { return '<span class="ms-ic" style="background:' + bg + ';color:' + fg + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg></span>'; };
    var P = {chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>', guide:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>',
      globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      tap:'<path d="M4 5h7M7.5 5v2c0 4-2 7-4.5 8M5.5 9c1 2.5 3 4 6 5M13 19l4-9 4 9M14.3 16.5h5.4"/>', card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>', gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>', tool:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'};
    var go = '<span class="ms-go" aria-hidden="true">›</span>';
    var sw = function (id, on, label, icon) { return '<button type="button" class="ms-row" id="' + id + '" role="switch" aria-checked="' + on + '">' + icon + '<span class="ms-l">' + label + '</span><span class="ms-sw' + (on ? ' on' : '') + '"><i></i></span></button>'; };
    var link = function (href, icon, label, extra) { return '<a class="ms-row" href="' + href + '">' + icon + '<span class="ms-l">' + label + '</span>' + (extra || '') + go + '</a>'; };
    var st = fxStreak();
    var head = USER
      ? '<div class="ms-prof"><div class="ms-top"><span class="ms-ava">' + esc((USER.name || '?')[0].toUpperCase()) + '</span><span class="ms-who"><b>' + esc(USER.name || '') + '</b><small>' + esc(USER.email || '') + '</small></span><a class="ms-fire' + (st.today ? '' : ' off') + '" href="#/cabinet" title="' + esc(L('Днів поспіль', 'Dni z rzędu', 'Day streak')) + '">🔥 ' + st.n + '</a></div><div id="contCard"></div></div>'
      : '<div class="ms-prof"><b style="font-size:17px">' + L('Вчи мову за фільмами', 'Ucz się języka z filmów', 'Learn from films') + '</b><div class="ms-auth"><a class="btn btn-red" href="#/register">' + L('Реєстрація', 'Rejestracja', 'Sign up') + '</a><a class="btn ms-ghost" href="#/login">' + L('Увійти', 'Zaloguj się', 'Log in') + '</a></div></div>';
    var w = mbox(document.documentElement.hasAttribute('data-ek') ? ekMenuHtml(adm) : '<div class="msheet ms2"><div class="ms-grip" aria-hidden="true"></div>' + head +
      (USER ? '<div class="ms-grp">' + link('#/cabinet', ic('#FFE9E1', '#C2391C', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), L('Кабінет і прогрес', 'Konto i postęp', 'Account & progress')) + '</div>' : '') +
      (USER ? '<div class="ms-h">' + L('Навчання', 'Nauka', 'Learning') + '</div><div class="ms-grp">' +
        link('#/chats', ic('#FFE9E1', '#C2391C', P.chat), L('Чати з героями', 'Czaty z bohaterami', 'Chats with characters')) +
        link('#/words', ic('#F2ECFA', '#4B2A9C', P.book), L('Мій словник', 'Mój słownik', 'My words')) +
        link('#/guide', ic('#FFF3E0', '#8A4E08', P.guide), L('Посібник з граматики', 'Poradnik gramatyczny', 'Grammar guide')) + '</div>'
        : '<div class="ms-grp">' + link('#/guide', ic('#FFF3E0', '#8A4E08', P.guide), L('Посібник з граматики', 'Poradnik gramatyczny', 'Grammar guide')) + '</div>') +
      '<div class="ms-h">' + L('Налаштування', 'Ustawienia', 'Settings') + '</div><div class="ms-grp">' +
        '<button type="button" class="ms-row" id="msLang">' + ic('#E6F4EF', '#0E7A55', P.globe) + '<span class="ms-l">' + L('Мови', 'Języki', 'Languages') + '</span><span class="ms-v">' + FLAG[TARGET] + ' · ' + L('підказки', 'podpowiedzi', 'hints') + ' ' + FLAG[LANG] + '</span>' + go + '</button>' +
        sw('msTheme', THEME !== 'dark', L('Світла тема', 'Jasny motyw', 'Light theme'), ic('#F2ECFA', '#4B2A9C', P.sun)) +
        sw('msWt', !!lsGet('ml_wt_mode', false), L('Переклад слова дотиком', 'Tłumaczenie słów dotykiem', 'Tap to translate'), ic('#F2ECFA', '#4B2A9C', P.tap)) + '</div>' +
      '<div class="ms-h">' + L('Акаунт', 'Konto', 'Account') + '</div><div class="ms-grp">' +

        link('#/pricing', ic('#FFF3E0', '#8A4E08', P.card), L('Тарифи і ключі', 'Cennik i klucze', 'Pricing & keys')) +
        (adm ? sw('msAdm', !!ADMIN_MODE, L('Режим адміна', 'Tryb admina', 'Admin mode'), ic('#EEE8F5', '#5C5470', P.gear)) + link('#/admin', ic('#EEE8F5', '#5C5470', P.tool), L('Адмін-панель', 'Panel admina', 'Admin panel'), '<span class="ms-tag">admin</span>') : '') + '</div>' +
      (USER ? '<button type="button" class="ms-out" id="msOut">' + L('Вийти', 'Wyloguj', 'Log out') + '</button>' : '') + '</div>');
    w.classList.add('msheetw');
    /* жести шторки: transform-only, за пальцем 1:1, інерція і пружний доводчик */
    (function () { var box = w.querySelector('.lbox'), grip = w.querySelector('.ms-grip');
      var natural = box.scrollHeight, VH = window.innerHeight, FULL = Math.round(VH * 0.94);
      var HALFH = Math.min(natural, FULL), OFF = FULL - HALFH;
      var pos = FULL, state = 'half', raf = 0, pend = null, drag = null;
      box.style.cssText += ';animation:none;height:' + FULL + 'px;max-height:none;will-change:transform;overscroll-behavior:contain;';
      var EASE = 'transform .42s cubic-bezier(.22,1,.36,1)';
      var apply = function () { raf = 0; if (pend != null) { box.style.transform = 'translate3d(0,' + pend + 'px,0)'; pend = null; } };
      var setPos = function (y, anim, dur) { pos = y; box.style.transition = anim ? (dur ? 'transform ' + dur + 's cubic-bezier(.22,1,.36,1)' : EASE) : 'none';
        if (anim) { if (raf) { cancelAnimationFrame(raf); raf = 0; } pend = null; box.style.transform = 'translate3d(0,' + y + 'px,0)'; } else { pend = y; if (!raf) raf = requestAnimationFrame(apply); }
        w.style.backgroundColor = ''; w.style.opacity = ''; };
      var setState = function (st, dur) { state = st; box.style.overflowY = st === 'full' ? 'auto' : 'hidden';
        if (st === 'closed') { setPos(FULL + 20, true, dur || .3); w.style.transition = 'opacity .3s ease'; w.style.opacity = '0'; setTimeout(function () { w.remove(); }, (dur || .3) * 1000); return; }
        setPos(st === 'full' ? 0 : OFF, true, dur); };
      /* старт: виїзд знизу */
      box.style.overflowY = 'hidden'; box.style.transform = 'translate3d(0,' + FULL + 'px,0)'; box.getBoundingClientRect();
      requestAnimationFrame(function () { setState('half'); });
      w.onclick = function (e) { if (e.target === w) setState('closed'); };
      var startDrag = function (y, onGrip) {
        if (state === 'full' && !onGrip && box.scrollTop > 0) { drag = null; return; }
        var m = getComputedStyle(box).transform, cur = pos; if (m && m !== 'none') { cur = +m.split(',')[5].replace(')', ''); }
        box.style.transition = 'none'; box.style.transform = 'translate3d(0,' + cur + 'px,0)'; pos = cur;
        drag = {y0: y, p0: cur, grip: onGrip, s: [{y: y, t: performance.now()}], dec: false}; };
      var moveDrag = function (y, e) { if (!drag) return; var dy = y - drag.y0;
        if (!drag.dec) { if (Math.abs(dy) < 4) return; drag.dec = true;
          if (state === 'full' && !drag.grip && dy < 0) { drag = null; return; } }
        if (e && e.cancelable) e.preventDefault();
        var p = drag.p0 + dy; if (p < 0) p = -Math.pow(-p, 0.7);
        setPos(p, false); var now = performance.now(); drag.s.push({y: y, t: now}); if (drag.s.length > 5) drag.s.shift(); };
      var endDrag = function () { if (!drag) return; var d = drag; drag = null; if (!d.dec) return;
        var a = d.s[0], z = d.s[d.s.length - 1], v = (z.t - a.t) > 0 ? (z.y - a.y) / (z.t - a.t) : 0; /* px/ms, + вниз */
        var proj = pos + v * 180, target;
        if (v > 0.6) target = state === 'full' && OFF >= 8 && pos < OFF + 60 ? 'half' : 'closed';
        else if (v < -0.6) target = 'full';
        else target = proj < OFF / 2 ? 'full' : proj < OFF + (FULL - OFF) * 0.45 ? 'half' : 'closed';
        if (target === 'half' && OFF < 8) target = proj > FULL * 0.35 ? 'closed' : 'full';
        var dist = Math.abs((target === 'full' ? 0 : target === 'half' ? OFF : FULL) - pos), sp = Math.max(Math.abs(v), 1.2);
        setState(target, Math.min(.45, Math.max(.22, dist / sp / 1000 * 2.2))); };
      box.addEventListener('touchstart', function (e) { startDrag(e.touches[0].clientY, !!e.target.closest('.ms-grip')); }, {passive: true});
      box.addEventListener('touchmove', function (e) { moveDrag(e.touches[0].clientY, e); }, {passive: false});
      box.addEventListener('touchend', endDrag); box.addEventListener('touchcancel', endDrag);
      if (grip) { grip.setAttribute('role', 'button'); grip.setAttribute('aria-label', L('Розгорнути', 'Rozwiń', 'Expand'));
        grip.addEventListener('mousedown', function (e) { e.preventDefault(); startDrag(e.clientY, true);
          var mm = function (ev) { moveDrag(ev.clientY); }, mu = function () { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu);
            if (drag && !drag.dec) { drag = null; setState(state === 'full' ? 'half' : 'full'); return; } endDrag(); };
          document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu); }); }
      w._closeSheet = function () { setState('closed'); };
    })();
    if (USER) try { fillContinue(); } catch (e) {}
    /* у меню — та сама серія, що на головній і в кабінеті */
    if (USER && w.querySelector('.mn-n')) loadActivity().then(function (a) { var b = w.querySelector('.mn-n b'); if (b) b.textContent = a.streak; }).catch(function () {});
    w.addEventListener('click', function (e) { if (e.target.closest('a')) w.remove(); });
    w.querySelector('#msLang').onclick = function () { w.remove(); langModal(false); };
    var flip = function (b) { var on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); b.querySelector('.ms-sw').classList.toggle('on', on); var v = b.querySelector('.mt-v'); if (v) v.textContent = on ? v.dataset.a : v.dataset.b; return on; };
    w.querySelector('#msTheme').onclick = function () { flip(this); toggleTheme(); };
    w.querySelector('#msWt').onclick = function () { var on = flip(this); if (window.wtSet) window.wtSet(on); else lsSet('ml_wt_mode', on); };
    var ma = w.querySelector('#msAdm'); if (ma) ma.onclick = function () { flip(this); setAdminMode(!ADMIN_MODE); };
    if (USER && !w.querySelector('#mnTch')) tchCheck().then(function (t) { var l = w.querySelector('.mn-l'); if (t && l && !w.querySelector('#mnTch')) { l.insertAdjacentHTML('afterbegin', tchRow()); l.querySelector('#mnTch').onclick = function () { w.remove(); }; } });
    var mf = w.querySelector('#msFaq'); if (mf) mf.onclick = function () { w.remove(); hbOpen(); };
    var mo = w.querySelector('#msOut'); if (mo) mo.onclick = function () { w.remove(); API.signOut().then(function () { USER = null; location.hash = '#/'; renderNav(); route(); }); };
  };
}
/* Strzałki «wstecz / dalej» jak w przeglądarce (ważne w aplikacji z ekranu głównego, gdzie przeglądarka ich nie pokazuje).
   Każdy wpis historii dostaje numer w history.state; dzięki temu wiemy, czy jest dokąd wrócić i dokąd iść dalej. */
(function () {
  var idx = 0, max = 0;
  try { var st = history.state; if (st && st.mlIdx != null) { idx = st.mlIdx; max = +(sessionStorage.getItem('ml_hmax') || idx); } else history.replaceState(Object.assign({}, st || {}, {mlIdx:0}), ''); } catch (e) {}
  function paint() { var b = document.getElementById('hBack'), f = document.getElementById('hFwd'); if (b) b.disabled = idx <= 0; if (f) f.disabled = idx >= max; }
  function save() { try { sessionStorage.setItem('ml_hmax', String(max)); } catch (e) {} }
  window.addEventListener('hashchange', function () {
    var st = null; try { st = history.state; } catch (e) {}
    if (st && st.mlIdx != null) idx = st.mlIdx;                       /* wstecz / dalej */
    else { idx = idx + 1; max = idx; try { history.replaceState(Object.assign({}, st || {}, {mlIdx:idx}), ''); } catch (e) {} } /* nowa strona: «dalej» znika */
    save(); paint();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#hBack,#hFwd'); if (!t || t.disabled) return;
    if (t.id === 'hBack') history.back(); else history.forward();
  });
  document.addEventListener('DOMContentLoaded', paint); paint();
})();
function renderNav() {
  lsSet('ml_boot_u', USER ? {id:USER.id, email:USER.email, name:USER.name, role:USER.role, gender:USER.gender || ''} : null);
  var links = '<a href="#/">' + tx({uk:'Головна', pl:'Start', en:'Home'}) + '</a><a href="#/catalog">' + tx({uk:'Каталог', pl:'Katalog', en:'Catalogue'}) + '</a><a href="#/trial">' + tx({uk:'Пробний урок', pl:'Lekcja próbna', en:'Trial lesson'}) + '</a>' + (USER ? '' : '<a href="#/test">' + tx({uk:'Тест рівня', pl:'Test poziomu', en:'Level test'}) + '</a>') + '<a href="#/guide">' + tx({uk:'Посібник', pl:'Poradnik', en:'Guide'}) + '</a>' + (USER ? '<a href="#/chats">' + tx({uk:'Чати', pl:'Czaty', en:'Chats'}) + '</a><a href="#/words">' + tx({uk:'Словник', pl:'Słownik', en:'Words'}) + '</a>' : '') + '<a href="#/pricing">' + tx({uk:'Тарифи', pl:'Cennik', en:'Pricing'}) + '</a>';
  if (USER) links += '<a href="#/cabinet">' + tx({uk:'Кабінет', pl:'Konto', en:'Account'}) + '</a>';
  if (isAdm()) links += '<a href="#/admin" style="color:var(--nav-admin)">' + tx({uk:'Адмін', pl:'Admin', en:'Admin'}) + '</a>';
  document.getElementById('navlinks').innerHTML = links;
  var adm = (USER && USER.role === 'admin') ? '<button class="tgl admsw' + (ADMIN_MODE ? ' on' : '') + '" type="button" id="admSw" title="' + t('Режим адміністратора') + '">⚙ ' + (ADMIN_MODE ? t('Адмін: увімк.') : t('Адмін: вимк.')) + '</button>' : '';
  var tg = adm + '<div class="row" style="gap:6px"><button class="tgl langbtn" type="button" id="langBtn" title="' + t('Обери мови') + '">🎬 ' + FLAG[TARGET] + ' · 💬 ' + FLAG[LANG] + '</button><button class="tgl" type="button" id="themeBtn" aria-label="' + (THEME === 'dark' ? t('Світла тема') : t('Темна тема')) + '">' + (THEME === 'dark' ? '☀' : '☾') + '</button></div>';
  document.getElementById('navuser').innerHTML = tg + (USER
    ? '<a class="userchip" href="#/cabinet" style="text-decoration:none"><span class="ava">' + esc((USER.name || '?')[0].toUpperCase()) + '</span><span class="muted" style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(USER.name) + t('</span></a><button class="btn btn-ghost btn-sm" type="button" id="logoutBtn">Вийти</button>')
    : t('<a class="btn btn-ghost btn-sm" href="#/login">Увійти</a><a class="btn btn-red btn-sm" href="#/register">Реєстрація</a>'));
  document.getElementById('langBtn').onclick = function () { langModal(false); };
  document.getElementById('themeBtn').onclick = toggleTheme;
  var asw = document.getElementById('admSw'); if (asw) asw.onclick = function () { setAdminMode(!ADMIN_MODE); };
  renderMobileNav();
  var lb = document.getElementById('logoutBtn');
  if (lb) lb.onclick = function () { API.signOut().then(function () { USER = null; toast(t('Ви вийшли з акаунта')); location.hash = '#/'; renderNav(); route(); }); };
}

/* ================= views ================= */
function heroSvg() {
  return '<svg class="scene" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="glow" cx="62%" cy="40%" r="45%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".5" stop-color="#8b5cf6" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1230"/><stop offset="1" stop-color="#050409"/></linearGradient></defs><rect width="800" height="500" fill="url(#floor)"/><rect width="800" height="500" fill="url(#glow)"/><rect x="90" y="70" width="150" height="190" rx="75" fill="#0c0a1a" stroke="#3a2f63" stroke-width="4"/><g transform="translate(470 150) rotate(-12)"><rect width="140" height="92" rx="6" fill="#efe2c4"/><path d="M0 6 L70 54 L140 6" fill="none" stroke="#c9b48a" stroke-width="3"/><circle cx="70" cy="56" r="15" fill="#b3202f"/></g><g fill="#ffe7a8"><circle cx="440" cy="120" r="2.5"/><circle cx="640" cy="110" r="2"/><circle cx="610" cy="280" r="2.5"/></g><g fill="#05040a"><circle cx="300" cy="250" r="44"/><path d="M210 500 C210 380 240 310 300 300 C360 310 392 380 392 500 Z"/></g></svg>';
}
function isFreeCourse(c) { return !!c && /^\s*(0|free|darmo|za darmo|безкошт)/i.test(String(c.price || '')); }
/* курси на акаунті: у каталозі замість ціни — «Активовано» */
var OWNED = {};
function ownedTxt() { return tx({uk:'Активовано ✓', pl:'Aktywowano ✓', en:'Activated ✓'}); }
(function () {
  var me = API.myEnrollments;
  function paint() { Object.keys(OWNED).forEach(function (id) { document.querySelectorAll('a[href="#/course/' + id + '"] .film-meta b, a[href="#/course/' + id + '"] .pr').forEach(function (el) { if (el.textContent !== ownedTxt()) { el.textContent = ownedTxt(); el.classList.add('owned'); } }); }); }
  API.myEnrollments = function () { return me.apply(API, arguments).then(function (ids) { var o = {}; (ids || []).forEach(function (id) { o[id] = 1; }); OWNED = o; setTimeout(paint, 0); return ids; }); };
  new MutationObserver(function () { if (Object.keys(OWNED).length) paint(); }).observe(document.getElementById('app') || document.body, {childList:true, subtree:true});
  window.addEventListener('hashchange', function () { if (typeof USER !== 'undefined' && USER) API.myEnrollments().catch(function () {}); else OWNED = {}; });
  setTimeout(function () { if (typeof USER !== 'undefined' && USER) API.myEnrollments().catch(function () {}); }, 1200);
})();
function kursyN(n) { var a = Math.abs(n) % 100, b = a % 10, few = b >= 2 && b <= 4 && (a < 12 || a > 14); return L3(n % 10 === 1 && a !== 11 ? 'курс' : few ? 'курси' : 'курсів', n === 1 ? 'kurs' : few ? 'kursy' : 'kursów', n === 1 ? 'course' : 'courses'); }
function priceTxt(c) { if (c && OWNED[c.id]) return ownedTxt(); return isFreeCourse(c) ? tx({uk:'Безкоштовно', pl:'Za darmo', en:'Free'}) : (c.price || ''); }
function posterHtml(c, small) {
  var cls = POSTER_CLASSES.indexOf(c.poster) > -1 ? c.poster : 'p1', art = c.poster_url && /^https:\/\//.test(c.poster_url) ? cdnPoster(c.poster_url).replace(/[()'"\s]/g, encodeURIComponent) : POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : '';
  return '<div class="poster ' + cls + (art ? ' art" style="background-image:linear-gradient(to top,#000c 0,#0006 30%,#0000 55%),url(' + art + ')' + (small ? ';width:120px;flex:0 0 120px;padding:10px' : '') + '"' : '"' + (small ? ' style="width:120px;flex:0 0 120px;padding:10px"' : '')) + '><span class="perf l"></span><span class="perf r"></span>' +
    (small ? '' : '<span class="tag">' + (c.kind === 'series' ? t('СЕРІАЛ') : t('ФІЛЬМ')) + ' · ' + esc(c.level) + '</span>' + (c.lessons_count ? (isFreeCourse(c) ? '<span class="tag new">' + tx({uk:'БЕЗКОШТОВНО', pl:'ZA DARMO', en:'FREE'}) + '</span>' : '') : t('<span class="tag new">СКОРО</span>'))) +
    '<div class="ptitle"' + (small ? ' style="font-size:14px"' : '') + '>' + esc(tr(c, 'title')) + '</div></div>';
}
function catalogGrid(courses) {
  if (!courses.length) return t('<div class="empty">Курсів поки немає. Адміністратор може додати їх в адмін-панелі.</div>');
  return '<div class="grid-films">' + courses.map(function (c) {
    return '<a class="film" href="#/course/' + esc(c.id) + '">' + posterHtml(c) + '<div class="film-meta"><span>' + (c.lessons_count || 0) + t(' уроків</span><b>') + esc(priceTxt(c)) + '</b></div></a>';
  }).join('') + '</div>';
}
function pricingHtml() {
  var s = LS();
  return '<div class="prices">' + [1,2,3].map(function (i) {
    var best = i === 2;
    return '<div class="price' + (best ? ' best' : '') + '">' + (best ? t('<span class="ribbon">НАЙПОПУЛЯРНІШИЙ</span>') : '') +
      '<span class="eyebrow">' + esc(s['plan' + i + '_name']) + '</span><div class="amount">' + esc(s['plan' + i + '_price']) + '</div><p class="muted">&nbsp;</p><ul>' +
      String(s['plan' + i + '_text'] || '').split('\n').filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
      '</ul><a class="btn ' + (best ? 'btn-red' : 'btn-ghost') + t('" href="#/buy">Купити ключ</a></div>');
  }).join('') + '</div>';
}
function faqHtml() {
  return '<div class="faq">' + String(LS().faq || '').split('\n').filter(Boolean).map(function (line, i) {
    var p = line.split('|'); return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(p[0]) + '</summary><p>' + esc(p.slice(1).join('|')) + '</p></details>';
  }).join('') + '</div>';
}

function viewHome() {
  return API.listCourses(false).then(function (courses) {
    var s = LS();
    $app.innerHTML =
      '<section class="hero"><div><div id="contCard"></div><div class="eyebrow">' + esc(s.hero_eyebrow) + '</div>' +
      '<h1 style="margin-top:18px"><span class="w">' + esc(s.hero_w1) + '</span><span class="w">' + esc(s.hero_w2) + '</span><span class="w">' + esc(s.hero_w3) + '</span></h1>' +
      '<div class="hero-sub">WATCH · UNDERSTAND · SPEAK</div><p class="lead">' + esc(s.hero_lead) + '</p>' +
      '<div class="hero-cta"><a class="btn btn-red" href="' + (USER ? '#/cabinet' : '#/register') + '"><span class="play"></span>' + (USER ? t('Мій кабінет') : t('Створити кабінет')) + t('</a><a class="btn btn-ghost" href="#/trial">Пробний урок безкоштовно</a></div>') +
      t('<div class="hero-meta"><div><b>15 хв</b>на день</div><div><b>') + courses.length + t('</b>марафонів</div><div><b>6 типів</b>завдань</div></div></div>') +
      '<div><div class="screen">' + heroSvg() + '<div class="tc"><i></i>REC · 00:14:32</div><div class="lvl">SUBTITLES CHALLENGE · A2</div><div class="sub">You are a <span class="gap">wizard</span>, Harry.</div><div class="progressbar"><i></i></div></div></div></section>' +
      t('<section><div class="sec-head"><div class="eyebrow">Як це працює</div><h2>Від квитка до першої розмови</h2></div><div class="steps">') +
      [[t('Купуєш ключ'),t('Обираєш фільм, пакет або підписку.')],[t('Активуєш'),t('Вводиш код у кабінеті.')],[t('Відкриваєш марафон'),t('Уроки за сценами фільму.')],[t('Виконуєш завдання'),t('Слова, аудіо, субтитри, граматика, говоріння.')],[t('Бачиш прогрес'),t('Статистика й бали в кабінеті.')]].map(function (x) { return '<div class="step"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>'; }).join('') +
      '</div></section>' +
      t('<section><div class="sec-head"><div class="eyebrow">Каталог</div><h2>Фільми та серіали</h2></div>') + catalogGrid(courses) + '</section>' +
      t('<section id="pricing"><div class="sec-head"><div class="eyebrow">Тарифи</div><h2>Обери свій квиток</h2></div>') + pricingHtml() + '</section>' +
      t('<section><div class="sec-head"><div class="eyebrow">FAQ</div><h2>Питання та відповіді</h2></div>') + faqHtml() + '</section>';
    fillContinue();
  });
}
function fillContinue() {
  var host = document.getElementById('contCard'); if (!host) return;
  var r = null; try { r = JSON.parse(localStorage.getItem('ml_resume') || 'null'); } catch (e) {}
  function show(l, c, idx, n) {
    if (!l || !lessonTasks(l) || !document.getElementById('contCard')) return;
    var pct = n ? Math.round(idx / n * 100) : 0;
    host.innerHTML = '<a class="contc" href="#/lesson/' + esc(l.id) + '"><span class="cc-play">▶</span><span class="cc-txt"><span class="eyebrow">' + (idx ? tx({uk:'Продовжити', pl:'Kontynuuj', en:'Continue'}) : tx({uk:'Наступний урок', pl:'Następna lekcja', en:'Next lesson'})) + '</span><b>' + esc(c ? tr(c, 'title') : '') + ' · ' + tx({uk:'Урок', pl:'Lekcja', en:'Lesson'}) + ' ' + l.num + '</b><span class="muted small">' + esc(tr(l, 'title')) + (idx ? ' · ' + tx({uk:'завдання', pl:'zadanie', en:'task'}) + ' ' + (idx + 1) + ' / ' + n : '') + '</span></span><i class="cc-bar"><i style="width:' + pct + '%"></i></i></a>';
  }
  function byLesson(lid, idx, n) { return API.getLesson(lid).then(function (l) { if (!l) return false; return API.getCourse(l.course_id).then(function (c) { show(l, c, idx, n); return true; }); }); }
  var p = r && r.tg === TARGET && r.lid ? byLesson(r.lid, r.idx || 0, r.n || 0).catch(function () { return false; }) : Promise.resolve(false);
  p.then(function (okd) {
    if (okd || !USER) return;
    return API.myEnrollments().then(function (cids) {
      if (!cids.length) return;
      return Promise.all([API.listLessonsIdx(cids[0]), API.myProgress(), API.getCourse(cids[0])]).then(function (x) {
        var done = {}; x[1].forEach(function (pp) { done[pp.lesson_id] = 1; });
        var nx = x[0].filter(function (l) { return !done[l.id] && lessonTasks(l); })[0]; if (nx) show(nx, x[2], 0, 0);
      });
    });
  }).catch(function () {});
}
function viewCatalog() { return API.listCourses(false).then(function (c) { $app.innerHTML = t('<div class="page"><div class="sec-head"><div class="eyebrow">Каталог</div><h2>Фільми та серіали</h2></div>') + catalogGrid(c) + '</div>'; }); }
function viewPricing() { $app.innerHTML = t('<div class="page"><div class="sec-head"><div class="eyebrow">Тарифи</div><h2>Обери свій квиток</h2></div>') + pricingHtml() + t('<div class="sec-head" style="margin-top:30px"><h2>Питання та відповіді</h2></div>') + faqHtml() + '</div>'; return Promise.resolve(); }
function viewBuy() {
  $app.innerHTML = t('<div class="page"><div class="sec-head"><div class="eyebrow">Купівля ключа</div><h2>Як отримати ключ доступу</h2><p class="lead">') + esc(LS().buy_info) + '</p></div>' + pricingHtml() +
    t('<div class="panel" style="max-width:560px"><h3>Уже маєш ключ?</h3><p class="muted" style="margin-block:8px 14px">Активуй його в особистому кабінеті.</p><a class="btn btn-red" href="') + (USER ? '#/cabinet' : '#/register') + '">' + (USER ? t('Перейти до кабінету') : t('Створити кабінет')) + '</a></div></div>';
  return Promise.resolve();
}

try { if (API.sb) API.sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY' && location.hash !== '#/reset') location.hash = '#/reset'; }); } catch (e) {}
function viewForgot() {
  var L = function (u, p, e) { return tx({uk:u, pl:p, en:e}); };
  $app.innerHTML = '<div class="page"><div class="authbox panel"><div class="eyebrow">' + L('Відновлення пароля', 'Odzyskiwanie hasła', 'Password reset') + '</div><h2 style="font-size:30px;margin-block:10px 12px">' + L('Забули пароль?', 'Nie pamiętasz hasła?', 'Forgot your password?') + '</h2>' +
    '<p class="muted" style="margin-bottom:16px">' + L('Вкажи пошту акаунта — надішлемо посилання для нового пароля.', 'Podaj e-mail konta — wyślemy link do ustawienia nowego hasła.', 'Enter your account email and we’ll send a link to set a new password.') + '</p>' +
    '<form class="form" id="fgForm" novalidate><label class="fl" for="fgEmail">' + L('Пошта', 'E-mail', 'Email') + '<input class="inp-s" id="fgEmail" type="email" autocomplete="email" required></label>' +
    '<button class="btn btn-red" type="submit" style="justify-content:center">' + L('Надіслати посилання', 'Wyślij link', 'Send link') + '</button><div class="msg" id="fgMsg" role="status"></div></form>' +
    '<p class="muted small" style="margin-top:14px"><a href="#/login">← ' + L('Назад до входу', 'Wróć do logowania', 'Back to log in') + '</a></p></div></div>';
  document.getElementById('fgForm').onsubmit = function (e) {
    e.preventDefault(); var email = document.getElementById('fgEmail').value.trim(), msg = document.getElementById('fgMsg'), btn = this.querySelector('button');
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.className = 'msg err'; msg.textContent = t('Введи коректну пошту, напр. name@gmail.com'); return; }
    if (API.mode === 'demo' || !API.sb) { msg.className = 'msg'; msg.textContent = L('У демо-режимі листи не надсилаються.', 'W trybie demo e-maile nie są wysyłane.', 'Emails are not sent in demo mode.'); return; }
    btn.disabled = true; msg.className = 'msg'; msg.textContent = t('Зачекай…');
    API.sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + '/#/reset'}).then(function (r) {
      if (r.error && !/rate|limit|seconds/i.test(r.error.message)) throw r.error;
      msg.className = 'msg ok'; msg.textContent = r.error ? L('Лист уже надіслано. Зачекай хвилину перед повторною спробою.', 'Link już wysłany. Poczekaj minutę przed kolejną próbą.', 'Link already sent. Wait a minute before trying again.') : L('Готово! Якщо акаунт з цією поштою існує, лист уже в дорозі. Перевір також «Спам».', 'Gotowe! Jeśli konto z tym adresem istnieje, link jest już w drodze. Sprawdź też folder Spam.', 'Done! If an account with this email exists, the link is on its way. Check your spam folder too.');
    }).catch(function (err) { btn.disabled = false; msg.className = 'msg err'; msg.textContent = err.message || String(err); });
  };
  return Promise.resolve();
}
function viewReset() {
  var L = function (u, p, e) { return tx({uk:u, pl:p, en:e}); };
  $app.innerHTML = '<div class="page"><div class="authbox panel"><div class="eyebrow">' + L('Новий пароль', 'Nowe hasło', 'New password') + '</div><h2 style="font-size:30px;margin-block:10px 16px">' + L('Встанови новий пароль', 'Ustaw nowe hasło', 'Set a new password') + '</h2>' +
    '<form class="form" id="rsForm" novalidate><label class="fl" for="rsP1">' + L('Новий пароль (мінімум 6 символів)', 'Nowe hasło (min. 6 znaków)', 'New password (min. 6 characters)') + '<input class="inp-s" id="rsP1" type="password" autocomplete="new-password" required></label>' +
    '<label class="fl" for="rsP2">' + L('Повтори пароль', 'Powtórz hasło', 'Repeat password') + '<input class="inp-s" id="rsP2" type="password" autocomplete="new-password" required></label>' +
    '<button class="btn btn-red" type="submit" style="justify-content:center">' + L('Зберегти пароль', 'Zapisz hasło', 'Save password') + '</button><div class="msg" id="rsMsg" role="status"></div></form></div></div>';
  document.getElementById('rsForm').onsubmit = function (e) {
    e.preventDefault(); var a = document.getElementById('rsP1').value, b = document.getElementById('rsP2').value, msg = document.getElementById('rsMsg');
    if (a.length < 6) { msg.className = 'msg err'; msg.textContent = t('Пароль має містити щонайменше 6 символів.'); return; }
    if (a !== b) { msg.className = 'msg err'; msg.textContent = L('Паролі не збігаються.', 'Hasła nie są takie same.', 'Passwords don’t match.'); return; }
    if (!API.sb) { msg.className = 'msg err'; msg.textContent = 'Demo'; return; }
    msg.className = 'msg'; msg.textContent = t('Зачекай…');
    API.sb.auth.updateUser({password: a}).then(function (r) {
      if (r.error) throw r.error;
      return API.getUser().then(function (u) { USER = u; renderNav(); toast(L('Пароль змінено!', 'Hasło zmienione!', 'Password changed!')); location.hash = '#/cabinet'; });
    }).catch(function (err) { msg.className = 'msg err'; msg.textContent = /session|JWT|missing/i.test(err.message || '') ? L('Посилання застаріло. Запроси нове.', 'Link wygasł. Poproś o nowy.', 'The link has expired. Request a new one.') + ' ' : (err.message || String(err)); if (/session|JWT|missing/i.test(err.message || '')) msg.innerHTML += '<a href="#/forgot">' + L('Надіслати знову', 'Wyślij ponownie', 'Send again') + '</a>'; });
  };
  return Promise.resolve();
}
function viewAuth(mode) {
  if (USER) { location.hash = '#/cabinet'; return Promise.resolve(); }
  var reg = mode === 'register';
  $app.innerHTML = '<div class="page"><div class="authbox panel"><div class="eyebrow">' + (reg ? t('Новий кабінет') : t('Вхід')) + '</div><h2 style="font-size:32px;margin-block:10px 20px">' + (reg ? t('Створи свій кабінет') : t('З поверненням!')) + '</h2>' +
    '<form class="form" id="authForm" novalidate>' +
    (reg ? t('<label class="fl" for="aName">Ім\'я<input class="inp-s" id="aName" autocomplete="name" required></label>') : '') +
    (reg ? '<label class="fl" for="aGender">' + tx({uk:'Як до тебе звертатися в історіях (необов\'язково)', pl:'Jak zwracać się do ciebie w historiach (opcjonalnie)', en:'How stories address you (optional)'}) + '<select class="inp-s" id="aGender"><option value="">' + tx({uk:'Не вказувати', pl:'Nie podawać', en:'Prefer not to say'}) + '</option><option value="m">' + tx({uk:'Він (я зробив)', pl:'On (zrobiłem)', en:'He'}) + '</option><option value="f">' + tx({uk:'Вона (я зробила)', pl:'Ona (zrobiłam)', en:'She'}) + '</option></select></label>' : '') +
    t('<label class="fl" for="aEmail">Пошта<input class="inp-s" id="aEmail" type="email" autocomplete="email" required></label>') +
    t('<label class="fl" for="aPass">Пароль') + (reg ? t(' (мінімум 6 символів)') : '') + '<input class="inp-s" id="aPass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" required></label>' +
    (reg ? '' : '<a href="#/forgot" class="small" style="justify-self:end;margin-top:-4px">' + tx({uk:'Забули пароль?', pl:'Nie pamiętasz hasła?', en:'Forgot password?'}) + '</a>') +
    '<button class="btn btn-red" type="submit" style="justify-content:center">' + (reg ? t('Зареєструватися') : t('Увійти')) + '</button><div class="msg" id="aMsg" role="status"></div></form>' +
    '<p class="muted small" style="margin-top:14px">' + (reg ? t('Вже є акаунт? <a href="#/login">Увійти</a>') : t('Ще немає акаунта? <a href="#/register">Створити кабінет</a>')) + '</p>' +
    (API.mode === 'demo' && !reg ? t('<p class="hint" style="margin-top:10px">Демо: адмін admin@movielang.demo / admin123, учень olena@example.com / demo123</p>') : '') + '</div></div>';
  document.getElementById('authForm').onsubmit = function (e) {
    e.preventDefault();
    var email = document.getElementById('aEmail').value, pass = document.getElementById('aPass').value, msg = document.getElementById('aMsg');
    var name = reg ? document.getElementById('aName').value.trim() : '';
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.className = 'msg err'; msg.textContent = t('Введи коректну пошту, напр. name@gmail.com'); return; }
    if (pass.length < 6) { msg.className = 'msg err'; msg.textContent = t('Пароль має містити щонайменше 6 символів.'); return; }
    if (reg && !name) { msg.className = 'msg err'; msg.textContent = t('Вкажи своє ім\'я.'); return; }
    msg.className = 'msg'; msg.textContent = t('Зачекай…');
    (reg ? API.signUp(email, pass, name, document.getElementById('aGender').value) : API.signIn(email, pass)).then(function (u) {
      if (u && u.pending) { msg.className = 'msg ok'; msg.textContent = t('Акаунт створено! Перевір пошту (і папку «Спам»), натисни посилання з листа, потім увійди.'); document.getElementById('authForm').querySelector('button[type=submit]').disabled = true; return; }
      USER = u; renderNav(); toast(reg ? t('Кабінет створено!') : t('Вхід виконано')); location.hash = u && u.role === 'admin' ? '#/admin' : '#/cabinet';
    }).catch(function (err) { msg.className = 'msg err'; msg.textContent = err.message; });
  };
  return Promise.resolve();
}

function requireUser() { if (!USER) { location.hash = '#/login'; toast(t('Спершу увійди в акаунт'), 'info'); return false; } return true; }

function viewCabinet() {
  if (!requireUser()) return Promise.resolve();
  return Promise.all([API.listCourses(true), API.myEnrollments(), API.myProgress('en'), API.myProgress('pl'), API.myProgress('uk'), API.myLangs()]).then(function (r) {
    var byT = {en:r[2], pl:r[3], uk:r[4]}, elangs = r[5];
    var courses = r[0], enr = r[1], started, prog;
    var lessonPromises = enr.map(function (cid) { return API.listLessonsIdx(cid); });
    return Promise.all(lessonPromises).then(function (lessonLists) {
      var doneIds = {};
      var lessonIdsOf = {}; enr.forEach(function (cid, i) { lessonIdsOf[cid] = lessonLists[i].map(function (l) { return l.id; }); });
      function langsOf(cid) { var ids = lessonIdsOf[cid] || []; return LANGS.filter(function (l) { var row = elangs.filter(function (e) { return e.course_id === cid && e.target === l; })[0]; return row ? !row.hidden : byT[l].some(function (p) { return ids.indexOf(p.lesson_id) > -1; }); }); }
      started = LANGS.filter(function (l) { return enr.some(function (cid) { return langsOf(cid).indexOf(l) > -1; }); });
      if (!CAB_T || started.indexOf(CAB_T) < 0) CAB_T = started.indexOf(TARGET) > -1 ? TARGET : (started[0] || TARGET);
      var visIds = []; enr.forEach(function (cid) { if (langsOf(cid).indexOf(CAB_T) > -1) visIds = visIds.concat(lessonIdsOf[cid]); });
      prog = byT[CAB_T].filter(function (p) { return visIds.indexOf(p.lesson_id) > -1; }); doneIds = {}; prog.forEach(function (p) { doneIds[p.lesson_id] = p; });
      var avg = prog.length ? Math.round(prog.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / prog.length) : 0;
      var xp = prog.reduce(function (a, p) { return a + Math.round((+p.score || 0) / 10) * 10; }, 0);
      var days = {}; prog.forEach(function (p) { days[(p.completed_at || '').slice(0, 10)] = 1; });
      var allLessons = {}; lessonLists.forEach(function (ls) { ls.forEach(function (l) { allLessons[l.id] = l; }); });
      var my = enr.map(function (cid, i) { var c = courses.filter(function (x) { return x.id === cid; })[0]; if (!c) return ''; var ls = lessonLists[i], ids = lessonIdsOf[cid], cl = langsOf(cid);
        var rows = cl.map(function (l) { var pr = byT[l].filter(function (p) { return ids.indexOf(p.lesson_id) > -1; }), avail = ls.filter(function (x) { return l === 'en' || (x.variants && x.variants[l] && x.variants[l].length); }).length || ls.length, d = pr.length, pct = avail ? Math.round(d / avail * 100) : 0, av = d ? Math.round(pr.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / d) : 0;
          return '<div class="lprog"><button type="button" class="lgo" data-go-c="' + esc(cid) + '" data-go-l="' + l + '"><span class="lflag">' + FLAG[l] + '</span><span class="lname">' + esc(langName(l)) + '</span><span class="lbar"><i style="width:' + pct + '%;background:' + (pct === 100 ? 'var(--ok)' : 'linear-gradient(90deg,var(--progress-1),var(--progress-2))') + '"></i></span><b>' + d + ' / ' + avail + (d ? ' · ' + av + '%' : '') + '</b></button>' + (d >= avail ? '<span class="ldel ldone" title="' + tx({uk:'Марафон цією мовою завершено, результат зберігається назавжди', pl:'Maraton w tym języku ukończony, wynik zostaje na zawsze', en:'Marathon completed in this language, the result stays forever'}) + '">🏁</span>' : '<button type="button" class="ldel" title="' + tx({uk:'Видалити результати', pl:'Usuń wyniki', en:'Delete results'}) + '" data-del-c="' + esc(cid) + '" data-del-l="' + l + '">✕</button>') + '</div>'; }).join('');
        if (!cl.length) rows = '<p class="muted small">' + tx({uk:'Обери мову, щоб почати цей марафон.', pl:'Wybierz język, aby zacząć ten maraton.', en:'Choose a language to start this marathon.'}) + '</p>';
        var dn = ls.filter(function (x) { return doneIds[x.id]; }).length, open = i === 0 && dn > 0;
        return '<details class="cprog cfold" data-q="' + esc((tr(c, 'title') + ' ' + (c.title || '') + ' ' + (c.title_pl || '')).toLowerCase()) + '"' + (open ? ' open' : '') + '><summary class="top"><span class="cf-t">' + esc(tr(c, 'title')) + '</span><span class="cf-m">' + (cl.map(function (l) { return FLAG[l]; }).join(' ') || '—') + ' · ' + dn + ' / ' + ls.length + '</span></summary>' +
          '<div class="cf-b"><a class="cf-open" href="#/course/' + esc(c.id) + '">' + tx({uk:'Відкрити марафон', pl:'Otwórz maraton', en:'Open marathon'}) + ' ›</a>' + rows + (cl.length < 3 ? '<button type="button" class="btn btn-ghost btn-sm" data-add-c="' + esc(cid) + '">+ ' + tx({uk:'Додати мову', pl:'Dodaj język', en:'Add a language'}) + '</button>' : '') + '</div></details>'; }).join('');
      if (enr.length > 3) my = '<input type="search" class="inp cf-search" id="mySearch" placeholder="' + esc(tx({uk:'Пошук марафону…', pl:'Szukaj maratonu…', en:'Search marathons…'})) + '" aria-label="' + esc(tx({uk:'Пошук марафону', pl:'Szukaj maratonu', en:'Search marathons'})) + '">' + my + '<p class="muted small cf-none" hidden>' + tx({uk:'Нічого не знайдено.', pl:'Nic nie znaleziono.', en:'Nothing found.'}) + '</p>';
      var recent = prog.slice().sort(function (a, b) { return (b.completed_at || '').localeCompare(a.completed_at || ''); }).slice(0, 6).map(function (p) { var l = allLessons[p.lesson_id]; return '<div><span>' + esc(l ? l.num + '. ' + tr(l, 'title') : t('Урок')) + '</span><b class="score">' + esc(scoreTxt(p)) + '</b></div>'; }).join('');
      var medals = [[prog.length >= 1, '1', t('Перший урок')], [prog.length >= 5, '5', t('П\'ять уроків')], [Object.keys(days).length >= 3, '3🔥', t('Три дні навчання')], [avg >= 90 && prog.length > 0, '★', t('Точність 90%+')], [enr.length >= 2, '2', t('Два марафони')], [lessonLists.some(function (ls) { return ls.length && ls.every(function (l) { return doneIds[l.id]; }); }), '🏁', t('Марафон пройдено')]];
      $app.innerHTML = t('<div class="page"><div class="sec-head"><div class="eyebrow">Особистий кабінет</div><h2>Привіт, ') + esc(USER.name) + '!</h2></div>' +
        '<div class="dash"><aside class="dside"><div class="user"><div class="ava">' + esc(USER.name[0].toUpperCase()) + '</div><div><b>' + esc(USER.name) + '</b><small>' + esc(USER.email) + '</small></div></div>' +
        t('<form class="form" id="keyForm" novalidate><label class="fl" for="keyInput">Активувати ключ<input class="inp" id="keyInput" placeholder="XXXX-XXXX-XXXX" maxlength="14" autocomplete="off" style="font-size:15px;padding:11px 12px"></label><button class="btn btn-red btn-sm" type="submit" style="justify-content:center">Активувати</button><div class="msg small" id="keyMsg" role="status"></div>') +
        (API.mode === 'demo' ? t('<p class="hint">Демо-ключ: HPS1-7KQ4-WZ9M</p>') : '') + '</form>' +
        (isAdm() ? t('<a class="btn btn-ghost btn-sm" href="#/admin" style="justify-content:center">Адмін-панель</a>') : '') + '</aside>' +
        '<div class="dmain">' + (started.length > 1 ? '<div class="cabtabs">' + started.map(function (l) { var pr = byT[l], av = pr.length ? Math.round(pr.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / pr.length) : 0; return '<button type="button" class="cabtab' + (l === CAB_T ? ' on' : '') + '" data-cab="' + l + '"><b>' + FLAG[l] + '</b><span>' + esc(langName(l)) + '</span><small>' + pr.length + ' ' + tx({uk:'уроків', pl:'lekcji', en:'lessons'}) + (pr.length ? ' · ' + av + '%' : '') + '</small></button>'; }).join('') + '</div>' : (started.length ? '<p class="eyebrow" style="margin-bottom:12px">' + FLAG[CAB_T] + ' · ' + esc(langName(CAB_T)) + '</p>' : '')) + '<div class="stats"><div class="stat"><b>' + prog.length + t('</b><span>уроків пройдено</span></div><div class="stat"><b>') + avg + t('%</b><span>середній бал</span></div><div class="stat"><b>') + xp + t('</b><span>XP набрано</span></div><div class="stat"><b>') + Object.keys(days).length + t('</b><span>днів навчання</span></div></div>') +
        t('<div class="rows"><div class="box"><h4>Мої марафони</h4>') + (my || t('<div class="empty small">Марафонів ще немає. Активуй ключ або <a href="#/trial">пройди пробний урок</a>.</div>')) + t('<a class="btn btn-ghost btn-sm" href="#/catalog" style="justify-self:start">Каталог курсів</a></div>') +
        t('<div class="box"><h4>Досягнення</h4>') + '<a class="btn btn-red btn-sm ach-go" href="#/achievements">🏆 ' + tx({uk:'Мої нагороди і сертифікати', pl:'Moje nagrody i certyfikaty', en:'My rewards and certificates'}) + '</a>' + t('<div class="ach">') + medals.map(function (m) { return '<div class="medal' + (m[0] ? '' : ' off') + '"><span class="m" style="border-color:' + (m[0] ? 'var(--gold)' : 'var(--dim)') + ';color:' + (m[0] ? 'var(--gold)' : 'var(--dim)') + '">' + m[1] + '</span>' + m[2] + '</div>'; }).join('') + '</div>' +
        t('<h4>Останні уроки</h4><div class="done-list">') + (recent || t('<span class="muted">Ще немає пройдених уроків</span>')) + '</div></div></div></div></div></div>';
      renderWritings(document.querySelector('.dmain')); processPendingWritings();
      document.querySelectorAll('[data-go-c]').forEach(function (b) { b.onclick = function () { setLangs(b.dataset.goL, LANG); location.hash = '#/course/' + b.dataset.goC; }; });
      document.querySelectorAll('[data-add-c]').forEach(function (b) { b.onclick = function () { var cid = b.dataset.addC; pickTargetModal(tx({uk:'Яку мову додати до марафону?', pl:'Jaki język dodać do maratonu?', en:'Which language do you want to add?'}), langsOf(cid), function (tg) { API.addLang(cid, tg).then(function () { setLangs(tg, LANG); toast(tx({uk:'Мову додано. Успіхів!', pl:'Język dodany. Powodzenia!', en:'Language added. Good luck!'})); location.hash = '#/course/' + cid; }); }); }; });
      document.querySelectorAll('[data-del-c]').forEach(function (b) { b.onclick = function () { var cid = b.dataset.delC, c = courses.filter(function (x) { return x.id === cid; })[0]; removeLangFlow(c, b.dataset.delL, langsOf(cid), lessonIdsOf[cid] || []); }; });
      document.querySelectorAll('[data-cab]').forEach(function (b) { b.onclick = function () { CAB_T = b.dataset.cab; route(); }; });
      var ms = document.getElementById('mySearch'); if (ms) ms.oninput = function () { var q = ms.value.trim().toLowerCase(), n = 0; document.querySelectorAll('.cfold').forEach(function (d) { var ok = !q || d.dataset.q.indexOf(q) > -1; d.hidden = !ok; if (ok) n++; if (q && ok) d.open = true; }); var no = document.querySelector('.cf-none'); if (no) no.hidden = n > 0; };
      var inp = document.getElementById('keyInput'), msg = document.getElementById('keyMsg');
      inp.oninput = function () { var v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); inp.value = v.replace(/(.{4})(?=.)/g, '$1-'); };
      document.getElementById('keyForm').onsubmit = function (e) {
        e.preventDefault();
        if (inp.value.replace(/-/g, '').length !== 12) { msg.className = 'msg small err'; msg.textContent = t('Ключ має містити 12 символів.'); return; }
        API.activateKey(inp.value).then(function (res) {
          if (res.ok) { toast(t('Ключ активовано! Марафон відкрито.'));
            /* без модалки: на iPhone вона не спрацьовувала — одразу додаємо поточну мову навчання */
            var tg = (typeof TARGET === 'string' && TARGET) || 'en'; inp.value = '';
            msg.className = 'msg small ok'; msg.textContent = t('Ключ активовано! Марафон відкрито.');
            API.myEnrollments().then(function (ids) { var cids = res.course_id ? [res.course_id] : ids; return Promise.all(cids.map(function (cid) { return API.addLang(cid, tg).catch(function () {}); })); })
              .catch(function () {}).then(function () { if (API.clearCache) API.clearCache(); setLangs(tg, LANG); CAB_T = tg; if (res.course_id) location.hash = '#/course/' + res.course_id; else { ROUTE_LAST = null; route(); } });
          } else { msg.className = 'msg small err'; msg.textContent = res.msg; }
        }).catch(function (err) { msg.className = 'msg small err'; msg.textContent = err.message; });
      };
    });
  });
}

function viewCourse(id) {
  return Promise.all([API.getCourse(id), API.listLessons(id), API.myEnrollments(), API.myProgress()]).then(function (r) {
    var c = r[0], ls = r[1], enrolled = r[2].indexOf(id) > -1 || isAdm() || isFreeCourse(c), done = {};
    setAmbient(ambTheme(c)); if (typeof fxCourse === 'function') fxCourse(c);
    if (!c) { $app.innerHTML = t('<div class="page"><div class="empty">Курс не знайдено. <a href="#/catalog">До каталогу</a></div></div>'); return; }
    r[3].forEach(function (p) { done[p.lesson_id] = p; });
    var types = {}; ls.forEach(function (l) { var arrs = [lessonTasks(l) || [], l.tasks || []]; Object.keys(l.variants || {}).forEach(function (vk) { if (Array.isArray(l.variants[vk])) arrs.push(l.variants[vk]); }); arrs.forEach(function (a) { a.forEach(function (t) { var k = t && t.type; if (k && typeof k === 'string' && k !== 'undefined' && !isInfo(k)) types[k] = 1; }); }); });
    if (!Object.keys(types).length) ['vocabulary', 'listening', 'grammar', 'quiz', 'subtitles', 'speaking', 'final'].forEach(function (k) { types[k] = 1; }); /* курс закритий — показуємо стандартний набір */
    $app.innerHTML = '<div class="page"><div class="mcard"><div class="panel"><div class="mhead">' + posterHtml(c, true) + '<div class="mhead-info"><div class="badges"><span class="badge hot">' + esc(c.level) + '</span><span class="badge">' + ls.length + t(' уроків</span><span class="badge">') + (c.kind === 'series' ? t('серіал') : t('фільм')) + '</span>' + (enrolled ? t('<span class="badge" style="color:var(--ok)">доступ відкрито</span>') : '') + '</div>' +
      '<h2 style="font-size:clamp(24px,3.4vw,36px)">' + esc(tr(c, 'title')) + '</h2><p class="muted">' + esc(tr(c, 'description')) + '</p>' +
      (enrolled ? '' : t('<div class="row"><a class="btn btn-red" href="#/buy">Купити ключ · ') + esc(c.price) + '</a>' + (USER ? t('<a class="btn btn-ghost" href="#/cabinet">Активувати ключ</a>') : t('<a class="btn btn-ghost" href="#/register">Створити кабінет</a>')) + '</div>') + '</div></div>' +
      (isAdm() && ls.length ? '<div class="admtools"><b>🛠 ' + tx({uk:'Тест адміна', pl:'Test admina', en:'Admin test'}) + ' · ' + FLAG[TARGET] + '</b><span class="hint">' + tx({uk:'Змінює лише твої результати', pl:'Zmienia tylko twoje wyniki', en:'Changes only your own results'}) + '</span><div class="row" style="gap:6px;flex-wrap:wrap"><select class="inp-s" id="admLes" style="max-width:260px"><option value="">' + tx({uk:'Усі уроки', pl:'Wszystkie lekcje', en:'All lessons'}) + '</option>' + ls.filter(function (x) { return !!lessonTasks(x); }).map(function (x) { return '<option value="' + esc(x.id) + '">' + x.num + '. ' + esc(tr(x, 'title')) + '</option>'; }).join('') + '</select><input class="inp-s" id="admPct" type="number" min="0" max="100" value="100" style="width:80px"><button class="btn btn-ghost btn-sm" type="button" id="admFill">' + tx({uk:'Зарахувати', pl:'Zalicz', en:'Apply'}) + '</button><button class="btn btn-ghost btn-sm" type="button" id="admReset">' + tx({uk:'Скинути мої результати', pl:'Wyczyść moje wyniki', en:'Reset my results'}) + '</button></div></div>' : '') +
      (ls.length ? '<ul class="lessons">' + ls.map(function (l, i) {
        var arc = l.variants && l.variants.arc, prevArc = i && ls[i - 1].variants && ls[i - 1].variants.arc, arcH = arc && arc !== prevArc ? '<li class="arc-h">' + esc(l.variants['arc_' + LANG] || arc) + '</li>' : '';
        var avail = !!lessonTasks(l), free0 = i === 0 && c.free_first !== false, open = (enrolled || free0) && avail, isDone = done[l.id];
        var inner = '<li class="' + (isDone ? 'done' : '') + '"><span class="lnum">' + (isDone ? '✓ ' : '') + String(l.num).padStart(2, '0') + '</span><span class="ltitle">' + esc(tr(l, 'title')) + '<small>' + esc(lGram(l)) + (free0 && !enrolled ? t(' · безкоштовно') : '') + (!avail ? ' · ' + t('Скоро цією мовою') + ' ' + FLAG[TARGET] : '') + '</small></span>' + (open ? (isDone ? '<b class="score">' + esc(scoreTxt(isDone)) + '</b>' : '<span class="lock" style="color:var(--neon)">▶</span>') : '<span class="lock">🔒</span>') + '</li>';
        return arcH + (open ? '<a class="lesson-link" href="#/lesson/' + esc(l.id) + '">' + inner + '</a>' : inner);
      }).join('') + '</ul>' : t('<div class="empty" style="margin-top:20px">Уроки цього марафону скоро з\'являться.</div>')) +
      '</div><div class="panel tt-panel"><div class="tt-head"><h3>' + tx({uk:'Типи завдань у курсі', pl:'Typy zadań w kursie', en:'Task types in this course'}) + '</h3></div><div class="task-types">' + Object.keys(types).map(function (k) { var nm = ttName(k); if (!nm || nm === 'undefined') nm = k; return '<div class="ttype"><span class="k q">' + esc(k.slice(0, 2).toUpperCase()) + '</span><div><b>' + esc(nm) + '</b></div></div>'; }).join('') + '</div></div></div></div>';
    var af = document.getElementById('admFill');
    if (af) { var avIds = ls.filter(function (x) { return !!lessonTasks(x); }).map(function (x) { return x.id; });
      var pick = function () { var s = document.getElementById('admLes').value; return s ? [s] : avIds; };
      af.onclick = function () { var ids = pick(), v = Math.max(0, Math.min(100, +document.getElementById('admPct').value || 0)); API.adminSetProgress(ids, TARGET, v).then(function () { return API.addLang(id, TARGET); }).then(function () { toast(tx({uk:'Готово: ', pl:'Gotowe: ', en:'Done: '}) + ids.length + ' × ' + v + '%'); route(); }).catch(function (e) { toast(e.message, 'err'); }); };
      document.getElementById('admReset').onclick = function () { API.adminResetOwn(pick(), TARGET).then(function () { toast(tx({uk:'Результати скинуто', pl:'Wyniki wyczyszczone', en:'Results reset'})); route(); }).catch(function (e) { toast(e.message, 'err'); }); }; }
    worldPanel(c, ls, done, enrolled);
  });
}


function ttsTextsOf(ls, tg) {
  var out = {}, saved = TARGET; TARGET = tg;
  function add(v) { var c = ttsClean(v); if (c && c.length <= 500 && /\p{L}/u.test(c)) out[c] = 1; }
  try { ls.forEach(function (l) { (lessonTasks(l) || []).forEach(function (tk) {
    if (tk.type === 'glossary') (tk.items || []).forEach(function (w) { add(w.w); });
    if (tk.say) add(tk.say);
    if (tk.type === 'match') (lf(tk, 'options') || tk.options || []).forEach(function (x) { add(String(x).split('=')[0]); });
  }); }); } finally { TARGET = saved; }
  return Object.keys(out);
}
var VOX_RUN = false;
function adminVoices(ls) {
  var host = document.querySelector('.admtools'); if (!host) return;
  var box = document.createElement('div'); box.className = 'voxbox';
  box.innerHTML = '<b>🔊 ' + tx({uk:'Голоси курсу (Gemini)', pl:'Głosy kursu (Gemini)', en:'Course voices (Gemini)'}) + '</b> <span class="hint" id="voxSt">…</span><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + ['en', 'pl', 'uk'].map(function (g) { return '<label class="small"><input type="checkbox" class="voxl" value="' + g + '" checked> ' + FLAG[g] + '</label>'; }).join(' ') + '<button type="button" class="btn btn-ghost btn-s" id="voxGo">▶ ' + tx({uk:'Згенерувати', pl:'Generuj', en:'Generate'}) + '</button></div>';
  host.appendChild(box);
  var st = box.querySelector('#voxSt');
  function todo() { var L = [].slice.call(box.querySelectorAll('.voxl:checked')).map(function (x) { return x.value; }), all = [];
    L.forEach(function (g) { ttsTextsOf(ls, g).forEach(function (t) { var p = ttsPath(g, t); if (!TTS_SET || !TTS_SET[p]) all.push({g:g, t:t, p:p}); }); }); return all; }
  function count() { var n = 0; [].slice.call(box.querySelectorAll('.voxl:checked')).forEach(function (c) { n += ttsTextsOf(ls, c.value).length; }); var left = todo().length; st.textContent = tx({uk:'готово ', pl:'gotowe ', en:'done '}) + (n - left) + ' / ' + n; }
  API.ttsList().then(function (ps) { TTS_SET = {}; ps.forEach(function (p) { TTS_SET[p] = 1; }); count(); }).catch(function () { count(); });
  var purged = ''; try { purged = localStorage.getItem('ml_tts_purged'); } catch (e) {}
  if (!purged && API.token) API.token().then(function (tok) { var C = window.MOVILANG_CONFIG || {}; if (!tok || !C.SUPABASE_URL) return;
    return fetch(C.SUPABASE_URL + '/functions/v1/tts', {method:'POST', headers:{'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + tok}, body:JSON.stringify({purge:true})}).then(function (r) { return r.json(); }).then(function (j) { if (j && j.removed != null) { try { localStorage.setItem('ml_tts_purged', '1'); } catch (e) {} if (j.removed) toast('Supabase: ' + j.removed + ' old clips removed'); } }); }).catch(function () {});
  box.querySelectorAll('.voxl').forEach(function (c) { c.onchange = count; });
  box.querySelector('#voxGo').onclick = function () {
    if (VOX_RUN) { VOX_RUN = false; return; }
    var list = todo(), i = 0, btn = this, C = window.MOVILANG_CONFIG || {}; if (!list.length) return toast('✓');
    VOX_RUN = true; btn.textContent = '■ Stop';
    API.token().then(function (tok) {
      function next() {
        if (!VOX_RUN || i >= list.length || !document.body.contains(box)) { VOX_RUN = false; btn.textContent = '▶ ' + tx({uk:'Згенерувати', pl:'Generuj', en:'Generate'}); count(); return; }
        var it = list[i++]; st.textContent = i + ' / ' + list.length + ' · ' + it.t.slice(0, 40);
        var H = {'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + tok}, model = '';
        fetch(C.SUPABASE_URL + '/functions/v1/tts', {method:'POST', headers:H, body:JSON.stringify({text:it.t, lang:it.g})})
          .then(function (r) { return r.json().then(function (j) { return {s:r.status, j:j}; }); })
          .then(function (x) {
            if (x.s === 429) { var e = new Error(tx({uk:'Денний ліміт Gemini вичерпано. Продовж завтра — готові голоси збережено.', pl:'Dzienny limit Gemini wyczerpany. Kontynuuj jutro — gotowe głosy są zapisane.', en:'Gemini daily limit reached. Continue tomorrow — finished clips are saved.'})); e.info = 1; if (x.j && x.j.detail && /\[cloud-tts/.test(x.j.detail)) e.message += ' — ' + x.j.detail.slice(0, 160); throw e; }
            if (!x.j || !x.j.audio) throw new Error((x.j && (x.j.error + ' ' + (x.j.detail || ''))) || x.s);
            model = x.j.model || ''; var bin = atob(x.j.audio), u8 = new Uint8Array(bin.length); for (var q = 0; q < bin.length; q++) u8[q] = bin.charCodeAt(q);
            return fetch('/a/' + it.p, {method:'PUT', headers:{'Content-Type':'audio/wav', Authorization:'Bearer ' + tok}, body:u8});
          })
          .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('R2 ' + r.status + ': ' + t); }); return API.ttsAdd({path:it.p, lang:it.g, text:it.t, model:'r2:' + model}); })
          .then(function () { TTS_SET[it.p] = 1; setTimeout(next, 1200); })
          .catch(function (e) { toast((e.info ? '' : 'TTS: ') + String(e.message || e).slice(0, 180), e.info ? 'info' : 'err'); VOX_RUN = false; next(); });
      }
      next();
    });
  };
}
/* ---------- illustrations (original SVG, no film stills) ---------- */
var ILLU_KEYS = ['castle','stairs','snake','letter','cake','alley','wand','train','hat','potion','broom','troll','pitch','mirror','forest','chess','stone','owl','tomb','crow','ring','vervain','diary','candles','manor','comet','desert'];
function illu(key) {
  var g = '#f1c27d', c = '#efe2c4', d = '#0b0b14', a = '#e8253a';
  var art = {
    castle: '<path d="M190 250V150l20-30 20 30v100M260 250V110l25-40 25 40v140M340 250V160l20-30 20 30v90M410 250V130l22-35 22 35v120" fill="' + d + '" stroke="' + g + '" stroke-width="3"/><g fill="' + g + '"><rect x="280" y="150" width="10" height="16"/><rect x="425" y="170" width="10" height="16"/><rect x="205" y="185" width="8" height="14"/></g>',
    stairs: '<path d="M150 260h80v-30h60v-30h60v-30h60v-30h60v-30h80" fill="none" stroke="' + g + '" stroke-width="5"/><rect x="190" y="180" width="70" height="80" fill="' + d + '" stroke="' + c + '" stroke-width="3"/><path d="M200 195h50M200 210h50M200 225h50M215 185v70M235 185v70" stroke="' + c + '" stroke-width="2"/>',
    snake: '<rect x="170" y="80" width="300" height="170" rx="8" fill="#1d3a4a" stroke="' + c + '" stroke-width="4" opacity=".9"/><path d="M200 220c40-60 80 40 120-20s80 40 120-10" fill="none" stroke="#6fbf73" stroke-width="16" stroke-linecap="round"/><circle cx="440" cy="190" r="10" fill="#6fbf73"/><path d="M175 85l290 160" stroke="#fff" stroke-width="2" opacity=".4"/>',
    letter: '<g transform="rotate(-8 320 160)"><rect x="220" y="100" width="200" height="130" rx="8" fill="' + c + '"/><path d="M220 106l100 70 100-70" fill="none" stroke="#c9b48a" stroke-width="4"/><circle cx="320" cy="178" r="20" fill="' + a + '"/></g><g fill="' + c + '" opacity=".6"><rect x="120" y="60" width="60" height="40" rx="4" transform="rotate(14 150 80)"/><rect x="470" y="70" width="60" height="40" rx="4" transform="rotate(-18 500 90)"/><rect x="480" y="200" width="50" height="34" rx="4" transform="rotate(10 505 217)"/></g>',
    cake: '<rect x="230" y="160" width="180" height="80" rx="10" fill="#d97aa0"/><path d="M230 175c20 15 40-10 60 5s40-10 60 5 40-10 60 5" fill="none" stroke="#fff" stroke-width="6"/><rect x="314" y="120" width="12" height="40" fill="' + c + '"/><path d="M320 100c-10 10-6 20 0 22 6-2 10-12 0-22z" fill="' + g + '"/><text x="320" y="215" text-anchor="middle" font-size="22" font-weight="700" fill="#3a1a2a">HAPPY BIRTHDAY</text>',
    alley: '<g stroke="' + g + '" stroke-width="3" fill="' + d + '"><path d="M120 260V110l60-30 60 30v150z"/><path d="M250 260V90l70-35 70 35v170z"/><path d="M400 260V120l60-30 60 30v140z"/></g><g fill="' + g + '"><rect x="150" y="150" width="60" height="18"/><rect x="285" y="130" width="70" height="18"/><rect x="430" y="160" width="60" height="18"/></g>',
    wand: '<g fill="none" stroke="' + c + '" stroke-width="3"><rect x="150" y="150" width="90" height="34"/><rect x="160" y="184" width="90" height="34"/><rect x="150" y="218" width="90" height="34"/></g><path d="M300 240L460 90" stroke="#8a5a3a" stroke-width="12" stroke-linecap="round"/><g fill="' + g + '"><circle cx="475" cy="78" r="6"/><circle cx="500" cy="100" r="4"/><circle cx="460" cy="55" r="4"/><circle cx="510" cy="65" r="3"/></g>',
    train: '<rect x="180" y="150" width="260" height="70" rx="10" fill="' + a + '"/><rect x="440" y="120" width="70" height="100" rx="6" fill="' + a + '"/><rect x="200" y="125" width="40" height="25" fill="' + d + '"/><g fill="' + d + '"><circle cx="220" cy="235" r="18"/><circle cx="300" cy="235" r="18"/><circle cx="380" cy="235" r="18"/><circle cx="470" cy="235" r="18"/></g><g fill="#fff" opacity=".35"><circle cx="220" cy="100" r="22"/><circle cx="185" cy="70" r="28"/><circle cx="150" cy="45" r="32"/></g>',
    hat: '<path d="M220 240c40-10 160-10 200 0-30-60-40-120-70-170-10 40-60 60-60 80 0 30-50 60-70 90z" fill="#5a4030" stroke="' + g + '" stroke-width="3"/><ellipse cx="320" cy="245" rx="130" ry="18" fill="#4a3426"/><path d="M290 170q30 15 60 0" stroke="' + d + '" stroke-width="4" fill="none"/>',
    potion: '<path d="M300 90h40v40l50 90q8 22-18 26H268q-26-4-18-26l50-90z" fill="#6fcf97" opacity=".85" stroke="' + c + '" stroke-width="4"/><g fill="#fff" opacity=".7"><circle cx="305" cy="200" r="7"/><circle cx="330" cy="180" r="5"/><circle cx="345" cy="210" r="6"/></g><path d="M200 255h240" stroke="' + g + '" stroke-width="4"/>',
    broom: '<path d="M170 230L440 100" stroke="#8a5a3a" stroke-width="10" stroke-linecap="round"/><path d="M440 100l60-20-10 40-20 30z" fill="' + g + '"/><circle cx="220" cy="110" r="14" fill="' + g + '"/><path d="M206 110c-20-10-30 0-40-8M234 110c20-10 30 0 40-8" stroke="' + c + '" stroke-width="3" fill="none"/>',
    troll: '<path d="M240 260c-10-90 20-160 80-170 60 10 90 80 80 170z" fill="#5b6b4a"/><circle cx="300" cy="140" r="6" fill="' + g + '"/><circle cx="340" cy="140" r="6" fill="' + g + '"/><path d="M420 260l60-150" stroke="#6b4a2a" stroke-width="22" stroke-linecap="round"/>',
    pitch: '<g fill="none" stroke="' + g + '" stroke-width="5"><circle cx="230" cy="100" r="28"/><circle cx="320" cy="80" r="32"/><circle cx="410" cy="100" r="28"/></g><g stroke="' + g + '" stroke-width="5"><path d="M230 128v130M320 112v146M410 128v130"/></g><circle cx="500" cy="170" r="10" fill="' + g + '"/><path d="M490 168c-14-10-24-4-30 2M510 168c14-10 24-4 30 2" stroke="' + c + '" stroke-width="3" fill="none"/>',
    mirror: '<rect x="250" y="50" width="140" height="210" rx="70" fill="#22304a" stroke="' + g + '" stroke-width="8"/><ellipse cx="320" cy="150" rx="45" ry="70" fill="#9fd3ff" opacity=".25"/><path d="M270 270h100" stroke="' + g + '" stroke-width="10"/>',
    forest: '<g fill="#0f2a1c" stroke="#3b6b4a" stroke-width="2"><path d="M140 260l40-140 40 140z"/><path d="M200 260l50-170 50 170z"/><path d="M380 260l50-170 50 170z"/><path d="M450 260l40-130 40 130z"/></g><ellipse cx="330" cy="240" rx="40" ry="8" fill="#cfe8ff" opacity=".8"/>',
    chess: '<g>' + [0,1,2,3,4,5].map(function (r) { return [0,1,2,3,4,5,6,7].map(function (q) { return '<rect x="' + (192 + q * 32) + '" y="' + (70 + r * 32) + '" width="32" height="32" fill="' + ((r + q) % 2 ? '#3a2e24' : c) + '"/>'; }).join(''); }).join('') + '</g><path d="M300 150c0-30 40-40 50-10l10 20-20 0 0 40h-40z" fill="' + d + '" stroke="' + g + '" stroke-width="3"/>',
    stone: '<path d="M320 70l60 60-60 120-60-120z" fill="' + a + '" stroke="#ff9aa8" stroke-width="3"/><path d="M260 130h120M320 70l-20 60 20 120 20-120z" stroke="#ff9aa8" stroke-width="2" fill="none" opacity=".7"/>',
    owl: '<ellipse cx="320" cy="170" rx="70" ry="85" fill="#e8e1d8"/><circle cx="295" cy="140" r="20" fill="#fff"/><circle cx="345" cy="140" r="20" fill="#fff"/><circle cx="295" cy="140" r="9" fill="' + d + '"/><circle cx="345" cy="140" r="9" fill="' + d + '"/><path d="M312 165l8 14 8-14z" fill="' + g + '"/><rect x="380" y="200" width="70" height="44" rx="4" fill="' + c + '" transform="rotate(-12 415 222)"/>',
    tomb: '<path d="M210 260V150q110-90 220 0v110z" fill="#1a1626" stroke="' + g + '" stroke-width="4"/><path d="M270 260v-80q50-40 100 0v80" fill="' + d + '" stroke="' + c + '" stroke-width="3"/><path d="M320 120v-30M305 105h30" stroke="' + g + '" stroke-width="4"/><path d="M120 262h400" stroke="#4a4560" stroke-width="4"/><g fill="#3d5a3a"><path d="M150 262q10-40 25 0z"/><path d="M470 262q12-50 28 0z"/></g>',
    desert: '<circle cx="460" cy="70" r="40" fill="' + c + '" opacity=".9"/><path d="M0 220q120-60 240-10t240-20 160 10v60H0z" fill="' + d + '" opacity=".55"/><path d="M0 250q150-50 300-5t340-15v40H0z" fill="' + d + '"/><path d="M120 236q40-18 80 0t80 0" stroke="' + a + '" stroke-width="4" fill="none" stroke-dasharray="6 8"/>',
    crow: '<circle cx="470" cy="80" r="42" fill="' + c + '" opacity=".85"/><path d="M180 230q120-30 260 0" stroke="#4a3a2a" stroke-width="10" fill="none"/><path d="M300 215q-10-45 25-70q30-15 55 5l25-5-20 18q5 40-30 55z" fill="' + d + '" stroke="#26203a" stroke-width="2"/><path d="M330 175l-55 25 30 5z" fill="' + d + '"/><circle cx="372" cy="158" r="3" fill="' + a + '"/>',
    ring: '<ellipse cx="320" cy="170" rx="90" ry="70" fill="none" stroke="' + g + '" stroke-width="14"/><ellipse cx="320" cy="170" rx="90" ry="70" fill="none" stroke="#fff6" stroke-width="2"/><path d="M285 85l35-35 35 35-35 30z" fill="#2a49c9" stroke="' + g + '" stroke-width="4"/><path d="M320 50v65M285 85h70" stroke="#9fb2ff" stroke-width="1.5" opacity=".6"/>',
    vervain: '<path d="M300 110h40v20q30 15 30 60v60q0 15-15 15h-70q-15 0-15-15v-60q0-45 30-60z" fill="#ffffff14" stroke="' + c + '" stroke-width="3"/><path d="M280 200h80v50q0 10-10 10h-60q-10 0-10-10z" fill="#7b5bd6" opacity=".7"/><rect x="295" y="92" width="50" height="20" rx="4" fill="#6b4a2a"/><g stroke="#6fbf73" stroke-width="3" fill="none"><path d="M430 260q-10-80 20-160"/><path d="M445 160l20-15M440 200l-22-12M450 125l18-18"/></g><g fill="#a98bff"><circle cx="452" cy="98" r="6"/><circle cx="468" cy="142" r="5"/><circle cx="416" cy="186" r="5"/><circle cx="470" cy="104" r="4"/></g>',
    diary: '<g transform="rotate(-6 320 170)"><rect x="200" y="90" width="240" height="160" rx="10" fill="#4a2030" stroke="' + g + '" stroke-width="3"/><rect x="214" y="100" width="212" height="140" rx="4" fill="' + c + '"/><path d="M320 100v140" stroke="#c9b48a" stroke-width="3"/><g stroke="#8a7a60" stroke-width="2"><path d="M232 130h70M232 150h76M232 170h60M232 190h72M338 130h70M338 150h64M338 170h74"/></g></g><path d="M455 85l-80 120" stroke="' + d + '" stroke-width="6" stroke-linecap="round"/><path d="M455 85l-80 120" stroke="' + g + '" stroke-width="2"/>',
    candles: '<g fill="' + c + '"><rect x="230" y="160" width="26" height="100" rx="3"/><rect x="300" y="130" width="30" height="130" rx="3"/><rect x="372" y="175" width="24" height="85" rx="3"/></g><g fill="#ffb347"><path d="M243 160q-12-20 0-38q12 18 0 38z"/><path d="M315 130q-14-24 0-44q14 20 0 44z"/><path d="M384 175q-11-18 0-34q11 16 0 34z"/></g><circle cx="315" cy="110" r="60" fill="#ffb34722"/><path d="M190 262h260" stroke="' + g + '" stroke-width="4"/>',
    manor: '<path d="M170 260V150l150-70 150 70v110z" fill="#15121f" stroke="' + g + '" stroke-width="3"/><path d="M290 260v-60h60v60" fill="' + d + '" stroke="' + c + '" stroke-width="2"/><g fill="#ffcf6b"><rect x="205" y="170" width="30" height="36" opacity=".9"/><rect x="405" y="170" width="30" height="36" opacity=".35"/><rect x="305" y="130" width="30" height="34" opacity=".7"/></g><path d="M120 262h400" stroke="#4a4560" stroke-width="4"/><path d="M100 230q120-30 220 0t220 0" stroke="#ffffff22" stroke-width="18" fill="none"/>',
    comet: '<path d="M140 240L430 90" stroke="url(#cmt)" stroke-width="18" stroke-linecap="round"/><defs><linearGradient id="cmt" x1="0" x2="1"><stop offset="0" stop-color="#9fd8ff" stop-opacity="0"/><stop offset="1" stop-color="#e8f6ff"/></linearGradient></defs><circle cx="440" cy="85" r="16" fill="#fff"/><path d="M100 262q110-50 220-20t220-10" fill="#0a0a12" stroke="#2c2840" stroke-width="3"/>'
  }[key];
  if (!art) return '';
  return '<svg class="illu-svg ik-' + key + '" viewBox="0 0 640 300" role="img" aria-label="' + esc(key) + '"><defs><radialGradient id="ig' + key + '" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#2b2350"/><stop offset="1" stop-color="#0b0a14"/></radialGradient></defs><rect width="640" height="300" fill="url(#ig' + key + ')"/><g fill="#fff" opacity=".5"><circle cx="60" cy="40" r="1.6"/><circle cx="580" cy="60" r="1.4"/><circle cx="520" cy="30" r="1.2"/><circle cx="110" cy="120" r="1.2"/></g><g class="art">' + art + '</g><text x="16" y="24" font-family="monospace" font-size="12" fill="#fff" opacity=".7">● SCENE</text></svg>';
}


/* ---------- achievements & certificates ---------- */
function viewAchievements() {
  if (!requireUser()) return Promise.resolve();
  return Promise.all([API.listCourses(true), API.myEnrollments(), API.myProgress('en'), API.myProgress('pl'), API.myProgress('uk')]).then(function (r) {
    var courses = r[0], enr = r[1], byT = {en:r[2], pl:r[3], uk:r[4]};
    return Promise.all(enr.map(function (cid) { return API.listLessonsIdx(cid); })).then(function (lists) {
      var certs = [], badges = [], totalLessons = 0;
      enr.forEach(function (cid, i) {
        var c = courses.filter(function (x) { return x.id === cid; })[0]; if (!c) return;
        var ls = lists[i];
        LANGS.forEach(function (lg) {
          var avail = ls.filter(function (x) { return lg === 'en' || (x.variants && x.variants[lg] && x.variants[lg].length); });
          if (!avail.length) return;
          var pr = byT[lg].filter(function (p) { return avail.some(function (x) { return x.id === p.lesson_id; }); });
          if (!pr.length) return;
          totalLessons += pr.length;
          pr.forEach(function (p) { var l = avail.filter(function (x) { return x.id === p.lesson_id; })[0], b = l && l.variants && l.variants.badge;
            badges.push({icon:b ? b.icon : '🎬', name:b ? lf(b, 'name') : tr(l, 'title'), text:b ? lf(b, 'text') : '', course:tr(c, 'title'), lang:lg, score:+p.score || 0, date:p.completed_at, num:l ? l.num : 0}); });
          var dates = pr.map(function (p) { return p.completed_at || ''; }).filter(Boolean).sort();
          var avg = Math.round(pr.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / pr.length);
          var last = avail[avail.length - 1], lastP = pr.filter(function (p) { return p.lesson_id === last.id; })[0];
          var certName = (last.variants && (last.variants['cert_' + LANG] || last.variants.cert)) || tx({uk:'Випускник марафону', pl:'Absolwent maratonu', en:'Marathon graduate'});
          var done = pr.length >= avail.length && (!lastP || (+lastP.score || 0) >= 70);
          certs.push({c:c, lang:lg, done:done, title:certName, start:dates[0], end:dates[dates.length - 1], avg:avg, n:pr.length, total:avail.length,
            badges:pr.length, id:'ML-' + String(cid).replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() + '-' + lg.toUpperCase() + '-' + String(USER.id || '').replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()});
        });
      });
      badges.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      var L3 = function (o) { return tx(o); };
      var certHtml = certs.map(function (k, i) {
        var pct = Math.round(k.n / k.total * 100);
        return '<div class="cert3d' + (k.done ? '' : ' locked') + '" data-ci="' + i + '"><div class="c3-in">' +
          '<div class="c3-face c3-front"><div class="c3-glow"></div><div class="c3-seal">' + (k.done ? '🏆' : '🔒') + '</div>' +
          '<div class="eyebrow">' + L3({uk:'Сертифікат MoviLang', pl:'Certyfikat MoviLang', en:'MoviLang Certificate'}) + ' · ' + FLAG[k.lang] + '</div>' +
          '<h3>' + esc(k.done ? k.title : L3({uk:'Ще не відкрито', pl:'Jeszcze zablokowany', en:'Not unlocked yet'})) + '</h3>' +
          '<p class="c3-name">' + esc(USER.name || USER.email) + '</p>' +
          '<p class="muted small">' + esc(tr(k.c, 'title')) + ' · ' + esc(langName(k.lang)) + '</p>' +
          '<div class="c3-dates"><div><small>' + L3({uk:'Початок', pl:'Start', en:'Started'}) + '</small><b>' + fmtDate(k.start) + '</b></div><div><small>' + L3({uk:'Завершення', pl:'Ukończenie', en:'Completed'}) + '</small><b>' + (k.done ? fmtDate(k.end) : '—') + '</b></div><div><small>' + L3({uk:'Середній бал', pl:'Średni wynik', en:'Average'}) + '</small><b>' + k.avg + '%</b></div></div>' +
          (k.done ? '' : '<div class="c3-prog"><i style="width:' + pct + '%"></i></div><p class="small muted">' + k.n + ' / ' + k.total + ' · ' + L3({uk:'фінальний іспит від 70%', pl:'egzamin końcowy od 70%', en:'final exam 70%+'}) + '</p>') +
          '<p class="c3-hint">' + L3({uk:'Натисни, щоб перевернути', pl:'Kliknij, aby odwrócić', en:'Tap to flip'}) + ' ↻</p></div>' +
          '<div class="c3-face c3-back"><div class="eyebrow">' + L3({uk:'Деталі', pl:'Szczegóły', en:'Details'}) + '</div>' +
          '<div class="c3-stats"><div><b>' + k.n + '</b><span>' + L3({uk:'уроків', pl:'lekcji', en:'lessons'}) + '</span></div><div><b>' + k.avg + '%</b><span>' + L3({uk:'точність', pl:'trafność', en:'accuracy'}) + '</span></div><div><b>' + k.badges + '</b><span>' + L3({uk:'нагород', pl:'nagród', en:'rewards'}) + '</span></div></div>' +
          '<p class="small muted">ID: ' + esc(k.id) + '</p>' +
          (k.done ? '<div class="row" style="justify-content:center"><button class="btn btn-red btn-sm" type="button" data-print="' + i + '">🖨 ' + L3({uk:'Друкувати / PDF', pl:'Drukuj / PDF', en:'Print / PDF'}) + '</button></div>' : '<a class="btn btn-ghost btn-sm" href="#/course/' + esc(k.c.id) + '">' + L3({uk:'Продовжити марафон', pl:'Kontynuuj maraton', en:'Continue the marathon'}) + '</a>') +
          '</div></div></div>';
      }).join('');
      var badgeHtml = badges.map(function (b) { return '<div class="bdg" title="' + esc(b.text) + '"><span class="bdg-i">' + esc(b.icon) + '</span><b>' + esc(b.name) + '</b><small>' + FLAG[b.lang] + ' ' + esc(b.course) + ' · ' + b.score + '%</small></div>'; }).join('');
      $app.innerHTML = '<div class="page"><div class="sec-head"><a href="#/cabinet" class="muted small">← ' + t('Мій кабінет') + '</a><div class="eyebrow">' + L3({uk:'Досягнення', pl:'Osiągnięcia', en:'Achievements'}) + '</div><h2>' + L3({uk:'Мої нагороди і сертифікати', pl:'Moje nagrody i certyfikaty', en:'My rewards and certificates'}) + '</h2><p class="lead">' + totalLessons + ' ' + L3({uk:'пройдених уроків', pl:'ukończonych lekcji', en:'lessons completed'}) + ' · ' + badges.length + ' ' + L3({uk:'нагород', pl:'nagród', en:'rewards'}) + ' · ' + certs.filter(function (k) { return k.done; }).length + ' ' + L3({uk:'сертифікатів', pl:'certyfikatów', en:'certificates'}) + '</p></div>' +
        '<h3 style="margin:8px 0 14px">' + L3({uk:'Сертифікати', pl:'Certyfikaty', en:'Certificates'}) + '</h3>' + (certHtml ? '<div class="certs">' + certHtml + '</div>' : '<div class="empty">' + L3({uk:'Почни марафон — тут з\'явиться твій сертифікат.', pl:'Zacznij maraton — tu pojawi się twój certyfikat.', en:'Start a marathon — your certificate will appear here.'}) + '</div>') +
        '<h3 style="margin:28px 0 14px">' + L3({uk:'Колекція нагород', pl:'Kolekcja nagród', en:'Reward collection'}) + '</h3>' + (badgeHtml ? '<div class="bdgs">' + badgeHtml + '</div>' : '<div class="empty">' + L3({uk:'Пройди перший урок, щоб отримати нагороду.', pl:'Ukończ pierwszą lekcję, aby zdobyć nagrodę.', en:'Finish your first lesson to earn a reward.'}) + '</div>') + '</div>';
      document.querySelectorAll('.cert3d').forEach(function (el) {
        var inn = el.querySelector('.c3-in'), flipped = false;
        el.onclick = function (e) { if (e.target.closest('button,a')) return; flipped = !flipped; el.classList.toggle('flip', flipped); inn.style.transform = flipped ? 'rotateY(180deg)' : ''; };
        el.onmousemove = function (e) { var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; inn.style.transform = 'rotateY(' + ((flipped ? 180 : 0) + x * 16) + 'deg) rotateX(' + (-y * 12) + 'deg)'; el.style.setProperty('--gx', (x + .5) * 100 + '%'); el.style.setProperty('--gy', (y + .5) * 100 + '%'); };
        el.onmouseleave = function () { inn.style.transform = ''; };
      });
      document.querySelectorAll('[data-print]').forEach(function (b) { b.onclick = function () { var el = b.closest('.cert3d'); el.classList.remove('flip'); el.classList.add('printing'); setTimeout(function () { window.print(); el.classList.remove('printing'); }, 300); }; });
    });
  });
}
/* ---------- lesson player ---------- */
function scoreTxt(p) { return p.score + '%' + (p.retry_score != null ? ' (' + p.retry_score + '%)' : ''); }
function lf(tk, k) { var v = tk[k + '_' + LANG]; return v != null && v !== '' ? v : tk[k]; }
var TASK_INS = {vocabulary:'Обери правильне слово', grammar:'Обери правильну форму', listening:'Прочитай і обери відповідь', subtitles:'Заповни пропуск у субтитрах', match:'З\'єднай слова з перекладом', order:'Склади речення з поданих слів', type:'Впиши пропущене слово', tf:'Правда чи неправда?', speaking:'Прочитай речення вголос', quiz:'Питання за сюжетом', final:'Фінальне завдання'};
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
/* ім'я на картці: мовою навчання, поряд мовою інтерфейсу (польські імена, яких немає в базі, — тут) */
var CARD_PL = {"Lightning McQueen":"Zygzak McQueen","The King":"Król","The Reporters":"Dziennikarze","Mack":"Maniek","The Rust-eze Brothers":"Bracia Rust-eze","The Tuner Cars":"Podrasowane auta","Sheriff":"Szeryf","Radiator Springs":"Chłodnica Górska","Mater":"Złomek","The Townsfolk":"Mieszkańcy","Sarge":"Sierżant","The Tractors":"Traktory","The Interstate":"Autostrada","Bonnie and Stu Hopps":"Bonnie i Stu Hopps","The Instructor":"Instruktorka","The Neighbours":"Sąsiedzi","Chief Bogo":"Komendant Bogo","The Lemmings":"Lemingi","Mrs. Otterton":"Pani Otterton","Mr. Otterton":"Pan Otterton","Mr. Big":"Pan Big","The Polar Bears":"Niedźwiedzie polarne","Mayor Lionheart":"Burmistrz Lionheart","The Wolf Guards":"Wilki strażnicy","Nick and Judy":"Nick i Judy","Flight attendant":"Stewardesa","The empty house":"Pusty dom","Mom's bed":"Łóżko mamy","The sled":"Sanki","The tarantula":"Tarantula","The piggy bank":"Skarbonka","The pizza delivery boy":"Dostawca pizzy","The gangster in the film":"Gangster z filmu","Old Man Marley":"Stary Marley","Dad's bathroom":"Łazienka taty","The mirror":"Lustro","The cashier":"Kasjerka","The supermarket":"Supermarket","The pharmacist":"Farmaceuta","The police officer":"Policjant","The tree seller":"Sprzedawca choinek","The tree":"Choinka","The microwave":"Mikrofalówka","The empty chairs":"Puste krzesła","The dummy":"Manekin","Marley's granddaughter":"Wnuczka Marleya","Harry and Marv":"Harry i Marv","The family photo":"Rodzinne zdjęcie","The ticket agent":"Pracownica kasy biletowej","The desk clerk":"Pracownik lotniska","The Kenosha Kickers":"Orkiestra Kenosha Kickers","Uncle Rob":"Wujek Rob","Kevin's map":"Mapa Kevina","The clock":"Zegar","The Wet Bandits":"Mokrzy Bandyci","The Gellers":"Państwo Geller","Joey and Chandler":"Joey i Chandler","Joey's agent":"Agentka Joeya","Nana":"Babcia","The firefighters":"Strażacy","The guest":"Gość","Two doctors":"Dwaj lekarze","Monica's aunt":"Ciotka Moniki","The guys":"Chłopaki","The animal officer":"Inspektorka od zwierząt","Fake Monica":"Fałszywa Monica","The zoo":"Zoo","Ross and Susan":"Ross i Susan","Boa constrictor":"Boa dusiciel","Owls":"Sowy","Lily and James Potter":"Lily i James Potterowie","Muggles":"Mugole","Fred and George Weasley":"Fred i George Weasleyowie","Hedwig":"Hedwiga","Hermione Granger":"Hermiona Granger","Scabbers":"Parszywek","the Sorting Hat":"Tiara Przydziału","the four houses":"Cztery domy","Madam Hooch":"Pani Hooch","Fluffy":"Puszek","Mrs Norris":"Pani Norris","Professor Flitwick":"Profesor Flitwick","Professor Quirrell":"Profesor Quirrell","Mr Ollivander":"Pan Ollivander","the unknown sender":"Nieznany nadawca","the Mirror of Erised":"Zwierciadło Ain Eingarp","the stranger":"Nieznajomy","Fang":"Kieł","Firenze":"Firenzo","Devil's Snare":"Diabelskie Sidła","Ron and Hermione":"Ron i Hermiona","Mr. Tanner":"Pan Tanner","Mayor Richard Lockwood":"Burmistrz Richard Lockwood","Sheriff Liz Forbes":"Szeryf Liz Forbes","Sheriff Forbes":"Szeryf Forbes","Paul Atreides":"Paul Atryda","Duke Leto Atreides":"Książę Leto Atryda","Duke Leto":"Książę Leto","The Herald":"Wysłannik","Baron Harkonnen":"Baron Harkonnen","Reverend Mother Mohiam":"Matka Wielebna Mohiam","The Bene Gesserit":"Bene Gesserit","The gom jabbar":"Gom dżabbar","The Guild Heighliner":"Statek Gildii","Dr Liet-Kynes":"Dr Liet-Kynes","The stillsuit":"Filtrfrak","The crysknife":"Kryształowy nóż","The hunter-seeker":"Poszukiwacz","The Fremen":"Fremeni","The harvester":"Kombajn","The ornithopter":"Ornitopter","The treasury":"Skarbiec","Desert power":"Siła pustyni","The Emperor":"Imperator","The Sardaukar":"Sardaukarzy","The grey soldiers":"Szarzy żołnierze","You":"Ty","The city shield":"Tarcza miasta","Paul and Jessica":"Paul i Jessica","The Arrakeen palace":"Pałac w Arrakin","Arrakeen":"Arrakin","The Harkonnen officer":"Oficer Harkonnenów","The station":"Stacja","The sandstorm":"Burza piaskowa","The litany against fear":"Litania przeciw strachowi","The girl from the visions":"Dziewczyna z wizji","The holy war":"Święta wojna","The thumper":"Ubijacz","The stilltent":"Namiot","The mountains":"Góry","Sietch Tabr":"Sicz Tabr","The cave":"Jaskinia","The circle on the sand":"Krąg na piasku","The worm rider":"Jeździec czerwia","Marshall and Lily":"Marshall i Lily","The Pumpkin Girl":"Dziewczyna z dynią","Ellen the Matchmaker":"Swatka Ellen","The Eriksens":"Państwo Eriksen","The Pineapple":"Ananas","Ranjit the Driver":"Kierowca Ranjit","Future Ted":"Ted z przyszłości","The Band":"Zespół","The Teacher":"Nauczycielka","The Rain":"Deszcz","The Kids":"Dzieci","Maester Luwin":"Maester Luwin","Summer":"Lato","Grand Maester Pycelle":"Wielki maester Pycelle","Lord Commander Mormont":"Lord dowódca Mormont","Ghost":"Duch","Myrcella and Tommen":"Myrcella i Tommen","The godswood":"Boży gaj","Greatjon Umber":"Wielki Jon Umber","Grey Wind":"Szary Wicher","A merchant from Pentos":"Kupiec z Pentos","The TV studio":"Studio telewizyjne","The grey envelope":"Szara koperta","The sheriff":"Szeryf","The Pine Café":"Kawiarnia „Sosna”","The surfer's friends":"Przyjaciele surfera","The beach":"Plaża","The widow":"Wdowa","The lawyer":"Prawnik","The son and daughter":"Syn i córka","The surviving student":"Ocalały student","The logger":"Drwal","The redwood forest":"Las sekwojowy","The casino owner":"Właściciel kasyna","The croupier":"Krupier","The security guard":"Ochroniarz","The missing therapist":"Zaginiona terapeutka","The therapist's office":"Gabinet terapeutki","The partner":"Partner","The station captain":"Kapitan komisariatu","Internal Affairs":"Wydział wewnętrzny","The young widow":"Młoda wdowa","The son":"Syn","The neighbour":"Sąsiad","The dean":"Rektor","The rowing club friends":"Przyjaciele z klubu wioślarskiego","The philosophy lecturer":"Wykładowca filozofii","The father":"Ojciec","The informant":"Informator","The name in the letter":"Nazwisko z listu","The wife":"Żona","The business partner":"Wspólnik","The captain":"Kapitan","The bartender":"Barmanka","The gallery owner":"Właścicielka galerii","The collector":"Kolekcjoner","The restorer":"Konserwator","The woman from the site":"Kobieta z portalu","The site administrator":"Administrator portalu","The producer":"Producent","The co-host":"Współprowadząca","The make-up artist":"Charakteryzatorka","The ex-husband":"Były mąż","The founder":"Założycielka","The accountant":"Księgowy","The husband":"Mąż","The volunteer":"Wolontariusz","The head of security":"Szef ochrony","The farmer":"Farmer","The farmer's daughter":"Córka farmera","The missing farmhand":"Zaginiony parobek","The florist":"Kwiaciarka","The widow's son":"Syn wdowy","The actress's sister":"Siostra aktorki","The movie star":"Gwiazdor filmowy","The agent":"Agentka","The “medium”":"„Medium”","Her assistant":"Jej asystent","The late client's son":"Syn zmarłej klientki","The victim's partner":"Wspólnik ofiary","The lab technician":"Laborantka","The insurance agent":"Agent ubezpieczeniowy","The banker":"Bankier","The banker's wife":"Żona bankiera","The panel chair":"Przewodnicząca komisji","The complaining lawyer":"Skarżący adwokat","The victim":"Ofiara","Sheriff Hardy":"Szeryf Hardy","His assistant":"Jego pomocnik","The house":"Dom","Rigsby and Van Pelt":"Rigsby i Van Pelt"};
function cardName(c) {
  var nm = function (l) { return l === 'uk' ? c.uk || c.en : l === 'pl' ? CARD_PL[c.en] || c.en : c.en; }, a = nm(TARGET), b = nm(LANG);
  return LANG === 'uk' ? [b, a === b ? '' : a] : [a, a === b ? '' : b];
}
/* друга спроба в завданнях «склади» і «впиши»: перша помилка лише дає підказку */
function tryAgain(box, ans, kept) {
  var h = box.querySelector('.try2') || document.createElement('p'); h.className = 'try2'; h.setAttribute('role', 'status');
  h.textContent = ans ? tx({uk:'Ще одна спроба. Підказка: ', pl:'Jeszcze jedna próba. Podpowiedź: ', en:'One more try. Hint: '}) + String(ans).split(/\s+/).map(function (w) { return w.length < 3 ? w : w[0] + '·'.repeat(w.length - 2) + w[w.length - 1]; }).join(' ')
    : kept ? tx({uk:'Початок правильний. Склади решту ще раз.', pl:'Początek jest dobry. Ułóż resztę jeszcze raz.', en:'The beginning is right. Try the rest again.'}) : tx({uk:'У цій репліці слова йдуть інакше. Спробуй ще раз.', pl:'W tej kwestii słowa idą inaczej. Spróbuj jeszcze raz.', en:'The words go in a different order here. Try again.'});
  box.appendChild(h);
}
function norm(s) { return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
/* auto "reading" task: the lesson's own gap sentences joined into one short text with grammar choices */
/* ===== Стандарт уроку «15 хвилин»: перебудова будь-якого старого уроку в картки-набори =====
   Схема: герої → [словник сцени → пари сцени → набір сцени (репліки з фільму + питання уроку)] × сцени
   → граматика-набір → читання → квест → «Пиши й складай» → говоріння → слова → фінальний твір.
   Уроки, де вже є kind:'set' (ручні), не чіпаємо. */
function L3x(uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); }
function reEsc(x) { return String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function setTaskItem(tk) {
  var q = tk.q || '', loc = lf(tk, 'q') || q, it = {}, tr = tk['qt_' + LANG] || '';
  if (/_{3,}/.test(q) && loc !== q && !/_{3,}/.test(loc)) { it.q = q; tr = loc; } else it.q = loc;
  var why = lf(tk, 'why'), tip = lf(tk, 'tip') || '';
  if (tk.type === 'order') { it.k = 'order'; it.options = tk.options || []; var tt = String(tip).replace(/^\s*(Переклад|Tłumaczenie|Translation)\s*:\s*/i, ''); it.q = L3x('Склади репліку', 'Ułóż kwestię', 'Build the line') + (tt ? ': «' + tt + '»' : ''); it.exp = it.options.join(' '); it.tag = L3x('Склади', 'Ułóż', 'Build'); return it; }
  if (tk.type === 'type') { it.k = 'type'; it.options = tk.options || []; it.exp = tip; it.tag = L3x('Впиши', 'Wpisz', 'Type'); if (tr) it.tr = tr; return it; }
  it.options = (tk.options || []).slice(); it.answer = +tk.answer || 0;
  if (tk.type === 'tf') { it.options = [L3x('Правда', 'Prawda', 'True'), L3x('Неправда', 'Fałsz', 'False')]; it.tag = L3x('Правда чи ні?', 'Prawda czy nie?', 'True or false?'); }
  else if (tk.type === 'grammar') it.tag = L3x('Граматика', 'Gramatyka', 'Grammar');
  else if (tk.type === 'quiz') it.tag = L3x('Сюжет', 'Fabuła', 'Story');
  else it.tag = L3x('Репліка', 'Kwestia', 'Line');
  it.exp = ((why && why[it.answer]) ? why[it.answer] + ' ' : '') + tip;
  if (tr) it.tr = tr;
  return it;
}
function upgradeLesson(tasks) {
  var seed = 0; JSON.stringify(tasks.map(function (x) { return x.q || x.label || x.type; })).split("").forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) | 0; });
  var rnd = function () { seed = (seed + 0x6D2B79F5) | 0; var t2 = Math.imul(seed ^ (seed >>> 15), 1 | seed); t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2; return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296; };
  var shuffle = function (a) { a = a.slice(); for (var q = a.length - 1; q > 0; q--) { var r = Math.floor(rnd() * (q + 1)), x = a[q]; a[q] = a[r]; a[r] = x; } return a; };
  if (!tasks || tasks.length < 6 || tasks.length > 26) return tasks;
  if (tasks.some(function (x) { return x.type === 'drill' && x.kind === 'set'; })) return tasks;
  var base = function (x) { return String(x.w).replace(/^to\s+/i, ''); };
  var B = {head:[], gl:[], gram:[], mc:[], tf:[], order:[], type:[], quest:[], speak:[], fin:[], drill:[], rest:[]};
  tasks.forEach(function (x) { var k = {cards:'head', intro:'head', glossary:'gl', grammar:'gram', vocabulary:'mc', quiz:'mc', listening:'mc', subtitles:'mc', tf:'tf', order:'order', type:'type', quest:'quest', speaking:'speak', final:'fin', drill:'drill'}[x.type]; if (x.type === 'match') return; (B[k] || B.rest).push(x); });
  if (!B.gl.length) return tasks;
  var out = B.head.slice(), pool = shuffle(B.mc.concat(B.tf)), per = Math.ceil(pool.length / B.gl.length), allW = [];
  B.gl.forEach(function (g) { (g.items || []).forEach(function (w) { if (w.w) allW.push(w); }); });
  B.gl.forEach(function (g, gi) {
    var ws = (g.items || []).filter(function (w) { return w.w; }), sl = lf(g, 'label') || '';
    out.push(g);
    var pairs = ws.slice(0, 5).map(function (w) { return w.w + '=' + (wordMeaning(w) || w.uk || ''); }).filter(function (x) { return !/=$/.test(x); });
    if (pairs.length >= 3) out.push({type:'match', options:pairs, label:sl.replace(/\s*·.*$/, '') + ' · ' + L3x('СЛОВА', 'SŁOWA', 'WORDS'), q:L3x("З'єднай слова сцени з перекладом.", 'Połącz słowa sceny z tłumaczeniem.', 'Match the scene words with their translations.')});
    var items = [];
    ws.forEach(function (w) {
      if (items.length >= 7 || !w.line || String(w.line).split(/\s+/).length < 3) return;
      var base = function (x) { return String(x.w).replace(/^to\s+/i, ''); }, re = new RegExp('(^|[^\\p{L}])(' + reEsc(base(w)) + ')(?=[^\\p{L}]|$)', 'iu'); if (!re.test(w.line) || (w.line.match(new RegExp('(^|[^\\p{L}])' + reEsc(base(w)) + '(?=[^\\p{L}]|$)', 'giu')) || []).length > 1) return;
      var others = shuffle(allW.filter(function (x) { return x.w !== w.w && w.pos && x.pos && x.pos !== w.pos; })).slice(0, 2);
      if (others.length < 2) others = shuffle(allW.filter(function (x) { return x.w !== w.w; })).slice(0, 2);
      var opts = shuffle([base(w)].concat(others.map(base)));
      items.push({q:w.line.replace(re, '$1____'), options:opts, answer:opts.indexOf(base(w)), tag:L3x('Репліка з фільму', 'Kwestia z filmu', 'Line from the film'), tr:lf(w, 'who') || '', exp:w.w + ' — ' + (wordMeaning(w) || '')});
    });
    var gapped = {}; items.forEach(function (it) { gapped[it.exp.split(' — ')[0]] = 1; });
    ws.forEach(function (w) {
      var m = wordMeaning(w); if (!m || /^(напр|np|e\.g)/i.test(m) || gapped[base(w)] || items.length >= 10) return;
      var wrong = shuffle(allW.filter(function (x) { return x.w !== w.w; })).slice(0, 2).map(function (x) { return wordMeaning(x); }).filter(Boolean);
      if (wrong.length < 2) return;
      var opts = shuffle([m].concat(wrong));
      items.push({q:'«' + w.w + '»' + (w.line ? ' — „' + w.line + '”' : ''), options:opts, answer:opts.indexOf(m), tag:L3x('Що це означає?', 'Co to znaczy?', 'What does it mean?'), tr:lf(w, 'who') || '', exp:w.w + ' — ' + m});
    });
    pool.slice(gi * per, gi * per + per).forEach(function (tk) { items.push(setTaskItem(tk)); });
    if (items.length >= 3) out.push({type:'drill', kind:'set', items:shuffle(items), label:sl, q:L3x('Ти в цій сцені. Встав репліки, суди, що правда, зрозумій героїв.', 'Jesteś w tej scenie. Uzupełnij kwestie, oceń, co prawda, zrozum bohaterów.', 'You are in this scene. Fill in the lines, judge what is true, understand the heroes.'), ins:L3x('Набір питань сцени', 'Zestaw pytań sceny', 'Scene question set'), tip:L3x('Потрібно 70%+.', 'Potrzeba 70%+.', 'You need 70%+.')});
  });
  var gItems = B.gram.map(setTaskItem); B.drill.filter(function (d) { return d.kind === 'gram'; }).forEach(function (d) { (d.items || []).forEach(function (it) { if (gItems.length < 12 && !/_{3,}/.test(it.q || '')) gItems.push(it); }); });
  if (gItems.length) out.push({type:'drill', kind:'set', items:gItems, label:L3x('ГРАМАТИКА СЦЕН', 'GRAMATYKA SCEN', 'SCENE GRAMMAR'), q:L3x('Репліки героїв. Обери правильну форму.', 'Kwestie bohaterów. Wybierz poprawną formę.', 'The heroes\' lines. Choose the correct form.'), ins:L3x('Граматика уроку в репліках', 'Gramatyka lekcji w kwestiach', 'The lesson grammar in lines'), tip:L3x('Потрібно 70%+.', 'Potrzeba 70%+.', 'You need 70%+.')});
  B.drill.filter(function (d) { return d.kind !== 'vocab'; }).forEach(function (d) { out.push(d); });
  B.quest.forEach(function (q) { out.push(q); });
  var wr = B.order.concat(B.type).map(setTaskItem);
  shuffle(allW).forEach(function (w) { if (wr.length >= 8) return; var m = wordMeaning(w); if (!m || /^(напр|np|e\.g)/i.test(m)) return; var tl = {en:L3x('англійською', 'po angielsku', 'in English'), pl:L3x('польською', 'po polsku', 'in Polish'), uk:L3x('українською', 'po ukraińsku', 'in Ukrainian')}[TARGET] || ''; wr.push({k:'type', q:L3x('Напиши', 'Napisz', 'Write') + ' ' + tl + ': «' + m + '»', options:[w.w, String(w.w).replace(/^to\s+/i, '')], exp:w.w, tag:L3x('Напиши слово', 'Napisz słowo', 'Write the word'), tr:lf(w, 'who') || ''}); });
  if (wr.length >= 3) out.push({type:'drill', kind:'set', items:wr, label:L3x('ПИШИ Й СКЛАДАЙ', 'PISZ I UKŁADAJ', 'WRITE AND BUILD'), q:L3x('Слова й репліки цього уроку — тепер сам.', 'Słowa i kwestie tej lekcji — teraz samodzielnie.', 'This lesson\'s words and lines — now on your own.'), ins:L3x('Впиши й склади', 'Wpisz i ułóż', 'Type and build'), tip:L3x('Потрібно 70%+.', 'Potrzeba 70%+.', 'You need 70%+.')});
  B.speak.slice(0, 2).forEach(function (x) { out.push(x); });
  B.drill.filter(function (d) { return d.kind === 'vocab'; }).forEach(function (d) {
    var its = (d.items || []).slice(), have = {}; its.forEach(function (it) { have[norm(it.q)] = 1; });
    shuffle(allW).forEach(function (w) { if (its.length >= 12) return; var m = wordMeaning(w); if (!m || /^(напр|np|e\.g)/i.test(m)) return; var wrong = shuffle(allW.filter(function (x) { return x.w !== w.w; })).slice(0, 2).map(function (x) { return x.w; }); var opts = shuffle([w.w].concat(wrong)); its.push({q:'„' + m + '”', options:opts, answer:opts.indexOf(w.w), tag:L3x('Яке це слово?', 'Które to słowo?', 'Which word is it?'), exp:w.w + ' — ' + m}); });
    out.push(Object.assign({}, d, {items:its, kind:'set'}));
  });
  B.rest.forEach(function (x) { out.push(x); });
  B.fin.forEach(function (x) { out.push(x); });
  return out;
}
function withReading(tasks) {
  if (!tasks.length || tasks.some(function (x) { return x.type === 'reading'; })) return tasks;
  /* the grammar drill becomes one connected text instead of being a second, separate copy of the same sentences */
  var di = -1, items = [];
  tasks.forEach(function (x, i) { if (di < 0 && x.type === 'drill' && x.kind !== 'vocab' && x.kind !== 'set' && (x.items || []).some(function (it) { return /_{3,}/.test(it.q || ''); })) di = i; });
  if (di < 0) return tasks;
  var seen = {};
  tasks.forEach(function (x) { if (x.type === 'grammar') seen[norm(x.q)] = 1; });
  (tasks[di].items || []).forEach(function (it) { if (!it.k && /_{3,}/.test(it.q || '') && (it.q.match(/_{3,}/g) || []).length === 1 && (it.options || []).length > 1 && !seen[norm(it.q)]) items.push({q:it.q, options:it.options, answer:+it.answer || 0}); });
  items = items.slice(0, 12);
  if (items.length < 3) return tasks;
  var rt = {type:'reading', items:items, _auto:1};
  return tasks.slice(0, di).concat([rt], tasks.slice(di + 1));
}
var SKIPPABLE = {speaking:1, listening:1, type:1, final:1, subtitles:1};
/* ---------- personal dictionary + flashcards ---------- */
var WDEFS = {};
function loadDefs() { if (WDEFS[TARGET] !== undefined || TARGET === 'en') return Promise.resolve(); WDEFS[TARGET] = {}; return fetch('content/defs_' + TARGET + '.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { WDEFS[TARGET] = j || {}; }).catch(function () {}); }
function wordMeaning(w) {
  if (LANG === TARGET) { var d = (WDEFS[TARGET] || {})[w.w]; if (d) return d; if (TARGET === 'en' && w.uk_en) return w.uk_en; return w.ex ? tx({uk:'напр.: ', pl:'np.: ', en:'e.g. '}) + w.ex : ''; }
  return lf(w, 'uk');
}
function wordsOf(lessons) {
  var seen = {}, out = [];
  lessons.forEach(function (l) {
    (lessonTasks(l) || []).forEach(function (tk) {
      if (tk.type === 'glossary') (tk.items || []).forEach(function (w) { if (!w.w || seen[w.w]) return; seen[w.w] = 1; out.push({w:w.w, m:wordMeaning(w), ipa:w.ipa || '', ex:w.ex || '', lesson:l.num}); });
      if (tk.type === 'match') (lf(tk, 'options') || []).forEach(function (o) { var s = String(o).split('='), k = (s[0] || '').trim(); if (!k || seen[k]) return; seen[k] = 1; var m = (s[1] || '').trim(); if (LANG === TARGET && (WDEFS[TARGET] || {})[k]) m = WDEFS[TARGET][k]; out.push({w:k, m:m, ipa:'', ex:'', lesson:l.num}); });
    });
  });
  return out;
}
var WKEY = function () { return 'ml_known_' + TARGET; };
function knownSet() { try { return JSON.parse(localStorage.getItem(WKEY()) || '{}'); } catch (e) { return {}; } }
function saveKnown(k) { try { localStorage.setItem(WKEY(), JSON.stringify(k)); } catch (e) {} }
function setKnownWord(word, val) { var k = knownSet(); if (val) k[word] = 1; else delete k[word]; saveKnown(k); if (USER) API.setKnown(TARGET, word, !!val).catch(function () {}); return k; }
function syncKnown() {
  if (!USER) return Promise.resolve();
  return API.knownList(TARGET).then(function (rows) {
    var local = knownSet(), server = {}; rows.forEach(function (r) { if (r.known !== false) server[r.word] = 1; });
    var synced = false; try { synced = localStorage.getItem(WKEY() + '_synced') === '1'; } catch (e) {}
    if (!synced) Object.keys(local).forEach(function (w) { if (!server[w]) { server[w] = 1; API.setKnown(TARGET, w, true).catch(function () {}); } });
    saveKnown(server); try { localStorage.setItem(WKEY() + '_synced', '1'); } catch (e) {}
  }).catch(function () {});
}
var WV = {mode:'list', q:'', only:'all'};
function viewWords() {
  if (!requireUser()) return Promise.resolve();
  return Promise.all([API.listCourses(false), API.myEnrollments(), API.myProgress(), loadDefs(), syncKnown()]).then(function (r) {
    var cs = r[0], enr = r[1], prog = r[2], done = {}; prog.forEach(function (p) { done[p.lesson_id] = 1; });
    var ids = cs.filter(function (c) { return enr.indexOf(c.id) > -1; }).map(function (c) { return c.id; });
    return doneLessons(ids, done).then(function (lists) {
      var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
      var groups = lists.map(function (ls, i) { var c = cs.filter(function (x) { return x.id === ids[i]; })[0]; var useLs = ls.filter(function (l) { return done[l.id]; }); return {c:c, words:wordsOf(useLs)}; }).filter(function (g) { return g.words.length; });
      var all = []; groups.forEach(function (g) { all = all.concat(g.words); });
      var known = knownSet();
      var head = '<div class="page"><div class="sec-head"><div class="eyebrow">' + FLAG[TARGET] + ' · ' + esc(langName(TARGET)) + '</div><h2>' + L('Мій словник', 'Mój słownik', 'My words') + '</h2><p class="lead">' + L('Слова з уроків, які ти пройшов. Повторюй їх у картках.', 'Słowa z lekcji, które ukończyłeś. Powtarzaj je na fiszkach.', 'Words from the lessons you have completed. Review them as flashcards.') + '</p></div>';
      if (!all.length) { $app.innerHTML = head + '<div class="empty">' + L('Тут з\'являться слова, щойно ти пройдеш перший урок.', 'Słowa pojawią się tu po ukończeniu pierwszej lekcji.', 'Words will appear here after your first lesson.') + ' <a href="#/trial">' + L('Почати урок', 'Zacznij lekcję', 'Start a lesson') + '</a></div></div>'; return; }
      var nKnown = all.filter(function (w) { return known[w.w]; }).length;
      var tabs = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:14px"><button class="vtab' + (WV.mode === 'list' ? ' on' : '') + '" data-wm="list">📖 ' + L('Список', 'Lista', 'List') + '</button><button class="vtab' + (WV.mode === 'cards' ? ' on' : '') + '" data-wm="cards">🃏 ' + L('Картки', 'Fiszki', 'Flashcards') + '</button><span class="muted small" style="align-self:center">' + all.length + ' ' + L('слів', 'słów', 'words') + ' · ✓ ' + nKnown + ' ' + L('вивчено', 'opanowanych', 'learned') + '</span></div>';
      if (WV.mode === 'list') {
        $app.innerHTML = head + tabs + '<input class="inp-s" id="wq" placeholder="🔍 ' + L('Пошук слова', 'Szukaj słowa', 'Search') + '" value="' + esc(WV.q) + '" style="max-width:360px;margin-bottom:14px">' +
          groups.map(function (g) { return '<div class="panel" style="margin-bottom:16px"><h3 style="margin-bottom:10px">' + esc(tr(g.c, 'title')) + '</h3><div class="wlist">' + g.words.map(function (w) { return '<div class="wrow' + (known[w.w] ? ' known' : '') + '" data-w="' + esc(w.w.toLowerCase() + ' ' + String(w.m).toLowerCase()) + '"><button type="button" class="spk" data-say="' + esc(w.w) + '">🔊</button><b>' + esc(w.w) + '</b><span class="muted small">' + esc(w.ipa) + '</span><span>' + esc(w.m) + '</span><button type="button" class="wk" data-k="' + esc(w.w) + '" title="' + L('Вивчено', 'Opanowane', 'Learned') + '">' + (known[w.w] ? '✓' : '○') + '</button></div>'; }).join('') + '</div></div>'; }).join('') + '</div>';
        var wq = document.getElementById('wq'), filt = function () { var q = wq.value.toLowerCase().trim(); WV.q = wq.value; document.querySelectorAll('.wrow').forEach(function (r) { r.hidden = q && r.dataset.w.indexOf(q) < 0; }); }; wq.oninput = filt; filt();
        document.querySelectorAll('.wk').forEach(function (b) { b.onclick = function () { var k = setKnownWord(b.dataset.k, !knownSet()[b.dataset.k]); b.textContent = k[b.dataset.k] ? '✓' : '○'; b.parentNode.classList.toggle('known', !!k[b.dataset.k]); }; });
      } else {
        var deck = shuffle(all.filter(function (w) { return WV.only === 'all' || !known[w.w]; })), i = 0, flipped = false;
        $app.innerHTML = head + tabs + '<div class="row" style="gap:8px;margin-bottom:12px"><button class="vtab' + (WV.only === 'all' ? ' on' : '') + '" data-wo="all">' + L('Усі', 'Wszystkie', 'All') + '</button><button class="vtab' + (WV.only === 'new' ? ' on' : '') + '" data-wo="new">' + L('Ще не вивчені', 'Do nauki', 'To learn') + '</button><label class="muted small" style="align-self:center;margin-left:8px"><input type="checkbox" id="wrev"> ' + L('Спершу значення', 'Najpierw znaczenie', 'Meaning first') + '</label></div><div id="fcw"></div>';
        var rev = false, box = document.getElementById('fcw');
        var draw = function () {
          if (!deck.length) { box.innerHTML = '<div class="empty">🎉 ' + L('Усі слова вивчено!', 'Wszystkie słowa opanowane!', 'All words learned!') + '</div>'; return; }
          if (i >= deck.length) { box.innerHTML = '<div class="empty">✓ ' + L('Колоду пройдено.', 'Talia przerobiona.', 'Deck finished.') + ' <button class="btn btn-red btn-sm" type="button" id="fcAgain">' + L('Ще раз', 'Jeszcze raz', 'Again') + '</button></div>'; document.getElementById('fcAgain').onclick = function () { deck = shuffle(deck); i = 0; draw(); }; return; }
          var w = deck[i], front = rev ? w.m : w.w, back = rev ? w.w : w.m;
          box.innerHTML = '<div class="fc-meta muted small">' + (i + 1) + ' / ' + deck.length + '</div><button type="button" class="fcard' + (flipped ? ' flip' : '') + '" id="fcard"><span class="fc-in"><span class="fc-f"><b>' + esc(front) + '</b>' + (!rev && w.ipa ? '<small>' + esc(w.ipa) + '</small>' : '') + '<em>' + L('натисни, щоб перевернути', 'kliknij, aby odwrócić', 'tap to flip') + '</em></span><span class="fc-b"><b>' + esc(back) + '</b>' + (w.ex ? '<small>' + esc(w.ex) + '</small>' : '') + '</span></span></button>' +
            '<div class="row fc-btns"><button type="button" class="spk" id="fcSay" data-say="' + esc(w.w) + '">🔊</button><button class="btn btn-ghost" type="button" id="fcAgainW">↺ ' + L('Ще вчу', 'Jeszcze się uczę', 'Still learning') + '</button><button class="btn btn-red" type="button" id="fcKnow">✓ ' + L('Знаю', 'Znam', 'I know it') + '</button></div>';
          document.getElementById('fcard').onclick = function () { flipped = !flipped; this.classList.toggle('flip', flipped); };
          document.getElementById('fcSay').onclick = function () { say(w.w); };
          document.getElementById('fcKnow').onclick = function () { setKnownWord(w.w, true); i++; flipped = false; draw(); };
          document.getElementById('fcAgainW').onclick = function () { if (knownSet()[w.w]) setKnownWord(w.w, false); deck.push(w); i++; flipped = false; draw(); };
        };
        document.getElementById('wrev').onchange = function (e) { rev = e.target.checked; flipped = false; draw(); };
        document.querySelectorAll('[data-wo]').forEach(function (b) { b.onclick = function () { WV.only = b.dataset.wo; viewWords(); }; });
        draw();
      }
      document.querySelectorAll('[data-wm]').forEach(function (b) { b.onclick = function () { WV.mode = b.dataset.wm; viewWords(); }; });
      document.querySelectorAll('.wrow .spk').forEach(function (s) { s.onclick = function () { say(s.dataset.say); }; });
    });
  });
}
function ltSlim(m) { if (m.msg) return m; return {o:m.offset, l:m.length, msg:m.message, r:(m.replacements || []).slice(0, 3).map(function (x) { return x.value; })}; }
function ltHtml(text, ms) {
  ms = ms.map(function (m) { return m.msg ? m : ltSlim(m); });
  if (ms.length === 1 && !ms[0].l) return '<b>⚠ ' + esc(ms[0].msg) + '</b>';
  if (!ms.length) return '<b>✓ ' + tx({uk:'Помилок не знайдено. Чудово!', pl:'Nie znaleziono błędów. Świetnie!', en:'No mistakes found. Great!'}) + '</b>';
  return '<b>' + tx({uk:'Знайдено можливих помилок: ', pl:'Znalezione możliwe błędy: ', en:'Possible mistakes found: '}) + ms.length + '</b><ol>' + ms.slice(0, 20).map(function (m) { return '<li><span class="ltbad">' + esc(text.substr(m.o, m.l)) + '</span>' + (m.r && m.r.length ? ' → <span class="ltgood">' + esc(m.r.join(' / ')) + '</span>' : '') + '<br><span class="muted small">' + esc(m.msg) + '</span></li>'; }).join('') + '</ol>';
}
function aiReply(payload) {
  var C = window.MOVILANG_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return Promise.reject(new Error('demo'));
  return fetch(C.SUPABASE_URL + '/functions/v1/ai-reply', {method:'POST', headers:{'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + C.SUPABASE_ANON_KEY}, body:JSON.stringify(payload)})
    .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error(j.error || 'ai'); return j; }); });
}
function wReplyCtx(w) {
  return (w.lesson_id ? API.getLesson(w.lesson_id).catch(function () { return null; }) : Promise.resolve(null)).then(function (l) {
    return (l ? API.getCourse(l.course_id).catch(function () { return null; }) : Promise.resolve(null)).then(function (c) {
      return {target:w.target || 'en', text:w.text, task:w.task || '', course:c ? (c.title_en || c.title) : '', lesson:l ? (l.title_en || l.title) : '', scene:l ? (l.scene_en || l.scene || '') : ''};
    });
  });
}
var PR_BUSY = false;
function processReplies() {
  if (!USER || PR_BUSY) return; PR_BUSY = true;
  var since = Date.now() - 3 * 86400000, got = [];
  API.myWritings().then(function (ws) {
    var todo = ws.filter(function (w) { return !w.reply && new Date(w.created_at).getTime() > since && String(w.text || '').length > 20; }).slice(0, 2);
    return todo.reduce(function (pr, w) { return pr.then(function () {
      return wReplyCtx(w).then(aiReply).then(function (o) { var rep = {who:o.who, seen:false, msgs:[{r:'char', t:o.reply, at:new Date().toISOString()}]}; got.push(o.who); return API.updateWriting(w.id, {reply:rep}); }).catch(function () {});
    }); }, Promise.resolve());
  }).catch(function () {}).then(function () {
    PR_BUSY = false;
    if (got.length) { if (API.clearCache) API.clearCache(); toast('💬 ' + got[0] + ' ' + tx({uk:'відповів(ла) на твій лист! Відкрий «Чати».', pl:'odpisał(a) na twój list! Otwórz „Czaty”.', en:'replied to your letter! Open “Chats”.'})); if (/#\/(cabinet|chats)/.test(location.hash)) route(); }
  });
}
function wThreadWrap(w, html) {
  var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); }, rp = w.reply;
  html = html.replace('<summary>', '<summary>' + (rp && rp.msgs ? '<span class="pill ' + (rp.seen ? '' : 'ok') + ' wrpill">📬 ' + esc(rp.who) + (rp.seen ? '' : ' · ' + L('нова відповідь', 'nowa odpowiedź', 'new reply')) + '</span>' : ''));
  var th = '';
  if (rp && rp.msgs) {
    th = '<a class="btn btn-ghost btn-sm wchatlink" href="#/chats">💬 ' + L('Відкрити чат з', 'Otwórz czat z', 'Open chat with') + ' ' + esc(rp.who) + ' →</a>';
  } else if (w.text && new Date(w.created_at).getTime() > Date.now() - 3 * 86400000) th = '<p class="muted small wth-wait">📬 ' + L('Персонаж скоро відповість на цей лист.', 'Postać wkrótce odpowie na ten list.', 'The character will reply to this letter soon.') + '</p>';
  return html.replace(/<\/div><\/details>$/, th + '</div></details>');
}
function wThreadBind(box, ws) {
  var W = {}; ws.forEach(function (w) { W[w.id] = w; });
  box.querySelectorAll('[data-wsay]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); say(b.dataset.wsay, SPEECH[b.dataset.wtg]); }; });
  box.querySelectorAll('details.wtxt').forEach(function (d) { d.addEventListener('toggle', function () { var w = W[d.dataset.id]; if (d.open && w && w.reply && !w.reply.seen) { w.reply.seen = true; API.updateWriting(w.id, {reply:w.reply}).catch(function () {}); var pl = d.querySelector('.wrpill'); if (pl) { pl.classList.remove('ok'); pl.textContent = '📬 ' + w.reply.who; } } }); });
  try { var ow = sessionStorage.getItem('ml_openw'); if (ow) { sessionStorage.removeItem('ml_openw'); var od = box.querySelector('details.wtxt[data-id="' + ow + '"]'); if (od) { od.open = true; setTimeout(function () { var last = od.querySelector('.wmsg:last-of-type') || od; last.scrollIntoView({behavior:'smooth', block:'center'}); }, 200); } } } catch (e) {}
  var nb = box.querySelector('[data-openw]'); if (nb) nb.onclick = function () { var d = box.querySelector('details.wtxt[data-id="' + nb.dataset.openw + '"]'); if (d) { d.open = true; d.scrollIntoView({behavior:'smooth', block:'start'}); } nb.remove(); };
  box.querySelectorAll('[data-wsend]').forEach(function (b) { b.onclick = function () {
    var w = W[b.dataset.wsend], ta = box.querySelector('[data-wta="' + b.dataset.wsend + '"]'), txt = ta.value.trim();
    if (txt.split(/\s+/).length < 3) { toast(tx({uk:'Напиши хоча б кілька слів', pl:'Napisz chociaż kilka słów', en:'Write at least a few words'}), 'info'); return; }
    b.disabled = true; ta.disabled = true; b.textContent = '⏳ ' + tx({uk:'Надсилаю…', pl:'Wysyłam…', en:'Sending…'});
    w.reply.msgs.push({r:'me', t:txt, at:new Date().toISOString()});
    API.updateWriting(w.id, {reply:w.reply}).then(function () { return wReplyCtx(w); }).then(function (ctx) { ctx.who = w.reply.who; ctx.history = w.reply.msgs; return aiReply(ctx); })
      .then(function (o) { w.reply.msgs.push({r:'char', t:o.reply, at:new Date().toISOString()}); w.reply.seen = true; return API.updateWriting(w.id, {reply:w.reply}); })
      .catch(function () { toast(tx({uk:'Лист збережено. Відповідь прийде трохи пізніше.', pl:'List zapisany. Odpowiedź przyjdzie trochę później.', en:'Saved. The reply will come a bit later.'}), 'info'); })
      .then(function () { try { sessionStorage.setItem('ml_openw', w.id); } catch (e) {} if (API.clearCache) API.clearCache(); route(); });
  }; });
  box.querySelectorAll('[data-retry]').forEach(function (el) { var w = W[el.dataset.retry]; wReplyCtx(w).then(function (ctx) { ctx.who = w.reply.who; ctx.history = w.reply.msgs; return aiReply(ctx); }).then(function (o) { w.reply.msgs.push({r:'char', t:o.reply, at:new Date().toISOString()}); w.reply.seen = false; return API.updateWriting(w.id, {reply:w.reply}).then(function () { if (API.clearCache) API.clearCache(); route(); }); }).catch(function () {}); });
}
/* ================= messenger with course characters ================= */
var CHAT_MAX = 40;
function chNorm(s) { return String(s || '').toLowerCase().replace(/[^\p{L} ]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
function chSame(a, b) { a = chNorm(a); b = chNorm(b); if (!a || !b) return false; if (a === b || a.indexOf(b) > -1 || b.indexOf(a) > -1) return true; var la = a.split(' '), lb = b.split(' '); return la[la.length - 1] === lb[lb.length - 1] && la[la.length - 1].length > 3 || la[0] === lb[0] && la[0].length > 3; }
function chColor(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return 'hsl(' + h + ' 55% 45%)'; }
function chAva(name, big) { var p = String(name || '?').trim().split(/\s+/); return '<span class="ch-ava' + (big ? ' big' : '') + '" style="background:' + chColor(name) + '">' + esc((p[0][0] || '?') + (p[1] ? p[1][0] : '')).toUpperCase() + '</span>'; }
function chTime(at) { if (!at) return ''; var d = new Date(at), now = new Date(); return d.toDateString() === now.toDateString() ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : fmtDate(at); }
function chParseTask(task) { var m = /^chat:([^|]*)\|(.*)$/.exec(String(task || '')); return m ? {who:m[1], cid:m[2]} : null; }
/* Build contacts: course characters (from "cards" tasks) + everyone who has written back */
function chLoad() {
  return Promise.all([API.myWritings(), API.myEnrollments().catch(function () { return []; })]).then(function (r) {
    var ws = r[0] || [], cids = (r[1] || []).slice();
    var lessonIds = {}; ws.forEach(function (w) { if (w.lesson_id) lessonIds[w.lesson_id] = 1; });
    return Promise.all(Object.keys(lessonIds).map(function (id) { return API.getLesson(id).catch(function () { return null; }); })).then(function (ls) {
      var LC = {}; ls.forEach(function (l) { if (l) { LC[l.id] = l.course_id; if (cids.indexOf(l.course_id) < 0) cids.push(l.course_id); } });
      ws.forEach(function (w) { var p = chParseTask(w.task); if (p && p.cid && cids.indexOf(p.cid) < 0) cids.push(p.cid); });
      return Promise.all(cids.map(function (cid) { return Promise.all([API.getCourse(cid).catch(function () { return null; }), []]); })).then(function (cs) {
        var contacts = [], byKey = {};
        function add(cid, course, name, role, alias) { var al = [name].concat(alias || []).filter(Boolean); var ex = contacts.filter(function (c) { return c.cid === cid && c.alias.some(function (a) { return al.some(function (b) { return chSame(a, b); }); }); })[0]; if (ex) { if (role && !ex.role) ex.role = role; al.forEach(function (a) { if (ex.alias.indexOf(a) < 0) ex.alias.push(a); }); return ex; } var c = {key:cid + '~' + chNorm(al[al.length - 1]).replace(/ /g, '-'), cid:cid, course:course, name:name, aiName:al[al.length - 1], alias:al, role:role || '', threads:[]}; contacts.push(c); byKey[c.key] = c; return c; }
        /* kontakty tylko z listów pisanych w zadaniach — bez całej obsady kursu */
        var CM = {}; cs.forEach(function (x, i) { if (x[0]) CM[cids[i]] = x[0]; });
        ws.forEach(function (w) {
          var p = chParseTask(w.task), cid = p ? p.cid : LC[w.lesson_id], who = p ? p.who : (w.reply && w.reply.who);
          if (!cid || !who || !CM[cid]) return;
          add(cid, CM[cid], who).threads.push(w);
        });
        contacts.forEach(function (c) {
          c.threads.sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
          c.msgs = []; c.unread = 0;
          c.threads.forEach(function (w) {
            var p = chParseTask(w.task);
            if (!p) c.msgs.push({r:'me', t:w.text, at:w.created_at, chk:w.issues && w.issues.ai ? w.issues : null, letter:true, w:w});
            ((w.reply && w.reply.msgs) || []).forEach(function (m, k) { c.msgs.push({r:m.r, t:m.t, at:m.at, chk:m.chk || (p && k === 0 && w.issues && w.issues.ai ? w.issues : null), w:w, k:k}); });
            if (w.reply && w.reply.msgs && !w.reply.seen) c.unread++;
          });
          c.last = c.msgs[c.msgs.length - 1] || null;
          c.target = (c.threads[c.threads.length - 1] || {}).target || TARGET;
        });
        contacts.sort(function (a, b) { var A = a.last ? a.last.at : '', B = b.last ? b.last.at : ''; return A === B ? (a.name < b.name ? -1 : 1) : (A < B ? 1 : -1); });
        return {contacts:contacts, byKey:byKey};
      });
    });
  });
}
function chCheckHtml(chk, open) {
  if (!chk) return '';
  var n = (chk.errors || []).length, L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  if (chk.pending) return '<div class="ch-chk wait">⏳ ' + L('Перевіряю помилки…', 'Sprawdzam błędy…', 'Checking mistakes…') + '</div>';
  if (chk.fail) return '<div class="ch-chk wait">' + L('Перевірка зараз недоступна', 'Sprawdzanie teraz niedostępne', 'Check unavailable right now') + '</div>';
  return '<details class="ch-chk ' + (n ? 'bad' : 'ok') + '"' + (open ? ' open' : '') + '><summary>' + (n ? '✍ ' + n + ' ' + L('помилк' + (n === 1 ? 'а' : n < 5 ? 'и' : ''), n === 1 ? 'błąd' : n < 5 ? 'błędy' : 'błędów', n === 1 ? 'mistake' : 'mistakes') : '✓ ' + L('без помилок', 'bez błędów', 'no mistakes')) + (chk.score != null ? ' · ' + chk.score + '/100' : '') + '</summary>' +
    (n ? '<ul>' + chk.errors.map(function (e) { return '<li><s>' + esc(e.wrong) + '</s> → <b>' + esc(e.fix) + '</b><br><span>' + esc(e.why) + '</span></li>'; }).join('') + '</ul>' : '') + (chk.comment ? '<p>' + esc(chk.comment) + '</p>' : '') + '</details>';
}
function chFit() {
  var w = document.getElementById('chats'); if (!w) return;
  if (window.innerWidth > 760 || !w.classList.contains('has-cur')) { w.style.removeProperty('--chh'); return; }
  var nav = document.querySelector('nav.top'), mn = document.getElementById('mnav'), top = nav ? nav.getBoundingClientRect().bottom : 60, bot = mn ? window.innerHeight - mn.getBoundingClientRect().top : 90;
  window.scrollTo(0, w.getBoundingClientRect().top + window.scrollY - top - 8);
  w.style.setProperty('--chh', Math.max(320, window.innerHeight - top - bot - 16) + 'px');
}
window.addEventListener('resize', function () { if (/#\/chats/.test(location.hash)) chFit(); });
function viewChats(key) {
  if (!requireUser()) return Promise.resolve();
  var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  $app.innerHTML = '<div class="page"><p class="muted">' + L('Відкриваю чати…', 'Otwieram czaty…', 'Opening chats…') + '</p></div>';
  return chLoad().then(function (D) {
    var cur = key ? D.byKey[decodeURIComponent(key)] : null, q = '';
    $app.innerHTML = '<div class="page chats-page"><div class="sec-head"><div class="eyebrow">💬 ' + L('Чати з героями', 'Czaty z bohaterami', 'Chats with characters') + '</div><h2>' + L('Пиши героям курсу — вони відповідають', 'Pisz do bohaterów — oni odpisują', 'Write to the characters — they write back') + '</h2></div>' +
      '<div class="chats' + (cur ? ' has-cur' : '') + '" id="chats"><aside class="ch-list"><input class="inp-s ch-q" id="chQ" type="search" placeholder="' + L('Пошук героя…', 'Szukaj bohatera…', 'Find a character…') + '"><div id="chL"></div></aside><section class="ch-win" id="chW"></section></div></div>';
    var listEl = document.getElementById('chL'), win = document.getElementById('chW'), wrap = document.getElementById('chats');
    function drawList() {
      if (!D.contacts.some(function (c) { return c.threads.length; })) { listEl.innerHTML = '<p class="muted small" style="padding:12px">' + L('Тут поки порожньо. Коли в уроці напишеш лист героєві, він з\'явиться тут і відповість — тоді можна листуватися далі.', 'Na razie pusto. Gdy w lekcji napiszesz list do bohatera, pojawi się tutaj i odpisze — wtedy możecie rozmawiać dalej.', 'Nothing here yet. When you write a letter to a character in a lesson, they will appear here and reply, and you can keep chatting.') + '</p>'; return; }
      var ql = q.toLowerCase(), groups = {}, order = [];
      D.contacts.forEach(function (c) { if (!c.threads.length) return; if (ql && (c.name + ' ' + tr(c.course, 'title')).toLowerCase().indexOf(ql) < 0) return; var g = c.cid; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c); });
      /* kontakty są już posortowane od najnowszej rozmowy, więc kolejność kursów też idzie od najnowszego */
      listEl.innerHTML = order.map(function (g) { return '<div class="ch-grp">' + esc(tr(groups[g][0].course, 'title')) + ' <span class="ch-gn">' + groups[g].length + '</span></div>' + groups[g].map(function (c) {
        return '<a class="ch-item' + (c === cur ? ' on' : '') + '" href="#/chats/' + encodeURIComponent(c.key) + '">' + chAva(c.name) + '<span class="ch-it"><b>' + esc(c.name) + '</b><span class="muted small">' + (c.last ? (c.last.r === 'me' ? L('Ти: ', 'Ty: ', 'You: ') : '') + esc(String(c.last.t).slice(0, 48)) : esc(c.role || tr(c.course, 'title'))) + '</span></span><span class="ch-meta">' + (c.last ? '<span class="muted small">' + chTime(c.last.at) + '</span>' : '') + (c.unread ? '<i class="ch-badge">' + c.unread + '</i>' : '') + '</span></a>'; }).join(''); }).join('') || '<p class="muted small" style="padding:12px">' + L('Нічого не знайдено.', 'Nic nie znaleziono.', 'Nothing found.') + '</p>';
    }
    function drawWin() {
      if (!cur) { win.innerHTML = '<div class="ch-empty">💬<p>' + L('Обери героя зліва, щоб почати листування.', 'Wybierz bohatera po lewej, aby zacząć rozmowę.', 'Pick a character on the left to start chatting.') + '</p></div>'; return; }
      var c = cur, last = c.threads[c.threads.length - 1], waiting = c.last && c.last.r === 'me', full = last && last.reply && last.reply.msgs && last.reply.msgs.length >= CHAT_MAX;
      var day = '';
      win.innerHTML = '<header class="ch-head"><a class="ch-back" href="#/chats">←</a>' + chAva(c.name, true) + '<div><b>' + esc(c.name) + '</b><div class="muted small">' + esc(tr(c.course, 'title')) + ' · ' + FLAG[c.target] + (c.role ? ' · ' + esc(c.role) : '') + '</div></div></header>' +
        '<div class="ch-msgs" id="chM">' + (c.msgs.length ? '' : '<div class="ch-hint">' + L('Напиши першим! Привітайся, запитай щось про сцену або розкажи про свій день — мовою, яку вивчаєш.', 'Napisz pierwszy! Przywitaj się, zapytaj o scenę albo opowiedz o swoim dniu — w języku, którego się uczysz.', 'Write first! Say hi, ask about a scene or tell them about your day — in the language you are learning.') + '</div>') +
        c.msgs.map(function (m, i) {
          var d = fmtDate(m.at), sep = d !== day ? '<div class="ch-day">' + d + '</div>' : ''; day = d;
          return sep + '<div class="ch-row ' + (m.r === 'me' ? 'me' : 'them') + '"><div class="ch-bub">' + (m.letter ? '<div class="ch-tag">✉ ' + L('лист з уроку', 'list z lekcji', 'letter from a lesson') + '</div>' : '') + '<p>' + esc(m.t) + '</p><div class="ch-foot">' + (m.r === 'me' ? '' : '<button type="button" class="spk" data-csay="' + i + '">🔊</button>') + '<span>' + chTime(m.at) + '</span></div></div>' + (m.r === 'me' ? chCheckHtml(m.chk, i === c.msgs.length - 1 || (i === c.msgs.length - 2 && !waiting)) : '') + '</div>';
        }).join('') + (waiting ? '<div class="ch-row them"><div class="ch-bub ch-typing"><i></i><i></i><i></i></div></div>' : '') + '</div>' +
        (full ? '<p class="muted small ch-full">' + L('Ця розмова дуже довга — напиши новий лист в уроці, щоб почати нову.', 'Ta rozmowa jest bardzo długa — napisz nowy list w lekcji.', 'This conversation is very long — write a new letter in a lesson to start another.') + '</p>' :
        '<form class="ch-send" id="chF"><textarea id="chT" rows="1" placeholder="' + L('Повідомлення мовою курсу…', 'Wiadomość w języku kursu…', 'Message in the course language…') + '"></textarea><button class="btn btn-red" type="submit" id="chB" aria-label="' + L('Надіслати', 'Wyślij', 'Send') + '">➤</button></form>');
      chFit(); var M = document.getElementById('chM'); M.scrollTop = M.scrollHeight;
      win.querySelectorAll('[data-csay]').forEach(function (b) { b.onclick = function () { say(c.msgs[+b.dataset.csay].t, SPEECH[c.target]); }; });
      if (c.unread) { c.threads.forEach(function (w) { if (w.reply && !w.reply.seen) { w.reply.seen = true; API.updateWriting(w.id, {reply:w.reply}).catch(function () {}); } }); c.unread = 0; drawList(); }
      var T = document.getElementById('chT'), F = document.getElementById('chF');
      if (T) { T.oninput = function () { T.style.height = 'auto'; T.style.height = Math.min(140, T.scrollHeight) + 'px'; }; T.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 760) { e.preventDefault(); F.requestSubmit(); } }; if (window.innerWidth > 760) T.focus({preventScroll:true}); }
      if (F) F.onsubmit = function (e) { e.preventDefault(); send(T.value.trim()); };
      if (waiting) retry();
    }
    function persist(w) { return w.id ? API.updateWriting(w.id, {reply:w.reply}) : Promise.resolve(); }
    function analyse(w, m) {
      m.chk = {pending:true}; persist(w);
      return aiCheck(m.t, tx({uk:'Повідомлення в чаті героєві ', pl:'Wiadomość na czacie do ', en:'Chat message to '}) + (cur.aiName || cur.name) + '. ' + tx({uk:'Оцінюй лише мовні помилки, не тему.', pl:'Oceniaj tylko błędy językowe.', en:'Judge only language mistakes, not the topic.'}), w.target || TARGET)
        .then(function (o) { m.chk = {ai:1, score:o.score, lang_ok:o.lang_ok, comment:o.comment, errors:o.errors || []}; }).catch(function () { m.chk = {fail:true}; }).then(function () { return persist(w); });
    }
    function ask(w) {
      var c = cur;
      return wReplyCtx(w).then(function (ctx) { ctx.who = c.aiName || c.name; if (chParseTask(w.task)) { ctx.task = 'Free text chat with ' + (c.aiName || c.name) + ' (course ' + (c.course.title_en || c.course.title) + ')'; ctx.course = c.course.title_en || c.course.title; } ctx.history = w.reply.msgs.map(function (m) { return {r:m.r, t:m.t}; }); if (chParseTask(w.task)) { ctx.text = ctx.history[0].t; ctx.history = ctx.history.slice(1); } return aiReply(ctx); })
        .then(function (o) { w.reply.msgs.push({r:'char', t:o.reply, at:new Date().toISOString()}); w.reply.seen = true; return persist(w); });
    }
    var busy = false;
    function retry() { if (busy) return; busy = true; var w = cur.threads[cur.threads.length - 1]; ask(w).catch(function () {}).then(function () { busy = false; refresh(); }); }
    function send(txt) {
      if (busy || !txt) return; if (txt.split(/\s+/).length < 2) { toast(L('Напиши хоча б кілька слів', 'Napisz chociaż kilka słów', 'Write at least a few words'), 'info'); return; }
      busy = true; var c = cur, w = c.threads[c.threads.length - 1], now = new Date().toISOString(), startP;
      if (!w) {
        w = {lesson_id:null, target:TARGET, support:LANG, task:'chat:' + (c.aiName || c.name) + '|' + c.cid, text:txt, status:'checked', seen:true, reply:{who:c.aiName || c.name, seen:true, msgs:[{r:'me', t:txt, at:now}]}};
        startP = API.saveWriting(w).then(function (row) { if (row && row.id) w.id = row.id; c.threads.push(w); });
      } else { if (!w.reply) w.reply = {who:c.aiName || c.name, seen:true, msgs:[]}; w.reply.msgs.push({r:'me', t:txt, at:now}); startP = persist(w); }
      var m = w.reply.msgs[w.reply.msgs.length - 1];
      c.msgs.push({r:'me', t:txt, at:now, chk:{pending:true}, w:w}); c.last = c.msgs[c.msgs.length - 1];
      drawWin(); drawList();
      startP.then(function () { return Promise.all([analyse(w, m), ask(w).catch(function () { toast(L('Герой зараз зайнятий — відповість трохи пізніше.', 'Bohater jest zajęty — odpisze trochę później.', 'The character is busy — they will reply a bit later.'), 'info'); })]); })
        .then(function () { busy = false; refresh(); });
    }
    function refresh() { if (API.clearCache) API.clearCache(); var k = cur && cur.key; chLoad().then(function (D2) { D = D2; cur = k ? D.byKey[k] : null; drawList(); drawWin(); }); }
    document.getElementById('chQ').oninput = function (e) { q = e.target.value.trim(); drawList(); };
    drawList(); drawWin();
  });
}

function renderWritings(host) {
  if (!host || !USER) return;
  API.myWritings().then(function (ws) {
    ws = ws.filter(function (w) { return !chParseTask(w.task); });
    if (!ws.length) return;
    var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
    var box = document.createElement('div'); box.className = 'box'; box.id = 'myTexts'; box.style.marginTop = '18px';
    var unseenR = ws.filter(function (w) { return w.reply && w.reply.msgs && !w.reply.seen; });
    box.innerHTML = '<h4>✍ ' + L('Мої тексти і листи', 'Moje teksty i listy', 'My texts and letters') + '</h4>' + (unseenR.length ? '<button type="button" class="wnewr" data-openw="' + esc(unseenR[0].id) + '">📬 ' + L('Тобі відповів', 'Odpisał(a) ci', 'You have a reply from') + ' <b>' + esc(unseenR[0].reply.who) + '</b>' + (unseenR.length > 1 ? ' +' + (unseenR.length - 1) : '') + ' →</button>' : '') + '<div class="wtexts">' + ws.map(function (w) {
      var n = w.issues && w.issues.ai ? (w.issues.errors || []).length : (w.issues || []).length, st = w.status === 'pending' ? '<span class="pill warn">⏳ ' + L('чекає на перевірку', 'czeka na sprawdzenie', 'waiting for check') + '</span>' : '<span class="pill ' + (n ? 'warn' : 'ok') + '">' + (n ? n + ' ' + L('помилок', 'błędów', 'mistakes') : '✓ ' + L('без помилок', 'bez błędów', 'no mistakes')) + '</span>' + (w.seen ? '' : ' <span class="pill ok">' + L('нове', 'nowe', 'new') + '</span>');
      return wThreadWrap(w, '<details class="wtxt" data-id="' + esc(w.id) + '"' + (w.seen ? '' : ' data-unseen="1"') + '><summary><span>' + FLAG[w.target || 'en'] + ' · ' + fmtDate(w.created_at) + '</span><span class="muted small wsnip">' + esc(String(w.text).slice(0, 60)) + '…</span>' + st + '</summary><div class="wbody"><p class="wfull">' + esc(w.text) + '</p>' + (w.status === 'pending' ? '<p class="muted small">' + L('Ми перевіримо текст автоматично, щойно сервіс буде доступний. Сайт повідомить, коли результат буде готовий.', 'Sprawdzimy tekst automatycznie, gdy usługa będzie dostępna. Strona da znać, gdy wynik będzie gotowy.', 'We will check it automatically when the service is available. The site will notify you.') + '</p>' : '<div class="ltbox">' + issuesHtml(w.text, w.issues) + '</div>') + '</div></details>');
    }).join('') + '</div>';
    host.appendChild(box); wThreadBind(box, ws);
    box.querySelectorAll('details[data-unseen]').forEach(function (d) { d.addEventListener('toggle', function () { if (d.open && d.dataset.unseen) { delete d.dataset.unseen; API.updateWriting(+d.dataset.id || d.dataset.id, {seen:true}).catch(function () {}); } }); });
    if (location.hash.indexOf('texts') > -1) box.scrollIntoView({behavior:'smooth'});
  }).catch(function () {});
}
function aiCheck(text, task, tg) {
  var C = window.MOVILANG_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return Promise.reject(new Error('demo'));
  return fetch(C.SUPABASE_URL + '/functions/v1/ai-check', {method:'POST', headers:{'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + C.SUPABASE_ANON_KEY}, body:JSON.stringify({text:text, task:task || '', target:tg, support:LANG, level:'B1'})})
    .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) { var em = (j.error || 'ai') + (j.detail ? ': ' + j.detail : ''); if (isAdm()) toast('AI: ' + em.slice(0, 220), 'err'); try { console.warn('ai-check', em); } catch (e) {} throw new Error(em); } return j; }); });
}
function smartCheck(text, task, tg) {
  tg = tg || TARGET;
  return aiCheck(text, task, tg).then(function (o) {
    var iss = {ai:1, score:o.score, lang_ok:o.lang_ok, task_done:o.task_done, comment:o.comment, errors:o.errors || []};
    return {issues:iss, score:o.score, wrongLang:!o.lang_ok, pass:!!(o.lang_ok && o.task_done && o.score >= 60)};
  });
}
function aiHtml(o) {
  var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  var sc = +o.score || 0, col = sc >= 80 ? 'ok' : sc >= 60 ? 'warn' : 'bad';
  return '<div class="aihead"><span class="aiscore ' + col + '">' + sc + '<small>/100</small></span><div><b>🤖 ' + L('Оцінка ШІ-вчителя', 'Ocena nauczyciela AI', 'AI teacher feedback') + '</b><div class="muted small">' + (o.lang_ok ? '✓ ' + L('правильна мова', 'właściwy język', 'right language') : '⚠ ' + L('не та мова', 'zły język', 'wrong language')) + ' · ' + (o.task_done ? '✓ ' + L('завдання виконано', 'zadanie wykonane', 'task done') : '⚠ ' + L('завдання виконано не повністю', 'zadanie wykonane częściowo', 'task not fully done')) + '</div></div></div>' +
    (o.comment ? '<p class="aicomment">' + esc(o.comment) + '</p>' : '') +
    ((o.errors || []).length ? '<ol>' + o.errors.map(function (e) { return '<li><span class="ltbad">' + esc(e.wrong) + '</span> → <span class="ltgood">' + esc(e.fix) + '</span><br><span class="muted small">' + esc(e.why) + '</span></li>'; }).join('') + '</ol>' : '<b>✓ ' + L('Помилок не знайдено.', 'Nie znaleziono błędów.', 'No mistakes found.') + '</b>') +
    '<p class="muted small" style="margin-top:8px">' + L('Оцінку зробив ШІ — він може помилятися.', 'Ocenę wystawiło AI — może się mylić.', 'Graded by AI — it can make mistakes.') + '</p>';
}
function issuesHtml(text, iss) { return iss && iss.ai ? aiHtml(iss) : ltHtml(text, iss || []); }
var PW_BUSY = false;
function processPendingWritings() {
  if (!USER || PW_BUSY) return; PW_BUSY = true;
  API.myWritings().then(function (ws) {
    var pend = ws.filter(function (w) { return w.status === 'pending'; }).slice(0, 3), okN = 0;
    return pend.reduce(function (pr, w) { return pr.then(function () {
      return smartCheck(w.text, w.task, w.target || TARGET).then(function (r) { okN++; return API.updateWriting(w.id, {status:'checked', issues:r.issues, score:r.score, checked_at:new Date().toISOString(), seen:false}); }).catch(function (e) { if (isAdm()) toast('AI: ' + ((e && e.message) || e)); });
    }); }, Promise.resolve()).then(function () { if (okN) { if (API.clearCache) API.clearCache(); toast('✓ ' + tx({uk:'Твій текст перевірено! Результат — у Кабінет → Мої тексти.', pl:'Twój tekst został sprawdzony! Wynik w Konto → Moje teksty.', en:'Your text has been checked! See Account → My texts.'})); } });
  }).catch(function () {}).then(function () { PW_BUSY = false; });
}
/* навичка завдання або окремого пункту набору: gra граматика, voc слова, ord порядок слів, wri письмо, dia репліки, sto розуміння, spk мовлення */
var SK_TAG = {grammar:'gra', build:'ord', word:'voc', line:'dia', dubbing:'dia', type:'wri', write:'wri', story:'sto', 'who said it?':'sto'};
var SK_TYPE = {match:'voc', speed:'voc', vocabulary:'voc', reading:'gra', grammar:'gra', fix:'gra', order:'ord', type:'wri', final:'wri', speaking:'spk'};
function skOf(tk, it) { if (tk.type === 'drill') { it = it || (tk.items || [])[0] || {}; return SK_TAG[String(it.tag_en || '').toLowerCase()] || (it.k === 'order' ? 'ord' : it.k === 'type' ? 'wri' : tk.kind === 'vocab' ? 'voc' : 'gra'); } return SK_TYPE[tk.type] || 'sto'; }
function skCount(tk) { var c = {}, add = function (k, n) { c[k] = (c[k] || 0) + n; }, its = (tk.items || []).filter(function (i) { return i && (i.options || i.tok); });
  if (tk.type === 'drill') its.forEach(function (i) { add(skOf(tk, i), 1); }); else if (tk.type === 'match') add('voc', (tk.options || []).length || 1); else if (tk.type === 'speed') add('voc', (tk.pairs || []).length || 1); else if (tk.type === 'quest') add('sto', Math.max(1, Object.keys(tk.steps || {}).length)); else add(skOf(tk), its.length || 1); return c; }
function runPlayer(container, lesson, onFinish, ctxLs) {
  var hints = {}, errs = {}, tStart = {}, durs = {}, tasks = withReading(upgradeLesson(glossFix(lessonTasks(lesson), lesson._slug || '', lesson.num).filter(function (x) { return !(x.say && x.type !== 'speaking'); }))), cur = 0, res = [], finalText = '', snaps = [], maxReached = 0;
  var FREE = isAdm() && ADMIN_MODE; if (FREE) maxReached = tasks.length - 1;
  var scored = tasks.filter(function (x) { return !isInfo(x.type); }).length;
  function numOf(i) { var n = 0; for (var j = 0; j <= i; j++) if (!isInfo(tasks[j].type)) n++; return n; }
  function tag(tk) { return lf(tk, 'label') || ttName(tk.type); }
  container.innerHTML = (FREE ? '<div class="admnav">🛠 ' + tx({uk:'Режим адміна: можна вільно переходити між завданнями справа, не відповідаючи.', pl:'Tryb admina: możesz swobodnie przechodzić między zadaniami po prawej, bez odpowiadania.', en:'Admin mode: jump freely between tasks on the right without answering.'}) + '</div>' : '') + '<div class="trial"><div class="tcard" id="tcard" aria-live="polite"></div><div class="tside" id="tside"></div></div>';
  var card = container.querySelector('#tcard'), side = container.querySelector('#tside');
  /* ігровий режим (play.js): ті самі завдання, розіграні як міні-ігри */
  var PLAY = window.PLAY_SLUG && window.MLPLAY && MLPLAY.on(window.PLAY_SLUG) ? window.PLAY_SLUG : null, phud = null;
  if (PLAY) { phud = document.createElement('div'); phud.className = 'pl-hud'; container.insertBefore(phud, container.querySelector('.trial')); container.classList.add('pl-on'); }
  /* «Шлях» (play-way.js): учень обирає, куди йти далі; T0 — порядок з бази, tasks — порядок за його вибором */
  var T0 = tasks.slice(), WJ = null; if (PLAY && window.MLWAY && MLWAY.on(PLAY)) try { WJ = MLWAY.plan(T0, +lesson.num || 1, PLAY); } catch (e) { console.warn('way', e); }
  function wayOrder() { if (WJ) { var o = MLWAY.order(WJ); for (var i = 0; i < o.length; i++) tasks[i] = T0[o[i]]; } }
  function wayStep(cb) { if (!WJ || cur < maxReached && !FREE) return false; try { return MLWAY.step(papi({way:WJ, base:T0, res:res, reorder:function () { wayOrder(); renderSide(); }, saveWay:lpSave}), cb); } catch (e) { console.warn('way', e); return false; } }
  function papi(x) { var tk = tasks[cur]; return Object.assign({slug:PLAY, hud:phud, card:card, lesson:lesson, tasks:tasks, cur:cur, tk:tk, LANG:LANG, TARGET:TARGET, L:L3x, lf:lf, esc:esc, norm:norm, say:say, meaning:wordMeaning, done:done, err:errIt, errRaw:function (q, a, r) { errAdd(null, q, a, r); },
    sound:function (k) { fxSound(k); }, head:function () { return head(tk); }, foot:foot, bind:function () { bindSay(tk); }, pass:function () { res[cur] = null; next(); },
    off:function () { lsSet('ml_play', 0); location.reload(); },
    adminSkip:function () { if (!FREE || cur >= tasks.length - 1) return; var b = card.querySelector('#tnext'); if (b) { b.hidden = false; b.textContent = '⏭ ' + L3x('Пропустити (адмін)', 'Pomiń (admin)', 'Skip (admin)'); b.onclick = function () { cur++; render(); }; } },
    pairs:function () { return (lf(tk, 'options') || []).map(function (p, i) { var a = String(p).split('='), l0 = a[0].trim(), dd = LANG === TARGET && (WDEFS[TARGET] || {})[l0]; return {l:l0, r:dd || a.slice(1).join('=').trim(), i:i}; }); },
    speed:function () { return (lf(tk, 'pairs') || tk.pairs || []).map(function (p) { var a = String(p).split('='), dd = LANG === TARGET && (WDEFS[TARGET] || {})[a[0]]; return {w:a[0], tr:dd || a.slice(1).join('=')}; }); },
    redeem:function (ms) { var n = 0; res.forEach(function (ok, i) { if (ok !== false) return; var m = ms.filter(function (x) { return x.t === i; }); if (m.length && m.every(function (x) { return x.w; })) { res[i] = true; n++; } }); lpSave(); renderSide(); return n; }}, x || {}); }
  function renderSide() { side.innerHTML = tasks.map(function (tk, i) { var c = i === cur ? 'on' : '', fg = WJ && MLWAY.fogged(WJ, i) && !FREE; if (res[i] === true) c += ' ok'; if (res[i] === false) c += ' bad'; return '<button type="button" class="tstep ' + c + (i <= maxReached && i !== cur ? ' nav' : '') + '" data-go="' + i + '"' + (i > maxReached ? ' disabled' : '') + '><i>' + (tk.type === 'intro' ? '▶' : isInfo(tk.type) ? '📖' : numOf(i)) + '</i>' + (fg ? '· · ·' : esc(tag(tk))) + (res[i] != null ? '' : '') + '</button>'; }).join('');
    side.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.go; if (i <= maxReached && i !== cur) { cur = i; render(); } }; }); }
  function plainQ(s) { return String(s || '').replace(/<[^>]+>/g, '').replace(/_{2,}/g, '…'); }
  function qFmt(v) { return esc(nestQ(v)).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/_{3,}/g, '<span class="gap">____</span>'); }
  // Якщо репліка з пропуском є лише в q (мовою навчання), а переклад q_xx — без пропуску, показуємо обидва: репліку і переклад під нею.
  function qHtml(tk) { var loc = lf(tk, 'q'); if (/_{3,}/.test(tk.q || '') && loc !== tk.q && !/_{3,}/.test(loc || '')) return '<span class="q-line">' + qFmt(tk.q) + '</span><span class="q-sub">' + qFmt(loc) + '</span>'; return qFmt(loc); }
  function head(tk) {
    var n = numOf(cur);
    return '<div class="ttop"><span class="ttag">' + esc(tag(tk)) + '</span>' + (isInfo(tk.type) ? '' : '<span class="tcount">' + n + ' / ' + scored + '</span>') + '</div>' +
      (tk.img ? '<div class="illu">' + illu(tk.img) + '</div>' : '') +
      (tk.ins ? '<div class="tins">' + esc(lf(tk, 'ins')) + '</div>' : TASK_INS[tk.type] ? '<div class="tins">' + t(TASK_INS[tk.type]) + '</div>' : '') +
      (tk.scene ? '<div class="tscene"><b>' + t('Сцена:') + '</b> ' + esc(lf(tk, 'scene')) + '</div>' : '') + '<div class="tq' + ((isInfo(tk.type) && (tk.type !== 'intro' || String(lf(tk, 'q') || '').length > 110)) || tk.type === 'quest' ? ' tq-info' : '') + (tk.type === 'intro' && String(lf(tk, 'q') || '').length > 110 ? ' tq-rule' : '') + '">' + (isInfo(tk.type) ? esc(lf(tk, 'q') || '') : qHtml(tk)) + '</div>' +
      '<div class="tktools">' + (!isInfo(tk.type) ? '<span id="wtSlot"></span>' : '') + (!isInfo(tk.type) && !tk['q_' + LANG] && tk['qt_' + LANG] ? '<div class="qtrw"><button type="button" class="qtrb" id="qtrBtn">🌐 ' + tx({uk:'Перекласти питання', pl:'Przetłumacz pytanie', en:'Translate the question'}) + '</button><div class="qtrt" id="qtrText" hidden>' + esc(tk['qt_' + LANG]).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/_{3,}/g, '<span class="gap">____</span>') + '</div></div>' : '') +
      (gRuleTask(tk, lesson) ? '<div class="rulew"><button type="button" class="qtrb rulebtn" id="ruleBtn">' + tx({uk:'Нагадати правило', pl:'Przypomnij zasadę', en:'Show the rule'}) + '</button><div class="rulebox" id="ruleBox" hidden></div></div>' : '') + '</div>' +
      (tk.say && (tk.type === 'speaking' || tk.type === 'listening') ? '<div class="sayline">' + esc(tk.say) + '</div>' : '');
  }
  function foot() { var tk0 = tasks[cur] || {}; return '<div class="tfb" id="tfb"></div><div class="tnav"><span class="hint">' + (SKIPPABLE[tk0.type] && tk0.type !== 'speaking' ? '<button type="button" class="skipb" id="skipErr">' + tx({uk:'Не можу зараз (пропустити)', pl:'Nie mogę teraz (pomiń)', en:'Can\'t do it now (skip)'}) + '</button> ' : '') + (isInfo(tk0.type) ? '' : '<button type="button" class="skipb askb" data-ask-lid="' + esc(lesson.id) + '" data-ask-n="' + cur + '">' + tx({uk:'Не зрозумів', pl:'Nie rozumiem', en:'I don\'t get it'}) + '</button> ') + '<span class="hint">' + t('Завдання') + ': ' + FLAG[TARGET] + ' · ' + t('Підказки') + ': ' + FLAG[LANG] + '</span></span><button class="btn btn-red" type="button" id="tnext" hidden>' + t('Далі') + '</button></div>'; }
  function skipMsg() { return '⚠ ' + tx({uk:'Завдання пропущено — зараховано як помилку. Можна повернутися до нього, пройшовши урок ще раз.', pl:'Zadanie pominięte — liczy się jako błąd. Możesz do niego wrócić, przechodząc lekcję jeszcze raz.', en:'Task skipped — it counts as a mistake. You can come back to it by retaking the lesson.'}); }
  var firstR = true;
  function render() {
    render0(); if (PLAY && MLPLAY.dress) try { MLPLAY.dress(papi({rule:isRuleText(tasks[cur])})); } catch (e) { console.warn('dress', e); }
    if (typeof sessTrack === 'function') sessTrack(lesson.id, cur, tasks.length, false); ASK_CTX = {lid:lesson.id, tasks:tasks};
    var sk = card.querySelector('#skipErr'); if (sk) sk.onclick = function () { if (snaps[cur] || res[cur] != null) return; sk.disabled = true; done(false, skipMsg()); };
    if (firstR) { firstR = false; return; }
    var r = card.getBoundingClientRect(); if (r.top < 70 || r.top > window.innerHeight * 0.35) window.scrollTo({top:window.pageYOffset + r.top - 84, behavior:'smooth'});
  }
  function render0() {
    card.classList.remove('tin'); void card.offsetWidth; card.classList.add('tin'); card.removeAttribute('data-play'); card.removeAttribute('data-dress'); card.removeAttribute('data-rule');
    var tk = tasks[cur]; window.PLAYER_CUR = {tk:tk, card:card}; if (cur > maxReached) maxReached = cur; if (!snaps[cur] && tStart[cur] == null) tStart[cur] = Date.now(); renderSide(); lpSave();
    if (snaps[cur]) { card.innerHTML = '<div class="tlock">🔒 ' + t('Відповідь уже дано. Щоб змінити, пройди урок ще раз.') + '</div>' + snaps[cur]; bindSay(tk); var nb = card.querySelector('#tnext'); if (nb) { nb.hidden = false; nb.disabled = false; nb.textContent = cur < tasks.length - 1 ? t('Далі') : t('Показати результат'); nb.onclick = next; } return; }
    var h = head(tk), type = tk.type;
    card.setAttribute('data-fx', tk.fx || type || '');
    if (PLAY) try { if (MLPLAY.render(papi())) return; } catch (e) { console.warn('play', e); }
    if (type === 'intro' && isRuleText(tk)) {
      var rt = lGram(lesson), own = LANG === TARGET, sen = function (x) { return String(x).split(/(?<=[.!?…»”)])\s+(?=[A-ZА-ЯІЇЄҐŁŚŻŹĆÓ„«“])/).map(function (y) { return '<p>' + esc(y) + '</p>'; }).join(''); };
      card.setAttribute('data-rule', '1'); card.innerHTML = '<div class="rl"><span class="rl-k">' + L3x('Правило', 'Zasada', 'The rule') + '</span><h3>' + esc(rt) + '</h3>' + (own ? '' : '<div class="rl-t" aria-live="polite"><p class="rl-w">' + L3x('Перекладаю правило…', 'Tłumaczę zasadę…', 'Translating the rule…') + '</p></div><div class="rl-h">' + {en:L3x('Англійською, з прикладами', 'Po angielsku, z przykładami', 'In English, with examples'), pl:L3x('Польською, з прикладами', 'Po polsku, z przykładami', 'In Polish, with examples'), uk:L3x('Українською, з прикладами', 'Po ukraińsku, z przykładami', 'In Ukrainian, with examples')}[TARGET] + '</div>') + '<div class="rl-o' + (own ? ' own' : '') + '">' + sen(tk.q) + '</div></div><div class="row"><button class="btn btn-red" type="button" id="tstart">' + tx({uk:'Далі', pl:'Dalej', en:'Next'}) + '</button></div>';
      card.querySelector('#tstart').onclick = function () { res[cur] = null; next(); };
      if (!own) ruleTr(tk.q).then(function (x) { var b = card.querySelector('.rl-t'); if (!b) return; if (x) b.innerHTML = sen(x); else { b.remove(); card.querySelector('.rl-h').remove(); } }); return;
    }
    if (type === 'intro') {
      h += '<ul class="goals">' + (lf(tk, 'options') || []).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul><div class="row"><button class="btn btn-red" type="button" id="tstart"><span class="play"></span>' + (tk.tip ? esc(lf(tk, 'tip')) : 'Start') + '</button><span class="hint">' + scored + ' ' + t('завдань') + ' · ~' + Math.max(5, Math.round(scored * 1.5)) + ' ' + t('хв') + '</span></div>';
      card.innerHTML = h; card.querySelector('#tstart').onclick = function () { res[cur] = null; next(); }; bindSay(tk); return;
    }
    if (type === 'cards' || type === 'glossary') {
      if (type === 'cards') h += '<div class="pcards">' + (tk.cards || []).map(function (c) { return '<div class="pcard' + (c.upd ? ' upd' : '') + '"><div class="pc-n"><b>' + esc(cardName(c)[0]) + '</b>' + (cardName(c)[1] ? ' <span class="muted small">' + esc(cardName(c)[1]) + '</span>' : '') + (c.upd ? ' <span class="pc-u">' + tx({uk:'оновлено', pl:'nowość', en:'updated'}) + '</span>' : '') + '</div><div class="pc-r">' + esc(lf(c, 'role')) + '</div></div>'; }).join('') + '</div>';
      else h += '<div class="gloss">' + (tk.items || []).map(function (w) { return '<details class="gw"><summary><b>' + esc(w.w) + '</b> <span class="spk spk-in" role="button" data-say="' + esc(w.w) + '">🔊</span> <span class="gw-ipa">' + esc(w.ipa || '') + '</span><span class="gw-uk">' + esc(wordMeaning(w)) + '</span></summary><div class="gw-b"><div class="gw-meta">' + esc(w.pos || '') + (w.lvl ? ' · <b>' + esc(w.lvl === 'HP' ? tx({uk:'світ Гаррі Поттера', pl:'świat Harry\'ego Pottera', en:'Harry Potter world'}) : w.lvl) + '</b>' : '') + '</div>' + (w.who ? '<p>🎬 ' + esc(lf(w, 'who')) + '</p>' : '') + (w.line ? '<p class="gw-line">«' + esc(w.line) + '» <span class="spk spk-in" role="button" data-say="' + esc(w.line) + '">🔊</span></p>' : '') + (w.ex ? '<p class="gw-ex">✎ ' + esc(w.ex) + ' <span class="spk spk-in" role="button" data-say="' + esc(w.ex) + '">🔊</span></p>' : '') + '</div></details>'; }).join('') + '</div>';
      h += '<div class="row"><button class="btn btn-red" type="button" id="tstart">' + tx({uk:'Далі', pl:'Dalej', en:'Next'}) + '</button></div>';
      card.innerHTML = h; card.querySelector('#tstart').onclick = function () { res[cur] = null; next(); }; bindSay(tk); return;
    }
    if (type === 'drill') {
      // Набір завдань в одній картці. Пункт: k = mc (типово) | type (впиши) | order (склади з частин).
      // it.tr / it.tr_pl / it.tr_en — переклад-підказка під питанням. Пункти відкриваються по одному.
      var its = tk.items || [], got = 0, answered = 0;
      var itemHtml = function (it, k) {
        var kind = it.k || 'mc', body = '';
        if (kind === 'type') body = '<div class="dr-row"><input class="inp-s dr-in" autocomplete="off" spellcheck="false" placeholder="' + t('Твоя відповідь') + '"><button type="button" class="dr-o dr-chk">' + t('Перевірити') + '</button></div>';
        else if (kind === 'order') body = '<div class="dr-built"></div><div class="dr-opts">' + shuffle((it.options || []).map(function (w, j) { return j; })).map(function (j) { return '<button type="button" class="dr-o dr-w" data-j="' + j + '">' + esc(it.options[j]) + '</button>'; }).join('') + '</div><div class="dr-row"><button type="button" class="dr-o dr-clr">↺</button><button type="button" class="dr-o dr-chk">' + t('Перевірити') + '</button></div>';
        else body = '<div class="dr-opts">' + (it.options || []).map(function (o, j) { return '<button type="button" class="dr-o dr-mc" data-j="' + j + '">' + esc(o) + '</button>'; }).join('') + '</div>';
        var tr = lf(it, 'tr');
        return '<div class="dr-it" data-k="' + k + '"' + (k ? ' hidden' : '') + '>' + (it.tag ? '<div class="dr-tag">' + esc(lf(it, 'tag')) + '</div>' : '') + '<div class="dr-q"><span class="dr-n">' + (k + 1) + '</span> ' + qHtml({q:lf(it, 'q')}) + '</div>' + (tr ? '<div class="dr-tr">' + esc(tr) + '</div>' : '') + body + '<div class="dr-fb"></div></div>';
      };
      h += '<div class="dr-prog">' + its.map(function (_, k) { return '<i data-p="' + k + '"></i>'; }).join('') + '</div><div class="drill">' + its.map(itemHtml).join('') + '</div><div class="dr-score" id="drScore">0 / ' + its.length + '</div>' + foot();
      card.innerHTML = h; bindSay(tk);
      card.querySelectorAll('.dr-it').forEach(function (row) {
        var k = +row.dataset.k, it = its[k], kind = it.k || 'mc';
        var finish = function (ok, shown, gave) {
          if (!ok) errIt(it, gave); answered++; if (ok) got++;
          row.querySelectorAll('button,input').forEach(function (x) { x.disabled = true; });
          row.classList.add(ok ? 'ok' : 'bad');
          var pi = card.querySelector('[data-p="' + k + '"]'); if (pi) pi.className = ok ? 'ok' : 'bad';
          row.querySelector('.dr-fb').textContent = (ok ? '✓ ' : '✗ ' + (shown ? shown + ' — ' : '')) + (lf(it, 'exp') || '');
          card.querySelector('#drScore').textContent = got + ' / ' + its.length;
          var nx = card.querySelector('.dr-it[data-k="' + (k + 1) + '"]'); if (nx) { nx.hidden = false; setTimeout(function () { nx.scrollIntoView({behavior:'smooth', block:'nearest'}); var f = nx.querySelector('input'); if (f) f.focus(); }, 60); }
          if (answered === its.length) done(got / its.length >= 0.7, got + ' / ' + its.length + '. ' + (lf(tk, 'tip') || ''));
        };
        if (kind === 'mc') row.querySelectorAll('.dr-mc').forEach(function (b) { b.onclick = function () {
          var j = +b.dataset.j, ok = j === +it.answer;
          row.querySelectorAll('.dr-mc').forEach(function (x) { if (+x.dataset.j === +it.answer) x.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          var g = row.querySelector('.gap'); if (g) g.textContent = it.options[it.answer];
          finish(ok, '', it.options[j]);
        }; });
        if (kind === 'type') { var inp = row.querySelector('.dr-in'), chk = function () { if (!inp.value.trim()) return; var ok = (it.options || []).some(function (a) { return norm(a) === norm(inp.value); }); if (!ok && !inp._again) { inp._again = 1; tryAgain(row, it.options[0]); inp.select(); return; } finish(ok, ok ? '' : it.options[0], inp.value); };
          row.querySelector('.dr-chk').onclick = chk; inp.onkeydown = function (e) { if (e.key === 'Enter') chk(); }; }
        if (kind === 'order') { var built = [], box = row.querySelector('.dr-built');
          var draw = function () { box.textContent = built.map(function (j) { return it.options[j]; }).join(' '); row.querySelectorAll('.dr-w').forEach(function (b) { b.classList.toggle('used', built.indexOf(+b.dataset.j) > -1); }); };
          row.querySelectorAll('.dr-w').forEach(function (b) { b.onclick = function () { var j = +b.dataset.j; if (built.indexOf(j) < 0) { built.push(j); draw(); } }; });
          row.querySelector('.dr-clr').onclick = function () { built = []; draw(); };
          row.querySelector('.dr-chk').onclick = function () { if (built.length < it.options.length) return; var said = built.map(function (j) { return it.options[j]; }).join(' '), ok = norm(said) === norm(it.options.join(' ')); if (!ok && !box._again && it.options.length > 2) { box._again = 1; var g = 0; while (norm(it.options[built[g]]) === norm(it.options[g])) g++; built = built.slice(0, g); draw(); tryAgain(row, '', g); return; } finish(ok, ok ? '' : it.options.join(' '), said); }; }
      });
      if (FREE && cur < tasks.length - 1) { var nbd = card.querySelector('#tnext'); nbd.hidden = false; nbd.textContent = '⏭ ' + tx({uk:'Пропустити (адмін)', pl:'Pomiń (admin)', en:'Skip (admin)'}); nbd.onclick = function () { cur++; render(); }; }
      return;
    }
    if (type === 'quest') {
      h += '<div class="quest" id="quest"></div>' + foot(); card.innerHTML = h; bindSay(tk);
      var qbox = card.querySelector('#quest'), steps = tk.steps || {}, path = [];
      var qstep = function (id) {
        var e = (tk.endings || {})[id];
        if (e) { qbox.innerHTML = '<div class="qend ' + (e.good ? 'good' : 'bad') + '"><b>' + esc(lf(e, 'title')) + '</b><p>' + esc(lf(e, 'text')) + '</p></div>'; done(!!e.good, (e.good ? t('Правильно! ') : t('Майже. ')) + (lf(tk, 'tip') || '')); return; }
        var st = steps[id]; if (!st) return; path.push(id);
        qbox.innerHTML = '<div class="qstep"><div class="qnum">' + tx({uk:'Крок', pl:'Krok', en:'Step'}) + ' ' + path.length + '</div>' + (st.scene ? '<div class="tscene">' + esc(lf(st, 'scene')) + '</div>' : '') + '<div class="tq">' + qHtml({q:st.q}) + ' <button type="button" class="spk" data-say="' + esc(plainQ(st.q)) + '">🔊</button></div><div class="topts">' + (st.choices || []).map(function (c, i) { return '<button class="qopt topt" type="button" data-qi="' + i + '">' + esc(c.t) + '</button>'; }).join('') + '</div><div class="qfb" id="qfb"></div></div>';
        qbox.querySelectorAll('.spk').forEach(function (s) { s.onclick = function () { say(s.dataset.say); }; });
        qbox.querySelectorAll('[data-qi]').forEach(function (b) { b.onclick = function () {
          var c = st.choices[+b.dataset.qi]; if (c.ok === false) errAdd(null, plainQ(st.q), c.t, (st.choices.filter(function (x) { return x.ok !== false; })[0] || {}).t); qbox.querySelectorAll('[data-qi]').forEach(function (x) { x.disabled = true; }); b.classList.add(c.ok === false ? 'wrong' : 'right');
          var fb = qbox.querySelector('#qfb'); fb.innerHTML = (c.fb ? '<p>' + esc(lf(c, 'fb')) + '</p>' : '') + '<button class="btn btn-ghost btn-sm" type="button" id="qgo">' + tx({uk:'Далі', pl:'Dalej', en:'Next'}) + ' →</button>';
          fb.querySelector('#qgo').onclick = function () { qstep(c.next); };
        }; });
      };
      if (FREE && cur < tasks.length - 1) { var nbq = card.querySelector('#tnext'); nbq.hidden = false; nbq.textContent = '⏭ ' + tx({uk:'Пропустити (адмін)', pl:'Pomiń (admin)', en:'Skip (admin)'}); nbq.onclick = function () { cur++; render(); }; }
      qstep(tk.start || Object.keys(steps)[0]); return;
    }
    if (type === 'rtext') {
      /* długi tekst B2+: akapity, słowa kluczowe, pytania na zrozumienie */
      var rq = tk.items || [];
      h = h.replace('<div class="tq', '<div class="tins">' + tx({uk:'Прочитай текст і дай відповіді на запитання', pl:'Przeczytaj tekst i odpowiedz na pytania', en:'Read the text and answer the questions'}) + '</div><div class="tq');
      h += (lf(tk, 'title') ? '<h4 class="rtitle">' + esc(lf(tk, 'title')) + '</h4>' : '') +
        '<div class="rtext rlong">' + String(tk.text || '').split(/\n\n+/).map(function (pp) { return '<p>' + esc(pp) + '</p>'; }).join('') + '</div>' +
        ((tk.words || []).length ? '<div class="rwords"><b>' + tx({uk:'Ключові слова', pl:'Słowa kluczowe', en:'Key words'}) + ':</b> ' + tk.words.map(function (w) { return '<span class="rw"><b>' + esc(w.w) + '</b> — ' + esc(w.d) + '</span>'; }).join(' · ') + '</div>' : '') +
        '<ol class="rqs">' + rq.map(function (it, k) { return '<li><div class="rq">' + esc(it.q) + '</div><select class="rsel" data-k="' + k + '"><option value="">…</option>' + it.options.map(function (o, j) { return '<option value="' + j + '">' + esc(o) + '</option>'; }).join('') + '</select></li>'; }).join('') + '</ol>' +
        '<div class="row"><button class="btn btn-red" type="button" id="rcheck">' + t('Перевірити') + '</button></div>';
      h += foot(); card.innerHTML = h; bindSay(tk);
      card.querySelector('#rcheck').onclick = function () {
        var sels = card.querySelectorAll('.rsel'), good = 0;
        if ([].some.call(sels, function (x) { return x.value === ''; })) { var fb0 = card.querySelector('#tfb'); fb0.className = 'tfb err'; fb0.textContent = tx({uk:'Дай відповідь на всі запитання.', pl:'Odpowiedz na wszystkie pytania.', en:'Answer all the questions.'}); return; }
        sels.forEach(function (x) { var it = rq[+x.dataset.k], ok = +x.value === it.answer; if (ok) good++; else errIt(it, it.options[+x.value]); x.classList.add(ok ? 'right' : 'wrong'); if (!ok) x.insertAdjacentHTML('afterend', '<span class="rfix">' + esc(it.options[it.answer]) + '</span>'); x.disabled = true; });
        var nq = sels.length, ok = good >= Math.ceil(nq * 0.67); this.disabled = true;
        done(ok, (ok ? t('Правильно! ') : t('Майже. ')) + good + ' / ' + nq);
      };
      return;
    }
    /* ===== kreatywne typy zadań (cold open, wybór, cliffhanger, napraw scenariusz, montaż, szybka runda) ===== */
    if (type === 'cold' || type === 'cliff') {
      var ckey = 'ml_ch_' + lesson.course_id + '_', ech = '';
      if (type === 'cold' && tk.echo) { var pv = null; try { pv = localStorage.getItem(ckey + tk.echo.from); } catch (e) {} if (pv != null && tk.echo.opts && tk.echo.opts[+pv]) { var eo = tk.echo.opts[+pv]; ech = '<p class="xcr-echo">↺ ' + esc(eo.t) + (eo.tr ? '<small>' + esc(lf(eo, 'tr')) + '</small>' : '') + '</p>'; } }
      card.innerHTML = '<div class="xcr xcr-' + type + '"><span class="xcr-eb">' + esc(lf(tk, 'label')) + '</span>' + ech +
        '<div class="xcr-lines">' + (tk.lines || []).map(function (ln, i) { return '<p style="--i:' + i + '">' + esc(ln.t) + (ln.tr ? '<small>' + esc(lf(ln, 'tr')) + '</small>' : '') + '</p>'; }).join('') + '</div>' +
        '<div class="row"><button class="btn btn-red" type="button" id="tstart">' + (type === 'cold' ? tx({uk:'Почати сцену', pl:'Zacznij scenę', en:'Start the scene'}) : (cur < tasks.length - 1 ? t('Далі') : t('Показати результат'))) + ' ›</button></div></div>';
      card.querySelector('#tstart').onclick = function () { res[cur] = null; next(); }; return;
    }
    if (type === 'choice') {
      h += '<div class="xch">' + (tk.opts || []).map(function (o, i) { return '<button type="button" class="xch-o" data-i="' + i + '"><b>' + esc(o.t) + '</b>' + (o.tr ? '<small>' + esc(lf(o, 'tr')) + '</small>' : '') + '</button>'; }).join('') + '</div><p class="hint xch-n">' + tx({uk:'Твій вибір відгукнеться в наступному уроці.', pl:'Twój wybór wróci w następnej lekcji.', en:'Your choice will come back in the next lesson.'}) + '</p><div class="tfb" id="tfb"></div><div class="tnav"><span></span><button class="btn btn-red" type="button" id="tnext" hidden></button></div>';
      card.innerHTML = h;
      card.querySelectorAll('.xch-o').forEach(function (b) { b.onclick = function () { var i = +b.dataset.i; try { localStorage.setItem('ml_ch_' + lesson.course_id + '_' + lesson.num, String(i)); } catch (e) {}
        card.querySelectorAll('.xch-o').forEach(function (x) { x.disabled = true; x.classList.toggle('on', x === b); x.classList.toggle('off', x !== b); });
        var fb = card.querySelector('#tfb'); fb.className = 'tfb ok'; fb.textContent = lf(tk.opts[i], 'fb') || '✓';
        var n = card.querySelector('#tnext'); n.hidden = false; n.textContent = t('Далі'); res[cur] = null; snaps[cur] = card.innerHTML; n.onclick = next; renderSide(); }; });
      return;
    }
    if (type === 'fix') {
      /* napraw scenariusz: tapnij błędne słowo albo „bez błędu”, potem wybierz poprawkę */
      var fx = tk.items || [], fst = fx.map(function () { return null; }), fdone = 0, fgood = 0;
      h += '<div class="xfx">' + fx.map(function (it, k) { return '<div class="xfx-l" data-k="' + k + '"><div class="xfx-who">' + esc(it.who || '') + '</div><p class="xfx-s">' + it.tok.map(function (w, j) { return '<button type="button" class="xfx-w" data-j="' + j + '">' + esc(w) + '</button>'; }).join(' ') + '</p><div class="xfx-a"><button type="button" class="xfx-ok">✓ ' + tx({uk:'Без помилки', pl:'Bez błędu', en:'No mistake'}) + '</button></div><div class="xfx-r"></div></div>'; }).join('') + '</div>';
      h += foot(); card.innerHTML = h; bindSay(tk);
      var fin1 = function (k, ok, msg, gave) { if (!ok) { var z = fx[k], ft = z.tok.slice(); if (z.bad != null) ft.splice(z.bad, z.blen || 1, z.fix); errAdd(null, z.tok.join(' '), gave, ft.join(' ')); } var row = card.querySelector('.xfx-l[data-k="' + k + '"]'); row.classList.add(ok ? 'good' : 'bad'); row.querySelectorAll('button').forEach(function (x) { x.disabled = true; }); row.querySelector('.xfx-r').innerHTML = msg; fdone++; if (ok) fgood++;
        if (fdone === fx.length) { var okA = fgood >= Math.ceil(fx.length * 0.67); done(okA, (okA ? t('Правильно! ') : t('Майже. ')) + fgood + ' / ' + fx.length); } };
      card.querySelectorAll('.xfx-l').forEach(function (row) { var k = +row.dataset.k, it = fx[k];
        row.querySelector('.xfx-ok').onclick = function () { fin1(k, it.bad == null, it.bad == null ? '✓' : '✗ ' + esc(it.tok.slice(it.bad, it.bad + (it.blen || 1)).join(' ')) + ' → <b>' + esc(it.fix) + '</b>', tx({uk:'без помилки', pl:'bez błędu', en:'no mistake'})); };
        row.querySelectorAll('.xfx-w').forEach(function (w) { w.onclick = function () { var j = +w.dataset.j;
          var bl = it.blen || 1; if (it.bad == null || j < it.bad || j >= it.bad + bl) { w.classList.add('miss'); fin1(k, false, it.bad == null ? tx({uk:'Тут не було помилки.', pl:'Tu nie było błędu.', en:'There was no mistake here.'}) : '✗ ' + esc(it.tok.slice(it.bad, it.bad + (it.blen || 1)).join(' ')) + ' → <b>' + esc(it.fix) + '</b>', it.tok[j]); return; }
          var span = [].slice.call(row.querySelectorAll('.xfx-w')).slice(it.bad, it.bad + bl); span.forEach(function (x) { x.classList.add('hit'); }); w = span[0]; for (var si = 1; si < span.length; si++) span[si].remove(); var a = row.querySelector('.xfx-a'); a.innerHTML = it.opts.map(function (o, oi) { return '<button type="button" class="xfx-c" data-o="' + oi + '">' + esc(o) + '</button>'; }).join('');
          a.querySelectorAll('.xfx-c').forEach(function (c) { c.onclick = function () { var good = it.opts[+c.dataset.o] === it.fix; if (good) w.textContent = it.fix; fin1(k, good, good ? '✓ <b>' + esc(it.fix) + '</b>' : '✗ → <b>' + esc(it.fix) + '</b>', it.opts[+c.dataset.o]); }; });
        }; });
      });
      return;
    }
    if (type === 'montage') {
      /* montażysta: tapnij klatki we właściwej kolejności */
      var mfr = (tk.items || []).map(function (x, i) { return {t:x, i:i}; }), mord = [], rr = mfr.slice();
      for (var mi = rr.length - 1; mi > 0; mi--) { var mj = Math.floor(Math.random() * (mi + 1)), mt = rr[mi]; rr[mi] = rr[mj]; rr[mj] = mt; }
      if (rr.every(function (x, i) { return x.i === i; })) rr.reverse();
      h += '<div class="xmo">' + rr.map(function (f) { return '<button type="button" class="xmo-f" data-i="' + f.i + '"><span class="xmo-n"></span><span class="xmo-t">' + esc(f.t) + '</span></button>'; }).join('') + '</div><div class="row"><button class="btn btn-ghost btn-sm" type="button" id="moUndo">↺ ' + tx({uk:'Скинути', pl:'Od nowa', en:'Reset'}) + '</button><button class="btn btn-red" type="button" id="moCheck" disabled>' + t('Перевірити') + '</button></div>';
      h += foot(); card.innerHTML = h; bindSay(tk);
      var mbtns = card.querySelectorAll('.xmo-f'), mchk = card.querySelector('#moCheck');
      var mpaint = function () { mbtns.forEach(function (b) { var p = mord.indexOf(+b.dataset.i); b.classList.toggle('on', p > -1); b.querySelector('.xmo-n').textContent = p > -1 ? (p + 1) : ''; }); mchk.disabled = mord.length !== mfr.length; };
      mbtns.forEach(function (b) { b.onclick = function () { var i = +b.dataset.i, p = mord.indexOf(i); if (p > -1) mord.splice(p, 1); else mord.push(i); mpaint(); }; });
      card.querySelector('#moUndo').onclick = function () { mord = []; mpaint(); };
      mchk.onclick = function () { var good = 0; mord.forEach(function (i, p) { if (i === p) good++; }); mbtns.forEach(function (b) { var i = +b.dataset.i, p = mord.indexOf(i); b.classList.add(i === p ? 'right' : 'wrong'); b.querySelector('.xmo-n').textContent = (i + 1); });
        var wrap = card.querySelector('.xmo'); [].slice.call(mbtns).sort(function (a, b) { return +a.dataset.i - +b.dataset.i; }).forEach(function (b) { wrap.appendChild(b); });
        var okM = good >= Math.ceil(mfr.length * 0.67); done(okM, (okM ? t('Правильно! ') : t('Майже. ')) + good + ' / ' + mfr.length); };
      return;
    }
    if (type === 'speed') {
      /* szybka runda: słowo → tłumaczenie na czas */
      var sp = (lf(tk, 'pairs') || tk.pairs || []).map(function (p) { var a = String(p).split('='); return {w:a[0], tr:a.slice(1).join('=')}; }), spT = tk.sec || 45, spI = 0, spGood = 0, spTimer = null, spLeft = spT;
      h += '<div class="xsp xsp-' + esc(tk.theme || 'std') + '"><div class="xsp-bar"><i></i></div><div class="xsp-top"><span class="xsp-c">0 / ' + sp.length + '</span><span class="xsp-s">' + spT + 's</span></div><div class="xsp-w" id="spW"></div><div class="xsp-o" id="spO"></div><div class="row"><button class="btn btn-red" type="button" id="spGo">▶ ' + tx({uk:'Старт', pl:'Start', en:'Start'}) + '</button></div></div>';
      h += foot(); card.innerHTML = h; bindSay(tk);
      var spW = card.querySelector('#spW'), spO = card.querySelector('#spO'), spBar = card.querySelector('.xsp-bar i'), spS = card.querySelector('.xsp-s'), spC = card.querySelector('.xsp-c');
      var spEnd = function () { clearInterval(spTimer); spO.innerHTML = ''; spW.textContent = '🏁'; var okS = spGood >= Math.ceil(sp.length * 0.7); done(okS, (okS ? t('Правильно! ') : t('Майже. ')) + spGood + ' / ' + sp.length + ' · ' + (spT - spLeft) + 's'); };
      var spShow = function () { if (spI >= sp.length) return spEnd(); var c = sp[spI], oth = sp.filter(function (x) { return x.tr !== c.tr; }).map(function (x) { return x.tr; });
        for (var q = oth.length - 1; q > 0; q--) { var r = Math.floor(Math.random() * (q + 1)), tmp = oth[q]; oth[q] = oth[r]; oth[r] = tmp; }
        var ops = [c.tr].concat(oth.slice(0, 2)).sort(function () { return Math.random() - 0.5; });
        spW.innerHTML = '<span class="xsp-in">' + esc(c.w) + '</span>'; spO.innerHTML = ops.map(function (o) { return '<button type="button" class="xsp-b">' + esc(o) + '</button>'; }).join('');
        spO.querySelectorAll('.xsp-b').forEach(function (b) { b.onclick = function () { var ok = b.textContent === c.tr; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) errAdd(null, c.w, b.textContent, c.tr); if (ok) { spGood++; card.querySelector('.xsp').classList.remove('pop'); void card.offsetWidth; card.querySelector('.xsp').classList.add('pop'); } spI++; spC.textContent = spI + ' / ' + sp.length; setTimeout(spShow, ok ? 180 : 450); spO.querySelectorAll('.xsp-b').forEach(function (x) { x.disabled = true; }); }; }); };
      card.querySelector('#spGo').onclick = function () { this.parentNode.remove(); spBar.style.transition = 'width ' + spT + 's linear'; requestAnimationFrame(function () { spBar.style.width = '0%'; });
        spTimer = setInterval(function () { spLeft--; spS.textContent = spLeft + 's'; if (spLeft <= 0) spEnd(); }, 1000); spShow(); };
      return;
    }
    if (type === 'reading') {
      var its = tk.items || [];
      h = h.replace('<div class="tq', '<div class="tins">' + tx({uk:'Прочитай текст і обери правильні форми', pl:'Przeczytaj tekst i wybierz poprawne formy', en:'Read the text and choose the correct forms'}) + '</div><div class="tq');
      h += (lf(tk, 'title') ? '<h4 class="rtitle">' + esc(lf(tk, 'title')) + '</h4>' : '') + '<div class="rtext">' + its.map(function (it, k) { if (!(it.options || []).length) return esc(String(it.q).replace(/<[^>]+>/g, '')); var parts = esc(String(it.q).replace(/<[^>]+>/g, '')).split(/_{3,}/); return parts[0] + '<select class="rsel" data-k="' + k + '"><option value="">…</option>' + it.options.map(function (o, j) { return '<option value="' + j + '">' + esc(o) + '</option>'; }).join('') + '</select>' + (parts[1] || ''); }).join(' ') + '</div><div class="row"><button class="btn btn-red" type="button" id="rcheck">' + t('Перевірити') + '</button></div>';
      h += foot(); card.innerHTML = h; bindSay(tk);
      card.querySelector('#rcheck').onclick = function () {
        var sels = card.querySelectorAll('.rsel'), good = 0;
        if ([].some.call(sels, function (s) { return s.value === ''; })) { var fb0 = card.querySelector('#tfb'); fb0.className = 'tfb err'; fb0.textContent = tx({uk:'Заповни всі пропуски.', pl:'Uzupełnij wszystkie luki.', en:'Fill in all the gaps.'}); return; }
        sels.forEach(function (s) { var it = its[+s.dataset.k], ok = +s.value === it.answer; if (ok) good++; else errIt(it, it.options[+s.value]); s.classList.add(ok ? 'right' : 'wrong'); if (!ok) s.insertAdjacentHTML('afterend', '<span class="rfix">' + esc(it.options[it.answer]) + '</span>'); s.disabled = true; });
        var nq = sels.length, ok = good >= Math.ceil(nq * 0.67); this.disabled = true;
        done(ok, (ok ? t('Правильно! ') : t('Майже. ')) + good + ' / ' + nq);
      };
      return;
    }
    if (type === 'final' && tk.alt) { h += '<div class="xdi"><button type="button" class="xdi-b on" data-v="0">✍ ' + tx({uk:'Від себе', pl:'Od siebie', en:'As yourself'}) + '</button><button type="button" class="xdi-b" data-v="1">🎭 ' + esc(lf(tk.alt, 'who')) + '</button></div>'; }
    if (type === 'final') h += '<textarea class="inp-s" id="tfinal" rows="7" placeholder="' + t('Пиши мовою, яку вивчаєш…') + '"></textarea><div class="row"><button class="btn btn-red" type="button" id="tsubmit">' + t('Зберегти відповідь') + '</button><span class="hint" id="wc">0</span></div>';
    else if (type === 'speaking') h += '<div class="mic"><button class="btn btn-red" type="button" id="micBtn">🎤 ' + t('Натисни і говори') + '</button><div class="mic-out" id="micOut" aria-live="polite"></div></div><div class="row"><button class="btn btn-ghost btn-sm" type="button" id="micAccept" hidden>' + t('Зарахувати цю спробу') + '</button><button class="topt" type="button" data-s="0" style="flex:0 0 auto">' + t('Пропустити') + '</button></div>';
    else if (type === 'type') h += (tk.say ? '<div class="dict-tr"><small>' + tx({uk:'Аудіо вимкнено — напиши цю репліку мовою навчання:', pl:'Bez dźwięku — napisz tę kwestię w języku, którego się uczysz:', en:'No audio — write this line in the language you are learning:'}) + '</small><b>' + esc(String(lf(tk, 'tip') || '').replace(/^\s*(Переклад|Tłumaczenie|Translation)\s*:\s*/i, '')) + '</b></div>' : '') + '<div class="row"><input class="inp-s" id="ttype" autocomplete="off" spellcheck="false" placeholder="' + t('Твоя відповідь') + '" style="flex:1;min-width:200px"><button class="btn btn-red" type="button" id="tcheck">' + t('Перевірити') + '</button></div>';
    else if (type === 'order') h += '<div class="oline" id="oline"><span class="hint">' + t('Натискай слова в правильному порядку…') + '</span></div><div class="ochips" id="ochips">' + shuffle((tk.options || []).map(function (w, i) { return {w:w, i:i}; })).map(function (o) { return '<button class="ochip" type="button" data-oi="' + o.i + '">' + esc(o.w) + '</button>'; }).join('') + '</div><div class="row"><button class="btn btn-red" type="button" id="tcheck">' + t('Перевірити') + '</button><button class="btn btn-ghost btn-sm" type="button" id="oclear">' + t('Очистити') + '</button></div>';
    else if (type === 'match') {
      var pairs = (lf(tk, 'options') || []).map(function (p, i) { var s = String(p).split('='), l0 = s[0].trim(), dd = LANG === TARGET && (WDEFS[TARGET] || {})[l0]; return {l:l0, r:dd || (s[1] || '').trim(), i:i}; });
      h += '<div class="match"><div class="mcol">' + pairs.map(function (p) { return '<button class="mitem" type="button" data-ml="' + p.i + '">' + esc(p.l) + '<span class="spk spk-in" role="button" data-say="' + esc(p.l) + '">🔊</span></button>'; }).join('') + '</div><div class="mcol">' + shuffle(pairs).map(function (p) { return '<button class="mitem" type="button" data-mr="' + p.i + '">' + esc(p.r) + '</button>'; }).join('') + '</div></div>';
    }
    else h += '<div class="topts">' + (tk.options || []).map(function (o, i) { return '<button class="topt" type="button" data-i="' + i + '">' + esc(tk.type === 'tf' ? t(o === 'True' ? 'Правда' : 'Неправда') : o) + (tk.type !== 'tf' ? '<span class="spk spk-in" role="button" data-say="' + esc(o) + '">🔊</span>' : '') + '</button>'; }).join('') + '</div>';
    h += foot(); card.innerHTML = h; bindSay(tk);
    if (FREE && cur < tasks.length - 1) { var nb2 = card.querySelector('#tnext'); nb2.hidden = false; nb2.textContent = '⏭ ' + tx({uk:'Пропустити (адмін)', pl:'Pomiń (admin)', en:'Skip (admin)'}); nb2.onclick = function () { cur++; render(); }; }
    card.querySelectorAll('.topt').forEach(function (b) { b.onclick = function () { answerMC(b); }; });
    if (type === 'type') { var inp = card.querySelector('#ttype'); inp.focus(); var chk = function () { var ok = (tk.options || []).some(function (a) { return norm(a) === norm(inp.value); }); if (!ok && !inp._again && inp.value.trim()) { inp._again = 1; tryAgain(inp.parentNode, tk.options[0]); inp.select(); return; } inp.disabled = true; if (!ok) errAdd(null, lf(tk, 'q'), inp.value, tk.options[0]); done(ok, (ok ? t('Правильно! ') : t('Відповідь: ') + tk.options[0] + '. ') + (lf(tk, 'tip') || '')); }; card.querySelector('#tcheck').onclick = chk; inp.onkeydown = function (e) { if (e.key === 'Enter') chk(); }; }
    if (type === 'order') {
      var picked = [], line = card.querySelector('#oline');
      var draw = function () { line.innerHTML = picked.length ? picked.map(function (i, pos) { return '<button class="ochip in" type="button" data-pos="' + pos + '">' + esc(tk.options[i]) + '</button>'; }).join('') : '<span class="hint">' + t('Натискай слова в правильному порядку…') + '</span>'; line.querySelectorAll('[data-pos]').forEach(function (b) { b.onclick = function () { var i = picked.splice(+b.dataset.pos, 1)[0]; card.querySelector('[data-oi="' + i + '"]').disabled = false; draw(); }; }); };
      card.querySelectorAll('[data-oi]').forEach(function (b) { b.onclick = function () { picked.push(+b.dataset.oi); b.disabled = true; draw(); }; });
      card.querySelector('#oclear').onclick = function () { picked = []; card.querySelectorAll('[data-oi]').forEach(function (b) { b.disabled = false; }); draw(); };
      card.querySelector('#tcheck').onclick = function () { var got = picked.map(function (i) { return tk.options[i]; }).join(' '), ok = norm(got) === norm(tk.options.join(' ')); if (!ok && !line._again && tk.options.length > 2) { line._again = 1; var g = 0; while (g < picked.length && norm(tk.options[picked[g]]) === norm(tk.options[g])) g++; picked = picked.slice(0, g); card.querySelectorAll('[data-oi]').forEach(function (b) { b.disabled = picked.indexOf(+b.dataset.oi) > -1; }); draw(); tryAgain(line.parentNode, '', g); return; } line.classList.add(ok ? 'good' : 'bad'); card.querySelectorAll('.ochip').forEach(function (x) { x.disabled = true; }); if (!ok) errAdd(null, lf(tk, 'q'), got, tk.options.join(' ')); done(ok, (ok ? t('Правильно! ') : t('Правильно: ') + tk.options.join(' ').replace(/[.!?…]+$/, '') + '. ') + (lf(tk, 'tip') || '')); };
    }
    if (type === 'match') {
      var selL = null, matched = 0, errors = 0, total = (lf(tk, 'options') || []).length;
      card.querySelectorAll('[data-ml]').forEach(function (b) { b.onclick = function () { card.querySelectorAll('[data-ml]').forEach(function (x) { x.classList.remove('sel'); }); selL = b; b.classList.add('sel'); }; });
      card.querySelectorAll('[data-mr]').forEach(function (b) { b.onclick = function () {
        if (!selL) return;
        if (selL.dataset.ml === b.dataset.mr) { selL.classList.remove('sel'); selL.classList.add('right'); b.classList.add('right'); selL.disabled = b.disabled = true; selL = null; matched++; if (matched === total) done(errors <= 1, (errors <= 1 ? t('Правильно! ') : t('Помилок: ') + errors + '. ') + (lf(tk, 'tip') || '')); }
        else { errors++; var pL = pairs[+selL.dataset.ml]; if (pL && !(errs[cur] || []).some(function (e) { return e[1] === pL.l; })) errAdd(null, pL.l, b.textContent, pL.r); b.classList.add('wrong'); setTimeout(function () { b.classList.remove('wrong'); }, 500); }
      }; });
    }
    if (type === 'speaking') bindMic(tk);
    var ta = card.querySelector('#tfinal');
    if (tk.alt) { var q0 = card.querySelector('.tq'), q0h = q0 ? q0.innerHTML : ''; card.querySelectorAll('.xdi-b').forEach(function (b) { b.onclick = function () { card.querySelectorAll('.xdi-b').forEach(function (x) { x.classList.toggle('on', x === b); }); if (q0) q0.innerHTML = b.dataset.v === '1' ? esc(lf(tk.alt, 'q')) + (tk.alt.tip ? '<span class="q-sub">' + esc(tk.alt.tip) + '</span>' : '') : q0h; }; }); }
    if (ta) { var minW = +(tk.answer || 40) || 40; ta.oninput = function () { card.querySelector('#wc').textContent = ta.value.trim().split(/\s+/).filter(Boolean).length + ' / ' + minW + ' ' + t('слів'); };
      card.querySelector('#tsubmit').onclick = function () { var n = ta.value.trim().split(/\s+/).filter(Boolean).length; if (n < minW) { var fb = card.querySelector('#tfb'); fb.className = 'tfb err'; fb.textContent = t('Напиши щонайменше ') + minW + ' ' + t('слів') + ' (' + n + ').'; return; } finalText = ta.value.trim(); ta.disabled = true; var sb0 = card.querySelector('#tsubmit'); sb0.disabled = true; sb0.textContent = '⏳ ' + tx({uk:'Перевіряю текст…', pl:'Sprawdzam tekst…', en:'Checking your text…'});
        var fin0 = function () { sb0.textContent = '✓ ' + tx({uk:'Збережено', pl:'Zapisano', en:'Saved'}); };
        var taskQ = String(lf(tk, 'q') || tk.q || '').replace(/<[^>]+>/g, '');
        var base = {lesson_id:lesson.id || null, target:TARGET, support:LANG, task:taskQ, text:finalText};
        sb0.textContent = '⏳ ' + tx({uk:'Вчитель-ШІ перевіряє…', pl:'Nauczyciel AI sprawdza…', en:'AI teacher is checking…'});
        smartCheck(finalText, taskQ, TARGET).then(function (r) {
          fin0(); var box = document.createElement('div'); box.className = 'ltbox'; box.innerHTML = issuesHtml(finalText, r.issues); ta.insertAdjacentElement('afterend', box);
          if (USER) API.saveWriting(Object.assign({}, base, {status:'checked', issues:r.issues, score:r.score, checked_at:new Date().toISOString(), seen:true})).then(function () { setTimeout(processReplies, 500); }).catch(function () {});
          if (USER) { var nt = document.createElement('p'); nt.className = 'muted small wth-wait'; nt.innerHTML = '📬 ' + tx({uk:'Герой, якому ти писав(ла), відповість на лист — відповідь з\'явиться в <a href="#/chats">Чатах</a>.', pl:'Bohater, do którego pisałeś(-aś), odpisze — odpowiedź pojawi się w <a href="#/chats">Czatach</a>.', en:'The character you wrote to will reply — find it in <a href="#/chats">Chats</a>.'}); box.insertAdjacentElement('afterend', nt); }
          var msg = r.wrongLang ? tx({uk:'Текст написано не тією мовою. ', pl:'Tekst jest w innym języku. ', en:'Wrong language. '}) : r.pass ? t('Відповідь збережено! ') : tx({uk:'Текст збережено. Переглянь виправлення вище. ', pl:'Tekst zapisany. Przejrzyj poprawki powyżej. ', en:'Text saved. Review the corrections above. '});
          if (!r.pass) errAdd(null, taskQ, finalText, ''); done(!!r.pass, msg + (lf(tk, 'tip') || ''));
        }).catch(function () {
          fin0(); var wait = document.createElement('div'); wait.className = 'ltbox ltwait';
          wait.innerHTML = '<b>⏳ ' + tx({uk:'Перевірку тексту відкладено', pl:'Sprawdzenie tekstu odłożone', en:'Text check postponed'}) + '</b><p>' + (USER ? tx({uk:'Сервіс перевірки зараз перевантажений. Твій текст збережено — ми перевіримо його автоматично, щойно сервіс звільниться. Результат побачиш у <a href="#/cabinet">Кабінет → Мої тексти</a>, а коли він буде готовий, сайт тебе повідомить.', pl:'Usługa sprawdzania jest teraz przeciążona. Twój tekst jest zapisany — sprawdzimy go automatycznie, gdy usługa będzie dostępna. Wynik zobaczysz w <a href="#/cabinet">Konto → Moje teksty</a>, a strona da ci znać, gdy będzie gotowy.', en:'The checking service is busy right now. Your text is saved — we will check it automatically as soon as it is available. You will find the result in <a href="#/cabinet">Account → My texts</a>, and the site will let you know when it is ready.'}) : tx({uk:'Сервіс перевірки зараз перевантажений. Створи кабінет, щоб зберігати тексти й отримувати перевірку пізніше.', pl:'Usługa sprawdzania jest teraz przeciążona. Załóż konto, aby zapisywać teksty i otrzymać sprawdzenie później.', en:'The checking service is busy. Create an account to save texts and get them checked later.'})) + '</p>';
          ta.insertAdjacentElement('afterend', wait);
          if (USER) API.saveWriting(Object.assign({}, base, {status:'pending'})).then(function () { setTimeout(processPendingWritings, 60000); setTimeout(processReplies, 1500); }).catch(function () {});
          done(true, t('Відповідь збережено! ') + (lf(tk, 'tip') || ''));
        }); }; }
  }
  function similarity(target, said) {
    var a = norm(target).split(' '), b = norm(said).split(' '), hit = 0, used = {};
    a.forEach(function (w) { for (var j = 0; j < b.length; j++) if (!used[j] && b[j] === w) { used[j] = 1; hit++; break; } });
    return a.length ? Math.round(hit / a.length * 100) : 0;
  }
  function bindMic(tk) {
    var btn = card.querySelector('#micBtn'), out = card.querySelector('#micOut'), acc = card.querySelector('#micAccept'), best = 0, tries = 0;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    function result(said) {
      tries++; var p = similarity(tk.say, said); best = Math.max(best, p);
      out.innerHTML = '<div class="said">«' + esc(said) + '»</div><div class="meter"><i style="width:' + p + '%"></i></div><b>' + p + '%</b> ' + (p >= 80 ? t('Чудова вимова!') : p >= 50 ? t('Майже! Спробуй ще раз або зарахуй.') : t('Спробуй ще раз, говори чіткіше.'));
      if (p >= 80) { done(true, t('Правильно! ') + (lf(tk, 'tip') || '')); return; }
      acc.hidden = false; btn.textContent = '🎤 ' + t('Ще раз');
    }
    acc.onclick = function () { if (best < 50) errAdd(null, tk.say, best + '%', tk.say); done(best >= 50, (best >= 50 ? t('Зараховано: ') : t('Майже. ')) + best + '%. ' + (lf(tk, 'tip') || '')); };
    if (SR) {
      btn.onclick = function () {
        var r = new SR(); r.lang = SPEECH[TARGET]; r.interimResults = true; r.maxAlternatives = 3; var fin = '';
        btn.disabled = true; btn.textContent = '🔴 ' + t('Слухаю…'); out.innerHTML = '<span class="hint">' + t('Говори…') + '</span>';
        r.onresult = function (e) { var txt = ''; for (var i = 0; i < e.results.length; i++) { txt += e.results[i][0].transcript; if (e.results[i].isFinal) fin = txt; } out.innerHTML = '<div class="said">«' + esc(txt) + '»</div>'; };
        r.onerror = function (e) { btn.disabled = false; btn.textContent = '🎤 ' + t('Натисни і говори'); out.innerHTML = '<span class="tfb err">' + (e.error === 'not-allowed' ? t('Дозволь доступ до мікрофона в браузері.') : t('Не вдалося розпізнати. Спробуй ще раз.')) + '</span>'; };
        r.onend = function () { btn.disabled = false; if (fin || out.textContent.length > 4) result(fin || out.textContent.replace(/[«»]/g, '')); else if (!out.querySelector('.err')) { btn.textContent = '🎤 ' + t('Натисни і говори'); out.innerHTML = '<span class="hint">' + t('Нічого не почуто. Спробуй ще раз.') + '</span>'; } };
        try { r.start(); } catch (e) { btn.disabled = false; }
      };
    } else if (navigator.mediaDevices && window.MediaRecorder) {
      btn.onclick = function () {
        navigator.mediaDevices.getUserMedia({audio:true}).then(function (st) {
          var rec = new MediaRecorder(st), chunks = []; rec.ondataavailable = function (e) { chunks.push(e.data); };
          rec.onstop = function () { st.getTracks().forEach(function (x) { x.stop(); }); var url = URL.createObjectURL(new Blob(chunks)); out.innerHTML = '<audio controls src="' + url + '"></audio><div class="hint">' + t('Послухай свій запис і оціни себе.') + '</div><div class="row"><button class="topt" type="button" data-s="1">✓ ' + t('Звучить добре') + '</button></div>'; out.querySelector('[data-s]').onclick = function () { done(true, t('Правильно! ') + (lf(tk, 'tip') || '')); }; btn.textContent = '🎤 ' + t('Ще раз'); btn.disabled = false; };
          rec.start(); btn.textContent = '⏹ ' + t('Зупинити'); btn.onclick = function () { rec.stop(); btn.onclick = null; setTimeout(function () { bindMic(tk); }, 0); };
        }).catch(function () { out.innerHTML = '<span class="tfb err">' + t('Дозволь доступ до мікрофона в браузері.') + '</span>'; });
      };
    } else { btn.disabled = true; out.innerHTML = '<span class="hint">' + t('Твій браузер не підтримує мікрофон. Повтори вголос і натисни «Пропустити».') + '</span>'; }
  }
  function bindSay(tk) { var sb = card.querySelector('#tsay'); if (sb) sb.onclick = function () { say(tk.say); };
    var rb = card.querySelector('#ruleBtn'); if (rb) { rb.disabled = false; rb.onclick = function () { var bx = card.querySelector('#ruleBox'); if (!bx.hidden) { bx.hidden = true; rb.classList.remove('on'); return; } bx.hidden = false; rb.classList.add('on'); hintMark('rule'); bx.innerHTML = '<span class="muted small">…</span>'; loadGuide(TARGET).then(function () { var info = gTaskTopics(tk, lesson, ctxLs || [], TARGET); if (!info) { bx.innerHTML = '<span class="muted small">' + tx({uk:'Для цього завдання окремого правила немає — орієнтуйся на сцену і слова.', pl:'Do tego zadania nie ma osobnej zasady — kieruj się sceną i słowami.', en:'There is no separate rule for this task: use the scene and the words.'}) + '</span>'; return; } gRulePanel(bx, info, TARGET); }).catch(function () { bx.textContent = tx({uk:'Не вдалося завантажити правило.', pl:'Nie udało się wczytać zasady.', en:'Could not load the rule.'}); }); }; }
    var qb = card.querySelector('#qtrBtn'); if (qb) qb.onclick = function () { var tt = card.querySelector('#qtrText'); tt.hidden = !tt.hidden; if (!tt.hidden) hintMark('tr'); qb.classList.toggle('on', !tt.hidden); };
    card.querySelectorAll('.spk').forEach(function (s) { s.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); hintMark('say'); say(s.dataset.say); }, true); }); }
  /* помилки для вчителя: [навичка, питання, відповідь учня, правильно] */
  function errAdd(it, q, a, r) { var tk = tasks[cur], L = errs[cur] = errs[cur] || [], c = function (x) { return String(x == null ? '' : x).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160); }; if (FREE || L.length >= 12) return; L.push([skOf(tk, it), c(q), c(a), c(r)]); }
  function errIt(it, a) { var k = it.k || 'mc', loc = lf(it, 'q') || '', q = /_{3,}/.test(it.q || '') && !/_{3,}/.test(loc) ? it.q : loc; errAdd(it, q || lf(it, 'tr'), a, k === 'mc' ? (it.options || [])[+it.answer] : k === 'order' ? (it.options || []).join(' ') : (it.options || [])[0]); }
  function hintMark(k) { if (snaps[cur]) return; var h = hints[cur] = hints[cur] || {}; h[k] = (h[k] || 0) + 1; }
  function done(ok, text) {
    durs[cur] = Math.max(1, Math.round((Date.now() - (tStart[cur] || Date.now())) / 1000));
    if (!ok && !(errs[cur] || []).length) { var tk1 = tasks[cur], op1 = tk1.options || []; errAdd(null, tk1.type === 'montage' ? tx({uk:'Порядок подій у сцені', pl:'Kolejność wydarzeń w scenie', en:'Order of events in the scene'}) : lf(tk1, 'q') || lf(tk1, 'label'), '', tk1.say || (tk1.type === 'order' ? op1.join(' ') : tk1.type === 'type' ? op1[0] : tk1.answer != null && op1[+tk1.answer] || '')); }
    res[cur] = ok; var fb = card.querySelector('#tfb'); fb.className = 'tfb ' + (ok ? 'ok' : 'err'); fb.textContent = text;
    card.querySelectorAll('.topt,#tsubmit,#tcheck').forEach(function (x) { x.disabled = true; });
    card.querySelectorAll('button:not(#tnext):not(#tsay):not(#ruleBtn):not(.g-chip):not(.spk),input:not(.g-q),select:not(.g-sel),textarea').forEach(function (x) { x.disabled = true; });
    var n = card.querySelector('#tnext'); n.hidden = false; n.textContent = cur < tasks.length - 1 ? t('Далі') : t('Показати результат');
    snaps[cur] = card.innerHTML; lpSave();
    renderSide(); n.onclick = next; n.focus();
    if (PLAY && MLPLAY.onDone) try { MLPLAY.onDone(ok); } catch (e) {}
    if (typeof fxDone === 'function') fxDone(ok, card);
  }
  function answerMC(b) {
    var tk = tasks[cur], ok;
    if (b.dataset.s != null) { ok = b.dataset.s === '1'; if (!ok) { done(false, skipMsg()); return; } }
    else { ok = +b.dataset.i === +tk.answer; card.querySelectorAll('.topt').forEach(function (x) { if (+x.dataset.i === +tk.answer) x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); var g = card.querySelector('.gap'); if (g) g.textContent = tk.options[tk.answer]; }
    if (!ok) errAdd(null, lf(tk, 'q'), (tk.options || [])[+b.dataset.i], (tk.options || [])[+tk.answer]);
    var why = lf(tk, 'why'), w = why && b.dataset.i != null ? why[+b.dataset.i] : '';
    done(ok, (ok ? t('Правильно! ') : t('Майже. ')) + (w ? w + ' ' : '') + (lf(tk, 'tip') || ''));
  }
  function next() { if (PLAY) { var lastT = cur === tasks.length - 1 && firstOpen() < 0; return MLPLAY.gate(papi({last:lastT}), next0); } next0(); }
  function next0() { if (cur < tasks.length - 1) { var goN = function () { cur++; render(); }; if (wayStep(goN)) { window.PLAYER_CUR = {tk:null, card:card}; return; } goN(); } else if (res.filter(function (x, i) { return !isInfo(tasks[i].type) && x == null; }).length && firstOpen() > -1) { cur = firstOpen(); render(); toast(t('Є завдання без відповіді'), 'info'); } else finish(); }
  function firstOpen() { for (var i = 0; i < tasks.length; i++) if (!isInfo(tasks[i].type) && res[i] == null) return i; return -1; }
  function finish() {
    lpClear(); if (PLAY) MLPLAY.clear();
    var per = tasks.map(function (tk, i) { var o = {n:WJ ? T0.indexOf(tk) : i, type:tk.type, sec:durs[i] || 0, ok:res[i] == null ? null : !!res[i]}; if (hints[i]) o.h = hints[i]; if (!isInfo(tk.type) && res[i] != null) { o.c = skCount(tk); if (errs[i] && errs[i].length) o.e = errs[i]; } return o; }); LAST_TIMES = {total:per.reduce(function (a, x) { return a + x.sec; }, 0), per:per};
    if (typeof sessTrack === 'function') sessTrack(lesson.id, tasks.length, tasks.length, true);
    var sc = res.filter(function (x) { return x === true; }).length, pct = scored ? Math.round(sc / scored * 100) : 0; cur = tasks.length; renderSide();
    card.removeAttribute('data-play'); card.removeAttribute('data-dress'); card.innerHTML = '<div class="tres"><span class="ttag">' + t('РЕЗУЛЬТАТ') + '</span><div class="big">' + sc + ' / ' + scored + '</div><p class="lead" style="text-align:center" id="tresText">' + pct + '%</p><div id="tresExtra" style="width:100%"></div><div class="row" style="justify-content:center" id="tresBtns"></div></div>';
    setTimeout(function () { if (typeof fxFinish === 'function') fxFinish(card, sc, scored, pct, lesson); }, 0);
    if (PLAY && MLPLAY.result) try { MLPLAY.result(card, pct); } catch (e) {}
    onFinish(pct, finalText, card.querySelector('#tresText'), card.querySelector('#tresBtns'), function () { cur = 0; res = []; snaps = []; if (PLAY && window.MLWAY && MLWAY.on(PLAY)) { WJ = MLWAY.plan(T0, +lesson.num || 1, PLAY); wayOrder(); } hints = {}; errs = {}; finalText = ''; maxReached = FREE ? tasks.length - 1 : 0; tStart = {}; durs = {}; if (PLAY) MLPLAY.start(papi({fresh:true})); render(); }, card.querySelector('#tresExtra'));
  }
  var LPK = 'ml_lp_' + lesson.id + '_' + TARGET;
  function lpSave() { if (FREE || !lesson.id) return; try { localStorage.setItem(LPK, JSON.stringify({n:tasks.length, cur:cur, maxReached:maxReached, res:res, snaps:snaps, durs:durs, hints:hints, errs:errs, finalText:finalText, way:WJ ? MLWAY.dump(WJ) : undefined})); localStorage.setItem('ml_resume', JSON.stringify({lid:lesson.id, cid:lesson.course_id, tg:TARGET, num:lesson.num, idx:cur, n:tasks.length, at:Date.now()})); } catch (e) {} }
  function lpClear() { if (FREE || !lesson.id) return; try { localStorage.removeItem(LPK); var ls2 = ctxLs || [], ix = ls2.map(function (x) { return x.id; }).indexOf(lesson.id), nx = ls2[ix + 1]; if (nx) localStorage.setItem('ml_resume', JSON.stringify({lid:nx.id, cid:nx.course_id, tg:TARGET, num:nx.num, idx:0, n:0, fresh:true, at:Date.now()})); else localStorage.removeItem('ml_resume'); } catch (e) {} }
  if (!FREE) { try { var sv = JSON.parse(localStorage.getItem(LPK) || 'null'); if (sv && sv.n === tasks.length && sv.cur > 0) { if (sv.way && WJ && sv.way.n === WJ.n) { WJ = sv.way; wayOrder(); } else WJ = null; cur = Math.min(sv.cur, tasks.length - 1); maxReached = sv.maxReached || cur; res = sv.res || []; snaps = sv.snaps || []; durs = sv.durs || {}; hints = sv.hints || {}; errs = sv.errs || {}; finalText = sv.finalText || ''; setTimeout(function () { toast(tx({uk:'Продовжуємо з того місця, де ти зупинився', pl:'Kontynuujemy od miejsca, w którym skończyłeś', en:'Picking up where you left off'}), 'info'); }, 300); } } catch (e) {} }
  loadGuide(TARGET).catch(function () {});
  if (!tasks.length) { card.innerHTML = t('<div class="empty">У цьому уроці ще немає завдань.</div>'); return; }
  if (PLAY) MLPLAY.start(papi({fresh:!cur}));
  render();
}

/* ================= grammar guide ================= */
var GUIDE_P = {};
function loadGuide(tg) {
  if (window.GUIDE && window.GUIDE[tg]) return Promise.resolve(window.GUIDE[tg]);
  if (!GUIDE_P[tg]) GUIDE_P[tg] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'guide-' + tg + '.js?v=37'; s.onload = function () { res(window.GUIDE[tg]); }; s.onerror = function () { delete GUIDE_P[tg]; rej(new Error('guide')); }; document.head.appendChild(s); });
  return GUIDE_P[tg];
}
function gTxt(o) { return o == null ? '' : typeof o === 'string' ? o : (o[LANG] || o.uk || ''); }
function gTopic(tg, id) { return ((window.GUIDE || {})[tg] || []).filter(function (x) { return x.id === id; })[0]; }
function gMatch(tg, text) { if (!text) return null; var o = (window.GUIDE || {})[tg + '_order'] || []; for (var i = 0; i < o.length; i++) { var tp = gTopic(tg, o[i]); if (tp && tp.k.test(text)) return tp; } return null; }
function gLessonTitle(l, tg) { if (!l) return ''; if (tg === 'en') return l.grammar || ''; var v = l.variants || {}; return v[tg + '_grammar'] || ''; }
function gRuleTask(tk, l) { if (isInfo(tk.type) || /^(final|speaking|vocabulary|match)$/.test(tk.type)) return false; if (/СЛОВНИК|VOCAB|SŁOWN/i.test(tk.label || '')) return false; if (gIsReview(l)) return false; return /^(grammar|type|order|drill|quest|tf)$/.test(tk.type); }
function gIsReview(l) { return /^(Повторення|Усе|Уся)/.test(l.grammar || '') || !!(l.variants && l.variants.cert); }
function gTable(tb) {
  if (!tb) return '';
  return '<div class="g-tw"><table class="g-tb"><thead><tr>' + tb.h.map(function (c) { return '<th>' + esc(gTxt(c)) + '</th>'; }).join('') + '</tr></thead><tbody>' + tb.r.map(function (r) { return '<tr>' + r.map(function (c, i) { return i === 0 ? '<th scope="row">' + esc(gTxt(c)) + '</th>' : '<td>' + esc(gTxt(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
function gExamples(tp, tg, n) { var ex = (tp.ex || []).slice(0, n || 99); return ex.length ? '<ul class="g-ex">' + ex.map(function (e) { return '<li><span>' + esc(e) + '</span> <button type="button" class="spk" data-gsay="' + esc(e) + '" data-glang="' + tg + '" title="' + tx({uk:'Прослухати', pl:'Odsłuchaj', en:'Listen'}) + '">🔊</button></li>'; }).join('') + '</ul>' : ''; }
function gRuleCompact(tp, tg) {
  return '<div class="g-mini"><b class="g-mt">' + esc(gTxt(tp.t)) + '</b><p>' + esc(gTxt(tp.s)) + '</p>' + gTable(tp.tb) + gExamples(tp, tg, 2) +
    '<a class="g-more" href="#/guide/' + tg + '/' + tp.id + '" target="_blank" rel="noopener">📖 ' + tx({uk:'Детальніше в посібнику', pl:'Więcej w poradniku', en:'More in the guide'}) + ' ↗</a></div>';
}
function gBindSay(root) { root.querySelectorAll('[data-gsay]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); say(b.dataset.gsay, SPEECH[b.dataset.glang]); }; }); }
/* in-lesson helper: candidate topic ids for a task */
function gTaskTopics(tk, lesson, ls, tg) {
  var cands = [], seen = {};
  function add(tp) { if (tp && !seen[tp.id]) { seen[tp.id] = 1; cands.push(tp); } }
  var review = gIsReview(lesson), pick = null;
  if (!review) { add(gMatch(tg, gLessonTitle(lesson, tg))); return cands.length ? {list:cands, pick:cands[0]} : null; }
  var idx = ls.map(function (x) { return x.id; }).indexOf(lesson.id), from = 0;
  if (!(lesson.variants && lesson.variants.cert)) for (var i = idx - 1; i >= 0; i--) if (gIsReview(ls[i])) { from = i + 1; break; }
  var byNum = {}; ls.forEach(function (x) { byNum[x.num] = x; });
  var m = String(tk.tip || '').match(/(?:Урок|уроку|уроків|Lekcja|lekcji|Lesson)\s*(\d+)/);
  if (m && byNum[+m[1]]) pick = gMatch(tg, gLessonTitle(byNum[+m[1]], tg));
  for (var j = from; j < (idx < 0 ? ls.length : idx); j++) if (!gIsReview(ls[j])) add(gMatch(tg, gLessonTitle(ls[j], tg)));
  if (!pick) { var txt = [tk.q, tk.tip, (tk.options || []).join(' '), (tk.why || []).join(' ')].join(' '); for (var c = 0; c < cands.length && !pick; c++) if (cands[c].k.test(txt)) pick = cands[c]; }
  if (!pick && !/^(grammar|type|order|drill|quest)$/.test(tk.type)) return null;
  if (pick) add(pick);
  return cands.length ? {list:cands, pick:pick || cands[0]} : null;
}
function gRulePanel(box, info, tg) {
  var tp = info.pick;
  box.innerHTML = '<div class="g-mini"><b class="g-mt">' + esc(gTxt(tp.t)) + '</b><p>' + esc(gTxt(tp.s)) + '</p><a class="g-more" href="#/guide/' + tg + '/' + tp.id + '" target="_blank" rel="noopener">📖 ' + tx({uk:'Детальніше в посібнику', pl:'Więcej w poradniku', en:'More in the guide'}) + ' ↗</a></div>';
}
/* full guide page */
function viewGuide(tg, id) {
  tg = /^(en|pl|uk)$/.test(tg || '') ? tg : TARGET; var q = '';
  $app.innerHTML = '<div class="page"><p class="muted">' + tx({uk:'Відкриваю посібник…', pl:'Otwieram poradnik…', en:'Opening the guide…'}) + '</p></div>';
  return loadGuide(tg).then(function (list) {
    var groups = window.GUIDE[tg + '_groups'] || {}, cur = gTopic(tg, id) || list[0];
    var names = {en:tx({uk:'Англійська', pl:'Angielski', en:'English'}), pl:tx({uk:'Польська', pl:'Polski', en:'Polish'}), uk:tx({uk:'Українська', pl:'Ukraiński', en:'Ukrainian'})};
    $app.innerHTML = '<div class="page guide"><div class="sec-head"><div class="eyebrow">' + tx({uk:'Посібник', pl:'Poradnik', en:'Guide'}) + '</div><h2>' + tx({uk:'Граматика коротко і з прикладами', pl:'Gramatyka krótko i z przykładami', en:'Grammar, short and with examples'}) + '</h2><p class="lead">' + tx({uk:'Правила, таблиці й типові помилки. Пояснення — твоєю мовою, приклади — мовою, яку вивчаєш.', pl:'Zasady, tabele i typowe błędy. Wyjaśnienia w twoim języku, przykłady w języku, którego się uczysz.', en:'Rules, tables and common mistakes. Explanations in your language, examples in the language you are learning.'}) + '</p></div>' +
      '<div class="g-top"><div class="g-tabs" role="tablist">' + ['en', 'pl', 'uk'].map(function (l) { return '<a role="tab" class="g-tab' + (l === tg ? ' on' : '') + '" aria-selected="' + (l === tg) + '" href="#/guide/' + l + '">' + FLAG[l] + ' · ' + names[l] + '</a>'; }).join('') + '</div><input class="inp-s g-q" id="gQ" type="search" placeholder="' + tx({uk:'Пошук правила…', pl:'Szukaj zasady…', en:'Search rules…'}) + '"></div>' +
      '<div class="g-wrap"><aside class="g-toc" id="gToc"></aside><article class="g-art" id="gArt"></article></div></div>';
    var toc = document.getElementById('gToc'), art = document.getElementById('gArt');
    function drawToc() {
      var ql = q.toLowerCase(), hit = function (tp) { return !ql || (gTxt(tp.t) + ' ' + gTxt(tp.s) + ' ' + (tp.ex || []).join(' ')).toLowerCase().indexOf(ql) > -1; };
      var html = '';
      Object.keys(groups).forEach(function (g) { var items = list.filter(function (tp) { return tp.g === g && hit(tp); }); if (!items.length) return; html += '<div class="g-grp">' + esc(gTxt(groups[g])) + '</div>' + items.map(function (tp) { return '<a class="g-li' + (tp === cur ? ' on' : '') + '" href="#/guide/' + tg + '/' + tp.id + '">' + esc(gTxt(tp.t)) + '</a>'; }).join(''); });
      toc.innerHTML = html || '<p class="muted small">' + tx({uk:'Нічого не знайдено.', pl:'Nic nie znaleziono.', en:'Nothing found.'}) + '</p>';
    }
    function drawArt() {
      var tp = cur, i = list.indexOf(tp), prev = list[i - 1], nxt = list[i + 1], b = (tp.b && (tp.b[LANG] || tp.b.uk)) || [];
      art.innerHTML = '<div class="eyebrow">' + esc(gTxt(groups[tp.g])) + '</div><h3 class="g-h">' + esc(gTxt(tp.t)) + '</h3><p class="g-sum">' + esc(gTxt(tp.s)) + '</p>' +
        (b.length ? '<ul class="g-pts">' + b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + gTable(tp.tb) +
        ((tp.ex || []).length ? '<h4>' + tx({uk:'Приклади', pl:'Przykłady', en:'Examples'}) + '</h4>' + gExamples(tp, tg) : '') +
        ((tp.m || []).length ? '<h4>' + tx({uk:'Типові помилки', pl:'Typowe błędy', en:'Common mistakes'}) + '</h4><ul class="g-mis">' + tp.m.map(function (p) { return '<li><s>✗ ' + esc(p[0]) + '</s><b>✓ ' + esc(p[1]) + '</b></li>'; }).join('') + '</ul>' : '') +
        '<div class="g-nav">' + (prev ? '<a class="btn btn-ghost btn-sm" href="#/guide/' + tg + '/' + prev.id + '">← ' + esc(gTxt(prev.t)) + '</a>' : '<span></span>') + (nxt ? '<a class="btn btn-ghost btn-sm" href="#/guide/' + tg + '/' + nxt.id + '">' + esc(gTxt(nxt.t)) + ' →</a>' : '') + '</div>';
      gBindSay(art);
    }
    drawToc(); drawArt();
    var qi = document.getElementById('gQ'); qi.oninput = function () { q = qi.value.trim(); drawToc(); };
    if (id) { var a = document.getElementById('gArt'); if (a && window.innerWidth < 860) setTimeout(function () { a.scrollIntoView({block:'start'}); }, 50); }
  });
}

/* українська версія: «з Польщі» → «з України» у прикладах уроку (тільки показ, урок у базі не змінюється) */
function uaLocalLesson(l) {
  if (!l || LANG !== 'uk') return l;
  try {
    var j = JSON.stringify(l), j2 = j.replace(/\bfrom Poland\b/g, 'from Ukraine').replace(/\bfriends in Poland\b/g, 'friends in Ukraine').replace(/з Польщі/g, 'з України').replace(/із Польщі/g, 'з України');
    return j2 === j ? l : JSON.parse(j2);
  } catch (e) { return l; }
}
function viewLesson(id) {
  return loadDefs().then(function () { return API.getLesson(id); }).then(uaLocalLesson).then(function (l) {
    if (!l) { $app.innerHTML = '<div class="page"><div class="empty">' + tx({uk:'Цей урок відкривається після покупки курсу або активації ключа.', pl:'Ta lekcja otwiera się po zakupie kursu lub aktywacji klucza.', en:'This lesson unlocks once you buy the course or activate a key.'}) + ' <a href="#/catalog">' + tx({uk:'До каталогу', pl:'Do katalogu', en:'To the catalogue'}) + '</a></div></div>'; return; }
    return Promise.all([API.getCourse(l.course_id), API.listLessonsIdx(l.course_id), API.myEnrollments(), API.myProgress().catch(function () { return []; }), API.getCourse(l.course_id).then(function (cc) { return worldOf(cc) ? wFaction(cc) : null; }).catch(function () { return null; })]).then(function (r) {
      var prevDone = {}; (r[3] || []).forEach(function (p) { prevDone[p.lesson_id] = p; });
      var c = r[0], ls = r[1], enrolled = r[2].indexOf(l.course_id) > -1 || isAdm() || isFreeCourse(c);
      setAmbient(ambTheme(c)); if (typeof fxCourse === 'function') fxCourse(c);
      var isFirst = ls.length && ls[0].id === l.id && !(c && c.free_first === false), idx = ls.map(function (x) { return x.id; }).indexOf(l.id), nextL = ls[idx + 1];
      if (!lessonTasks(l)) { $app.innerHTML = '<div class="page"><div class="empty">' + t('Цей урок ще недоступний обраною мовою. Скоро!') + ' <a href="#/course/' + esc(l.course_id) + '">' + t('До марафону') + '</a></div></div>'; return; }
      if (!enrolled && !isFirst) { $app.innerHTML = t('<div class="page"><div class="empty">Цей урок відкривається після активації ключа. <a href="#/course/') + esc(l.course_id) + t('">До марафону</a></div></div>'); return; }
      var need = startNeeds(c, prevDone, ls, r[4]);
      if (need) {
        $app.innerHTML = '<div class="page" style="min-height:70vh"></div>'; var hh = location.hash;
        startGate(c, need, ls.length, function () { if (location.hash === hh) viewLesson(id); }, function () { location.hash = '#/course/' + l.course_id; });
        return;
      }
      $app.innerHTML = '<div class="page"><div class="sec-head"><a href="#/course/' + esc(l.course_id) + '" class="muted small">← ' + esc(c ? tr(c, 'title') : t('Марафон')) + t('</a><div class="eyebrow">Урок ') + l.num + ' · ' + esc(lGram(l)) + '</div><h2>' + esc(tr(l, 'title')) + '</h2><p class="lead">' + esc(tr(l, 'scene')) + '</p></div><div id="player"></div></div>';
      window.ECO_LASTC = c; setTimeout(function () { ecoLessonTools(c); }, 0);
      if (c) l._slug = c.slug; return Promise.all([playLoad(c), glossLoad(c)]).then(function () { var pbox = document.getElementById('player'); if (!pbox) return; if (c && PLAY_ON.indexOf(c.slug) > -1 && lsGet('ml_play', 1) === 0) { pbox.insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-ghost btn-sm" id="plOn">' + L3('Увімкнути ігри', 'Włącz gry', 'Turn games on') + '</button>'); document.getElementById('plOn').onclick = function () { lsSet('ml_play', 1); location.reload(); }; }
      runPlayer(pbox, l, function (pct, finalText, textEl, btns, again, extra) {
        if (!enrolled && extra) { var rest = ls.slice(idx + 1); extra.innerHTML = '<div class="upsell"><h3>' + (pct >= 70 ? t('Відмінно! Ти готовий до повного марафону.') : t('Гарний старт! Повний марафон допоможе закріпити.')) + '</h3><p class="muted">' + t('Ще') + ' ' + rest.length + ' ' + t('уроків чекають на тебе:') + '</p><ol class="uplist">' + rest.slice(0, 6).map(function (x) { return '<li><b>' + esc(tr(x, 'title')) + '</b> <span class="muted small">· ' + esc(x.grammar) + '</span></li>'; }).join('') + (rest.length > 6 ? '<li class="muted">+ ' + (rest.length - 6) + ' ' + t('уроків, фінальний проєкт і сертифікат') + '</li>' : '') + '</ol><div class="price-tag"><b>' + esc(c ? c.price : '') + '</b> <span class="muted">' + t('один раз · доступ на 12 місяців') + '</span></div></div>'; }
        var vb = l.variants || {};
        if (extra && vb.badge && pct >= 50) extra.insertAdjacentHTML('afterbegin', '<div class="badge-win"><span class="bw-i">' + esc(vb.badge.icon || '🏅') + '</span><div><div class="eyebrow">' + tx({uk:'Нагорода уроку', pl:'Nagroda lekcji', en:'Lesson reward'}) + '</div><b>' + esc(lf(vb.badge, 'name')) + '</b><p class="muted small">' + esc(lf(vb.badge, 'text') || '') + '</p></div></div>');
        if (extra && vb.cert && pct >= 70) extra.insertAdjacentHTML('beforeend', '<div class="cert" id="certBox"><div class="eyebrow">' + tx({uk:'Сертифікат', pl:'Certyfikat', en:'Certificate'}) + '</div><h3>' + esc(vb['cert_' + LANG] || vb.cert) + '</h3><p>' + esc(USER && (USER.name || USER.email) || '') + '</p><p class="muted small">' + esc(c ? tr(c, 'title') : '') + ' · ' + new Date().toLocaleDateString() + ' · ' + pct + '%</p><button class="btn btn-ghost btn-sm" type="button" data-print="1">' + tx({uk:'Друкувати', pl:'Drukuj', en:'Print'}) + '</button></div>');
        worldReward(extra, c, l, ls, pct, prevDone);
        if (USER && LAST_TIMES) API.saveTimes(l.id, pct, LAST_TIMES).catch(function () {});
        if (USER && extra && enrolled && (l.num === 6 || (l.variants && l.variants.cert))) reviewPrompt(extra, c, l.variants && l.variants.cert ? 36 : 6);
        if (USER) { API.saveProgress(l.id, pct, finalText).then(function (r) { ecoReward(extra, c, l); textEl.textContent = r && r.retry ? t('Повторна спроба: ') + pct + t('%. Перший результат зберігається, новий показано в дужках.') : t('Бал: ') + pct + t('%. Результат збережено в кабінеті.'); }); }
        else textEl.textContent = t('Бал: ') + pct + t('%. Створи кабінет, щоб зберігати прогрес.');
        btns.innerHTML = (nextL && enrolled ? '<a class="btn btn-red" href="#/lesson/' + esc(nextL.id) + t('">Наступний урок</a>') : (!enrolled ? t('<a class="btn btn-red" href="#/buy">Отримати ключ доступу</a>') : '')) + '<a class="btn btn-ghost" href="' + (USER ? '#/cabinet' : '#/register') + '">' + (USER ? t('Мій кабінет') : t('Створити кабінет')) + t('</a><button class="btn btn-ghost" type="button" id="again">Пройти ще раз</button>');
        btns.querySelector('#again').onclick = again;
      }, ls); });
    });
  });
}

/* ігри вантажаться лише там, де вони є; без мережі урок відкриється у звичайному вигляді */
var PLAY_ON = ['harry-potter-1', 'cars', 'dune-1', 'friends-s1', 'game-of-thrones-1', 'himym-s1', 'home-alone', 'vampire-diaries-1', 'mentalist-1', 'zootopia'], PLAY_V = 17, PLAY_P = null;
/* картка слова: речення (line) і його переклад (who_*) мають бути з однієї трійки.
   У базі line — репліка з фільму, а who — інше речення трьома мовами; content/gloss/<slug>.json = {урок:{значення_en:[en, pl, uk]}} для карток,
   де who не містить слова або не має польської версії. Складено й перевірено 27.12.2026. */
var GLOSS = {}, GLOSS_V = 2;
function glossLoad(c) { if (!c || !c.slug || GLOSS[c.slug] || PLAY_ON.indexOf(c.slug) < 0) return Promise.resolve(); return fetch('content/gloss/' + c.slug + '.json?v=' + GLOSS_V).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { GLOSS[c.slug] = j; }); }
/* два однакові варіанти відповіді: другий замінюємо словом з іншого пропуску */
function optFix(tk) {
  if (!tk.items || (tk.type !== 'reading' && tk.type !== 'drill')) return tk;
  return Object.assign({}, tk, {items:tk.items.map(function (it, n) { var o = it.options; if (!o || (it.k || 'mc') !== 'mc') return it; var lo = o.map(function (x) { return String(x).trim(); }); if (lo.every(function (x, i) { return lo.indexOf(x) === i; })) return it;
    var pool = tk.items.map(function (z, m) { return m !== n && z.options && (z.k || 'mc') === 'mc' && z.answer != null ? String(z.options[+z.answer]) : ''; }).filter(function (x) { return x && x.length < 24 && lo.indexOf(x) < 0; });
    return Object.assign({}, it, {options:o.map(function (x, i) { var f = lo.indexOf(lo[i]); if (f === i && !(lo.lastIndexOf(lo[i]) === +it.answer && i !== +it.answer) || i === +it.answer) return x; return pool.shift() || x; })}); })});
}
function glossFix(tasks, slug, num) {
  var m = (GLOSS[slug] || {})[num] || {}, F = {en:'who_en', pl:'who_pl', uk:'who'}[TARGET];
  return (tasks || []).map(optFix).map(function (tk) { if (tk.type !== 'glossary' || !tk.items) return tk; return Object.assign({}, tk, {items:tk.items.map(function (w) {
    var t = m[w.uk_en || w.w], o = Object.assign({}, w); if (t) { o.who_en = t[0]; o.who_pl = t[1]; o.who = o.who_uk = t[2]; }
    if (!o[F] || !o.who || !o.who_en || !o.who_pl) return w; o.line = o[F];
    if (LANG === TARGET || o['who_' + LANG] === o.line) o.who = o.who_en = o.who_pl = o.who_uk = '';
    return o; })}); });
}
function playLoad(c) {
  window.PLAY_SLUG = null; if (!c || PLAY_ON.indexOf(c.slug) < 0 || lsGet('ml_play', 1) === 0) return Promise.resolve();
  if (!PLAY_P) PLAY_P = new Promise(function (ok, no) {
    var js = ['play-fx', 'play-kit', 'play-sig', 'play-acts', 'play-themes', 'play-worlds', 'play-way-tx', 'play-way', 'play'], n = js.length + 1, one = function () { if (!--n) ok(); }, l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'play.min.css?v=' + PLAY_V; l.onload = one; l.onerror = no; document.head.appendChild(l);
    js.forEach(function (k) { var s = document.createElement('script'); s.async = false; s.src = k + '.min.js?v=' + PLAY_V; s.onload = one; s.onerror = no; document.head.appendChild(s); });
  });
  return PLAY_P.then(function () { window.PLAY_SLUG = c.slug; }, function () { PLAY_P = null; });
}
function viewTrial() {
  return API.listCourses(false).then(function (cs) {
    var c = cs.filter(function (x) { return x.lessons_count && x.free_first !== false; })[0] || cs.filter(function (x) { return x.lessons_count; })[0];
    if (!c) { $app.innerHTML = t('<div class="page"><div class="empty">Пробний урок з\'явиться, щойно буде створено перший курс.</div></div>'); return; }
    return API.listLessonsIdx(c.id).then(function (ls) { location.replace('#/lesson/' + ls[0].id); });
  });
}

/* ================= ADMIN ================= */
var adminTab = 'stats';
function fmtSec(s) { s = +s || 0; var m = Math.floor(s / 60), r = s % 60; return (m ? m + L3(' хв ', ' min ', ' min ') : '') + r + L3(' с', ' s', ' s'); }
var AN = {c:null, t:'en'};
function adminAnalytics(body) {
  return API.adminAnalytics().then(function (d) {
    var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
    var cs = d.courses.filter(function (c) { return d.lessons.some(function (l) { return l.course_id === c.id; }); });
    if (!cs.length) { body.innerHTML = '<div class="empty">' + L('Ще немає курсів з уроками.', 'Brak kursów z lekcjami.', 'No courses with lessons yet.') + '</div>'; return; }
    if (!AN.c || !cs.some(function (c) { return c.id === AN.c; })) AN.c = cs[0].id;
    var tg = AN.t, ls = d.lessons.filter(function (l) { return l.course_id === AN.c; }).sort(function (a, b) { return a.num - b.num; });
    var tasksOf = function (l) { return tg === 'en' ? (l.tasks || []) : ((l.variants && l.variants[tg]) || []); };
    ls = ls.filter(function (l) { return tasksOf(l).length; });
    var ids = ls.map(function (l) { return l.id; });
    var prog = (tg === 'en' ? d.progress : d.progress_lang.filter(function (x) { return x.target === tg; })).filter(function (x) { return ids.indexOf(x.lesson_id) > -1; });
    var times = d.times.filter(function (x) { return (x.target || 'en') === tg && ids.indexOf(x.lesson_id) > -1; });
    var users = {}; prog.forEach(function (x) { users[x.user_id] = 1; }); d.elangs.forEach(function (e) { if (e.course_id === AN.c && e.target === tg) users[e.user_id] = 1; });
    var started = Object.keys(users).length;
    var per = ls.map(function (l) { var pr = prog.filter(function (x) { return x.lesson_id === l.id; }), tm = times.filter(function (x) { return x.lesson_id === l.id; });
      return {l:l, n:pr.length, avg:pr.length ? Math.round(pr.reduce(function (a, x) { return a + (+x.score || 0); }, 0) / pr.length) : null, sec:tm.length ? Math.round(tm.reduce(function (a, x) { return a + (+x.total_sec || 0); }, 0) / tm.length) : null, tries:tm.length}; });
    var finished = ls.length ? per[per.length - 1].n : 0, maxN = Math.max(started, 1);
    var worst = -1, worstDrop = 0; per.forEach(function (x, i) { var prev = i ? per[i - 1].n : started, drop = prev - x.n; if (drop > worstDrop) { worstDrop = drop; worst = i; } });
    var agg = {}; times.forEach(function (x) { (x.per_task || []).forEach(function (p) { if (p.type === 'intro' || p.ok == null) return; var k = x.lesson_id + '|' + p.n, a = agg[k] || (agg[k] = {lid:x.lesson_id, n:p.n, type:p.type, cnt:0, bad:0, sec:0}); a.cnt++; if (!p.ok) a.bad++; a.sec += +p.sec || 0; }); });
    var hardAll = Object.keys(agg).map(function (k) { var a = agg[k]; a.err = Math.round(a.bad / a.cnt * 100); a.avg = Math.round(a.sec / a.cnt); return a; }), hard3 = hardAll.filter(function (a) { return a.cnt >= 3; }), hard = (hard3.length ? hard3 : hardAll).sort(function (a, b) { return b.err - a.err || b.avg - a.avg; }).slice(0, 12);
    var lById = {}; ls.forEach(function (l) { lById[l.id] = l; });
    var allSec = times.length ? Math.round(times.reduce(function (a, x) { return a + (+x.total_sec || 0); }, 0) / times.length) : 0;
    var avgAll = prog.length ? Math.round(prog.reduce(function (a, x) { return a + (+x.score || 0); }, 0) / prog.length) : 0;
    body.innerHTML = '<p class="hint" style="margin-bottom:12px">🔒 ' + L('Бачить лише адміністратор.', 'Widzi tylko administrator.', 'Visible to the admin only.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px"><select class="inp-s" id="anC" style="max-width:340px">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === AN.c ? ' selected' : '') + '>' + esc(tr(c, 'title')) + '</option>'; }).join('') + '</select>' +
      LANGS.map(function (x) { return '<button type="button" class="vtab' + (x === tg ? ' on' : '') + '" data-ant="' + x + '">' + FLAG[x] + '</button>'; }).join('') + '</div>' +
      '<div class="stats" style="margin-bottom:18px"><div class="stat"><b>' + started + '</b><span>' + L('почали', 'zaczęło', 'started') + '</span></div><div class="stat"><b>' + finished + '</b><span>' + L('завершили', 'ukończyło', 'finished') + (started ? ' (' + Math.round(finished / started * 100) + '%)' : '') + '</span></div><div class="stat"><b>' + avgAll + '%</b><span>' + L('середній бал', 'średni wynik', 'average score') + '</span></div><div class="stat"><b>' + fmtSec(allSec) + '</b><span>' + L('сер. час уроку', 'śr. czas lekcji', 'avg lesson time') + '</span></div></div>' +
      '<div class="panel" style="margin-bottom:18px"><h3 style="margin-bottom:6px">' + L('Де учні кидають курс', 'Gdzie uczniowie porzucają kurs', 'Where students drop off') + '</h3>' +
      (worst > -1 && worstDrop > 0 ? '<p class="muted small" style="margin-bottom:12px">⚠ ' + L('Найбільший відтік перед уроком ', 'Największy odpływ przed lekcją ', 'Biggest drop before lesson ') + per[worst].l.num + ': −' + worstDrop + '</p>' : '<p class="muted small" style="margin-bottom:12px">' + L('Даних ще мало — графік наповниться, коли учні проходитимуть уроки.', 'Mało danych — wykres zapełni się, gdy uczniowie będą przechodzić lekcje.', 'Not much data yet — the chart fills in as students take lessons.') + '</p>') +
      '<div class="funnel"><div class="frow"><span class="fl0">' + L('Старт', 'Start', 'Start') + '</span><span class="fbar"><i style="width:' + (started / maxN * 100) + '%"></i></span><b>' + started + '</b><span></span><span></span></div>' +
      per.map(function (x, i) { return '<div class="frow' + (i === worst && worstDrop > 0 ? ' fworst' : '') + '"><span class="fl0">' + x.l.num + '. ' + esc(tr(x.l, 'title')) + '</span><span class="fbar"><i style="width:' + (x.n / maxN * 100) + '%"></i></span><b>' + x.n + '</b><span class="muted small">' + (x.avg != null ? x.avg + '%' : '—') + '</span><span class="muted small">' + (x.sec != null ? fmtSec(x.sec) : '—') + '</span></div>'; }).join('') +
      '<div class="frow fhead muted small"><span></span><span></span><span>' + L('пройшли', 'ukończyło', 'done') + '</span><span>' + L('бал', 'wynik', 'score') + '</span><span>' + L('час', 'czas', 'time') + '</span></div></div></div>' +
      '<div class="panel"><h3 style="margin-bottom:6px">' + L('Найважчі завдання', 'Najtrudniejsze zadania', 'Hardest tasks') + '</h3><p class="muted small" style="margin-bottom:12px">' + L('За відсотком помилок у перших і повторних спробах.', 'Według odsetka błędów we wszystkich podejściach.', 'By error rate across all attempts.') + '</p>' +
      (hard.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + L('Урок', 'Lekcja', 'Lesson') + '</th><th>' + L('Завдання', 'Zadanie', 'Task') + '</th><th>' + L('Помилки', 'Błędy', 'Errors') + '</th><th>' + L('Сер. час', 'Śr. czas', 'Avg time') + '</th><th>' + L('Спроб', 'Podejść', 'Attempts') + '</th></tr></thead><tbody>' +
        hard.map(function (a) { var l = lById[a.lid] || {}, tk = tasksOf(l)[a.n] || {}; return '<tr><td>' + (l.num || '') + '</td><td><b>' + esc(ttName(a.type)) + '</b><br><span class="muted small" data-tq="' + esc(a.lid) + '|' + a.n + '">' + esc(String(tk.q || '').replace(/<[^>]+>/g, '').slice(0, 90)) + '</span></td><td><span class="pill ' + (a.err >= 50 ? 'warn' : 'ok') + '">' + a.err + '%</span></td><td>' + fmtSec(a.avg) + '</td><td>' + a.cnt + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="empty small">' + L('Ще немає проходжень з записаним часом.', 'Brak podejść z zapisanym czasem.', 'No attempts with recorded time yet.') + '</div>') + '</div>';
    var needT = {}; body.querySelectorAll('[data-tq]').forEach(function (e) { if (!e.textContent) { var k = e.dataset.tq.split('|'); (needT[k[0]] = needT[k[0]] || []).push([e, +k[1]]); } });
    Object.keys(needT).forEach(function (lid) { API.getLesson(lid).then(function (l) { if (!l) return; var ts = tasksOf(l); needT[lid].forEach(function (x) { x[0].textContent = String((ts[x[1]] || {}).q || '').replace(/<[^>]+>/g, '').slice(0, 90); }); }).catch(function () {}); });
    document.getElementById('anC').onchange = function (e) { AN.c = e.target.value; adminAnalytics(body); };
    body.querySelectorAll('[data-ant]').forEach(function (b) { b.onclick = function () { AN.t = b.dataset.ant; adminAnalytics(body); }; });
  });
}
function adminTimes(body) {
  return API.adminTimes().then(function (d) {
    var U = {}, L = {}; d.users.forEach(function (u) { U[u.id] = u; }); d.lessons.forEach(function (l) { L[l.id] = l; });
    if (!d.times.length) { body.innerHTML = '<div class="empty">' + tx({uk:'Ще немає даних. Час записується після кожного проходження уроку.', pl:'Brak danych. Czas zapisuje się po każdym przejściu lekcji.', en:'No data yet. Time is saved after each lesson attempt.'}) + '</div>'; return; }
    body.innerHTML = '<p class="hint" style="margin-bottom:12px">🔒 ' + tx({uk:'Бачить лише адміністратор.', pl:'Widzi tylko administrator.', en:'Visible to the admin only.'}) + '</p><div class="ttimes">' + d.times.map(function (x, i) { var u = U[x.user_id] || {}, l = L[x.lesson_id] || {};
      return '<details class="tt"><summary><span><b class="au-link" role="button" data-uid="' + esc(x.user_id) + '">' + esc(u.name || u.email || '?') + ' 📊</b> <span class="muted small">' + esc(u.email || '') + '</span></span><span>' + (l.num ? l.num + '. ' : '') + esc(tr(l, 'title') || '') + '</span><span class="badge">' + FLAG[x.target || 'en'] + '</span><span>' + (x.score != null ? x.score + '%' : '') + '</span><b>' + fmtSec(x.total_sec) + '</b><span class="muted small">' + fmtDate(x.created_at) + '</span></summary><div class="ttper">' + (x.per_task || []).filter(function (p) { return p.type !== 'intro'; }).map(function (p, k) { return '<div><span>' + (k + 1) + '. ' + esc(ttName(p.type)) + '</span><span>' + (p.ok === true ? '✓' : p.ok === false ? '✗' : '–') + '</span><b>' + fmtSec(p.sec) + '</b></div>'; }).join('') + '</div></details>'; }).join('') + '</div>';
    body.querySelectorAll('[data-uid]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); ADM_UID = b.dataset.uid; adminUser(body, ADM_UID); window.scrollTo(0, 0); }; });
  });
}
function viewAdmin() {
  if (!requireUser()) return Promise.resolve();
  if (USER.role === 'admin' && !ADMIN_MODE) { ADMIN_MODE = true; try { localStorage.setItem('ml_admin_mode', '1'); } catch (e) {} renderNav(); }
  if (USER.role !== 'admin') { $app.innerHTML = t('<div class="page"><div class="empty">Ця сторінка доступна лише адміністратору.</div></div>'); return Promise.resolve(); }
  $app.innerHTML = t('<div class="page"><div class="sec-head"><div class="eyebrow">Адмін-панель</div><h2>Керування MoviLang</h2></div><div class="tabs" role="tablist">') +
    [['stats',t('Статистика')],['users',t('Користувачі')],['courses',t('Курси й уроки')],['keys',t('Ключі доступу')],['site',t('Тексти сайту')],['look',t('Вигляд і кольори')],['analytics','📊 ' + tx({uk:'Аналітика', pl:'Analityka', en:'Analytics'})],['times','⏱ ' + tx({uk:'Час', pl:'Czas', en:'Time'})],['sales','💳 ' + tx({uk:'Продажі', pl:'Sprzedaż', en:'Sales'})],['teachers',tx({uk:'Учителі', pl:'Nauczyciele', en:'Teachers'})],['ideas',tx({uk:'Ідеї учнів', pl:'Pomysły uczniów', en:'Ideas'})]].map(function (t) { return '<button class="tab' + (adminTab === t[0] ? ' on' : '') + '" type="button" role="tab" data-t="' + t[0] + '">' + (document.documentElement.hasAttribute('data-ek') ? t[1].replace(/^[^\p{L}]+/u, '') : t[1]) + '</button>'; }).join('') +
    t('</div><div id="adminBody"><p class="muted">Завантаження…</p></div></div>');
  $app.querySelectorAll('.tab').forEach(function (b) { b.onclick = function () { adminTab = b.dataset.t; ADM_UID = null; viewAdmin(); }; });
  rpc('t_requests').then(function (q) { var b = $app.querySelector('.tab[data-t="teachers"]'); if (b && q && q.length) b.insertAdjacentHTML('beforeend', ' <span class="te-n">' + q.length + '</span>'); }).catch(function () {});
  var body = document.getElementById('adminBody');
  var f = {stats:adminStats, users:adminUsers, courses:adminCourses, keys:adminKeys, site:adminSite, look:adminLook, times:adminTimes, analytics:adminAnalytics, sales:adminSales, teachers:adminTeachers, ideas:adminIdeas}[adminTab] || function () { return Promise.resolve(); };
  /* запобіжник: якщо вкладка не відповіла за 12 с — показати причину й кнопку «Спробувати ще», а не вічне «Завантаження…» */
  var tab0 = adminTab, slow = setTimeout(function () {
    if (!document.body.contains(body) || adminTab !== tab0 || !/^<p class="muted">/.test(body.innerHTML.trim())) return;
    try { console.warn('[admin] tab', tab0, 'still loading after 12s'); } catch (e) {}
    body.innerHTML = '<div class="empty">' + L3('Панель довго не відповідає (вкладка «' + tab0 + '»). Найчастіше це завислий сеанс входу.', 'Panel długo nie odpowiada (zakładka «' + tab0 + '»). Najczęściej to zawieszona sesja logowania.', 'The panel is not responding (tab «' + tab0 + '»). Usually a stuck sign-in session.') + '<br><br><button type="button" class="btn btn-red btn-sm" id="admRetry">' + L3('Спробувати ще', 'Spróbuj ponownie', 'Try again') + '</button></div>';
    document.getElementById('admRetry').onclick = function () { API.clearCache && API.clearCache(); location.reload(); };
  }, 12000);
  return f(body).then(function (r) { clearTimeout(slow); return r; }, function (e) { clearTimeout(slow); body.innerHTML = t('<div class="empty">Помилка: ') + esc(e.message) + '</div>'; });
}

function adminStats(body) {
  return Promise.all([API.adminData(), API.listCourses(true)]).then(function (r) {
    var d = r[0], cs = r[1], now = Date.now(), wk = 7 * 86400000;
    var students = d.users.filter(function (u) { return u.role !== 'admin'; });
    var newWeek = d.users.filter(function (u) { return now - new Date(u.created_at) < wk; }).length;
    var activated = d.keys.filter(function (k) { return k.activated_by; }).length;
    var avg = d.progress.length ? Math.round(d.progress.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / d.progress.length) : 0;
    var activeWeek = {}; d.progress.forEach(function (p) { if (now - new Date(p.completed_at) < wk) activeWeek[p.user_id] = 1; });
    (d.sessions || []).forEach(function (x) { if (now - new Date(x.updated_at) < wk) activeWeek[x.user_id] = 1; });
    var perCourse = cs.map(function (c) { return {t:tr(c, 'title'), n:d.enrollments.filter(function (e) { return e.course_id === c.id; }).length}; });
    var maxC = Math.max.apply(null, perCourse.map(function (x) { return x.n; }).concat([1]));
    var daysArr = []; for (var i = 13; i >= 0; i--) { var day = new Date(now - i * 86400000).toISOString().slice(0, 10); daysArr.push({d:day, n:d.progress.filter(function (p) { return (p.completed_at || '').slice(0, 10) === day; }).length}); }
    var maxD = Math.max.apply(null, daysArr.map(function (x) { return x.n; }).concat([1]));
    body.innerHTML = '<div style="display:grid;gap:18px"><div class="stats">' +
      '<div class="stat"><b>' + students.length + t('</b><span>учнів усього</span></div><div class="stat"><b>') + newWeek + t('</b><span>нових за 7 днів</span></div>') +
      '<div class="stat"><b>' + Object.keys(activeWeek).length + t('</b><span>активних за 7 днів</span></div><div class="stat"><b>') + activated + ' / ' + d.keys.length + t('</b><span>ключів активовано</span></div></div>') +
      '<div class="stats"><div class="stat"><b>' + d.progress.length + t('</b><span>уроків пройдено</span></div><div class="stat"><b>') + avg + t('%</b><span>середній бал</span></div><div class="stat"><b>') + cs.length + t('</b><span>курсів</span></div><div class="stat"><b>') + d.enrollments.length + t('</b><span>записів на курси</span></div></div>') +
      t('<div class="rows"><div class="box"><h4>Пройдені уроки за 14 днів</h4><div class="week" style="grid-template-columns:repeat(14,1fr);height:140px">') +
      daysArr.map(function (x, i) { return '<div title="' + x.d + ': ' + x.n + '"><span style="color:var(--muted)">' + (x.n || '') + '</span><i style="height:' + Math.max(3, Math.round(x.n / maxD * 90)) + 'px"' + (i === 13 ? ' class="today"' : '') + '></i>' + x.d.slice(8) + '</div>'; }).join('') +
      t('</div></div><div class="box"><h4>Учні за курсами</h4><div class="bars">') + perCourse.map(function (x) { return '<div class="b"><span>' + esc(x.t) + '</span><div class="t"><i style="width:' + Math.round(x.n / maxC * 100) + '%"></i></div><b>' + x.n + '</b></div>'; }).join('') + '</div></div></div>' +
      (API.mode === 'demo' ? t('<div><button class="btn btn-danger btn-sm" type="button" id="resetDemo">Скинути демо-дані</button></div>') : '') + '</div>';
    var rd = document.getElementById('resetDemo');
    if (rd) rd.onclick = function () { if (rd.dataset.c) { API.resetDemo().then(function () { USER = null; renderNav(); location.hash = '#/login'; toast(t('Демо-дані скинуто')); }); } else { rd.dataset.c = 1; rd.textContent = t('Точно скинути? Натисни ще раз'); } };
  });
}

var ADM_UID = null;
function adminUser(body, uid) {
  var L3 = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  body.innerHTML = '<p class="muted">' + L3('Завантаження…', 'Ładowanie…', 'Loading…') + '</p>';
  return API.adminUser(uid).then(function (d) {
    var u = d.user || {}, LS = {}, CS = {}; d.lessons.forEach(function (l) { LS[l.id] = l; }); d.courses.forEach(function (c) { CS[c.id] = c; });
    var prog = d.progress.map(function (p) { return Object.assign({target:'en'}, p); }).concat(d.progress_lang), times = d.times.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
    var totalSec = times.reduce(function (a, x) { return a + (+x.total_sec || 0); }, 0);
    var avgScore = prog.length ? Math.round(prog.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / prog.length) : null;
    var tasks = [], byType = {}, hintTasks = 0, answered = 0, okN = 0;
    times.forEach(function (x) { (x.per_task || []).forEach(function (p) { if (isInfo(p.type) || p.type === 'intro') return; tasks.push(p); var b = byType[p.type] = byType[p.type] || {n:0, ok:0, ans:0, sec:0, h:0};
      b.n++; b.sec += +p.sec || 0; if (p.ok != null) { b.ans++; answered++; if (p.ok) { b.ok++; okN++; } } var hh = p.h && (p.h.rule || p.h.tr || p.h.say); if (hh) { b.h++; hintTasks++; } }); });
    var types = Object.keys(byType).map(function (k) { var b = byType[k]; return {k:k, n:b.n, acc:b.ans ? Math.round(b.ok / b.ans * 100) : null, avg:Math.round(b.sec / b.n), hp:Math.round(b.h / b.n * 100)}; }).sort(function (a, b) { return b.avg - a.avg; });
    var withAcc = types.filter(function (x) { return x.acc != null && x.n >= 2; });
    var best = withAcc.slice().sort(function (a, b) { return b.acc - a.acc; })[0], worst = withAcc.slice().sort(function (a, b) { return a.acc - b.acc; })[0], slow = types[0], hintMost = types.slice().sort(function (a, b) { return b.hp - a.hp; })[0];
    var days = [], now = Date.now(); for (var i = 29; i >= 0; i--) { var dd = new Date(now - i * 86400000).toISOString().slice(0, 10); days.push({d:dd, s:times.filter(function (x) { return (x.created_at || '').slice(0, 10) === dd; }).reduce(function (a, x) { return a + (+x.total_sec || 0); }, 0)}); }
    var maxD = Math.max.apply(null, days.map(function (x) { return x.s; }).concat([60]));
    var hours = [0, 0, 0, 0]; times.forEach(function (x) { var h = new Date(x.created_at).getHours(); hours[h < 6 ? 3 : h < 12 ? 0 : h < 18 ? 1 : 2]++; });
    var hourNames = [L3('ранок', 'rano', 'morning'), L3('день', 'dzień', 'afternoon'), L3('вечір', 'wieczór', 'evening'), L3('ніч', 'noc', 'night')], favH = times.length ? hourNames[hours.indexOf(Math.max.apply(null, hours))] : '—';
    var sess = d.sessions || [], last = [times[0] && times[0].created_at].concat(prog.map(function (p) { return p.retry_at || p.completed_at; }), sess.map(function (x) { return x.updated_at; })).filter(Boolean).sort(function (a, b) { return new Date(a) - new Date(b); }).pop();
    var begun = {}, doneK = {}, openL = {}; prog.forEach(function (p) { begun[p.lesson_id + '|' + p.target] = doneK[p.lesson_id + '|' + p.target] = 1; }); times.forEach(function (x) { begun[x.lesson_id + '|' + (x.target || 'en')] = 1; });
    sess.forEach(function (x) { var k = x.lesson_id + '|' + x.target; begun[k] = 1; if (doneK[k] || x.finished) return; var o = openL[k] = openL[k] || {x:x, n:0, far:0, last:x.updated_at}; o.n++; o.far = Math.max(o.far, x.last_task); if (new Date(x.updated_at) > new Date(o.last)) o.last = x.updated_at; });
    var openA = Object.keys(openL).map(function (k) { return openL[k]; }), hm = function (v) { var q = new Date(v); return fmtDate(v) + ' ' + String(q.getHours()).padStart(2, '0') + ':' + String(q.getMinutes()).padStart(2, '0'); };
    var langs = {}; (d.sessions || []).forEach(function (x) { langs[x.target] = 1; }); prog.forEach(function (p) { langs[p.target] = 1; }); times.forEach(function (x) { langs[x.target || 'en'] = 1; });
    var courseRows = {}; prog.forEach(function (p) { var l = LS[p.lesson_id]; if (!l) return; var key = l.course_id + '|' + p.target, r = courseRows[key] = courseRows[key] || {c:CS[l.course_id], tg:p.target, n:0, sum:0, total:d.lessons.filter(function (x) { return x.course_id === l.course_id; }).length}; r.n++; r.sum += +p.score || 0; });
    function hIc(h) { return h ? (h.rule ? ' 📘' + (h.rule > 1 ? '×' + h.rule : '') : '') + (h.tr ? ' 🌐' : '') + (h.say ? ' 🔊' + (h.say > 1 ? '×' + h.say : '') : '') : ''; }
    function lname(id) { var l = LS[id]; if (!l) return '?'; var c = CS[l.course_id]; return (c ? tr(c, 'title') + ' · ' : '') + l.num + '. ' + tr(l, 'title'); }
    var ins = [];
    if (slow) ins.push(L3('Найдовше думає над', 'Najdłużej myśli nad', 'Spends longest on') + ' <b>' + esc(ttName(slow.k)) + '</b> (' + fmtSec(slow.avg) + ')');
    if (best) ins.push(L3('Найкраще виходить', 'Najlepiej idzie', 'Strongest at') + ' <b>' + esc(ttName(best.k)) + '</b> (' + best.acc + '%)');
    if (worst && worst !== best) ins.push(L3('Найважче дається', 'Najtrudniej idzie', 'Weakest at') + ' <b>' + esc(ttName(worst.k)) + '</b> (' + worst.acc + '%)');
    if (hintMost && hintMost.hp) ins.push(L3('Найчастіше бере підказки в', 'Najczęściej sięga po podpowiedzi w', 'Uses hints most in') + ' <b>' + esc(ttName(hintMost.k)) + '</b> (' + hintMost.hp + '%)');
    ins.push(L3('Найчастіше вчиться', 'Najczęściej uczy się', 'Usually studies in the') + ': <b>' + favH + '</b>');
    body.innerHTML = '<div class="au">' +
      '<button class="btn btn-ghost btn-sm" type="button" id="auBack">← ' + L3('Усі користувачі', 'Wszyscy użytkownicy', 'All users') + '</button>' +
      '<div class="au-head"><span class="ava au-ava">' + esc((u.name || u.email || '?')[0].toUpperCase()) + '</span><div><h3>' + esc(u.name || '—') + '</h3><div class="muted small">' + esc(u.email || '') + ' · ' + esc(u.role || '') + ' · ' + L3('з', 'od', 'since') + ' ' + fmtDate(u.created_at) + ' · ' + L3('остання активність', 'ostatnia aktywność', 'last active') + ': ' + (last ? hm(last) : '—') + (Object.keys(langs).length ? ' · ' + Object.keys(langs).map(function (l) { return FLAG[l]; }).join(' ') : '') + '</div></div></div>' +
      '<div class="stats"><div class="stat"><b>' + prog.length + '</b><span>' + L3('уроків пройдено', 'lekcji ukończonych', 'lessons done') + '</span></div><div class="stat"><b>' + (avgScore == null ? '—' : avgScore + '%') + '</b><span>' + L3('середній бал', 'średni wynik', 'average score') + '</span></div><div class="stat"><b>' + fmtSec(totalSec) + '</b><span>' + L3('час у пройдених уроках', 'czas w ukończonych lekcjach', 'time in finished lessons') + '</span></div><div class="stat"><b>' + Object.keys(begun).length + '</b><span>' + L3('уроків розпочато', 'lekcji rozpoczętych', 'lessons started') + '</span></div></div>' +
      '<div class="stats"><div class="stat"><b>' + (times.length ? fmtSec(Math.round(totalSec / times.length)) : '—') + '</b><span>' + L3('в середньому на урок', 'średnio na lekcję', 'average per lesson') + '</span></div><div class="stat"><b>' + (answered ? Math.round(okN / answered * 100) + '%' : '—') + '</b><span>' + L3('правильних відповідей', 'poprawnych odpowiedzi', 'correct answers') + '</span></div><div class="stat"><b>' + (tasks.length ? Math.round(hintTasks / tasks.length * 100) + '%' : '—') + '</b><span>' + L3('завдань з підказкою', 'zadań z podpowiedzią', 'tasks with a hint') + '</span></div><div class="stat"><b>' + tasks.length + '</b><span>' + L3('завдань розв\'язано', 'zadań rozwiązanych', 'tasks done') + '</span></div></div>' +
      (times.length ? '<div class="box au-ins"><h4>💡 ' + L3('Коротко', 'W skrócie', 'In short') + '</h4><ul>' + ins.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' : '') +
      (openA.length ? '<div class="box"><h4>' + L3('Розпочаті, не завершені', 'Rozpoczęte, nieukończone', 'Started, not finished') + '</h4><div class="au-open">' + openA.map(function (o) { return '<div><b>' + esc(lname(o.x.lesson_id)) + '</b><span>' + L3('екран ', 'ekran ', 'screen ') + Math.min(o.far + 1, o.x.total) + L3(' з ', ' z ', ' of ') + o.x.total + ' · ' + L3('входів: ', 'wejść: ', 'visits: ') + o.n + ' · ' + hm(o.last) + '</span></div>'; }).join('') + '</div></div>' : '') +
      '<div class="box"><h4>' + L3('Час навчання за 30 днів', 'Czas nauki w ostatnich 30 dniach', 'Study time, last 30 days') + '</h4><div class="week au-days">' + days.map(function (x, i) { return '<div title="' + x.d + ': ' + fmtSec(x.s) + '"><i style="height:' + Math.max(2, Math.round(x.s / maxD * 90)) + 'px"' + (i === 29 ? ' class="today"' : '') + '></i>' + (i % 5 === 4 ? x.d.slice(8) : '') + '</div>'; }).join('') + '</div></div>' +
      (types.length ? '<div class="box"><h4>' + L3('Типи завдань', 'Typy zadań', 'Task types') + '</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + L3('Тип', 'Typ', 'Type') + '</th><th>' + L3('Скільки', 'Ile', 'Count') + '</th><th>' + L3('Правильно', 'Poprawnie', 'Correct') + '</th><th>' + L3('Сер. час', 'Śr. czas', 'Avg time') + '</th><th>' + L3('З підказкою', 'Z podpowiedzią', 'With hint') + '</th></tr></thead><tbody>' + types.map(function (x) { return '<tr><td>' + esc(ttName(x.k)) + '</td><td class="num">' + x.n + '</td><td class="num">' + (x.acc == null ? '—' : '<span class="au-acc" style="--p:' + x.acc + '%">' + x.acc + '%</span>') + '</td><td class="num">' + fmtSec(x.avg) + '</td><td class="num">' + x.hp + '%</td></tr>'; }).join('') + '</tbody></table></div></div>' : '') +
      (Object.keys(courseRows).length ? '<div class="box"><h4>' + L3('Курси', 'Kursy', 'Courses') + '</h4><div class="bars">' + Object.keys(courseRows).map(function (k) { var r = courseRows[k]; return '<div class="b"><span>' + esc(r.c ? tr(r.c, 'title') : '?') + ' ' + FLAG[r.tg] + '</span><div class="t"><i style="width:' + Math.round(r.n / Math.max(1, r.total) * 100) + '%"></i></div><b>' + r.n + '/' + r.total + ' · ' + Math.round(r.sum / r.n) + '%</b></div>'; }).join('') + '</div></div>' : '') +
      '<div class="box"><h4>' + L3('Історія завершених спроб', 'Historia ukończonych podejść', 'Finished attempts') + '</h4>' + (times.length ? '<p class="hint">📘 ' + L3('правило', 'zasada', 'rule') + ' · 🌐 ' + L3('переклад питання', 'tłumaczenie pytania', 'question translation') + ' · 🔊 ' + L3('прослуховування', 'odsłuch', 'listening') + '</p><div class="ttimes">' + times.map(function (x) { var per = (x.per_task || []).filter(function (p) { return !isInfo(p.type) && p.type !== 'intro'; }), hn = per.filter(function (p) { return p.h; }).length, dt = new Date(x.created_at);
        return '<details class="tt"><summary><span class="muted small">' + fmtDate(x.created_at) + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0') + '</span><span>' + esc(lname(x.lesson_id)) + '</span><span class="badge">' + FLAG[x.target || 'en'] + '</span><span>' + (x.score != null ? x.score + '%' : '') + '</span><b>' + fmtSec(x.total_sec) + '</b><span class="muted small">' + (hn ? hn + ' ' + L3('з підказкою', 'z podpowiedzią', 'with hint') : '') + '</span></summary><div class="ttper">' + per.map(function (p, k) { return '<div><span>' + (k + 1) + '. ' + esc(ttName(p.type)) + hIc(p.h) + '</span><span>' + (p.ok === true ? '✓' : p.ok === false ? '✗' : '–') + '</span><b>' + fmtSec(p.sec) + '</b></div>'; }).join('') + '</div></details>'; }).join('') + '</div>' : '<p class="muted">' + L3('Ще немає завершених уроків.', 'Brak ukończonych lekcji.', 'No finished lessons yet.') + '</p>') + '</div>' +
      (prog.filter(function (p) { return p.answer; }).length ? '<div class="box"><h4>✍ ' + L3('Письмові відповіді', 'Odpowiedzi pisemne', 'Written answers') + '</h4><div class="ttimes">' + prog.filter(function (p) { return p.answer; }).map(function (p) { return '<details class="tt"><summary><span>' + esc(lname(p.lesson_id)) + '</span><span class="badge">' + FLAG[p.target] + '</span><span class="muted small">' + fmtDate(p.completed_at) + '</span></summary><p class="au-ans">' + esc(p.answer) + '</p></details>'; }).join('') + '</div></div>' : '') +
      '</div>';
    document.getElementById('auBack').onclick = function () { ADM_UID = null; adminTab = 'users'; viewAdmin(); };
  });
}

function adminUsers(body) {
  if (ADM_UID) return adminUser(body, ADM_UID);
  return API.adminData().then(function (d) {
    var rows = d.users.map(function (u) {
      var pr = d.progress.filter(function (p) { return p.user_id === u.id; }), enr = d.enrollments.filter(function (e) { return e.user_id === u.id; }).length;
      var avg = pr.length ? Math.round(pr.reduce(function (a, p) { return a + (+p.score || 0); }, 0) / pr.length) : 0;
      var last = pr.map(function (p) { return p.retry_at || p.completed_at; }).concat((d.sessions || []).filter(function (x) { return x.user_id === u.id; }).map(function (x) { return x.updated_at; })).filter(Boolean).sort(function (a, b) { return new Date(a) - new Date(b); }).pop();
      return '<tr><td><button type="button" class="au-link" data-uid="' + esc(u.id) + '"><b>' + esc(u.name || '—') + '</b> <span class="au-more">📊</span><br><span class="muted small">' + esc(u.email) + '</span></button></td><td><span class="pill' + (u.role === 'admin' ? ' admin' : '') + '">' + esc(u.role) + '</span></td><td>' + fmtDate(u.created_at) + '</td><td class="num">' + enr + '</td><td class="num">' + pr.length + '</td><td class="num">' + (pr.length ? avg + '%' : '—') + '</td><td>' + fmtDate(last) + '</td><td>' +
        (u.id === USER.id ? t('<span class="muted small">це ви</span>') : '<button class="btn btn-ghost btn-sm" type="button" data-role="' + esc(u.id) + '" data-to="' + (u.role === 'admin' ? 'student' : 'admin') + '">' + (u.role === 'admin' ? t('Зробити учнем') : t('Зробити адміном')) + '</button>') + '</td></tr>';
    }).join('');
    body.innerHTML = t('<p class="muted" style="margin-bottom:14px">Усього: ') + d.users.length + t('</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Користувач</th><th>Роль</th><th>Реєстрація</th><th>Курсів</th><th>Уроків</th><th>Сер. бал</th><th>Активність</th><th></th></tr></thead><tbody>') + rows + '</tbody></table></div>';
    body.querySelectorAll('[data-uid]').forEach(function (b) { b.onclick = function () { ADM_UID = b.dataset.uid; adminUser(body, ADM_UID); window.scrollTo(0, 0); }; });
    body.querySelectorAll('[data-role]').forEach(function (b) { b.onclick = function () { API.setRole(b.dataset.role, b.dataset.to).then(function () { toast(t('Роль змінено')); viewAdmin(); }).catch(function (e) { toast(e.message, 'err'); }); }; });
  });
}

function adminCourses(body) {
  return API.listCourses(true).then(function (cs) {
    body.innerHTML = t('<div class="row" style="justify-content:space-between;margin-bottom:14px"><span class="muted">Курсів: ') + cs.length + t('</span><button class="btn btn-red btn-sm" type="button" id="newCourse">+ Новий курс</button></div>') +
      (cs.length ? t('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Курс</th><th>Тип</th><th>Рівень</th><th>Уроків</th><th>Ціна</th><th>Статус</th><th></th></tr></thead><tbody>') + cs.map(function (c) {
        return '<tr><td><b>' + esc(tr(c, 'title')) + '</b></td><td>' + (c.kind === 'series' ? t('Серіал') : t('Фільм')) + '</td><td>' + esc(c.level) + '</td><td class="num">' + c.lessons_count + '</td><td>' + esc(c.price) + '</td><td><span class="pill ' + (c.published ? 'ok' : 'warn') + '">' + (c.published ? t('опубліковано') : t('чернетка')) + '</span></td><td><button class="btn btn-ghost btn-sm" type="button" data-edit="' + esc(c.id) + t('">Редагувати</button></td></tr>');
      }).join('') + '</tbody></table></div>' : t('<div class="empty">Курсів ще немає. <button class="btn btn-ghost btn-sm" type="button" id="importSeed">Додати демо-курс «Гаррі Поттер»</button></div>'));
    document.getElementById('newCourse').onclick = function () { courseEditor(body, null); };
    body.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { courseEditor(body, b.dataset.edit); }; });
    var imp = document.getElementById('importSeed');
    if (imp) imp.onclick = function () {
      imp.disabled = true;
      var c = JSON.parse(JSON.stringify(SEED_COURSES[0]));
      API.saveCourse(c).then(function (saved) { return SEED_HP_LESSONS.reduce(function (p, l) { return p.then(function () { var ll = JSON.parse(JSON.stringify(l)); ll.course_id = saved.id; return API.saveLesson(ll); }); }, Promise.resolve()); })
        .then(function () { toast(t('Демо-курс додано')); viewAdmin(); }).catch(function (e) { toast(e.message, 'err'); imp.disabled = false; });
    };
  });
}

function posterResize(file) {
  return new Promise(function (res, rej) { var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () { var W = 900, sc = Math.min(1, W / img.width), cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); cv.toBlob(function (b) { b ? res(b) : rej(new Error('resize failed')); }, 'image/jpeg', 0.86); };
    img.onerror = function () { rej(new Error('bad image')); }; img.src = u; });
}
function courseEditor(body, id) {
  var p = id ? Promise.all([API.getCourse(id), (API.listLessonsFull || API.listLessons)(id)]) : Promise.resolve([{title:'', kind:'film', level:'A2', price:'49 zł', poster:'p1', published:false, description:'', slug:''}, []]);
  return p.then(function (r) {
    var c = r[0], ls = r[1];
    body.innerHTML = t('<div style="display:grid;gap:18px"><button class="btn btn-ghost btn-sm" type="button" id="back" style="justify-self:start">← Усі курси</button>') +
      '<form class="panel form" id="cForm" novalidate><h3>' + (id ? t('Редагування курсу') : t('Новий курс')) + '</h3>' +
      t('<label class="fl" for="cTitle">Назва<input class="inp-s" id="cTitle" value="') + esc(c.title) + '" required></label>' +
      '<label class="fl" for="cTitlePl">🇵🇱 Tytuł po polsku<input class="inp-s" id="cTitlePl" value="' + esc(c.title_pl) + '"></label>' +
      t('<div class="grid3"><label class="fl" for="cKind">Тип<select class="inp-s" id="cKind"><option value="film"') + (c.kind !== 'series' ? ' selected' : '') + t('>Фільм</option><option value="series"') + (c.kind === 'series' ? ' selected' : '') + t('>Серіал</option></select></label>') +
      t('<label class="fl" for="cLevel">Рівень<input class="inp-s" id="cLevel" value="') + esc(c.level) + t('"></label><label class="fl" for="cPrice">Ціна<input class="inp-s" id="cPrice" value="') + esc(c.price) + '"></label></div>' +
      t('<div class="grid2"><label class="fl" for="cPoster">Колір постера<select class="inp-s" id="cPoster">') + POSTER_CLASSES.map(function (pc, i) { return '<option value="' + pc + '"' + (c.poster === pc ? ' selected' : '') + '>' + [t('Фіолетовий'),t('Бордовий'),t('Синій'),t('Зелений'),t('Червоний'),t('Золотий'),t('Індиго'),t('Рожевий')][i] + '</option>'; }).join('') + '</select></label>' +
      t('<label class="fl" for="cPub">Статус<select class="inp-s" id="cPub"><option value="1"') + (c.published ? ' selected' : '') + t('>Опубліковано</option><option value="0"') + (!c.published ? ' selected' : '') + t('>Чернетка</option></select></label></div>') +
      t('<label class="fl" for="cDesc">Опис<textarea class="inp-s" id="cDesc">') + esc(c.description) + '</textarea></label>' +
      '<label class="fl" for="cDescPl">🇵🇱 Opis po polsku<textarea class="inp-s" id="cDescPl">' + esc(c.description_pl) + '</textarea></label>' +
      (id ? '<div class="posterup"><div class="pu-prev">' + posterHtml(c) + '</div><div><b>🖼 ' + tx({uk:'Власний постер', pl:'Własny plakat', en:'Custom poster'}) + '</b><p class="muted small">' + tx({uk:'JPG / PNG / WebP, найкраще вертикальний 2:3 (напр. 1024×1536). Автоматично зменшується до 900 px.', pl:'JPG / PNG / WebP, najlepiej pionowy 2:3 (np. 1024×1536). Automatycznie zmniejszany do 900 px.', en:'JPG / PNG / WebP, ideally portrait 2:3 (e.g. 1024×1536). Auto-resized to 900 px.'}) + '</p><input type="file" id="cPosterFile" accept="image/jpeg,image/png,image/webp" hidden><div class="row" style="gap:8px"><button class="btn btn-ghost btn-sm" type="button" id="cPosterUp">⬆ ' + tx({uk:'Завантажити', pl:'Wgraj', en:'Upload'}) + '</button>' + (c.poster_url ? '<button class="btn btn-danger btn-sm" type="button" id="cPosterDel">' + tx({uk:'Прибрати', pl:'Usuń', en:'Remove'}) + '</button>' : '') + '</div><div class="msg" id="cPosterMsg"></div></div></div>' : '') +
      t('<div class="row"><button class="btn btn-red" type="submit">Зберегти курс</button>') + (id ? t('<button class="btn btn-danger btn-sm" type="button" id="delC">Видалити курс</button>') : '') + '</div><div class="msg" id="cMsg"></div></form>' +
      (id && c.slug === 'harry-potter-1' ? '<div class="panel" style="display:grid;gap:10px;border-color:var(--highlight)"><h3>' + t('Повний курс: 16 уроків B1–B2') + '</h3><p class="muted small">' + t('Замінить поточні уроки цього курсу на нову програму (130 інтерактивних завдань з ілюстраціями).') + '</p><div class="row"><button class="btn btn-red btn-sm" type="button" id="importHP">' + t('Завантажити 16 уроків') + '</button><span class="small muted" id="importMsg"></span></div></div>' : '') +
      (id ? t('<div class="panel" style="display:grid;gap:14px"><div class="row" style="justify-content:space-between"><h3>Уроки (') + ls.length + t(')</h3><button class="btn btn-red btn-sm" type="button" id="newL">+ Новий урок</button></div>') +
        (ls.length ? '<ul class="lessons" style="margin:0">' + ls.map(function (l) { return '<li><span class="lnum">' + String(l.num).padStart(2, '0') + '</span><span class="ltitle">' + esc(tr(l, 'title')) + '<small>' + esc(l.grammar) + ' · ' + (l.tasks || []).length + t(' завдань</small></span><button class="btn btn-ghost btn-sm" type="button" data-l="') + esc(l.id) + t('">Редагувати</button></li>'); }).join('') + '</ul>' : t('<div class="empty">Додай перший урок.</div>')) + '</div>' : t('<p class="muted">Після збереження курсу можна буде додавати уроки.</p>')) + '</div>';
    document.getElementById('back').onclick = function () { viewAdmin(); };
    if (id && API.sb) { var stdHost = document.createElement('div'); var form = document.getElementById('cForm'); form.parentNode.insertBefore(stdHost, form.nextSibling); stdImportPanel(stdHost, ls.map(function (l) { return l.id; })); }
    var pfi = document.getElementById('cPosterFile'), pup = document.getElementById('cPosterUp'), pdel = document.getElementById('cPosterDel');
    if (pup) pup.onclick = function () { pfi.click(); };
    if (pfi) pfi.onchange = function () { var f = pfi.files[0], pm = document.getElementById('cPosterMsg'); if (!f) return; if (!API.sb) { pm.className = 'msg err'; pm.textContent = 'Supabase only'; return; }
      pm.className = 'msg'; pm.textContent = tx({uk:'Завантаження…', pl:'Wgrywanie…', en:'Uploading…'});
      posterResize(f).then(function (blob) { var path = (c.slug || id) + '-' + Date.now() + '.jpg';
        return API.sb.storage.from('posters').upload(path, blob, {contentType:'image/jpeg', upsert:true}).then(function (r) { if (r.error) throw new Error(r.error.message);
          var url = API.sb.storage.from('posters').getPublicUrl(path).data.publicUrl, old = c.poster_url;
          return API.sb.from('courses').update({poster_url:url}).eq('id', id).then(function (u) { if (u.error) throw new Error(u.error.message);
            if (old && old.indexOf('/posters/') > -1) API.sb.storage.from('posters').remove([old.split('/posters/').pop()]).then(function () {});
            API.clearCache && API.clearCache(); toast(tx({uk:'Постер оновлено', pl:'Plakat zaktualizowany', en:'Poster updated'})); courseEditor(body, id); }); }); })
        .catch(function (e) { pm.className = 'msg err'; pm.textContent = e.message; }); };
    if (pdel) pdel.onclick = function () { var old = c.poster_url; API.sb.from('courses').update({poster_url:null}).eq('id', id).then(function () { if (old && old.indexOf('/posters/') > -1) API.sb.storage.from('posters').remove([old.split('/posters/').pop()]).then(function () {}); API.clearCache && API.clearCache(); courseEditor(body, id); }); };
    document.getElementById('cForm').onsubmit = function (e) {
      e.preventDefault();
      var title = document.getElementById('cTitle').value.trim(), msg = document.getElementById('cMsg');
      if (!title) { msg.className = 'msg err'; msg.textContent = t('Вкажи назву курсу.'); return; }
      var nc = {id:id || undefined, title:title, slug:c.slug || title.toLowerCase().replace(/[^a-z0-9а-яіїєґ]+/gi, '-').slice(0, 60), kind:document.getElementById('cKind').value, level:document.getElementById('cLevel').value, price:document.getElementById('cPrice').value, poster:document.getElementById('cPoster').value, published:document.getElementById('cPub').value === '1', description:document.getElementById('cDesc').value, title_pl:document.getElementById('cTitlePl').value.trim(), description_pl:document.getElementById('cDescPl').value};
      API.saveCourse(nc).then(function (s) { toast(t('Курс збережено')); courseEditor(body, s.id || id); }).catch(function (err) { msg.className = 'msg err'; msg.textContent = err.message; });
    };
    var dc = document.getElementById('delC');
    if (dc) dc.onclick = function () { if (!dc.dataset.c) { dc.dataset.c = 1; dc.textContent = t('Видалити разом з уроками? Натисни ще раз'); return; } API.deleteCourse(id).then(function () { toast(t('Курс видалено')); viewAdmin(); }); };
    var ih = document.getElementById('importHP');
    if (ih) ih.onclick = function () {
      if (!ih.dataset.c) { ih.dataset.c = 1; ih.textContent = t('Точно? Натисни ще раз'); return; }
      ih.disabled = true; var msg = document.getElementById('importMsg'); msg.textContent = t('Завантаження…');
      fetch('content/hp1.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (data) {
        var byNum = {}; ls.forEach(function (l) { byNum[l.num] = l; });
        var keep = {}; data.forEach(function (d) { keep[d.num] = 1; });
        var ops = data.map(function (d) { var row = {course_id:id, num:d.num, title:d.title, title_pl:d.title_pl, title_en:d.title_en || null, scene_en:d.scene_en || null, grammar:d.grammar, scene:d.scene, scene_pl:d.scene_pl, variants:d.variants || null, tasks:d.tasks}; if (byNum[d.num]) row.id = byNum[d.num].id; return row; });
        var extra = ls.filter(function (l) { return !keep[l.num]; });
        return ops.reduce(function (p, row, i) { return p.then(function () { msg.textContent = (i + 1) + ' / ' + ops.length; return API.saveLesson(row); }); }, Promise.resolve())
          .then(function () { return Promise.all(extra.map(function (l) { return API.deleteLesson(l.id); })); })
          .then(function () { var cc = Object.assign({}, c, {level:'B1–B2'}); delete cc.lessons_count; return API.saveCourse(cc); });
      }).then(function () { toast(t('Готово! 16 уроків завантажено.')); courseEditor(body, id); }).catch(function (e) { ih.disabled = false; msg.textContent = ''; toast(e.message, 'err'); });
    };
    var nl = document.getElementById('newL');
    if (nl) nl.onclick = function () { lessonEditor(body, id, null, ls.length + 1); };
    body.querySelectorAll('[data-l]').forEach(function (b) { b.onclick = function () { lessonEditor(body, id, b.dataset.l); }; });
  });
}

function lessonEditor(body, courseId, lessonId, nextNum, focus) {
  var p = lessonId ? API.getLesson(lessonId) : Promise.resolve({course_id:courseId, num:nextNum, title:'', grammar:'', scene:'', tasks:[]});
  return p.then(function (l) {
    var V = JSON.parse(JSON.stringify(l.variants || {}));
    var sets = {en:JSON.parse(JSON.stringify(l.tasks || [])), pl:V.pl || [], uk:V.uk || []}, VER = focus && sets[focus.ver] ? focus.ver : 'en', tasks = sets[VER];
    var VNAME = {en:'🇬🇧 EN (' + tx({uk:'основна', pl:'główna', en:'base'}) + ')', pl:'🇵🇱 PL', uk:'🇺🇦 UA'};
    function tipKeys() { return VER === 'en' ? ['tip', 'tip_uk', 'tip_pl'] : ['tip_en', 'tip_uk', 'tip_pl']; }
    function qtKeys() { return LANGS.filter(function (x) { return x !== VER; }).map(function (x) { return 'qt_' + x; }); }
    var BASE = ['type', 'img', 'q', 'options', 'answer', 'say'];
    function handled() { return BASE.concat(tipKeys(), qtKeys()); }
    function extraOf(tk) { var o = {}, h = handled(); Object.keys(tk).forEach(function (k) { if (h.indexOf(k) < 0) o[k] = tk[k]; }); return Object.keys(o).length ? JSON.stringify(o, null, 1) : ''; }
    var LBL = {tip:'💡 EN', tip_en:'💡 EN', tip_uk:'💡 UA', tip_pl:'💡 PL', qt_en:'🌐 EN', qt_uk:'🌐 UA', qt_pl:'🌐 PL'};
    function taskHtml(tk, i) {
      return '<div class="task-edit" data-i="' + i + t('"><div class="row" style="justify-content:space-between"><b>Завдання ') + (i + 1) + '</b><button class="btn btn-danger btn-sm" type="button" data-del="' + i + t('">Видалити</button></div>') +
        t('<div class="grid2"><label class="fl">Тип<select class="inp-s" data-f="type">') + Object.keys(TASK_TYPES).map(function (k) { return '<option value="' + k + '"' + (tk.type === k ? ' selected' : '') + '>' + TASK_TYPES[k] + '</option>'; }).join('') + '</select></label>' +
        '<label class="fl">' + t('Ілюстрація') + '<select class="inp-s" data-f="img"><option value="">—</option>' + ILLU_KEYS.map(function (k) { return '<option' + (tk.img === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label></div>' +
        t('<label class="fl">Питання / речення (пропуск позначай ____)<input class="inp-s" data-f="q" value="') + esc(tk.q) + '"></label>' +
        t('<div class="grid2"><label class="fl">Варіанти через « / »<input class="inp-s" data-f="options" value="') + esc((tk.options || []).join(' / ')) + '"></label>' +
        t('<label class="fl">Номер правильного варіанта (1, 2, 3…)<input class="inp-s" data-f="answer" type="number" min="1" value="') + ((+tk.answer || 0) + 1) + '"></label></div>' +
        t('<label class="fl">Фраза для озвучення (необов\'язково)<input class="inp-s" data-f="say" value="') + esc(tk.say) + '"></label>' +
        '<details class="vx"><summary>' + tx({uk:'Підказки й переклади', pl:'Wskazówki i tłumaczenia', en:'Hints & translations'}) + '</summary>' +
        '<div class="grid3">' + tipKeys().map(function (k) { return '<label class="fl">' + LBL[k] + ' ' + tx({uk:'пояснення', pl:'wyjaśnienie', en:'explanation'}) + '<textarea class="inp-s" rows="2" data-f="' + k + '">' + esc(tk[k] || '') + '</textarea></label>'; }).join('') + '</div>' +
        '<div class="grid2">' + qtKeys().map(function (k) { return '<label class="fl">' + LBL[k] + ' ' + tx({uk:'переклад питання', pl:'tłumaczenie pytania', en:'question translation'}) + '<input class="inp-s" data-f="' + k + '" value="' + esc(tk[k] || '') + '"></label>'; }).join('') + '</div>' +
        '<label class="fl">' + tx({uk:'Інші поля (JSON: options_uk, q_pl…)', pl:'Inne pola (JSON: options_uk, q_pl…)', en:'Other fields (JSON: options_uk, q_pl…)'}) + '<textarea class="inp-s mono" rows="3" data-x="1">' + esc(extraOf(tk)) + '</textarea></label></details></div>';
    }
    function collect() {
      var err = null;
      body.querySelectorAll('.task-edit').forEach(function (el) {
        var i = +el.dataset.i, tk = tasks[i], keep = {};
        handled().forEach(function (k) { delete tk[k]; });
        el.querySelectorAll('[data-f]').forEach(function (f) { var k = f.dataset.f, v = f.value; if (k === 'options') tk.options = v.split('/').map(function (x) { return x.trim(); }).filter(Boolean); else if (k === 'answer') tk.answer = Math.max(0, (parseInt(v, 10) || 1) - 1); else if (v.trim() || k === 'q' || k === 'type') tk[k] = k === 'q' || k === 'type' ? v : v.trim(); });
        var x = el.querySelector('[data-x]'); if (x) {
          Object.keys(tk).forEach(function (k) { if (handled().indexOf(k) < 0) delete tk[k]; });
          if (x.value.trim()) { try { var o = JSON.parse(x.value); Object.keys(o).forEach(function (k) { tk[k] = o[k]; }); } catch (e) { err = tx({uk:'Помилка JSON у завданні ', pl:'Błąd JSON w zadaniu ', en:'JSON error in task '}) + (i + 1); } }
        }
      });
      return err;
    }
    function render() {
      body.innerHTML = t('<div style="display:grid;gap:18px"><button class="btn btn-ghost btn-sm" type="button" id="backC" style="justify-self:start">← До курсу</button>') +
        '<form class="panel form" id="lForm" novalidate><h3>' + (lessonId ? t('Редагування уроку') : t('Новий урок')) + '</h3>' +
        t('<div class="grid3"><label class="fl" for="lNum">Номер<input class="inp-s" id="lNum" type="number" min="1" value="') + esc(l.num) + t('"></label><label class="fl" for="lTitle" style="grid-column:span 2">Назва уроку<input class="inp-s" id="lTitle" value="') + esc(l.title) + '"></label></div>' +
        t('<div class="grid2"><label class="fl" for="lGr">Граматика / тема<input class="inp-s" id="lGr" value="') + esc(l.grammar) + t('"></label><label class="fl" for="lScene">Сцена (опис своїми словами)<input class="inp-s" id="lScene" value="') + esc(l.scene) + '"></label></div>' +
        '<div class="grid2"><label class="fl" for="lTitlePl">🇵🇱 Tytuł lekcji po polsku<input class="inp-s" id="lTitlePl" value="' + esc(l.title_pl) + '"></label><label class="fl" for="lScenePl">🇵🇱 Scena po polsku<input class="inp-s" id="lScenePl" value="' + esc(l.scene_pl) + '"></label></div>' +
        '<div class="grid2"><label class="fl" for="lTitleEn">🇬🇧 Lesson title in English<input class="inp-s" id="lTitleEn" value="' + esc(l.title_en || '') + '"></label><label class="fl" for="lSceneEn">🇬🇧 Scene in English<input class="inp-s" id="lSceneEn" value="' + esc(l.scene_en || '') + '"></label></div>' +
        '<h3 style="margin-top:8px">' + tx({uk:'Мова навчання цієї версії', pl:'Język nauki tej wersji', en:'Target language of this version'}) + '</h3>' +
        '<div class="vtabs">' + LANGS.map(function (x) { return '<button type="button" class="vtab' + (x === VER ? ' on' : '') + '" data-ver="' + x + '">' + VNAME[x] + ' <span class="muted small">' + sets[x].length + '</span></button>'; }).join('') + '</div>' +
        (VER !== 'en' ? '<div class="grid3">' + LANGS.map(function (sp) { return '<label class="fl">📘 ' + FLAG[sp] + ' ' + tx({uk:'тема граматики', pl:'temat gramatyki', en:'grammar label'}) + '<input class="inp-s" data-g="' + sp + '" value="' + esc(V[VER + '_grammar_' + sp] || '') + '"></label>'; }).join('') + '</div>' : '') +
        (VER !== 'en' && !tasks.length ? '<div class="empty small">' + tx({uk:'Цієї версії ще немає. Учні бачать урок як «скоро».', pl:'Tej wersji jeszcze nie ma. Uczniowie widzą lekcję jako „wkrótce”.', en:'No version yet. Students see this lesson as “coming soon”.'}) + ' <button class="btn btn-ghost btn-sm" type="button" id="copyEn">' + tx({uk:'Скопіювати структуру з EN', pl:'Skopiuj strukturę z EN', en:'Copy structure from EN'}) + '</button></div>' : '') +
        t('<h3 style="margin-top:8px">Завдання (') + tasks.length + ')</h3>' + tasks.map(taskHtml).join('') +
        t('<button class="btn btn-ghost btn-sm" type="button" id="addT" style="justify-self:start">+ Додати завдання</button>') +
        t('<div class="row"><button class="btn btn-red" type="submit">Зберегти урок</button>') + (lessonId ? '<a class="btn btn-ghost btn-sm" href="#/lesson/' + esc(lessonId) + t('">Переглянути як учень</a><button class="btn btn-danger btn-sm" type="button" id="delL">Видалити урок</button>') : '') + '</div><div class="msg" id="lMsg"></div></form></div>';
      function grabG() { body.querySelectorAll('[data-g]').forEach(function (g) { var k = VER + '_grammar_' + g.dataset.g; if (g.value.trim()) V[k] = g.value.trim(); else delete V[k]; }); }
      document.getElementById('backC').onclick = function () { if (focus) { adminTab = 'check'; location.hash = '#/admin'; } else courseEditor(body, courseId); };
      body.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { var e = collect(); if (e) { toast(e, 'err'); return; } grabG(); VER = b.dataset.ver; tasks = sets[VER]; render(); }; });
      var ce = document.getElementById('copyEn'); if (ce) ce.onclick = function () { sets[VER] = sets.en.map(function (x) { return {type:x.type, img:x.img, q:'', options:[], answer:x.answer || 0}; }).map(function (x) { if (!x.img) delete x.img; return x; }); tasks = sets[VER]; render(); };
      document.getElementById('addT').onclick = function () { collect(); tasks.push({type:'quiz', q:'', options:[], answer:0}); render(); };
      body.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { collect(); tasks.splice(+b.dataset.del, 1); render(); }; });
      document.getElementById('lForm').onsubmit = function (e) {
        e.preventDefault(); var msg = document.getElementById('lMsg'), ce2 = collect(); grabG();
        if (ce2) { msg.className = 'msg err'; msg.textContent = ce2; return; }
        var title = document.getElementById('lTitle').value.trim();
        if (!title) { msg.className = 'msg err'; msg.textContent = t('Вкажи назву уроку.'); return; }
        var bad = []; LANGS.forEach(function (x) { var n = sets[x].filter(function (tk) { return !String(tk.q || '').trim(); }).length; if (n) bad.push(FLAG[x] + ': ' + n); });
        if (bad.length) { msg.className = 'msg err'; msg.textContent = tx({uk:'Порожні питання — ', pl:'Puste pytania — ', en:'Empty questions — '}) + bad.join(', '); return; }
        V.pl = sets.pl; V.uk = sets.uk; if (!V.pl.length) delete V.pl; if (!V.uk.length) delete V.uk;
        var nl = {id:lessonId || undefined, course_id:courseId, num:parseInt(document.getElementById('lNum').value, 10) || 1, title:title, grammar:document.getElementById('lGr').value, scene:document.getElementById('lScene').value, title_pl:document.getElementById('lTitlePl').value.trim(), scene_pl:document.getElementById('lScenePl').value.trim(), title_en:document.getElementById('lTitleEn').value.trim() || null, scene_en:document.getElementById('lSceneEn').value.trim() || null, tasks:sets.en, variants:V};
        if (l.variants === undefined && !V.pl && !V.uk) delete nl.variants;
        API.saveLesson(nl).then(function () { toast(t('Урок збережено')); API.clearCache && API.clearCache(); if (focus) { adminTab = 'check'; if (location.hash === '#/admin') route(); else location.hash = '#/admin'; } else courseEditor(body, courseId); }).catch(function (err) { msg.className = 'msg err'; msg.textContent = err.message; });
      };
      var dl = document.getElementById('delL');
      if (dl) dl.onclick = function () { if (!dl.dataset.c) { dl.dataset.c = 1; dl.textContent = t('Точно видалити? Натисни ще раз'); return; } API.deleteLesson(lessonId).then(function () { toast(t('Урок видалено')); courseEditor(body, courseId); }); };
    }
    render();
    if (focus && focus.idx != null) {
      var fe = body.querySelector('.task-edit[data-i="' + focus.idx + '"]');
      if (fe) { fe.classList.add('task-hl'); var dd = fe.querySelector('details'); if (dd) dd.open = true;
        var fld = /opcj|option|варіант/i.test(focus.msg || '') ? fe.querySelector('[data-f="options"]') : /pytani|question|питанн/i.test(focus.msg || '') ? fe.querySelector('[data-f="q"]') : null;
        if (fld) fld.classList.add('fld-hl');
        if (focus.msg) fe.insertAdjacentHTML('afterbegin', '<div class="task-hl-msg">⚠ ' + esc(focus.msg) + '</div>');
        setTimeout(function () { fe.scrollIntoView({behavior:'smooth', block:'center'}); if (fld) fld.focus(); }, 80); }
    }
  });
}
function viewAdminEdit(lessonId, ver, idx) {
  if (!requireUser() || USER.role !== 'admin') return viewAdmin();
  $app.innerHTML = '<div class="page"><div class="sec-head"><a href="#/admin" class="muted small">← ' + L3('Адмін-панель', 'Panel admina', 'Admin panel') + '</a></div><div id="adminBody"><p class="muted">…</p></div></div>';
  var body = document.getElementById('adminBody'), m = ''; try { m = decodeURIComponent((location.hash.split('?m=')[1] || '')); } catch (e) {}
  return API.getLesson(lessonId).then(function (l) { if (!l) { body.innerHTML = '<div class="empty">—</div>'; return; }
    return lessonEditor(body, l.course_id, lessonId, null, {ver:ver || 'en', idx:idx === '' || idx == null ? null : +idx, msg:m}); });
}

function adminKeys(body) {
  return Promise.all([API.adminData(), API.listCourses(true)]).then(function (r) {
    var d = r[0], cs = r[1], cname = {}, uname = {};
    cs.forEach(function (c) { cname[c.id] = c.title; }); d.users.forEach(function (u) { uname[u.id] = u.email; });
    var keys = d.keys.slice().sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); });
    body.innerHTML = t('<form class="panel form" id="kForm" novalidate style="margin-bottom:18px"><h3>Згенерувати ключі</h3><div class="grid3"><label class="fl" for="kCourse">Курс<select class="inp-s" id="kCourse"><option value="">Усі курси (підписка)</option>') + cs.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(tr(c, 'title')) + '</option>'; }).join('') + '</select></label>' +
      t('<label class="fl" for="kN">Кількість<input class="inp-s" id="kN" type="number" min="1" max="100" value="5"></label><div style="align-self:end"><button class="btn btn-red" type="submit">Створити</button></div></div><div id="kNew"></div></form>') +
      t('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ключ</th><th>Курс</th><th>Створено</th><th>Статус</th><th></th></tr></thead><tbody>') + keys.map(function (k) {
        return '<tr><td style="font-family:var(--f-mono)">' + esc(k.code) + '</td><td>' + esc(k.course_id ? (cname[k.course_id] || '—') : t('Усі курси')) + '</td><td>' + fmtDate(k.created_at) + '</td><td>' + (k.activated_by ? t('<span class="pill ok">активовано</span><br><span class="muted small">') + esc(uname[k.activated_by] || '') + ', ' + fmtDate(k.activated_at) + '</span>' : t('<span class="pill warn">вільний</span>')) + '</td><td>' + (k.activated_by ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-copy="' + esc(k.code) + t('">Копіювати</button> <button class="btn btn-danger btn-sm" type="button" data-kdel="') + esc(k.code) + t('">Видалити</button>')) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    document.getElementById('kForm').onsubmit = function (e) {
      e.preventDefault();
      var n = Math.min(100, Math.max(1, parseInt(document.getElementById('kN').value, 10) || 1));
      API.createKeys(document.getElementById('kCourse').value, n).then(function (ks) { toast(t('Створено ключів: ') + ks.length); viewAdmin().then(function () { var box = document.getElementById('kNew'); if (box) box.innerHTML = t('<p class="muted small" style="margin-top:10px">Нові ключі:</p><pre style="font-family:var(--f-mono);color:var(--neon);white-space:pre-wrap;user-select:all">') + ks.map(function (k) { return esc(k.code); }).join('\n') + '</pre>'; }); }).catch(function (err) { toast(err.message, 'err'); });
    };
    body.querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function () { var c = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { toast(t('Скопійовано: ') + c); }).catch(function () { toast(t('Ключ: ') + c); }); }; });
    body.querySelectorAll('[data-kdel]').forEach(function (b) { b.onclick = function () { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = t('Точно?'); return; } API.deleteKey(b.dataset.kdel).then(function () { toast(t('Ключ видалено')); viewAdmin(); }); }; });
  });
}


var PICK_RULES = [
  ['.logo-mark,.logo-mark span', ['logo-bg','logo-inner','logo-text']], ['.ava', ['avatar-bg','avatar-text']], ['.tgl.on', ['toggle-bg','toggle-text','toggle-border']],
  ['.btn-red', ['btn-bg','btn-text']], ['.btn-ghost', ['btn2-text','btn2-border','btn2-hover']],
  ['.navlinks a[href="#/admin"]', ['nav-admin']], ['.navlinks a', ['nav-link','nav-link-hover']],
  ['.hero h1 .w:nth-child(1)', ['hero-1']], ['.hero h1 .w:nth-child(2)', ['hero-2']], ['.hero h1 .w:nth-child(3)', ['hero-3']],
  ['.eyebrow', ['eyebrow','eyebrow-dot']], ['.price.best .ribbon', ['highlight']], ['.badge.hot', ['badge-level']],
  ['.bar', ['progress-1','progress-2']], ['.progressbar', ['progress-1','progress-2']], ['.week', ['chart-bar']], ['.bars', ['progress-1','progress-2']],
  ['.toast.ok,.msg.ok,.tfb.ok,.pill.ok,.score', ['success']], ['.toast.err,.msg.err,.tfb.err', ['error']],
  ['input,textarea,select', ['input-bg','input-border','text']], ['footer', ['footer-text','divider']],
  ['h1,h2,h3,h4', ['heading']], ['a', ['link']], ['.hint,.hero-sub,.lnum,.dim-t', ['text-3']],
  ['.lead,.muted,.step p,.price p,.film-meta,.ltitle small,.stat span,label,details p', ['text-2']],
  ['.box,.stat,.lessons li,.payopt,.topt,.tscene,.dside', ['panel-bg','text']],
  ['.panel,.step,.price,.rev,details,.tcard,.dash,.tstep', ['card-bg','border','text']],
  ['nav.top', ['nav-bg','divider']]
];
function pickTokens(el) {
  var out = [];
  for (var n = el; n && n.nodeType === 1 && out.length < 4; n = n.parentElement) {
    for (var i = 0; i < PICK_RULES.length; i++) { try { if (n.matches(PICK_RULES[i][0])) { PICK_RULES[i][1].forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); break; } } catch (e) {} }
  }
  ['text','page-bg'].forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
  return out.slice(0, 5);
}
function tokenLabel(k) { for (var i = 0; i < THEME_TOKENS.length; i++) if (THEME_TOKENS[i][0] === k) return t(THEME_TOKENS[i][1]); return k; }

function adminLook(body) {
  var saved = parseCustomTheme(SETTINGS.theme_custom);
  var work = JSON.parse(JSON.stringify(saved));
  var presets = [];
  try { presets = JSON.parse(SETTINGS.theme_presets || '[]'); } catch (e) {}
  while (presets.length < 3) presets.push(null);
  var mode = THEME, device = 'desk', ifr, open = {}, picking = false, picked = [];
  function hex(c) { var m = String(c).match(/\d+(\.\d+)?/g); if (!m || /^#/.test(c)) return c; return '#' + m.slice(0, 3).map(function (x) { return ('0' + (+x).toString(16)).slice(-2); }).join(''); }
  function effective(k) {
    if (work[mode] && work[mode][k]) return work[mode][k];
    try { var d = ifr.contentDocument.documentElement; return hex(getComputedStyle(d).getPropertyValue('--' + k).trim() || '#000000'); } catch (e) { return '#000000'; }
  }
  function pushPreview() {
    if (!ifr || !ifr.contentDocument) return;
    var d = ifr.contentDocument, st = d.getElementById('previewTheme');
    if (!st) { st = d.createElement('style'); st.id = 'previewTheme'; d.head.appendChild(st); }
    st.textContent = themeCss(work).replace(/:root/g, 'html:root');
    d.documentElement.setAttribute('data-theme', mode);
    ['display','body'].forEach(function (f) { var n = work.fonts[f]; if (n && !d.querySelector('link[data-font="' + n + '"]')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.dataset.font = n; l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(n).replace(/%20/g, '+') + ':wght@400;600;700&display=swap'; d.head.appendChild(l); } });
  }
  function refreshSwatches() { body.querySelectorAll('[data-k]').forEach(function (i) { var v = effective(i.dataset.k); if (i.type === 'color') i.value = v; else i.value = v; }); body.querySelectorAll('[data-reset]').forEach(function (r) { r.hidden = !(work[mode] && work[mode][r.dataset.reset]); }); }
  function swRow(tk) { var k = tk[0]; return '<div class="sw"><input type="color" id="c_' + k + '" data-k="' + k + '" aria-label="' + esc(t(tk[1])) + '"><label for="c_' + k + '">' + t(tk[1]) + '</label><input class="inp-s hex" data-k="' + k + '" data-hexin="1" maxlength="7" aria-label="HEX"><button class="tgl" type="button" data-reset="' + k + '" title="' + t('Скинути') + '" hidden>↺</button></div>'; }
  function presetHtml() {
    return '<div class="presets">' + presets.map(function (p, i) {
      return '<div class="preset"><input class="inp-s" data-pname="' + i + '" value="' + esc(p ? p.name : t('Шаблон') + ' ' + (i + 1)) + '" aria-label="name">' +
        '<div class="row" style="gap:6px"><button class="btn btn-ghost btn-sm" type="button" data-psave="' + i + '">' + t('Зберегти сюди') + '</button>' +
        (p ? '<button class="btn btn-ghost btn-sm" type="button" data-pload="' + i + '">' + t('Завантажити') + '</button>' : '<span class="muted small">' + t('порожній') + '</span>') + '</div></div>';
    }).join('') + '</div>';
  }
  function render() {
    body.innerHTML = '<div class="look"><div class="look-side panel">' +
      '<div class="row" style="justify-content:space-between"><h3>' + t('Кольори') + '</h3><div class="row" style="gap:6px"><button class="tgl' + (mode === 'dark' ? ' on' : '') + '" type="button" data-m="dark">☾ ' + t('Темна') + '</button><button class="tgl' + (mode === 'light' ? ' on' : '') + '" type="button" data-m="light">☀ ' + t('Світла') + '</button></div></div>' +
      '<div class="row" style="justify-content:space-between;margin:6px 0 10px"><b class="small">' + L3('Вигляд сайту (лише для адміна)', 'Wygląd strony (tylko admin)', 'Site look (admin only)') + '</b>' + uiSwitchHtml() + '</div>' +
      '<p class="muted small">' + t('Кожен елемент має власний колір. ↺ повертає стандартний.') + '</p>' +
      '<div class="picked" id="picked"' + (picked.length ? '' : ' hidden') + '><span class="small muted">' + t('Вибраний елемент') + ':</span>' + picked.map(function (k) { return '<button class="tgl" type="button" data-jump="' + k + '">' + tokenLabel(k) + '</button>'; }).join('') + '</div>' +
      THEME_GROUPS.map(function (g, gi) { return '<details class="grp"' + (open[gi] || gi === 0 ? ' open' : '') + ' data-g="' + gi + '"><summary>' + t(g[0]) + '</summary><div class="swatches">' + g[1].map(swRow).join('') + '</div></details>'; }).join('') +
      '<details class="grp" data-g="f"' + (open.f ? ' open' : '') + '><summary>' + t('Шрифти') + '</summary><div class="grid2" style="padding-top:8px">' +
      '<label class="fl" for="fDisp">' + t('Заголовки') + '<select class="inp-s" id="fDisp">' + FONT_CHOICES.display.map(function (f) { return '<option' + ((work.fonts.display || 'Dela Gothic One') === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>' +
      '<label class="fl" for="fBody">' + t('Основний текст') + '<select class="inp-s" id="fBody">' + FONT_CHOICES.body.map(function (f) { return '<option' + ((work.fonts.body || 'Onest') === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label></div></details>' +
      '<div class="row"><button class="btn btn-red" type="button" id="lookSave">' + t('Опублікувати на сайті') + '</button><button class="btn btn-ghost btn-sm" type="button" id="lookDefault">' + t('Зберегти як стандартний шаблон') + '</button><button class="btn btn-ghost btn-sm" type="button" id="lookCancel">' + t('Скасувати зміни') + '</button><button class="btn btn-ghost btn-sm" type="button" id="lookReset">' + t('Скинути до стандартних') + '</button></div>' +
      '<h3 style="margin-top:6px">' + t('Шаблони') + '</h3><p class="muted small">' + t('Збережи поточні кольори в один із 3 слотів, щоб потім швидко повернутися до них.') + '</p>' + presetHtml() + '</div>' +
      '<div class="look-prev"><div class="row" style="justify-content:space-between"><div class="row" style="gap:6px;flex-wrap:wrap" id="pvNav">' +
      [['#/',t('Головна')],['#/catalog',t('Каталог')],['course',t('Курс')],['lesson',t('Урок')],['#/pricing',t('Тарифи')],['#/login',t('Вхід')],['#/cabinet',t('Кабінет')]].map(function (x) { return '<button class="tgl" type="button" data-go="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '</div><div class="row" style="gap:6px"><button class="tgl pick' + (picking ? ' on' : '') + '" type="button" id="pickBtn" title="' + t('Клікни елемент у перегляді, щоб змінити його колір') + '">🎯 ' + t('Вибрати елемент') + '</button><button class="tgl' + (device === 'desk' ? ' on' : '') + '" type="button" data-dev="desk">🖥</button><button class="tgl' + (device === 'mob' ? ' on' : '') + '" type="button" data-dev="mob">📱</button></div></div>' +
      '<div class="pv-frame ' + device + '"><iframe id="pvFrame" title="' + t('Попередній перегляд') + '" src="' + location.pathname + '?preview=1#/"></iframe></div>' +
      '<p class="hint">' + t('Це справжній сайт: клікай і переходь між сторінками. Зміни видно лише тут, поки не натиснеш «Опублікувати».') + '</p></div></div>';
    ifr = document.getElementById('pvFrame');
    ifr.onload = function () { attachPick(); pushPreview(); setTimeout(function () { pushPreview(); refreshSwatches(); }, 600); try { ifr.contentWindow.addEventListener('hashchange', function () { setTimeout(pushPreview, 50); }); } catch (e) {} };
    bind();
  }
  function attachPick() {
    var d; try { d = ifr.contentDocument; } catch (e) { return; } if (!d || d.__pickBound) return; d.__pickBound = true;
    var hl = d.createElement('style'); hl.textContent = '.__pickhover{outline:2px dashed #ff2d95!important;outline-offset:2px!important;cursor:crosshair!important}'; d.head.appendChild(hl);
    var last;
    d.addEventListener('mouseover', function (e) { if (!picking) return; if (last) last.classList.remove('__pickhover'); last = e.target; last.classList.add('__pickhover'); }, true);
    d.addEventListener('mouseout', function () { if (last) last.classList.remove('__pickhover'); }, true);
    d.addEventListener('click', function (e) {
      if (!picking) return; e.preventDefault(); e.stopPropagation();
      if (last) last.classList.remove('__pickhover');
      picked = pickTokens(e.target); renderPicked(); jumpTo(picked[0]);
    }, true);
  }
  function renderPicked() {
    var p = document.getElementById('picked'); if (!p) return;
    p.hidden = !picked.length;
    p.innerHTML = '<span class="small muted">' + t('Вибраний елемент') + ':</span>' + picked.map(function (k) { return '<button class="tgl" type="button" data-jump="' + k + '">' + tokenLabel(k) + '</button>'; }).join('');
    p.querySelectorAll('[data-jump]').forEach(function (b) { b.onclick = function () { jumpTo(b.dataset.jump); }; });
  }
  function jumpTo(k) {
    var inp = body.querySelector('input[type=color][data-k="' + k + '"]'); if (!inp) return;
    var det = inp.closest('details'); if (det && !det.open) { det.open = true; open[det.dataset.g] = true; }
    var row = inp.closest('.sw');
    body.querySelectorAll('.sw.flash').forEach(function (x) { x.classList.remove('flash'); });
    row.classList.add('flash'); row.scrollIntoView({behavior:'smooth', block:'center'});
    body.querySelectorAll('[data-jump]').forEach(function (b) { b.classList.toggle('on', b.dataset.jump === k); });
    setTimeout(function () { try { inp.focus({preventScroll:true}); if (inp.showPicker) inp.showPicker(); } catch (e) {} }, 350);
  }
  function setColor(k, v) { work[mode] = work[mode] || {}; work[mode][k] = v; body.querySelectorAll('[data-k="' + k + '"]').forEach(function (i) { if (i.value !== v) i.value = v; }); var r = body.querySelector('[data-reset="' + k + '"]'); if (r) r.hidden = false; pushPreview(); }
  function bind() {
    body.querySelectorAll('details.grp').forEach(function (d) { d.ontoggle = function () { open[d.dataset.g] = d.open; }; });
    body.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { mode = b.dataset.m; body.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); }); pushPreview(); setTimeout(refreshSwatches, 80); }; });
    body.querySelectorAll('input[type=color][data-k]').forEach(function (i) { i.oninput = function () { setColor(i.dataset.k, i.value); }; });
    body.querySelectorAll('[data-hexin]').forEach(function (i) { i.oninput = function () { var v = i.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-fA-F]{6}$/.test(v)) setColor(i.dataset.k, v.toLowerCase()); }; });
    body.querySelectorAll('[data-reset]').forEach(function (b) { b.onclick = function () { if (work[mode]) delete work[mode][b.dataset.reset]; pushPreview(); setTimeout(refreshSwatches, 50); }; });
    document.getElementById('pickBtn').onclick = function () { picking = !picking; this.classList.toggle('on', picking); toast(picking ? t('Режим вибору: клікни будь-який елемент у перегляді') : t('Режим вибору вимкнено'), 'info'); };
    body.querySelectorAll('[data-jump]').forEach(function (b) { b.onclick = function () { jumpTo(b.dataset.jump); }; });
    document.getElementById('lookDefault').onclick = function () {
      var b = this; if (!b.dataset.c) { b.dataset.c = 1; b.textContent = t('Точно? Натисни ще раз'); return; }
      var v = JSON.stringify(work);
      API.saveSettings({theme_default: v}).then(function () { SETTINGS.theme_default = v; b.textContent = t('Зберегти як стандартний шаблон'); delete b.dataset.c; toast(t('Збережено як стандартний шаблон. Кнопка «Скинути до стандартних» тепер повертає до нього.')); }).catch(function (e) { toast(e.message, 'err'); });
    };
    document.getElementById('fDisp').onchange = function () { work.fonts.display = this.value; pushPreview(); };
    document.getElementById('fBody').onchange = function () { work.fonts.body = this.value; pushPreview(); };
    body.querySelectorAll('[data-dev]').forEach(function (b) { b.onclick = function () { device = b.dataset.dev; body.querySelector('.pv-frame').className = 'pv-frame ' + device; body.querySelectorAll('[data-dev]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    body.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () {
      var g = b.dataset.go;
      if (g === 'course' || g === 'lesson') { API.listCourses(false).then(function (cs) { var c = cs.filter(function (x) { return x.lessons_count; })[0] || cs[0]; if (!c) return; if (g === 'course') ifr.contentWindow.location.hash = '#/course/' + c.id; else API.listLessons(c.id).then(function (ls) { if (ls[0]) ifr.contentWindow.location.hash = '#/lesson/' + ls[0].id; }); }); }
      else ifr.contentWindow.location.hash = g;
    }; });
    document.getElementById('lookCancel').onclick = function () { work = JSON.parse(JSON.stringify(saved)); pushPreview(); setTimeout(refreshSwatches, 50); render(); toast(t('Зміни скасовано'), 'info'); };
    document.getElementById('lookReset').onclick = function () { var b = this; if (!b.dataset.c) { b.dataset.c = 1; b.textContent = t('Точно? Натисни ще раз'); return; } work = SETTINGS.theme_default ? parseCustomTheme(SETTINGS.theme_default) : {dark:{}, light:{}, fonts:{}}; render(); toast(t('Повернено стандартні значення. Натисни «Опублікувати», щоб застосувати.'), 'info'); };
    document.getElementById('lookSave').onclick = function () {
      var v = JSON.stringify(work);
      API.saveSettings({theme_custom: v}).then(function () { SETTINGS.theme_custom = v; saved = JSON.parse(v); applyCustomTheme(saved); toast(t('Вигляд сайту опубліковано')); }).catch(function (e) { toast(e.message, 'err'); });
    };
    body.querySelectorAll('[data-psave]').forEach(function (b) { b.onclick = function () {
      var i = +b.dataset.psave, name = body.querySelector('[data-pname="' + i + '"]').value.trim() || (t('Шаблон') + ' ' + (i + 1));
      if (presets[i] && !b.dataset.c) { b.dataset.c = 1; b.textContent = t('Перезаписати? Натисни ще раз'); return; }
      presets[i] = {name: name, data: JSON.parse(JSON.stringify(work))};
      var v = JSON.stringify(presets);
      API.saveSettings({theme_presets: v}).then(function () { SETTINGS.theme_presets = v; toast(t('Шаблон збережено') + ': ' + name); render(); }).catch(function (e) { toast(e.message, 'err'); });
    }; });
    body.querySelectorAll('[data-pload]').forEach(function (b) { b.onclick = function () {
      var p = presets[+b.dataset.pload]; if (!p) return;
      work = parseCustomTheme(p.data); render(); toast(t('Шаблон завантажено в редактор. Натисни «Опублікувати», щоб застосувати на сайті.'), 'info');
    }; });
  }
  render();
  return Promise.resolve();
}

function adminSite(body) {
  return API.getSettings().then(function (s) {
    var fields = [['hero_eyebrow',t('Надзаголовок головної'),'input'],['hero_w1',t('Заголовок, слово 1'),'input'],['hero_w2',t('Заголовок, слово 2'),'input'],['hero_w3',t('Заголовок, слово 3'),'input'],['hero_lead',t('Опис під заголовком'),'textarea'],
      ['plan1_name',t('Тариф 1: назва'),'input'],['plan1_price',t('Тариф 1: ціна'),'input'],['plan1_text',t('Тариф 1: пункти (кожен з нового рядка)'),'textarea'],
      ['plan2_name',t('Тариф 2: назва'),'input'],['plan2_price',t('Тариф 2: ціна'),'input'],['plan2_text',t('Тариф 2: пункти'),'textarea'],
      ['plan3_name',t('Тариф 3: назва'),'input'],['plan3_price',t('Тариф 3: ціна'),'input'],['plan3_text',t('Тариф 3: пункти'),'textarea'],
      ['buy_info',t('Як купити ключ (текст на сторінці покупки)'),'textarea'],['faq',t('FAQ: кожен рядок «Питання|Відповідь»'),'textarea']];
    fields = fields.concat(fields.map(function (f) { return [f[0] + '_pl', '🇵🇱 ' + f[1], f[2]]; }));
    body.innerHTML = t('<form class="panel form" id="sForm" novalidate><h3>Тексти на сайті</h3><p class="muted small">Зміни одразу з\'являться на головній, у тарифах і FAQ.</p>') +
      fields.map(function (f) { var id = 's_' + f[0]; return '<label class="fl" for="' + id + '">' + f[1] + (f[2] === 'textarea' ? '<textarea class="inp-s" id="' + id + '" rows="' + (f[0] === 'faq' ? 8 : 4) + '">' + esc(s[f[0]]) + '</textarea>' : '<input class="inp-s" id="' + id + '" value="' + esc(s[f[0]]) + '">') + '</label>'; }).join('') +
      t('<div class="row"><button class="btn btn-red" type="submit">Зберегти зміни</button><a class="btn btn-ghost btn-sm" href="#/">Переглянути сайт</a></div></form>');
    document.getElementById('sForm').onsubmit = function (e) {
      e.preventDefault(); var o = {};
      fields.forEach(function (f) { o[f[0]] = document.getElementById('s_' + f[0]).value; });
      API.saveSettings(o).then(function () { SETTINGS = Object.assign({}, SETTINGS, o); toast(t('Тексти сайту збережено')); }).catch(function (err) { toast(err.message, 'err'); });
    };
  });
}

/* ================= router ================= */
/* ---------- ambient course backgrounds (subtle) ---------- */
function ambTheme(c) { var s = (c && (c.slug || '')) || ''; return /^harry/.test(s) ? 'hp' : /^vampire/.test(s) ? 'tvd' : null; }
var AMB_CUR = null;
function setAmbient(theme) {
  if (theme === AMB_CUR) return; AMB_CUR = theme;
  var el = document.getElementById('amb'); if (el) el.remove();
  document.body.classList.toggle('has-amb', !!theme);
  if (!theme) return;
  el = document.createElement('div'); el.id = 'amb'; el.className = 'amb amb-' + theme; el.setAttribute('aria-hidden', 'true');
  var h = '', i;
  if (theme === 'hp') {
    var spots = [[6,18],[14,62],[22,34],[31,78],[44,12],[57,55],[66,26],[74,70],[83,40],[92,16],[38,88],[88,82]];
    for (i = 0; i < spots.length; i++) h += '<span class="cdl" style="left:' + spots[i][0] + '%;top:' + spots[i][1] + '%;--d:' + (6 + (i % 5)) + 's;--o:' + (-i * 1.3) + 's;--s:' + (0.7 + (i % 3) * 0.2) + '"><i></i></span>';
  } else if (theme === 'tvd') {
    h = '<span class="moon"></span><span class="fog f1"></span><span class="fog f2"></span>';
    for (i = 0; i < 3; i++) h += '<span class="bat" style="--o:' + (-i * 9) + 's;--y:' + (12 + i * 14) + '%"><svg viewBox="0 0 64 24" width="34" height="13"><path d="M32 14c-2-4-6-6-10-4 1-4-3-7-7-6 2 2 2 4 1 6-4-3-9-3-12 0 6 0 9 3 10 6 3-2 7-2 10 0 2-1 5-2 8-2 3 0 6 1 8 2 3-2 7-2 10 0 1-3 4-6 10-6-3-3-8-3-12 0-1-2-1-4 1-6-4-1-8 2-7 6-4-2-8 0-10 4z" fill="currentColor"/></svg></span>';
  }
  el.innerHTML = h; document.body.insertBefore(el, document.body.firstChild);
}
document.addEventListener('visibilitychange', function () { document.body.classList.toggle('amb-paused', document.hidden); });
/* ================= EXTRAS 2026-10-18: оплата, пакет, тест рівня, серія, повторення, продажі ================= */
function todayStr(off) { var d = new Date(Date.now() + (off || 0) * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* ---------- оплата ---------- */
function startCheckout(courseId, bundle) {
  if (!USER) { toast(tx({uk:'Спершу створи кабінет або увійди — так курс одразу з\'явиться в тебе.', pl:'Najpierw załóż konto lub zaloguj się — kurs od razu pojawi się na Twoim koncie.', en:'Create an account or log in first — the course will appear in it right away.'}), 'info'); lsSet('ml_after_login', bundle ? 'bundle' : courseId); location.hash = '#/register'; return; }
  if (API.mode === 'demo' || !API.token) { location.hash = '#/buy'; return; }
  toast(tx({uk:'Відкриваю оплату…', pl:'Otwieram płatność…', en:'Opening checkout…'}), 'info');
  API.token().then(function (tk) {
    return fetch(cfg.SUPABASE_URL + '/functions/v1/checkout', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + tk, apikey:cfg.SUPABASE_ANON_KEY}, body:JSON.stringify(bundle ? {bundle:true} : {course_id:courseId})});
  }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.url) throw new Error(j.error || 'HTTP ' + r.status); return j; }); })
    .then(function (j) { location.href = j.url; })
    .catch(function (e) { toast(tx({uk:'Онлайн-оплата поки недоступна: ', pl:'Płatność online jest chwilowo niedostępna: ', en:'Online payment is unavailable: '}) + e.message, 'err'); location.hash = '#/buy'; });
}
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href="#/buy"]'), hp = location.hash.split('/');
  if (a && (hp[1] === 'course' || hp[1] === 'lesson') && hp[2]) { e.preventDefault(); if (hp[1] === 'course') startCheckout(hp[2]); else API.getLesson(hp[2]).then(function (l) { startCheckout(l && l.course_id); }); return; }
  var b = e.target.closest && e.target.closest('[data-buy-course],[data-buy-bundle]'); if (!b) return;
  e.preventDefault(); startCheckout(b.dataset.buyCourse || null, b.hasAttribute('data-buy-bundle'));
});
function bundleHtml() {
  var price = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
  return '<div class="panel bundle"><div><div class="eyebrow">' + tx({uk:'ПАКЕТ', pl:'PAKIET', en:'BUNDLE'}) + '</div><h3>' + tx({uk:'Усі марафони в одному ключі', pl:'Wszystkie maratony w jednym kluczu', en:'Every marathon in one key'}) + '</h3>' +
    '<p class="muted">' + tx({uk:'Гаррі Поттер, Щоденники вампіра, Сам удома, Друзі — і всі нові курси, що з\'являться. Три мови: EN · PL · UA.', pl:'Harry Potter, Pamiętniki wampirów, Kevin sam w domu, Przyjaciele, Zwierzogród — i wszystkie nowe kursy. Trzy języki: EN · PL · UA.', en:'Harry Potter, The Vampire Diaries, Home Alone, Friends, Zootopia — and every new course. Three languages: EN · PL · UA.'}) + '</p></div>' +
    '<div class="bundle-buy"><div class="amount">' + esc(price) + '</div><button class="btn btn-red" type="button" data-buy-bundle>' + tx({uk:'Купити пакет', pl:'Kup pakiet', en:'Buy the bundle'}) + '</button><small class="muted">' + tx({uk:'Картка · Apple Pay · Google Pay', pl:'Karta · Apple Pay · Google Pay', en:'Card · Apple Pay · Google Pay'}) + '</small></div></div>';
}
function viewPaid(sid) {
  if (!requireUser()) return Promise.resolve();
  $app.innerHTML = '<div class="page"><div class="panel paid"><div class="c3-seal">⏳</div><h2>' + tx({uk:'Перевіряємо оплату…', pl:'Sprawdzamy płatność…', en:'Checking your payment…'}) + '</h2><p class="muted" id="paidMsg">' + tx({uk:'Зазвичай це кілька секунд, інколи до хвилини.', pl:'Zwykle to kilka sekund, czasem do minuty.', en:'Usually a few seconds, sometimes up to a minute.'}) + '</p></div></div>';
  var tries = 0;
  function poll() {
    if (!API.sb) return Promise.resolve();
    return API.sb.from('orders').select('*').eq('session_id', sid).maybeSingle().then(function (r) {
      var o = r.data;
      if (o && o.status === 'paid') {
        API.clearCache && API.clearCache();
        var box = $app.querySelector('.paid'); if (!box) return;
        box.innerHTML = '<div class="c3-seal">🎉</div><h2>' + tx({uk:'Оплату отримано! Курс відкрито.', pl:'Płatność przyjęta! Kurs odblokowany.', en:'Payment received! Course unlocked.'}) + '</h2>' +
          '<p class="muted">' + tx({uk:'Твій ключ (про всяк випадок, щоб подарувати чи зберегти):', pl:'Twój klucz (na wszelki wypadek — do zachowania lub podarowania):', en:'Your key (keep it or gift it):'}) + '</p><p class="keycode">' + esc(String(o.key_code || '').replace(/(.{4})(?=.)/g, '$1-')) + '</p>' +
          '<div class="row" style="justify-content:center">' + (o.course_id ? '<a class="btn btn-red" href="#/course/' + esc(o.course_id) + '">' + tx({uk:'До курсу', pl:'Do kursu', en:'Go to the course'}) + '</a>' : '') + '<a class="btn btn-ghost" href="#/cabinet">' + tx({uk:'Мій кабінет', pl:'Mój kabinet', en:'My dashboard'}) + '</a></div>';
        return;
      }
      if (++tries < 40) setTimeout(poll, 2500);
      else { var m = document.getElementById('paidMsg'); if (m) m.innerHTML = tx({uk:'Оплата ще обробляється. Курс з\'явиться в кабінеті автоматично. Якщо ні — напиши на ', pl:'Płatność jest jeszcze przetwarzana. Kurs pojawi się w kabinecie automatycznie. Jeśli nie — napisz na ', en:'The payment is still processing; the course will appear automatically. If not, write to '}) + 'info.movielang@gmail.com'; }
    });
  }
  poll(); return Promise.resolve();
}

/* ---------- тест рівня ---------- */
var LVL_Q = [
 ['A1', 'My sister ____ a teacher.', ['is', 'are', 'am', 'be']],
 ['A1', 'I ____ coffee every morning.', ['drink', 'drinks', 'drinking', 'am drink']],
 ['A1', 'There ____ two cats in the kitchen.', ['are', 'is', 'be', 'has']],
 ['A2', 'Yesterday we ____ to the cinema.', ['went', 'go', 'goed', 'have gone']],
 ['A2', 'Look! It ____ outside.', ['is raining', 'rains', 'rain', 'raining']],
 ['A2', 'This film is ____ than the book.', ['better', 'more good', 'best', 'gooder']],
 ['B1', 'I ____ never ____ to London.', ['have / been', 'did / go', 'was / be', 'have / go']],
 ['B1', 'If it rains tomorrow, we ____ at home.', ['will stay', 'stay', 'would stay', 'stayed']],
 ['B1', 'The letter ____ by Harry\'s owl.', ['was brought', 'brought', 'was bring', 'has bring']],
 ['B2', 'If I ____ about the party, I would have come.', ['had known', 'knew', 'have known', 'would know']],
 ['B2', 'She asked me where ____.', ['I lived', 'did I live', 'do I live', 'I do live']],
 ['B2', 'I wish I ____ so much yesterday.', ['hadn\'t said', 'didn\'t say', 'don\'t say', 'wouldn\'t say']]
];
var LVL_REC = {A1:'A1–A2', A2:'A2', B1:'B1', B2:'B2'};
function viewTest() {
  var qs = LVL_Q.map(function (q) { return {lvl:q[0], q:q[1], right:q[2][0], opts:shuffle(q[2])}; }), i = 0, score = {A1:0, A2:0, B1:0, B2:0};
  function render() {
    if (i >= qs.length) return finish();
    var q = qs[i];
    $app.innerHTML = '<div class="page"><div class="sec-head"><div class="eyebrow">' + tx({uk:'Тест рівня', pl:'Test poziomu', en:'Level test'}) + ' · ' + (i + 1) + ' / ' + qs.length + '</div><h2>' + tx({uk:'Обери правильну відповідь', pl:'Wybierz poprawną odpowiedź', en:'Choose the right answer'}) + '</h2></div>' +
      '<div class="panel lvltest"><div class="c3-prog"><i style="width:' + Math.round(i / qs.length * 100) + '%"></i></div><p class="lvl-q">' + esc(q.q).replace('____', '<span class="gap">____</span>') + '</p><div class="lvl-opts">' +
      q.opts.map(function (o, k) { return '<button type="button" class="btn btn-ghost" data-k="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div><button type="button" class="btn btn-ghost btn-sm" id="lvlSkip">' + tx({uk:'Не знаю', pl:'Nie wiem', en:'I don\'t know'}) + '</button></div></div>';
    $app.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { var ok = q.opts[+b.dataset.k] === q.right; if (ok) score[q.lvl]++; b.classList.add(ok ? 'right' : 'wrong'); setTimeout(function () { i++; render(); }, 350); }; });
    document.getElementById('lvlSkip').onclick = function () { i++; render(); };
  }
  function finish() {
    var lvl = 'A1'; if (score.A1 >= 2) lvl = 'A2'; if (lvl === 'A2' && score.A2 >= 2) lvl = 'B1'; if (lvl === 'B1' && score.B1 >= 2) lvl = 'B2'; if (lvl === 'B2' && score.B2 < 2) lvl = 'B1+';
    if (lvl === 'B1+') lvl = 'B1';
    lsSet('ml_level', lvl); if (USER && API.sb) API.sb.rpc('set_my_level', {p_level:lvl}).then(function () {}, function () {});
    var total = score.A1 + score.A2 + score.B1 + score.B2;
    return API.listCourses(false).then(function (cs) {
      var order = ['A1', 'A2', 'B1', 'B2'], li = order.indexOf(lvl);
      function fit(c) { var lv = String(c.level || '').match(/[ABC][12]/g) || []; return lv.some(function (x) { var k = order.indexOf(x); return k === li || k === li + 1; }); }
      var rec = cs.filter(fit); if (!rec.length) rec = cs.slice(0, 2);
      var desc = {A1:tx({uk:'Початковий. Почни з простих сцен і базових часів.', pl:'Początkujący. Zacznij od prostych scen i podstawowych czasów.', en:'Beginner. Start with simple scenes and basic tenses.'}), A2:tx({uk:'Базовий. Ти розумієш прості діалоги — час для комедій і сімейного кіно.', pl:'Podstawowy. Rozumiesz proste dialogi — czas na komedie i kino familijne.', en:'Elementary. You follow simple dialogue — time for comedies and family films.'}), B1:tx({uk:'Середній. Серіали з живою розмовною мовою — саме для тебе.', pl:'Średni. Seriale z żywym, potocznym językiem są dla Ciebie.', en:'Intermediate. Series with real everyday speech are for you.'}), B2:tx({uk:'Вище середнього. Складна граматика й швидкі діалоги.', pl:'Wyższy średni. Trudna gramatyka i szybkie dialogi.', en:'Upper-intermediate. Advanced grammar and fast dialogue.'})}[lvl];
      $app.innerHTML = '<div class="page"><div class="panel paid"><div class="eyebrow">' + tx({uk:'Твій результат', pl:'Twój wynik', en:'Your result'}) + ' · ' + total + ' / ' + qs.length + '</div><div class="lvl-big">' + lvl + '</div><p class="lead">' + desc + '</p></div>' +
        '<div class="sec-head" style="margin-top:28px"><h2>' + tx({uk:'Рекомендовані марафони', pl:'Polecane maratony', en:'Recommended marathons'}) + '</h2></div>' + catalogGrid(rec) +
        '<div class="row" style="justify-content:center;margin-top:20px"><a class="btn btn-red" href="#/trial">' + tx({uk:'Безкоштовний пробний урок', pl:'Darmowa lekcja próbna', en:'Free trial lesson'}) + '</a><button class="btn btn-ghost" type="button" id="lvlAgain">' + tx({uk:'Пройти ще раз', pl:'Powtórz test', en:'Retake'}) + '</button></div></div>';
      document.getElementById('lvlAgain').onclick = function () { viewTest(); };
    });
  }
  render(); return Promise.resolve();
}
function levelTeaser() {
  var lv = lsGet('ml_level', null);
  return '<section><div class="panel teaser"><div><div class="eyebrow">' + tx({uk:'2 хвилини', pl:'2 minuty', en:'2 minutes'}) + '</div><h3>' + (lv ? tx({uk:'Твій рівень: ', pl:'Twój poziom: ', en:'Your level: '}) + lv : tx({uk:'Не знаєш свій рівень?', pl:'Nie znasz swojego poziomu?', en:'Not sure about your level?'})) + '</h3><p class="muted">' + tx({uk:'12 питань — і ми підкажемо, з якого фільму почати.', pl:'12 pytań — i podpowiemy, od którego filmu zacząć.', en:'12 questions and we\'ll tell you which film to start with.'}) + '</p></div><a class="btn btn-red" href="#/test">' + (lv ? tx({uk:'Пройти ще раз', pl:'Zrób test ponownie', en:'Retake the test'}) : tx({uk:'Пройти тест рівня', pl:'Zrób test poziomu', en:'Take the level test'})) + '</a></div></section>';
}

/* ---------- активність, серія 🔥 і денна ціль ---------- */
function bumpActivity(lessons, reviews) {
  var d = todayStr(), loc = lsGet('ml_act', {}); var r = loc[d] || {l:0, r:0}; r.l += lessons; r.r += reviews; loc[d] = r; lsSet('ml_act', loc);
  if (USER && API.sb) API.sb.rpc('bump_activity', {p_day:d, p_lessons:lessons, p_reviews:reviews}).then(function () {}, function () {});
  if (USER && API.sb && reviews > 0 && window.ECO_LASTC && ecoOf(window.ECO_LASTC)) API.sb.rpc('eco_claim_review', {p_course:window.ECO_LASTC.id, p_n:reviews}).then(function () { ECO_ST[window.ECO_LASTC.id] = null; }, function () {});
}
function loadActivity() {
  var loc = lsGet('ml_act', {});
  var pr = (USER && API.sb) ? API.sb.from('activity').select('*').eq('user_id', USER.id).then(function (r) { return r.data || []; }, function () { return []; }) : Promise.resolve([]);
  return Promise.all([pr, Promise.all(LANGS.map(function (l) { return API.myProgress(l).catch(function () { return []; }); }))]).then(function (r) {
    var days = {};
    Object.keys(loc).forEach(function (d) { days[d] = {l:loc[d].l || 0, r:loc[d].r || 0}; });
    r[0].forEach(function (a) { var x = days[a.day] || {l:0, r:0}; x.l = Math.max(x.l, a.lessons); x.r = Math.max(x.r, a.reviews); days[a.day] = x; });
    r[1].forEach(function (ps) { ps.forEach(function (p) { [p.completed_at, p.retry_at].forEach(function (ts) { if (!ts) return; var dd = new Date(ts), k = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0'); var x = days[k] || {l:0, r:0}; x.l = Math.max(x.l, 1); days[k] = x; }); }); });
    var streak = 0, off = days[todayStr()] ? 0 : -1;
    while (days[todayStr(off - streak)]) streak++;
    var best = 0, run = 0, keys = Object.keys(days).sort(), prev = null;
    keys.forEach(function (k) { var t0 = new Date(k + 'T12:00:00').getTime(); run = prev && Math.round((t0 - prev) / 86400000) === 1 ? run + 1 : 1; prev = t0; best = Math.max(best, run); });
    return {days:days, streak:streak, best:Math.max(best, streak), today:days[todayStr()] || {l:0, r:0}};
  });
}
function goalOf() { return lsGet('ml_goal', {l:1, r:10}); }
function todayBoxHtml(a, due) {
  var g = goalOf(), tl = a.today.l, trv = a.today.r, done = tl >= g.l && trv >= g.r;
  var pct = Math.round(Math.min(1, (Math.min(tl, g.l) + Math.min(trv, g.r) / Math.max(g.r, 1) * Math.max(g.l, 1)) / (g.l * 2)) * 100);
  var wk = []; for (var i = 6; i >= 0; i--) { var d = todayStr(-i); wk.push('<i class="' + (a.days[d] ? 'on' : '') + (i === 0 ? ' now' : '') + '" title="' + d + '"></i>'); }
  return '<div class="box today"><div class="today-top"><div class="streak"><span class="fire' + (a.streak ? '' : ' off') + '">🔥</span><div><b>' + a.streak + '</b><small>' + tx({uk:'днів поспіль', pl:'dni z rzędu', en:'day streak'}) + '</small></div></div>' +
    '<div class="goal"><div class="ring" style="--p:' + pct + '"><span>' + (done ? '✓' : pct + '%') + '</span></div><div><b>' + tx({uk:'Ціль на сьогодні', pl:'Cel na dziś', en:'Today\'s goal'}) + '</b><small>' + tx({uk:'уроки', pl:'lekcje', en:'lessons'}) + ' ' + Math.min(tl, g.l) + '/' + g.l + ' · ' + tx({uk:'слова', pl:'słowa', en:'words'}) + ' ' + Math.min(trv, g.r) + '/' + g.r + '</small><button type="button" class="linkbtn small" id="goalEdit">' + tx({uk:'змінити ціль', pl:'zmień cel', en:'change goal'}) + '</button></div></div></div>' +
    '<div class="wkdots">' + wk.join('') + '<small class="muted">' + tx({uk:'рекорд: ', pl:'rekord: ', en:'best: '}) + a.best + '</small></div>' +
    '<a class="btn ' + (due ? 'btn-red' : 'btn-ghost') + ' btn-sm" href="#/review">🧠 ' + tx({uk:'Повторення дня', pl:'Powtórka dnia', en:'Daily review'}) + (due ? ' · ' + due : '') + '</a>' +
    (!a.today.l && !a.today.r && a.streak ? '<p class="small warn-t">' + tx({uk:'Позайматися сьогодні — і серія не згорить!', pl:'Poćwicz dziś, żeby nie stracić serii!', en:'Practise today to keep your streak!'}) + '</p>' : '') + '</div>';
}
function bindGoal() {
  var b = document.getElementById('goalEdit'); if (!b) return;
  b.onclick = function () {
    var g = goalOf();
    var w = mbox('<h3>' + tx({uk:'Денна ціль', pl:'Cel dzienny', en:'Daily goal'}) + '</h3><div class="form"><label class="fl">' + tx({uk:'Уроків на день', pl:'Lekcji dziennie', en:'Lessons per day'}) + '<input class="inp" type="number" min="0" max="5" id="gL" value="' + g.l + '"></label><label class="fl">' + tx({uk:'Слів на повторення', pl:'Słów do powtórki', en:'Words to review'}) + '<input class="inp" type="number" min="0" max="100" step="5" id="gR" value="' + g.r + '"></label><button class="btn btn-red" type="button" id="gSave">' + tx({uk:'Зберегти', pl:'Zapisz', en:'Save'}) + '</button></div>');
    w.querySelector('#gSave').onclick = function () { lsSet('ml_goal', {l:Math.max(0, Math.min(5, +w.querySelector('#gL').value || 0)), r:Math.max(0, Math.min(100, +w.querySelector('#gR').value || 0))}); w.remove(); route(); };
  };
}

/* ---------- повторення слів (SRS: 1 · 3 · 7 · 14 · 30 днів) ---------- */
var SRS_STEPS = [1, 3, 7, 14, 30], SRS_NEW = 10;
function srsLocalKey() { return 'ml_srs_' + TARGET; }
function srsRows() {
  if (USER && API.sb) return API.sb.from('word_review').select('*').eq('user_id', USER.id).eq('target', TARGET).then(function (r) { var o = {}; (r.data || []).forEach(function (x) { o[x.word] = x; }); return o; }, function () { return lsGet(srsLocalKey(), {}); });
  return Promise.resolve(lsGet(srsLocalKey(), {}));
}
function srsSave(row) {
  var loc = lsGet(srsLocalKey(), {}); loc[row.word] = row; lsSet(srsLocalKey(), loc);
  if (USER && API.sb) API.sb.from('word_review').upsert({user_id:USER.id, target:TARGET, word:row.word, meaning:row.meaning, step:row.step, due:row.due, updated_at:new Date().toISOString()}).then(function () {}, function () {});
}
/* повні уроки лише там, де є що повторювати: кілька пройдених — поодинці, багато — курсом */
function doneLessons(ids, done) {
  return Promise.all(ids.map(function (cid) { return API.listLessonsIdx(cid).then(function (ls) { var d = ls.filter(function (l) { return done[l.id]; });
    if (!d.length) return []; if (!d[0]._lite) return ls; if (d.length > 8) return API.listLessons(cid); return Promise.all(d.map(function (l) { return API.getLesson(l.id).catch(function () { return null; }); })).then(function (a) { return a.filter(Boolean); }); }); }));
}
function srsPool() {
  return loadDefs().then(function () { return Promise.all([API.myEnrollments(), API.myProgress(TARGET)]); }).then(function (r) {
    var enr = r[0], done = {}; r[1].forEach(function (p) { done[p.lesson_id] = 1; });
    return doneLessons(enr, done).then(function (lists) {
      var ls = []; lists.forEach(function (x) { x.forEach(function (l) { if (done[l.id]) ls.push(l); }); });
      return wordsOf(ls).filter(function (w) { return w.m; });
    });
  });
}
function srsQueue() {
  return Promise.all([srsPool(), srsRows()]).then(function (r) {
    var pool = r[0], rows = r[1], known = knownSet(), today = todayStr(), due = [], fresh = [];
    var byW = {}; pool.forEach(function (w) { byW[w.w] = w; });
    Object.keys(rows).forEach(function (k) { var x = rows[k]; if (x.due <= today && x.step < SRS_STEPS.length + 1) due.push({w:k, m:(byW[k] && byW[k].m) || x.meaning, ipa:byW[k] ? byW[k].ipa : '', ex:byW[k] ? byW[k].ex : '', row:x}); });
    var newToday = lsGet('ml_srs_new_' + TARGET, {d:'', n:0}); if (newToday.d !== today) newToday = {d:today, n:0};
    pool.forEach(function (w) { if (!rows[w.w] && !known[w.w]) fresh.push(w); });
    fresh = fresh.slice(0, Math.max(0, SRS_NEW - newToday.n));
    return {due:due, fresh:fresh, pool:pool, newToday:newToday};
  });
}
function viewReview() {
  if (!requireUser()) return Promise.resolve();
  $app.innerHTML = '<div class="page"><p class="muted">' + t('Завантаження…') + '</p></div>';
  return srsQueue().then(function (q) {
    var cards = q.due.concat(q.fresh.map(function (w) { return {w:w.w, m:w.m, ipa:w.ipa, ex:w.ex, row:null}; }));
    cards = shuffle(cards);
    var head = '<div class="sec-head"><a href="#/cabinet" class="muted small">← ' + t('Мій кабінет') + '</a><div class="eyebrow">' + tx({uk:'Повторення дня', pl:'Powtórka dnia', en:'Daily review'}) + ' · ' + FLAG[TARGET] + '</div>';
    if (!q.pool.length) { $app.innerHTML = '<div class="page">' + head + '<h2>' + tx({uk:'Поки нічого повторювати', pl:'Na razie nie ma czego powtarzać', en:'Nothing to review yet'}) + '</h2><p class="lead">' + tx({uk:'Пройди перший урок — слова з нього з\'являться тут і повертатимуться через 1, 3, 7, 14 і 30 днів.', pl:'Przejdź pierwszą lekcję — jej słowa pojawią się tutaj i będą wracać po 1, 3, 7, 14 i 30 dniach.', en:'Finish a lesson — its words will show up here and come back after 1, 3, 7, 14 and 30 days.'}) + '</p></div></div>'; return; }
    if (!cards.length) { $app.innerHTML = '<div class="page">' + head + '<h2>✓ ' + tx({uk:'На сьогодні все!', pl:'Na dziś wszystko!', en:'All done for today!'}) + '</h2><p class="lead">' + tx({uk:'Наступні слова чекають на тебе завтра. Мозок дякує 🧠', pl:'Kolejne słowa czekają na Ciebie jutro. Mózg dziękuje 🧠', en:'More words tomorrow. Your brain says thanks 🧠'}) + '</p></div><div class="row"><a class="btn btn-red" href="#/cabinet">' + t('Мій кабінет') + '</a><a class="btn btn-ghost" href="#/words">' + tx({uk:'Мій словник', pl:'Mój słownik', en:'My words'}) + '</a></div></div>'; return; }
    var i = 0, good = 0, total = cards.length, again = [];
    function show() {
      if (i >= cards.length) {
        if (again.length) { cards = cards.concat(again); again = []; }
        else return end();
      }
      var c = cards[i], others = shuffle(q.pool.filter(function (w) { return w.w !== c.w && w.m && w.m !== c.m; })).slice(0, 3).map(function (w) { return w.m; });
      var opts = shuffle([c.m].concat(others));
      $app.innerHTML = '<div class="page">' + head + '<h2>' + tx({uk:'Що означає це слово?', pl:'Co znaczy to słowo?', en:'What does this word mean?'}) + '</h2></div>' +
        '<div class="panel srs"><div class="c3-prog"><i style="width:' + Math.round(Math.min(i, total) / total * 100) + '%"></i></div><div class="srs-tag">' + (c.row ? tx({uk:'повторення', pl:'powtórka', en:'review'}) : tx({uk:'нове слово', pl:'nowe słowo', en:'new word'})) + '</div>' +
        '<div class="srs-w">' + esc(c.w) + ' <button type="button" class="linkbtn" id="srsSay" aria-label="say">🔊</button></div>' + (c.ipa ? '<div class="muted">' + esc(c.ipa) + '</div>' : '') +
        '<div class="lvl-opts">' + opts.map(function (o, k) { return '<button type="button" class="btn btn-ghost" data-k="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div><div id="srsEx" class="muted small"></div></div></div>';
      document.getElementById('srsSay').onclick = function () { say(c.w); };
      $app.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () {
        var ok = opts[+b.dataset.k] === c.m; $app.querySelectorAll('[data-k]').forEach(function (x) { x.disabled = true; if (opts[+x.dataset.k] === c.m) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
        var step = c.row ? c.row.step : 0;
        if (!c.retry) {
          if (ok) { good++; step = Math.min(step + 1, SRS_STEPS.length); } else step = 0;
          var nd = todayStr(ok ? SRS_STEPS[Math.max(0, step - 1)] : 1);
          srsSave({word:c.w, meaning:c.m, step:step, due:nd});
          if (!c.row) { q.newToday.n++; lsSet('ml_srs_new_' + TARGET, q.newToday); }
          bumpActivity(0, 1);
        }
        if (!ok) again.push({w:c.w, m:c.m, ipa:c.ipa, ex:c.ex, row:{step:0}, retry:true});
        if (c.ex) document.getElementById('srsEx').textContent = '“' + c.ex + '”';
        setTimeout(function () { i++; show(); }, ok ? 650 : 1500);
      }; });
    }
    function end() {
      var pct = Math.round(good / total * 100);
      $app.innerHTML = '<div class="page"><div class="panel paid"><div class="c3-seal">' + (pct >= 80 ? '🏆' : '🧠') + '</div><h2>' + tx({uk:'Повторення завершено!', pl:'Powtórka ukończona!', en:'Review complete!'}) + '</h2><p class="lead">' + good + ' / ' + total + ' · ' + pct + '%</p><p class="muted">' + tx({uk:'Слова з помилками повернуться завтра, правильні — пізніше.', pl:'Słowa z błędami wrócą jutro, poprawne — później.', en:'Missed words return tomorrow, the rest later.'}) + '</p><div class="row" style="justify-content:center"><a class="btn btn-red" href="#/cabinet">' + t('Мій кабінет') + '</a></div></div></div>';
    }
    show();
  });
}

/* ---------- обгортки існуючих сторінок ---------- */
var _viewCabinet = viewCabinet;
viewCabinet = function () {
  return Promise.resolve(_viewCabinet()).then(function () {
    var main = document.querySelector('.dmain'); if (!main || !USER) return;
    var ph = document.createElement('div'); ph.className = 'today-wrap'; main.insertBefore(ph, main.firstChild);
    return Promise.all([loadActivity(), srsRows().then(function (rows) { var t0 = todayStr(); return {due:Object.keys(rows).filter(function (k) { return rows[k].due <= t0; }), fresh:[]}; }).catch(function () { return {due:[], fresh:[]}; })]).then(function (r) { ph.innerHTML = todayBoxHtml(r[0], r[1].due.length + r[1].fresh.length); bindGoal(); });
  }).then(function () {
    var pend = lsGet('ml_after_login', null); if (pend && USER) { lsSet('ml_after_login', null); startCheckout(pend === 'bundle' ? null : pend, pend === 'bundle'); }
  });
};
var _viewHome = viewHome;
viewHome = function () { return Promise.resolve(_viewHome()).then(function () { var s = $app.querySelector('#pricing'); if (s) { s.insertAdjacentHTML('beforebegin', levelTeaser()); s.insertAdjacentHTML('beforeend', bundleHtml()); } }); };
var _viewPricing = viewPricing;
viewPricing = function () { return Promise.resolve(_viewPricing()).then(function () { var p = $app.querySelector('.prices'); if (p) p.insertAdjacentHTML('afterend', bundleHtml()); }); };
var _viewBuy = viewBuy;
viewBuy = function () { return Promise.resolve(_viewBuy()).then(function () { var p = $app.querySelector('.prices'); if (p) p.insertAdjacentHTML('afterend', bundleHtml()); }); };
if (API.myEnrollments) { var _me = API.myEnrollments; API.myEnrollments = function () { return Promise.all([_me.apply(API, arguments), API.listCourses(false).catch(function () { return []; })]).then(function (r) { var ids = r[0].slice(); r[1].forEach(function (c) { if (isFreeCourse(c) && c.lessons_count && ids.indexOf(c.id) < 0) ids.push(c.id); }); return ids; }); }; }
if (API.saveProgress) { var _sp = API.saveProgress; API.saveProgress = function () { bumpActivity(1, 0); return _sp.apply(API, arguments); }; }

/* ---------- адмін: продажі та воронка ---------- */
function adminSales(body) {
  if (!API.sb) { body.innerHTML = '<div class="empty">' + tx({uk:'Доступно лише з базою Supabase.', pl:'Dostępne tylko z bazą Supabase.', en:'Requires Supabase.'}) + '</div>'; return Promise.resolve(); }
  var sb = API.sb;
  return Promise.all([sb.from('orders').select('*').order('created_at', {ascending:false}).limit(500), API.listCourses(true), sb.from('lessons').select('id,num,course_id'), sb.from('progress').select('user_id,lesson_id'), sb.from('progress_lang').select('user_id,lesson_id'), sb.from('enrollments').select('*'), sb.from('profiles').select('id,email,created_at,level'), sb.from('activity').select('*').gte('day', todayStr(-29))]).then(function (r) {
    var orders = r[0].data || [], cs = r[1], ls = r[2].data || [], prog = (r[3].data || []).concat(r[4].data || []), enr = r[5].data || [], users = r[6].data || [], act = r[7].data || [];
    var paid = orders.filter(function (o) { return o.status === 'paid'; }), now = Date.now();
    var sum = function (a) { return a.reduce(function (s, o) { return s + (+o.amount || 0); }, 0) / 100; };
    var m30 = paid.filter(function (o) { return now - new Date(o.paid_at || o.created_at) < 30 * 86400000; });
    var cname = function (id) { var c = cs.filter(function (x) { return x.id === id; })[0]; return c ? tr(c, 'title') : '—'; };
    var buyers = {}; enr.forEach(function (e) { buyers[e.user_id] = 1; });
    var conv = users.length ? Math.round(Object.keys(buyers).length / users.length * 100) : 0;
    var dau = {}; act.forEach(function (a) { dau[a.day] = (dau[a.day] || 0) + 1; });
    var lvls = {}; users.forEach(function (u) { if (u.level) lvls[u.level] = (lvls[u.level] || 0) + 1; });
    var funnels = cs.map(function (c) {
      var cl = ls.filter(function (l) { return l.course_id === c.id; }).sort(function (a, b) { return a.num - b.num; });
      var byL = {}; prog.forEach(function (p) { (byL[p.lesson_id] = byL[p.lesson_id] || {})[p.user_id] = 1; });
      var cnt = cl.map(function (l) { return {n:l.num, u:Object.keys(byL[l.id] || {}).length}; });
      var max = Math.max.apply(null, cnt.map(function (x) { return x.u; }).concat([1]));
      var drop = null; for (var k = 1; k < cnt.length; k++) { var d = cnt[k - 1].u - cnt[k].u; if (cnt[k - 1].u && (!drop || d > drop.d)) drop = {d:d, n:cnt[k].n}; }
      return '<div class="box"><h4>' + esc(tr(c, 'title')) + '</h4><div class="funnel">' + cnt.map(function (x) { return '<i title="' + tx({uk:'Урок ', pl:'Lekcja ', en:'Lesson '}) + x.n + ': ' + x.u + '" style="height:' + Math.max(2, Math.round(x.u / max * 80)) + 'px"></i>'; }).join('') + '</div><p class="small muted">' + tx({uk:'Почали: ', pl:'Zaczęło: ', en:'Started: '}) + (cnt[0] ? cnt[0].u : 0) + ' · ' + tx({uk:'дійшли до кінця: ', pl:'doszło do końca: ', en:'finished: '}) + (cnt.length ? cnt[cnt.length - 1].u : 0) + (drop && drop.d > 0 ? ' · ' + tx({uk:'найбільший відтік перед уроком ', pl:'największy odpływ przed lekcją ', en:'biggest drop before lesson '}) + drop.n + ' (−' + drop.d + ')' : '') + '</p></div>';
    }).join('');
    body.innerHTML = '<div style="display:grid;gap:18px"><div class="stats">' +
      '<div class="stat"><b>' + sum(m30).toFixed(0) + ' zł</b><span>' + tx({uk:'виручка за 30 днів', pl:'przychód 30 dni', en:'revenue, 30 days'}) + '</span></div>' +
      '<div class="stat"><b>' + sum(paid).toFixed(0) + ' zł</b><span>' + tx({uk:'виручка всього', pl:'przychód łącznie', en:'total revenue'}) + '</span></div>' +
      '<div class="stat"><b>' + paid.length + '</b><span>' + tx({uk:'оплачених замовлень', pl:'opłaconych zamówień', en:'paid orders'}) + '</span></div>' +
      '<div class="stat"><b>' + conv + '%</b><span>' + tx({uk:'реєстрацій → курс', pl:'rejestracji → kurs', en:'signups → course'}) + '</span></div></div>' +
      '<div class="stats"><div class="stat"><b>' + (dau[todayStr()] || 0) + '</b><span>' + tx({uk:'активних сьогодні', pl:'aktywnych dziś', en:'active today'}) + '</span></div><div class="stat"><b>' + orders.filter(function (o) { return o.status !== 'paid'; }).length + '</b><span>' + tx({uk:'кинутих кошиків', pl:'porzuconych koszyków', en:'abandoned checkouts'}) + '</span></div><div class="stat"><b>' + (Object.keys(lvls).map(function (k) { return k + ': ' + lvls[k]; }).join(' · ') || '—') + '</b><span>' + tx({uk:'рівні з тесту', pl:'poziomy z testu', en:'test levels'}) + '</span></div></div>' +
      '<h3>' + tx({uk:'Воронка уроків (скільки учнів пройшли кожен урок)', pl:'Lejek lekcji (ilu uczniów przeszło każdą lekcję)', en:'Lesson funnel (students per lesson)'}) + '</h3><div class="rows">' + funnels + '</div>' +
      '<h3>' + tx({uk:'Останні замовлення', pl:'Ostatnie zamówienia', en:'Latest orders'}) + '</h3><div class="tbl-wrap"><table class="tbl"><tr><th>' + tx({uk:'Дата', pl:'Data', en:'Date'}) + '</th><th>E-mail</th><th>' + tx({uk:'Що', pl:'Co', en:'What'}) + '</th><th>' + tx({uk:'Сума', pl:'Kwota', en:'Amount'}) + '</th><th>' + tx({uk:'Статус', pl:'Status', en:'Status'}) + '</th><th>' + tx({uk:'Ключ', pl:'Klucz', en:'Key'}) + '</th></tr>' +
      (orders.slice(0, 50).map(function (o) { return '<tr><td>' + fmtDate(o.created_at) + '</td><td>' + esc(o.email || '') + '</td><td>' + esc(o.bundle ? tx({uk:'Пакет', pl:'Pakiet', en:'Bundle'}) : cname(o.course_id)) + '</td><td>' + ((+o.amount || 0) / 100).toFixed(2) + ' zł</td><td>' + (o.status === 'paid' ? '✅' : '⏳') + '</td><td><code>' + esc(o.key_code || '') + '</code></td></tr>'; }).join('') || '<tr><td colspan="6" class="muted">' + tx({uk:'Ще немає замовлень', pl:'Brak zamówień', en:'No orders yet'}) + '</td></tr>') + '</table></div></div>';
  });
}

/* =====================================================================
   2026-10-22: друзі й дует, рейтинг, питання викладачу, подарунки, реферали,
   відгуки, «де кидають», перевірка курсів, пошук-заміна, підтримка, звіт за місяць, RODO
   ===================================================================== */
function L3(uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); }
function SB() { return API.sb || null; }
function needSb(body) { if (SB()) return false; (body || $app).innerHTML = '<div class="page"><div class="empty">' + L3('Доступно лише з базою Supabase.', 'Dostępne tylko z bazą Supabase.', 'Requires Supabase.') + '</div></div>'; return true; }
function rpc(name, args) { return SB().rpc(name, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; }); }
function q(pr) { return pr.then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; }); }
function plain(s) { return String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
function siteUrl() { return (window.MOVILANG_SITE && window.MOVILANG_SITE.URL) || (location.origin + location.pathname.replace(/index\.html$/, '')); }
var ME_PROF = null;
function myProf(force) {
  if (!USER || !SB()) return Promise.resolve(null);
  if (ME_PROF && !force) return Promise.resolve(ME_PROF);
  return q(SB().from('profiles').select('id,nick,friend_code,ref_credits,referred_by,marketing,created_at').eq('id', USER.id).maybeSingle()).then(function (p) { ME_PROF = p; return p; });
}

/* ---------- реферальне посилання / посилання для дуету: ?ref=CODE ---------- */
(function () { var m = location.search.match(/[?&]ref=([A-Za-z0-9]{4,10})/); if (m) lsSet('ml_ref', m[1].toUpperCase()); })();
function applyRef() {
  var code = lsGet('ml_ref', null); if (!code || !USER || !SB()) return;
  rpc('claim_referral', {p_code:code}).catch(function () { return false; }).then(function (ok) {
    return rpc('add_friend', {p_code:code}).then(function (nick) { lsSet('ml_ref', null); toast(L3('Ви тепер друзі з ', 'Jesteście teraz znajomymi: ', 'You are now friends with ') + nick + (ok ? L3(' · −20% на першу покупку!', ' · −20% na pierwszy zakup!', ' · −20% off your first purchase!') : '')); }).catch(function () { lsSet('ml_ref', null); });
  });
}

/* ---------- сесії уроків ---------- */
var SESS = null;
function sessTrack(lid, n, total, fin) {
  if (!USER || !SB() || API.mode === 'demo') return;
  if (!SESS || SESS.lid !== lid || SESS.fin) {
    if (fin) return;
    SESS = {lid:lid, id:null, last:n, fin:false, p:null};
    SESS.p = SB().from('lesson_sessions').insert({user_id:USER.id, lesson_id:lid, target:TARGET, last_task:n, total:total}).select('id').single().then(function (r) { if (r.data) SESS.id = r.data.id; }).catch(function () {});
    return;
  }
  if (!fin && n <= SESS.last) return;
  SESS.last = Math.max(SESS.last, n); if (fin) SESS.fin = true;
  var s = SESS; Promise.resolve(s.p).then(function () { if (s.id) SB().from('lesson_sessions').update({last_task:s.last, finished:!!fin, updated_at:new Date().toISOString()}).eq('id', s.id).then(function () {}); });
}

/* ---------- «Не зрозумів» → питання викладачу ---------- */
var ASK_CTX = null;
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-ask-lid]'); if (!b) return;
  e.preventDefault();
  if (!USER) { toast(L3('Увійди, щоб поставити питання викладачу.', 'Zaloguj się, aby zadać pytanie lektorowi.', 'Log in to ask the teacher.'), 'info'); return; }
  var n = +b.dataset.askN, tk = ASK_CTX && ASK_CTX.lid === b.dataset.askLid ? ASK_CTX.tasks[n] : null, tq = tk ? plain(lf(tk, 'q')).slice(0, 300) : '';
  var w = mbox('<h3>❓ ' + L3('Питання викладачу', 'Pytanie do lektora', 'Ask the teacher') + '</h3>' + (tq ? '<p class="muted small" style="margin:8px 0">' + esc(tq) + '</p>' : '') +
    '<textarea class="inp-s" id="askTx" rows="4" style="width:100%" placeholder="' + esc(L3('Що саме незрозуміло? Напиши своїми словами.', 'Co dokładnie jest niejasne? Napisz własnymi słowami.', 'What exactly is unclear? Write in your own words.')) + '"></textarea>' +
    '<p class="hint" style="margin:6px 0 12px">' + L3('Відповідь прийде на пошту і з\'явиться в кабінеті (зазвичай до 24 год).', 'Odpowiedź przyjdzie e-mailem i pojawi się w kabinecie (zwykle do 24 h).', 'The answer will arrive by e-mail and in your dashboard (usually within 24 h).') + '</p>' +
    '<div class="row" style="justify-content:flex-end"><button class="btn btn-red" type="button" id="askGo">' + L3('Надіслати', 'Wyślij', 'Send') + '</button></div>');
  w.querySelector('#askGo').onclick = function () {
    var txt = w.querySelector('#askTx').value.trim(); if (txt.length < 5) { toast(L3('Напиши трохи більше.', 'Napisz trochę więcej.', 'Write a bit more.'), 'err'); return; }
    if (!SB()) { w.remove(); toast(L3('Надіслано (демо).', 'Wysłano (demo).', 'Sent (demo).')); return; }
    q(SB().from('questions').insert({user_id:USER.id, email:USER.email, lesson_id:b.dataset.askLid, target:TARGET, task_n:n, task_q:tq, text:txt.slice(0, 2000)})).then(function () { w.remove(); toast(L3('Питання надіслано! Відповімо найближчим часом.', 'Pytanie wysłane! Odpowiemy wkrótce.', 'Question sent! We\'ll reply soon.')); }).catch(function (er) { toast(er.message, 'err'); });
  };
});

/* ---------- друзі й дует ---------- */
function viewFriends() {
  if (!requireUser()) return Promise.resolve(); if (needSb()) return Promise.resolve();
  return Promise.all([myProf(true), rpc('my_friends'), rpc('ml_points', {p_uid:USER.id, p_since:new Date(Date.now() - 7 * 864e5).toISOString()}).catch(function () { return 0; }), q(SB().from('progress').select('lesson_id', {count:'exact', head:true}).eq('user_id', USER.id)).catch(function () { return null; })]).then(function (r) {
    var p = r[0] || {}, fr = r[1] || [], myPts = r[2] || 0, link = siteUrl().replace(/\/$/, '') + '/?ref=' + p.friend_code + '#/register';
    var max = Math.max.apply(null, fr.map(function (f) { return f.week_points; }).concat([myPts, 1]));
    var bar = function (name, pts, sub, me) { return '<div class="frow2' + (me ? ' me' : '') + '"><div><b>' + esc(name) + '</b><div class="muted small">' + sub + '</div></div><div class="fbar"><i style="width:' + Math.round(pts / max * 100) + '%"></i></div><b>' + pts + '</b></div>'; };
    $app.innerHTML = '<div class="page"><div class="sec-head"><div class="eyebrow">' + L3('Дует', 'Duet', 'Duo') + '</div><h2>' + L3('Вчися разом із другом', 'Ucz się razem z przyjacielem', 'Learn together with a friend') + '</h2><p class="lead">' + L3('Проходьте курси паралельно, бачте прогрес одне одного і змагайтеся за очки тижня.', 'Przechodźcie kursy równolegle, widźcie swoje postępy i rywalizujcie o punkty tygodnia.', 'Take courses side by side, see each other\'s progress and compete for weekly points.') + '</p></div>' +
      '<div class="rows"><div class="panel"><h3>' + L3('Твій профіль', 'Twój profil', 'Your profile') + '</h3>' +
        '<label class="fl">' + L3('Нік (видно друзям і в рейтингу)', 'Nick (widoczny dla znajomych i w rankingu)', 'Nickname (visible to friends and on the leaderboard)') + '<div class="row"><input class="inp-s" id="nkIn" maxlength="20" value="' + esc(p.nick || '') + '"><button class="btn btn-ghost btn-sm" type="button" id="nkGo">' + L3('Зберегти', 'Zapisz', 'Save') + '</button></div></label>' +
        '<p style="margin-top:14px">' + L3('Твій код друга:', 'Twój kod znajomego:', 'Your friend code:') + ' <b class="keycode" style="font-size:20px">' + esc(p.friend_code || '') + '</b></p>' +
        '<label class="fl">' + L3('Посилання-запрошення', 'Link z zaproszeniem', 'Invite link') + '<div class="row"><input class="inp-s" id="lnk" readonly value="' + esc(link) + '"><button class="btn btn-red btn-sm" type="button" id="lnkCp">' + L3('Копіювати', 'Kopiuj', 'Copy') + '</button></div></label>' +
        '<div class="refbox"><b>🎁 ' + L3('Запроси друга — обом знижка', 'Zaproś znajomego — zniżka dla obojga', 'Invite a friend — you both save') + '</b><p class="muted small">' + L3('Друг отримує −20% на першу покупку, а ти — −20% на наступну за кожного друга, який купив курс.', 'Znajomy dostaje −20% na pierwszy zakup, a Ty −20% na kolejny za każdego znajomego, który kupił kurs.', 'Your friend gets −20% on their first purchase, and you get −20% on your next one for every friend who buys.') + '</p><p>' + L3('Твої бонуси:', 'Twoje bonusy:', 'Your bonuses:') + ' <b>' + (p.ref_credits || 0) + '</b> × −20%</p></div></div>' +
      '<div class="panel"><h3>' + L3('Додати друга за кодом', 'Dodaj znajomego po kodzie', 'Add a friend by code') + '</h3><div class="row"><input class="inp-s" id="frCode" maxlength="10" placeholder="ABC123" style="text-transform:uppercase"><button class="btn btn-red btn-sm" type="button" id="frAdd">' + L3('Додати', 'Dodaj', 'Add') + '</button></div>' +
        '<h3 style="margin-top:20px">' + L3('Очки за 7 днів', 'Punkty z 7 dni', 'Points, last 7 days') + '</h3><div class="duo">' +
        bar(p.nick || L3('Я', 'Ja', 'Me'), myPts, L3('це ти', 'to Ty', 'that\'s you'), true) +
        fr.map(function (f) { return bar(f.nick, f.week_points, (f.course ? esc(f.course) + ' · ' : '') + f.lessons + ' ' + L3('уроків', 'lekcji', 'lessons') + ' · ' + (f.last_active ? L3('активність ', 'aktywność ', 'active ') + fmtDate(f.last_active) : L3('ще не почав(ла)', 'jeszcze nie zaczął(-ęła)', 'not started yet')) + ' · <button type="button" class="linkbtn" data-unfr="' + esc(f.friend_id) + '">' + L3('прибрати', 'usuń', 'remove') + '</button>', false); }).join('') +
        (fr.length ? '' : '<p class="muted small">' + L3('Поки що друзів немає. Надішли посилання або код!', 'Na razie brak znajomych. Wyślij link albo kod!', 'No friends yet. Send your link or code!') + '</p>') +
        '</div><p style="margin-top:14px"><a href="#/top">🏆 ' + L3('Рейтинг тижня', 'Ranking tygodnia', 'Weekly leaderboard') + ' →</a></p></div></div></div>';
    document.getElementById('nkGo').onclick = function () { rpc('set_my_nick', {p_nick:document.getElementById('nkIn').value}).then(function (n) { ME_PROF = null; toast(L3('Нік збережено: ', 'Nick zapisany: ', 'Nickname saved: ') + n); }).catch(function (e) { toast(e.message, 'err'); }); };
    document.getElementById('lnkCp').onclick = function () { var i = document.getElementById('lnk'); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } toast(L3('Скопійовано', 'Skopiowano', 'Copied')); };
    document.getElementById('frAdd').onclick = function () { rpc('add_friend', {p_code:document.getElementById('frCode').value}).then(function (n) { toast(L3('Додано: ', 'Dodano: ', 'Added: ') + n); route(); }).catch(function (e) { toast(e.message, 'err'); }); };
    $app.querySelectorAll('[data-unfr]').forEach(function (b) { b.onclick = function () { var id = b.dataset.unfr; Promise.all([SB().from('friendships').delete().eq('user_id', USER.id).eq('friend_id', id), SB().from('friendships').delete().eq('user_id', id).eq('friend_id', USER.id)]).then(function () { route(); }); }; });
  });
}

/* ---------- рейтинг тижня ---------- */
function viewTop() {
  if (needSb()) return Promise.resolve();
  return Promise.all([rpc('leaderboard_week'), myProf()]).then(function (r) {
    var rows = r[0] || [], p = r[1], medal = ['🥇', '🥈', '🥉'];
    $app.innerHTML = '<div class="page"><div class="sec-head"><div class="eyebrow">' + L3('Рейтинг', 'Ranking', 'Leaderboard') + '</div><h2>🏆 ' + L3('Найкращі за 7 днів', 'Najlepsi z 7 dni', 'Top of the last 7 days') + '</h2><p class="lead">' + L3('10 очок за кожен урок + бонус за бал. Видно лише ніки.', '10 punktów za każdą lekcję + bonus za wynik. Widoczne są tylko nicki.', '10 points per lesson + a score bonus. Only nicknames are shown.') + '</p></div>' +
      (USER && p && !p.nick ? '<div class="panel" style="margin-bottom:16px">💡 ' + L3('Обери нік, щоб тебе впізнали в рейтингу:', 'Wybierz nick, by Cię rozpoznano w rankingu:', 'Pick a nickname to be recognised on the board:') + ' <a href="#/friends">' + L3('налаштувати', 'ustaw', 'set it') + '</a></div>' : '') +
      '<div class="panel"><table class="tbl lboard"><tr><th>#</th><th>' + L3('Нік', 'Nick', 'Nickname') + '</th><th>' + L3('Уроків', 'Lekcji', 'Lessons') + '</th><th>' + L3('Очки', 'Punkty', 'Points') + '</th></tr>' +
      (rows.map(function (x, i) { return '<tr' + (x.me ? ' class="me"' : '') + '><td>' + (medal[i] || i + 1) + '</td><td><b>' + esc(x.nick) + '</b>' + (x.me ? ' ← ' + L3('ти', 'Ty', 'you') : '') + '</td><td>' + x.lessons + '</td><td><b>' + x.points + '</b></td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">' + L3('Цього тижня ще ніхто не пройшов урок. Будь першим!', 'W tym tygodniu nikt jeszcze nie ukończył lekcji. Bądź pierwszy!', 'Nobody has finished a lesson this week. Be the first!') + '</td></tr>') +
      '</table></div><p style="margin-top:14px"><a href="#/friends">👥 ' + L3('Змагайся з друзями', 'Rywalizuj ze znajomymi', 'Compete with friends') + ' →</a></p></div>';
  });
}

/* ---------- подарунковий сертифікат ---------- */
var _startCheckout = startCheckout;
startCheckout = function (courseId, bundle, extra) {
  if (!extra) return _startCheckout(courseId, bundle);
  if (!USER) { lsSet('ml_after_login', null); location.hash = '#/register'; toast(L3('Спершу увійди — подарунок прив\'яжемо до твого замовлення.', 'Najpierw się zaloguj — prezent przypiszemy do Twojego zamówienia.', 'Log in first — the gift will be tied to your order.'), 'info'); return; }
  if (API.mode === 'demo' || !API.token) { location.hash = '#/buy'; return; }
  toast(L3('Відкриваю оплату…', 'Otwieram płatność…', 'Opening checkout…'), 'info');
  API.token().then(function (tk) { return fetch(cfg.SUPABASE_URL + '/functions/v1/checkout', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + tk, apikey:cfg.SUPABASE_ANON_KEY}, body:JSON.stringify(Object.assign(bundle ? {bundle:true} : {course_id:courseId}, extra))}); })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.url) throw new Error(j.error || 'HTTP ' + r.status); return j; }); })
    .then(function (j) { location.href = j.url; }).catch(function (e) { toast(e.message, 'err'); });
};
function viewGift(pre) {
  return API.listCourses(false).then(function (cs) {
    var price = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
    $app.innerHTML = '<div class="page"><div class="sec-head"><div class="eyebrow">🎁 ' + L3('Подарунок', 'Prezent', 'Gift') + '</div><h2>' + L3('Подаруй курс близькій людині', 'Podaruj kurs bliskiej osobie', 'Give a course as a gift') + '</h2><p class="lead">' + L3('Після оплати ти отримаєш код і листівку для друку. Можемо також надіслати лист отримувачу.', 'Po opłaceniu dostaniesz kod i kartkę do wydruku. Możemy też wysłać e-mail do obdarowanego.', 'After payment you get a code and a printable card. We can also e-mail the recipient.') + '</p></div>' +
      '<div class="panel giftform"><label class="fl">' + L3('Що даруємо', 'Co dajemy', 'What to give') + '<select class="inp-s" id="gWhat"><option value="bundle">' + L3('Усі курси (пакет)', 'Wszystkie kursy (pakiet)', 'All courses (bundle)') + ' — ' + esc(price) + '</option>' + cs.filter(function (c) { return !isFreeCourse(c); }).map(function (c) { return '<option value="' + esc(c.id) + '"' + (pre === c.id ? ' selected' : '') + '>' + esc(tr(c, 'title')) + ' — ' + esc(c.price) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fl">' + L3('E-mail отримувача (необов\'язково)', 'E-mail obdarowanego (opcjonalnie)', 'Recipient e-mail (optional)') + '<input class="inp-s" id="gTo" type="email" placeholder="friend@gmail.com"></label>' +
      '<label class="fl">' + L3('Побажання (до 300 символів)', 'Życzenia (do 300 znaków)', 'Message (up to 300 characters)') + '<textarea class="inp-s" id="gMsg" rows="3" maxlength="300"></textarea></label>' +
      '<button class="btn btn-red" type="button" id="gGo">🎁 ' + L3('Оплатити подарунок', 'Zapłać za prezent', 'Pay for the gift') + '</button><small class="muted">' + L3('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + '</small></div></div>';
    document.getElementById('gGo').onclick = function () { var v = document.getElementById('gWhat').value; startCheckout(v === 'bundle' ? null : v, v === 'bundle', {gift:true, gift_to:document.getElementById('gTo').value.trim(), gift_msg:document.getElementById('gMsg').value.trim()}); };
  });
}
function giftCardHtml(o, what) {
  return '<div class="giftcard" id="giftCard"><div class="gc-top">🎁 MoviLang</div><h2>' + L3('Подарунок для тебе!', 'Prezent dla Ciebie!', 'A gift for you!') + '</h2><p class="gc-what">' + esc(what) + '</p>' + (o.gift_msg ? '<blockquote>' + esc(o.gift_msg) + '</blockquote>' : '') +
    '<p class="muted small">' + L3('Твій код:', 'Twój kod:', 'Your code:') + '</p><p class="keycode">' + esc(String(o.key_code || '').replace(/(.{4})(?=.)/g, '$1-')) + '</p><p class="small">' + esc(siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '')) + ' → ' + L3('Кабінет → Активувати ключ', 'Kabinet → Aktywuj klucz', 'Dashboard → Activate key') + '</p></div>' +
    '<div class="row" style="justify-content:center"><button class="btn btn-red" type="button" data-print="gift">🖨 ' + L3('Друкувати листівку', 'Drukuj kartkę', 'Print the card') + '</button><a class="btn btn-ghost" href="#/cabinet">' + L3('Мій кабінет', 'Mój kabinet', 'My dashboard') + '</a></div>';
}
var _viewPaid = viewPaid;
viewPaid = function (sid) {
  return Promise.resolve(_viewPaid(sid)).then(function () {
    if (!SB()) return; var tries = 0;
    (function chk() { SB().from('orders').select('*').eq('session_id', sid).maybeSingle().then(function (r) { var o = r.data; if (o && o.gift && o.status === 'paid') { API.listCourses(false).then(function (cs) { var c = cs.filter(function (x) { return x.id === o.course_id; })[0]; var box = $app.querySelector('.paid'); if (box) box.innerHTML = giftCardHtml(o, o.bundle ? L3('Усі курси MoviLang', 'Wszystkie kursy MoviLang', 'All MoviLang courses') : (c ? tr(c, 'title') : '')); }); } else if (o && o.gift && ++tries < 40) setTimeout(chk, 2600); }); })();
  });
};

/* ---------- відгуки ---------- */
function stars(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
function reviewPrompt(host, c, stage) {
  if (!SB() || !c) return;
  q(SB().from('reviews').select('id').eq('user_id', USER.id).eq('course_id', c.id).eq('stage', stage)).then(function (rows) {
    if (rows && rows.length) return;
    var box = document.createElement('div'); box.className = 'panel revbox';
    box.innerHTML = '<h3>' + (stage === 36 ? L3('Курс завершено! Як враження?', 'Kurs ukończony! Jakie wrażenia?', 'Course finished! How was it?') : L3('Як тобі курс поки що?', 'Jak Ci się podoba kurs?', 'How do you like the course so far?')) + '</h3><div class="starpick">' + [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" data-st="' + i + '">★</button>'; }).join('') + '</div><textarea class="inp-s" id="rvTx" rows="3" maxlength="800" placeholder="' + esc(L3('Кілька слів (необов\'язково)', 'Kilka słów (opcjonalnie)', 'A few words (optional)')) + '"></textarea><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-red btn-sm" type="button" id="rvGo" disabled>' + L3('Надіслати відгук', 'Wyślij opinię', 'Send review') + '</button></div>';
    host.appendChild(box); var rating = 0;
    box.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { rating = +b.dataset.st; box.querySelectorAll('[data-st]').forEach(function (x) { x.classList.toggle('on', +x.dataset.st <= rating); }); box.querySelector('#rvGo').disabled = false; }; });
    box.querySelector('#rvGo').onclick = function () { q(SB().from('reviews').insert({user_id:USER.id, course_id:c.id, stage:stage, rating:rating, text:box.querySelector('#rvTx').value.trim() || null})).then(function () { box.innerHTML = '<p>💛 ' + L3('Дякуємо за відгук!', 'Dziękujemy za opinię!', 'Thanks for your review!') + '</p>'; }).catch(function (e) { toast(e.message, 'err'); }); };
  }).catch(function () {});
}
var _viewCourse = viewCourse;
viewCourse = function (id) {
  return Promise.resolve(_viewCourse(id)).then(function () {
    var host = $app.querySelector('.mcard'); if (!host) return;
    var buy = $app.querySelector('.mhead-info .row'); if (buy) buy.insertAdjacentHTML('beforeend', '<a class="btn btn-ghost" href="#/gift/' + esc(id) + '">🎁 ' + L3('Подарувати', 'Podaruj', 'Gift it') + '</a>');
    if (!SB()) return;
    rpc('course_reviews', {p_course:id}).then(function (rv) {
      if (!rv || !rv.length) return;
      var avg = rv.reduce(function (a, x) { return a + x.rating; }, 0) / rv.length;
      host.insertAdjacentHTML('beforeend', '<div class="panel reviews"><h3>' + L3('Відгуки учнів', 'Opinie uczniów', 'Student reviews') + ' · <span class="stars">' + stars(Math.round(avg)) + '</span> ' + avg.toFixed(1) + ' (' + rv.length + ')</h3><div class="revlist">' + rv.map(function (x) { return '<div class="rev"><div><b>' + esc(x.nick) + '</b> <span class="stars">' + stars(x.rating) + '</span></div>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '<span class="muted small">' + fmtDate(x.created_at) + '</span></div>'; }).join('') + '</div></div>');
    }).catch(function () {});
  });
};

/* ---------- підтримка й повернення ---------- */
var TK_KIND = {question:['Питання', 'Pytanie', 'Question'], refund:['Повернення коштів', 'Zwrot pieniędzy', 'Refund'], bug:['Помилка на сайті', 'Błąd na stronie', 'Bug'], other:['Інше', 'Inne', 'Other']};
var TK_ST = {new:['Нове', 'Nowe', 'New'], in_progress:['В роботі', 'W toku', 'In progress'], resolved:['Вирішено', 'Rozwiązane', 'Resolved'], refunded:['Кошти повернено', 'Zwrócono pieniądze', 'Refunded'], rejected:['Відхилено', 'Odrzucone', 'Rejected']};
function kl(m, k) { var a = m[k] || [k, k, k]; return L3(a[0], a[1], a[2]); }
function viewSupport() {
  if (!requireUser()) return Promise.resolve(); if (needSb()) return Promise.resolve();
  return Promise.all([q(SB().from('orders').select('*').eq('user_id', USER.id).eq('status', 'paid').order('paid_at', {ascending:false})), q(SB().from('tickets').select('*').eq('user_id', USER.id).order('created_at', {ascending:false})), API.listCourses(true)]).then(function (r) {
    var orders = r[0] || [], tks = r[1] || [], cs = r[2], cn = function (o) { if (o.bundle) return L3('Пакет', 'Pakiet', 'Bundle'); var c = cs.filter(function (x) { return x.id === o.course_id; })[0]; return c ? tr(c, 'title') : '—'; };
    $app.innerHTML = '<div class="page"><div class="sec-head"><div class="eyebrow">' + L3('Підтримка', 'Pomoc', 'Support') + '</div><h2>' + L3('Чим допомогти?', 'Jak możemy pomóc?', 'How can we help?') + '</h2><p class="lead">' + L3('Повернення коштів можливе протягом 14 днів після покупки, якщо пройдено не більше 2 уроків курсу.', 'Zwrot pieniędzy jest możliwy w ciągu 14 dni od zakupu, jeśli ukończono nie więcej niż 2 lekcje kursu.', 'Refunds are available within 14 days of purchase if no more than 2 lessons have been completed.') + ' <a href="/terms.html" target="_blank">' + L3('Правила', 'Regulamin', 'Terms') + '</a></p></div>' +
      '<div class="rows"><div class="panel"><label class="fl">' + L3('Тема', 'Temat', 'Topic') + '<select class="inp-s" id="tkK">' + Object.keys(TK_KIND).map(function (k) { return '<option value="' + k + '">' + kl(TK_KIND, k) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fl" id="tkOW" hidden>' + L3('Замовлення', 'Zamówienie', 'Order') + '<select class="inp-s" id="tkO">' + (orders.map(function (o) { return '<option value="' + esc(o.id) + '">' + fmtDate(o.paid_at) + ' · ' + esc(cn(o)) + ' · ' + ((+o.amount || 0) / 100).toFixed(2) + ' zł</option>'; }).join('') || '<option value="">' + L3('Немає оплачених замовлень', 'Brak opłaconych zamówień', 'No paid orders') + '</option>') + '</select></label>' +
      '<label class="fl">' + L3('Опиши ситуацію', 'Opisz sytuację', 'Describe the issue') + '<textarea class="inp-s" id="tkT" rows="5" maxlength="3000"></textarea></label><button class="btn btn-red" type="button" id="tkGo">' + L3('Надіслати', 'Wyślij', 'Send') + '</button></div>' +
      '<div class="panel"><h3>' + L3('Мої звернення', 'Moje zgłoszenia', 'My requests') + '</h3>' + (tks.map(function (x) { return '<div class="tk"><div class="row" style="justify-content:space-between"><b>' + kl(TK_KIND, x.kind) + '</b><span class="pill">' + kl(TK_ST, x.status) + '</span></div><p class="small">' + esc(x.text) + '</p>' + (x.admin_note ? '<p class="small tk-ans">💬 ' + esc(x.admin_note) + '</p>' : '') + '<span class="muted small">' + fmtDate(x.created_at) + '</span></div>'; }).join('') || '<p class="muted small">' + L3('Звернень ще немає.', 'Brak zgłoszeń.', 'No requests yet.') + '</p>') + '</div></div></div>';
    var k = document.getElementById('tkK'); k.onchange = function () { document.getElementById('tkOW').hidden = k.value !== 'refund'; };
    document.getElementById('tkGo').onclick = function () {
      var txt = document.getElementById('tkT').value.trim(); if (txt.length < 5) { toast(L3('Опиши трохи детальніше.', 'Opisz trochę dokładniej.', 'Please add a bit more detail.'), 'err'); return; }
      q(SB().from('tickets').insert({user_id:USER.id, email:USER.email, kind:k.value, order_id:k.value === 'refund' ? (document.getElementById('tkO').value || null) : null, text:txt})).then(function () { toast(L3('Надіслано! Відповімо на пошту.', 'Wysłano! Odpowiemy e-mailem.', 'Sent! We\'ll reply by e-mail.')); route(); }).catch(function (e) { toast(e.message, 'err'); });
    };
  });
}

/* ---------- кабінет: швидкі посилання, відповіді викладача, підписка ---------- */
var _viewCabinet2 = viewCabinet;
viewCabinet = function () {
  return Promise.resolve(_viewCabinet2()).then(function () {
    var main = document.querySelector('.dmain'); if (!main || !USER) return;
    var tw = main.querySelector('.today-wrap'), box = document.createElement('div'); box.className = 'quicklinks';
    box.innerHTML = '<a href="#/friends">👥 ' + L3('Друзі й дует', 'Znajomi i duet', 'Friends & duo') + '</a><a href="#/top">🏆 ' + L3('Рейтинг', 'Ranking', 'Leaderboard') + '</a><a href="#/gift">🎁 ' + L3('Подарувати курс', 'Podaruj kurs', 'Gift a course') + '</a><a href="#/support">🛟 ' + L3('Підтримка', 'Pomoc', 'Support') + '</a>';
    if (tw && tw.nextSibling) main.insertBefore(box, tw.nextSibling); else main.insertBefore(box, main.firstChild);
    applyRef();
    if (!SB()) return;
    Promise.all([q(SB().from('questions').select('*').eq('user_id', USER.id).order('created_at', {ascending:false}).limit(20)), myProf(true)]).then(function (r) {
      var qs = r[0] || [], p = r[1] || {};
      var html = '';
      if (qs.length) html += '<div class="panel qans"><h3>❓ ' + L3('Мої питання викладачу', 'Moje pytania do lektora', 'My questions to the teacher') + '</h3>' + qs.map(function (x) { return '<div class="qa' + (x.answer && !x.seen ? ' new' : '') + '"><p class="small"><b>' + L3('Ти:', 'Ty:', 'You:') + '</b> ' + esc(x.text) + '</p>' + (x.answer ? '<p class="small tk-ans">💬 ' + esc(x.answer) + '</p>' : '<p class="muted small">⏳ ' + L3('чекає на відповідь', 'czeka na odpowiedź', 'waiting for an answer') + '</p>') + (x.lesson_id ? '<a class="small" href="#/lesson/' + esc(x.lesson_id) + '">' + L3('до уроку', 'do lekcji', 'to the lesson') + ' →</a>' : '') + '</div>'; }).join('') + '</div>';
      html += '<label class="small muted mkt"><input type="checkbox" id="mkt"' + (p.marketing !== false ? ' checked' : '') + '> ' + L3('Надсилати мені нагадування й новини на пошту', 'Wysyłaj mi przypomnienia i nowości e-mailem', 'Send me reminders and news by e-mail') + '</label>';
      main.insertAdjacentHTML('beforeend', html);
      var unseen = qs.filter(function (x) { return x.answer && !x.seen; }).map(function (x) { return x.id; });
      if (unseen.length) { toast(L3('Викладач відповів на твоє питання!', 'Lektor odpowiedział na Twoje pytanie!', 'The teacher answered your question!')); SB().from('questions').update({seen:true}).in('id', unseen).then(function () {}); }
      var m = document.getElementById('mkt'); if (m) m.onchange = function () { rpc('set_marketing', {p_on:m.checked}).then(function () { toast(L3('Збережено', 'Zapisano', 'Saved')); }); };
    }).catch(function () {});
  });
};

/* =================== АДМІН =================== */
var _viewAdmin = viewAdmin;
var ADM_EXTRA = {questions:['❓ Питання', '❓ Pytania', '❓ Questions'], support:['🛟 Підтримка', '🛟 Pomoc', '🛟 Support'], reviews:['⭐ Відгуки', '⭐ Opinie', '⭐ Reviews'], drops:['🚪 Де кидають', '🚪 Gdzie porzucają', '🚪 Drop-offs'], report:['💰 Звіт за місяць', '💰 Raport miesięczny', '💰 Monthly report'], check:['🧪 Перевірка курсів', '🧪 Kontrola kursów', '🧪 Course check']};
viewAdmin = function () {
  if (ADM_EXTRA[adminTab]) {
    var keep = adminTab; adminTab = '_shell'; /* sama rama panelu, bez ładowania statystyk przed właściwą zakładką */
    return Promise.resolve(_viewAdmin()).then(function () { adminTab = keep; admExtraTabs(); var body = document.getElementById('adminBody'); if (!body) return; body.innerHTML = '<p class="muted">…</p>'; $app.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.t === keep); b.setAttribute('aria-selected', b.dataset.t === keep); });
      var f = {questions:admQuestions, support:admSupport, reviews:admReviews, drops:admDrops, report:admReport, check:admCheck}[keep]; return f(body).catch(function (e) { body.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }); });
  }
  return Promise.resolve(_viewAdmin()).then(admExtraTabs);
};
function admExtraTabs() {
  var tabs = $app.querySelector('.tabs'); if (!tabs || tabs.dataset.x) return; tabs.dataset.x = 1;
  Object.keys(ADM_EXTRA).forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tab' + (adminTab === k ? ' on' : ''); b.dataset.t = k; b.setAttribute('role', 'tab'); b.textContent = document.documentElement.hasAttribute('data-ek') ? kl(ADM_EXTRA, k).replace(/^[^\p{L}]+/u, '') : kl(ADM_EXTRA, k); b.onclick = function () { adminTab = k; ADM_UID = null; viewAdmin(); }; tabs.appendChild(b); });
  if (!SB()) return;
  Promise.all([SB().from('questions').select('id', {count:'exact', head:true}).eq('status', 'new'), SB().from('tickets').select('id', {count:'exact', head:true}).eq('status', 'new'), SB().from('reviews').select('id', {count:'exact', head:true}).eq('approved', false)]).then(function (r) {
    [['questions', r[0].count], ['support', r[1].count], ['reviews', r[2].count]].forEach(function (x) { var b = tabs.querySelector('[data-t="' + x[0] + '"]'); if (b && x[1]) b.insertAdjacentHTML('beforeend', ' <span class="cnt">' + x[1] + '</span>'); });
  });
}
function lessonMap() { return q(SB().from('lessons').select('id,num,course_id,title,title_pl')).then(function (ls) { var m = {}; (ls || []).forEach(function (l) { m[l.id] = l; }); return m; }); }

function admQuestions(body) {
  if (needSb(body)) return Promise.resolve();
  return Promise.all([q(SB().from('questions').select('*').order('status', {ascending:false}).order('created_at', {ascending:false}).limit(200)), lessonMap()]).then(function (r) {
    var qs = r[0] || [], lm = r[1]; qs.sort(function (a, b) { return (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1); });
    body.innerHTML = '<p class="hint">' + L3('Після відповіді учень побачить її в кабінеті й отримає лист (якщо налаштовано RESEND_API_KEY).', 'Po odpowiedzi uczeń zobaczy ją w kabinecie i dostanie e-mail (jeśli ustawiono RESEND_API_KEY).', 'The student sees the answer in the dashboard and gets an e-mail (if RESEND_API_KEY is set).') + '</p>' +
      (qs.map(function (x) { var l = lm[x.lesson_id]; return '<div class="panel qadm' + (x.status === 'new' ? ' new' : '') + '" data-qid="' + x.id + '"><div class="row" style="justify-content:space-between"><span class="small muted">' + fmtDate(x.created_at) + ' · ' + esc(x.email || '') + ' · ' + FLAG[x.target || 'en'] + (l ? ' · <a href="#/lesson/' + esc(l.id) + '">' + L3('урок ', 'lekcja ', 'lesson ') + l.num + '</a>, ' + L3('завд. ', 'zad. ', 'task ') + ((x.task_n || 0) + 1) : '') + '</span><span class="pill">' + (x.status === 'new' ? L3('нове', 'nowe', 'new') : L3('відповідь є', 'odpowiedziano', 'answered')) + '</span></div>' + (x.task_q ? '<p class="muted small">📝 ' + esc(x.task_q) + '</p>' : '') + '<p><b>' + esc(x.text) + '</b></p><textarea class="inp-s" rows="3" style="width:100%">' + esc(x.answer || '') + '</textarea><div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn-red btn-sm" type="button" data-qans>' + L3('Відповісти', 'Odpowiedz', 'Answer') + '</button></div></div>'; }).join('') || '<div class="empty">' + L3('Питань ще немає.', 'Brak pytań.', 'No questions yet.') + '</div>');
    body.querySelectorAll('[data-qans]').forEach(function (b) { b.onclick = function () { var box = b.closest('[data-qid]'), id = +box.dataset.qid, ans = box.querySelector('textarea').value.trim(); if (!ans) return;
      q(SB().from('questions').update({answer:ans, status:'answered', answered_at:new Date().toISOString(), seen:false}).eq('id', id)).then(function () {
        API.token().then(function (tk) { return fetch(cfg.SUPABASE_URL + '/functions/v1/mailer', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + tk, apikey:cfg.SUPABASE_ANON_KEY}, body:JSON.stringify({type:'answer', question_id:id})}); }).then(function (r) { toast(r && r.ok ? L3('Відповідь надіслано (і лист теж)', 'Odpowiedź wysłana (i e-mail też)', 'Answer sent (e-mail too)') : L3('Відповідь збережено (лист не надіслано — перевір RESEND_API_KEY)', 'Odpowiedź zapisana (e-mail nie wysłany — sprawdź RESEND_API_KEY)', 'Answer saved (no e-mail — check RESEND_API_KEY)'), r && r.ok ? 'ok' : 'info'); }).catch(function () { toast(L3('Відповідь збережено', 'Odpowiedź zapisana', 'Answer saved')); });
        admQuestions(body);
      }).catch(function (e) { toast(e.message, 'err'); }); }; });
  });
}

function admSupport(body) {
  if (needSb(body)) return Promise.resolve();
  return Promise.all([q(SB().from('tickets').select('*').order('created_at', {ascending:false}).limit(300)), q(SB().from('orders').select('*')), API.listCourses(true), q(SB().from('lessons').select('id,course_id')), q(SB().from('progress').select('user_id,lesson_id,completed_at'))]).then(function (r) {
    var tks = r[0] || [], om = {}, cs = r[2], lc = {}; (r[1] || []).forEach(function (o) { om[o.id] = o; }); (r[3] || []).forEach(function (l) { lc[l.id] = l.course_id; });
    var prog = r[4] || [];
    var cn = function (o) { if (o.bundle) return L3('Пакет', 'Pakiet', 'Bundle'); var c = cs.filter(function (x) { return x.id === o.course_id; })[0]; return c ? tr(c, 'title') : '—'; };
    tks.sort(function (a, b) { return (a.status === 'new' ? 0 : a.status === 'in_progress' ? 1 : 2) - (b.status === 'new' ? 0 : b.status === 'in_progress' ? 1 : 2); });
    body.innerHTML = (tks.map(function (x) { var o = om[x.order_id], done = o ? prog.filter(function (p) { return p.user_id === x.user_id && (o.bundle || lc[p.lesson_id] === o.course_id) && p.completed_at >= o.paid_at; }).length : 0, days = o && o.paid_at ? Math.floor((Date.now() - new Date(o.paid_at)) / 864e5) : null;
      return '<div class="panel tkadm" data-tid="' + x.id + '"><div class="row" style="justify-content:space-between"><b>' + kl(TK_KIND, x.kind) + '</b><span class="small muted">' + fmtDate(x.created_at) + ' · ' + esc(x.email || '') + '</span></div><p>' + esc(x.text) + '</p>' +
        (o ? '<p class="small">🧾 ' + esc(cn(o)) + ' · ' + ((+o.amount || 0) / 100).toFixed(2) + ' zł · ' + L3('оплачено ', 'opłacono ', 'paid ') + fmtDate(o.paid_at) + ' (' + days + ' ' + L3('дн. тому', 'dni temu', 'days ago') + ') · ' + L3('пройдено уроків після покупки: ', 'lekcji po zakupie: ', 'lessons done since purchase: ') + done + ' · ' + L3('статус: ', 'status: ', 'status: ') + esc(o.status) + (days != null && days <= 14 && done <= 2 ? ' · ✅ ' + L3('підпадає під правила повернення', 'kwalifikuje się do zwrotu', 'eligible for refund') : ' · ⚠ ' + L3('поза правилами повернення', 'poza zasadami zwrotu', 'outside refund rules')) + '</p>' : '') +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><select class="inp-s" data-tst style="max-width:200px">' + Object.keys(TK_ST).map(function (k) { return '<option value="' + k + '"' + (x.status === k ? ' selected' : '') + '>' + kl(TK_ST, k) + '</option>'; }).join('') + '</select><input class="inp-s" data-tnote placeholder="' + esc(L3('Відповідь / нотатка (учень бачить)', 'Odpowiedź / notatka (uczeń widzi)', 'Reply / note (student sees it)')) + '" value="' + esc(x.admin_note || '') + '" style="flex:1;min-width:220px"><button class="btn btn-ghost btn-sm" type="button" data-tsave>' + L3('Зберегти', 'Zapisz', 'Save') + '</button>' +
        (o && o.status === 'paid' ? '<button class="btn btn-danger btn-sm" type="button" data-trefund="' + esc(o.id) + '">💸 ' + L3('Повернути кошти', 'Zwróć pieniądze', 'Refund') + '</button>' : '') + '</div></div>'; }).join('') || '<div class="empty">' + L3('Звернень ще немає.', 'Brak zgłoszeń.', 'No tickets yet.') + '</div>');
    body.querySelectorAll('[data-tsave]').forEach(function (b) { b.onclick = function () { var box = b.closest('[data-tid]'); q(SB().from('tickets').update({status:box.querySelector('[data-tst]').value, admin_note:box.querySelector('[data-tnote]').value.trim() || null, updated_at:new Date().toISOString()}).eq('id', +box.dataset.tid)).then(function () { toast(L3('Збережено', 'Zapisano', 'Saved')); }).catch(function (e) { toast(e.message, 'err'); }); }; });
    body.querySelectorAll('[data-trefund]').forEach(function (b) { b.onclick = function () {
      if (!b.dataset.c) { b.dataset.c = 1; b.textContent = L3('Точно? Гроші повернуться, доступ закриється', 'Na pewno? Pieniądze wrócą, dostęp zostanie zamknięty', 'Sure? Money returns, access is revoked'); return; }
      b.disabled = true; var box = b.closest('[data-tid]');
      API.token().then(function (tk) { return fetch(cfg.SUPABASE_URL + '/functions/v1/admin-refund', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + tk, apikey:cfg.SUPABASE_ANON_KEY}, body:JSON.stringify({order_id:b.dataset.trefund, ticket_id:+box.dataset.tid})}); })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); }); }).then(function () { toast(L3('Кошти повернено', 'Pieniądze zwrócone', 'Refunded')); admSupport(body); }).catch(function (e) { b.disabled = false; toast(e.message, 'err'); });
    }; });
  });
}

function admReviews(body) {
  if (needSb(body)) return Promise.resolve();
  return Promise.all([q(SB().from('reviews').select('*').order('created_at', {ascending:false}).limit(300)), API.listCourses(true), q(SB().from('profiles').select('id,email,nick'))]).then(function (r) {
    var rv = r[0] || [], cs = r[1], pm = {}; (r[2] || []).forEach(function (p) { pm[p.id] = p; });
    var cn = function (id) { var c = cs.filter(function (x) { return x.id === id; })[0]; return c ? tr(c, 'title') : '—'; };
    var by = {}; rv.forEach(function (x) { var a = by[x.course_id] = by[x.course_id] || {n:0, s:0}; a.n++; a.s += x.rating; });
    body.innerHTML = '<div class="stats" style="margin-bottom:14px">' + Object.keys(by).map(function (k) { return '<div class="stat"><b>' + (by[k].s / by[k].n).toFixed(1) + ' ★</b><span>' + esc(cn(k)) + ' (' + by[k].n + ')</span></div>'; }).join('') + '</div>' +
      '<p class="hint">' + L3('На сторінці курсу показуються лише схвалені відгуки.', 'Na stronie kursu widać tylko zatwierdzone opinie.', 'Only approved reviews are shown on course pages.') + '</p>' +
      (rv.map(function (x) { var p = pm[x.user_id] || {}; return '<div class="panel" data-rid="' + x.id + '"><div class="row" style="justify-content:space-between"><span><span class="stars">' + stars(x.rating) + '</span> · <b>' + esc(cn(x.course_id)) + '</b> · ' + L3('після уроку ', 'po lekcji ', 'after lesson ') + x.stage + '</span><span class="small muted">' + esc(p.nick || p.email || '') + ' · ' + fmtDate(x.created_at) + '</span></div>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '<div class="row" style="gap:8px"><button class="btn btn-sm ' + (x.approved ? 'btn-ghost' : 'btn-red') + '" type="button" data-rap="' + (x.approved ? 0 : 1) + '">' + (x.approved ? L3('Сховати', 'Ukryj', 'Hide') : L3('Схвалити', 'Zatwierdź', 'Approve')) + '</button><button class="btn btn-danger btn-sm" type="button" data-rdel>' + L3('Видалити', 'Usuń', 'Delete') + '</button></div></div>'; }).join('') || '<div class="empty">' + L3('Відгуків ще немає.', 'Brak opinii.', 'No reviews yet.') + '</div>');
    body.querySelectorAll('[data-rap]').forEach(function (b) { b.onclick = function () { q(SB().from('reviews').update({approved:b.dataset.rap === '1'}).eq('id', +b.closest('[data-rid]').dataset.rid)).then(function () { admReviews(body); }); }; });
    body.querySelectorAll('[data-rdel]').forEach(function (b) { b.onclick = function () { q(SB().from('reviews').delete().eq('id', +b.closest('[data-rid]').dataset.rid)).then(function () { admReviews(body); }); }; });
  });
}

var DROP_C = null;
function admDrops(body) {
  if (needSb(body)) return Promise.resolve();
  return Promise.all([API.listCourses(true), q(SB().from('lessons').select('id,num,course_id,title,title_pl')), q(SB().from('lesson_sessions').select('lesson_id,user_id,last_task,total,finished,updated_at').gte('started_at', new Date(Date.now() - 90 * 864e5).toISOString()).limit(20000))]).then(function (r) {
    var cs = r[0], ls = r[1] || [], ss = r[2] || [];
    if (!DROP_C) DROP_C = cs[0] && cs[0].id;
    var cl = ls.filter(function (l) { return l.course_id === DROP_C; }).sort(function (a, b) { return a.num - b.num; });
    var rows = cl.map(function (l) { var s = ss.filter(function (x) { return x.lesson_id === l.id; }), fin = s.filter(function (x) { return x.finished; }).length, ab = s.filter(function (x) { return !x.finished && Date.now() - new Date(x.updated_at) > 3600e3; });
      var hist = {}; ab.forEach(function (x) { hist[x.last_task] = (hist[x.last_task] || 0) + 1; }); var top = Object.keys(hist).sort(function (a, b) { return hist[b] - hist[a]; }).slice(0, 3);
      return {l:l, n:s.length, fin:fin, ab:ab.length, rate:s.length ? Math.round(ab.length / s.length * 100) : 0, top:top.map(function (k) { return L3('завд. ', 'zad. ', 'task ') + (+k + 1) + ' (' + hist[k] + ')'; }).join(', ')}; });
    var worst = rows.slice().filter(function (x) { return x.n >= 3; }).sort(function (a, b) { return b.rate - a.rate; })[0];
    body.innerHTML = '<p class="hint">' + L3('Кожен запуск уроку записується. «Кинули» — вийшли з уроку й не повернулися понад годину. Дані за 90 днів (нові з моменту оновлення).', 'Każde uruchomienie lekcji jest zapisywane. „Porzucili” — wyszli z lekcji i nie wrócili przez ponad godzinę. Dane z 90 dni.', 'Every lesson start is logged. “Dropped” = left the lesson and did not return for over an hour. Last 90 days.') + '</p>' +
      '<select class="inp-s" id="drC" style="max-width:340px;margin:10px 0">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === DROP_C ? ' selected' : '') + '>' + esc(tr(c, 'title')) + '</option>'; }).join('') + '</select>' +
      (worst && worst.rate ? '<div class="panel" style="margin-bottom:12px">⚠ ' + L3('Найчастіше кидають урок ', 'Najczęściej porzucana lekcja ', 'Most abandoned lesson ') + '<b>' + worst.l.num + '. ' + esc(tr(worst.l, 'title')) + '</b> — ' + worst.rate + '%' + (worst.top ? ' · ' + L3('найчастіше на ', 'najczęściej na ', 'mostly at ') + worst.top : '') + '</div>' : '') +
      '<div class="tbl-wrap"><table class="tbl"><tr><th>' + L3('Урок', 'Lekcja', 'Lesson') + '</th><th>' + L3('Запусків', 'Uruchomień', 'Starts') + '</th><th>' + L3('Завершили', 'Ukończyli', 'Finished') + '</th><th>' + L3('Кинули', 'Porzucili', 'Dropped') + '</th><th>' + L3('На якому завданні', 'Na którym zadaniu', 'At which task') + '</th></tr>' +
      rows.map(function (x) { return '<tr><td>' + x.l.num + '. ' + esc(tr(x.l, 'title')) + '</td><td>' + x.n + '</td><td>' + x.fin + '</td><td>' + (x.ab ? '<span class="pill' + (x.rate >= 40 ? ' bad' : '') + '">' + x.ab + ' · ' + x.rate + '%</span>' : '0') + '</td><td class="small">' + (x.top || '—') + '</td></tr>'; }).join('') + '</table></div>' +
      '<p class="small muted" style="margin-top:10px">' + L3('Порада: відкрий урок у вкладці «Курси й уроки» і спрости завдання, на якому кидають.', 'Wskazówka: otwórz lekcję w „Kursy i lekcje” i uprość zadanie, na którym ludzie odpadają.', 'Tip: open the lesson in “Courses & lessons” and simplify the task where people drop.') + '</p>';
    document.getElementById('drC').onchange = function (e) { DROP_C = e.target.value; admDrops(body); };
  });
}

var REP_M = null;
function admReport(body) {
  if (needSb(body)) return Promise.resolve();
  if (!REP_M) REP_M = new Date().toISOString().slice(0, 7);
  return Promise.all([q(SB().from('orders').select('*').order('created_at', {ascending:false}).limit(5000)), API.listCourses(true), q(SB().from('profiles').select('id,created_at,referred_by,role'))]).then(function (r) {
    var orders = r[0] || [], cs = r[1], users = (r[2] || []).filter(function (u) { return u.role !== 'admin'; });
    var inM = function (d) { return d && String(d).slice(0, 7) === REP_M; };
    var paid = orders.filter(function (o) { return (o.status === 'paid' || o.status === 'refunded') && inM(o.paid_at); }), refunds = orders.filter(function (o) { return o.status === 'refunded' && inM(o.refunded_at); });
    var sum = function (a) { return a.reduce(function (s, o) { return s + (+o.amount || 0); }, 0) / 100; };
    var gross = sum(paid), ref = sum(refunds), net = gross - ref;
    var cn = function (o) { if (o.bundle) return L3('Пакет', 'Pakiet', 'Bundle'); var c = cs.filter(function (x) { return x.id === o.course_id; })[0]; return c ? tr(c, 'title') : '—'; };
    var byC = {}; paid.forEach(function (o) { var k = cn(o), a = byC[k] = byC[k] || {n:0, s:0}; a.n++; a.s += (+o.amount || 0) / 100; });
    var best = Object.keys(byC).sort(function (a, b) { return byC[b].s - byC[a].s; });
    var su = users.filter(function (u) { return inM(u.created_at); }), suIds = {}; su.forEach(function (u) { suIds[u.id] = 1; });
    var buyersNew = {}; paid.forEach(function (o) { if (suIds[o.user_id]) buyersNew[o.user_id] = 1; });
    var allBuyers = {}; paid.forEach(function (o) { allBuyers[o.user_id] = 1; });
    var y = +REP_M.slice(0, 4), mo = +REP_M.slice(5, 7), dim = new Date(y, mo, 0).getDate(), days = [];
    for (var d = 1; d <= dim; d++) { var ds = REP_M + '-' + String(d).padStart(2, '0'); days.push({d:d, v:sum(paid.filter(function (o) { return String(o.paid_at).slice(0, 10) === ds; }))}); }
    var maxD = Math.max.apply(null, days.map(function (x) { return x.v; }).concat([1]));
    var prevM = new Date(y, mo - 2, 1), pm = prevM.getFullYear() + '-' + String(prevM.getMonth() + 1).padStart(2, '0');
    var prevNet = sum(orders.filter(function (o) { return (o.status === 'paid' || o.status === 'refunded') && String(o.paid_at || '').slice(0, 7) === pm; })) - sum(orders.filter(function (o) { return o.status === 'refunded' && String(o.refunded_at || '').slice(0, 7) === pm; }));
    var months = []; for (var i = 0; i < 12; i++) { var dd = new Date(); dd.setDate(1); dd.setMonth(dd.getMonth() - i); months.push(dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0')); }
    body.innerHTML = '<div class="row" style="gap:8px;margin-bottom:14px"><select class="inp-s" id="repM" style="max-width:200px">' + months.map(function (m) { return '<option' + (m === REP_M ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select><button class="btn btn-ghost btn-sm" type="button" id="repCsv">⬇ CSV</button><button class="btn btn-ghost btn-sm" type="button" data-print="1">🖨 PDF</button></div>' +
      '<div class="stats"><div class="stat"><b>' + net.toFixed(2) + ' zł</b><span>' + L3('чиста виручка', 'przychód netto', 'net revenue') + (prevNet ? ' (' + (net >= prevNet ? '+' : '') + Math.round((net - prevNet) / prevNet * 100) + '% ' + L3('до мин. міс.', 'm/m', 'MoM') + ')' : '') + '</span></div><div class="stat"><b>' + gross.toFixed(2) + ' zł</b><span>' + L3('оплачено', 'opłacono', 'gross') + '</span></div><div class="stat"><b>' + ref.toFixed(2) + ' zł</b><span>' + L3('повернення', 'zwroty', 'refunds') + ' (' + refunds.length + ')</span></div><div class="stat"><b>' + (paid.length ? (gross / paid.length).toFixed(2) : '0') + ' zł</b><span>' + L3('середній чек', 'średni koszyk', 'avg order') + '</span></div></div>' +
      '<div class="stats" style="margin-top:12px"><div class="stat"><b>' + paid.length + '</b><span>' + L3('замовлень', 'zamówień', 'orders') + '</span></div><div class="stat"><b>' + su.length + '</b><span>' + L3('реєстрацій', 'rejestracji', 'sign-ups') + '</span></div><div class="stat"><b>' + (su.length ? Math.round(Object.keys(buyersNew).length / su.length * 100) : 0) + '%</b><span>' + L3('нові: зареєструвався → купив', 'nowi: rejestracja → zakup', 'new: sign-up → purchase') + '</span></div><div class="stat"><b>' + paid.filter(function (o) { return o.gift; }).length + ' / ' + paid.filter(function (o) { return o.discount; }).length + '</b><span>' + L3('подарунків / зі знижкою', 'prezentów / ze zniżką', 'gifts / discounted') + '</span></div></div>' +
      '<div class="rows" style="margin-top:16px"><div class="box"><h4>' + L3('Виручка по днях', 'Przychód dziennie', 'Revenue by day') + '</h4><div class="week" style="grid-template-columns:repeat(' + dim + ',1fr);height:140px">' + days.map(function (x) { return '<div title="' + x.d + ': ' + x.v.toFixed(2) + ' zł"><i style="height:' + Math.max(2, Math.round(x.v / maxD * 100)) + 'px"></i>' + (x.d % 5 === 1 ? x.d : '') + '</div>'; }).join('') + '</div></div>' +
      '<div class="box"><h4>' + L3('Найкращі курси', 'Najlepsze kursy', 'Best courses') + '</h4>' + (best.map(function (k, i) { return '<div class="b row" style="justify-content:space-between"><span>' + (i === 0 ? '🏆 ' : '') + esc(k) + '</span><b>' + byC[k].s.toFixed(2) + ' zł · ' + byC[k].n + '</b></div>'; }).join('') || '<p class="muted small">—</p>') + '</div></div>';
    document.getElementById('repM').onchange = function (e) { REP_M = e.target.value; admReport(body); };
    document.getElementById('repCsv').onclick = function () {
      var lines = [['date', 'email', 'item', 'amount_pln', 'status', 'gift', 'discount_pct', 'key']].concat(paid.concat(refunds.filter(function (o) { return paid.indexOf(o) < 0; })).map(function (o) { return [String(o.paid_at || '').slice(0, 19), o.email || '', cn(o), ((+o.amount || 0) / 100).toFixed(2), o.status, o.gift ? 1 : 0, o.discount || 0, o.key_code || '']; }));
      var csv = lines.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv'})); a.download = 'movilang-' + REP_M + '.csv'; a.click();
    };
  });
}

/* ---------- перевірка курсів + пошук-заміна ---------- */
var CYR = /[Ѐ-ӿ]/, CHK_C = null;
function checkLesson(l) {
  var out = [], add = function (set, n, msg) { out.push({set:set, n:n, msg:msg}); };
  if (!l.title_pl) add('—', null, L3('немає title_pl', 'brak title_pl', 'missing title_pl'));
  if (!l.title_en) add('—', null, L3('немає title_en', 'brak title_en', 'missing title_en'));
  var sets = {en:l.tasks || []}; LANGS.forEach(function (x) { if (x !== 'en') sets[x] = (l.variants && l.variants[x]) || null; });
  Object.keys(sets).forEach(function (k) {
    var ts = sets[k]; if (!ts) { add(k, null, L3('немає версії ', 'brak wersji ', 'no version ') + k.toUpperCase()); return; }
    if (!ts.length) add(k, null, L3('порожній набір завдань', 'pusty zestaw zadań', 'empty task set'));
    ts.forEach(function (tk, i) {
      if (!tk || !tk.type) { add(k, i, L3('без типу', 'bez typu', 'no type')); return; }
      if (isInfo(tk.type)) return;
      var opts = tk.options || [];
      if (!String(tk.q || '').trim() && !tk.items && !tk.pairs && !tk.words) add(k, i, L3('порожнє питання', 'puste pytanie', 'empty question'));
      if (opts.length && typeof tk.answer === 'number' && (tk.answer < 0 || tk.answer >= opts.length)) add(k, i, L3('відповідь поза межами варіантів', 'odpowiedź poza zakresem', 'answer index out of range'));
      if (opts.length && !/^(order|type)$/.test(tk.type)) { var seen = {}; opts.forEach(function (o) { var z = String(o).trim().toLowerCase(); if (!z) add(k, i, L3('порожній варіант', 'pusta opcja', 'empty option')); else if (seen[z]) add(k, i, L3('дубль варіанта: ', 'zduplikowana opcja: ', 'duplicate option: ') + o); seen[z] = 1; }); }
      if (tk.why && opts.length && tk.why.length !== opts.length) add(k, i, L3('why ≠ кількість варіантів', 'why ≠ liczba opcji', 'why ≠ options count'));
      if (k === 'en' && opts.some(function (o) { return CYR.test(o); })) add(k, i, L3('кирилиця у варіантах EN', 'cyrylica w opcjach EN', 'Cyrillic in EN options'));
      Object.keys(tk).forEach(function (f) { if (tk[f] === '' && !/^(answer|img)$/.test(f)) add(k, i, L3('порожнє поле ', 'puste pole ', 'empty field ') + f); });
    });
  });
  return out;
}
function stdImportPanel(host, lessonIds) {
    var ib = document.createElement('div'); ib.className = 'panel'; ib.style.marginBottom = '16px';
    ib.innerHTML = '<h3>📥 ' + L3('Імпорт уроків стандарту', 'Import lekcji standardu', 'Import standard lessons') + '</h3><p class="hint">' + L3('Завантажує в базу готові уроки з репозиторію (content/std). Перед заміною робиться резервна копія.', 'Wgrywa do bazy gotowe lekcje z repozytorium (content/std). Przed podmianą robi kopię zapasową.', 'Uploads ready lessons from the repo (content/std) into the database, with a backup first.') + '</p><div class="row" style="gap:8px"><button class="btn btn-red btn-sm" type="button" id="stdGo">' + L3('Імпортувати нові', 'Importuj nowe', 'Import new') + '</button><span class="small muted" id="stdSt"></span></div>';
    host.appendChild(ib);
    ib.querySelector('#stdGo').onclick = function () {
      var st = ib.querySelector('#stdSt'), btn = this; btn.disabled = true; st.textContent = '…';
      fetch('content/std/index.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (files) {
        var mine = {}; (lessonIds || []).forEach(function (x) { mine[x] = 1; });
        var done = 0, skip = 0, other = 0, errs = [];
        return files.reduce(function (pr, f) { return pr.then(function () {
          return fetch('content/std/' + f + '?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) {
            if (lessonIds && !mine[d.lesson_id]) { other++; return; }
            var note = 'std-' + d.tg;
            return q(SB().from('lessons').select('id,tasks,variants').eq('id', d.lesson_id).maybeSingle()).then(function (l) {
              if (!l) throw new Error('no lesson ' + d.lesson_id);
              var cur = d.tg === 'en' ? l.tasks : (l.variants || {})[d.tg];
              if (JSON.stringify(cur || []).length > 10 && JSON.stringify(cur).indexOf(JSON.stringify(d.tasks.filter(function (x) { return !('ref' in x); })[0] || {}).slice(0, 120)) > -1) { skip++; return; }
              return q(SB().from('lesson_backups').select('tasks,variants').eq('lesson_id', d.lesson_id).eq('note', note).order('id').limit(1)).then(function (bk) {
                var b = bk && bk[0], p0 = Promise.resolve();
                if (!b) { b = {tasks:l.tasks, variants:l.variants}; p0 = q(SB().from('lesson_backups').insert({lesson_id:d.lesson_id, tasks:l.tasks, variants:l.variants, note:note})); }
                var src = d.tg === 'en' ? (b.tasks || []) : ((b.variants || {})[d.tg] || []);
                var out = d.tasks.map(function (x) { return 'ref' in x ? src[x.ref] : x; }).filter(Boolean);
                var upd = {}; if (d.tg === 'en') upd.tasks = out; else { var v = JSON.parse(JSON.stringify(l.variants || {})); v[d.tg] = out; upd.variants = v; }
                return p0.then(function () { return q(SB().from('lessons').update(upd).eq('id', d.lesson_id)); }).then(function () { done++; st.textContent = done + ' / ' + files.length; });
              });
            });
          }).catch(function (e) { errs.push(f + ': ' + e.message); });
        }); }, Promise.resolve()).then(function () { API.clearCache && API.clearCache(); st.textContent = L3('Завантажено: ', 'Wgrano: ', 'Uploaded: ') + done + ' · ' + L3('вже були: ', 'już były: ', 'already there: ') + skip + (errs.length ? ' · ' + L3('помилки: ', 'błędy: ', 'errors: ') + errs.join('; ') : ''); btn.disabled = false; });
      }).catch(function (e) { st.textContent = e.message; btn.disabled = false; });
    };
}

function admCheck(body) {
  if (needSb(body)) return Promise.resolve();
  if (!window.CHK_CACHE || Date.now() - window.CHK_CACHE.t > 5 * 60 * 1000) window.CHK_CACHE = {t:Date.now(), p:allLessonsCdn()};
  return Promise.all([API.listCourses(true), window.CHK_CACHE.p]).then(function (r) {
    var cs = r[0], ls = r[1] || []; if (!CHK_C) CHK_C = 'all'; var ALL = CHK_C === 'all', cn = {}; cs.forEach(function (c) { cn[c.id] = tr(c, 'title'); });
    var cl = ls.filter(function (l) { return ALL || l.course_id === CHK_C; }).sort(function (a, b) { return (a.course_id === b.course_id ? 0 : (cn[a.course_id] || '') < (cn[b.course_id] || '') ? -1 : 1) || a.num - b.num; });
    var probs = []; cl.forEach(function (l) { checkLesson(l).forEach(function (p) { p.l = l; probs.push(p); }); });
    body.innerHTML = '<select class="inp-s" id="ckC" style="max-width:340px;margin-bottom:12px"><option value="all"' + (ALL ? ' selected' : '') + '>🌐 ' + L3('Усі курси', 'Wszystkie kursy', 'All courses') + '</option>' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === CHK_C ? ' selected' : '') + '>' + esc(tr(c, 'title')) + '</option>'; }).join('') + '</select>' +
      '<div class="panel" style="margin-bottom:16px"><h3>🧪 ' + L3('Автоперевірка', 'Autokontrola', 'Auto-check') + ' · ' + cl.length + ' ' + L3('уроків', 'lekcji', 'lessons') + '</h3>' +
      (probs.length ? '<p class="muted small">' + L3('Знайдено проблем: ', 'Znaleziono problemów: ', 'Problems found: ') + probs.length + '</p>' + (ALL ? '<div class="stats" style="margin:10px 0">' + cs.map(function (c) { var n = probs.filter(function (p) { return p.l.course_id === c.id; }).length; return '<div class="stat"><b>' + (n ? '⚠ ' + n : '✅ 0') + '</b><span>' + esc(cn[c.id]) + '</span></div>'; }).join('') + '</div>' : '') + '<div class="tbl-wrap"><table class="tbl"><tr>' + (ALL ? '<th>' + L3('Курс', 'Kurs', 'Course') + '</th>' : '') + '<th>' + L3('Урок', 'Lekcja', 'Lesson') + '</th><th>' + L3('Мова', 'Język', 'Lang') + '</th><th>#</th><th>' + L3('Проблема', 'Problem', 'Problem') + '</th></tr>' + probs.slice(0, 3000).map(function (p) { return '<tr>' + (ALL ? '<td class="small">' + esc(cn[p.l.course_id] || '') + '</td>' : '') + '<td><a href="#/admin/edit/' + esc(p.l.id) + '/' + (/^(en|pl|uk)$/.test(p.set) ? p.set : 'en') + '/' + (p.n == null ? '' : p.n) + '?m=' + encodeURIComponent(p.msg) + '" title="' + esc(L3('Відкрити в редакторі', 'Otwórz w edytorze', 'Open in editor')) + '">✏️ ' + p.l.num + '</a> <a href="#/lesson/' + esc(p.l.id) + '" class="muted small" title="' + esc(L3('Як учень', 'Jako uczeń', 'As student')) + '">👁</a></td><td>' + esc(p.set) + '</td><td>' + (p.n == null ? '—' : p.n + 1) + '</td><td>' + esc(p.msg) + '</td></tr>'; }).join('') + '</table></div>' : '<p>✅ ' + L3('Проблем не знайдено.', 'Nie znaleziono problemów.', 'No problems found.') + '</p>') + '</div>' +
      '<div class="panel"><h3>🔎 ' + (ALL ? L3('Знайти й замінити в УСІХ курсах', 'Znajdź i zamień we WSZYSTKICH kursach', 'Find & replace across ALL courses') : L3('Знайти й замінити в усьому курсі', 'Znajdź i zamień w całym kursie', 'Find & replace across the course')) + '</h3><p class="hint">' + L3('Швидко виправити опечатку без SQL. Шукає в назвах, описах сцен і всіх завданнях (EN/PL/UA). Великі/малі літери враховуються.', 'Szybka poprawka literówki bez SQL. Szuka w tytułach, opisach scen i wszystkich zadaniach (EN/PL/UA). Rozróżnia wielkość liter.', 'Fix a typo without SQL. Searches titles, scene texts and every task (EN/PL/UA). Case-sensitive.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp-s" id="frF" placeholder="' + esc(L3('знайти', 'znajdź', 'find')) + '" style="flex:1;min-width:180px"><input class="inp-s" id="frR" placeholder="' + esc(L3('замінити на', 'zamień na', 'replace with')) + '" style="flex:1;min-width:180px"><button class="btn btn-ghost btn-sm" type="button" id="frFind">' + L3('Знайти', 'Szukaj', 'Find') + '</button><button class="btn btn-red btn-sm" type="button" id="frGo" disabled>' + L3('Замінити всюди', 'Zamień wszędzie', 'Replace all') + '</button></div><div id="frOut" class="small" style="margin-top:10px"></div></div>';
    document.getElementById('ckC').onchange = function (e) { CHK_C = e.target.value; admCheck(body); };

    var FIELDS = ['title', 'title_pl', 'title_en', 'scene', 'scene_pl', 'scene_en', 'grammar', 'tasks', 'variants'], hits = [];
    var enc = function (s) { return JSON.stringify(s).slice(1, -1); };
    document.getElementById('frFind').onclick = function () {
      var f = document.getElementById('frF').value; hits = []; if (f.length < 2) { toast(L3('Мінімум 2 символи', 'Minimum 2 znaki', 'At least 2 characters'), 'err'); return; }
      var ef = enc(f);
      cl.forEach(function (l) { var n = 0; FIELDS.forEach(function (k) { if (l[k] == null) return; var sj = typeof l[k] === 'string' ? enc(l[k]) : JSON.stringify(l[k]); n += sj.split(ef).length - 1; }); if (n) hits.push({l:l, n:n}); });
      var tot = hits.reduce(function (a, x) { return a + x.n; }, 0);
      document.getElementById('frOut').innerHTML = tot ? L3('Знайдено: ', 'Znaleziono: ', 'Found: ') + '<b>' + tot + '</b> ' + L3('у уроках', 'w lekcjach', 'in lessons') + ': ' + hits.map(function (x) { return '<a href="#/lesson/' + esc(x.l.id) + '">' + x.l.num + '</a>×' + x.n; }).join(', ') : L3('Нічого не знайдено.', 'Nic nie znaleziono.', 'Nothing found.');
      document.getElementById('frGo').disabled = !tot;
    };
    document.getElementById('frGo').onclick = function () {
      var f = document.getElementById('frF').value, rr = document.getElementById('frR').value, ef = enc(f), er = enc(rr), b = this;
      if (!b.dataset.c) { b.dataset.c = 1; b.textContent = L3('Точно замінити? Натисни ще раз', 'Na pewno zamienić? Kliknij jeszcze raz', 'Sure? Click again'); return; }
      b.disabled = true;
      Promise.all(hits.map(function (x) { var upd = {}; FIELDS.forEach(function (k) { var v = x.l[k]; if (v == null) return; if (typeof v === 'string') { var nv = JSON.parse('"' + enc(v).split(ef).join(er) + '"'); if (nv !== v) upd[k] = nv; } else { var sj = JSON.stringify(v); if (sj.indexOf(ef) > -1) upd[k] = JSON.parse(sj.split(ef).join(er)); } }); return q(SB().from('lessons').update(upd).eq('id', x.l.id)); }))
        .then(function () { API.clearCache && API.clearCache(); toast(L3('Замінено в уроках: ', 'Zamieniono w lekcjach: ', 'Replaced in lessons: ') + hits.length); admCheck(body); }).catch(function (e) { toast(e.message, 'err'); b.disabled = false; });
    };
  });
}

document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-print]'); if (!b) return; if (b.dataset.print === 'gift') document.body.classList.add('pgift'); window.print(); document.body.classList.remove('pgift'); });
/* ---------- RODO: банер cookies + посилання у футері ---------- */
(function () {
  var f = document.querySelector('footer');
  legalLinks();
  if (lsGet('ml_cookie_ok', null)) return;
  /* pierwsza wizyta: najpierw okno wyboru języków, baner cookies dopiero po nim (nie dwa okna naraz) */
  if (!LANG_SET && !document.documentElement.hasAttribute('data-ek')) { window.ML_AFTER_LANG = show; return; }
  show();
  function show() {
  var b = document.createElement('div'); b.className = 'cookiebar'; b.setAttribute('role', 'dialog');
  b.innerHTML = '<span>' + L3(document.documentElement.hasAttribute('data-ek') ? 'Лише необхідні cookie: вхід, налаштування, прогрес. Без реклами й трекерів.' : 'Ми використовуємо лише необхідні файли cookie та локальне сховище браузера (вхід, налаштування, прогрес). Без реклами й трекерів.', document.documentElement.hasAttribute('data-ek') ? 'Tylko niezbędne cookies: logowanie, ustawienia, postęp. Bez reklam i trackerów.' : 'Używamy wyłącznie niezbędnych plików cookie i pamięci przeglądarki (logowanie, ustawienia, postęp). Bez reklam i trackerów.', document.documentElement.hasAttribute('data-ek') ? 'Essential cookies only: login, settings, progress. No ads or trackers.' : 'We only use essential cookies and browser storage (login, settings, progress). No ads or trackers.') + ' <a href="/privacy.html">' + L3('Детальніше', 'Więcej', 'More') + '</a></span><button class="btn btn-red btn-sm" type="button">OK</button>';
  b.querySelector('button').onclick = function () { lsSet('ml_cookie_ok', Date.now()); b.remove(); };
  document.body.appendChild(b);
  }
})();


/* ================= ІГРОВИЙ СВІТ КУРСУ (world.js) ================= */
// Рід у текстах: «poznał{em|am}» → m: poznałem, f: poznałam, не вказано: poznałem(-am)
function genderOf() { var g = USER && USER.gender; if (!g) g = lsGet('ml_gender', ''); return g === 'm' || g === 'f' ? g : ''; }
function gTxtG(s, g) { g = g === undefined ? genderOf() : g; return String(s || '').replace(/\{([^{}|]*)\|([^{}|]*)\}/g, function (_, m, f) { return g === 'm' ? m : g === 'f' ? f : m + '(-' + f + ')'; }); }
function worldOf(c) { var W = window.MOVILANG_WORLDS || {}; return c && c.slug && W[c.slug] ? W[c.slug] : null; }
function wl(o) { return o ? (o[LANG] || o.uk || o.en || '') : ''; }
function wIsBoss(l) { return (l.tasks || []).some(function (x) { return x.type === 'quest'; }) || !!(l.variants && l.variants.cert); }
function wLessonPts(l, score) { return (10 + Math.floor((+score || 0) / 10)) * (wIsBoss(l) ? 3 : 1); }
function wPoints(ls, done) { return ls.reduce(function (a, l) { return a + (done[l.id] ? wLessonPts(l, done[l.id].score) : 0); }, 0); }
function wLocalKey(cid) { return 'ml_world_' + cid; }
function wFaction(c) {
  var loc = lsGet(wLocalKey(c.id), null);
  if (!USER || !SB()) return Promise.resolve(loc);
  return rpc('world_me', {p_course:c.id}).then(function (r) {
    var f = r && r[0] && r[0].faction;
    if (!f && loc) return rpc('join_faction', {p_course:c.id, p_faction:loc}).catch(function () { return loc; }); // гість → акаунт
    if (f) lsSet(wLocalKey(c.id), f);
    return f || null;
  }).catch(function () { return loc; });
}
function wSetFaction(c, f) {
  lsSet(wLocalKey(c.id), f);
  if (!USER || !SB()) return Promise.resolve(f);
  return rpc('join_faction', {p_course:c.id, p_faction:f}).then(function (x) { if (x) lsSet(wLocalKey(c.id), x); return x || f; }).catch(function () { return f; });
}
function wWords(l, n) {
  var out = [];
  (l.tasks || []).forEach(function (tk) { if (tk.type === 'glossary') (tk.items || []).forEach(function (w) { if (w.w && out.length < (n || 99)) out.push(w); }); });
  return out;
}
/* одиночний символ без U+FE0F телефон може показати чорно-білим */
function wEmo(x) { x = String(x || ''); return Array.from(x).length === 1 && x.codePointAt(0) > 0x2000 ? x + '\uFE0F' : x; }
function wCrest(f, big) { return '<span class="w-crest' + (big ? ' big' : '') + '" style="--fc:' + esc(f.color) + '">' + esc(wEmo(f.icon)) + '</span>'; }
/* текст на кольорі команди: темний на світлих кольорах */
function wInk(col) { var m = /^#(..)(..)(..)$/.exec(col || ''); if (!m) return '#fff'; var l = [1, 2, 3].map(function (i) { var v = parseInt(m[i], 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2] > .23 ? '#050B1E' : '#fff'; }
/* власний світлий тон курсу для навчання, талісмана й лавки */
var CPAL = {'harry-potter-1':'#8FB4FF', cars:'#FF9F80', 'dune-1':'#F2C078', 'friends-s1':'#C9B8FF', 'game-of-thrones-1':'#B7CBD9', 'himym-s1':'#9EDBB8', 'home-alone':'#FFA8A0', 'vampire-diaries-1':'#E5A3B8', 'mentalist-1':'#8FDCD3', zootopia:'#A8DB7E'};
function wTone(c) { return (c && CPAL[c.slug]) || '#8FB4FF'; }

/* ================= ПОЧАТОК КУРСУ: міні-навчання й обов'язковий тест на команду =================
   Урок не відкривається, доки в курсі, що має «світ», не обрано команду. Навчання (5 екранів) показуємо раз на курс,
   поки в ньому немає жодного пройденого уроку; його можна пропустити, тест — ні. */
var KI = {
  film: '<path d="M4 5h16v14H4z"/><path d="M8 5v14M16 5v14M4 12h16"/>', hand: '<path d="M9 11V5a1.8 1.8 0 0 1 3.600 0v5l4.700 1.200a2 2 0 0 1 1.500 2.300l-1 4.500a3 3 0 0 1-3 2.300h-3a3 3 0 0 1-2.500-1.300L5.500 14a1.600 1.600 0 0 1 2.600-1.800z"/>',
  cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 15v3M8 20h8"/>', cards: '<path d="M4 8l9-3 5 13-9 3z"/><path d="M16 6h4v13"/>',
  mail: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>', shop: '<path d="M5 9h14l-1 11H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>'
};
function kIco(k) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + KI[k] + '</svg>'; }
function kPet(E, stage, mood, col) { return E && window.MLPET && E.pet.sp ? MLPET.svg(E.pet.sp, stage, mood || 'happy', null, col || '') : ''; }
function startNeeds(c, done, ls, f) {
  if (!worldOf(c)) return null;
  var any = (ls || []).some(function (x) { return done[x.id]; }), tut = !any && !lsGet('ml_tut_' + c.id, 0);
  return tut || !f ? {tut:tut, test:!f} : null;
}
function startSlides(c, nLes) {
  var W = worldOf(c), E = ecoOf(c), T = L3, tg = TARGET || 'en';
  var fr = function (n, cl, t) { return '<span class="ob-fr ' + cl + '"><b>' + n + '</b><em>' + t + '</em></span>'; };
  var S = [
    {h:T('Один урок — одна сцена', 'Jedna lekcja to jedna scena', 'One lesson, one scene'),
     v:'<div class="ob-film">' + fr(1, 'now', T('Зараз', 'Teraz', 'Now')) + fr(2, 'b', T('Сцена', 'Scena', 'Scene')) + fr(3, 'c', T('Сцена', 'Scena', 'Scene')) + '</div>',
     p:T('У курсі ' + nLes + ' уроків, вони йдуть за сюжетом. Усі стоять у плівці на сторінці курсу, а наступний урок завжди чекає на головній.', 'Kurs ma ' + nLes + ' lekcji ułożonych według fabuły. Wszystkie są na taśmie na stronie kursu, a następna zawsze czeka na stronie głównej.', 'The course has ' + nLes + ' lessons that follow the story. They all sit on the film strip on the course page, and the next one always waits on your home screen.')},
    {h:T('Незнайоме слово? Торкнись', 'Nieznane słowo? Dotknij', 'Unknown word? Tap it'),
     v:'<div class="ob-sub">' + ({en:'<p>— Are you <button type="button" class="ob-w">ready<i>' + T('готовий', 'gotowy', 'prepared') + '</i></button>?</p>', pl:'<p>— Jesteś <button type="button" class="ob-w">gotowy<i>' + T('готовий', 'przygotowany', 'ready') + '</i></button>?</p>', uk:'<p>— Ти <button type="button" class="ob-w">готовий<i>' + T('готовий', 'gotowy', 'ready') + '</i></button>?</p>'})[tg] + '</div>',
     p:T('Спробуй на жовтому слові. В уроці утримай палець на будь-якому слові або ввімкни кнопку «Перекладати слова».', 'Wypróbuj na żółtym słowie. W lekcji przytrzymaj dowolne słowo albo włącz przycisk „Tłumacz słowa”.', 'Try the yellow word. In a lesson, press and hold any word or turn on “Translate words”.')},
    {h:T('Помилятися можна', 'Można się mylić', 'Mistakes are fine'),
     v:'<div class="ob-takes">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (i < 5 ? 'on' : '') + '">' + i + '</span>'; }).join('') + '</div>',
     p:T('На урок є 5 дублів, кожна помилка забирає один. Коли вони закінчаться, ти відпрацюєш свої помилки й підеш далі. Урок не обривається.', 'Na lekcję masz 5 dubli, każdy błąd zabiera jeden. Gdy się skończą, przećwiczysz swoje błędy i pójdziesz dalej. Lekcja się nie urywa.', 'You get 5 takes per lesson and each mistake uses one. When they run out, you practise your mistakes and carry on. The lesson never just ends.')},
    {h:T('Ти граєш за команду', 'Grasz dla drużyny', 'You play for a team'),
     v:'<div class="ob-teams">' + Object.keys(W.factions).map(function (k) { return wCrest(W.factions[k]); }).join('') + '</div>',
     p:T('Кожен урок приносить твоїй команді очки: ', 'Każda lekcja daje twojej drużynie punkty: ', 'Every lesson earns your team points: ') + esc(wl(W.points)) + '. ' + T('Рейтинг команд називається «', 'Ranking drużyn to „', 'The team table is called “') + esc(wl(W.standings)) + T('».', '”.', '”.')}
  ];
  if (E) S.push({h:T('Талісман і лавка', 'Maskotka i sklep', 'Mascot and shop'),
    v:'<div class="ob-pet">' + kPet(E, 2) + '<span class="ob-coin">+' + ((E.rules && E.rules.correct) || 10) + ' ' + ecoIco(E) + '</span></div>',
    p:T('За уроки ти отримуєш монети курсу: ', 'Za lekcje dostajesz walutę kursu: ', 'Lessons pay you in course coins: ') + esc(wl(E.cur.name)) + '. ' + T('У лавці на них можна взяти підказки, захист серії й одяг для талісмана. Усе це лежить на сторінці курсу, у блоці «Твоя команда».', 'W sklepie kupisz za nie podpowiedzi, ochronę serii i stroje dla maskotki. Wszystko jest na stronie kursu, w sekcji „Twoja drużyna”.', 'Spend them in the shop on hints, streak protection and outfits for your mascot. It is all on the course page, under “Your team”.') + (USER ? '' : ' ' + T('Щоб монети зберігалися, потрібен безкоштовний акаунт.', 'Aby monety się zapisywały, potrzebne jest darmowe konto.', 'You need a free account to keep your coins.'))});
  return S;
}
/* need: {tut, test}; done(f) — коли все пройдено; onClose — вихід хрестиком */
function startGate(c, need, nLes, done, onClose) {
  var old = document.querySelector('.kr-ob'); if (old) old.remove();
  var W = worldOf(c), E = ecoOf(c), S = need.slides || (need.tut ? startSlides(c, nLes) : []), i = 0;
  var w = document.createElement('div'); w.className = 'kr kr-ob'; w.style.setProperty('--cp', need.tone || wTone(c)); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', need.title || L3('Початок курсу', 'Początek kursu', 'Course start'));
  w.innerHTML = '<div class="ob-top"><span class="ob-n">' + esc(need.title || tr(c, 'title')) + '</span><button type="button" class="ob-x" aria-label="' + esc(L3('Закрити', 'Zamknij', 'Close')) + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="ob-b"></div>';
  document.body.appendChild(w);
  var b = w.querySelector('.ob-b'), url = location.hash;
  function off() { w.remove(); window.removeEventListener('hashchange', hc); document.removeEventListener('keydown', kd); }
  function hc() { if (location.hash !== url) off(); }
  function kd(e) { if (e.key === 'Escape') x(); }
  function x() { off(); if (onClose) onClose(); }
  window.addEventListener('hashchange', hc); document.addEventListener('keydown', kd); w.querySelector('.ob-x').onclick = x;
  function seen() { if (need.tut) lsSet('ml_tut_' + c.id, 1); }
  function end(f) { seen(); off(); if (done) done(f); }
  function test() {
    seen(); if (!need.test) return end();
    b.innerHTML = '<div class="ob-test"></div>'; w.scrollTop = 0;
    wRitual(c, function (f) { end(f); }, b.firstChild);
  }
  function slide() {
    if (i >= S.length) return test();
    var s = S[i], last = i === S.length - 1;
    b.innerHTML = '<div class="ob-s"><div class="ob-dots" aria-label="' + (i + 1) + ' / ' + S.length + '">' + S.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div><div class="ob-v">' + s.v + '</div><h2 tabindex="-1">' + s.h + '</h2><p>' + s.p + '</p>' +
      '<div class="ob-nav">' + (i ? '<button type="button" class="kr-btn kr-g" data-b>' + L3('Назад', 'Wstecz', 'Back') + '</button>' : '') + '<button type="button" class="kr-btn" data-n>' + (last ? (need.end ? need.end : need.test ? L3('Обрати команду', 'Wybierz drużynę', 'Find my team') : need.again ? L3('Зрозуміло', 'Rozumiem', 'Got it') : L3('До уроку', 'Do lekcji', 'Start the lesson')) : L3('Далі', 'Dalej', 'Next')) + '</button></div>' +
      (last ? '' : '<button type="button" class="ob-skip">' + (need.test ? L3('Пропустити й перейти до тесту на команду', 'Pomiń i przejdź do testu drużyny', 'Skip to the team test') : L3('Пропустити', 'Pomiń', 'Skip')) + '</button>') + '</div>';
    w.scrollTop = 0; b.querySelector('h2').focus({preventScroll:true});
    b.querySelector('[data-n]').onclick = function () { i++; slide(); };
    var bk = b.querySelector('[data-b]'); if (bk) bk.onclick = function () { i--; slide(); };
    var sk = b.querySelector('.ob-skip'); if (sk) sk.onclick = test;
    var wd = b.querySelector('.ob-w'); if (wd) wd.onclick = function () { wd.classList.toggle('on'); };
  }
  slide();
}

/* ---- ритуал входу ---- */
function wRitual(c, onDone, host) {
  var W = worldOf(c), R = W.ritual, qs = R.questions, i = 0, tally = {};
  /* питання й відповіді — мовою, яку учень вивчає (TARGET), а не завжди англійською */
  var TG = TARGET || 'en', IN = {pl:{uk:'польською', pl:'po polsku', en:'in Polish'}, uk:{uk:'українською', pl:'po ukraińsku', en:'in Ukrainian'}, en:{uk:'англійською', pl:'po angielsku', en:'in English'}};
  var intro = wl(R.intro); if (TG !== 'en') intro = intro.replace(/англійською|po angielsku|in English/g, tx(IN[TG]));
  var TRA = {}; function trA(txt, ctx) { if (TG === 'en') return Promise.resolve(txt); if (TRA[txt]) return TRA[txt]; return (TRA[txt] = wtApi(txt, ctx, 'en', TG).then(function (r) { return r || txt; })); }
  qs.forEach(function (qq) { qq.a.forEach(function (a) { trA(a[0], qq.q); }); }); /* передзавантаження */
  var html = '<div class="w-rit"><div class="w-rit-i">' + esc(wEmo(R.icon)) + '</div><div class="eyebrow">' + tx({uk:'Ритуал входу', pl:'Rytuał wejścia', en:'Entry ritual'}) + '</div><h3>' + esc(wl(R.title)) + '</h3><p class="muted">' + esc(intro) + '</p><div id="wrBody"></div></div>';
  var box = host || mbox(html); if (host) host.innerHTML = html;
  var body = box.querySelector('#wrBody');
  function step() {
    if (i >= qs.length) return reveal();
    var rit = box.querySelector('.w-rit'); if (rit) rit.classList.toggle('go', i > 0);
    var qq = qs[i], cur = i, qT = TG === 'en' ? qq.q : ((qq.hint && qq.hint[TG]) || qq.q);
    var hintT = TG === 'en' ? (LANG !== 'en' ? wl(qq.hint) : '') : (LANG !== TG ? ((qq.hint && qq.hint[LANG]) || qq.q) : '');
    var order = shuffle(qq.a.map(function (a, k) { return k; }));
    body.innerHTML = '<div class="w-rit-prog">' + qs.map(function (_, k) { return '<i class="' + (k < i ? 'on' : k === i ? 'cur' : '') + '"></i>'; }).join('') + '</div>' +
      '<p class="w-rit-q">' + esc(qT) + '</p>' + (hintT ? '<details class="w-rit-h"><summary>' + tx({uk:'Переклад', pl:'Tłumaczenie', en:'Translation'}) + '</summary>' + esc(hintT) + '</details>' : '') +
      '<div class="w-rit-a">' + order.map(function (k) { return '<button type="button" class="topt" data-k="' + k + '"' + (TG !== 'en' ? ' style="opacity:.55"' : '') + '>' + esc(qq.a[k][0]) + '</button>'; }).join('') + '</div>';
    if (TG !== 'en') body.querySelectorAll('[data-k]').forEach(function (b) { trA(qq.a[+b.dataset.k][0], qq.q).then(function (tt) { if (cur === i) { b.textContent = tt; b.style.opacity = ''; } }); });
    body.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { var f = qq.a[+b.dataset.k][1]; tally[f] = (tally[f] || 0) + 1; b.classList.add('right'); setTimeout(function () { i++; step(); }, 260); }; });
  }
  function reveal() {
    var best = null; Object.keys(W.factions).forEach(function (f) { if (best == null || (tally[f] || 0) > (tally[best] || 0)) best = f; });
    var F = W.factions[best];
    body.innerHTML = '<div class="w-reveal" style="--fc:' + esc(F.color) + '"><p class="muted">' + esc(wl(R.reveal)) + '</p>' + '<div class="w-rv-c">' + wCrest(F, true) + (ecoOf(c) ? kPet(ecoOf(c), 2, 'happy', F.color) : '') + '</div><h2>' + esc(wl(F)) + '!</h2><p class="w-motto">' + esc(wl(F.motto)) + '</p><p class="small muted">' + tx({uk:'За кожен урок ти приноситимеш своїй стороні ', pl:'Za każdą lekcję przyniesiesz swojej stronie ', en:'Every lesson earns your side '}) + esc(W.points.icon + ' ' + wl(W.points)) + '.</p><button type="button" class="btn btn-red" id="wrOk">' + tx({uk:'Приєднатися', pl:'Dołącz', en:'Join'}) + '</button><button type="button" class="w-share" id="wrSh">' + L3('Поділитися', 'Udostępnij', 'Share') + '</button></div>';
    body.querySelector('#wrSh').onclick = function () { shareOpen({c:c, F:F, kind:'team'}); };
    body.querySelector('#wrOk').onclick = function () { wSetFaction(c, best).then(function (f) { box.remove(); toast(W.factions[f] ? W.factions[f].icon + ' ' + wl(W.factions[f]) : '✓'); if (onDone) onDone(f); }); };
  }
  step();
}

/* ---- панель світу на сторінці курсу ---- */
function worldPanel(c, ls, done, enrolled) {
  var W = worldOf(c); if (!W) return;
  var host = document.getElementById('xWorld') || document.querySelector('.mcard .panel'); if (!host) return;
  var el = document.createElement('div'); el.className = 'w-panel'; el.innerHTML = '<span class="muted small">…</span>';
  var mh = host.querySelector('.mhead'); if (mh) mh.insertAdjacentElement('afterend', el); else host.prepend(el);
  wFaction(c).then(function (f) {
    var F = f && W.factions[f], pts = wPoints(ls, done), base = '#/world/' + esc(c.id);
    var E = ecoOf(c); window.ECO_TEAM = E && F ? {E:E, col:F.color, F:F} : null;
    var how = '<button type="button" class="wp-how">' + L3('Як усе влаштовано', 'Jak to działa', 'How it all works') + '</button>';
    function bindHow() { var h = el.querySelector('.wp-how'); if (h) h.onclick = function () { startGate(c, {tut:true, test:false, again:true}, ls.length); }; }
    if (!F) {
      el.innerHTML = '<div class="kr wp"><div class="wp-none"><div class="ob-teams">' + Object.keys(W.factions).map(function (k) { return wCrest(W.factions[k]); }).join('') + '</div><b class="wp-t">' + esc(wl(W.ritual.title)) + '</b><p>' + L3('Короткий тест визначить твою команду. Він обов’язковий перед першим уроком.', 'Krótki test wskaże twoją drużynę. Jest obowiązkowy przed pierwszą lekcją.', 'A short test finds your team. It is required before your first lesson.') + '</p><button type="button" class="kr-btn" id="wGo">' + L3('Пройти тест', 'Zrób test', 'Take the test') + '</button>' + how + '</div></div>';
      el.querySelector('#wGo').onclick = function () { startGate(c, {tut:false, test:true}, ls.length, function () { route(); }); }; bindHow();
      return;
    }
    var nCards = ls.filter(function (l) { return wIsBoss(l) && done[l.id]; }).length, nAll = ls.filter(wIsBoss).length, nJ = ls.filter(function (l) { return done[l.id]; }).length;
    var tile = function (t, ic, nm, v) { return '<a class="wp-a" href="' + base + '/' + t + '"><i>' + kIco(ic) + '</i><b>' + esc(nm) + '</b><em' + (t === 'shop' ? ' id="wpCoins"' : '') + '>' + v + '</em></a>'; };
    el.style.setProperty('--fc', F.color); el.style.setProperty('--fi', wInk(F.color)); el.style.setProperty('--cp', wTone(c));
    el.innerHTML = '<div class="kr wp"><a class="wp-team" href="' + base + '/me">' + wCrest(F) + '<span class="wp-tt"><b>' + esc(wl(F)) + '</b><small>' + esc(wl(F.motto)) + '</small><span class="wp-pts"><b>' + pts + '</b> ' + esc(wl(W.points)) + '</span></span></a>' +
      (E ? '<a class="wp-pet" href="' + base + '/pet" id="wpPet">' + kPet(E, 2, 'happy', F.color) + '<span><b>' + esc(wl(E.pet.name)) + '</b><small>' + L3('Талісман', 'Maskotka', 'Mascot') + '</small></span></a>' : '') +
      '<div class="wp-g">' + (E ? tile('shop', 'shop', L3('Лавка', 'Sklep', 'Shop'), ecoIco(E)) : '') + tile('rank', 'cup', wl(W.standings), L3('Рейтинг команд', 'Ranking drużyn', 'Team table')) + tile('cards', 'cards', wl(W.collection), nCards + ' / ' + nAll) + tile('journal', 'mail', wl(W.journal.title), nJ + ' / ' + ls.length) + '</div><div class="wp-ft">' + how + '<button type="button" class="wp-how" data-share>' + L3('Поділитися командою', 'Pochwal się drużyną', 'Share my team') + '</button></div></div>';
    bindHow(); el.querySelector('[data-share]').onclick = function () { shareOpen({c:c, F:F, kind:'team'}); };
    if (E) ecoState(c).then(function (s) {
      var p = el.querySelector('#wpPet'), co = el.querySelector('#wpCoins'); if (!s) { if (p) p.remove(); if (co) co.textContent = ''; return; }
      if (co) co.innerHTML = ecoIco(E) + ' ' + (s.admin ? '∞' : s.coins);
      if (p) p.innerHTML = ecoPet(E, {xp:s.xp, equipped:s.equipped, mood:s.mood === 'sleepy' ? 'happy' : s.mood}) + '<span><b>' + esc(wl(E.pet.name)) + '</b><small>' + L3('Талісман, рівень ', 'Maskotka, poziom ', 'Mascot, level ') + ecoLevel(s.xp) + '</small></span>';
    });
  });
}

/* ---- нагорода на екрані результату ---- */
function worldReward(extra, c, l, ls, pct, prevDone) {
  var W = worldOf(c); if (!W || !extra) return;
  var gain = wLessonPts(l, pct), had = prevDone && prevDone[l.id];
  if (had) gain = Math.max(0, gain - wLessonPts(l, had.score));
  var el = document.createElement('div'); el.className = 'w-gain'; extra.prepend(el);
  wFaction(c).then(function (f) {
    var F = f && W.factions[f];
    if (!F) {
      el.innerHTML = '<div class="w-cta"><span class="w-rit-i">' + esc(W.ritual.icon) + '</span><div><b>' + esc(wl(W.ritual.title)) + '</b><p class="small muted">' + tx({uk:'Обери сторону, щоб цей урок приніс їй очки.', pl:'Wybierz stronę, aby ta lekcja dała jej punkty.', en:'Pick a side so this lesson earns it points.'}) + '</p></div><button type="button" class="btn btn-red btn-sm" id="wGo2">' + tx({uk:'Ритуал', pl:'Rytuał', en:'Ritual'}) + '</button></div>';
      el.querySelector('#wGo2').onclick = function () { wRitual(c, function () { el.remove(); worldReward(extra, c, l, ls, pct, prevDone); }); };
      return;
    }
    el.style.setProperty('--fc', F.color);
    el.innerHTML = '<div class="w-me">' + wCrest(F) + '<div class="w-me-t"><small>' + esc(wl(F)) + '</small><b class="w-plus">+<span id="wCnt">0</span> ' + esc(W.points.icon) + '</b><small>' + esc(wl(W.points)) + '</small></div></div>';
    var cnt = el.querySelector('#wCnt'), k = 0, stepN = Math.max(1, Math.ceil(gain / 25)), tm = setInterval(function () { k = Math.min(gain, k + stepN); cnt.textContent = k; if (k >= gain) clearInterval(tm); }, 35);
    var jl = '<a class="btn btn-ghost btn-sm" href="#/world/' + esc(c.id) + '/journal">' + esc(W.journal.icon) + ' ' + tx({uk:'Нова сторінка: ', pl:'Nowa strona: ', en:'New page: '}) + esc(wl(W.journal.title)) + '</a>';
    if (wIsBoss(l) && pct >= 50 && !had) {
      var b = (l.variants && l.variants.badge) || {}, words = wWords(l, 3);
      el.insertAdjacentHTML('beforeend', '<div class="w-newcard"><div class="eyebrow">' + tx({uk:'Нова картка!', pl:'Nowa karta!', en:'New card!'}) + ' · ' + esc(wl(W.collection)) + '</div>' + wCardHtml(W, l, b, words, pct >= 100, false) + '</div>');
    }
    el.insertAdjacentHTML('beforeend', '<div class="row" style="justify-content:center;margin-top:8px">' + jl + '</div>');
  });
}

/* ---- картка колекції ---- */
function wCardHtml(W, l, b, words, gold, locked) {
  if (locked) return '<div class="w-card locked"><div class="w-card-i">' + esc(W.cardIcon) + '</div><b>???</b><small>' + tx({uk:'Урок ', pl:'Lekcja ', en:'Lesson '}) + l.num + '</small></div>';
  return '<div class="w-card' + (gold ? ' gold' : '') + '" tabindex="0"><div class="w-card-in"><div class="w-card-f"><div class="w-card-i">' + esc(b.icon || W.cardIcon) + '</div><b>' + esc(lf(b, 'name') || tr(l, 'title')) + '</b><small>' + esc(tr(l, 'title')) + '</small>' + (gold ? '<span class="w-gold">★ 100%</span>' : '') + '</div>' +
    '<div class="w-card-b"><p class="small">' + esc(lf(b, 'text') || '') + '</p><ul>' + words.map(function (w) { return '<li><b>' + esc(w.w) + '</b><br><small>' + esc(wordMeaning(w)) + '</small></li>'; }).join('') + '</ul></div></div></div>';
}
function wBindCards(root) {
  root.querySelectorAll('.w-card:not(.locked)').forEach(function (cd) { cd.onclick = function (e) { if (e.target.closest('.spk')) return; cd.classList.toggle('flip'); }; cd.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cd.classList.toggle('flip'); } }; });
  root.querySelectorAll('.spk[data-say]').forEach(function (s) { s.onclick = function (e) { e.stopPropagation(); say(s.dataset.say); }; });
}

/* dzienniki kursów (300 KB) ładują się po starcie strony, a nie razem z nią */
var JOURNAL_FILES = ['hp:3', 'tvd:4', 'himym:4', 'friends:3', 'homealone:2', 'zootopia:2', 'cars:2', 'got:2', 'dune:2', 'mentalist:1'], JOURNALS_P = null;
function loadJournals() {
  if (!JOURNALS_P) JOURNALS_P = Promise.all(JOURNAL_FILES.map(function (f) { return new Promise(function (res) { var s = document.createElement('script'), a = f.split(':'); s.src = 'content/journal-' + a[0] + '.js?v=' + a[1]; s.async = true; s.onload = s.onerror = function () { res(); }; document.head.appendChild(s); }); }));
  return JOURNALS_P;
}
/* ---- запис журналу ---- */
function wJournalHand(slug, l, F) {
  var e = ((window.MOVILANG_JOURNALS || {})[slug] || {})[l.num]; if (!e) return null;
  var gl = {}; wWords(l).forEach(function (w) { gl[String(w.w).toLowerCase()] = w; });
  function fx(s, lg) { return gTxtG(s).replace(/\{faction\}/g, F ? (F[lg] || F.en) : ''); }
  var en = esc(fx(e.en, 'en')).replace(/\[\[([\s\S]+?)\]\]/g, function (_, w) { var raw = w.replace(/&#39;/g, "'").replace(/&amp;/g, '&'), g = gl[raw.toLowerCase()]; return '<mark' + (g ? ' title="' + esc(g.w + ' — ' + wordMeaning(g)) + '"' : '') + '>' + w + '</mark>'; });
  var trn = LANG !== 'en' && e[LANG] ? '<details class="w-tr"><summary>' + tx({uk:'Переклад', pl:'Tłumaczenie', en:'Translation'}) + '</summary><p>' + esc(fx(e[LANG], LANG)) + '</p></details>' : '';
  return '<p class="w-txt">' + en + '</p>' + trn;
}
function wJournalEntry(W, l, p, F, slug) {
  var hand = slug ? wJournalHand(slug, l, F) : null;
  var ws = wWords(l, 6).filter(function (w) { return w.w; }), J = W.journal;
  var v = {scene_en: String(l.scene_en || '').replace(/[.!?…\s]+$/, ''), faction: F ? F.en : ''};
  ws.slice(0, 3).forEach(function (w, i) { v['w' + (i + 1)] = w.w; v['t' + (i + 1)] = wordMeaning(w); v['line' + (i + 1)] = w.line || ''; });
  var lines = J.lines, start = (l.num || 0) % lines.length, txt = '';
  for (var k = 0; k < lines.length && !txt; k++) {
    var tpl = lines[(start + k) % lines.length], ok = true;
    var out = tpl.replace(/\{(\w+)\}/g, function (_, key) { if (!v[key]) ok = false; return v[key] || ''; });
    if (ok) txt = out;
  }
  if (!txt) txt = ws.length ? 'Today: ' + ws.slice(0, 3).map(function (w) { return w.w; }).join(', ') + '.' : (v.scene_en || tr(l, 'scene') || tr(l, 'title')) + '.';
  txt = esc(txt);
  ws.slice(0, 3).forEach(function (w) { txt = txt.replace(new RegExp('(“|\\b)(' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=”|\\b)', 'i'), '$1<mark title="' + esc(wordMeaning(w)) + '">$2</mark>'); });
  var b = (l.variants && l.variants.badge) || {};
  return '<article class="w-page"><header><span>' + tx({uk:'Сторінка ', pl:'Strona ', en:'Page '}) + l.num + '</span><time>' + fmtDate(p.completed_at) + '</time></header>' +
    '<h4>' + esc(tr(l, 'title')) + '</h4><p class="w-open">' + esc(J.open) + '</p>' + (hand || '<p class="w-txt">' + txt + '</p>') +
    (p.answer && String(p.answer).trim().length > 2 ? '<blockquote class="w-mine"><small>' + tx({uk:'Мій запис', pl:'Mój wpis', en:'My entry'}) + '</small>' + esc(String(p.answer).slice(0, 1200)) + '</blockquote>' : '') +
    '<p class="w-sign">' + esc(J.sign.replace('{faction}', F ? F.en : '')) + '</p>' + (b.icon ? '<div class="w-stamp" title="' + esc(lf(b, 'name') || '') + '">' + esc(b.icon) + '</div>' : '') + '</article>';
}

/* ---- сторінка «Мій світ» ---- */
function viewWorld(cid, tab) {
  tab = tab || 'me';
  return Promise.all([API.getCourse(cid), API.listLessons(cid), API.myProgress(), loadJournals()]).then(function (r) {
    var c = r[0], ls = r[1] || [], done = {}, W = worldOf(c);
    if (!c || !W) { $app.innerHTML = '<div class="page"><div class="empty">' + tx({uk:'Для цього курсу ігрового світу ще немає.', pl:'Ten kurs nie ma jeszcze świata gry.', en:'This course has no game world yet.'}) + '</div></div>'; return; }
    setAmbient(ambTheme(c)); if (typeof fxCourse === 'function') fxCourse(c);
    (r[2] || []).forEach(function (p) { done[p.lesson_id] = p; });
    return wFaction(c).then(function (f) {
      var F = f && W.factions[f], pts = wPoints(ls, done);
      var EC = ecoOf(c); window.ECO_LASTC = c; window.ECO_TEAM = EC && F ? {E:EC, col:F.color, F:F} : null; var tabs = [['me', tx({uk:'Мій світ', pl:'Mój świat', en:'My world'})]].concat(EC ? [['pet', '🐾 ' + tx({uk:'Спутник', pl:'Towarzysz', en:'Companion'})], ['shop', '🛍️ ' + tx({uk:'Лавка', pl:'Sklep', en:'Shop'})]] : []).concat([['rank', '🏆 ' + wl(W.standings)], ['cards', W.cardIcon + ' ' + wl(W.collection)], ['journal', W.journal.icon + ' ' + wl(W.journal.title)]]);
      var nDoneW = ls.filter(function (l) { return done[l.id]; }).length, bossW = ls.filter(wIsBoss), nCardsW = bossW.filter(function (l) { return done[l.id]; }).length;
      var artW = POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : '', quiet = window.WX_LAST === c.id;
      var TI = {me:'🗺️', pet:'🐾', shop:'🛍️', rank:'🏆', cards:W.cardIcon, journal:W.journal.icon};
      $app.innerHTML = '<div class="page w-world wx' + (quiet ? ' wx-quiet' : '') + '" style="--fi:' + wInk(F ? F.color : '') + ';--cp:' + wTone(c) + ';--fc:' + esc(F ? F.color : '#e8b93a') + '">' +
        '<section class="wx-hero"><div class="wx-bg"' + (artW ? ' style="background-image:url(\'' + esc(artW) + '\')"' : '') + '></div><div class="wx-shade"></div><div class="wx-glow"></div>' +
          '<div class="wx-parts" aria-hidden="true">' + Array.apply(null, Array(14)).map(function (_, i) { return '<i style="--i:' + i + ';--x:' + ((i * 37) % 100) + '%;--d:' + (6 + (i * 7) % 9) + 's"></i>'; }).join('') + '</div>' +
          '<a class="wx-back" href="#/course/' + esc(c.id) + '">← ' + esc(tr(c, 'title')) + '</a>' +
          '<div class="wx-hin"><div class="wx-crest">' + (F ? wCrest(F, true) : '<span class="w-crest big wx-q">' + esc(W.ritual.icon) + '</span>') + '<span class="wx-orbit"></span></div>' +
            '<div class="wx-ht"><span class="wx-k">' + tx({uk:'Ігровий світ', pl:'Świat gry', en:'Game world'}) + '</span><h1>' + esc(tr(c, 'title')) + '</h1>' +
            (F ? '<p class="wx-f"><b>' + esc(wl(F)) + '</b><span>' + esc(wl(F.motto)) + '</span></p>' : '<p class="wx-f"><span>' + esc(wl(W.ritual.title)) + '</span></p>') + '</div>' +
            '</div>' + (EC && USER && tab !== 'pet' ? '<a class="wx-pet" id="wxPet" href="#/world/' + esc(c.id) + '/pet"></a>' : '') +
          (F ? '<div class="wx-stats">' +
            '<div><b data-n="' + pts + '">' + (quiet ? pts : 0) + '</b><span>' + esc(W.points.icon + ' ' + wl(W.points)) + '</span></div>' +
            '<div><b data-n="' + nDoneW + '" data-s="/' + ls.length + '">' + (quiet ? nDoneW + '/' + ls.length : '0/' + ls.length) + '</b><span>📚 ' + tx({uk:'уроків', pl:'lekcji', en:'lessons'}) + '</span></div>' +
            '<div><b data-n="' + nCardsW + '" data-s="/' + bossW.length + '">' + (quiet ? nCardsW + '/' + bossW.length : '0/' + bossW.length) + '</b><span>' + esc(W.cardIcon + ' ' + wl(W.collection)) + '</span></div>' +
            '<div id="wRank"><b>…</b><span>🏅 ' + tx({uk:'місце', pl:'miejsce', en:'rank'}) + '</span></div>' +
            (EC && USER ? '<div id="wxCoins" style="--cc:' + esc(EC.cur.color) + '"><b>…</b><span>' + ecoIco(EC) + ' ' + esc(wl(EC.cur.name)) + '</span></div>' : '') + '</div>' : '') +
        '</section>' +
        '<nav class="wx-tabs"><div class="wx-tabs-in">' + tabs.map(function (x) { var lbl = String(x[1]).replace(/^\S+\s/, function (m) { return /[A-Za-zА-Яа-яІіЇїЄєҐґĄąĆćĘęŁłŃńÓóŚśŹźŻż]/.test(m) ? m : ''; }); return '<a href="#/world/' + esc(c.id) + '/' + x[0] + '" data-t="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '"><span class="wx-ti">' + esc(TI[x[0]] || '') + '</span><span>' + esc(lbl) + '</span></a>'; }).join('') + '<i class="wx-ind"></i></div></nav>' +
        '<div id="wBody" class="wx-body" data-tab="' + esc(tab) + '"></div></div>';
      wxInit(c, EC, quiet);
      var body = document.getElementById('wBody');
      if (!F && tab !== 'rank') {
        body.innerHTML = '<div class="w-cta big"><span class="w-rit-i">' + esc(W.ritual.icon) + '</span><div><b>' + esc(wl(W.ritual.title)) + '</b><p class="muted">' + esc(wl(W.ritual.intro)) + '</p></div><button type="button" class="btn btn-red" id="wGo">' + tx({uk:'Почати ритуал', pl:'Zacznij rytuał', en:'Start the ritual'}) + '</button></div>';
        body.querySelector('#wGo').onclick = function () { wRitual(c, function () { route(); }); };
        return;
      }
      if (tab === 'me') {
        var bosses = ls.filter(wIsBoss), nCards = bosses.filter(function (l) { return done[l.id]; }).length, nDone = ls.filter(function (l) { return done[l.id]; }).length;
        var arcs = []; ls.forEach(function (l) { var a = (l.variants && (l.variants['arc_' + LANG] || l.variants.arc)) || ''; var g = arcs[arcs.length - 1]; if (!g || g.name !== a) arcs.push(g = {name:a, n:0, d:0}); g.n++; if (done[l.id]) g.d++; });
        body.innerHTML = '<div class="w-stats wx-hide"><div><b>' + pts + '</b><span>' + esc(W.points.icon + ' ' + wl(W.points)) + '</span></div><div><b>' + nDone + '/' + ls.length + '</b><span>' + tx({uk:'уроків', pl:'lekcji', en:'lessons'}) + '</span></div><div><b>' + nCards + '/' + bosses.length + '</b><span>' + esc(wl(W.collection)) + '</span></div><div id="wRank"><b>…</b><span>' + tx({uk:'місце', pl:'miejsce', en:'rank'}) + '</span></div></div>' +
          '<h3 class="w-h">' + tx({uk:'Мапа арок', pl:'Mapa łuków', en:'Arc map'}) + '</h3><div class="w-map">' + arcs.map(function (a, i) { var pc = Math.round(a.d / a.n * 100); return '<div class="w-arc' + (pc >= 100 ? ' full' : '') + '"><span class="w-arc-n">' + (i + 1) + '</span><div><b>' + esc(a.name.replace(/^[^·]*·\s*/, '') || '—') + '</b><div class="w-bar"><i style="width:' + pc + '%"></i></div><small class="muted">' + a.d + '/' + a.n + '</small></div></div>'; }).join('') + '</div>' +
          '<h3 class="w-h">' + esc(wl(W.artifacts)) + '</h3><div class="bdgs">' + ls.filter(function (l) { return done[l.id] && l.variants && l.variants.badge; }).map(function (l) { var b = l.variants.badge; return '<div class="bdg" title="' + esc(lf(b, 'text') || '') + '"><span class="bdg-i">' + esc(b.icon) + '</span><b>' + esc(lf(b, 'name')) + '</b><small>' + tx({uk:'Урок ', pl:'Lekcja ', en:'Lesson '}) + l.num + '</small></div>'; }).join('') + '</div>';
        if (USER && SB()) rpc('world_me', {p_course:c.id}).then(function (x) { var rk = x && x[0] && x[0].rank; if (rk) document.querySelector('#wRank b').textContent = '#' + rk; }).catch(function () { document.querySelector('#wRank b').textContent = '—'; });
        else document.querySelector('#wRank b').textContent = '—';
      }
      if (tab === 'shop' || tab === 'pet') ecoTab(body, tab, c, W, F, ls, done);
      if (USER && EC) ecoState(c).then(function (es) { applyEcoTheme(c); if (es && tab === 'me') { var hc = document.querySelector('.wx-crest .w-crest'); if (hc) hc.outerHTML = ecoCrest(F, EC, es, true); } });
      if (tab === 'rank') {
        body.innerHTML = '<div id="ecoCup"></div>' + (EC ? '<h3 class="w-h">' + tx({uk:'За весь час', pl:'Od początku', en:'All time'}) + '</h3>' : '') + '<div id="wSt"><span class="muted">…</span></div><h3 class="w-h">' + tx({uk:'Топ-10 учнів', pl:'Top 10 uczniów', en:'Top 10 learners'}) + '</h3><div id="wTop"><span class="muted">…</span></div>';
        if (!SB()) { body.innerHTML = '<div class="empty">' + tx({uk:'Рейтинг доступний лише з базою.', pl:'Ranking dostępny tylko z bazą.', en:'Standings need the database.'}) + '</div>'; return; }
        ecoCupHtml(c, W, f).then(function (h) { var x = document.getElementById('ecoCup'); if (x) x.innerHTML = h; });
        rpc('world_standings', {p_course:c.id}).then(function (rows) {
          var m = {}; (rows || []).forEach(function (x) { m[x.faction] = x; });
          var list = Object.keys(W.factions).map(function (k) { return {k:k, F:W.factions[k], p:m[k] ? m[k].points : 0, n:m[k] ? m[k].members : 0}; }).sort(function (a, b) { return b.p - a.p; });
          var max = Math.max(1, list[0].p);
          document.getElementById('wSt').innerHTML = '<div class="w-cup">' + list.map(function (x, i) { return '<div class="w-row' + (x.k === f ? ' mine' : '') + '" style="--fc:' + esc(x.F.color) + '"><span class="w-pos">' + (i + 1) + '</span>' + wCrest(x.F) + '<div class="w-row-m"><b>' + esc(wl(x.F)) + '</b><div class="w-bar"><i style="width:' + Math.round(x.p / max * 100) + '%"></i></div><small class="muted">' + x.n + ' ' + tx({uk:'учнів', pl:'uczniów', en:'learners'}) + '</small></div><b class="w-row-p">' + x.p + ' ' + esc(W.points.icon) + '</b></div>'; }).join('') + '</div>';
        }).catch(function () { document.getElementById('wSt').innerHTML = '<div class="empty">' + tx({uk:'Рейтинг ще не запущено.', pl:'Ranking jeszcze nie działa.', en:'Standings are not live yet.'}) + '</div>'; });
        if (USER) rpc('world_top', {p_course:c.id}).then(function (rows) {
          document.getElementById('wTop').innerHTML = (rows || []).length ? '<ol class="w-top">' + rows.map(function (x) { var FF = W.factions[x.faction] || {}; return '<li class="' + (x.me ? 'mine' : '') + '"><span>' + esc(FF.icon || '') + '</span><b>' + esc(x.nick) + '</b><em>' + x.points + ' ' + esc(W.points.icon) + '</em></li>'; }).join('') + '</ol>' : '<p class="muted">—</p>';
        }).catch(function () { document.getElementById('wTop').innerHTML = '<p class="muted">—</p>'; });
        else document.getElementById('wTop').innerHTML = '<p class="muted"><a href="#/login">' + t('Увійди') + '</a></p>';
      }
      if (tab === 'cards') {
        var bs = ls.filter(wIsBoss), got = bs.filter(function (l) { return done[l.id]; }).length;
        body.innerHTML = '<p class="muted">' + tx({uk:'Картки видаються за «босів» і фінал. Натисни на картку, щоб перевернути й повторити слова. Золота рамка — за 100 %.', pl:'Karty zdobywasz za „bossów” i finał. Kliknij kartę, aby ją odwrócić i powtórzyć słowa. Złota ramka — za 100%.', en:'Cards come from bosses and the finale. Tap a card to flip it and review its words. Gold frame for 100%.'}) + '</p><p><b>' + got + ' / ' + bs.length + '</b> · ' + (bs.length - got ? tx({uk:'залишилось знайти ', pl:'zostało do znalezienia ', en:'left to find: '}) + (bs.length - got) : tx({uk:'колекцію зібрано!', pl:'kolekcja kompletna!', en:'collection complete!'})) + '</p>' +
          '<div class="w-album">' + bs.map(function (l) { var p = done[l.id]; return wCardHtml(W, l, (l.variants && l.variants.badge) || {}, wWords(l, 3), p && +p.score >= 100, !p); }).join('') + '</div>';
        wBindCards(body);
      }
      if (tab === 'journal') {
        var pages = ls.filter(function (l) { return done[l.id]; });
        body.innerHTML = '<div class="w-book"><div class="w-cover"><span>' + esc(W.journal.icon) + '</span><h3>' + esc(wl(W.journal.title)) + '</h3><p class="muted small">' + esc(USER ? (USER.name || USER.email || '') : '') + ' · ' + pages.length + ' / ' + ls.length + '</p>' + '<div class="w-gsel">' + tx({uk:'Пиши про мене як:', pl:'Pisz o mnie jako:', en:'Write about me as:'}) + ' ' + [['', tx({uk:'обидві форми', pl:'obie formy', en:'both'})], ['m', tx({uk:'він', pl:'on', en:'he'})], ['f', tx({uk:'вона', pl:'ona', en:'she'})]].map(function (o) { return '<button type="button" class="tgl' + (genderOf() === o[0] ? ' on' : '') + '" data-g="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' + (pages.length ? '<button type="button" class="btn btn-ghost btn-sm" id="wPrint">🖨 ' + tx({uk:'Завантажити PDF', pl:'Pobierz PDF', en:'Download PDF'}) + '</button>' : '') + '</div>' +
          (pages.length ? pages.map(function (l) { return wJournalEntry(W, l, done[l.id], F, c.slug); }).join('') : '<div class="empty">' + tx({uk:'Пройди перший урок — і тут з\'явиться перша сторінка.', pl:'Ukończ pierwszą lekcję — pojawi się tu pierwsza strona.', en:'Finish your first lesson to unlock the first page.'}) + '</div>') +
          (pages.length < ls.length ? '<div class="w-page locked">🔒 ' + tx({uk:'Наступна сторінка відкриється після уроку ', pl:'Następna strona otworzy się po lekcji ', en:'The next page unlocks after lesson '}) + (ls.filter(function (l) { return !done[l.id]; })[0] || {}).num + '</div>' : '') + '</div>';
        wBindCards(body); body.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { var g = b.dataset.g; lsSet('ml_gender', g); if (USER) USER.gender = g; (USER && API.setGender ? API.setGender(g) : Promise.resolve()).catch(function () {}).then(function () { route(); }); }; }); var pb = document.getElementById('wPrint'); if (pb) pb.onclick = function () { document.documentElement.classList.add('print-journal'); setTimeout(function () { window.print(); document.documentElement.classList.remove('print-journal'); }, 200); };
      }
    });
  });
}


/* ---- світ курсу: оболонка (герой, вкладки з повзунком, лічильники) ---- */
function wxInit(c, EC, quiet) {
  window.WX_LAST = c.id;
  var tabs = document.querySelector('.wx-tabs-in'), ind = tabs && tabs.querySelector('.wx-ind'), on = tabs && tabs.querySelector('a.on');
  function place(el, anim) { if (!el || !ind) return; if (!anim) ind.style.transition = 'none'; ind.style.width = el.offsetWidth + 'px'; ind.style.transform = 'translateX(' + el.offsetLeft + 'px)'; if (!anim) { void ind.offsetWidth; ind.style.transition = ''; } }
  if (on) {
    var prev = window.WX_IND; if (prev && quiet) { ind.style.transition = 'none'; ind.style.width = prev.w + 'px'; ind.style.transform = 'translateX(' + prev.x + 'px)'; void ind.offsetWidth; ind.style.transition = ''; requestAnimationFrame(function () { place(on, true); }); } else place(on, false);
    window.WX_IND = {x:on.offsetLeft, w:on.offsetWidth};
    var sc = tabs.parentNode; if (on.offsetLeft + on.offsetWidth > sc.clientWidth || on.offsetLeft < sc.scrollLeft) sc.scrollLeft = on.offsetLeft - 24;
    tabs.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { place(a, true); window.WX_IND = {x:a.offsetLeft, w:a.offsetWidth}; tabs.querySelectorAll('a').forEach(function (b) { b.classList.toggle('on', b === a); }); }); });
    window.addEventListener('resize', function rs() { if (!document.body.contains(on)) { window.removeEventListener('resize', rs); return; } place(tabs.querySelector('a.on'), false); });
  }
  if (!quiet) document.querySelectorAll('.wx-stats b[data-n]').forEach(function (b, i) { var n = +b.dataset.n, suf = b.dataset.s || ''; setTimeout(function () { var t0 = performance.now(); (function f(t) { var k = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(n * e) + suf; if (k < 1) requestAnimationFrame(f); })(t0); }, 250 + i * 90); });
  if (USER && SB()) rpc('world_me', {p_course:c.id}).then(function (x) { var rk = x && x[0] && x[0].rank, el = document.querySelector('#wRank b'); if (el) el.textContent = rk ? '#' + rk : '—'; }).catch(function () { var el = document.querySelector('#wRank b'); if (el) el.textContent = '—'; });
  else { var el = document.querySelector('#wRank b'); if (el) el.textContent = '—'; }
  if (EC && USER) ecoState(c).then(function (s) {
    var pe = document.getElementById('wxPet'), co = document.querySelector('#wxCoins b');
    if (!s) { if (pe) pe.remove(); if (co) co.parentNode.remove(); return; }
    if (pe) { var TM = window.ECO_TEAM && ECO_TEAM.E === EC ? ECO_TEAM.F : null;
      pe.innerHTML = ecoPet(EC, {xp:s.xp, equipped:s.equipped, mood:s.mood === 'sleepy' ? 'happy' : s.mood}) + '<span class="wx-say"><small>' + (TM ? tx({uk:'Талісман твоєї команди', pl:'Maskotka twojej drużyny', en:'Your team’s mascot'}) : tx({uk:'Твій спутник', pl:'Twój towarzysz', en:'Your companion'})) + '</small><b>' + esc(wl(EC.pet.name)) + '</b><em>' + tx({uk:'рівень ', pl:'poziom ', en:'level '}) + ecoLevel(s.xp) + '</em></span>'; }
    if (co) { if (s.admin) co.textContent = '∞'; else if (quiet) co.textContent = s.coins; else ecoCount(co, 0, s.coins, 1000); }
  });
  /* легкий паралакс фону героя */
  var hero = document.querySelector('.wx-hero'), bg = hero && hero.querySelector('.wx-bg');
  if (bg && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var onScroll = function () { if (!document.body.contains(bg)) { window.removeEventListener('scroll', onScroll); return; } var y = Math.min(300, window.scrollY); bg.style.transform = 'translateY(' + (y * .35) + 'px) scale(' + (1.08 + y / 3000) + ')'; };
    window.addEventListener('scroll', onScroll, {passive:true});
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; hero.style.setProperty('--mx', dx.toFixed(3)); hero.style.setProperty('--my', dy.toFixed(3)); });
  }
}

/* ================= ЕКОНОМІКА КУРСУ: монети, лавка, спутник, кубок місяця ================= */
/* Дані: eco.js (MOVILANG_ECO). Монети рахує сервер (RPC eco_*); тут лише показ і анімації. */
function ecoOf(c) { var E = window.MOVILANG_ECO || {}; return c && c.slug && E[c.slug] ? E[c.slug] : null; }
var ECO_LV = [0, 40, 100, 180, 280, 400, 540, 700, 880, 1080], ECO_ST = {};
function ecoLevel(xp) { var n = 0; ECO_LV.forEach(function (t) { if (t <= (xp || 0)) n++; }); return Math.max(1, n); }
function ecoStage(lv) { return lv >= 10 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0; }
function ecoNext(xp) { var lv = ecoLevel(xp); if (lv >= 10) return {lv:10, pct:100, need:0}; var a = ECO_LV[lv - 1], b = ECO_LV[lv]; return {lv:lv, pct:Math.round((xp - a) / (b - a) * 100), need:b - xp}; }
function ecoState(c, force) {
  if (!USER || !SB() || !c) return Promise.resolve(null);
  var k = ECO_ST[c.id]; if (!force && k && Date.now() - k.t < 60000) return Promise.resolve(k.s);
  return rpc('eco_state', {p_course:c.id}).then(function (s) { ECO_ST[c.id] = {t:Date.now(), s:s}; return s; }).catch(function () { return null; });
}
function ecoPut(c, s) { if (s) ECO_ST[c.id] = {t:Date.now(), s:s}; }
function ecoIco(E) { return E.cur.icon === '🪙' ? '<svg class="eco-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFD84A" stroke="#050B1E" stroke-width="2"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#C8901A" stroke-width="1.6"/><path d="M12 8l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8L8 10.9l2.8-.3z" fill="#C8901A"/></svg>' : esc(E.cur.icon); }
function ecoItem(E, id) { return E.items.filter(function (i) { return i.id === id; })[0]; }
function ecoCur(E, n, cls) { return '<span class="eco-c' + (cls ? ' ' + cls : '') + '" style="--cc:' + esc(E.cur.color) + '"><i>' + ecoIco(E) + '</i><b>' + (n == null ? '…' : n) + '</b></span>'; }
var ECO_KIND = {
  hint: {g:'use', t:{uk:'Прибирає половину неправильних варіантів у завданні з вибором.', pl:'Usuwa połowę błędnych odpowiedzi w zadaniu z wyborem.', en:'Removes half of the wrong options in a choice task.'}},
  freeze: {g:'use', t:{uk:'Рятує серію: якщо пропустиш один день, вона не згорить.', pl:'Ratuje serię: jeden opuszczony dzień jej nie zgasi.', en:'Saves your streak if you miss one day.'}},
  boost: {g:'use', t:{uk:'Наступний урок приносить подвійні монети.', pl:'Następna lekcja daje podwójne monety.', en:'Your next lesson pays double coins.'}},
  food: {g:'use', t:{uk:'Нагодуй спутника: +досвід і гарний настрій.', pl:'Nakarm towarzysza: +doświadczenie i dobry humor.', en:'Feed your companion: +XP and a good mood.'}},
  frame: {g:'look', t:{uk:'Рамка навколо твого герба у світі курсу.', pl:'Ramka wokół twojego herbu w świecie kursu.', en:'A frame around your crest in the course world.'}},
  theme: {g:'look', t:{uk:'Оформлення уроків цього курсу.', pl:'Wygląd lekcji tego kursu.', en:'A look for this course\'s lessons.'}},
  outfit: {g:'pet', t:{uk:'Одяг для спутника.', pl:'Strój dla towarzysza.', en:'An outfit for your companion.'}},
  room: {g:'room', t:{uk:'Для кімнати талісмана.', pl:'Do pokoju maskotki.', en:'For the mascot’s room.'}},
  sticker: {g:'look', t:{uk:'Набір стікерів для чатів із героями.', pl:'Zestaw naklejek do czatów z bohaterami.', en:'A sticker pack for character chats.'}}
};
function ecoMoodTxt(E, m) {
  return m === 'happy' ? tx({uk:'Настрій чудовий. Час на нову сцену!', pl:'Humor świetny. Czas na nową scenę!', en:'In a great mood. Time for a new scene!'})
    : m === 'sad' ? tx({uk:'Сумує без тебе. Один урок, і настрій повернеться.', pl:'Tęskni za tobą. Jedna lekcja i humor wróci.', en:'Misses you. One lesson and the mood comes back.'})
    : m === 'sleepy' ? tx({uk:'Дрімає, поки тебе немає. Торкнись, щоб розбудити.', pl:'Drzemka podczas twojej nieobecności. Dotknij, aby obudzić.', en:'Dozed off while you were away. Tap to wake up.'})
    : tx({uk:'Пройди урок, і з яйця хтось вилупиться.', pl:'Ukończ lekcję, a coś się wykluje.', en:'Finish a lesson and the egg will hatch.'});
}
function ecoPet(E, s, big, forceStage) {
  var xp = s ? s.xp : 0, lv = ecoLevel(xp), st = forceStage != null ? forceStage : ecoStage(lv), mood = s ? s.mood : 'new', eq = (s && s.equipped) || {}, out = eq.outfit && ecoItem(E, eq.outfit);
  if (mood === 'new' && xp > 0) mood = 'happy';
  if (window.MLPET && E.pet.sp) return '<div class="eco-pet st' + st + ' m-' + mood + (big ? ' big' : '') + '" style="--aura:' + esc(E.pet.aura) + '"><div class="ep-aura"></div>' + MLPET.svg(E.pet.sp, st, mood, st > 0 ? out : null, window.ECO_TEAM && ECO_TEAM.E === E ? ECO_TEAM.col : '') + '</div>';
  return '<div class="eco-pet st' + st + ' m-' + mood + (big ? ' big' : '') + '" style="--aura:' + esc(E.pet.aura) + '"><div class="ep-aura"></div><div class="ep-body"><span class="ep-e">' + esc(E.pet.stages[st]) + '</span></div><div class="ep-shadow"></div></div>';
}
function ecoXpBar(s) { var n = ecoNext(s ? s.xp : 0); return '<div class="eco-xp"><div class="eco-xp-t"><b>' + tx({uk:'Рівень ', pl:'Poziom ', en:'Level '}) + n.lv + '</b><small>' + (n.need ? tx({uk:'ще ', pl:'jeszcze ', en:''}) + n.need + ' XP' + tx({uk:' до наступного', pl:' do następnego', en:' to next'}) : tx({uk:'максимум!', pl:'maksimum!', en:'max!'})) + '</small></div><div class="eco-xp-b"><i style="width:' + n.pct + '%"></i></div></div>'; }
function ecoCrest(F, E, s, big) {
  var fr = s && s.equipped && s.equipped.frame && ecoItem(E, s.equipped.frame);
  return fr ? '<span class="eco-frame' + (big ? ' big' : '') + '" style="--ring:' + esc(fr.ring) + '">' + wCrest(F, big) + '</span>' : wCrest(F, big);
}
/* летючі монети з точки до гаманця */
function ecoBurst(from, to, icon, n) {
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var a = from.getBoundingClientRect(), b = to ? to.getBoundingClientRect() : {left:innerWidth - 60, top:20, width:0, height:0};
  for (var i = 0; i < Math.min(14, Math.max(4, n)); i++) (function (i) {
    var s = document.createElement('span'); s.className = 'eco-fly'; if (icon === '🪙') s.innerHTML = ecoIco({cur:{icon:icon}}); else s.textContent = icon; document.body.appendChild(s);
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = (Math.random() - .5) * 160, dy = -60 - Math.random() * 90;
    s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
    var anim = s.animate([{transform:'translate(-50%,-50%) scale(.4)', opacity:0}, {transform:'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(1.15)', opacity:1, offset:.35},
      {transform:'translate(calc(-50% + ' + (b.left + b.width / 2 - x0) + 'px),calc(-50% + ' + (b.top + b.height / 2 - y0) + 'px)) scale(.5)', opacity:.9}], {duration:900 + i * 45, delay:i * 55, easing:'cubic-bezier(.3,.7,.4,1)', fill:'forwards'});
    anim.onfinish = function () { s.remove(); if (to) { to.classList.remove('eco-ping'); void to.offsetWidth; to.classList.add('eco-ping'); } };
  })(i);
}
function ecoCount(el, from, to, ms) { if (!el) return; var t0 = performance.now(); (function f(t) { var k = Math.min(1, (t - t0) / (ms || 900)), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0); }
/* модалка «спутник виріс» */
function ecoLevelUp(E, s, lv0) {
  var st0 = ecoStage(lv0), st1 = ecoStage(s.level || ecoLevel(s.xp)), evo = st1 > st0;
  var box = document.createElement('div'); box.className = 'eco-modal'; box.setAttribute('role', 'dialog');
  box.innerHTML = '<div class="eco-mbox' + (evo ? ' evo' : '') + '"><div class="eco-rays"></div><div class="eyebrow">' + (evo ? tx({uk:'Еволюція!', pl:'Ewolucja!', en:'Evolution!'}) : tx({uk:'Новий рівень!', pl:'Nowy poziom!', en:'Level up!'})) + '</div>' +
    '<div class="eco-evo">' + (evo ? '<span class="eco-old">' + ecoPet(E, {xp:0, mood:'happy'}, true, st0) + '</span>' : '') + ecoPet(E, s, true) + '</div>' +
    '<h3>' + esc(wl(E.pet.name)) + ' · ' + tx({uk:'рівень ', pl:'poziom ', en:'level '}) + (s.level || ecoLevel(s.xp)) + '</h3>' +
    '<p class="muted">' + (st1 >= 1 && st0 < 1 ? tx({uk:'Тепер спутник говорить: щодня підказує слово дня мовою курсу.', pl:'Teraz towarzysz mówi: codziennie podpowiada słowo dnia.', en:'Your companion can talk now: a word of the day, every day.'}) : st1 === 3 && st0 < 3 ? tx({uk:'Легендарна форма! Найвищий рівень спутника.', pl:'Legendarna forma! Najwyższy poziom.', en:'Legendary form! The highest level.'}) : tx({uk:'Продовжуй навчання — на рівнях 3, 6 і 10 він змінює вигляд.', pl:'Ucz się dalej — na poziomach 3, 6 i 10 zmienia wygląd.', en:'Keep going: at levels 3, 6 and 10 it changes form.'})) + '</p>' +
    '<button type="button" class="btn btn-red" id="ecoOk">' + tx({uk:'Чудово!', pl:'Super!', en:'Awesome!'}) + '</button></div>';
  document.body.appendChild(box); requestAnimationFrame(function () { box.classList.add('on'); });
  var close = function () { box.classList.remove('on'); setTimeout(function () { box.remove(); }, 300); };
  box.querySelector('#ecoOk').onclick = close; box.onclick = function (e) { if (e.target === box) close(); };
  ecoConfetti();
}
/* нагорода на екрані результату (викликається після збереження прогресу) */
function ecoReward(extra, c, l) {
  var E = ecoOf(c); if (!E || !extra || !USER || !SB()) return;
  var el = document.createElement('div'); el.className = 'eco-gain'; el.style.setProperty('--cc', E.cur.color); extra.prepend(el);
  el.innerHTML = '<div class="eco-gain-in"><span class="eco-spin">' + ecoIco(E) + '</span><span class="muted small">' + tx({uk:'Рахуємо нагороду…', pl:'Liczymy nagrodę…', en:'Counting your reward…'}) + '</span></div>';
  rpc('eco_claim_lesson', {p_lesson:l.id}).then(function (r) {
    var LBL = {lesson:tx({uk:'урок', pl:'lekcja', en:'lesson'}), boost:'×2 ' + tx({uk:'бонус', pl:'bonus', en:'boost'}), day:tx({uk:'день серії', pl:'dzień serii', en:'streak day'}), streak:'🔥 ' + tx({uk:'серія', pl:'seria', en:'streak'}), freeze:tx({uk:'заморозка врятувала серію', pl:'zamrożenie uratowało serię', en:'freeze saved your streak'})};
    var parts = (r.parts || []).map(function (p) { return '<span class="eco-chip k-' + esc(p.k) + '">' + (p.a ? '+' + p.a + ' ' : '❄️ ') + esc(LBL[p.k] || p.k) + (p.k === 'lesson' && p.boss ? ' · ' + tx({uk:'бос', pl:'boss', en:'boss'}) : '') + (p.k === 'streak' && p.n ? ' · ' + p.n : '') + '</span>'; }).join('');
    ECO_ST[c.id] = null;
    el.innerHTML = '<div class="eco-gain-in">' + (r.gain ? '<div class="eco-big"><span class="eco-spin">' + ecoIco(E) + '</span><b>+<span id="ecoN">0</span></b><small>' + esc(wl(E.cur.name)) + '</small></div>' :
      '<div class="eco-big done"><small>' + tx({uk:'Нагороду за цей урок уже отримано. Покращ результат — і отримаєш доплату.', pl:'Nagroda za tę lekcję już odebrana. Popraw wynik, by dostać dopłatę.', en:'You already got this lesson\'s reward. Beat your score to earn more.'}) + '</small></div>') +
      (parts ? '<div class="eco-chips">' + parts + '</div>' : '') +
      '<a class="eco-mini" href="#/world/' + esc(c.id) + '/pet">' + ecoPet(E, {xp:r.xp, mood:'happy', level:r.level}) + '<div>' + ecoXpBar({xp:r.xp}) + '<div class="row eco-mini-r"><span>' + ecoCur(E, r.coins, '') + '</span><span class="muted small">' + tx({uk:'Лавка й спутник →', pl:'Sklep i towarzysz →', en:'Shop & companion →'}) + '</span></div></div></a></div>';
    if (r.gain) { ecoCount(document.getElementById('ecoN'), 0, r.gain, 1100); setTimeout(function () { ecoBurst(el.querySelector('.eco-big'), el.querySelector('.eco-mini .eco-c'), E.cur.icon, r.gain); }, 250); }
    if (r.level > r.level_before) setTimeout(function () { ecoLevelUp(E, {xp:r.xp, level:r.level, mood:'happy'}, r.level_before); }, 1500);
  }).catch(function () { el.remove(); });
}
/* слово дня від спутника */
function ecoWord(ls, done) {
  var pool = []; ls.forEach(function (l) { if (done[l.id]) wWords(l, 8).forEach(function (w) { pool.push(w); }); });
  if (!pool.length) return null; var d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  return pool[k % pool.length];
}
function ecoBuy(c, E, id, btn) {
  var it = ecoItem(E, id); if (!it) return Promise.reject();
  if (btn) btn.disabled = true;
  return rpc('eco_buy', {p_course:c.id, p_item:id}).then(function (s) {
    ecoPut(c, s);
    var card = btn && btn.closest('.eco-item'); if (card) { card.classList.remove('eco-pop'); void card.offsetWidth; card.classList.add('eco-pop'); }
    toast(esc(it.icon + ' ' + wl(it.name)) + ' — ' + tx({uk:'твоє!', pl:'twoje!', en:'yours!'}) + (s.cashback ? ' ' + tx({uk:'Повернення ', pl:'Zwrot ', en:'Cashback '}) + '+' + s.cashback + ' ' + ecoIco(E) : ''));
    return s;
  }).catch(function (e) {
    if (btn) btn.disabled = false;
    var m = String(e && e.message || '');
    toast(m.indexOf('enough') > -1 ? tx({uk:'Не вистачає монет.', pl:'Za mało monet.', en:'Not enough coins.'}) : m.indexOf('owned') > -1 ? tx({uk:'Уже є.', pl:'Już masz.', en:'Already owned.'}) : tx({uk:'Не вдалося купити. Спробуй ще раз.', pl:'Nie udało się kupić.', en:'Purchase failed. Try again.'}), 'err');
    throw e;
  });
}
function ecoEarnList(E) {
  var R = E.rules, li = function (ic, t, v) { return '<li><span>' + ic + '</span><b>' + esc(t) + '</b><em>+' + v + '</em></li>'; };
  return '<ul class="eco-earn">' + li('✅', tx({uk:'Урок на 100 % правильних', pl:'Lekcja w 100% poprawnie', en:'A lesson 100% correct'}), R.correct) +
    li('🎯', tx({uk:'Бонус за 90 %+', pl:'Bonus za 90%+', en:'Bonus for 90%+'}), R.perfect) + (R.flawless ? li('💯', tx({uk:'Ще за 100 %', pl:'Jeszcze za 100%', en:'Extra for 100%'}), R.flawless) : '') +
    li('🐉', tx({uk:'Бос арки', pl:'Boss łuku', en:'Arc boss'}), R.boss * (R.boss_mult || 1)) + li('🔥', tx({uk:'День серії', pl:'Dzień serii', en:'Streak day'}), R.day) +
    (R.streak_every ? li('📅', tx({uk:'Кожен ' + R.streak_every + '-й день поспіль', pl:'Co ' + R.streak_every + '. dzień z rzędu', en:'Every ' + R.streak_every + 'th day in a row'}), R.streak_bonus) : '') +
    li('🔁', tx({uk:'Повторення слів (до ' + R.review_cap + ' на день)', pl:'Powtórki słówek (do ' + R.review_cap + ' dziennie)', en:'Word reviews (up to ' + R.review_cap + '/day)'}), R.review) +
    (R.interest_pct ? li('🏦', tx({uk:'Відсотки на залишок щотижня', pl:'Odsetki od salda co tydzień', en:'Weekly interest on balance'}), R.interest_pct + '%') : '') +
    (R.cashback_pct ? li('🦊', tx({uk:'Повернення з покупок', pl:'Zwrot z zakupów', en:'Cashback on purchases'}), R.cashback_pct + '%') : '') +
    li('🏆', tx({uk:'Фракція виграла кубок місяця', pl:'Frakcja wygrała puchar miesiąca', en:'Your side won the monthly cup'}), R.cup) + '</ul>';
}
/* вкладки «Лавка» і «Спутник» у світі курсу */
function ecoTab(body, tab, c, W, F, ls, done) {
  var E = ecoOf(c);
  if (!E) { body.innerHTML = '<div class="empty">' + tx({uk:'Для цього курсу лавки ще немає.', pl:'Ten kurs nie ma jeszcze sklepu.', en:'No shop for this course yet.'}) + '</div>'; return; }
  if (!USER) { body.innerHTML = '<div class="empty">' + tx({uk:'Увійди, щоб збирати ', pl:'Zaloguj się, aby zbierać ', en:'Log in to collect '}) + esc(wl(E.cur.name)) + '. <a href="#/login">' + t('Увійди') + '</a></div>'; return; }
  body.style.setProperty('--cc', E.cur.color);
  body.innerHTML = '<div class="eco-load"><span class="eco-spin">' + ecoIco(E) + '</span></div>';
  ecoState(c, true).then(function (s) {
    if (!s) { body.innerHTML = '<div class="empty">' + tx({uk:'Лавка тимчасово недоступна.', pl:'Sklep chwilowo niedostępny.', en:'The shop is unavailable right now.'}) + '</div>'; return; }
    (tab === 'shop' ? ecoShop : ecoPetTab)(body, c, E, W, F, s, ls, done);
    if (s.cup_reward) setTimeout(function () { toast('🏆 ' + tx({uk:'Твоя фракція виграла кубок місяця! ', pl:'Twoja frakcja wygrała puchar miesiąca! ', en:'Your side won last month\'s cup! '}) + '+' + s.cup_reward + ' ' + E.cur.icon); ecoConfetti(); }, 400);
  });
}
function ecoHead(c, E, s) {
  return '<div class="eco-wallet' + (s.admin ? ' adm' : '') + '" style="--cc:' + esc(E.cur.color) + '"><div class="eco-w-l"><span class="eco-w-i">' + ecoIco(E) + '</span><div><b id="ecoBal">' + (s.admin ? '∞' : s.coins) + '</b><small>' + esc(wl(E.cur.name)) + '</small></div></div>' +
    '<div class="eco-w-r"><span title="' + esc(tx({uk:'Зароблено всього', pl:'Zarobione łącznie', en:'Earned in total'})) + '">↑ ' + s.earned + '</span><span title="' + esc(tx({uk:'Витрачено', pl:'Wydane', en:'Spent'})) + '">↓ ' + s.spent + '</span>' +
    ((s.inv && s.inv.hint) ? '<span>💡 ' + s.inv.hint + '</span>' : '') + ((s.inv && s.inv.freeze) ? '<span>❄️ ' + s.inv.freeze + '</span>' : '') + (s.boost ? '<span>×2 · ' + s.boost + '</span>' : '') + '</div></div>';
}
function ecoAdminBar(s) {
  if (!s || !s.admin) return '';
  return '<div class="eco-adm"><span>🛠️ ' + tx({uk:'Адмін: монети без ліміту, покупки безкоштовні.', pl:'Admin: monety bez limitu, zakupy za darmo.', en:'Admin: unlimited coins, free purchases.'}) + '</span>' +
    '<button type="button" class="btn btn-sm btn-ghost" data-reset="0">' + tx({uk:'Скинути покупки', pl:'Wyczyść zakupy', en:'Reset purchases'}) + '</button>' +
    '<button type="button" class="btn btn-sm btn-ghost" data-reset="1">' + tx({uk:'Скинути все (рівень, монети)', pl:'Wyczyść wszystko (poziom, monety)', en:'Reset everything (level, coins)'}) + '</button></div>';
}
function ecoAdminBind(body, c, done) {
  body.querySelectorAll('[data-reset]').forEach(function (b) { b.onclick = function () {
    if (!b.dataset.arm) { b.dataset.arm = 1; b.dataset.t = b.textContent; b.textContent = tx({uk:'Точно? Натисни ще раз', pl:'Na pewno? Kliknij jeszcze raz', en:'Sure? Tap again'}); b.classList.add('arm'); setTimeout(function () { if (b.isConnected) { delete b.dataset.arm; b.textContent = b.dataset.t; b.classList.remove('arm'); } }, 3000); return; }
    b.disabled = true;
    rpc('eco_reset', {p_course:c.id, p_all:b.dataset.reset === '1'}).then(function (ns) { ecoPut(c, ns); toast(tx({uk:'Скинуто', pl:'Wyczyszczono', en:'Reset done'})); done(ns); }).catch(function () { b.disabled = false; toast(tx({uk:'Не вдалося скинути', pl:'Nie udało się', en:'Reset failed'}), 'err'); });
  }; });
}
function ecoShop(body, c, E, W, F, s) {
  var owned = s.owned || [], eq = s.equipped || {}, inv = s.inv || {};
  function card(it) {
    var k = ECO_KIND[it.kind], has = owned.indexOf(it.id) > -1, on = eq[it.kind] === it.id, cnt = it.kind === 'boost' ? s.boost : inv[it.kind], poor = !s.admin && s.coins < it.price;
    var prev = it.kind === 'theme' ? '<span class="eco-prev th" style="background:' + esc(it.bg) + '">' + esc(it.icon) + '</span>' : it.kind === 'frame' ? '<span class="eco-prev fr" style="--ring:' + esc(it.ring) + '">' + esc(F ? F.icon : it.icon) + '</span>' :
      it.kind === 'sticker' ? '<span class="eco-prev st">' + it.pack.slice(0, 4).map(esc).join('') + '</span>' : it.kind === 'outfit' && window.MLPET && E.pet.sp ? '<span class="eco-prev pet">' + ecoPet(E, {xp:Math.max(s.xp, 400), mood:'happy', equipped:{outfit:it.id}}) + '</span>' : '<span class="eco-prev">' + esc(it.icon) + '</span>';
    var btn = has ? (it.kind === 'sticker' ? '<span class="eco-own">✓ ' + tx({uk:'У чатах', pl:'W czatach', en:'In chats'}) + '</span>' : '<button type="button" class="btn btn-sm ' + (on ? 'btn-ghost' : 'btn-red') + '" data-eq="' + esc(it.id) + '" data-slot="' + esc(it.kind) + '">' + (on ? tx({uk:'Зняти', pl:'Zdejmij', en:'Unequip'}) : tx({uk:'Надіти', pl:'Załóż', en:'Equip'})) + '</button>')
      : '<button type="button" class="btn btn-sm eco-buy' + (poor ? ' poor' : '') + '" data-buy="' + esc(it.id) + '"' + (poor ? ' title="' + esc(tx({uk:'Не вистачає ', pl:'Brakuje ', en:'Short by '}) + (it.price - s.coins)) + '"' : '') + '>' + ecoIco(E) + ' ' + it.price + '</button>';
    return '<div class="eco-item k-' + esc(it.kind) + (on ? ' on' : '') + (has ? ' has' : '') + '">' + prev + '<div class="eco-it"><b>' + esc(wl(it.name)) + '</b><small>' + esc(tx(k.t)) + '</small></div><div class="eco-ib">' + (cnt ? '<span class="eco-cnt">×' + cnt + '</span>' : '') + btn + '</div></div>';
  }
  var grp = function (g) { return E.items.filter(function (i) { return ECO_KIND[i.kind].g === g; }).map(card).join(''); };
  body.innerHTML = ecoHead(c, E, s) +
    '<div class="eco-twist"><span>' + esc(E.twist.icon) + '</span><div><small>' + tx({uk:'Особливість економіки курсу', pl:'Cecha ekonomii kursu', en:'This course\'s economy'}) + '</small><b>' + esc(wl(E.twist.name)) + '</b><p>' + esc(wl(E.twist.text)) + '</p></div></div>' +
    '<h3 class="w-h">' + tx({uk:'Корисне', pl:'Przydatne', en:'Useful'}) + '</h3><div class="eco-grid">' + grp('use') + '</div>' +
    '<h3 class="w-h">' + tx({uk:'Оформлення', pl:'Wygląd', en:'Looks'}) + '</h3><div class="eco-grid">' + grp('look') + '</div>' +
    '<h3 class="w-h">' + tx({uk:'Для спутника', pl:'Dla towarzysza', en:'For your companion'}) + '</h3><div class="eco-grid">' + grp('pet') + '</div>' + (window.MLROOM && MLROOM.has(c.slug) ? '<a class="kr-btn rm-link" href="#/world/' + esc(c.id) + '/pet">' + tx({uk:'Меблі для кімнати талісмана', pl:'Meble do pokoju maskotki', en:'Furniture for the mascot’s room'}) + '</a>' : '') +
    '<details class="eco-how"><summary>' + tx({uk:'Як заробити ', pl:'Jak zarobić ', en:'How to earn '}) + esc(wl(E.cur.name)) + '</summary>' + ecoEarnList(E) + '<p class="small muted">' + tx({uk:'Монети рахує сервер і не продаються за гроші — лише за навчання.', pl:'Monety liczy serwer i nie można ich kupić za pieniądze — tylko za naukę.', en:'Coins are counted on the server and can\'t be bought — only earned by learning.'}) + '</p></details>' + ecoAdminBar(s);
  ecoAdminBind(body, c, function (ns) { ecoShop(body, c, E, W, F, ns); applyEcoTheme(c); });
  body.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () {
    var it = ecoItem(E, b.dataset.buy); if (!s.admin && s.coins < it.price) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); toast(tx({uk:'Не вистачає ', pl:'Brakuje ', en:'You need '}) + (it.price - s.coins) + ' ' + E.cur.icon, 'err'); return; }
    var bal = document.getElementById('ecoBal'), from = s.coins;
    ecoBuy(c, E, it.id, b).then(function (ns) { if (!ns.admin) ecoCount(bal, from, ns.coins, 600); setTimeout(function () { ecoShop(body, c, E, W, F, ns); applyEcoTheme(c); }, 650); }).catch(function () {});
  }; });
  body.querySelectorAll('[data-eq]').forEach(function (b) { b.onclick = function () {
    var on = s.equipped && s.equipped[b.dataset.slot] === b.dataset.eq; b.disabled = true;
    rpc('eco_equip', {p_course:c.id, p_slot:b.dataset.slot, p_item:on ? '' : b.dataset.eq}).then(function (ns) { ecoPut(c, ns); ecoShop(body, c, E, W, F, ns); applyEcoTheme(c); }).catch(function () { b.disabled = false; });
  }; });
}
function ecoPetTab(body, c, E, W, F, s, ls, done) {
  var lv = ecoLevel(s.xp), st = ecoStage(lv), food = E.items.filter(function (i) { return i.kind === 'food'; })[0], w = st >= 1 ? ecoWord(ls, done) : null;
  var outs = E.items.filter(function (i) { return i.kind === 'outfit' && (s.owned || []).indexOf(i.id) > -1; }), eq = (s.equipped || {}).outfit;
  var fedAgo = s.fed_at ? (Date.now() - new Date(s.fed_at).getTime()) / 3600000 : 99;
  var RM = window.MLROOM && MLROOM.has(c.slug);
  body.innerHTML = '<div class="eco-home' + (RM ? ' has-room' : '') + '" style="--aura:' + esc(E.pet.aura) + '"><div class="eco-stage">' + (RM ? MLROOM.svg(c.slug, (s.equipped || {}).room, {ghost:true}) : '') + ecoPet(E, s, true) +
      (w ? '<div class="eco-talk"><small>' + esc(wl(E.pet.talk)) + '</small><b>' + esc(w.w) + '</b><span class="muted small">' + esc(wordMeaning(w)) + '</span></div>' : '') + '</div>' +
    '<div class="eco-pinfo"><small class="muted">' + (window.ECO_TEAM ? tx({uk:'Талісман твоєї команди', pl:'Maskotka twojej drużyny', en:'Your team’s mascot'}) : tx({uk:'Твій спутник', pl:'Twój towarzysz', en:'Your companion'})) + '</small><h3>' + esc(wl(E.pet.name)) + '</h3>' + ecoXpBar(s) +
      '<p class="eco-mood">' + esc(ecoMoodTxt(E, s.xp > 0 && s.mood === 'new' ? 'happy' : s.mood)) + '</p>' +
      (food ? '<button type="button" class="btn btn-red eco-feed" id="ecoFeed"' + (!s.admin && s.coins < food.price ? ' disabled' : '') + '>' + esc(food.icon) + ' ' + tx({uk:'Нагодувати', pl:'Nakarm', en:'Feed'}) + ' · ' + ecoIco(E) + ' ' + food.price + ' <small>+' + (E.rules.food_xp || 20) + ' XP</small></button>' : '') +
      (fedAgo < 12 ? '<p class="small muted">' + tx({uk:'Нещодавно поїв — дякує!', pl:'Niedawno jadł — dziękuje!', en:'Recently fed — thank you!'}) + '</p>' : '') + '</div></div>' + ecoHead(c, E, s) + roomSec(E, c, s) +
    '<h3 class="w-h">' + tx({uk:'Шлях еволюції', pl:'Ścieżka ewolucji', en:'Evolution path'}) + '</h3><div class="eco-path">' + [1, 3, 6, 10].map(function (L, i) {
      return '<div class="eco-step' + (st >= i ? ' got' : '') + (st === i ? ' now' : '') + '"><span class="eco-step-p">' + (i <= st ? ecoPet(E, {xp:s.xp, mood:'happy', equipped:{}}, false, i) : '<i class="eco-lock">?</i>') + '</span><b>' + tx({uk:'Рівень ', pl:'Poziom ', en:'Level '}) + L + '</b><small>' + [tx({uk:'Народження', pl:'Narodziny', en:'Birth'}), tx({uk:'Говорить слова дня', pl:'Mówi słowa dnia', en:'Says words of the day'}), tx({uk:'Доросла форма', pl:'Dorosła forma', en:'Adult form'}), tx({uk:'Легендарна форма', pl:'Legendarna forma', en:'Legendary form'})][i] + '</small></div>';
    }).join('') + '</div>' +
    '<h3 class="w-h">' + tx({uk:'Гардероб', pl:'Garderoba', en:'Wardrobe'}) + '</h3>' + (outs.length ? '<div class="eco-wardrobe">' + outs.map(function (o) { return '<button type="button" class="eco-wear' + (eq === o.id ? ' on' : '') + '" data-wear="' + esc(o.id) + '"><span class="eco-wear-p">' + ecoPet(E, {xp:Math.max(s.xp, 100), mood:'happy', equipped:{outfit:o.id}}) + '</span><small>' + esc(wl(o.name)) + '</small></button>'; }).join('') + '</div>'
      : '<p class="muted">' + tx({uk:'Поки порожньо. Одяг для спутника — у ', pl:'Na razie pusto. Stroje są w ', en:'Empty for now. Outfits are in the '}) + '<a href="#/world/' + esc(c.id) + '/shop">' + tx({uk:'лавці', pl:'sklepie', en:'shop'}) + '</a>.' + (st < 1 ? ' ' + tx({uk:'Одяг видно з 3-го рівня.', pl:'Strój widać od 3. poziomu.', en:'Outfits show from level 3.'}) : '') + '</p>') + ecoAdminBar(s);
  ecoAdminBind(body, c, function (ns) { ecoPetTab(body, c, E, W, F, ns, ls, done); });
  roomBind(body, c, E, s, function (ns) { ecoPetTab(body, c, E, W, F, ns, ls, done); });
  var fb = body.querySelector('#ecoFeed'); if (fb) fb.onclick = function () {
    var pet = body.querySelector('.eco-stage .eco-pet'), lv0 = ecoLevel(s.xp), fly = document.createElement('span'); fly.className = 'eco-food'; fly.textContent = food.icon; body.querySelector('.eco-stage').appendChild(fly);
    ecoBuy(c, E, food.id, fb).then(function (ns) { pet.classList.add('eat'); setTimeout(function () { fly.remove(); ecoPetTab(body, c, E, W, F, ns, ls, done); if (ns.level > lv0) ecoLevelUp(E, ns, lv0); }, 1100); }).catch(function () { fly.remove(); });
  };
  body.querySelectorAll('[data-wear]').forEach(function (b) { b.onclick = function () { var off = eq === b.dataset.wear; rpc('eco_equip', {p_course:c.id, p_slot:'outfit', p_item:off ? '' : b.dataset.wear}).then(function (ns) { ecoPut(c, ns); ecoPetTab(body, c, E, W, F, ns, ls, done); }).catch(function () {}); }; });
  body.querySelector('.eco-stage .eco-pet').onclick = function () { var p = this; if (p.classList.contains('m-sleepy')) { var h = document.createElement('div'); h.innerHTML = ecoPet(E, {xp:s.xp, equipped:s.equipped, mood:'happy'}, true); p.innerHTML = h.firstChild.innerHTML; p.classList.remove('m-sleepy'); p.classList.add('m-happy'); var mt = body.querySelector('.eco-mood'); if (mt) mt.textContent = ecoMoodTxt(E, 'happy'); } p.classList.remove('pat'); void p.offsetWidth; p.classList.add('pat'); };
}
/* кубок місяця (вкладка рейтингу) */
function ecoCupHtml(c, W, f) {
  var E = ecoOf(c); if (!E || !SB()) return Promise.resolve('');
  return rpc('eco_cup', {p_course:c.id}).then(function (r) {
    var m = {}; (r.rows || []).forEach(function (x) { m[x.faction] = x; });
    var list = Object.keys(W.factions).map(function (k) { return {k:k, F:W.factions[k], p:m[k] ? m[k].coins : 0, n:m[k] ? m[k].members : 0}; }).sort(function (a, b) { return b.p - a.p; }), max = Math.max(1, list[0].p);
    var d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 1, 1), left = Math.ceil((end - d) / 86400000);
    var mName = d.toLocaleDateString(LANG === 'uk' ? 'uk-UA' : LANG === 'pl' ? 'pl-PL' : 'en-GB', {month:'long'});
    return '<div class="eco-cup"><div class="eco-cup-h"><span class="eco-cup-i">🏆</span><div><small>' + tx({uk:'Кубок місяця', pl:'Puchar miesiąca', en:'Monthly cup'}) + ' · ' + esc(mName) + '</small><b>' + tx({uk:'Ще ' + left + ' дн.', pl:'Jeszcze ' + left + ' dni', en:left + ' days left'}) + '</b></div>' +
      '<p class="small muted">' + tx({uk:'Кожна монета учня йде і в копилку його фракції. Переможці отримують ', pl:'Każda moneta ucznia trafia też do skarbca jego frakcji. Zwycięzcy dostają ', en:'Every coin you earn also goes to your side. Winners get '}) + '+' + E.rules.cup + ' ' + ecoIco(E) + tx({uk:' кожному і корону в рейтингу.', pl:' na osobę i koronę w rankingu.', en:' each and a crown in the standings.'}) + '</p></div><div class="w-cup">' +
      list.map(function (x, i) { return '<div class="w-row' + (x.k === f ? ' mine' : '') + (i === 0 && x.p ? ' lead' : '') + '" style="--fc:' + esc(x.F.color) + '"><span class="w-pos">' + (i === 0 && x.p ? '👑' : i + 1) + '</span>' + wCrest(x.F) + '<div class="w-row-t"><b>' + esc(wl(x.F)) + '</b><div class="w-bar"><i style="width:' + Math.round(x.p / max * 100) + '%"></i></div></div><div class="w-row-p"><b>' + x.p + '</b><small>' + ecoIco(E) + ' · ' + x.n + '</small></div></div>'; }).join('') + '</div>' +
      ((r.winners || []).length ? '<div class="eco-winners"><small class="muted">' + tx({uk:'Минулі переможці', pl:'Poprzedni zwycięzcy', en:'Past winners'}) + '</small>' + r.winners.map(function (x) { var FF = W.factions[x.faction] || {}; return '<span style="--fc:' + esc(FF.color || '#888') + '">' + esc(FF.icon || '') + ' ' + esc(x.month) + '</span>'; }).join('') + '</div>' : '') + '</div>';
  }).catch(function () { return ''; });
}
/* тема уроків курсу і кнопка підказки */
function applyEcoTheme(c) {
  var E = ecoOf(c), s = c && ECO_ST[c.id] && ECO_ST[c.id].s, th = E && s && s.equipped && s.equipped.theme && ecoItem(E, s.equipped.theme);
  var app = document.body;
  if (th && /^#\/(lesson|world)\//.test(location.hash)) { app.style.setProperty('--eco-bg', th.bg); app.classList.add('eco-themed'); }
  else { app.classList.remove('eco-themed'); app.style.removeProperty('--eco-bg'); }
}
function ecoLessonTools(c) {
  var E = ecoOf(c); document.querySelectorAll('.eco-hintbtn').forEach(function (x) { x.remove(); });
  if (!E || !USER || !SB()) { applyEcoTheme(null); return; }
  ecoState(c).then(function (s) {
    applyEcoTheme(c); if (!s || !/^#\/lesson\//.test(location.hash)) return;
    var n = (s.inv && s.inv.hint) || 0, b = document.createElement('button'); if (!n) return; b.type = 'button'; b.className = 'eco-hintbtn' + (n ? '' : ' empty');
    var hi = ecoItem(E, E.items.filter(function (i) { return i.kind === 'hint'; })[0].id);
    b.innerHTML = '<span>' + esc(hi.icon) + '</span><b>' + n + '</b>'; b.title = wl(hi.name);
    b.onclick = function () {
      if (!n) { toast(tx({uk:'Підказки закінчились. Купи в лавці курсу.', pl:'Brak podpowiedzi. Kup w sklepie kursu.', en:'No hints left. Buy some in the course shop.'}) + ' <a href="#/world/' + esc(c.id) + '/shop">' + tx({uk:'Лавка', pl:'Sklep', en:'Shop'}) + '</a>', 'err'); return; }
      var P = window.PLAYER_CUR, tk = P && P.tk, opts = P && P.card ? [].slice.call(P.card.querySelectorAll('.topt[data-i]')) : [];
      if (!tk || !opts.length || tk.answer == null || isNaN(+tk.answer) || P.card.querySelector('.topt.right,.topt.wrong')) { toast(tx({uk:'Підказка працює в завданнях із вибором відповіді.', pl:'Podpowiedź działa w zadaniach z wyborem.', en:'Hints work in multiple-choice tasks.'}), 'err'); return; }
      var wrong = opts.filter(function (o) { return +o.dataset.i !== +tk.answer && !o.classList.contains('eco-off'); });
      if (!wrong.length) return; b.disabled = true;
      rpc('eco_use', {p_course:c.id, p_kind:'hint'}).then(function (left) {
        n = left; b.querySelector('b').textContent = n; b.disabled = false; if (!n) b.classList.add('empty'); if (s.inv) s.inv.hint = n;
        wrong.sort(function () { return Math.random() - .5; }).slice(0, Math.max(1, Math.floor(wrong.length / 2))).forEach(function (o, i) { setTimeout(function () { o.classList.add('eco-off'); o.disabled = true; }, i * 160); });
      }).catch(function () { b.disabled = false; });
    };
    document.body.appendChild(b); barDock(); requestAnimationFrame(function () { b.classList.add('on'); });
  });
}
/* на телефоні талісман і підказки стоять у смузі зверху, а не поверх завдання */
function barDock() { var bar = document.getElementById('fxFocusBar'), sb = bar && bar.querySelector('#fxSideB'); if (!sb || window.innerWidth > 860) return; ['.eco-hintbtn', '#arcLPet'].forEach(function (q) { var e = document.querySelector(q); if (e && e.parentNode !== bar) bar.insertBefore(e, sb); }); }
/* чіп гаманця на сторінці курсу */
function ecoChip(host, c) {
  var E = ecoOf(c); if (!E || !host || !USER || !SB()) return;
  ecoState(c).then(function (s) { if (!s) return;
    host.insertAdjacentHTML('beforeend', '<a class="eco-chipbar" href="#/world/' + esc(c.id) + '/pet" style="--cc:' + esc(E.cur.color) + '">' + ecoPet(E, s) + '<span><b>' + esc(wl(E.pet.name)) + '</b><small>' + tx({uk:'рів. ', pl:'poz. ', en:'lvl '}) + ecoLevel(s.xp) + '</small></span>' + ecoCur(E, s.coins) + '</a>');
  });
}
function ecoConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cols = ['#ffd25a', '#ff6a6a', '#7ad8ff', '#9fe07a', '#c9a0ff', '#fff'];
  for (var i = 0; i < 70; i++) { var d = document.createElement('i'); d.className = 'eco-conf'; d.style.left = (Math.random() * 100) + 'vw'; d.style.background = cols[i % cols.length];
    d.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; d.style.animationDelay = (Math.random() * .4) + 's'; d.style.setProperty('--dx', ((Math.random() - .5) * 200) + 'px'); d.style.setProperty('--r', (Math.random() * 720) + 'deg');
    document.body.appendChild(d); setTimeout(function (x) { return function () { x.remove(); }; }(d), 3600); }
}

/* ---------- натисни / утримай будь-яке слово → переклад ---------- */
var WT = {dict:null, p:null, cache:lsGet('ml_wt_cache', {})};
function wtDict() { if (WT.dict) return Promise.resolve(WT.dict); if (WT.p) return WT.p; WT.p = fetch('content/dict.json?v=1').then(function (r) { return r.ok ? r.json() : {en:{}, pl:{}, uk:{}}; }).catch(function () { return {en:{}, pl:{}, uk:{}}; }).then(function (d) { WT.dict = d; return d; }); return WT.p; }
var EN_IRR = {was:'be', were:'be', is:'be', are:'be', am:'be', been:'be', went:'go', gone:'go', saw:'see', seen:'see', took:'take', taken:'take', made:'make', said:'say', had:'have', has:'have', did:'do', done:'do', does:'do', got:'get', came:'come', knew:'know', known:'know', thought:'think', told:'tell', found:'find', gave:'give', given:'give', left:'leave', felt:'feel', stole:'steal', stolen:'steal', ran:'run', met:'meet', sat:'sit', stood:'stand', wrote:'write', written:'write', ate:'eat', eaten:'eat', drank:'drink', fell:'fall', fallen:'fall', broke:'break', broken:'break', bought:'buy', brought:'bring', caught:'catch', taught:'teach', kept:'keep', slept:'sleep', spent:'spend', lost:'lose', paid:'pay', heard:'hear', held:'hold', began:'begin', begun:'begin', chose:'choose', chosen:'choose', flew:'fly', flown:'fly', forgot:'forget', forgotten:'forget', hid:'hide', hidden:'hide', rode:'ride', rose:'rise', sang:'sing', spoke:'speak', spoken:'speak', swam:'swim', threw:'throw', thrown:'throw', woke:'wake', wore:'wear', won:'win', children:'child', men:'man', women:'woman', feet:'foot', mice:'mouse', better:'good', best:'good', worse:'bad', worst:'bad'};
function wtCands(w, lang) {
  var c = [w];
  if (lang === 'en') {
    w = w.replace(/['’](s|re|ve|ll|d|m|t)$/, ''); if (/n['’]t$/.test(w)) w = w.replace(/n['’]t$/, ''); c.push(w);
    if (EN_IRR[w]) c.push(EN_IRR[w]);
    [[/ies$/, 'y'], [/ied$/, 'y'], [/ying$/, 'ie'], [/([^aeiou])\1(ed|ing)$/, '$1'], [/ing$/, 'e'], [/ing$/, ''], [/ed$/, 'e'], [/ed$/, ''], [/es$/, ''], [/s$/, ''], [/ly$/, ''], [/er$/, ''], [/est$/, '']].forEach(function (r) { if (r[0].test(w)) c.push(w.replace(r[0], r[1])); });
  }
  return c.filter(function (x, i, a) { return x && a.indexOf(x) === i; });
}
function wtLookup(d, lang, w) {
  var dl = d[lang] || {}, c = wtCands(w, lang);
  for (var i = 0; i < c.length; i++) if (dl[c[i]]) return {key:c[i], tr:dl[c[i]]};
  if (lang !== 'en' && w.length >= 4) { // польська / українська: шукаємо за основою
    for (var cut = 1; cut <= 3 && w.length - cut >= 4; cut++) { var stem = w.slice(0, w.length - cut), best = null;
      for (var k in dl) if (k.indexOf(stem) === 0 && k.indexOf(' ') < 0 && (!best || k.length < best.length)) best = k;
      if (best) return {key:best, tr:dl[best], approx:true}; }
  }
  return null;
}
function wtLangOf(w) {
  if (/[Ѐ-ӿ]/.test(w)) return 'uk';
  if (/[ąćęłńóśźż]/i.test(w)) return 'pl';
  return null;
}
function wtOnline(w, src, dst) {
  var k = src + '|' + dst + '|' + w; if (WT.cache[k]) return Promise.resolve(WT.cache[k]);
  return fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(w) + '&langpair=' + src + '|' + dst).then(function (r) { return r.json(); }).then(function (j) {
    var t = j && j.responseData && j.responseData.translatedText; if (!t || /MYMEMORY|INVALID|QUERY LENGTH/i.test(t) || t.toLowerCase() === w.toLowerCase()) return null;
    WT.cache[k] = t; var keys = Object.keys(WT.cache); if (keys.length > 800) delete WT.cache[keys[0]]; lsSet('ml_wt_cache', WT.cache); return t;
  }).catch(function () { return null; });
}
function wtWordAt(x, y) {
  var node, off;
  if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (!r) return null; node = r.startContainer; off = r.startOffset; }
  else if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (!p) return null; node = p.offsetNode; off = p.offset; }
  if (!node || node.nodeType !== 3) return null;
  var s = node.textContent, re = /[\p{L}\p{M}'’-]/u, a = off, b = off;
  while (a > 0 && re.test(s[a - 1])) a--; while (b < s.length && re.test(s[b])) b++;
  var w = s.slice(a, b).replace(/^['’-]+|['’-]+$/g, ''); if (!w || !/\p{L}/u.test(w)) return null;
  var rg = document.createRange(); rg.setStart(node, a); rg.setEnd(node, b); var rect = rg.getBoundingClientRect();
  if (x < rect.left - 4 || x > rect.right + 4 || y < rect.top - 4 || y > rect.bottom + 4) return null; // клік поруч зі словом, а не на ньому
  var blk = node.parentElement && node.parentElement.closest('p,li,button,label,td,th,h1,h2,h3,h4,blockquote,.tq,.lead,.topt,div') || node.parentElement, full = blk ? blk.textContent : s, pos = a;
  try { var pr = document.createRange(); pr.setStart(blk, 0); pr.setEnd(node, a); pos = pr.toString().length; } catch (er) { full = s; }
  var st = 0, en = full.length, m, reS = /[.!?…]+["”»)]*\s+/g;
  while ((m = reS.exec(full))) { var e2 = m.index + m[0].length; if (e2 <= pos) st = e2; else { en = m.index + m[0].replace(/\s+$/, '').length; break; } }
  var sent = full.slice(st, en).replace(/\s+/g, ' ').trim(); if (sent.length > 400) sent = sent.slice(0, 400);
  return {w:w, rect:rect, sent:sent, el:node.parentElement};
}
function wtClose() { var o = document.getElementById('wtPop'); if (o) o.remove(); }
function wtApi(text, ctx, src, dst) {
  if (!cfg.SUPABASE_URL || WT.noApi) return Promise.resolve(null);
  var k = 'f|' + src + '|' + dst + '|' + text + '|' + (ctx || ''); if (WT.cache[k]) return Promise.resolve(WT.cache[k]);
  var tok = API.token ? API.token().catch(function () { return null; }) : Promise.resolve(null);
  return tok.then(function (tk) { return fetch(cfg.SUPABASE_URL + '/functions/v1/translate', {method:'POST', headers:{'Content-Type':'application/json', apikey:cfg.SUPABASE_ANON_KEY, Authorization:'Bearer ' + (tk || cfg.SUPABASE_ANON_KEY)}, body:JSON.stringify({text:text, context:ctx || '', src:src, dst:dst})}); })
    .then(function (r) { if (r.status === 503 || r.status === 404) { WT.noApi = true; return null; } return r.ok ? r.json() : null; })
    .then(function (j) { var t = j && j.text; if (!t) return null; WT.cache[k] = t; var ks = Object.keys(WT.cache); if (ks.length > 800) delete WT.cache[ks[0]]; lsSet('ml_wt_cache', WT.cache); return t; })
    .catch(function () { return null; });
}
/* правило уроку в базі є лише мовою навчання: показуємо переклад мовою інтерфейсу (кеш у браузері й у tr_cache) */
function isRuleText(tk) { return !!tk && tk.type === 'intro' && !!tk.q && tk.q_en === tk.q && tk.q_pl === tk.q; }
function ruleTr(q) { var parts = [], c = ''; String(q).split(/(?<=[.!?…])\s+/).forEach(function (s) { if (c && (c + ' ' + s).length > 580) { parts.push(c); c = s; } else c = c ? c + ' ' + s : s; }); if (c) parts.push(c); return Promise.all(parts.map(function (p) { return wtApi(p, '', TARGET, LANG); })).then(function (a) { return a.every(Boolean) ? a.join(' ') : ''; }); }
function wtShow(hit) {
  wtClose();
  var raw = hit.w, low = raw.toLowerCase(), scr = wtLangOf(raw), src, dst, sent = hit.sent && hit.sent.length > raw.length + 2 ? hit.sent : '';
  if (scr) src = scr; else src = TARGET === 'uk' ? (LANG === 'uk' ? 'en' : LANG) : TARGET;
  dst = src === TARGET ? LANG : TARGET; if (dst === src) dst = src === 'en' ? (LANG === 'en' ? 'uk' : LANG) : 'en';
  var pop = document.createElement('div'); pop.id = 'wtPop'; pop.className = 'wtpop'; pop.setAttribute('role', 'dialog');
  var hl = sent ? esc(sent).replace(new RegExp('(^|[^\\p{L}])(' + raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}])', 'u'), '$1<mark>$2</mark>') : '';
  pop.innerHTML = '<div class="wt-h"><b>' + esc(raw) + '</b> <span class="muted small wt-dir">' + FLAG[src] + ' → ' + FLAG[dst] + '</span><button type="button" class="wt-x" aria-label="' + esc(L3('Закрити', 'Zamknij', 'Close')) + '">✕</button></div>' +
    '<div class="wt-b"><div class="wt-ctx"><span class="muted small">…</span></div><div class="wt-dict"></div></div>' +
    (sent ? '<div class="wt-s"><div class="wt-src">' + hl + '</div><div class="wt-st"></div><button type="button" class="linkbtn small" data-wt-sent>↪ ' + L3('Перекласти все речення', 'Przetłumacz całe zdanie', 'Translate the whole sentence') + '</button></div>' : '') +
    '<div class="wt-f"><button type="button" class="tgl" data-wt-say>🔊</button>' + (sent ? '<button type="button" class="tgl" data-wt-say2>🔊 ' + L3('речення', 'zdanie', 'sentence') + '</button>' : '') + '<button type="button" class="tgl" data-wt-add hidden>＋ ' + L3('у повторення', 'do powtórek', 'to review') + '</button></div>';
  document.body.appendChild(pop);
  var place = function () { var r = hit.rect, pw = Math.min(340, window.innerWidth - 20), left = Math.max(10, Math.min(window.innerWidth - pw - 10, r.left + r.width / 2 - pw / 2)); pop.style.width = pw + 'px'; pop.style.left = left + 'px'; var ph = pop.offsetHeight || 180, below = r.bottom + 8; pop.style.top = (below + ph > window.innerHeight - 70 ? Math.max(10, r.top - ph - 8) : below) + 'px'; };
  place();
  pop.querySelector('.wt-x').onclick = wtClose;
  pop.querySelector('[data-wt-say]').onclick = function () { say(raw, SPEECH[src]); };
  var s2 = pop.querySelector('[data-wt-say2]'); if (s2) s2.onclick = function () { say(sent, SPEECH[src]); };
  var ctxBox = pop.querySelector('.wt-ctx'), dictBox = pop.querySelector('.wt-dict'), mean = '', addB = pop.querySelector('[data-wt-add]');
  function setMean(t) { if (t && !mean) { mean = t; if (src === TARGET) addB.hidden = false; } }
  wtDict().then(function (d) {
    var f = wtLookup(d, src, low);
    if (!f && !scr) { var alt = src === TARGET ? LANG : TARGET; if (alt !== src && alt !== 'uk') { var f2 = wtLookup(d, alt, low); if (f2) { f = f2; dst = src; src = alt; pop.querySelector('.wt-dir').textContent = FLAG[src] + ' → ' + FLAG[dst]; } } }
    if (f) { var t = f.tr[dst] || f.tr.en || f.tr.uk || f.tr.pl, other = ['en', 'pl', 'uk'].filter(function (x) { return x !== src && x !== dst && f.tr[x]; })[0];
      if (t) dictBox.innerHTML = '<div class="small"><span class="muted">📖 ' + L3('словник курсу', 'słownik kursu', 'course glossary') + ':</span> ' + (f.approx ? '≈ ' : '') + (f.key !== low ? esc(f.key) + ' — ' : '') + '<b>' + esc(t) + '</b>' + (other ? ' · ' + FLAG[other] + ' ' + esc(f.tr[other]) : '') + '</div>'; }
    // головне — переклад саме в цьому реченні (DeepL / Google через Supabase)
    return wtApi(raw, sent, src, dst).then(function (ct) {
      if (!document.body.contains(pop)) return;
      if (ct) { ctxBox.innerHTML = '<div class="wt-t">' + esc(ct) + '</div>' + (sent ? '<div class="muted small">' + L3('у цьому реченні', 'w tym zdaniu', 'in this sentence') + '</div>' : ''); setMean(ct); place(); return; }
      if (f && !f.approx) { ctxBox.innerHTML = '<div class="wt-t">' + esc(f.tr[dst] || '') + '</div>'; dictBox.innerHTML = ''; setMean(f.tr[dst]); place(); return; }
      return wtOnline(low, src, dst).then(function (t2) { if (!document.body.contains(pop)) return; ctxBox.innerHTML = t2 ? '<div class="wt-t">' + esc(t2) + '</div><div class="muted small">🌐 ' + L3('без контексту', 'bez kontekstu', 'without context') + '</div>' : (f ? '' : '<span class="muted small">' + L3('Перекладу не знайдено', 'Nie znaleziono tłumaczenia', 'No translation found') + '</span>'); setMean(t2 || (f && f.tr[dst])); place(); });
    });
  });
  var sb = pop.querySelector('[data-wt-sent]');
  if (sb) sb.onclick = function () { var box = pop.querySelector('.wt-st'); sb.disabled = true; box.innerHTML = '<span class="muted small">…</span>';
    wtApi(sent, '', src, dst).then(function (t) { return t || wtOnline(sent, src, dst); }).then(function (t) { box.innerHTML = t ? '<div class="wt-stt">' + esc(t) + '</div>' : '<span class="muted small">' + L3('Не вдалося перекласти', 'Nie udało się przetłumaczyć', 'Could not translate') + '</span>'; sb.hidden = !!t; place(); }); };
  addB.onclick = function () { if (!mean) return; srsSave({word:low, meaning:mean, step:0, due:todayStr()}); addB.disabled = true; addB.textContent = '✓ ' + L3('додано', 'dodano', 'added'); };
}
(function () {
  if (lsGet('ml_wt_off', false)) return;
  var t0 = null, timer = null, fired = false, sx = 0, sy = 0;
  /* Tryb tłumacza: dotknięcie tłumaczy tylko po włączeniu przycisku 🌐; przytrzymanie działa zawsze, ale nie na przyciskach */
  var WT_ON = !!lsGet('ml_wt_mode', false);
  function wtApply() { document.documentElement.classList.toggle('wt-on', WT_ON); var b = document.getElementById('wtToggle'); if (b) { b.setAttribute('aria-pressed', String(WT_ON)); b.classList.toggle('on', WT_ON); } }
  function wtBtn() {
    var slot = document.getElementById('wtSlot'), pl = document.getElementById('player'), old = document.getElementById('wtToggle');
    if (old && (!slot || slot.contains(old))) return; if (old) old.remove(); if (!slot && !pl) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'wtToggle'; b.className = 'wt-toggle';
    b.innerHTML = '🌐 <span>' + L3('Перекладати слова', 'Tłumacz słowa', 'Translate words') + '</span>';
    b.title = L3('Увімкни й торкнись слова, щоб побачити переклад', 'Włącz i dotknij słowa, żeby zobaczyć tłumaczenie', 'Turn on, then tap a word to see its translation');
    b.onclick = function (e) { e.stopPropagation(); WT_ON = !WT_ON; lsSet('ml_wt_mode', WT_ON); wtApply(); if (!WT_ON) wtClose(); toast(WT_ON ? L3('Торкнись слова, щоб перекласти', 'Dotknij słowa, żeby przetłumaczyć', 'Tap a word to translate it') : L3('Переклад слів вимкнено', 'Tłumaczenie słów wyłączone', 'Word translation off'), 'info'); };
    if (slot) { b.className = 'qtrb wtbtn'; slot.appendChild(b); } else pl.parentNode.insertBefore(b, pl); wtApply();
  }
  try { new MutationObserver(wtBtn).observe(document.getElementById('app'), {childList: true, subtree: true}); } catch (e) {}
  window.wtSet = function (v) { WT_ON = !!v; lsSet('ml_wt_mode', WT_ON); wtApply(); if (!WT_ON) wtClose(); };
  wtApply();
  var SKIP = 'input,textarea,select,option,#wtPop,.lmodal .lbox input,[contenteditable],code,.keycode,nav.top,.mnav';
  var INTER = 'button,a,label,summary,[role=button],[data-go],[data-st],.topt,.tstep';
  function inApp(el) { return el && el.closest && (el.closest('#app') || el.closest('.lmodal')) && !el.closest(SKIP); }
  document.addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return; fired = false; if (!inApp(e.target)) return;
    sx = e.clientX; sy = e.clientY; clearTimeout(timer);
    if (e.target.closest(INTER)) return; // przytrzymanie na przycisku odpowiedzi nic nie tłumaczy
    timer = setTimeout(function () { var h = wtWordAt(sx, sy); if (h) { fired = true; try { navigator.vibrate && navigator.vibrate(15); } catch (er) {} wtShow(h); } }, 600);
  }, true);
  document.addEventListener('pointermove', function (e) { if (timer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(timer); timer = null; } }, true);
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(timer); timer = null; }, true); });
  document.addEventListener('contextmenu', function (e) { if (fired) e.preventDefault(); }, true);
  document.addEventListener('click', function (e) {
    if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; return; } // утримання не натискає кнопку
    var pop = document.getElementById('wtPop'); if (pop && !pop.contains(e.target)) { wtClose(); }
    if (!WT_ON || !inApp(e.target) || e.target.closest(INTER)) return; // dotknięcie tłumaczy tylko w trybie tłumacza
    var sel = window.getSelection && String(window.getSelection()); if (sel && sel.length > 1) return;
    var h = wtWordAt(e.clientX, e.clientY); if (h) wtShow(h);
  }, true);
  window.addEventListener('scroll', function () { wtClose(); }, {passive:true});
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') wtClose(); });
})();

/* =====================  Профіль 1 / 2 (старий / новий мінімалістичний вигляд)  ===================== */
var UI = (function () { var v = lsGet('ml_ui', null); return v === '1' || v === 1 ? '1' : '2'; })();
document.documentElement.setAttribute('data-ui', UI);
(function () { var saved = null; try { saved = localStorage.getItem('ml_theme'); } catch (e) {} if (UI === '2' && !saved) { THEME = 'light'; applyTheme(); } })();
function setUI(v) {
  UI = v === '1' ? '1' : '2'; lsSet('ml_ui', UI); document.documentElement.setAttribute('data-ui', UI);
  renderNav(); ROUTE_LAST = null; route();
  toast(UI === '2' ? L3('Профіль 2 · новий вигляд', 'Profil 2 · nowy wygląd', 'Profile 2 · new look') : L3('Профіль 1 · класичний вигляд', 'Profil 1 · klasyczny wygląd', 'Profile 1 · classic look'), 'info');
}
function uiSwitchHtml() {
  return '<div class="uisw" role="group" aria-label="' + esc(L3('Версія сайту', 'Wersja strony', 'Site version')) + '"><span class="uisw-l">' + L3('ВИГЛЯД', 'WYGLĄD', 'LOOK') + '</span>' +
    ['1', '2'].map(function (v) { return '<button type="button" data-ui-set="' + v + '" class="' + (UI === v ? 'on' : '') + '" aria-pressed="' + (UI === v) + '" title="' + esc(v === '1' ? L3('Профіль 1 — класичний', 'Profil 1 — klasyczny', 'Profile 1 — classic') : L3('Профіль 2 — новий', 'Profil 2 — nowy', 'Profile 2 — new')) + '">' + v + '</button>'; }).join('') + '</div>';
}
var _renderNavUI = renderNav;
renderNav = function () {
  _renderNavUI();
  /* вигляд 1/2 обирає лише адмін (вкладка «Кольори»); решта завжди бачить 2 */
  var want = (USER && USER.role === 'admin') ? (String(lsGet('ml_ui', '2')) === '1' ? '1' : '2') : '2';
  if (want !== UI) { UI = want; document.documentElement.setAttribute('data-ui', UI); ROUTE_LAST = null; setTimeout(route, 0); }
};
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ui-set]'); if (!b) return; e.preventDefault(); if (b.dataset.uiSet !== UI) setUI(b.dataset.uiSet); });
(function () { var lastY = window.scrollY, acc = 0, tick = false;
  function upd() { tick = false; var n = document.querySelector('nav.top'); if (!n) return; var y = Math.max(0, window.scrollY), d = y - lastY; lastY = y;
    n.classList.toggle('scrolled', y > 4);
    if (y < 80 || n.contains(document.activeElement) || document.querySelector('.mnav.open,.mmenu.open')) { n.classList.remove('nav-hide'); acc = 0; return; }
    acc = (d > 0) === (acc > 0) ? acc + d : d;
    if (acc > 24) n.classList.add('nav-hide'); else if (acc < -12) n.classList.remove('nav-hide'); }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, {passive:true});
  document.addEventListener('mousemove', function (e) { if (e.clientY < 24) { var n = document.querySelector('nav.top'); if (n) n.classList.remove('nav-hide'); } }, {passive:true});
  window.addEventListener('hashchange', function () { var n = document.querySelector('nav.top'); if (n) n.classList.remove('nav-hide'); });
})();

/* ---------- нова головна, що продає ---------- */
var V2I = {
  play:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M10 8.5v7l6-3.5z"></path></svg>',
  tap:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"></path><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"></path><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5.2-3l-1.6-2.8a1.5 1.5 0 0 1 2.6-1.5L9 15"></path></svg>',
  mic:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>',
  people:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"></path><circle cx="17" cy="9" r="2.8"></circle><path d="M16 14.6c2.6.2 4.6 2 5.3 4.9"></path></svg>',
  cert:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5.5"></circle><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"></path></svg>',
  gift:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"></rect><path d="M3 12h18M12 8v13M12 8c-1.5-3-5-4-5.5-1.5S9.5 8 12 8zM12 8c1.5-3 5-4 5.5-1.5S14.5 8 12 8z"></path></svg>',
  globe:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"></path></svg>'
};
function viewHomeV2() {
  return API.listCourses(false).then(function (courses) {
    var lessons = courses.reduce(function (a, c) { return a + (+c.lessons_count || 0); }, 0);
    var prices = courses.map(function (c) { return c.price; }).filter(function (p) { return p && !isFreeCourse({price:p}); });
    var one = prices.sort(function (a, b) { return prices.filter(function (x) { return x === b; }).length - prices.filter(function (x) { return x === a; }).length; })[0] || '49 zł';
    var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
    var demo = {uk:{q:'Кажуть так, коли дають пораду.', ok:'Так! «If I were you» — на твоєму місці.', no:'Майже. Тут правильно «were»: if I were you.'},
                pl:{q:'Tak mówi się, dając radę.', ok:'Tak! „If I were you” — na twoim miejscu.', no:'Prawie. Tu pasuje „were”: if I were you.'},
                en:{q:'People say it when giving advice.', ok:'Yes! “If I were you” — giving advice.', no:'Almost. It’s “were”: if I were you.'}}[LANG] || {};
    var top = courses.slice(0, 8);
    $app.innerHTML = '<div class="v2h">' +
      '<section class="v2-hero"><div class="copy"><div id="contCard"></div><span class="eyebrow">' + L3('Англійська · польська · українська', 'Angielski · polski · ukraiński', 'English · Polish · Ukrainian') + '</span>' +
        '<h1>' + L3('Вчи мову зі сцен, які <em>ти вже любиш.</em>', 'Ucz się języka ze scen, które <em>już kochasz.</em>', 'Learn a language from scenes <em>you already love.</em>') + '</h1>' +
        '<p class="lead">' + L3('Короткі інтерактивні уроки за фільмами й серіалами. Слова з контексту, граматика без зубріння й говоріння вголос — 10 хвилин на день.', 'Krótkie interaktywne lekcje z filmów i seriali. Słówka z kontekstu, gramatyka bez wkuwania i mówienie na głos — 10 minut dziennie.', 'Short interactive lessons built on films and series. Words in context, grammar without cramming and speaking out loud — 10 minutes a day.') + '</p>' +
        '<div class="v2-cta"><a class="btn btn-red" href="#/trial">' + L3('Безкоштовний урок', 'Darmowa lekcja', 'Free lesson') + '</a><a class="btn btn-ghost" href="#/test">' + L3('Визначити рівень', 'Sprawdź poziom', 'Find your level') + '</a></div>' +
        '<div class="v2-trust"><span><b>' + courses.length + '</b>' + L3('курсів', 'kursów', 'courses') + '</span><span><b>' + lessons + '</b>' + L3('уроків', 'lekcji', 'lessons') + '</span><span><b>3</b>' + L3('мови', 'języki', 'languages') + '</span><span>' + L3('Перший урок — безкоштовно', 'Pierwsza lekcja za darmo', 'First lesson free') + '</span></div></div>' +
      '<div class="v2-screen"><div class="meta"><span>' + L3('Приклад завдання', 'Przykładowe zadanie', 'Sample task') + '</span><span>B1</span></div>' +
        '<p class="line">“If I ____ you, I’d stay home.”</p><p class="hint2">' + esc(demo.q || '') + ' ' + L3('Натисни будь-яке слово — побачиш переклад.', 'Kliknij dowolne słowo — zobaczysz tłumaczenie.', 'Tap any word to see a translation.') + '</p>' +
        '<div class="v2-opts">' + ['was', 'were', 'would be', 'am'].map(function (o, i) { return '<button type="button" class="v2-opt" data-v2demo="' + i + '">' + o + '</button>'; }).join('') + '</div><div id="v2fb"></div></div></section>' +

      '<section><div class="v2-head"><h2>' + L3('Обери свій сеанс', 'Wybierz swój seans', 'Pick your screening') + '</h2><a class="btn btn-ghost" href="#/catalog">' + L3('Усі курси', 'Wszystkie kursy', 'All courses') + '</a></div>' + catalogGrid(top) + '</section>' +

      '<section><div class="v2-head"><h2>' + L3('Як проходить урок', 'Jak wygląda lekcja', 'How a lesson works') + '</h2></div><div class="v2-steps">' +
        [[L3('Сцена й слова', 'Scena i słówka', 'Scene and words'), L3('Короткий опис сцени та словничок із вимовою.', 'Krótki opis sceny i słowniczek z wymową.', 'A short scene description and a glossary with pronunciation.')],
         [L3('Ігрові завдання', 'Zadania jak gra', 'Game-like tasks'), L3('Вікторини, пари, речення зі слів, квести з вибором кінцівки.', 'Quizy, pary, układanie zdań, questy z wyborem zakończenia.', 'Quizzes, matching, building sentences, quests with branching endings.')],
         [L3('Говоріння', 'Mówienie', 'Speaking'), L3('Повторюєш репліки, мікрофон перевіряє вимову.', 'Powtarzasz kwestie, mikrofon sprawdza wymowę.', 'Repeat the lines; the microphone checks your pronunciation.')],
         [L3('Щодня потроху', 'Codziennie po trochu', 'A little every day'), L3('Серія днів, повторення слів і рейтинг із друзями.', 'Seria dni, powtórki słówek i ranking ze znajomymi.', 'A daily streak, word reviews and a leaderboard with friends.')]]
        .map(function (s, i) { return '<div class="v2-step"><span class="n">' + L3('Крок ', 'Krok ', 'Step ') + (i + 1) + '</span><b>' + s[0] + '</b><p>' + s[1] + '</p></div>'; }).join('') + '</div></section>' +

      '<section><div class="v2-head"><h2>' + L3('Чому це працює', 'Dlaczego to działa', 'Why it works') + '</h2></div><div class="v2-feats">' +
        '<div class="v2-feat dark">' + V2I.tap + '<b>' + L3('Переклад будь-якого слова', 'Tłumaczenie każdego słowa', 'Translate any word') + '</b><p>' + L3('Торкнись слова — переклад саме в цьому реченні, а не з словника.', 'Dotknij słowa — tłumaczenie w kontekście tego zdania, nie ze słownika.', 'Tap a word — translated in the context of the sentence, not a dictionary.') + '</p></div>' +
        '<div class="v2-feat">' + V2I.mic + '<b>' + L3('Говориш з першого уроку', 'Mówisz od pierwszej lekcji', 'Speak from lesson one') + '</b><p>' + L3('Вимова й інтонація героїв — твоя тренувальна база.', 'Wymowa i intonacja bohaterów to Twoja baza treningowa.', 'The characters’ pronunciation and intonation become your training ground.') + '</p></div>' +
        '<div class="v2-feat">' + V2I.globe + '<b>' + L3('Три мови в одному ключі', 'Trzy języki w jednym kluczu', 'Three languages, one key') + '</b><p>' + L3('Вчиш англійську, польську чи українську — з поясненнями своєю мовою.', 'Uczysz się angielskiego, polskiego lub ukraińskiego — z wyjaśnieniami w swoim języku.', 'Learn English, Polish or Ukrainian with explanations in your own language.') + '</p></div>' +
        '<div class="v2-feat">' + V2I.people + '<b>' + L3('Разом веселіше', 'Razem raźniej', 'Better together') + '</b><p>' + L3('Дует із другом, очки тижня й рейтинг.', 'Duet ze znajomym, punkty tygodnia i ranking.', 'Duo with a friend, weekly points and a leaderboard.') + '</p></div>' +
        '<div class="v2-feat">' + V2I.cert + '<b>' + L3('Сертифікат у кінці', 'Certyfikat na koniec', 'A certificate at the end') + '</b><p>' + L3('Фінальний іспит курсу — і сертифікат з твоїм ім’ям.', 'Egzamin końcowy kursu — i certyfikat z Twoim imieniem.', 'A final exam — and a certificate with your name.') + '</p></div>' +
        '<div class="v2-feat">' + V2I.gift + '<b>' + L3('Можна подарувати', 'Można podarować', 'Give it as a gift') + '</b><p>' + L3('Подарунковий код і листівка для друку.', 'Kod prezentowy i kartka do wydruku.', 'A gift code and a printable card.') + '</p></div></div></section>' +

      '<section id="pricing"><div class="v2-price"><div style="display:grid;gap:14px"><h2>' + L3('Усі курси. Один ключ.', 'Wszystkie kursy. Jeden klucz.', 'Every course. One key.') + '</h2><p>' + L3('Кожен курс трьома мовами й усі нові курси. Доступ без обмеження в часі.', 'Każdy kurs w trzech językach i wszystkie nowe kursy. Dostęp bez limitu czasu.', 'Every course in three languages, plus every new one. No time limit.') + '</p></div>' +
        '<div class="v2-plans"><div class="v2-plan"><span>' + L3('Один курс', 'Jeden kurs', 'One course') + '</span><span class="amt">' + esc(one) + '</span><a class="btn btn-o" href="#/catalog">' + L3('Обрати курс', 'Wybierz kurs', 'Choose a course') + '</a></div>' +
        '<div class="v2-plan hot"><span>' + L3('Пакет — усе', 'Pakiet — wszystko', 'Bundle — everything') + '</span><span class="amt">' + esc(bundle) + '</span><button class="btn btn-w" type="button" data-buy-bundle>' + L3('Купити пакет', 'Kup pakiet', 'Buy the bundle') + '</button></div></div></div>' +
        '<p class="v2-pay">' + L3('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + ' · <a href="#/gift">' + L3('подарувати', 'podaruj', 'gift it') + '</a> · <a href="#/buy">' + L3('є ключ?', 'masz klucz?', 'have a key?') + '</a></p></section>' +

      '<section><div class="v2-head"><h2>' + L3('Питання й відповіді', 'Pytania i odpowiedzi', 'Questions & answers') + '</h2></div>' + faqHtml() + '</section>' +

      '<section class="v2-final"><h2>' + L3('Перший урок — за 5 хвилин і безкоштовно.', 'Pierwsza lekcja — w 5 minut i za darmo.', 'Your first lesson — five minutes, free.') + '</h2><p class="lead">' + L3('Без реєстрації. Спробуй і вирішуй.', 'Bez rejestracji. Spróbuj i zdecyduj.', 'No sign-up. Try it, then decide.') + '</p><a class="btn btn-red" href="#/trial" style="height:56px;padding:0 30px;font-size:16px">' + L3('Почати безкоштовно', 'Zacznij za darmo', 'Start for free') + '</a></section></div>';
    fillContinue();
    $app.querySelectorAll('[data-v2demo]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.v2demo; $app.querySelectorAll('[data-v2demo]').forEach(function (x, j) { x.disabled = true; if (j === 1) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); }); var fb = document.getElementById('v2fb'); if (fb) fb.innerHTML = '<div class="v2-fb">' + esc(i === 1 ? demo.ok : demo.no) + '</div>'; }; });
  });
}
var _viewHomeV1 = viewHome;
viewHome = function () { return UI === '2' ? viewHomeV2() : _viewHomeV1(); };

/* ---------- профіль 2: мобільні інструменти, фільтр курсів, дашборд ---------- */
var LV_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
function courseLevels(c) {
  var m = String(c.level || '').toUpperCase().match(/[ABC][12]/g) || []; if (!m.length) return [];
  var a = LV_ORDER.indexOf(m[0]), b = LV_ORDER.indexOf(m[m.length - 1]); if (a < 0) return m; if (b < a) b = a;
  return LV_ORDER.slice(a, b + 1);
}
function catalogV2(courses, compact) {
  var have = {}; courses.forEach(function (c) { courseLevels(c).forEach(function (l) { have[l] = 1; }); });
  var lv = lsGet('ml_v2_lvl', 'all'), kind = lsGet('ml_v2_kind', 'all'); if (lv !== 'all' && !have[lv]) lv = 'all';
  var my = lsGet('ml_level', null);
  var chip = function (grp, v, label, on) { return '<button type="button" class="v2-chip' + (on ? ' on' : '') + '" data-f="' + grp + '" data-v="' + v + '">' + label + '</button>'; };
  var grid = '<div class="grid-films">' + courses.map(function (c) {
    return '<a class="film" data-lv="' + courseLevels(c).join(' ') + '" data-kind="' + esc(c.kind || '') + '" data-q="' + esc((tr(c, 'title') + ' ' + (c.title || '') + ' ' + (c.title_pl || '')).toLowerCase()) + '" href="#/course/' + esc(c.id) + '">' + posterHtml(c) + '<div class="film-meta"><span>' + (c.lessons_count || 0) + t(' уроків</span><b>') + esc(priceTxt(c)) + '</b></div></a>';
  }).join('') + '</div>';
  return '<div class="v2-cat"><div class="v2-filters">' +
    '<div class="v2-chips" role="group" aria-label="' + esc(L3('Рівень', 'Poziom', 'Level')) + '">' + chip('lv', 'all', L3('Усі рівні', 'Wszystkie poziomy', 'All levels'), lv === 'all') +
      LV_ORDER.filter(function (l) { return have[l]; }).map(function (l) { return chip('lv', l, l + (my === l ? ' ★' : ''), lv === l); }).join('') + '</div>' +
    (compact ? '' : '<div class="v2-chips">' + chip('kind', 'all', L3('Усе', 'Wszystko', 'All'), kind === 'all') + chip('kind', 'film', L3('Фільми', 'Filmy', 'Films'), kind === 'film') + chip('kind', 'series', L3('Серіали', 'Seriale', 'Series'), kind === 'series') +
      '<input class="v2-search" type="search" placeholder="' + esc(L3('Пошук…', 'Szukaj…', 'Search…')) + '" aria-label="' + esc(L3('Пошук курсу', 'Szukaj kursu', 'Search courses')) + '"></div>') +
    '</div>' + grid + '<div class="empty v2-none" hidden>' + L3('Немає курсів для цього фільтра.', 'Brak kursów dla tego filtra.', 'No courses match this filter.') + '</div></div>';
}
function catalogV2Bind(root) {
  root.querySelectorAll('.v2-cat').forEach(function (cat) {
    var st = {lv:lsGet('ml_v2_lvl', 'all'), kind:cat.querySelector('[data-f="kind"]') ? lsGet('ml_v2_kind', 'all') : 'all', q:''};
    if (!cat.querySelector('[data-f="lv"][data-v="' + st.lv + '"]')) st.lv = 'all';
    function apply() {
      var n = 0;
      cat.querySelectorAll('.film').forEach(function (f) {
        var ok = (st.lv === 'all' || (' ' + f.dataset.lv + ' ').indexOf(' ' + st.lv + ' ') > -1) && (st.kind === 'all' || f.dataset.kind === st.kind) && (!st.q || f.dataset.q.indexOf(st.q) > -1);
        f.hidden = !ok; if (ok) n++;
      });
      cat.querySelector('.v2-none').hidden = n > 0;
      cat.querySelectorAll('.v2-chip').forEach(function (b) { b.classList.toggle('on', st[b.dataset.f] === b.dataset.v); });
    }
    cat.addEventListener('click', function (e) { var b = e.target.closest('.v2-chip'); if (!b) return; st[b.dataset.f] = b.dataset.v; lsSet(b.dataset.f === 'lv' ? 'ml_v2_lvl' : 'ml_v2_kind', b.dataset.v); apply(); });
    var s = cat.querySelector('.v2-search'); if (s) s.addEventListener('input', function () { st.q = s.value.trim().toLowerCase(); apply(); });
    apply();
  });
}
var _viewCatalogV1 = viewCatalog;
viewCatalog = function () {
  if (UI !== '2') return _viewCatalogV1();
  return API.listCourses(false).then(function (c) {
    $app.innerHTML = '<div class="page v2p"><div class="v2-pagehead"><span class="eyebrow">' + L3('Каталог', 'Katalog', 'Catalogue') + '</span><h1>' + L3('Фільми та серіали', 'Filmy i seriale', 'Films & series') + '</h1><p class="muted">' + L3('Обери рівень — покажемо курси, що підходять. Не знаєш рівня? ', 'Wybierz poziom — pokażemy pasujące kursy. Nie znasz poziomu? ', 'Pick a level and we’ll show matching courses. Not sure? ') + '<a href="#/test">' + L3('Пройди тест (2 хв)', 'Zrób test (2 min)', 'Take the test (2 min)') + '</a></p></div>' + catalogV2(c) + '</div>';
    catalogV2Bind($app);
  });
};

/* мобільні кнопки теми та версії — завжди видно в шапці */
var _renderNavUI2 = renderNav;
renderNav = function () {
  _renderNavUI2();
  var w = document.querySelector('nav.top .wrap'); if (!w) return;
  var m = w.querySelector('.v2-mtools'); if (!m) { m = document.createElement('div'); m.className = 'v2-mtools'; w.appendChild(m); }
  m.innerHTML = '<button type="button" class="v2-ib" id="v2Theme" aria-label="' + esc(THEME === 'dark' ? L3('Світла тема', 'Jasny motyw', 'Light theme') : L3('Темна тема', 'Ciemny motyw', 'Dark theme')) + '">' + (THEME === 'dark' ? '☀' : '☾') + '</button>';
  m.querySelector('#v2Theme').onclick = toggleTheme;
};

/* головна для залогіненого учня: «Сьогодні» */
function viewTodayV2() {
  return Promise.all([API.listCourses(false), (API.myEnrollments ? API.myEnrollments().catch(function () { return []; }) : Promise.resolve([]))]).then(function (r) {
    var courses = r[0], name = (USER.name || '').split(' ')[0], adm = USER.role === 'admin';
    var tile = function (href, ico, b, s) { return '<a class="v2-tile" href="' + href + '"><span class="i">' + ico + '</span><b>' + b + '</b><small>' + s + '</small></a>'; };
    $app.innerHTML = '<div class="page v2p v2-today">' +
      '<div class="v2-pagehead"><span class="eyebrow">' + new Date().toLocaleDateString(LANG === 'uk' ? 'uk-UA' : LANG === 'en' ? 'en-GB' : 'pl-PL', {weekday:'long', day:'numeric', month:'long'}) + '</span><h1>' + L3('Привіт', 'Cześć', 'Hi') + (name ? ', ' + esc(name) : '') + '!</h1></div>' +
      '<div id="contCard"></div>' +
      '<div class="v2-tiles">' +
        tile('#/cabinet', '🔥', L3('Мій прогрес', 'Mój postęp', 'My progress'), L3('серія, ціль, досягнення', 'seria, cel, osiągnięcia', 'streak, goal, badges')) +
        tile('#/words', '🧠', L3('Повторення', 'Powtórka', 'Review'), L3('мої слова', 'moje słówka', 'my words')) +
        tile('#/chats', '💬', L3('Чати', 'Czaty', 'Chats'), L3('з героями', 'z bohaterami', 'with characters')) +
        tile('#/guide', '📘', L3('Граматика', 'Gramatyka', 'Grammar'), L3('посібник', 'poradnik', 'guide')) +
        (adm ? tile('#/admin', '🛠', L3('Адмін', 'Admin', 'Admin'), L3('курси, продажі, учні', 'kursy, sprzedaż, uczniowie', 'courses, sales, students')) : tile('#/test', '🎯', L3('Тест рівня', 'Test poziomu', 'Level test'), L3('2 хвилини', '2 minuty', '2 minutes'))) +
      '</div>' +
      '<section><div class="v2-head"><h2>' + L3('Курси', 'Kursy', 'Courses') + '</h2><a class="btn btn-ghost btn-sm" href="#/catalog">' + L3('Усі', 'Wszystkie', 'All') + '</a></div>' + catalogV2(courses, true) + '</section></div>';
    fillContinue(); catalogV2Bind($app);
  });
}
viewHome = function () { return UI !== '2' ? _viewHomeV1() : USER ? viewTodayV2() : viewHomeV2().then(function () { var g = $app.querySelector('.v2h section .grid-films'); if (!g) return; return API.listCourses(false).then(function (c) { var w = document.createElement('div'); w.innerHTML = catalogV2(c, true); g.replaceWith(w.firstChild); catalogV2Bind($app); }); }); };

/* адмінка v2: компактна шапка з швидкими діями */
var _viewAdminV1 = viewAdmin;
viewAdmin = function () {
  return Promise.resolve(_viewAdminV1()).then(function () {
    if (UI !== '2' || !USER || USER.role !== 'admin') return;
    var head = $app.querySelector('.sec-head'); if (!head || $app.querySelector('.v2-aq')) return;
    head.classList.add('v2-adhead');
    head.insertAdjacentHTML('beforeend', '<div class="v2-aq"><a class="btn btn-ghost btn-sm" href="#/">' + L3('На сайт', 'Na stronę', 'To site') + '</a><button type="button" class="btn btn-red btn-sm" data-aq="courses">+ ' + L3('Курс / урок', 'Kurs / lekcja', 'Course / lesson') + '</button></div>');
    $app.querySelector('[data-aq]').onclick = function () { adminTab = 'courses'; ADM_UID = null; viewAdmin(); };
    var tabs = $app.querySelector('.tabs'); if (tabs) { var on = tabs.querySelector('.tab.on,.tab[aria-selected="true"]'); if (on && on.scrollIntoView) try { on.scrollIntoView({block:'nearest', inline:'center'}); } catch (e) {} }
  });
};

/* ---------- «що далі» після безкоштовного уроку: пропозиція купити ---------- */
(function () {
  var busy = false;
  function upsell(card) {
    var m = (location.hash || '').match(/^#\/lesson\/([^/?]+)/); if (!m || busy || card.dataset.up) return;
    if (USER && USER.role === 'admin') return;
    card.dataset.up = 1; busy = true;
    API.getLesson(m[1]).then(function (l) {
      if (!l || !l.course_id) return;
      return Promise.all([API.getCourse(l.course_id), USER ? API.myEnrollments().catch(function () { return []; }) : Promise.resolve([]), API.listLessonsIdx(l.course_id)]).then(function (r) {
        var c = r[0], own = (r[1] || []).indexOf(l.course_id) > -1, ls = r[2] || [];
        if (!c || own || isFreeCourse(c)) return;
        var host = card.querySelector('#tresExtra') || card; if (host.querySelector('.upsell')) return;
        var bundle = (SETTINGS && SETTINGS.bundle_price) || '';
        host.insertAdjacentHTML('beforeend', '<div class="upsell" style="margin-top:18px;padding:18px;border:1px solid var(--line);border-radius:18px;background:var(--panel);display:grid;gap:10px;text-align:left">' +
          '<b style="font-size:19px">' + L3('Сподобалось? Попереду ще ', 'Podobało się? Przed Tobą jeszcze ', 'Enjoyed it? There are ') + Math.max(ls.length - 1, 0) + L3(' уроків', ' lekcji', ' more lessons') + ' „' + esc(tr(c, 'title')) + '”.</b>' +
          '<span class="muted">' + L3('Квести, говоріння, повторення слів і сертифікат у кінці. Платиш один раз — без підписки, доступ назавжди.', 'Questy, mówienie, powtórki słówek i certyfikat na koniec. Płacisz raz — bez subskrypcji, dostęp na zawsze.', 'Quests, speaking, word reviews and a certificate at the end. Pay once — no subscription, lifetime access.') + '</span>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn btn-red" href="#/course/' + esc(c.id) + '">' + L3('Відкрити курс за ', 'Odblokuj kurs za ', 'Unlock the course for ') + esc(c.price || '') + '</a>' +
          (bundle ? '<button class="btn btn-ghost" type="button" data-buy-bundle>' + L3('Усі курси за ', 'Wszystkie kursy za ', 'All courses for ') + esc(bundle) + '</button>' : '') + '</div>' +
          '<span class="muted" style="font-size:13px">' + L3('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + (USER ? '' : ' · ' + L3('<a href="#/register">створи акаунт</a>, щоб зберегти прогрес', '<a href="#/register">załóż konto</a>, by zapisać postęp', '<a href="#/register">create an account</a> to keep your progress')) + '</span></div>');
      });
    }).catch(function () {}).then(function () { busy = false; });
  }
  new MutationObserver(function () { var r = document.querySelector('.tres'); if (r) upsell(r.closest('.tcard') || r); }).observe(document.getElementById('app') || document.body, {childList:true, subtree:true});
})();

function route() {
  if (!/^#\/lesson\//.test(location.hash)) document.querySelectorAll('.eco-hintbtn').forEach(function (x) { x.remove(); });
  if (!/^#\/(lesson|world)\//.test(location.hash)) { document.body.classList.remove('eco-themed'); }
  var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), p;
  var nav = ROUTE_LAST !== h; ROUTE_LAST = h;
  if (nav && parts[0] !== 'course' && parts[0] !== 'lesson') setAmbient(null);
  var shell = document.documentElement.hasAttribute('data-shell') && !USER && !h; /* головна вже на екрані: без затемнення і скелета */
  if (nav && !shell) { $app.classList.remove('pg-in'); $app.classList.add('pg-leave'); window.scrollTo(document.documentElement.hasAttribute('data-ek') ? {top:0, left:0, behavior:'instant'} : {top:0, left:0}); }
  if (API.libFail) p = Promise.reject(new Error('Failed to fetch'));
  else switch (parts[0]) {
    case '': p = viewHome(); break;
    case 'catalog': p = viewCatalog(); break;
    case 'pricing': p = viewPricing(); break;
    case 'buy': p = viewBuy(); break;
    case 'trial': p = viewTrial(); break;
    case 'login': p = viewAuth('login'); break;
    case 'forgot': p = viewForgot(); break;
    case 'reset': p = viewReset(); break;
    case 'register': p = viewAuth('register'); break;
    case 'cabinet': p = viewCabinet(); break;
    case 'chats': p = viewChats(parts[1]); break;
    case 'achievements': p = viewAchievements(); break;
    case 'course': p = viewCourse(parts[1]); break;
    case 'lesson': p = viewLesson(parts[1]); break;
    case 'guide': p = viewGuide(parts[1], parts[2]); break;
    case 'words': p = viewWords(); break;
    case 'admin': p = parts[1] === 'edit' ? viewAdminEdit(parts[2], parts[3], (parts[4] || '').split('?')[0]) : viewAdmin(); break;
    case 'test': p = viewTest(); break;
    case 'review': p = viewReview(); break;
    case 'paid': p = viewPaid(parts[1]); break;
    case 'friends': p = viewFriends(); break;
    case 'top': p = viewTop(); break;
    case 'gift': p = viewGift(parts[1]); break;
    case 'support': p = viewSupport(); break;
    case 'team': p = viewTeam(parts[1]); break;
    case 'teacher': p = viewTeacher(parts[1]); break;
    case 'class': p = viewClass(parts[1]); break;
    case 'world': if (!parts[1]) { location.replace('#/catalog'); p = Promise.resolve(); break; } p = viewWorld(parts[1], parts[2]); break;
    default: $app.innerHTML = t('<div class="page"><div class="empty">Сторінку не знайдено. <a href="#/">На головну</a></div></div>'); p = Promise.resolve();
  }
  if (nav) { var fxFirst = $app.firstElementChild, fxDoneP = false; Promise.resolve(p).then(function () { fxDoneP = true; }, function () { fxDoneP = true; });
    setTimeout(function () { if (!fxDoneP && !shell && $app.firstElementChild === fxFirst) { $app.innerHTML = '<div class="page fx-skel" aria-busy="true"><i class="sk-h"></i><i></i><i class="sk-s"></i><div class="sk-grid"><i></i><i></i><i></i></div></div>'; $app.classList.remove('pg-leave'); } }, 160); }
  Promise.resolve(p).catch(function (e) { var m = String(e && e.message || e); if (/restricted|exceed_|quota|Failed to fetch|NetworkError/i.test(m)) { $app.innerHTML = '<div class="page"><div class="empty" style="display:grid;gap:10px;justify-items:center;text-align:center"><b style="font-size:22px">' + tx({uk:'Технічна перерва', pl:'Przerwa techniczna', en:'Scheduled maintenance'}) + '</b><span>' + tx({uk:'Ми оновлюємо сервер. Курси й прогрес у безпеці — спробуй за кілька хвилин.', pl:'Aktualizujemy serwer. Kursy i postępy są bezpieczne — spróbuj za kilka minut.', en:'We are updating the server. Courses and progress are safe — try again in a few minutes.'}) + '</span><button class="btn btn-red" type="button" data-reload>' + tx({uk:'Спробувати знову', pl:'Spróbuj ponownie', en:'Try again'}) + '</button></div></div>'; return; } $app.innerHTML = t('<div class="page"><div class="empty">Помилка: ') + esc(m) + '</div></div>'; })
    .then(function () { document.documentElement.removeAttribute('data-shell'); if (!nav || shell) return; $app.classList.remove('pg-leave'); void $app.offsetWidth; $app.classList.add('pg-in'); });
}
var ROUTE_LAST = null;
window.addEventListener('hashchange', route);
document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-reload]')) location.reload(); });
var EK_HERO = document.getElementById('ekHero'); /* перший екран уже намальовано в index.html */
if (!document.documentElement.hasAttribute('data-shell') && ($app.setAttribute('data-live', '1'), true)) $app.innerHTML = t('<div class="page"><p class="muted">Завантаження…</p></div>');
applyStatic();
if (/[?&]preview=1/.test(location.search)) document.documentElement.classList.add('is-preview');
/* Szybki start: jeśli znamy ustawienia i użytkownika z poprzedniej wizyty, rysujemy stronę od razu,
   a prawdziwe dane dociągamy w tle i odświeżamy widok tylko wtedy, gdy coś się zmieniło. */
(function () {
  var EKR = document.documentElement.hasAttribute('data-ek');
  /* перший візит: список курсів запитуємо одразу, не чекаючи налаштувань */
  if (EKR && !API.libFail && !lsGet('ml_boot_courses', null) && !/^#\/(admin|login|register)/.test(location.hash)) API.listCourses(false).catch(function () {});
  var special = /access_token=|type=signup|#\/confirmed|error_description=/.test(location.hash);
  var cs = lsGet('ml_boot_s', null), cu = lsGet('ml_boot_u', undefined), fast = !special && cs && cu !== undefined, started = false;
  var uKey = function (u) { return u ? [u.id, u.role, u.name, u.gender].join('|') : ''; };
  function background() {
    if (!LANG_SET && !EKR) langModal(true); /* новий вигляд: мову обирають прямо на головній */
    setTimeout(function () { API.prefetch(); }, 300);
    setTimeout(processPendingWritings, 4000); setTimeout(processReplies, 9000); setInterval(function () { if (!document.hidden) processReplies(); }, 15 * 60 * 1000); setTimeout(loadTtsSet, 1500); setInterval(function () { if (!document.hidden) processPendingWritings(); }, 15 * 60 * 1000);
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1800); }; if (!EKR) idle(function () { loadJournals(); }); /* щоденники вантажаться лише там, де потрібні */
  }
  /* mikrozadanie: reszta app.js (szablon 3, FX) musi się najpierw wykonać i podmienić widoki */
  if (fast) { USER = cu; SETTINGS = Object.assign({}, DEFAULT_SETTINGS, cs); Promise.resolve().then(function () { applyCustomTheme(); renderNav(); route(); started = true; }); }
  Promise.all([API.getUser().catch(function () { return fast ? cu : null; }), API.getSettings().catch(function () { return fast ? SETTINGS : DEFAULT_SETTINGS; })]).then(function (r) {
    var uChanged = uKey(r[0]) !== uKey(USER), sChanged = JSON.stringify(r[1]) !== JSON.stringify(SETTINGS);
    USER = r[0]; SETTINGS = r[1]; lsSet('ml_boot_s', SETTINGS);
    if (!started) {
      applyCustomTheme();
      var h = location.hash;
      if (/type=recovery/.test(h)) { history.replaceState(null, '', location.pathname + '#/reset'); }
      else if (/access_token=|type=signup|#\/confirmed/.test(h)) { history.replaceState(null, '', location.pathname + (USER ? '#/cabinet' : '#/login')); toast(USER ? t('Пошту підтверджено! Ласкаво просимо до MoviLang.') : t('Пошту підтверджено! Тепер увійди.')); }
      else if (/error_description=/.test(h)) { history.replaceState(null, '', location.pathname + '#/login'); toast(t('Посилання недійсне або застаріле. Увійди або зареєструйся ще раз.'), 'err'); }
      renderNav(); route();
    } else if (uChanged || sChanged) {
      if (sChanged) applyCustomTheme();
      renderNav();
      var busy = /^#\/(lesson|trial|admin\/edit)/.test(location.hash) || document.querySelector('.lbox'); /* nie przerywamy lekcji ani otwartego okna */
      if (uChanged || !busy) { ROUTE_LAST = null; route(); }
    }
    background();
  });
})();

/* =====================  Шаблон 3  ===================== */
/* MoviLang · шаблон 3 (сливовий + кораловий, анімації).
   Технічно це профіль 2 (UI === '2') з власною головною і палітрою: html[data-skin="3"].
   Вибір зберігається в localStorage 'ml_ui' = '3'. Шаблони 1 і 2 не змінюються. */
(function () {
  var _ui0 = String(lsGet('ml_skin_admin', '3')); var SKIN3 = _ui0 === '3'; if (!SKIN3) UI = _ui0 === '1' ? '1' : '2'; // шаблон 3 — за замовчуванням для всіх
  function applySkin() { if (SKIN3) document.documentElement.setAttribute('data-skin', '3'); else document.documentElement.removeAttribute('data-skin'); }
  applySkin(); if (!SKIN3) legacyFonts();
  window.isSkin3 = function () { return SKIN3; };

  /* перемикач 1 · 2 · 3 */
  setUI = function (v) {
    v = String(v); SKIN3 = v === '3'; UI = v === '1' ? '1' : '2';
    lsSet('ml_skin_admin', SKIN3 ? '3' : UI); lsSet('ml_ui', UI); document.documentElement.setAttribute('data-ui', UI); applySkin(); if (!SKIN3) legacyFonts();
    if (UI === '2' && THEME !== 'light') { try { if (!localStorage.getItem('ml_theme')) { THEME = 'light'; applyTheme(); } } catch (e) {} }
    renderNav(); ROUTE_LAST = null; route();
    toast(SKIN3 ? L3('Шаблон 3 · новий дизайн', 'Szablon 3 · nowy wygląd', 'Template 3 · new design') : UI === '2' ? L3('Профіль 2 · новий вигляд', 'Profil 2 · nowy wygląd', 'Profile 2 · new look') : L3('Профіль 1 · класичний вигляд', 'Profil 1 · klasyczny wygląd', 'Profile 1 · classic look'), 'info');
  };
  uiSwitchHtml = function () {
    var cur = SKIN3 ? '3' : UI;
    var names = {'1': L3('Профіль 1 — класичний', 'Profil 1 — klasyczny', 'Profile 1 — classic'), '2': L3('Профіль 2 — мінімалістичний', 'Profil 2 — minimalistyczny', 'Profile 2 — minimal'), '3': L3('Шаблон 3 — новий дизайн', 'Szablon 3 — nowy wygląd', 'Template 3 — new design')};
    return '<div class="uisw" role="group" aria-label="' + esc(L3('Версія сайту', 'Wersja strony', 'Site version')) + '"><span class="uisw-l">' + L3('ВИГЛЯД', 'WYGLĄD', 'LOOK') + '</span>' +
      ['1', '2', '3'].map(function (v) { return '<button type="button" data-ui-set="' + v + '" class="' + (cur === v ? 'on' : '') + '" aria-pressed="' + (cur === v) + '" title="' + esc(names[v]) + '">' + v + '</button>'; }).join('') + '</div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ui-set]'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.dataset.uiSet !== (SKIN3 ? '3' : UI)) setUI(b.dataset.uiSet);
  }, true);
  var _rnSkin = renderNav;
  renderNav = function () { _rnSkin(); var adm = USER && USER.role === 'admin';
    var want3 = !adm || String(lsGet('ml_skin_admin', '3')) === '3';
    if (want3 !== SKIN3) { SKIN3 = want3; if (!adm) { UI = '2'; document.documentElement.setAttribute('data-ui', '2'); } applySkin(); ROUTE_LAST = null; setTimeout(route, 0); } };
  try { renderNav(); } catch (e) {}

  /* головна шаблону 3 */
  function posterSrc(c) {
    if (c.poster_url && /^https:\/\//.test(c.poster_url)) return cdnPoster(c.poster_url);
    return POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : '';
  }
  function img(c, cls) { var s = posterSrc(c); return s ? '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(s) + '" alt="" loading="lazy">' : ''; }
  var LV = 'all';

  function cardsHtml(courses, bundle) {
    var list = courses.filter(function (c) { return LV === 'all' || courseLevels(c).indexOf(LV) > -1; });
    return list.map(function (c) {
      var free = !isFreeCourse(c) && c.free_first !== false;
      var meta = (c.kind === 'series' ? L3('Серіал', 'Serial', 'Series') : L3('Фільм', 'Film', 'Film')) + ' · ' + (c.lessons_count || 0) + ' ' + L3('уроків', 'lekcji', 'lessons') + (free ? ' · ' + L3('перший безкоштовно', 'pierwsza za darmo', 'first one free') : '');
      return '<a class="v3-c rv" href="#/course/' + esc(c.id) + '"><span class="im">' + img(c) + '</span><span class="bd"><span class="t">' + esc(tr(c, 'title')) + '</span><span class="m">' + esc(meta) + '</span><span class="ft"><span class="v3-lv">' + esc(c.level || '') + '</span><span class="pr">' + esc(priceTxt(c)) + '</span></span></span></a>';
    }).join('') + '<a class="v3-c all rv" href="#pricing3"><b>' + L3('Усі курси одним пакетом', 'Wszystkie kursy w pakiecie', 'Every course in one bundle') + '</b><span><strong>' + esc(bundle) + '</strong><small>' + L3('і всі нові курси', 'i wszystkie nowe kursy', 'plus every new course') + '</small></span></a>';
  }

  function reveal(root) {
    var els = root.querySelectorAll('.rv:not(.seen)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('seen'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('seen'); io.unobserve(x.target); } }); }, {rootMargin: '0px 0px -8% 0px'});
    els.forEach(function (e) { io.observe(e); });
  }

  function viewHomeV3() {
    return API.listCourses(false).then(function (courses) {
      var lessons = courses.reduce(function (a, c) { return a + (+c.lessons_count || 0); }, 0);
      var prices = courses.map(function (c) { return c.price; }).filter(function (p) { return p && !isFreeCourse({price: p}); });
      var low = prices.map(function (p) { return parseFloat(String(p).replace(',', '.')) || 0; }).filter(Boolean).sort(function (a, b) { return a - b; })[0];
      var from = low ? L3('від ', 'od ', 'from ') + low + ' zł' : '49 zł';
      var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
      var withArt = courses.filter(posterSrc);
      var pick = function (i) { return withArt.length ? withArt[i % withArt.length] : null; };
      var have = {}; courses.forEach(function (c) { courseLevels(c).forEach(function (l) { have[l] = 1; }); });
      var levels = ['A1', 'A2', 'B1', 'B2', 'C1'].filter(function (l) { return have[l]; });
      var demo = {uk: {q: 'Так кажуть, коли дають пораду.', ok: 'Так! «If I were you» означає «на твоєму місці».', no: 'Майже. Тут правильно «were»: if I were you.', st: 'Обери відповідь і перевір себе.'},
                  pl: {q: 'Tak mówi się, dając radę.', ok: 'Tak! „If I were you” znaczy „na twoim miejscu”.', no: 'Prawie. Tu pasuje „were”: if I were you.', st: 'Wybierz odpowiedź i sprawdź się.'},
                  en: {q: 'People say it when giving advice.', ok: 'Yes! “If I were you” is how you give advice.', no: 'Almost. It’s “were”: if I were you.', st: 'Pick an answer to check yourself.'}}[LANG] || {};
      var names = courses.map(function (c) { return '<span>' + esc(tr(c, 'title')) + '</span>'; }).join('');
      var wave = function (hs) { return hs.map(function (h) { return '<i style="height:' + h + 'px"></i>'; }).join(''); };
      var day = [L3('Пн', 'Pn', 'Mo'), L3('Вт', 'Wt', 'Tu'), L3('Ср', 'Śr', 'We'), L3('Чт', 'Cz', 'Th'), L3('Пт', 'Pt', 'Fr'), L3('Сб', 'So', 'Sa'), L3('Нд', 'Nd', 'Su')];
      var pl = pick(0), pr = pick(1);

      $app.innerHTML = '<div class="v3h">' +
        '<div class="full v3-top"><div class="in"><div class="v3-hero">' +
          '<div class="v3-copy"><div id="contCard"></div><p class="v3-eye a1">' + L3('Англійська · польська · українська', 'Angielski · polski · ukraiński', 'English · Polish · Ukrainian') + '</p>' +
            '<h1 class="a2">' + L3('Вчи мову за фільмами, які ти <em>вже любиш</em>', 'Ucz się języka z filmów, które <em>już kochasz</em>', 'Learn a language from films you <em>already love</em>') + '</h1>' +
            '<p class="v3-lead a3">' + L3('Короткі інтерактивні уроки за сценами з кіно й серіалів. Слова в контексті, граматика без зубріння і говоріння вголос.', 'Krótkie interaktywne lekcje ze scen filmów i seriali. Słówka w kontekście, gramatyka bez wkuwania i mówienie na głos.', 'Short interactive lessons built on scenes from films and series. Words in context, grammar without cramming, and speaking out loud.') + '</p>' +
            '<div class="v3-cta a4"><a class="v3-btn v3-main" href="#/trial">' + L3('Спробувати безкоштовно', 'Wypróbuj za darmo', 'Try it free') + '</a><a class="v3-btn v3-line" href="#/test">' + L3('Визначити рівень', 'Sprawdź poziom', 'Find your level') + '</a></div>' +
            '<div class="v3-stats a4"><div><b>' + courses.length + '</b><span>' + L3('курсів', 'kursów', 'courses') + '</span></div><div><b>' + lessons + '</b><span>' + L3('уроків', 'lekcji', 'lessons') + '</span></div><div><b>3</b><span>' + L3('мови', 'języki', 'languages') + '</span></div><div><b>10 ' + L3('хв', 'min', 'min') + '</b><span>' + L3('на день', 'dziennie', 'a day') + '</span></div></div></div>' +
          '<div class="v3-stage">' + (pl ? img(pl, 'ps l') : '') + (pr ? img(pr, 'ps r') : '') +
            '<div class="v3-card" role="group" aria-label="' + esc(L3('Приклад завдання', 'Przykładowe zadanie', 'Sample task')) + '"><div class="meta"><span>' + L3('Приклад завдання', 'Przykładowe zadanie', 'Sample task') + '</span><span>B1</span></div><div class="v3-prog"><i></i></div>' +
              '<p class="v3-q">“If I <span class="v3-blank" id="v3blank">&nbsp;</span> you, I’d stay home.”</p><p class="v3-hint">' + esc(demo.q || '') + '</p>' +
              '<div class="v3-opts">' + ['was', 'were', 'would be', 'am'].map(function (o, i) { return '<button type="button" class="v3-opt" data-v3demo="' + i + '">' + o + '</button>'; }).join('') + '</div>' +
              '<p class="v3-fb" id="v3fb" aria-live="polite">' + esc(demo.st || '') + '</p>' +
              '<div class="v3-say"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>' + L3('Повтори вголос', 'Powtórz na głos', 'Say it out loud') + '</span><span class="v3-wave" aria-hidden="true">' + wave([10, 20, 14, 24, 12, 18, 9]) + '</span></div></div>' +
            '<div class="v3-chip a">stay = ' + L3('залишитися', 'zostać', 'not leave') + '</div><div class="v3-chip b">+20 ' + L3('очок', 'pkt', 'points') + '</div></div>' +
        '</div></div>' +
        '</div>' +

        '<section class="v3-sec" id="courses3"><div class="v3-head rv"><h2 class="v3-h2">' + L3('Обери фільм за своїм рівнем', 'Wybierz film na swoim poziomie', 'Pick a film at your level') + '</h2>' +
          '<div class="v3-pills" role="group" aria-label="' + esc(L3('Фільтр за рівнем', 'Filtr poziomu', 'Level filter')) + '">' + ['all'].concat(levels).map(function (l) { return '<button type="button" class="v3-pill" data-v3lv="' + l + '" aria-pressed="' + (LV === l) + '">' + (l === 'all' ? L3('Усі', 'Wszystkie', 'All') : l) + '</button>'; }).join('') + '</div></div>' +
          '<div class="v3-grid" id="v3grid">' + cardsHtml(courses, bundle) + '</div></section>' +

        '<div class="full v3-white"><div class="in v3-sec"><h2 class="v3-h2 rv" style="max-width:720px">' + L3('Урок, який хочеться пройти до кінця', 'Lekcja, którą chce się skończyć', 'A lesson you’ll want to finish') + '</h2><div class="v3-feats">' +
          '<div class="v3-f d rv"><div class="demo v3-words"><span>Should</span> <span>I</span> <mark>give up</mark> <span>on</span> <span>this?</span><small>give up: ' + L3('здатися, саме в цьому реченні', 'poddać się, właśnie w tym zdaniu', 'to quit, in exactly this sentence') + '</small></div><div><h3>' + L3('Переклад будь-якого слова', 'Tłumaczenie każdego słowa', 'Translate any word') + '</h3><p>' + L3('Торкнись слова, і побачиш значення саме в цьому реченні, а не довгий запис зі словника.', 'Dotknij słowa, a zobaczysz znaczenie w tym zdaniu, a nie długi wpis ze słownika.', 'Tap a word to see what it means in this sentence, not a long dictionary entry.') + '</p></div></div>' +
          '<div class="v3-f l rv"><div class="demo v3-choice"><span>' + L3('Подзвонити й усе пояснити', 'Zadzwonić i wszystko wyjaśnić', 'Call and explain everything') + '</span><span>' + L3('Нічого не казати до ранку', 'Nic nie mówić do rana', 'Say nothing until morning') + '</span></div><div><h3>' + L3('Квести з вибором кінцівки', 'Questy z wyborem zakończenia', 'Quests with branching endings') + '</h3><p>' + L3('Вікторини, пари й речення зі слів. А в кінці арки твій вибір змінює історію.', 'Quizy, pary i układanie zdań. A na koniec łuku Twój wybór zmienia historię.', 'Quizzes, matching and sentence building. At the end of each arc, your choice changes the story.') + '</p></div></div>' +
          '<div class="v3-f c rv"><div class="demo v3-big" aria-hidden="true">' + wave([24, 54, 34, 76, 44, 92, 60, 30, 70, 40, 84, 26, 58, 36]) + '</div><div><h3>' + L3('Говориш із першого уроку', 'Mówisz od pierwszej lekcji', 'Speak from lesson one') + '</h3><p>' + L3('Повторюєш репліки вголос, а мікрофон перевіряє вимову.', 'Powtarzasz kwestie na głos, a mikrofon sprawdza wymowę.', 'Repeat the lines out loud while the microphone checks your pronunciation.') + '</p></div></div>' +
          '<div class="v3-f a rv"><div class="demo v3-days" aria-hidden="true">' + day.map(function (d, i) { return '<span' + (i < 5 ? ' class="on"' : '') + '>' + d + '</span>'; }).join('') + '</div><div><h3>' + L3('Звичка, а не зусилля', 'Nawyk, a nie wysiłek', 'A habit, not an effort') + '</h3><p>' + L3('Серія днів, повторення слів, рейтинг із друзями і сертифікат у кінці курсу.', 'Seria dni, powtórki słówek, ranking ze znajomymi i certyfikat na koniec kursu.', 'A daily streak, word reviews, a leaderboard with friends and a certificate at the end.') + '</p></div></div>' +
        '</div></div></div>' +

        '<section class="v3-sec" id="pricing3"><div class="rv" style="max-width:680px;display:grid;gap:12px"><h2 class="v3-h2">' + L3('Платиш один раз, доступ залишається', 'Płacisz raz, dostęp zostaje', 'Pay once, keep access') + '</h2><p style="color:var(--muted);font-size:19px">' + L3('Без підписки й обмежень у часі.', 'Bez subskrypcji i limitu czasu.', 'No subscription and no time limit.') + '</p></div>' +
          '<div class="v3-prices"><div class="v3-p rv"><h3>' + L3('Один курс', 'Jeden kurs', 'One course') + '</h3><div class="amt">' + esc(from) + '</div><p style="color:var(--muted)">' + L3('Уроки одного фільму чи сезону, фінальний іспит і сертифікат.', 'Lekcje jednego filmu lub sezonu, egzamin końcowy i certyfikat.', 'Lessons for one film or season, a final exam and a certificate.') + '</p><a class="v3-btn v3-dark" href="#courses3">' + L3('Обрати курс', 'Wybierz kurs', 'Choose a course') + '</a></div>' +
          '<div class="v3-p hot rv"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px"><h3>' + L3('Усі курси', 'Wszystkie kursy', 'Every course') + '</h3><span class="v3-tag">' + L3('Найвигідніше', 'Najkorzystniej', 'Best value') + '</span></div><div class="amt">' + esc(bundle) + '</div><p>' + L3('Усі курси трьома мовами і кожен новий курс, який вийде пізніше.', 'Wszystkie kursy w trzech językach i każdy nowy kurs w przyszłości.', 'Every course in three languages, plus every new one we release.') + '</p><button class="v3-btn v3-main" type="button" data-buy-bundle>' + L3('Купити пакет', 'Kup pakiet', 'Buy the bundle') + '</button></div></div>' +
          '<p class="v3-pay">' + L3('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + ' · <a href="#/gift">' + L3('подарувати', 'podaruj', 'gift it') + '</a> · <a href="#/buy">' + L3('є ключ?', 'masz klucz?', 'have a key?') + '</a></p></section>' +

        '<div class="full v3-white"><div class="in v3-sec v3-faq"><h2 class="v3-h2 rv">' + L3('Часті питання', 'Częste pytania', 'FAQ') + '</h2><div class="rv">' + faqHtml() + '</div></div>' +
          '<div class="in"><div class="v3-final rv"><div><h2 class="v3-h2">' + L3('Перший урок займе 5 хвилин', 'Pierwsza lekcja zajmie 5 minut', 'Your first lesson takes five minutes') + '</h2><p>' + L3('Без реєстрації. Спробуй і вирішуй.', 'Bez rejestracji. Spróbuj i zdecyduj.', 'No sign-up. Try it, then decide.') + '</p><a class="v3-btn v3-main" href="#/trial">' + L3('Почати безкоштовно', 'Zacznij za darmo', 'Start for free') + '</a></div>' +
          '<div class="ims" aria-hidden="true">' + [2, 3, 4].map(function (i) { var c = pick(i); return c ? img(c) : ''; }).join('') + '</div></div></div></div>' +
        '</div>';

      fillContinue();
      $app.querySelectorAll('[data-v3demo]').forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.v3demo;
          $app.querySelectorAll('[data-v3demo]').forEach(function (x, j) { x.disabled = true; if (j === 1) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
          document.getElementById('v3blank').textContent = 'were';
          document.getElementById('v3fb').textContent = i === 1 ? demo.ok : demo.no;
        };
      });
      $app.querySelectorAll('[data-v3lv]').forEach(function (b) {
        b.onclick = function () {
          LV = b.dataset.v3lv;
          $app.querySelectorAll('[data-v3lv]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          var g = document.getElementById('v3grid'); g.innerHTML = cardsHtml(courses, bundle);
          g.querySelectorAll('.rv').forEach(function (e) { e.classList.add('seen'); });
        };
      });
      $app.querySelectorAll('a[href="#courses3"],a[href="#pricing3"]').forEach(function (a) {
        a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({behavior: 'smooth'}); };
      });
      reveal($app);
    });
  }
  var _viewHomeV3prev = viewHome;
  viewHome = function () { return SKIN3 ? viewHomeV3() : _viewHomeV3prev(); };
})();

/* =====================  FX: animacje, tryb skupienia, skróty, fiszki, PWA (2026-11-07)  ===================== */
var FX_RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var FX_AC = null;
function fxSound(kind) {
  if (lsGet('ml_snd_off', false)) return;
  try {
    FX_AC = FX_AC || new (window.AudioContext || window.webkitAudioContext)();
    var notes = kind === 'ok' ? [660, 880] : kind === 'win' ? [523, 659, 784, 1047] : [220, 180];
    notes.forEach(function (f, i) {
      var o = FX_AC.createOscillator(), g = FX_AC.createGain(), t0 = FX_AC.currentTime + i * 0.09;
      o.type = kind === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(kind === 'bad' ? 0.05 : 0.07, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g); g.connect(FX_AC.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  } catch (e) {}
}
function fxSparks(el, n, spread) {
  if (FX_RM || !el) return; var r = el.getBoundingClientRect(); if (!r.width) return;
  var cols = ['#FF5B40', '#FFB03C', '#3CC796', '#8F6BFF', '#4FC3F7'];
  for (var i = 0; i < (n || 14); i++) {
    var s = document.createElement('i'); s.className = 'fx-spark';
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
    var a = Math.random() * Math.PI * 2, d = (spread || 50) * (0.5 + Math.random());
    s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d - (spread || 50) * 0.3) + 'px');
    s.style.background = cols[i % cols.length]; document.body.appendChild(s);
    setTimeout(function (x) { x.remove(); }.bind(null, s), 900);
  }
}
function fxConfetti() {
  if (FX_RM) return; var cols = ['#FF5B40', '#FFB03C', '#3CC796', '#8F6BFF', '#4FC3F7', '#FFFFFF'];
  for (var i = 0; i < 90; i++) {
    var s = document.createElement('i'); s.className = 'fx-conf';
    s.style.left = (Math.random() * 100) + 'vw'; s.style.background = cols[i % cols.length];
    s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    s.style.animationDelay = (Math.random() * 0.5) + 's'; s.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
    document.body.appendChild(s); setTimeout(function (x) { x.remove(); }.bind(null, s), 3800);
  }
}
/* «Аркада» в уроці: комбо, улюбленець реагує на відповіді, зірки на фініші */
var ARC_COMBO = 0, ARC_BEST = 0;
window.addEventListener('hashchange', function () { ARC_COMBO = 0; ARC_BEST = 0; });
function arcPetEl() {
  var el = document.getElementById('arcLPet'); if (el && document.body.contains(el)) return el;
  ARC_COMBO = 0; ARC_BEST = 0;
  var c = window.ECO_LASTC, E = c && typeof ecoOf === 'function' ? ecoOf(c) : null;
  el = document.createElement('div'); el.id = 'arcLPet'; el.className = 'arc-lpet';
  el.innerHTML = '<div class="arc-lpet-b"></div><div class="arc-combo" aria-live="polite"></div>';
  el.dataset.sp = E && E.pet && E.pet.sp ? E.pet.sp : '';
  arcPetDraw(el, 'happy'); (document.getElementById('app') || document.body).appendChild(el); barDock(); return el;
}
function arcPetDraw(el, mood) { var b = el.querySelector('.arc-lpet-b'); b.innerHTML = el.dataset.sp && window.MLPET ? MLPET.svg(el.dataset.sp, 2, mood, null) : '<span>🎬</span>'; }
function arcHit(ok) {
  var el = arcPetEl(), cb = el.querySelector('.arc-combo');
  ARC_COMBO = ok ? ARC_COMBO + 1 : 0; ARC_BEST = Math.max(ARC_BEST, ARC_COMBO);
  arcPetDraw(el, ok ? 'happy' : 'sad');
  el.classList.remove('jump', 'oops'); void el.offsetWidth; el.classList.add(ok ? 'jump' : 'oops');
  if (ARC_COMBO >= 2) { cb.textContent = '🔥 ×' + ARC_COMBO; cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop', 'on'); }
  else cb.classList.remove('on');
}
function arcStars(card, pct) {
  var n = pct >= 95 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0, box = document.createElement('div'); box.className = 'arc-stars';
  for (var i = 0; i < 3; i++) box.innerHTML += '<i class="' + (i < n ? 'on' : '') + '" style="--sd:' + (0.25 + i * 0.22) + 's">★</i>';
  if (ARC_BEST >= 3) box.innerHTML += '<div class="arc-best">🔥 ' + L3x('Найкраще комбо', 'Najlepsze combo', 'Best combo') + ': ×' + ARC_BEST + '</div>';
  var big = card.querySelector('.tres .big'); if (big) big.insertAdjacentElement('beforebegin', box); else card.prepend(box);
  var p = document.getElementById('arcLPet'); if (p) { arcPetDraw(p, n >= 2 ? 'happy' : 'sleepy'); p.classList.add('win'); }
}
/* wywoływane z done() w odtwarzaczu lekcji */
function fxDone(ok, card) {
  if (document.documentElement.hasAttribute('data-arc')) try { arcHit(ok); } catch (e) {}
  fxSound(ok ? 'ok' : 'bad');
  if (ok) { var t = card.querySelector('.topt.right,.dr-o.right,.ochip-line.good,.oline.good') || card.querySelector('#tfb'); fxSparks(t, 16, 60); }
  else if (!FX_RM) { card.classList.remove('fx-shake'); void card.offsetWidth; card.classList.add('fx-shake'); setTimeout(function () { card.classList.remove('fx-shake'); }, 500); }
}
/* klik w odpowiedź w ćwiczeniach z kilkoma pytaniami (drill) też daje dźwięk i iskry */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.dr-o'); if (!b) return;
  setTimeout(function () { if (b.classList.contains('right')) { fxSound('ok'); fxSparks(b, 10, 40); } else if (b.classList.contains('wrong')) fxSound('bad'); }, 20);
}, true);

/* animowany licznik + konfetti + nowe słowa na ekranie wyniku */
function fxCount(el, to, suffix) {
  if (!el) return; if (FX_RM) { el.textContent = to + (suffix || ''); return; }
  var t0 = null, dur = 900; function st(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e) + (suffix || ''); if (k < 1) requestAnimationFrame(st); }
  requestAnimationFrame(st);
}
function fxFinish(card, sc, scored, pct, lesson) {
  if (document.documentElement.hasAttribute('data-arc')) try { arcStars(card, pct); } catch (e) {}
  var big = card.querySelector('.tres .big'); if (big) { big.innerHTML = '<span class="fx-n">0</span> / ' + scored; fxCount(big.querySelector('.fx-n'), sc); }
  var bar = document.createElement('div'); bar.className = 'fx-resbar'; bar.innerHTML = '<i style="--p:' + pct + '%"></i>';
  if (big) big.insertAdjacentElement('afterend', bar);
  if (pct >= 70) { fxSound('win'); setTimeout(fxConfetti, 250); }
  try {
    var ws = wordsOf([lesson]).filter(function (w) { return w.m; }).slice(0, 12);
    if (ws.length) {
      var box = document.createElement('div'); box.className = 'fx-words';
      box.innerHTML = '<div class="eyebrow">' + L3('Нові слова з уроку', 'Nowe słowa z lekcji', 'New words from this lesson') + '</div><div class="fx-wl">' + ws.map(function (w) { return '<span class="fx-w"><b>' + esc(w.w) + '</b> <small>' + esc(w.m) + '</small></span>'; }).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="fxAddW">🧠 ' + L3('Додати всі до повторення', 'Dodaj wszystkie do powtórek', 'Add all to review') + '</button>';
      var ex = card.querySelector('#tresExtra'); (ex || card.querySelector('.tres')).appendChild(box);
      box.querySelector('#fxAddW').onclick = function () { var b = this; ws.forEach(function (w) { srsSave({word:w.w, meaning:w.m, step:0, due:todayStr()}); }); b.disabled = true; b.textContent = '✓ ' + L3('Додано', 'Dodano', 'Added') + ' (' + ws.length + ')'; };
    }
  } catch (e) {}
  try { shareLesson(card, pct, lesson); } catch (e) {}
  setTimeout(fxStreakChip, 600);
}

/* seria dni 🔥 w menu */
function fxStreak() {
  var a = lsGet('ml_act', {}), n = 0, off = a[todayStr()] ? 0 : -1;
  while (a[todayStr(off - n)]) n++; return {n:n, today:!!a[todayStr()]};
}
function fxStreakChip() {
  var c = document.getElementById('fxStreak'); if (!c) return; var s = fxStreak(), old = +c.dataset.n || 0;
  c.dataset.n = s.n; c.querySelector('b').textContent = s.n; c.classList.toggle('off', !s.today);
  if (s.n > old && old >= 0 && c.dataset.ready) { c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
  c.dataset.ready = '1';
}

/* lżejsze menu: jedna linia, reszta pod avatarem */
var _renderNavFx = renderNav;
renderNav = function () {
  _renderNavFx();
  var nu = document.getElementById('navuser'); if (!nu) return;
  var chip = nu.querySelector('.userchip'); nu.classList.add('nu-fx');
  var st = fxStreak();
  var sHtml = '<a class="fx-streak' + (st.today ? '' : ' off') + '" id="fxStreak" href="#/cabinet" data-n="' + st.n + '" title="' + esc(L3('Днів поспіль', 'Dni z rzędu', 'Day streak')) + '"><span>🔥</span><b>' + st.n + '</b></a>';
  var dd = document.createElement('div'); dd.className = 'nu-dd'; dd.hidden = true;
  [].slice.call(nu.children).forEach(function (k) { if (k !== chip) dd.appendChild(k); });
  var snd = document.createElement('button'); snd.type = 'button'; snd.className = 'tgl'; snd.id = 'fxSnd';
  var sndTxt = function () { snd.textContent = (lsGet('ml_snd_off', false) ? '🔇 ' : '🔊 ') + L3('Звуки', 'Dźwięki', 'Sounds') + ': ' + (lsGet('ml_snd_off', false) ? L3('вимк.', 'wył.', 'off') : L3('увімк.', 'wł.', 'on')); };
  sndTxt(); snd.onclick = function (e) { e.stopPropagation(); lsSet('ml_snd_off', !lsGet('ml_snd_off', false)); sndTxt(); if (!lsGet('ml_snd_off', false)) fxSound('ok'); };
  dd.appendChild(snd);
  if (!chip) { /* gość: język i motyw zostają widoczne, ale w jednej linii */ [].slice.call(dd.children).forEach(function (k) { if (k !== snd) nu.appendChild(k); }); return; }
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'nu-btn'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = chip.innerHTML + '<span class="nu-car">▾</span>';
  var cab = document.createElement('a'); cab.href = '#/cabinet'; cab.className = 'nu-link'; cab.textContent = '👤 ' + L3('Кабінет', 'Konto', 'Account');
  dd.insertBefore(cab, dd.firstChild);
  nu.innerHTML = sHtml; nu.appendChild(btn); nu.appendChild(dd);
  if (document.documentElement.hasAttribute('data-ek')) { btn.innerHTML = '<span>' + esc(String(USER.name || USER.email || '').split(/[\s@]/)[0]) + '</span>'; btn.onclick = function (e) { e.stopPropagation(); document.getElementById('mMore').click(); }; fxStreakChip(); return; }
  btn.onclick = function (e) { e.stopPropagation(); dd.hidden = !dd.hidden; btn.setAttribute('aria-expanded', String(!dd.hidden)); };
  dd.addEventListener('click', function (e) { if (e.target.closest('a,#logoutBtn')) dd.hidden = true; });
  fxStreakChip();
};
document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var dd = document.querySelector('.nu-dd'); if (dd && !dd.hidden) { dd.hidden = true; var b = document.querySelector('.nu-btn'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } });
document.addEventListener('click', function (e) { var dd = document.querySelector('.nu-dd'); if (dd && !dd.hidden && !e.target.closest('.nu-dd,.nu-btn')) { dd.hidden = true; var b = document.querySelector('.nu-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } });

/* tryb skupienia w lekcji + kolory kursów */
var FX_COURSE = {'cars':'#E63B2E', 'zootopia':'#2FA36B', 'home-alone':'#C8312F', 'friends':'#7B4FD6', 'harry-potter':'#B8862B', 'himym':'#2F7BD6', 'vampire-diaries':'#B0203A', 'game-of-thrones':'#8A9BA8', 'got':'#8A9BA8'};
function fxCourse(c) {
  var col = null; if (c && c.slug) { var sl = String(c.slug); Object.keys(FX_COURSE).forEach(function (k) { if (!col && (sl === k || sl.indexOf(k + '-') === 0)) col = FX_COURSE[k]; }); }
  var r = document.documentElement; if (col) { r.style.setProperty('--fx-course', col); r.setAttribute('data-course', c.slug); } else { r.style.removeProperty('--fx-course'); r.removeAttribute('data-course'); }
}
function fxRoute() {
  var h = location.hash, r = document.documentElement, les = /^#\/lesson\//.test(h);
  applyTheme(); r.classList.toggle('fx-focus', les); r.classList.toggle('fx-side', les && window.innerWidth > 900 && lsGet('ml_fx_side', '1') !== '0');
  if (!les && !/^#\/course\//.test(h)) fxCourse(null);
  var n = document.querySelector('nav.top'); if (n) n.classList.remove('nav-peek');
}
window.addEventListener('hashchange', fxRoute); fxRoute();
document.addEventListener('mousemove', function (e) {
  if (!document.documentElement.classList.contains('fx-focus')) return; var n = document.querySelector('nav.top'); if (!n) return;
  if (e.clientY < 28) n.classList.add('nav-peek'); else if (e.clientY > n.offsetHeight + 40 && !n.querySelector('.nu-dd:not([hidden])')) n.classList.remove('nav-peek');
}, {passive:true});

/* ulepszenia wewnątrz #app: pasek skupienia, mikrofon, 🔊 kwestii, cyfry skrótów, przycisk fiszek */
var FX_LANG = {uk:'uk-UA', pl:'pl-PL', en:'en-GB'};
function fxSay(txt) {
  try { if (!window.speechSynthesis) return toast(L3('Браузер не підтримує озвучення', 'Przeglądarka nie obsługuje czytania na głos', 'Your browser cannot read aloud'), 'info');
    speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(String(txt).replace(/_{2,}|…/g, ' … ')); u.lang = FX_LANG[TARGET] || 'en-GB'; u.rate = 0.92;
    var v = speechSynthesis.getVoices().filter(function (x) { return x.lang && x.lang.replace('_', '-').indexOf(u.lang.slice(0, 2)) === 0; })[0]; if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
}
function fxEnhance() {
  var app = document.getElementById('app'); if (!app) return;
  if (document.documentElement.classList.contains('fx-focus')) {
    var pl = document.getElementById('player'), bar = document.getElementById('fxFocusBar');
    if (pl && !bar) {
      var back = app.querySelector('.sec-head a[href^="#/course/"]');
      bar = document.createElement('div'); bar.id = 'fxFocusBar'; bar.className = 'fx-fbar';
      bar.innerHTML = '<a class="fx-x" href="' + (back ? back.getAttribute('href') : '#/') + '" aria-label="' + esc(L3('Вийти з уроку', 'Wyjdź z lekcji', 'Leave the lesson')) + '">✕</a><div class="fx-fprog"><i></i></div><button type="button" class="fx-side-b" id="fxSideB" aria-label="' + esc(L3('Завдання', 'Zadania', 'Tasks')) + '"><span aria-hidden="true">☰</span> <span>' + L3('Завдання', 'Zadania', 'Tasks') + '</span></button>';
      pl.parentNode.insertBefore(bar, pl.parentNode.firstChild);
      barDock(); bar.querySelector('#fxSideB').onclick = function () { var on = document.documentElement.classList.toggle('fx-side'); if (window.innerWidth > 900) lsSet('ml_fx_side', on ? '1' : '0'); };
    }
    if (bar) { var steps = app.querySelectorAll('.tside .tstep'), done = app.querySelectorAll('.tside .tstep.ok,.tside .tstep.bad').length; var fi = bar.querySelector('.fx-fprog i'); if (fi && steps.length) fi.style.width = Math.round(done / steps.length * 100) + '%'; }
  }
  var mic = document.getElementById('micBtn'); if (mic) mic.classList.toggle('fx-rec', /^🔴/.test(mic.textContent || ''));
  app.querySelectorAll('.dr-q:not([data-fx]),.q-line:not([data-fx])').forEach(function (q) {
    q.setAttribute('data-fx', '1'); var b = document.createElement('button'); b.type = 'button'; b.className = 'fx-say'; b.textContent = '🔊';
    b.setAttribute('aria-label', L3('Прослухати', 'Odsłuchaj', 'Listen'));
    b.onclick = function (e) { e.stopPropagation(); var c = q.cloneNode(true); [].slice.call(c.querySelectorAll('.fx-say,.dr-n')).forEach(function (x) { x.remove(); }); fxSay(c.textContent); };
    q.appendChild(b);
  });
  var grp = fxKeyGroup(); app.querySelectorAll('[data-fxk]').forEach(function (x) { if (!grp || grp.indexOf(x) < 0) x.removeAttribute('data-fxk'); });
  if (grp) grp.forEach(function (x, i) { if (i < 9) x.setAttribute('data-fxk', i + 1); });
  if (/^#\/(review|words)/.test(location.hash) && !document.getElementById('fxFcBtn')) {
    var head = app.querySelector('.page h1, .page h2'); if (head) {
      var fb = document.createElement('button'); fb.type = 'button'; fb.id = 'fxFcBtn'; fb.className = 'btn btn-ghost btn-sm fx-fcbtn'; fb.textContent = '🃏 ' + L3('Флеш-картки', 'Fiszki', 'Flashcards');
      fb.onclick = fxFlashcards; head.insertAdjacentElement('afterend', fb);
    }
  }
}
var FX_T = null;
try { new MutationObserver(function () { if (FX_T) return; FX_T = requestAnimationFrame(function () { FX_T = null; fxEnhance(); }); }).observe(document.getElementById('app'), {childList:true, subtree:true, characterData:true}); } catch (e) {}

/* skróty klawiszowe: 1–9 odpowiedź, Enter dalej/sprawdź, T tłumacz słów */
function fxKeyGroup() {
  var card = document.getElementById('tcard'); if (!card) return null;
  var it = [].slice.call(card.querySelectorAll('.dr-it')).filter(function (x) { return !x.classList.contains('ok') && !x.classList.contains('bad') && x.querySelector('.dr-o:not(:disabled)'); })[0];
  var list = it ? it.querySelectorAll('.dr-o:not(:disabled)') : card.querySelectorAll('.topt:not(:disabled),[data-oi]:not(:disabled)');
  return list.length ? [].slice.call(list) : null;
}
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return; var tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
  var card = document.getElementById('tcard'); if (!card || document.getElementById('mBox')) return;
  if (!typing && /^[1-9]$/.test(e.key)) { var g = fxKeyGroup(), b = g && g[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } return; }
  if (!typing && (e.key === 't' || e.key === 'T')) { var w = document.getElementById('wtToggle'); if (w) { e.preventDefault(); w.click(); } return; }
  if (e.key === 'Enter' && !(typing && tg.tagName === 'TEXTAREA')) {
    var nx = card.querySelector('#tnext:not([hidden])'); if (nx && document.activeElement !== nx) { e.preventDefault(); nx.click(); return; }
    if (!typing) { var ck = card.querySelector('#tcheck:not(:disabled),#tsubmit:not(:disabled),#tstart'); if (ck) { e.preventDefault(); ck.click(); } }
  }
});

/* fiszki 3D ze słów z ukończonych lekcji */
function fxFlashcards() {
  var w = mbox('<div class="fx-fc"><p class="muted">…</p></div>');
  srsPool().then(function (ws) {
    ws = shuffle(ws.slice()).slice(0, 30); var box = w.querySelector('.fx-fc'), i = 0, known = 0;
    if (!ws.length) { box.innerHTML = '<p>' + L3('Пройди хоча б один урок, щоб з’явилися картки.', 'Ukończ choć jedną lekcję, żeby pojawiły się fiszki.', 'Finish at least one lesson to get flashcards.') + '</p>'; return; }
    function draw() {
      if (i >= ws.length) { box.innerHTML = '<h3>🎉 ' + L3('Готово!', 'Gotowe!', 'Done!') + '</h3><p>' + L3('Знаю: ', 'Znam: ', 'Known: ') + known + ' / ' + ws.length + '</p>'; if (known === ws.length) fxConfetti(); return; }
      var c = ws[i];
      box.innerHTML = '<div class="fx-fc-top"><span class="muted small">' + (i + 1) + ' / ' + ws.length + '</span></div><button type="button" class="fx-card" id="fxCard"><span class="fx-in"><span class="fx-f"><b>' + esc(c.w) + '</b><small>' + L3('натисни, щоб перевернути', 'kliknij, żeby obrócić', 'tap to flip') + '</small></span><span class="fx-b"><b>' + esc(c.m) + '</b></span></span></button>' +
        '<div class="row fx-fc-btns"><button type="button" class="btn btn-ghost btn-sm" id="fxNo">↺ ' + L3('Ще вчу', 'Jeszcze się uczę', 'Still learning') + '</button><button type="button" class="btn btn-red btn-sm" id="fxYes">✓ ' + L3('Знаю', 'Znam', 'I know it') + '</button></div>';
      var cd = box.querySelector('#fxCard'); cd.onclick = function () { cd.classList.toggle('on'); };
      box.querySelector('#fxYes').onclick = function () { known++; fxSound('ok'); i++; draw(); };
      box.querySelector('#fxNo').onclick = function () { srsSave({word:c.w, meaning:c.m, step:0, due:todayStr()}); i++; draw(); };
    }
    draw();
  }).catch(function () { w.querySelector('.fx-fc').innerHTML = '<p>' + L3('Не вдалося завантажити слова.', 'Nie udało się wczytać słów.', 'Could not load words.') + '</p>'; });
}

/* PWA */
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });

/* =====================  UX 2026-11-11: pasek ładowania, pojawianie się kart, tilt, paleta Ctrl+K, wygodna lekcja  ===================== */
(function () {
  var root = document.documentElement, fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* pasek ładowania: pokazuje się dopiero, gdy strona wczytuje się dłużej niż 140 ms */
  var bar = document.createElement('div'); bar.id = 'uxBar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  var barT = null, barMax = null, barOn = false;
  function barDone() { clearTimeout(barT); clearTimeout(barMax); if (!barOn) return; barOn = false; bar.className = 'end'; bar.style.width = '100%'; setTimeout(function () { if (!barOn) { bar.className = ''; bar.style.width = '0'; } }, 480); }
  window.addEventListener('hashchange', function () {
    clearTimeout(barT); clearTimeout(barMax);
    barT = setTimeout(function () { if ($app.classList.contains('pg-in')) return; barOn = true; bar.className = ''; bar.style.width = '0'; void bar.offsetWidth; bar.className = 'on'; bar.style.width = '78%'; }, 140);
    barMax = setTimeout(barDone, 9000);
  });

  /* pojawianie się kart (katalog, lista lekcji, cennik) */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { show(x.target, 0); io.unobserve(x.target); } }); }, {rootMargin:'0px 0px -6% 0px'}) : null;
  function show(el, d) { el.style.setProperty('--d', d + 'ms'); el.classList.add('ux-on'); setTimeout(function () { el.classList.remove('ux-rv', 'ux-on'); el.style.removeProperty('--d'); }, 700 + d); }
  function reveal() {
    if (root.classList.contains('fx-focus')) return;
    var els = $app.querySelectorAll('.film:not([data-ux]),.lessons li:not([data-ux]),.v2-plan:not([data-ux]),.plan:not([data-ux]),.ttype:not([data-ux])'), n = 0, vh = window.innerHeight;
    Array.prototype.forEach.call(els, function (el) {
      el.setAttribute('data-ux', '1'); el.classList.add('ux-rv');
      if (!io || el.getBoundingClientRect().top < vh) { var d = Math.min(n++, 9) * 45; setTimeout(function () { show(el, d); }, 20); } else io.observe(el);
    });
  }

  /* lekcja na telefonie: po odpowiedzi komentarz sam wjeżdża w pole widzenia */
  var fbSeen = '';
  function feedback() {
    var f = document.getElementById('tfb'), txt = f ? f.textContent.trim() : '';
    if (txt && txt !== fbSeen && window.innerWidth <= 760 && f.scrollIntoView) { try { f.scrollIntoView({block:'nearest', behavior:'smooth'}); } catch (e) {} }
    fbSeen = txt;
  }
  var moT = null;
  new MutationObserver(function () {
    if ($app.classList.contains('pg-in')) barDone();
    clearTimeout(moT); moT = setTimeout(function () { reveal(); feedback(); }, 40);
  }).observe($app, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});

  /* plakaty reagują na kursor (tylko komputer) */
  if (fine) {
    var tilted = null;
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.film,.v3-c:not(.all)'), el = c ? (c.classList.contains('film') ? c.querySelector('.poster') : c) : null;
      if (tilted && tilted !== el) { tilted.classList.remove('ux-tilt'); tilted = null; }
      if (!el) return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
      el.style.setProperty('--gx', (x * 100).toFixed(0) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(0) + '%');
      el.classList.add('ux-tilt'); tilted = el;
    }, {passive:true});
    document.addEventListener('pointerleave', function () { if (tilted) { tilted.classList.remove('ux-tilt'); tilted = null; } });
  }

  /* najechanie lub dotknięcie linku kursu / lekcji zaczyna pobieranie wcześniej — strona otwiera się od razu */
  var pfT = null, pfDone = {};
  function prefetch(a) {
    var m = (a.getAttribute('href') || '').split('/'), k = m[1] + m[2]; if (!m[2] || pfDone[k]) return; pfDone[k] = 1;
    try { (m[1] === 'course' ? API.listLessonsIdx(m[2]) : API.getLesson(m[2])).catch(function () {}); } catch (e) {}
  }
  var pfSel = 'a[href^="#/course/"],a[href^="#/lesson/"]';
  document.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest(pfSel); if (!a) return; clearTimeout(pfT); pfT = setTimeout(function () { prefetch(a); }, 90); }, {passive:true});
  document.addEventListener('touchstart', function (e) { var a = e.target.closest && e.target.closest(pfSel); if (a) prefetch(a); }, {passive:true});

  /* nagłówek na telefonie: znika przy przewijaniu w dół, wraca przy przewijaniu w górę */
  var lastY = 0;
  window.addEventListener('scroll', function () { var y = window.scrollY; if (Math.abs(y - lastY) < 10) return; root.classList.toggle('ux-nav-hide', y > lastY && y > 140); lastY = y; }, {passive:true});
  window.addEventListener('hashchange', function () { root.classList.remove('ux-nav-hide'); lastY = 0; });

  /* paleta poleceń: Ctrl+K lub „/” — szybkie przejście do kursu, strony albo ustawienia */
  var I = {page:'<path d="M5 12h14M13 6l6 6-6 6"/>', course:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9v6l5-3z"/>', act:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'};
  function ico(k) { return '<span class="ux-pi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg></span>'; }
  function palette() {
    if (document.getElementById('uxPal')) return;
    var pages = [['#/', L3('Головна', 'Strona główna', 'Home')], ['#/catalog', L3('Каталог курсів', 'Katalog kursów', 'Course catalogue')], ['#/trial', L3('Пробний урок', 'Lekcja próbna', 'Trial lesson')], ['#/test', L3('Тест рівня', 'Test poziomu', 'Level test')], ['#/guide', L3('Посібник з граматики', 'Poradnik gramatyczny', 'Grammar guide')], ['#/pricing', L3('Тарифи', 'Cennik', 'Pricing')]];
    if (USER) pages = pages.concat([['#/cabinet', L3('Кабінет і прогрес', 'Konto i postęp', 'Account & progress')], ['#/words', L3('Мій словник', 'Mój słownik', 'My words')], ['#/review', L3('Повторення слів', 'Powtórka słów', 'Word review')], ['#/chats', L3('Чати з героями', 'Czaty z bohaterami', 'Chats with characters')], ['#/achievements', L3('Нагороди й сертифікати', 'Nagrody i certyfikaty', 'Awards & certificates')], ['#/top', L3('Рейтинг тижня', 'Ranking tygodnia', 'Weekly leaderboard')], ['#/support', L3('Допомога', 'Pomoc', 'Help')]]);
    else pages = pages.concat([['#/login', L3('Увійти', 'Zaloguj się', 'Log in')], ['#/register', L3('Реєстрація', 'Rejestracja', 'Sign up')]]);
    if (USER && (USER.role === 'admin' || tchKnown())) pages.push(['#/teacher', L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area')]);
    if (isAdm()) pages.push(['#/admin', L3('Адмін-панель', 'Panel admina', 'Admin panel')]);
    var items = pages.map(function (p) { return {k:'page', t:p[1], go:p[0], g:L3('Сторінки', 'Strony', 'Pages')}; });
    items.push({k:'act', t:THEME === 'dark' ? L3('Світла тема', 'Jasny motyw', 'Light theme') : L3('Темна тема', 'Ciemny motyw', 'Dark theme'), run:toggleTheme, g:L3('Дії', 'Akcje', 'Actions')});
    items.push({k:'act', t:L3('Змінити мови', 'Zmień języki', 'Change languages'), run:function () { langModal(false); }, g:L3('Дії', 'Akcje', 'Actions')});
    var w = document.createElement('div'); w.id = 'uxPal'; w.className = 'ux-palw';
    w.innerHTML = '<div class="ux-pal" role="dialog" aria-modal="true" aria-label="' + esc(L3('Пошук', 'Szukaj', 'Search')) + '"><div class="ux-pal-in"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/></svg><input type="text" id="uxPalQ" autocomplete="off" spellcheck="false" placeholder="' + esc(L3('Курс, сторінка або дія…', 'Kurs, strona albo akcja…', 'Course, page or action…')) + '"><kbd>Esc</kbd></div><div class="ux-pal-list" id="uxPalL" role="listbox"></div><div class="ux-pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> ' + L3('вибір', 'wybór', 'select') + '</span><span><kbd>Enter</kbd> ' + L3('відкрити', 'otwórz', 'open') + '</span></div></div>';
    document.body.appendChild(w);
    var q = w.querySelector('#uxPalQ'), list = w.querySelector('#uxPalL'), sel = 0, shown = [];
    function close() { w.remove(); }
    function pick(it) { close(); if (it.run) it.run(); else location.hash = it.go; }
    function draw() {
      var s = q.value.trim().toLowerCase(), lastG = null, html = '';
      shown = items.filter(function (it) { return !s || (it.t + ' ' + (it.x || '')).toLowerCase().indexOf(s) > -1; }).slice(0, 40);
      if (sel >= shown.length) sel = 0;
      shown.forEach(function (it, i) { if (it.g !== lastG) { html += '<div class="ux-pal-h">' + esc(it.g) + '</div>'; lastG = it.g; } html += '<button type="button" class="ux-pal-it' + (i === sel ? ' sel' : '') + '" data-i="' + i + '" role="option" aria-selected="' + (i === sel) + '">' + ico(it.k) + '<span>' + esc(it.t) + '</span>' + (it.x ? '<small>' + esc(it.x) + '</small>' : '') + '</button>'; });
      list.innerHTML = html || '<div class="ux-pal-empty">' + L3('Нічого не знайдено', 'Nic nie znaleziono', 'Nothing found') + '</div>';
      var cur = list.querySelector('.sel'); if (cur && cur.scrollIntoView) cur.scrollIntoView({block:'nearest'});
    }
    q.oninput = function () { sel = 0; draw(); };
    q.onkeydown = function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (shown[sel]) pick(shown[sel]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    };
    list.onclick = function (e) { var b = e.target.closest('.ux-pal-it'); if (b) pick(shown[+b.dataset.i]); };
    list.onmousemove = function (e) { var b = e.target.closest('.ux-pal-it'); if (b && +b.dataset.i !== sel) { sel = +b.dataset.i; Array.prototype.forEach.call(list.querySelectorAll('.ux-pal-it'), function (x, i) { x.classList.toggle('sel', +x.dataset.i === sel); }); } };
    w.onclick = function (e) { if (e.target === w) close(); };
    draw(); q.focus();
    API.listCourses(false).then(function (cs) {
      if (!document.getElementById('uxPal')) return;
      var g = L3('Курси', 'Kursy', 'Courses');
      items = cs.map(function (c) { return {k:'course', t:tr(c, 'title'), x:c.level || '', go:'#/course/' + c.id, g:g}; }).concat(items); sel = 0; draw();
    }).catch(function () {});
  }
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); palette(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !root.classList.contains('fx-focus')) { e.preventDefault(); palette(); }
  });
  var _rnUx = renderNav;
  renderNav = function () {
    _rnUx();
    var nu = document.getElementById('navuser'); if (!nu || document.getElementById('uxK')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'uxK'; b.className = 'ux-kbtn';
    b.title = L3('Пошук', 'Szukaj', 'Search') + ' (Ctrl+K)'; b.setAttribute('aria-label', L3('Пошук', 'Szukaj', 'Search'));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/></svg>';
    b.onclick = palette; nu.insertBefore(b, nu.firstChild);
  };
  window.uxPalette = palette;
})();

/* =====================  KINO 2026-11-11: ciemny kinowy interfejs szablonu 3 (start ucznia, kurs z łukami)  ===================== */
(function () {
  if (!window.isSkin3) return;
  var root = document.documentElement;
  function on() { return window.isSkin3(); }
  function sync() { root.classList.toggle('kino', on()); try { if (on() && !localStorage.getItem('ml_theme') && THEME !== 'dark') { THEME = 'dark'; applyTheme(); } } catch (e) {} }
  sync();
  var _suK = setUI; setUI = function (v) { _suK(v); sync(); };
  function pSrc(c) { if (!c) return ''; if (c.poster_url && /^https:\/\//.test(c.poster_url)) return cdnPoster(c.poster_url); return POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : ''; }
  function svg(d, sz) { return '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  /* następna lekcja: przerwana (ml_resume) albo pierwsza nieukończona z kursu ucznia */
  function nextLesson() {
    var r = null; try { r = JSON.parse(localStorage.getItem('ml_resume') || 'null'); } catch (e) {}
    var first = r && r.tg === TARGET && r.lid ? API.getLesson(r.lid).then(function (l) { if (!l || !lessonTasks(l)) return null; return API.getCourse(l.course_id).then(function (c) { return {l:l, c:c, idx:r.idx || 0, n:r.n || 0}; }); }).catch(function () { return null; }) : Promise.resolve(null);
    return first.then(function (x) {
      if (x) return x;
      return API.myEnrollments().then(function (cids) {
        if (!cids.length) return null;
        return Promise.all([API.listLessonsIdx(cids[0]), API.myProgress(), API.getCourse(cids[0])]).then(function (y) {
          var done = {}; y[1].forEach(function (p) { done[p.lesson_id] = 1; });
          var nx = y[0].filter(function (l) { var tk = lessonTasks(l); return !done[l.id] && tk && tk.length; })[0];
          return nx ? {l:nx, c:y[2], idx:0, n:0, doneN:y[0].filter(function (l) { return done[l.id]; }).length, total:y[0].length} : null;
        });
      }).catch(function () { return null; });
    });
  }

  function viewHomeKino() {
    return Promise.all([API.listCourses(false), API.myEnrollments().catch(function () { return []; }), nextLesson()]).then(function (r) {
      var courses = r[0], mine = r[1] || [], nx = r[2], name = (USER.name || '').split(' ')[0], h = new Date().getHours();
      var hello = h < 12 ? L3('Доброго ранку', 'Dzień dobry', 'Good morning') : h < 18 ? L3('Добрий день', 'Dzień dobry', 'Good afternoon') : L3('Добрий вечір', 'Dobry wieczór', 'Good evening');
      var date = new Date().toLocaleDateString(LANG === 'uk' ? 'uk-UA' : LANG === 'en' ? 'en-GB' : 'pl-PL', {weekday:'long', day:'numeric', month:'long'});
      var lv = lsGet('ml_level', null), fit = function (c) { return lv && String(c.level || '').indexOf(lv) > -1; };
      var sorted = courses.filter(function (c) { return c.lessons_count; }).sort(function (a, b) { return (mine.indexOf(b.id) > -1) - (mine.indexOf(a.id) > -1) || fit(b) - fit(a); });
      var hero, art;
      if (nx) {
        var pct = nx.idx && nx.n ? Math.round(nx.idx / nx.n * 100) : nx.total ? Math.round((nx.doneN || 0) / nx.total * 100) : 0; art = pSrc(nx.c);
        hero = '<a class="k-hero" href="#/lesson/' + esc(nx.l.id) + '">' + (art ? '<img src="' + esc(art) + '" alt="">' : '') + '<span class="k-hero-in"><span class="k-chip">' + (nx.idx ? L3('Продовжити', 'Kontynuuj', 'Continue') : L3('Наступний урок', 'Następna lekcja', 'Next lesson')) + (nx.c && nx.c.level ? ' · ' + esc(nx.c.level) : '') + '</span><span class="k-hero-t">' + esc(nx.c ? tr(nx.c, 'title') : '') + '</span><span class="k-hero-s">' + L3('Урок', 'Lekcja', 'Lesson') + ' ' + nx.l.num + ' · ' + esc(tr(nx.l, 'title')) + (nx.idx ? ' · ' + L3('завдання', 'zadanie', 'task') + ' ' + (nx.idx + 1) + ' / ' + nx.n : '') + '</span><span class="k-hero-row"><span class="k-play">' + PLAY + '<span>' + L3('Продовжити', 'Kontynuuj', 'Continue') + '</span></span><i class="k-bar"><i style="width:' + pct + '%"></i></i></span></span></a>';
      } else {
        var fc = sorted.filter(pSrc)[0]; art = pSrc(fc);
        hero = '<a class="k-hero" href="#/trial">' + (art ? '<img src="' + esc(art) + '" alt="">' : '') + '<span class="k-hero-in"><span class="k-chip">' + L3('Почни тут', 'Zacznij tutaj', 'Start here') + '</span><span class="k-hero-t">' + L3('Перший урок безкоштовний', 'Pierwsza lekcja jest darmowa', 'Your first lesson is free') + '</span><span class="k-hero-s">' + L3('5 хвилин. Спробуй і вирішуй.', '5 minut. Spróbuj i zdecyduj.', 'Five minutes. Try it, then decide.') + '</span><span class="k-hero-row"><span class="k-play">' + PLAY + '<span>' + L3('Почати', 'Zacznij', 'Start') + '</span></span></span></span></a>';
      }
      var q = function (href, d, label) { return '<a href="' + href + '">' + svg(d) + label + '</a>'; };
      $app.innerHTML = '<div class="page kino-home">' +
        '<header class="k-hello"><div><span class="k-date">' + esc(date) + '</span><h1>' + hello + (name ? ', ' + esc(name) : '') + '</h1></div></header>' +
        '<div class="k-bento">' + hero + '<div class="k-side">' +
          '<a class="k-tile" href="#/cabinet"><span class="k-lab">' + L3('Серія', 'Seria', 'Streak') + '</span><span class="k-big" id="kStreak">–<small>' + L3('днів', 'dni', 'days') + '</small></span><span class="k-week" id="kWeek" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></a>' +
          '<a class="k-tile" href="#/cabinet"><span class="k-lab">' + L3('Ціль на сьогодні', 'Cel na dziś', 'Today’s goal') + '</span><span class="k-goal-row" id="kGoal"><svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="29" fill="none" stroke="var(--line)" stroke-width="8"/></svg></span></a>' +
          '<a class="k-tile k-rev" href="#/review"><span class="k-ic">' + svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>', 20) + '</span><span><b id="kDue">' + L3('Повторення слів', 'Powtórka słów', 'Word review') + '</b><span>' + L3('картки зі слів із пройдених уроків', 'fiszki ze słów z ukończonych lekcji', 'flashcards from lessons you finished') + '</span></span><span class="k-go" aria-hidden="true">›</span></a>' +
        '</div></div>' +
        '<nav class="k-quick" aria-label="' + esc(L3('Швидкі посилання', 'Szybkie linki', 'Quick links')) + '">' +
          q('#/chats', '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', L3('Чати з героями', 'Czaty z bohaterami', 'Chats')) +
          q('#/words', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>', L3('Мій словник', 'Mój słownik', 'My words')) +
          q('#/guide', '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>', L3('Граматика', 'Gramatyka', 'Grammar')) +
          q('#/achievements', '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/>', L3('Нагороди', 'Osiągnięcia', 'Awards')) +
          q('#/top', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', L3('Рейтинг', 'Ranking', 'Leaderboard')) +
          (isAdm() ? q('#/admin', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', L3('Адмін-панель', 'Panel admina', 'Admin panel')) : '') +
        '</nav>' +
        '<section><div class="k-h"><h2>' + (mine.length ? L3('Твої курси та інші', 'Twoje kursy i pozostałe', 'Your courses and more') : lv ? L3('На твоєму рівні', 'Na twoim poziomie', 'At your level') : L3('Курси', 'Kursy', 'Courses')) + '</h2><a href="#/catalog">' + L3('Увесь каталог', 'Cały katalog', 'Full catalogue') + '</a></div><div class="k-row">' +
          sorted.map(function (c) { var a = pSrc(c); return '<a class="k-pc" href="#/course/' + esc(c.id) + '"><span class="k-im">' + (a ? '<img src="' + esc(a) + '" alt="" loading="lazy">' : esc(tr(c, 'title'))) + (mine.indexOf(c.id) > -1 ? '<span class="k-mine">' + L3('Мій курс', 'Mój kurs', 'My course') + '</span>' : '') + '</span><b>' + esc(tr(c, 'title')) + '</b><small>' + esc(c.level || '') + ' · ' + c.lessons_count + ' ' + L3('уроків', 'lekcji', 'lessons') + '</small></a>'; }).join('') +
        '</div></section></div>';

      /* kafelki dociągają dane po narysowaniu strony */
      loadActivity().then(function (a) {
        var st = document.getElementById('kStreak'); if (!st) return;
        st.firstChild.nodeValue = String(a.streak);
        var idx = (new Date().getDay() + 6) % 7, cells = document.querySelectorAll('#kWeek i');
        Array.prototype.forEach.call(cells, function (el, i) { var off = i - idx, act = off <= 0 && a.days[todayStr(off)]; el.className = act ? (off === 0 ? 'now' : 'on') : off === 0 ? 'wait' : ''; });
        var g = goalOf(), tl = a.today.l, trv = a.today.r, pct = Math.round(Math.min(1, (Math.min(tl, g.l) + Math.min(trv, g.r) / Math.max(g.r, 1) * Math.max(g.l, 1)) / (g.l * 2)) * 100), C = 2 * Math.PI * 29;
        document.getElementById('kGoal').innerHTML = '<svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label="' + pct + '%"><circle cx="36" cy="36" r="29" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="36" cy="36" r="29" fill="none" stroke="#FFC27A" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct / 100)).toFixed(1) + '" transform="rotate(-90 36 36)"/><text x="36" y="42" text-anchor="middle" fill="currentColor" font-weight="800" font-size="17">' + pct + '%</text></svg><span><span><b>' + Math.min(tl, g.l) + ' / ' + g.l + '</b> ' + L3('уроків', 'lekcji', 'lessons') + '</span><span><b>' + Math.min(trv, g.r) + ' / ' + g.r + '</b> ' + L3('слів', 'słów', 'words') + '</span></span>';
      }).catch(function () {});
      srsRows().then(function (rows) {
        var d = document.getElementById('kDue'); if (!d) return; var today = todayStr(), n = Object.keys(rows).filter(function (k) { return rows[k].due <= today; }).length;
        if (n) d.textContent = n + ' ' + L3('слів до повторення', 'słów do powtórki', 'words to review');
      }).catch(function () {});
    });
  }
  var _vhK = viewHome;
  viewHome = function () { return on() && USER ? viewHomeKino() : _vhK(); };

  /* strona kursu: postęp, łuki w zakładkach, przycisk „Kontynuuj” */
  function dropCta() { var o = document.getElementById('kCta'); if (o) o.remove(); }
  /* kurs z pamięci rysuje się, zanim ten listener się wykona — dlatego przycisk usuwamy tylko po wyjściu ze strony kursu */
  window.addEventListener('hashchange', function () { if (!/^#\/course\//.test(location.hash)) dropCta(); });
  function kinoCourse() {
    dropCta();
    var page = $app.querySelector('.page'), ul = $app.querySelector('.mcard ul.lessons'), head = $app.querySelector('.mhead-info'); if (!page || !head || !ul) return;
    page.classList.add('kino-course');
    var groups = [], g = null, items = [];
    Array.prototype.forEach.call(ul.children, function (el) {
      if (el.classList.contains('arc-h')) { g = {name:el.textContent.trim(), els:[el], items:[]}; groups.push(g); return; }
      var li = el.tagName === 'LI' ? el : el.querySelector('li'); if (!li) return;
      if (!g) { g = {name:'', els:[], items:[]}; groups.push(g); }
      var it = {el:el, li:li, link:el.tagName === 'A' ? el : null, done:li.classList.contains('done')}; g.els.push(el); g.items.push(it); items.push(it);
    });
    if (!items.length) return;
    if (groups.length === 1 && items.length > 12) { groups = []; items.forEach(function (it, i) { if (i % 6 === 0) groups.push({name:'', els:[], items:[]}); var gg = groups[groups.length - 1]; gg.els.push(it.el); gg.items.push(it); }); }
    var doneN = items.filter(function (x) { return x.done; }).length, next = items.filter(function (x) { return x.link && !x.done; })[0];
    var h2 = head.querySelector('h2');
    if (h2 && doneN) h2.insertAdjacentHTML('afterend', '<div class="k-prog"><i class="k-bar"><i style="width:' + Math.round(doneN / items.length * 100) + '%"></i></i><span>' + doneN + ' / ' + items.length + '</span></div>');
    if (next) {
      next.li.classList.add('k-cur');
      var num = parseInt((next.li.querySelector('.lnum') || {}).textContent, 10) || '', label = (doneN ? L3('Продовжити · урок', 'Kontynuuj · lekcja', 'Continue · lesson') : L3('Почати урок', 'Zacznij lekcję', 'Start lesson')) + ' ' + num, href = next.link.getAttribute('href');
      head.insertAdjacentHTML('beforeend', '<a class="k-cta-in" href="' + esc(href) + '">' + PLAY + esc(label) + '</a>');
      var b = document.createElement('a'); b.id = 'kCta'; b.href = href; b.innerHTML = PLAY + esc(label); document.body.appendChild(b);
    }
    if (groups.length > 1) {
      var cur = 0; groups.forEach(function (gg, i) { if (next && gg.items.indexOf(next) > -1) cur = i; });
      var tabs = document.createElement('div'); tabs.className = 'k-arcs'; tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = groups.map(function (gg, i) { var all = gg.items.length && gg.items.every(function (x) { return x.done; }); return '<button type="button" role="tab" data-g="' + i + '">' + (all ? '✓ ' : '') + esc(gg.name || (L3('Арка', 'Łuk', 'Arc') + ' ' + (i + 1))) + '</button>'; }).join('');
      ul.parentNode.insertBefore(tabs, ul);
      var showG = function (n) {
        groups.forEach(function (gg, i) { gg.els.forEach(function (el) { el.hidden = i !== n || el.classList.contains('arc-h'); el.style.display = el.hidden ? 'none' : ''; }); });
        Array.prototype.forEach.call(tabs.children, function (bt, i) { bt.setAttribute('aria-selected', String(i === n)); });
        
      };
      tabs.onclick = function (e) { var bt = e.target.closest('button'); if (bt) showG(+bt.dataset.g); };
      showG(cur);
    }
  }
  var _vcK = viewCourse;
  viewCourse = function (id) { return Promise.resolve(_vcK(id)).then(function () { if (on()) { try { kinoCourse(); } catch (e) {} } }); };
})();


/* =========================================================================
   DEMO v5 «Kinowa noc» (gałąź demo-nowy) — nowy interfejs od zera.
   Widoki: strona główna (gość), pulpit po zalogowaniu, katalog, strona kursu,
   nagłówek kabinetu. Animacje sterowane przewijaniem (sticky + progres).
   Lekcje, admin i płatności korzystają z istniejącej logiki.
   Wyłączenie: localStorage ml_v5 = "0" (albo przełącznik w stopce).
   ========================================================================= */
(function () {
  if (String(lsGet('ml_v5', '1')) === '0') { setTimeout(function () { var f = document.querySelector('footer'); if (!f) return; var a = document.createElement('a'); a.href = '#'; a.className = 'x-sw'; a.textContent = tx({uk:'Новий вигляд (демо)', pl:'Nowy wygląd (demo)', en:'New look (demo)'}); a.onclick = function (e) { e.preventDefault(); lsSet('ml_v5', '1'); location.reload(); }; f.appendChild(a); }, 1500); return; }
  var R = document.documentElement; R.setAttribute('data-v5', '1');
  /* дизайн «Аркада» поверх v5 (вимкнути: ml_arc = "0") */
  if (String(lsGet('ml_arc', '1')) !== '0') R.setAttribute('data-arc', '1');
  var L = function (u, p, e) { return tx({uk:u, pl:p, en:e}); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LVS = ['A1', 'A2', 'B1', 'B2', 'C1'];

  /* ---------- pomocnicze ---------- */
  function src(c) { if (!c) return ''; if (c.poster_url && /^https:\/\//.test(c.poster_url)) return cdnPoster(c.poster_url); return POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : ''; }
  /* легкі копії локальних постерів: 160 / 360 / 600 px */
  function small(s, w) { var m = /^assets\/posters\/([a-z0-9-]+)\.webp/.exec(s); return m ? '/assets/posters/s/' + m[1] + '-' + w + '.webp' : s; }
  function imgOf(s, eager, sizes) { var sm = small(s, 360) !== s; return '<img src="' + esc(small(s, 360)) + '"' + (sm ? ' srcset="' + small(s, 360) + ' 360w,' + small(s, 600) + ' 600w" sizes="' + (sizes || '(max-width:700px) 46vw, 260px') + '"' : '') + ' alt="" width="600" height="800" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">'; }
  function pst(c, cls) { var s = src(c); return '<div class="x-pst ' + (cls || '') + '">' + (s ? imgOf(s) : '<span>' + esc(tr(c, 'title')) + '</span>') + '</div>'; }
  var SV = function (d, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 20) + '" height="' + (w || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    play:SV('<path d="M7 5v14l11-7z" fill="currentColor"/>'), arrow:SV('<path d="M5 12h14M13 6l6 6-6 6"/>'), check:SV('<path d="M5 12l5 5 9-10"/>'),
    lock:SV('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'), mic:SV('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    fire:SV('<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-4 3 1-3 0-6-3-9 0 4-4 6-4 11 0 5 3 9 7 9z"/>'), book:SV('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'),
    chat:SV('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'), brain:SV('<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>'),
    target:SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'), star:SV('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    search:SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'), film:SV('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>'),
    gear:SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')
  };
  function ring(pct, size, stroke, label) { var r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(1, pct))); return '<svg class="x-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(label || Math.round(pct * 100) + '%') + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--x-line)" stroke-width="' + stroke + '"/><circle class="x-ring-v" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="url(#xg)" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-off="' + off + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/><defs><linearGradient id="xg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--x-ac)"/><stop offset="1" stop-color="var(--x-ac2)"/></linearGradient></defs></svg>'; }
  function split(text) { return text.split(' ').map(function (w, i) { return '<span class="x-w"><span style="--i:' + i + '">' + esc(w) + '</span></span>'; }).join(' '); }
  function first(name) { return String(name || '').split(/[\s@]/)[0]; }
  function greet() { var h = new Date().getHours(); return h < 5 ? L('Доброї ночі', 'Dobranoc', 'Good night') : h < 12 ? L('Доброго ранку', 'Dzień dobry', 'Good morning') : h < 18 ? L('Добрий день', 'Dzień dobry', 'Good afternoon') : L('Добрий вечір', 'Dobry wieczór', 'Good evening'); }
  function arcOf(l) { var v = l && l.variants; return v ? (v['arc_' + LANG] || v.arc || '') : ''; }

  /* ---------- silnik animacji: pojawianie, parallax, liczniki, sekcje przypięte ---------- */
  var IO = null, scrollFns = [], ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; var y = window.scrollY, vh = innerHeight; scrollFns.forEach(function (f) { try { f(y, vh); } catch (e) {} }); }); }
  window.addEventListener('scroll', onScroll, {passive:true}); window.addEventListener('resize', onScroll);
  function count(el) { var to = parseFloat(el.dataset.count) || 0, t0 = null, d = 1100; if (RM) { el.textContent = to; return; } function st(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(st); } requestAnimationFrame(st); }
  function life(root) {
    scrollFns = [];
    if (IO) IO.disconnect();
    var els = root.querySelectorAll('[data-r]');
    if (RM || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); }
    else { IO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var t = e.target; t.classList.add('in'); IO.unobserve(t); t.querySelectorAll('[data-count]').forEach(count); if (t.dataset.count) count(t); t.querySelectorAll('.x-ring-v').forEach(function (c) { c.style.strokeDashoffset = c.dataset.off; }); }); }, {threshold:0.18, rootMargin:'0px 0px -6% 0px'}); els.forEach(function (e) { IO.observe(e); }); }
    if (RM) { root.querySelectorAll('.x-ring-v').forEach(function (c) { c.style.strokeDashoffset = c.dataset.off; }); root.querySelectorAll('[data-count]').forEach(count); }
    var hero = root.querySelector('.x-hero'); if (hero && 'IntersectionObserver' in window) { var hio = new IntersectionObserver(function (es) { hero.classList.toggle('off', !es[0].isIntersecting); }); hio.observe(hero); }
    var par = root.querySelectorAll('[data-par]');
    if (par.length && !RM) scrollFns.push(function (y) { par.forEach(function (e) { var r = e.getBoundingClientRect(), mid = r.top + r.height / 2 - innerHeight / 2; e.style.transform = 'translate3d(0,' + (mid * -parseFloat(e.dataset.par)).toFixed(1) + 'px,0)'; }); });
    root.querySelectorAll('[data-pin]').forEach(function (sec) {
      var kind = sec.dataset.pin;
      scrollFns.push(function (y, vh) {
        var r = sec.getBoundingClientRect(), total = sec.offsetHeight - vh, p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
        sec.style.setProperty('--p', p.toFixed(4));
        if (kind === 'story' && innerWidth > 900) { var n = sec.querySelectorAll('.x-step').length, i = Math.min(n - 1, Math.floor(p * n * 0.999)); if (sec._i !== i) { sec._i = i; sec.querySelectorAll('.x-step').forEach(function (s, k) { s.classList.toggle('on', k === i); }); sec.querySelectorAll('.x-phone .x-scr').forEach(function (s, k) { s.classList.toggle('on', k === i); }); } }
        if (kind === 'rail') { var tr = sec.querySelector('.x-track'); if (tr && innerWidth > 900) { var max = tr.scrollWidth - sec.querySelector('.x-pinbox').clientWidth + 48; sec.style.height = max > 40 ? Math.round(vh + max * 1.6) + 'px' : 'auto'; if (max <= 40) { sec.classList.add('x-nopin'); return; } tr.style.transform = 'translate3d(' + (-max * p).toFixed(1) + 'px,0,0)'; } else if (tr) tr.style.transform = ''; }
      });
    });
    var bar = document.getElementById('xProg'); if (!bar) { bar = document.createElement('div'); bar.id = 'xProg'; document.body.appendChild(bar); }
    scrollFns.push(function (y) { var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0).toFixed(4) + ')'; });
    root.querySelectorAll('[data-tilt]').forEach(function (c) { if (RM || matchMedia('(hover: none)').matches) return; c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5; c.style.transform = 'perspective(800px) rotateY(' + (x * 10).toFixed(2) + 'deg) rotateX(' + (-yy * 10).toFixed(2) + 'deg) translateY(-4px)'; c.style.setProperty('--mx', (x + 0.5) * 100 + '%'); c.style.setProperty('--my', (yy + 0.5) * 100 + '%'); }); c.addEventListener('pointerleave', function () { c.style.transform = ''; }); });
    onScroll();
  }
  function arcCardPet(c) { if (!R.hasAttribute('data-arc') || !window.MLPET) return ''; var E = ecoOf(c); return E && E.pet && E.pet.sp ? '<span class="arc-cpet" aria-hidden="true">' + MLPET.svg(E.pet.sp, 2, 'happy', null) + '</span>' : ''; }
  function card(c, extra) {
    var lv = courseLevels(c), own = OWNED && OWNED[c.id];
    return '<a class="x-card" data-tilt data-r href="#/course/' + esc(c.id) + '" data-lv="' + lv.join(' ') + '" data-kind="' + esc(c.kind || '') + '" data-q="' + esc((tr(c, 'title') + ' ' + (c.title || '') + ' ' + (c.title_pl || '')).toLowerCase()) + '">' + pst(c) +
      '<span class="x-card-g" aria-hidden="true"></span>' + arcCardPet(c) + '<div class="x-card-b"><span class="x-chip">' + esc(c.level || '') + '</span><b>' + esc(tr(c, 'title')) + '</b><span class="x-card-m">' + (c.kind === 'series' ? L('Серіал', 'Serial', 'Series') : L('Фільм', 'Film', 'Film')) + ' · ' + (c.lessons_count || 0) + ' ' + L('уроків', 'lekcji', 'lessons') + '</span>' +
      (extra || '<span class="x-card-p' + (own ? ' own' : '') + '">' + esc(priceTxt(c)) + '</span>') + '</div></a>';
  }
  function bindFilter(root) {
    var st = {lv:'all', kind:'all', q:''};
    function apply() {
      var n = 0;
      root.querySelectorAll('.x-card[data-lv]').forEach(function (c) { var ok = (st.lv === 'all' || (' ' + c.dataset.lv + ' ').indexOf(' ' + st.lv + ' ') > -1) && (st.kind === 'all' || c.dataset.kind === st.kind) && (!st.q || c.dataset.q.indexOf(st.q) > -1); c.hidden = !ok; if (ok) { n++; c.classList.add('in'); } });
      root.querySelectorAll('[data-f]').forEach(function (b) { var on = st[b.dataset.f] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      var e = root.querySelector('.x-none'); if (e) e.hidden = n > 0;
    }
    root.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { st[b.dataset.f] = b.dataset.v; apply(); }; });
    var q = root.querySelector('.x-q'); if (q) q.oninput = function () { st.q = q.value.trim().toLowerCase(); apply(); };
    if (!root.querySelector('[data-f="lv"][data-v="' + st.lv + '"]')) st.lv = 'all';
    apply();
  }
  function chips(courses, withKind) {
    var have = {}; courses.forEach(function (c) { courseLevels(c).forEach(function (l) { have[l] = 1; }); });
    var b = function (f, v, t) { return '<button type="button" data-f="' + f + '" data-v="' + v + '">' + t + '</button>'; };
    return '<div class="x-chips" role="group" aria-label="' + esc(L('Рівень', 'Poziom', 'Level')) + '">' + b('lv', 'all', L('Усі рівні', 'Wszystkie poziomy', 'All levels')) + LVS.filter(function (l) { return have[l]; }).map(function (l) { return b('lv', l, l); }).join('') + '</div>' +
      (withKind ? '<div class="x-chips">' + b('kind', 'all', L('Усе', 'Wszystko', 'All')) + b('kind', 'film', L('Фільми', 'Filmy', 'Films')) + b('kind', 'series', L('Серіали', 'Seriale', 'Series')) + '</div>' : '');
  }

  /* =================== STRONA GŁÓWNA (gość) =================== */
  function viewHomeX() {
    return API.listCourses(false).then(function (courses) {
      var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
      var one = (courses.filter(function (c) { return !isFreeCourse(c); })[0] || {}).price || '49 zł';
      var lessons = courses.reduce(function (s, c) { return s + (c.lessons_count || 0); }, 0);
      var imgs = courses.filter(src); while (imgs.length && imgs.length < 9) imgs = imgs.concat(imgs);
      var col = function (k) { var a = imgs.filter(function (_, i) { return i % 3 === k; }); return '<div class="x-col c' + k + '"><div class="x-col-in">' + a.concat(a).map(function (c) { return pst(c); }).join('') + '</div></div>'; };
      var titles = courses.map(function (c) { return tr(c, 'title'); });
      var steps = [
        {k:L('Сцена', 'Scena', 'Scene'), t:L('Дивишся сцену', 'Oglądasz scenę', 'Watch the scene'), d:L('Короткий фрагмент історії з субтитрами, які можна торкнути — кожне слово перекладається в контексті.', 'Krótki fragment historii z napisami, w które można stuknąć — każde słowo tłumaczy się w kontekście.', 'A short moment of the story with tappable subtitles — every word translates in context.')},
        {k:L('Слова', 'Słówka', 'Words'), t:L('Ловиш нові слова', 'Łapiesz nowe słówka', 'Catch new words'), d:L('Слова зі сцени стають картками, які повертаються саме тоді, коли ти їх майже забув.', 'Słówka ze sceny stają się fiszkami, które wracają akurat wtedy, gdy prawie je zapominasz.', 'Words from the scene become cards that come back right before you forget them.')},
        {k:L('Граматика', 'Gramatyka', 'Grammar'), t:L('Розумієш граматику', 'Rozumiesz gramatykę', 'Get the grammar'), d:L('Одна тема на урок, пояснена на репліках героїв. Без таблиць напам’ять.', 'Jeden temat na lekcję, wyjaśniony na kwestiach bohaterów. Bez tabelek na pamięć.', 'One topic per lesson, explained through the characters’ lines. No tables to memorise.')},
        {k:L('Говоріння', 'Mówienie', 'Speaking'), t:L('Говориш вголос', 'Mówisz na głos', 'Speak out loud'), d:L('Повторюєш репліку — мікрофон оцінює вимову й підказує, що покращити.', 'Powtarzasz kwestię — mikrofon ocenia wymowę i podpowiada, co poprawić.', 'Repeat the line — the mic scores your pronunciation and shows what to improve.')}
      ];
      var screens = [
        '<div class="x-scr-scene"><div class="x-scr-img">' + (imgs[0] ? pst(imgs[0]) : '') + '</div><p class="x-sub">“I solemnly swear that I am <mark>up to no good</mark>.”</p><div class="x-tip"><b>up to no good</b><small>' + L('замишляти щось погане', 'knuć coś złego', 'planning mischief') + '</small></div></div>',
        '<div class="x-scr-cards"><div class="x-fc f1"><b>brave</b><small>' + L('сміливий', 'odważny', 'brave') + '</small></div><div class="x-fc f2"><b>wand</b><small>' + L('чарівна паличка', 'różdżka', 'wand') + '</small></div><div class="x-fc f3"><b>owl</b><small>' + L('сова', 'sowa', 'owl') + '</small></div><p class="x-due">' + IC.brain + L('Повторення завтра', 'Powtórka jutro', 'Review tomorrow') + '</p></div>',
        '<div class="x-scr-q"><small>' + L('Друга умовна', 'Drugi tryb warunkowy', 'Second conditional') + '</small><p>If I ___ you, I’d stay home.</p><div class="x-qo"><span class="ok">were</span><span class="no">was</span><span class="no">am</span><span class="no">be</span></div></div>',
        '<div class="x-scr-mic"><div class="x-orb">' + IC.mic + '</div><p>“It’s Levi-O-sa, not Levio-SA.”</p><div class="x-bars">' + new Array(14).join('<i></i>') + '</div><b class="x-score">92%</b></div>'
      ];
      $app.innerHTML = '<div class="x">' +
        /* HERO */
        '<section class="x-hero"><div class="x-wall" aria-hidden="true" data-par="-0.12">' + col(0) + col(1) + col(2) + '</div><div class="x-hero-shade" aria-hidden="true"></div>' +
          '<div class="x-hero-in"><span class="x-pill" data-r><i></i>' + L('Англійська · польська · українська', 'Angielski · polski · ukraiński', 'English · Polish · Ukrainian') + '</span>' +
          '<h1 class="x-h1 x-split" data-r>' + split(L('Вчи мову з фільмів, які ти вже любиш', 'Ucz się języka z filmów, które już kochasz', 'Learn a language from the films you already love')) + '</h1>' +
          '<p class="x-lead" data-r>' + L('Інтерактивні уроки зі сцен фільмів і серіалів. 10 хвилин на день — і ти розумієш героїв без субтитрів.', 'Interaktywne lekcje ze scen filmów i seriali. 10 minut dziennie — i rozumiesz bohaterów bez napisów.', 'Interactive lessons built from film and series scenes. 10 minutes a day until you understand the characters without subtitles.') + '</p>' +
          '<div class="x-cta" data-r><a class="x-btn x-btn-a" href="#/trial">' + IC.play + L('Безкоштовний урок', 'Darmowa lekcja', 'Free lesson') + '</a><a class="x-btn x-btn-g" href="#/test">' + L('Мій рівень · 2 хв', 'Mój poziom · 2 min', 'My level · 2 min') + '</a><button type="button" class="x-btn x-btn-buy" data-buy-bundle>' + L('Купити всі курси · ', 'Kup wszystkie kursy · ', 'Buy all courses · ') + esc(bundle) + '</button></div><p class="x-cta-note" data-r>' + L('Один платіж, без підписки. Картка, Apple Pay, Google Pay.', 'Jedna płatność, bez subskrypcji. Karta, Apple Pay, Google Pay.', 'One payment, no subscription. Card, Apple Pay, Google Pay.') + '</p>' +
          '<div class="x-scrollhint" aria-hidden="true"><i></i></div></div></section>' +
        /* MARQUEE */
        '<div class="x-marq" aria-hidden="true"><div class="x-marq-in">' + titles.concat(titles).map(function (t) { return '<span>' + esc(t) + '</span><i>✦</i>'; }).join('') + '</div></div>' +
        /* STATS */
        '<section class="x-sec x-stats">' + [[courses.length, kursyN(courses.length)], [lessons, L('уроків', 'lekcji', 'lessons')], [3, L('мови навчання', 'języki nauki', 'languages')], [10, L('хвилин на день', 'minut dziennie', 'minutes a day')]].map(function (s, i) { return '<div class="x-stat" data-r style="--d:' + i * 80 + 'ms"><b data-count="' + s[0] + '">0</b><span>' + s[1] + '</span></div>'; }).join('') + '</section>' +
        /* STORY (przypięta) */
        '<section class="x-story" data-pin="story"><div class="x-pinbox"><div class="x-story-t"><span class="x-k">' + L('Як проходить урок', 'Jak wygląda lekcja', 'How a lesson works') + '</span>' +
          steps.map(function (s, i) { return '<div class="x-step' + (i ? '' : ' on') + '"><span class="x-step-n">0' + (i + 1) + ' · ' + s.k + '</span><h2>' + s.t + '</h2><p>' + s.d + '</p><div class="x-step-scr" aria-hidden="true"><div class="x-scr on">' + screens[i] + '</div></div></div>'; }).join('') +
          '<div class="x-story-bar"><i></i></div></div><div class="x-phone"><div class="x-notch"></div>' + screens.map(function (s, i) { return '<div class="x-scr' + (i ? '' : ' on') + '">' + s + '</div>'; }).join('') + '</div></div></section>' +
        /* RAIL (poziome przewijanie) */
        '<section class="x-rail" data-pin="rail"><div class="x-pinbox"><div class="x-head"><div><span class="x-k">' + L('Каталог', 'Katalog', 'Catalogue') + '</span><h2 class="x-h2">' + L('Обери свою історію', 'Wybierz swoją historię', 'Pick your story') + '</h2></div><a class="x-link" href="#/catalog">' + L('Усі курси', 'Wszystkie kursy', 'All courses') + IC.arrow + '</a></div>' +
          '<div class="x-track">' + courses.map(function (c) { return card(c); }).join('') + '</div></div></section>' +
        /* WHY */
        '<section class="x-sec"><div class="x-head" data-r><div><span class="x-k">' + L('Чому це працює', 'Dlaczego to działa', 'Why it works') + '</span><h2 class="x-h2">' + L('Мова, яка тримається в голові', 'Język, który zostaje w głowie', 'Language that sticks') + '</h2></div></div><div class="x-why">' +
          [[IC.film, L('Емоції допомагають пам’яті', 'Emocje pomagają pamięci', 'Emotion helps memory'), L('Слова з улюбленої сцени запам’ятовуються в рази краще, ніж зі списку.', 'Słówka z ulubionej sceny zapamiętujesz o wiele lepiej niż z listy.', 'Words from a scene you love stick far better than words from a list.')],
           [IC.brain, L('Повторення в потрібний момент', 'Powtórka we właściwym momencie', 'Reviews at the right time'), L('Розумний алгоритм повертає слово перед тим, як воно зникне.', 'Algorytm przypomina słówko, zanim zdążysz je zapomnieć.', 'A smart schedule brings words back just before they fade.')],
           [IC.chat, L('Розмови з героями', 'Rozmowy z bohaterami', 'Chat with characters'), L('Тренуй діалоги з персонажами курсу в чаті.', 'Ćwicz dialogi z postaciami kursu na czacie.', 'Practise dialogues with the course characters in chat.')],
           [IC.star, L('Квести й сертифікат', 'Questy i certyfikat', 'Quests and a certificate'), L('Боси арок, фракції, рейтинг друзів і сертифікат у кінці.', 'Bossowie łuków, frakcje, ranking znajomych i certyfikat na koniec.', 'Arc bosses, factions, a friends leaderboard and a certificate at the end.')]
          ].map(function (w, i) { return '<article class="x-why-c" data-r style="--d:' + i * 90 + 'ms"><span class="x-why-i">' + w[0] + '</span><h3>' + w[1] + '</h3><p>' + w[2] + '</p></article>'; }).join('') + '</div></section>' +
        /* PRICING */
        '<section class="x-sec" id="pricing"><div class="x-head" data-r><div><span class="x-k">' + L('Ціни', 'Cennik', 'Pricing') + '</span><h2 class="x-h2">' + L('Платиш один раз. Назавжди.', 'Płacisz raz. Na zawsze.', 'Pay once. Keep it forever.') + '</h2></div></div><div class="x-plans">' +
          '<div class="x-plan" data-r data-tilt><span class="x-k">' + L('Один курс', 'Jeden kurs', 'One course') + '</span><div class="x-price">' + esc(one) + '</div><ul><li>' + IC.check + L('Усі уроки курсу', 'Wszystkie lekcje kursu', 'Every lesson in the course') + '</li><li>' + IC.check + L('Сертифікат', 'Certyfikat', 'Certificate') + '</li><li>' + IC.check + L('Доступ назавжди', 'Dostęp na zawsze', 'Lifetime access') + '</li></ul><a class="x-btn x-btn-g" href="#/catalog">' + L('Обрати курс', 'Wybierz kurs', 'Choose a course') + '</a></div>' +
          '<div class="x-plan hot" data-r data-tilt style="--d:120ms"><span class="x-badge">' + L('Найвигідніше', 'Najkorzystniej', 'Best value') + '</span><span class="x-k">' + L('Усі курси', 'Wszystkie kursy', 'All courses') + '</span><div class="x-price">' + esc(bundle) + '</div><ul><li>' + IC.check + courses.length + ' ' + kursyN(courses.length) + L(' + нові прем’єри', ' + nowe premiery', ' + new releases') + '</li><li>' + IC.check + L('Англійська, польська, українська', 'Angielski, polski, ukraiński', 'English, Polish, Ukrainian') + '</li><li>' + IC.check + L('Без підписки', 'Bez subskrypcji', 'No subscription') + '</li></ul><button type="button" class="x-btn x-btn-a" data-buy-bundle>' + L('Купити пакет', 'Kup pakiet', 'Buy the bundle') + '</button></div>' +
        '</div><p class="x-pay" data-r>' + L('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + ' · <a href="#/gift">' + L('Подарувати курс', 'Podaruj kurs', 'Gift a course') + '</a></p></section>' +
        '<section class="x-sec x-faq" data-r>' + (typeof faqHtml === 'function' ? faqHtml() : '') + '</section>' +
        /* FINAL */
        '<section class="x-final" data-pin="final"><div class="x-pinbox"><h2 class="x-final-h">' + L('Перша сцена вже чекає', 'Pierwsza scena już czeka', 'Your first scene is waiting') + '</h2><p>' + L('Без картки, без реєстрації, 10 хвилин.', 'Bez karty, bez rejestracji, 10 minut.', 'No card, no sign-up, 10 minutes.') + '</p><a class="x-btn x-btn-a x-btn-xl" href="#/trial">' + IC.play + L('Почати безкоштовно', 'Zacznij za darmo', 'Start free') + '</a></div></section>' +
      '</div>';
      life($app);
    });
  }

  /* =================== PULPIT (po zalogowaniu) =================== */
  function viewDashX() {
    return Promise.all([API.listCourses(false), API.myEnrollments().catch(function () { return []; }), API.myProgress().catch(function () { return []; })]).then(function (r) {
      var courses = r[0], enr = r[1], prog = r[2], done = {}; prog.forEach(function (p) { done[p.lesson_id] = p; });
      var mine = courses.filter(function (c) { return enr.indexOf(c.id) > -1 || isFreeCourse(c); }), other = courses.filter(function (c) { return mine.indexOf(c) < 0; });
      var g = goalOf(), name = first(USER.name || USER.email);
      $app.innerHTML = '<div class="x x-dash">' +
        '<section class="x-dhero"><div class="x-dhero-bg" aria-hidden="true" data-par="0.08"></div><div class="x-dhero-t" data-r><span class="x-k">' + new Date().toLocaleDateString(LANG === 'uk' ? 'uk-UA' : LANG === 'en' ? 'en-GB' : 'pl-PL', {weekday:'long', day:'numeric', month:'long'}) + '</span><h1 class="x-h1 x-split">' + split(greet() + (name ? ', ' + name : '') + '!') + '</h1><p class="x-lead">' + L('Готовий до наступної сцени?', 'Gotowy na kolejną scenę?', 'Ready for the next scene?') + '</p></div>' +
          '<div class="x-next" id="xNext" data-r><div class="x-next-sk"></div></div></section>' +
        '<section class="x-sec x-tiles">' +
          '<div class="x-tile x-t-streak" data-r><span class="x-ti">' + IC.fire + '</span><b id="xStreak" data-count="0">0</b><span>' + L('днів поспіль', 'dni z rzędu', 'day streak') + '</span><div class="x-week" id="xWeek">' + new Array(8).join('<i></i>') + '</div></div>' +
          '<div class="x-tile x-t-goal" data-r style="--d:80ms"><div id="xGoal">' + ring(0, 92, 10) + '</div><div><b>' + L('Мета дня', 'Cel dnia', 'Daily goal') + '</b><span id="xGoalT">' + g.l + ' ' + L('урок', 'lekcja', 'lesson') + ' · ' + g.r + ' ' + L('слів', 'słówek', 'words') + '</span></div></div>' +
          '<a class="x-tile x-t-words" href="#/words" data-r style="--d:160ms"><span class="x-ti">' + IC.brain + '</span><b id="xDue">—</b><span>' + L('слів до повторення', 'słówek do powtórki', 'words to review') + '</span></a>' +
          '<a class="x-tile x-t-chat" href="#/chats" data-r style="--d:240ms"><span class="x-ti">' + IC.chat + '</span><b>' + L('Чати', 'Czaty', 'Chats') + '</b><span>' + L('поговори з героями', 'porozmawiaj z bohaterami', 'talk to the characters') + '</span></a>' +
        '</section>' +
        '<section class="x-sec"><div class="x-head" data-r><div><span class="x-k">' + L('Мої марафони', 'Moje maratony', 'My marathons') + '</span><h2 class="x-h2">' + L('Продовжуй історію', 'Kontynuuj historię', 'Keep the story going') + '</h2></div><a class="x-link" href="#/cabinet">' + L('Кабінет', 'Kabinet', 'Account') + IC.arrow + '</a></div>' +
          (mine.length ? '<div class="x-mine" id="xMine">' + mine.map(function (c) { return '<a class="x-mc" data-r href="#/course/' + esc(c.id) + '" data-cid="' + esc(c.id) + '">' + pst(c) + '<div class="x-mc-b"><b>' + esc(tr(c, 'title')) + '</b><span class="x-mc-m">' + esc(c.level || '') + ' · <i data-n>…</i></span><span class="x-bar"><i></i></span></div></a>'; }).join('') + '</div>'
            : '<div class="x-empty" data-r><p>' + L('У тебе ще немає курсів. Почни з безкоштовного уроку або обери історію.', 'Nie masz jeszcze kursów. Zacznij od darmowej lekcji albo wybierz historię.', 'No courses yet. Start with a free lesson or pick a story.') + '</p><div class="x-cta"><a class="x-btn x-btn-a" href="#/trial">' + IC.play + L('Безкоштовний урок', 'Darmowa lekcja', 'Free lesson') + '</a><a class="x-btn x-btn-g" href="#/catalog">' + L('Каталог', 'Katalog', 'Catalogue') + '</a></div></div>') + '</section>' +
        (other.length ? '<section class="x-sec"><div class="x-head" data-r><div><span class="x-k">' + L('Для тебе', 'Dla Ciebie', 'For you') + '</span><h2 class="x-h2">' + L('Що подивитись далі', 'Co obejrzeć dalej', 'What to watch next') + '</h2></div></div><div class="x-grid">' + other.slice(0, 8).map(function (c) { return card(c); }).join('') + '</div></section>' : '') +
        '<section class="x-sec x-quick" data-r>' + [['#/guide', IC.book, L('Посібник', 'Poradnik', 'Guide')], ['#/test', IC.target, L('Тест рівня', 'Test poziomu', 'Level test')], ['#/top', IC.star, L('Рейтинг', 'Ranking', 'Leaderboard')], ['#/cabinet', IC.gear, L('Налаштування', 'Ustawienia', 'Settings')]].concat(USER.role === 'admin' ? [['#/admin', IC.gear, L('Адмін', 'Admin', 'Admin')]] : []).map(function (q) { return '<a href="' + q[0] + '">' + q[1] + '<span>' + q[2] + '</span></a>'; }).join('') + '</section>' +
      '</div>';
      life($app);
      /* następna lekcja */
      var nx = null, nc = null, nkey = 'ml_next_' + (USER.id || '') + '_' + TARGET, nbox = document.getElementById('xNext');
      var nprev = lsGet(nkey, null); if (nbox && nprev && nprev.h) nbox.innerHTML = nprev.h;
      var drawNext = function () {
        var box = document.getElementById('xNext'); if (!box || !nx) return;
        var h = '<a class="x-next-c" href="#/lesson/' + esc(nx.id) + '"><div class="x-next-p">' + pst(nc) + '</div><div class="x-next-b"><span class="x-k">' + (nx._d ? L('Продовжити', 'Kontynuuj', 'Continue') : L('Почати', 'Zacznij', 'Start')) + ' · ' + esc(tr(nc, 'title')) + '</span><b>' + L('Урок', 'Lekcja', 'Lesson') + ' ' + nx.num + ' · ' + esc(tr(nx, 'title')) + '</b><small>' + esc(lGram(nx) || '') + '</small><span class="x-bar"><i style="width:' + (nx._n ? nx._d / nx._n * 100 : 0) + '%"></i></span></div><span class="x-next-go">' + IC.play + '</span></a>';
        if (box.innerHTML !== h) box.innerHTML = h; lsSet(nkey, {h:h});
      };
      /* картку «далі» показуємо, щойно завантажиться курс, де вже є прогрес */
      var tasks = mine.map(function (c) { return API.listLessonsIdx(c.id).then(function (ls) { var d = ls.filter(function (l) { return done[l.id]; }).length, el = $app.querySelector('.x-mc[data-cid="' + c.id + '"]'); if (el) { el.querySelector('[data-n]').textContent = d + ' / ' + ls.length; el.querySelector('.x-bar i').style.width = (ls.length ? d / ls.length * 100 : 0) + '%'; } if (!nx || (!nx._d && d > 0)) { var n = ls.filter(function (l) { return !done[l.id] && lessonTasks(l); })[0]; if (n && (d > 0 || !nx)) { nx = n; nc = c; nx._d = d; nx._n = ls.length; if (d > 0) drawNext(); } } }).catch(function () {}); });
      Promise.all(tasks).then(function () {
        var box = document.getElementById('xNext'); if (!box) return;
        if (nx) return drawNext();
        if (!nx) { box.innerHTML = '<a class="x-next-c x-next-empty" href="#/catalog"><div class="x-next-b"><span class="x-k">' + L('Почни нову історію', 'Zacznij nową historię', 'Start a new story') + '</span><b>' + L('Обери курс у каталозі', 'Wybierz kurs w katalogu', 'Pick a course in the catalogue') + '</b></div><span class="x-next-go">' + IC.arrow + '</span></a>'; return; }
        box.innerHTML = '<a class="x-next-c" href="#/lesson/' + esc(nx.id) + '"><div class="x-next-p">' + pst(nc) + '</div><div class="x-next-b"><span class="x-k">' + (nx._d ? L('Продовжити', 'Kontynuuj', 'Continue') : L('Почати', 'Zacznij', 'Start')) + ' · ' + esc(tr(nc, 'title')) + '</span><b>' + L('Урок', 'Lekcja', 'Lesson') + ' ' + nx.num + ' · ' + esc(tr(nx, 'title')) + '</b><small>' + esc(lGram(nx) || '') + '</small><span class="x-bar"><i style="width:' + (nx._n ? nx._d / nx._n * 100 : 0) + '%"></i></span></div><span class="x-next-go">' + IC.play + '</span></a>';
      });
      loadActivity().then(function (a) {
        var s = document.getElementById('xStreak'); if (!s) return; s.dataset.count = a.streak; count(s);
        var idx = (new Date().getDay() + 6) % 7; document.querySelectorAll('#xWeek i').forEach(function (el, i) { var off = i - idx; if (off <= 0 && a.days[todayStr(off)]) el.className = 'on'; if (off === 0) el.classList.add('now'); });
        var pct = Math.min(1, (Math.min(a.today.l, g.l) / Math.max(g.l, 1) + Math.min(a.today.r, g.r) / Math.max(g.r, 1)) / 2);
        var gb = document.getElementById('xGoal'); if (gb) { gb.innerHTML = ring(pct, 92, 10) + '<b class="x-ring-t">' + Math.round(pct * 100) + '%</b>'; setTimeout(function () { var c = gb.querySelector('.x-ring-v'); if (c) c.style.strokeDashoffset = c.dataset.off; }, 60); }
      }).catch(function () {});
      srsRows().then(function (rows) { var d = document.getElementById('xDue'); if (!d) return; var t = todayStr(); d.dataset.count = Object.keys(rows).filter(function (k) { return rows[k].due <= t; }).length; count(d); }).catch(function () { var d = document.getElementById('xDue'); if (d) d.textContent = '0'; });
    });
  }

  /* =================== KATALOG =================== */
  function viewCatalogX() {
    return API.listCourses(false).then(function (courses) {
      var feat = courses.filter(src).slice(-1)[0] || courses[0];
      $app.innerHTML = '<div class="x x-cat">' +
        (feat ? '<section class="x-feat"><div class="x-feat-bg" aria-hidden="true"' + (R.hasAttribute('data-ek') ? '>' + imgOf(src(feat), true, '(max-width:860px) 100vw, 480px') : ' style="background-image:url(\'' + esc(src(feat)) + '\')">') + '</div><div class="x-feat-in" data-r><span class="x-k">' + L('Прем’єра', 'Premiera', 'New release') + '</span><h1 class="x-h1">' + esc(tr(feat, 'title')) + '</h1><p class="x-lead">' + esc(String(tr(feat, 'description') || '').slice(0, 170)) + (String(tr(feat, 'description') || '').length > 170 ? '…' : '') + '</p><div class="x-cta"><a class="x-btn x-btn-a" href="#/course/' + esc(feat.id) + '">' + IC.play + L('Відкрити курс', 'Otwórz kurs', 'Open course') + '</a><span class="x-chip big">' + esc(feat.level || '') + '</span></div></div></section>' : '') +
        '<section class="x-sec"><div class="x-head" data-r><div><span class="x-k">' + L('Каталог', 'Katalog', 'Catalogue') + '</span><h2 class="x-h2">' + L('Фільми та серіали', 'Filmy i seriale', 'Films & series') + '</h2></div></div>' +
          '<div class="x-tools" data-r><label class="x-search">' + IC.search + '<input class="x-q" type="search" placeholder="' + esc(L('Пошук фільму чи серіалу…', 'Szukaj filmu lub serialu…', 'Search films and series…')) + '" aria-label="' + esc(L('Пошук курсу', 'Szukaj kursu', 'Search courses')) + '"></label>' + chips(courses, true) + '</div>' +
          '<div class="x-grid">' + courses.map(function (c) { return card(c); }).join('') + '</div><p class="x-none" hidden>' + L('Нічого не знайдено. Спробуй інший рівень.', 'Nic nie znaleziono. Spróbuj innego poziomu.', 'Nothing found. Try another level.') + '</p>' +
          '<p class="x-hint" data-r>' + L('Не знаєш свого рівня? ', 'Nie znasz swojego poziomu? ', 'Not sure of your level? ') + '<a href="#/test">' + L('Тест за 2 хвилини', 'Test w 2 minuty', 'Take the 2-minute test') + '</a></p></section></div>';
      life($app); bindFilter($app);
    });
  }

  /* =================== STRONA KURSU =================== */
  function viewCourseX(id) {
    /* верх сторінки малюємо одразу з уже відомих даних; уроки дотягуються без заглушок і стрибків */
    if (R.hasAttribute('data-ek')) API.getCourse(id).then(function (c) {
      if (!c || location.hash.indexOf(id) < 0 || $app.querySelector('.x-course')) return;
      $app.innerHTML = '<div class="x x-course" aria-busy="true"><section class="x-chero"><div class="x-chero-bg" aria-hidden="true" style="background-image:url(\'' + esc(small(src(c), 160)) + '\')"></div><div class="x-chero-in"><div class="x-chero-p">' + pst(c) + '</div><div class="x-chero-t"><div class="x-chips-s"><span class="x-chip">' + esc(c.level || '') + '</span><span class="x-chip">' + (c.kind === 'series' ? L('Серіал', 'Serial', 'Series') : L('Фільм', 'Film', 'Film')) + '</span><span class="x-chip">' + (c.lessons_count || 0) + ' ' + L('уроків', 'lekcji', 'lessons') + '</span></div><h1 class="x-h1">' + esc(tr(c, 'title')) + '</h1><p class="x-lead">' + esc(tr(c, 'description') || '') + '</p><div class="x-cta ek-wait"><i></i><i></i></div></div></div></section></div>';
    }).catch(function () {});
    return Promise.all([API.getCourse(id), API.listLessonsIdx(id), API.myEnrollments().catch(function () { return []; }), API.myProgress().catch(function () { return []; })]).then(function (r) {
      var c = r[0], ls = r[1]; if (!c) { $app.innerHTML = '<div class="x"><div class="x-empty">' + L('Курс не знайдено.', 'Nie znaleziono kursu.', 'Course not found.') + ' <a href="#/catalog">' + L('До каталогу', 'Do katalogu', 'To the catalogue') + '</a></div></div>'; return; }
      var enrolled = r[2].indexOf(id) > -1 || isAdm() || isFreeCourse(c), done = {}; r[3].forEach(function (p) { done[p.lesson_id] = p; });
      var nDone = ls.filter(function (l) { return done[l.id]; }).length, pct = ls.length ? nDone / ls.length : 0;
      var next = ls.filter(function (l, i) { return !done[l.id] && lessonTasks(l) && (enrolled || (i === 0 && c.free_first !== false)); })[0];
      var arcs = [], cur = null; ls.forEach(function (l, i) { var a = arcOf(l) || L('Уроки', 'Lekcje', 'Lessons'); if (!cur || cur.t !== a) { cur = {t:a, ls:[]}; arcs.push(cur); } cur.ls.push({l:l, i:i}); });
      var gram = {}; ls.forEach(function (l) { var gtxt = lGram(l); if (gtxt && !/^(Повтор|Review|Powt|Arc|Final|Усе|Уся|All)/i.test(gtxt)) gram[gtxt] = 1; });
      var cta = enrolled ? (next ? '<a class="x-btn x-btn-a" href="#/lesson/' + esc(next.id) + '">' + IC.play + (nDone ? L('Продовжити', 'Kontynuuj', 'Continue') : L('Почати курс', 'Zacznij kurs', 'Start the course')) + ' · ' + L('урок', 'lekcja', 'lesson') + ' ' + next.num + '</a>' : '<span class="x-chip big ok">' + IC.check + L('Курс пройдено', 'Kurs ukończony', 'Course completed') + '</span>')
        : (next ? '<a class="x-btn x-btn-a" href="#/lesson/' + esc(next.id) + '">' + IC.play + L('Безкоштовний урок 1', 'Darmowa lekcja 1', 'Free lesson 1') + '</a>' : '') + '<button type="button" class="x-btn x-btn-g" data-buy-course="' + esc(c.id) + '">' + L('Купити курс · ', 'Kup kurs · ', 'Buy course · ') + esc(c.price || '') + '</button>' + (USER ? '<a class="x-link" href="#/cabinet">' + L('Маю ключ', 'Mam klucz', 'I have a key') + IC.arrow + '</a>' : '');
      $app.innerHTML = '<div class="x x-course">' +
        '<section class="x-chero"><div class="x-chero-bg" aria-hidden="true" style="background-image:url(\'' + esc(small(src(c), 160)) + '\')"></div><div class="x-chero-in">' +
          '<div class="x-chero-p" data-r>' + pst(c) + '</div><div class="x-chero-t" data-r><div class="x-chips-s"><span class="x-chip">' + esc(c.level || '') + '</span><span class="x-chip">' + (c.kind === 'series' ? L('Серіал', 'Serial', 'Series') : L('Фільм', 'Film', 'Film')) + '</span><span class="x-chip">' + ls.length + ' ' + L('уроків', 'lekcji', 'lessons') + '</span>' + (enrolled ? '<span class="x-chip ok">' + IC.check + L('Відкрито', 'Odblokowany', 'Unlocked') + '</span>' : '') + '</div>' +
          '<h1 class="x-h1">' + esc(tr(c, 'title')) + '</h1><p class="x-lead">' + esc(tr(c, 'description') || '') + '</p><div class="x-cta">' + cta + '</div></div>' +
          (enrolled ? '<div class="x-chero-r" data-r>' + ring(pct, 132, 12, Math.round(pct * 100) + '%') + '<b class="x-ring-t">' + Math.round(pct * 100) + '%</b><span>' + nDone + ' / ' + ls.length + ' ' + L('уроків', 'lekcji', 'lessons') + '</span></div>' : '') +
        '</div></section>' +
        (USER && worldOf(c) ? '<section class="x-sec x-worldsec"><div class="x-head"><div><span class="x-k">' + L('Світ курсу', 'Świat kursu', 'Course world') + '</span><h2 class="x-h2">' + L('Твоя команда', 'Twoja drużyna', 'Your team') + '</h2></div></div><div id="xWorld" class="x-world"></div></section>' : '') +
        (Object.keys(gram).length ? '<section class="x-sec"><div class="x-head" data-r><div><span class="x-k">' + L('Що ти вивчиш', 'Czego się nauczysz', 'What you’ll learn') + '</span><h2 class="x-h2">' + L('Граматика курсу', 'Gramatyka kursu', 'Course grammar') + '</h2></div></div><div class="x-gram" data-r>' + Object.keys(gram).slice(0, 18).map(function (gt, i) { return '<span style="--d:' + i * 30 + 'ms">' + esc(gt) + '</span>'; }).join('') + '</div></section>' : '') +
        (!ls.length ? '' : '<section class="x-sec x-arcs"><div class="x-head" data-r><div><span class="x-k">' + L('Програма', 'Program', 'Programme') + '</span><h2 class="x-h2">' + arcs.length + ' ' + (arcs.length > 1 ? L('арок історії', 'łuków fabuły', 'story arcs') : L('частина', 'część', 'part')) + '</h2></div></div>' +
          arcs.map(function (a, ai) {
            var ad = a.ls.filter(function (x) { return done[x.l.id]; }).length;
            return '<div class="x-arc" data-r><div class="x-arc-h"><span class="x-arc-n">' + String(ai + 1).padStart(2, '0') + '</span><div><b>' + esc(a.t) + '</b><small>' + ad + ' / ' + a.ls.length + '</small></div><span class="x-bar"><i style="width:' + (a.ls.length ? ad / a.ls.length * 100 : 0) + '%"></i></span></div><ol class="x-ls">' +
              a.ls.map(function (x) { var l = x.l, avail = !!lessonTasks(l), free0 = x.i === 0 && c.free_first !== false, open = (enrolled || free0) && avail, d = done[l.id], boss = /boss|egzamin|exam|іспит|бос/i.test(tr(l, 'title'));
                var inner = '<span class="x-ln">' + (d ? IC.check : String(l.num).padStart(2, '0')) + '</span><span class="x-lt"><b>' + esc(tr(l, 'title')) + '</b><small>' + esc(lGram(l) || '') + (free0 && !enrolled ? ' · ' + L('безкоштовно', 'za darmo', 'free') : '') + (!avail ? ' · ' + L('скоро цією мовою', 'wkrótce w tym języku', 'coming in this language') : '') + '</small></span>' + (d ? '<span class="x-ls-s">' + esc(scoreTxt(d)) + '</span>' : open ? '<span class="x-ls-go">' + IC.play + '</span>' : '<span class="x-ls-lock">' + IC.lock + '</span>');
                return '<li class="' + (d ? 'done ' : '') + (boss ? 'boss ' : '') + (open ? 'open' : 'locked') + '">' + (open ? '<a href="#/lesson/' + esc(l.id) + '">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>'; }).join('') + '</ol></div>';
          }).join('') + '</section>') +
        (isAdm() ? '<p class="x-hint"><a href="#" id="xOldCourse">' + L('Старий вигляд сторінки (інструменти адміна)', 'Stary widok strony (narzędzia admina)', 'Old page view (admin tools)') + '</a></p>' : '') +
      '</div>';
      if (R.hasAttribute('data-arc')) arcMap(c, ls, done, enrolled, arcs);
      life($app);
      if (document.getElementById('xWorld')) worldPanel(c, ls, done, enrolled);
      var oc = document.getElementById('xOldCourse'); if (oc) oc.onclick = function (e) { e.preventDefault(); OLD_ONCE = true; ROUTE_LAST = null; route(); };
    });
  }



  /* =================== «СУБТИТРИ»: програма курсу як кіноплівка =================== */
  function subReel(c, ls, done, enrolled, arcs, sec) {
    if (sec.querySelector('.sub-reel')) return;
    var im = src(c), nowI = -1, nDone = 0;
    ls.forEach(function (l, i) { if (done[l.id]) nDone++; if (nowI < 0 && !done[l.id] && lessonTasks(l)) nowI = i; });
    var isBoss = function (l) { return /boss|egzamin|exam|іспит|бос/i.test(tr(l, 'title')); };
    var frames = function (a) { return a.ls.map(function (x, k) {
      var l = x.l, i = x.i, avail = !!lessonTasks(l), free0 = i === 0 && c.free_first !== false, open = (enrolled || free0) && avail, d = !!done[l.id], now = i === nowI && open;
      var pos = (12 + (i * 37) % 76) + '% ' + (20 + (i * 23) % 60) + '%';
      var cls = 'sub-fr' + (d ? ' done' : '') + (now ? ' now' : '') + (!open ? ' lock' : '') + (isBoss(l) ? ' boss' : '');
      var KC = ['#FFD84A', '#FF7A6B', '#8FB4FF', '#C8F08F', '#C9B8FF', '#F7F1E1'], kc = KC[(a.ai || 0) % KC.length];
      var inner = '<span class="im" style="--pos:' + pos + ';--kc:' + kc + '"><i>' + l.num + '</i><em>' + (isBoss(l) ? L('Бос', 'Boss', 'Boss') : d ? L('Пройдено', 'Zaliczone', 'Done') : now ? L('Зараз', 'Teraz', 'Now') : !open ? L('Закрито', 'Zamknięte', 'Locked') : L('Сцена', 'Scena', 'Scene')) + '</em></span><span class="n">' + l.num + '</span><b>' + esc(tr(l, 'title')) + '</b><small>' + esc(lGram(l) || '') + '</small>';
      return open ? '<a class="' + cls + '" href="#/lesson/' + esc(l.id) + '"' + (now ? ' aria-current="step"' : '') + '>' + inner + '</a>' : '<div class="' + cls + '" aria-disabled="true">' + inner + '</div>';
    }).join(''); };
    var box = document.createElement('div'); box.className = 'sub-reel'; if (im) box.style.setProperty('--im', 'url("' + im + '")');
    var curA = 0; arcs.forEach(function (a, ai) { if (a.ls.some(function (x) { return x.i === nowI; })) curA = ai; });
    box.innerHTML = '<div class="kr-view"><p class="sub-sum">' + L('Пройдено', 'Ukończone', 'Done') + ' ' + nDone + ' ' + L('з', 'z', 'of') + ' ' + ls.length + '</p></div>' +
      (arcs.length > 1 ? '<div class="sub-parts" role="group">' + arcs.map(function (a, ai) { return '<button type="button" data-a="' + ai + '" aria-pressed="' + (ai === curA) + '">' + esc(a.t) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="sub-strip"><span class="sub-perf t" aria-hidden="true"></span>' + frames(Object.assign({ai:curA}, arcs[curA] || {ls:[]})) + '<span class="sub-perf b" aria-hidden="true"></span></div>';
    var head = sec.querySelector('.x-head'); if (head && head.nextSibling) sec.insertBefore(box, head.nextSibling); else sec.appendChild(box);
    var strip = box.querySelector('.sub-strip');
    box.querySelectorAll('.sub-parts button').forEach(function (b) { b.onclick = function () { box.querySelectorAll('.sub-parts button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); strip.innerHTML = '<span class="sub-perf t" aria-hidden="true"></span>' + frames(Object.assign({ai:+b.dataset.a}, arcs[+b.dataset.a])) + '<span class="sub-perf b" aria-hidden="true"></span>'; strip.scrollLeft = 0; }; });
    var now = strip.querySelector('.now'); if (now && innerWidth > 860) setTimeout(function () { strip.scrollLeft = Math.max(0, now.offsetLeft - 40); }, 300);
  }
  /* =================== «АРКАДА»: мапа рівнів замість списку уроків =================== */
  function arcMap(c, ls, done, enrolled, arcs) {
    var sec = $app.querySelector('.x-arcs'); if (!sec || !ls.length) return;
    if (R.hasAttribute('data-sub')) return subReel(c, ls, done, enrolled, arcs, sec);
    var E = ecoOf(c), W = 360, y = 90, pts = [], nodes = '', idx = 0, nowI = -1;
    var isBoss = function (l) { return /boss|egzamin|exam|іспит|бос/i.test(tr(l, 'title')); };
    ls.forEach(function (l, i) { if (nowI < 0 && !done[l.id] && lessonTasks(l)) nowI = i; });
    arcs.forEach(function (a, ai) {
      y += ai ? 70 : 0;
      nodes += '<div class="arc-zone" style="top:' + (y - 14) + 'px"><span>' + L('Зона', 'Strefa', 'Zone') + ' ' + (ai + 1) + '</span><b>' + esc(a.t) + '</b><small>' + a.ls.filter(function (x) { return done[x.l.id]; }).length + ' / ' + a.ls.length + '</small></div>' +
        '<div class="arc-zone-m" style="top:' + (y - 78) + 'px"><span>' + (ai + 1) + ' · ' + esc(a.t) + '</span></div>';
      a.ls.forEach(function (x) {
        var l = x.l, i = x.i, b = isBoss(l), xx = W / 2 + Math.sin(idx * .9) * 110, avail = !!lessonTasks(l), free0 = i === 0 && c.free_first !== false, open = (enrolled || free0) && avail, d = !!done[l.id], now = i === nowI && open;
        pts.push([xx, y]);
        var cls = 'arc-node' + (d ? ' done' : '') + (b ? ' boss' : '') + (now ? ' now' : '') + (!open ? ' locked' : '');
        var lab = b ? '👑' : d ? '★' : !open ? '🔒' : l.num;
        var tip = now ? '<div class="arc-tip' + (xx > W / 2 ? ' l' : '') + '"><b>' + esc(tr(l, 'title')) + '</b><small>' + esc(lGram(l) || '') + '</small><em>' + L('Грати', 'Graj', 'Play') + ' ▶</em></div>' + (E && window.MLPET && E.pet.sp ? '<div class="arc-pet' + (xx > W / 2 ? ' l' : '') + '">' + MLPET.svg(E.pet.sp, 2, 'happy', null) + '</div>' : '') : '';
        nodes += open ? '<a class="' + cls + '" href="#/lesson/' + esc(l.id) + '" style="left:' + xx.toFixed(0) + 'px;top:' + y + 'px" title="' + esc(tr(l, 'title')) + '"><span>' + lab + '</span>' + tip + '</a>'
          : '<div class="' + cls + '" style="left:' + xx.toFixed(0) + 'px;top:' + y + 'px" title="' + esc(tr(l, 'title')) + '"><span>' + lab + '</span></div>';
        y += b ? 120 : 92; idx++;
      });
    });
    var H = y + 10, path = 'M' + pts.map(function (p) { return p[0].toFixed(0) + ' ' + p[1]; }).join(' L');
    var doneLen = 0; for (var k = 1; k < pts.length && done[ls[k - 1].id] && done[ls[k].id]; k++) doneLen += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    var box = document.createElement('div');
    box.innerHTML = '<div class="arc-sw"><button type="button" class="on" data-v="map">' + L('Мапа', 'Mapa', 'Map') + '</button><button type="button" data-v="list">' + L('Список', 'Lista', 'List') + '</button></div>' +
      '<div class="arc-map"><div class="arc-path" style="height:' + H + 'px"><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><path d="' + path + '" class="arc-road"/>' + (doneLen ? '<path d="' + path + '" class="arc-road-done" style="stroke-dasharray:' + doneLen.toFixed(0) + ' 99999"/>' : '') + '</svg>' + nodes + '</div></div>';
    var head = sec.querySelector('.x-head'); (head ? head.nextSibling : sec.firstChild) ? sec.insertBefore(box, head ? head.nextSibling : sec.firstChild) : sec.appendChild(box);
    var map = box.querySelector('.arc-map');
    if (R.hasAttribute('data-sub')) { var fb2 = document.createElement('button'); fb2.type = 'button'; fb2.textContent = L('Плівка', 'Taśma', 'Film strip'); var sw = box.querySelector('.arc-sw'); if (sw) { sw.insertBefore(fb2, sw.firstChild); fb2.onclick = function () { lsSet('ml_reel', 'film'); lsSet('ml_arc_list', 0); sec.classList.remove('arc-off'); box.remove(); subReel(c, ls, done, enrolled, arcs, sec); }; } }
    box.querySelectorAll('.arc-sw button').forEach(function (b) { b.onclick = function () { box.querySelectorAll('.arc-sw button').forEach(function (x) { x.classList.toggle('on', x === b); }); var list = b.dataset.v === 'list'; sec.classList.toggle('arc-off', list); map.style.display = list ? 'none' : ''; lsSet('ml_arc_list', list ? 1 : 0); }; });
    if (lsGet('ml_arc_list', 0)) box.querySelector('[data-v="list"]').click();
    var now = box.querySelector('.arc-node.now'); if (now && !R.hasAttribute('data-ek') && !lsGet('ml_arc_list', 0)) setTimeout(function () { var r = now.getBoundingClientRect(); if (r.top > innerHeight) window.scrollTo({top:scrollY + r.top - innerHeight / 2, behavior:'smooth'}); }, 900);
  }

  /* =================== KABINET: nowy nagłówek =================== */
  function cabHero() {
    if (!USER || !$app.querySelector('.page') || $app.querySelector('.x-cab')) return;
    var name = USER.name || first(USER.email), ini = String(name || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    var box = document.createElement('section'); box.className = 'x x-cab';
    box.innerHTML = '<div class="x-cab-in" data-r><span class="x-av">' + esc(ini) + '</span><div class="x-cab-t"><span class="x-k">' + L('Кабінет', 'Kabinet', 'Account') + '</span><h1 class="x-h1">' + esc(name) + '</h1><p class="x-lead">' + esc(USER.email || '') + '</p></div></div>' +
      '<div class="x-cab-s"><div class="x-tile" data-r><span class="x-ti">' + IC.fire + '</span><b id="xcStreak" data-count="0">0</b><span>' + L('днів поспіль', 'dni z rzędu', 'day streak') + '</span></div><div class="x-tile" data-r style="--d:80ms"><span class="x-ti">' + IC.star + '</span><b id="xcBest" data-count="0">0</b><span>' + L('рекорд серії', 'najdłuższa seria', 'best streak') + '</span></div><div class="x-tile" data-r style="--d:160ms"><span class="x-ti">' + IC.book + '</span><b id="xcDone" data-count="0">0</b><span>' + L('уроків пройдено', 'ukończonych lekcji', 'lessons done') + '</span></div><div class="x-tile" data-r style="--d:240ms"><span class="x-ti">' + IC.brain + '</span><b id="xcWords" data-count="0">0</b><span>' + L('слів у словнику', 'słówek w słowniku', 'words saved') + '</span></div></div>';
    $app.insertBefore(box, $app.firstChild);
    life($app);
    loadActivity().then(function (a) { var s = document.getElementById('xcStreak'), b = document.getElementById('xcBest'); if (s) { s.dataset.count = a.streak; count(s); } if (b) { b.dataset.count = a.best; count(b); } }).catch(function () {});
    Promise.all(LANGS.map(function (l) { return API.myProgress(l).catch(function () { return []; }); })).then(function (ps) { var e = document.getElementById('xcDone'); if (e) { e.dataset.count = ps.reduce(function (s, p) { return s + p.length; }, 0); count(e); } });
    try { arcProgress(box, 'afterend'); } catch (e) {}
    srsRows().then(function (rows) { var e = document.getElementById('xcWords'); if (e) { e.dataset.count = Object.keys(rows).length; count(e); } }).catch(function () {});
  }

  /* admin: przycisk odświeżenia kopii lekcji w Cloudflare (po imporcie / masowej edycji) */
  var _adm5 = viewAdmin;
  viewAdmin = function () { return Promise.resolve(_adm5.apply(null, arguments)).then(function () {
    if (!USER || USER.role !== 'admin' || !window.cdnPurge || document.getElementById('xCdn')) return;
    var host = $app.querySelector('.sec-head') || $app.querySelector('.page'); if (!host) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'xCdn'; b.className = 'btn btn-ghost btn-sm'; b.textContent = '☁ ' + L('Оновити копію уроків', 'Odśwież kopię lekcji', 'Refresh lesson copy');
    b.title = L('Після імпорту чи масових змін: учні отримають свіжі уроки з Cloudflare', 'Po imporcie lub masowych zmianach: uczniowie dostaną świeże lekcje z Cloudflare', 'After imports or bulk edits: students get fresh lessons from Cloudflare');
    b.onclick = function () { b.disabled = true; API.listCourses(true).then(function (cs) { return Promise.all(cs.map(function (c) { return window.cdnPurge(c.id); })); }).then(function () { b.disabled = false; toast(L('Готово — копію оновлено', 'Gotowe — kopia odświeżona', 'Done — copy refreshed')); }, function () { b.disabled = false; }); };
    host.appendChild(b);
  }); };
  /* =================== «ЕКРАН» 2026-12: головна як жива сцена (html[data-ek]) ===================
     Перший екран лежить готовим у index.html (#ekHero), тут — лише його поведінка та решта сторінки. */
  var EK_FILMS = {
    'harry-potter-1': {s:{en:'Someone is [waiting] for you at the [castle] [tonight].', pl:'Ktoś [czeka] na ciebie w [zamku] [dziś w nocy].', uk:'[Сьогодні вночі] на тебе хтось [чекає] у [замку].'},
      g:{en:['wait','castle','tonight'], pl:['czekać','zamek','dziś w nocy'], uk:['чекати','замок','сьогодні вночі']}, o:{en:[0,1,2], pl:[0,1,2], uk:[2,0,1]}},
    'dune-1': {s:{en:'The [desert] never [forgets] your [footsteps].', pl:'[Pustynia] nigdy nie [zapomina] twoich [kroków].', uk:'[Пустеля] ніколи не [забуває] твоїх [кроків].'},
      g:{en:['desert','forget','footsteps'], pl:['pustynia','zapominać','kroki'], uk:['пустеля','забувати','кроки']}},
    'home-alone': {s:{en:'The [house] is [empty], and the [night] has just begun.', pl:'[Dom] jest [pusty], a [noc] dopiero się zaczyna.', uk:'[Дім] [порожній], а [ніч] тільки починається.'},
      g:{en:['house','empty','night'], pl:['dom','pusty','noc'], uk:['дім','порожній','ніч']}},
    'friends-s1': {s:{en:'[Save] me a [seat], I’ll [bring] the coffee.', pl:'[Zajmij] mi [miejsce], ja [przyniosę] kawę.', uk:'[Притримай] мені [місце], я [принесу] каву.'},
      g:{en:['save, keep','seat','bring'], pl:['zająć','miejsce','przynieść'], uk:['притримати','місце','принести']}},
    'vampire-diaries-1': {s:{en:'Never [invite] a [stranger] in after [dark].', pl:'Nigdy nie [zapraszaj] [nieznajomego] po [zmroku].', uk:'Ніколи не [запрошуй] [незнайомця] після [заходу сонця].'},
      g:{en:['invite','stranger','dark, nightfall'], pl:['zapraszać','nieznajomy','zmrok'], uk:['запрошувати','незнайомець','захід сонця']}},
    'himym-s1': {s:{en:'It’s [raining] again. Whose yellow [umbrella] is [this]?', pl:'Znowu [pada]. Czyj to [żółty] [parasol]?', uk:'Знову [дощить]. Чия це [жовта] [парасолька]?'},
      g:{en:['rain','umbrella','yellow'], pl:['padać','parasol','żółty'], uk:['дощить','парасолька','жовтий']}, o:{en:[0,1,1], pl:[0,2,1], uk:[0,2,1]}}
  };
  EK_FILMS['himym-s1'].s.en = 'It’s [raining] again. Whose [yellow] [umbrella] is this?'; EK_FILMS['himym-s1'].o.en = [0, 2, 1];
  function ekSeg(t) { var i = 0; return esc(t).replace(/\[([^\]]+)\]/g, function (_, w) { return '<button type="button" class="ek-w" data-w="' + (i++) + '">' + w + '</button>'; }); }
  function ekGloss(film, i) { var f = EK_FILMS[film], k = f.o ? f.o[TARGET][i] : i, to = LANG === TARGET ? (TARGET === 'en' ? 'pl' : 'en') : LANG; return [f.g[TARGET][k], f.g[to][k]]; }
  function ekTip(h, b) {
    var tip = h.querySelector('.ek-tip'); h.querySelectorAll('.ek-w.on').forEach(function (x) { if (x !== b) x.classList.remove('on'); });
    if (!b || b.classList.contains('on')) { if (b) b.classList.remove('on'); tip.hidden = true; return; }
    var g = ekGloss(h.dataset.film, +b.dataset.w); b.classList.add('on'); tip.innerHTML = '<b>' + esc(g[1]) + '</b><small>' + esc(g[0]) + '</small>'; tip.hidden = false;
    var sc = h.querySelector('.ek-screen').getBoundingClientRect(), r = b.getClientRects()[0], w = tip.offsetWidth, x = Math.max(12, Math.min(sc.width - w - 12, r.left - sc.left + r.width / 2 - w / 2));
    var top = h.querySelector('.ek-sub').getBoundingClientRect().top; tip.style.left = x + 'px'; tip.style.bottom = (sc.bottom - top + 10) + 'px';
  }
  function ekFilm(h, film) {
    if (h.dataset.film === film) return; ekTip(h, null); h.dataset.film = film;
    h.querySelectorAll('.ek-fr').forEach(function (b) { b.classList.toggle('on', b.dataset.film === film); b.setAttribute('aria-pressed', String(b.dataset.film === film)); });
    h.querySelectorAll('.ek-sub [data-t]').forEach(function (s) { s.innerHTML = ekSeg(EK_FILMS[film].s[s.dataset.t]); });
    var old = h.querySelector('.ek-img'), im = old.cloneNode(false), p = '/assets/posters/s/' + film; im.removeAttribute('fetchpriority'); im.classList.add('nx'); im.srcset = p + '-360.webp 360w,' + p + '-600.webp 600w'; im.src = p + '-600.webp';
    var put = function () { if (h.dataset.film !== film) return; h.querySelectorAll('.ek-img.gone').forEach(function (x) { x.remove(); }); old = h.querySelector('.ek-img'); old.after(im); void im.offsetWidth; im.classList.remove('nx'); old.classList.add('gone'); setTimeout(function () { old.remove(); }, RM ? 0 : 650); };
    im.decode ? im.decode().then(put, put) : put();
  }
  function ekSync(h) { h.querySelectorAll('[data-tg]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tg === TARGET)); }); h.querySelectorAll('[data-sp]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sp === LANG)); }); }
  function ekBind(h) {
    ekSync(h); if (h._b) return; h._b = 1;
    h.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) { if (!e.target.closest('a')) ekTip(h, null); return; }
      h._touched = 1;
      if (b.classList.contains('ek-w')) ekTip(h, b);
      else if (b.dataset.film) ekFilm(h, b.dataset.film);
      else if (b.dataset.tg) { ekTip(h, null); setLangs(b.dataset.tg, LANG); }
      else if (b.dataset.sp) { ekTip(h, null); setLangs(TARGET, b.dataset.sp); }
    });
    /* один раз показуємо, що слова можна торкатися */
    setTimeout(function () { if (h._touched || !h.isConnected || scrollY > 200) return; var w = h.querySelector('.ek-sub [data-t="' + TARGET + '"] .ek-w[data-w="1"]'); if (w) ekTip(h, w); }, 1600);
  }
  /* --- міні-урок на головній: три справжні типи завдань --- */
  var EK_TRY = {
    en:{gap:['She', 'the door and saw the snow.', ['opened', 'opening', 'open']], ord:['This is a very old castle', ['a','castle','This','old','is','very']], cho:['A light goes on in the tower.', ['I go inside.', 'I wait by the lake.'], ['The door is open. Someone has made two cups of tea.', 'A boat comes closer. There is a letter in it, with your name.']]},
    pl:{gap:['Ona', 'drzwi i zobaczyła śnieg.', ['otworzyła', 'otworzyć', 'otwieram']], ord:['To jest bardzo stary zamek', ['zamek','bardzo','To','stary','jest']], cho:['W wieży zapala się światło.', ['Wchodzę do środka.', 'Czekam nad jeziorem.'], ['Drzwi są otwarte. Ktoś zrobił dwie herbaty.', 'Podpływa łódź. W środku jest list z twoim imieniem.']]},
    uk:{gap:['Вона', 'двері й побачила сніг.', ['відчинила', 'відчинити', 'відчиняю']], ord:['Це дуже старий замок', ['замок','старий','Це','дуже']], cho:['У вежі вмикається світло.', ['Я заходжу всередину.', 'Я чекаю біля озера.'], ['Двері відчинені. Хтось приготував два чаї.', 'Підпливає човен. У ньому лист із твоїм ім’ям.']]}
  };
  function ekTry(box) {
    var D = EK_TRY[TARGET], st = 0, n = 3;
    function head(k) { return '<div class="ek-tp" role="img" aria-label="' + (st + 1) + ' / ' + n + '">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < st ? 'd' : i === st ? 'n' : '') + '"></i>'; }).join('') + '</div><p class="ek-tk">' + k + '</p>'; }
    function done(msg) { var f = box.querySelector('.ek-tf'); f.innerHTML = '<span>' + msg + '</span><button type="button" class="x-btn x-btn-a">' + (st < n - 1 ? L('Далі', 'Dalej', 'Next') : L('Готово', 'Gotowe', 'Done')) + '</button>'; f.classList.add('on'); f.querySelector('button').onclick = function () { st++; draw(true); }; }
    function draw(focus) {
      if (st === 0) {
        box.innerHTML = head(L('Обери правильну форму', 'Wybierz poprawną formę', 'Pick the right form')) + '<p class="ek-tq" lang="' + TARGET + '">' + esc(D.gap[0]) + ' <u>&nbsp;</u> ' + esc(D.gap[1]) + '</p><div class="ek-to">' + [1, 0, 2].map(function (i) { return '<button type="button" data-i="' + i + '" lang="' + TARGET + '">' + esc(D.gap[2][i]) + '</button>'; }).join('') + '</div><div class="ek-tf" aria-live="polite"></div>';
        box.querySelectorAll('.ek-to button').forEach(function (b) { b.onclick = function () { if (+b.dataset.i) { b.classList.add('no'); b.disabled = true; return; } b.classList.add('ok'); var u = box.querySelector('u'); u.textContent = D.gap[2][0]; u.className = 'ok'; box.querySelectorAll('.ek-to button').forEach(function (x) { x.disabled = true; }); done(L('Так, це минулий час.', 'Tak, to czas przeszły.', 'Yes, that’s the past tense.')); }; });
      } else if (st === 1) {
        var ans = D.ord[0].split(' '), got = [];
        box.innerHTML = head(L('Склади репліку', 'Ułóż kwestię', 'Build the line')) + '<p class="ek-tl" aria-live="polite"></p><div class="ek-to ek-tw">' + D.ord[1].map(function (w, i) { return '<button type="button" data-i="' + i + '" lang="' + TARGET + '">' + esc(w) + '</button>'; }).join('') + '</div><div class="ek-tf" aria-live="polite"></div>';
        var line = box.querySelector('.ek-tl'), show = function () { line.innerHTML = got.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') || '<em>' + L('Торкайся слів по порядку', 'Dotykaj słów po kolei', 'Tap the words in order') + '</em>'; }; show();
        box.querySelectorAll('.ek-tw button').forEach(function (b) { b.onclick = function () { var w = D.ord[1][+b.dataset.i]; if (w !== ans[got.length]) { b.classList.remove('sh'); void b.offsetWidth; b.classList.add('sh'); return; } got.push(w); b.disabled = true; b.classList.add('used'); show(); if (got.length === ans.length) { line.classList.add('ok'); done(L('Репліка готова.', 'Kwestia gotowa.', 'The line is ready.')); } }; });
      } else if (st === 2) {
        box.innerHTML = head(L('Ти вирішуєш', 'Ty decydujesz', 'You decide')) + '<p class="ek-tq" lang="' + TARGET + '">' + esc(D.cho[0]) + '</p><div class="ek-to ek-tc">' + D.cho[1].map(function (w, i) { return '<button type="button" data-i="' + i + '" lang="' + TARGET + '">' + esc(w) + '</button>'; }).join('') + '</div><div class="ek-tf" aria-live="polite"></div>';
        box.querySelectorAll('.ek-tc button').forEach(function (b) { b.onclick = function () { box.querySelectorAll('.ek-tc button').forEach(function (x) { x.disabled = true; x.classList.toggle('ok', x === b); }); box.querySelector('.ek-tq').textContent = D.cho[2][+b.dataset.i]; done(L('У курсі герої пам’ятають твій вибір.', 'W kursie bohaterowie pamiętają twój wybór.', 'In the course, characters remember your choice.')); }; });
      } else {
        box.innerHTML = head(L('Три завдання позаду', 'Trzy zadania za tobą', 'Three tasks done')) + '<p class="ek-tq">' + L('Повний перший урок — 15 хвилин, без реєстрації.', 'Cała pierwsza lekcja — 15 minut, bez rejestracji.', 'The full first lesson takes 15 minutes, no sign-up.') + '</p><div class="ek-cta"><a class="x-btn x-btn-a" href="#/trial">' + L('Почати безкоштовний урок', 'Zacznij darmową lekcję', 'Start a free lesson') + '</a></div>';
      }
      if (focus) { var b0 = box.querySelector('.ek-to button, .ek-cta a'); if (b0) b0.focus({preventScroll:true}); }
    }
    draw();
  }
  function ekPlans(one, bundle, courses) {
    var li = function (a) { return '<ul>' + a.map(function (t) { return '<li>' + IC.check + t + '</li>'; }).join('') + '</ul>'; };
    return '<div class="ek-plans"><div class="ek-plan hot"><h3>' + L('Усі курси', 'Wszystkie kursy', 'All courses') + '</h3><div class="x-price">' + esc(bundle) + '</div>' + li([courses.length + ' ' + kursyN(courses.length) + L(' і всі нові прем’єри', ' i wszystkie nowe premiery', ' and every new release'), L('Англійська, польська й українська', 'Angielski, polski i ukraiński', 'English, Polish and Ukrainian'), L('Доступ назавжди, без підписки', 'Dostęp na zawsze, bez subskrypcji', 'Lifetime access, no subscription')]) + '<button type="button" class="x-btn x-btn-a" data-buy-bundle>' + L('Купити всі курси', 'Kup wszystkie kursy', 'Buy all courses') + '</button></div>' +
      '<div class="ek-plan"><h3>' + L('Один курс', 'Jeden kurs', 'One course') + '</h3><div class="x-price"><small>' + L('від ', 'od ', 'from ') + '</small>' + esc(one) + '</div>' + li([L('Усі 36 уроків курсу', 'Wszystkie 36 lekcji kursu', 'All 36 lessons of the course'), L('Сертифікат після іспиту', 'Certyfikat po egzaminie', 'Certificate after the exam'), L('Доступ назавжди', 'Dostęp na zawsze', 'Lifetime access')]) + '<a class="x-btn x-btn-g" href="#/catalog">' + L('Обрати курс', 'Wybierz kurs', 'Choose a course') + '</a></div></div>' +
      '<p class="x-pay">' + L('Картка, BLIK, Apple Pay, Google Pay.', 'Karta, BLIK, Apple Pay, Google Pay.', 'Card, BLIK, Apple Pay, Google Pay.') + ' <a href="#/gift">' + L('Подарувати курс', 'Podaruj kurs', 'Gift a course') + '</a></p>';
  }
  function viewHomeE() {
    var hero = EK_HERO; if (!hero) return viewHomeX();
    $app.setAttribute('data-live', '1'); var page = $app.querySelector('.x-ek');
    if (!page || !hero.isConnected || hero.parentNode !== page) { page = document.createElement('div'); page.className = 'x x-ek'; $app.innerHTML = ''; page.appendChild(hero); $app.appendChild(page); }
    [].slice.call($app.children).forEach(function (n) { if (n !== page) n.remove(); }); /* SEO-текст був потрібен лише до запуску */
    ekBind(hero);
    return API.listCourses(false).then(function (courses) {
      if (!page.isConnected) return;
      while (hero.nextSibling) hero.nextSibling.remove();
      var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł', paid = courses.filter(function (c) { return !isFreeCourse(c); });
      var one = paid.map(function (c) { return c.price || ''; }).sort(function (a, b) { return parseFloat(a) - parseFloat(b); })[0] || '49 zł';
      var lessons = courses.reduce(function (s, c) { return s + (c.lessons_count || 0); }, 0);
      var more = [[L('Слухаєш і повторюєш', 'Słuchasz i powtarzasz', 'Listen and repeat'), L('Мікрофон порівнює твою вимову з реплікою.', 'Mikrofon porównuje twoją wymowę z kwestią.', 'The mic compares your pronunciation with the line.')],
        [L('Слова повертаються вчасно', 'Słówka wracają na czas', 'Words come back on time'), L('Нове слово з’явиться знову перед тим, як ти його забудеш.', 'Nowe słówko wróci, zanim zdążysz je zapomnieć.', 'A new word reappears just before you’d forget it.')],
        [L('Пишеш як герой', 'Piszesz jako bohater', 'Write as a character'), L('Лист, щоденник або репортаж зі світу фільму.', 'List, dziennik albo reportaż ze świata filmu.', 'A letter, a diary or a report from the film’s world.')]];
      var o = document.createElement('div'); o.className = 'ek-rest';
      o.innerHTML = '<section class="x-sec ek-films"><div class="x-head"><h2 class="x-h2">' + L('Обери свою історію', 'Wybierz swoją historię', 'Pick your story') + '</h2><p class="ek-sum">' + courses.length + ' ' + kursyN(courses.length) + ', ' + lessons + ' ' + L('уроків, рівні A1–C1', 'lekcji, poziomy A1–C1', 'lessons, levels A1–C1') + '</p></div><div class="ek-rail" tabindex="0" role="region" aria-label="' + esc(L('Курси', 'Kursy', 'Courses')) + '">' + courses.map(function (c) { return card(c); }).join('') + '</div><a class="x-link" href="#/catalog">' + L('Увесь каталог', 'Cały katalog', 'Full catalogue') + IC.arrow + '</a></section>' +
        '<section class="x-sec ek-try"><div class="ek-try-t"><h2 class="x-h2">' + L('Спробуй просто тут', 'Spróbuj od razu', 'Try it right here') + '</h2><p class="ek-lead">' + L('Три завдання зі справжнього уроку. Займе хвилину.', 'Trzy zadania z prawdziwej lekcji. Zajmie to minutę.', 'Three tasks from a real lesson. It takes a minute.') + '</p><dl>' + more.map(function (m) { return '<div><dt>' + m[0] + '</dt><dd>' + m[1] + '</dd></div>'; }).join('') + '</dl></div><div class="ek-task" id="ekTask"></div></section>' +
        '<section class="x-sec" id="pricing"><div class="x-head"><h2 class="x-h2">' + L('Платиш один раз', 'Płacisz raz', 'Pay once') + '</h2></div>' + ekPlans(one, bundle, courses) + '</section>' +
        '<section class="x-sec x-faq"><h2 class="x-h2">' + L('Питання', 'Pytania', 'Questions') + '</h2>' + (typeof faqHtml === 'function' ? faqHtml() : '') + '</section>';
      page.appendChild(o); ekTry(o.querySelector('#ekTask')); life(page);
    });
  }

  /* ---------- кабінет: абонемент, корінці квитків, штампи ---------- */
  function cabE() {
    var pg = $app.querySelector('.page'), dash = pg && pg.querySelector('.dash'); if (!USER || !dash || $app.querySelector('.cb')) return;
    var g = function (q) { return pg.querySelector(q); }, name = USER.name || first(USER.email);
    var folds = [].slice.call(pg.querySelectorAll('.cfold')), key = g('#keyForm'), tabs = g('.cabtabs'), main = g('.dmain'), search = g('#mySearch'), none = g('.cf-none'), recent = g('.done-list');
    var box = document.createElement('div'); box.className = 'cb';
    box.innerHTML = '<header class="cb-pass"><div><p>' + L('Абонемент', 'Karnet', 'Season pass') + '</p><h1>' + esc(name) + '</h1><small>' + esc(USER.email || '') + '</small></div><dl id="cbN"><div><dt>…</dt><dd>' + L('уроків', 'lekcji', 'lessons') + '</dd></div></dl></header>' +
      '<div class="cb-g"><div class="cb-c"><section class="cb-films"><h2>' + L('Твої фільми', 'Twoje filmy', 'Your films') + '</h2></section><section class="cb-rec"><h2>' + L('Останні сеанси', 'Ostatnie seanse', 'Recent screenings') + '</h2></section></div>' +
      '<div class="cb-c"><section class="cb-st"><h2>' + L('Штампи', 'Pieczątki', 'Stamps') + '</h2><div class="cb-sheet"></div><p><a href="#/achievements">' + L('Усі нагороди й сертифікати', 'Wszystkie nagrody i certyfikaty', 'All rewards and certificates') + '</a></p></section><section class="cb-key"><h2>' + L('Є ключ?', 'Masz klucz?', 'Got a key?') + '</h2></section></div><section class="cb-rest"></section></div>' +
      '<nav class="cb-nav" aria-label="' + esc(L('Ще', 'Więcej', 'More')) + '">' + [['#/friends', L('Друзі', 'Znajomi', 'Friends')], ['#/top', L('Рейтинг', 'Ranking', 'Leaderboard')], ['#/class', L('Моя група', 'Moja grupa', 'My group')], ['#/gift', L('Подарувати курс', 'Podaruj kurs', 'Gift a course')], ['#/support', L('Підтримка', 'Pomoc', 'Support')]].map(function (x) { return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>';
    var fl = box.querySelector('.cb-films'); if (tabs) fl.appendChild(tabs); if (search) fl.appendChild(search);
    if (folds.length) folds.forEach(function (d) { fl.appendChild(d); }); else fl.insertAdjacentHTML('beforeend', '<p class="cb-empty">' + L('Тут з’являться корінці твоїх квитків. ', 'Tu pojawią się odcinki twoich biletów. ', 'Your ticket stubs will appear here. ') + '<a href="#/trial">' + L('Почни з безкоштовного уроку «Гаррі Поттера»', 'Zacznij od darmowej lekcji „Harry’ego Pottera”', 'Start with the free Harry Potter lesson') + '</a></p>');
    if (none) fl.appendChild(none);
    var kf = box.querySelector('.cb-key'); if (key) kf.appendChild(key);
    if (recent) box.querySelector('.cb-rec').appendChild(recent);
    /* решта (роботи, питання викладачу, налаштування пошти) лишається зі своєю логікою */
    [].slice.call(main.children).forEach(function (n) { if (n.matches('.today-wrap,.quicklinks,.stats,.rows,.eyebrow')) n.hidden = true; });
    main.classList.add('cb-main'); box.querySelector('.cb-rest').appendChild(main);
    $app.innerHTML = ''; var w = document.createElement('div'); w.className = 'x cb-page'; w.appendChild(box); $app.appendChild(w);
    API.listCourses(true).then(function (cs) { folds.forEach(function (d) { var a = d.querySelector('.cf-open'), id = a && a.getAttribute('href').split('/')[2], c = cs.filter(function (x) { return x.id === id; })[0]; if (c && EK_TINT[c.slug]) d.style.setProperty('--tint', EK_TINT[c.slug]); }); });
    return Promise.all([loadActivity().catch(function () { return {days:{}, streak:0, best:0}; }), Promise.all(LANGS.map(function (l) { return API.myProgress(l).catch(function () { return []; }); })), srsRows().catch(function () { return {}; }), API.myEnrollments().catch(function () { return []; })]).then(function (r) {
      var a = r[0], n = r[1].reduce(function (s, p) { return s + p.length; }, 0), w2 = Object.keys(r[2] || {}).length, perf = r[1].some(function (ps) { return ps.some(function (p) { return +p.score >= 100; }); }), dn = Object.keys(a.days).length;
      box.querySelector('#cbN').innerHTML = [[n, L('уроків', 'lekcji', 'lessons')], [w2, L('слів у пам’яті', 'słówek w pamięci', 'words kept')], [dn, L('днів у залі', 'dni na sali', 'days in the hall')]].map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
      var lg = ARC_LEAGUES.filter(function (x) { return n >= x[0]; }).pop(), nx = ARC_LEAGUES[ARC_LEAGUES.indexOf(lg) + 1];
      box.querySelector('.cb-pass').insertAdjacentHTML('beforeend', '<p class="cb-lg"><a href="#/top">' + esc(lg[2]) + '</a>' + (nx ? ', ' + L('до наступної ще ', 'do następnej jeszcze ', 'next one in ') + (nx[0] - n) + ' ' + L('уроків', 'lekcji', 'lessons') : '') + '</p>');
      var st = [[L('Перший сеанс', 'Pierwszy seans', 'First screening'), L('1 урок', '1 lekcja', '1 lesson'), n >= 1], [L('Кіноман', 'Kinoman', 'Movie buff'), L('10 уроків', '10 lekcji', '10 lessons'), n >= 10], [L('Тиждень у залі', 'Tydzień na sali', 'A week in'), L('7 днів поспіль', '7 dni z rzędu', '7 days in a row'), a.best >= 7], [L('Без дублів', 'Bez dubli', 'One take'), L('урок на 100%', 'lekcja na 100%', 'a 100% lesson'), perf], [L('Словник', 'Słownik', 'Word hoard'), L('100 слів', '100 słów', '100 words'), w2 >= 100], [L('Марафонець', 'Maratończyk', 'Marathoner'), L('50 уроків', '50 lekcji', '50 lessons'), n >= 50], [L('Колекціонер', 'Kolekcjoner', 'Collector'), L('3 курси', '3 kursy', '3 courses'), r[3].length >= 3], [L('Місяць без пауз', 'Miesiąc bez przerw', 'Non-stop month'), L('30 днів поспіль', '30 dni z rzędu', '30 days in a row'), a.best >= 30]];
      box.querySelector('.cb-sheet').innerHTML = st.map(function (x, i) { return '<div class="cb-s' + (x[2] ? ' on' : '') + ' s' + i + '"><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></div>'; }).join('');
    });
  }

  /* ---------- podpięcie widoków ---------- */
  var OLD_ONCE = false;
  var _home = viewHome, _cat = viewCatalog, _course = viewCourse, _cab = viewCabinet;
  viewHome = function () { return USER ? viewDashX().then(arcDash) : R.hasAttribute('data-ek') ? viewHomeE() : viewHomeX().then(arcHome); };
  /* «Аркада»: парад улюбленців курсів у hero головної та на дашборді */
  function arcParade(courses) {
    var seen = {}, out = '';
    courses.forEach(function (c, i) { var E = ecoOf(c); if (!E || !E.pet || !E.pet.sp || seen[E.pet.sp]) return; seen[E.pet.sp] = 1;
      out += '<a class="arc-pp" href="#/course/' + esc(c.id) + '" style="--pd:' + (Object.keys(seen).length * 0.18).toFixed(2) + 's" title="' + esc(tr(c, 'title')) + '">' + MLPET.svg(E.pet.sp, 2, 'happy', null) + '<span>' + esc(tr(c, 'title')) + '</span></a>'; });
    return out ? '<div class="arc-parade" aria-label="' + esc(L('Улюбленці курсів', 'Zwierzaki kursów', 'Course pets')) + '">' + out + '</div>' : '';
  }
  function arcHome() {
    if (!R.hasAttribute('data-arc') || !window.MLPET) return;
    return API.listCourses(false).then(function (cs) { var h = $app.querySelector('.x-hero-in'); if (!h || h.querySelector('.arc-parade')) return; var n = h.querySelector('.x-cta-note') || h.querySelector('.x-cta'); if (n) n.insertAdjacentHTML('afterend', arcParade(cs)); else h.insertAdjacentHTML('beforeend', arcParade(cs)); });
  }
  function arcDash() { return arcProgress($app.querySelector('.x-dash .x-tiles'), 'afterend'); }
  /* «Аркада»: щоденні квести, ліга й досягнення — тільки з наявних даних (активність, прогрес, слова, курси) */
  var ARC_LEAGUES = [[0, '🥉', L('Бронзова ліга', 'Liga brązowa', 'Bronze league')], [10, '🥈', L('Срібна ліга', 'Liga srebrna', 'Silver league')], [30, '🥇', L('Золота ліга', 'Liga złota', 'Gold league')], [60, '💎', L('Діамантова ліга', 'Liga diamentowa', 'Diamond league')], [120, '👑', L('Легенда кіно', 'Legenda kina', 'Cinema legend')]];
  function arcProgress(anchor, where) {
    if (!R.hasAttribute('data-arc') || !USER || !anchor || document.getElementById('arcProg')) return;
    var box = document.createElement('section'); box.id = 'arcProg'; box.className = 'x-sec arc-prog';
    box.innerHTML = '<div class="arc-pg-sk"></div>'; anchor.insertAdjacentElement(where, box);
    return Promise.all([loadActivity().catch(function () { return {days:{}, streak:0, best:0, today:{l:0, r:0}}; }),
      Promise.all(LANGS.map(function (l) { return API.myProgress(l).catch(function () { return []; }); })),
      srsRows().catch(function () { return {}; }), API.myEnrollments().catch(function () { return []; })]).then(function (r) {
      var a = r[0], nDone = r[1].reduce(function (s2, p) { return s2 + p.length; }, 0), nWords = Object.keys(r[2] || {}).length, nCourses = (r[3] || []).length, g = goalOf();
      var perfect = r[1].some(function (ps) { return ps.some(function (p) { return +p.score >= 100; }); });
      var q = [
        {i:'🎬', t:L('Пройди урок', 'Przejdź lekcję', 'Finish a lesson'), v:a.today.l, n:Math.max(1, g.l), xp:20},
        {i:'🧠', t:L('Повтори слова', 'Powtórz słówka', 'Review words'), v:a.today.r, n:Math.max(1, g.r), xp:15},
        {i:'🔥', t:L('Збережи серію', 'Utrzymaj serię', 'Keep your streak'), v:a.days[todayStr()] ? 1 : 0, n:1, xp:10}
      ];
      var qDone = q.filter(function (x) { return x.v >= x.n; }).length;
      var lg = ARC_LEAGUES.filter(function (x) { return nDone >= x[0]; }).pop(), nx = ARC_LEAGUES[ARC_LEAGUES.indexOf(lg) + 1];
      var ach = [
        ['🎟️', L('Перший сеанс', 'Pierwszy seans', 'First screening'), L('1 урок', '1 lekcja', '1 lesson'), nDone >= 1],
        ['🍿', L('Кіноман', 'Kinoman', 'Movie buff'), L('10 уроків', '10 lekcji', '10 lessons'), nDone >= 10],
        ['🎞️', L('Марафонець', 'Maratończyk', 'Marathoner'), L('50 уроків', '50 lekcji', '50 lessons'), nDone >= 50],
        ['🔥', L('Тиждень у кадрі', 'Tydzień w kadrze', 'A week on screen'), L('серія 7 днів', 'seria 7 dni', '7-day streak'), a.best >= 7],
        ['🌋', L('Місяць без пауз', 'Miesiąc bez przerw', 'A month non-stop'), L('серія 30 днів', 'seria 30 dni', '30-day streak'), a.best >= 30],
        ['📚', L('Словник', 'Słownik', 'Word hoard'), L('100 слів', '100 słów', '100 words'), nWords >= 100],
        ['⭐', L('Без жодної помилки', 'Bez żadnego błędu', 'Flawless'), L('урок на 100%', 'lekcja na 100%', 'a 100% lesson'), perfect],
        ['🎫', L('Колекціонер', 'Kolekcjoner', 'Collector'), L('3 курси', '3 kursy', '3 courses'), nCourses >= 3]
      ];
      var got = ach.filter(function (x) { return x[3]; }).length;
      box.innerHTML = '<div class="arc-pg">' +
        '<div class="arc-pg-c arc-quests"><div class="arc-pg-h"><span>⚡ ' + L('Щоденні квести', 'Codzienne zadania', 'Daily quests') + '</span><em>' + qDone + ' / 3</em></div>' +
          q.map(function (x) { var p = Math.min(1, x.v / x.n), ok = p >= 1; return '<div class="arc-q' + (ok ? ' ok' : '') + '"><span class="arc-q-i">' + (ok ? '✅' : x.i) + '</span><div class="arc-q-b"><b>' + esc(x.t) + '</b><div class="arc-q-bar"><i style="--p:' + (p * 100).toFixed(0) + '%"></i></div></div><span class="arc-q-n">' + Math.min(x.v, x.n) + '/' + x.n + '</span><span class="arc-q-xp">+' + x.xp + ' XP</span></div>'; }).join('') +
          (qDone === 3 ? '<p class="arc-q-all">🎉 ' + L('Усі квести на сьогодні виконано!', 'Wszystkie zadania na dziś zrobione!', 'All quests done for today!') + '</p>' : '') + '</div>' +
        '<a class="arc-pg-c arc-league" href="#/top"><div class="arc-pg-h"><span>🏆 ' + L('Ліга', 'Liga', 'League') + '</span><em>' + L('рейтинг', 'ranking', 'ranking') + ' →</em></div>' +
          '<div class="arc-lg"><span class="arc-lg-i">' + lg[1] + '</span><div><b>' + esc(lg[2]) + '</b><small>' + nDone + ' ' + L('уроків пройдено', 'lekcji zaliczonych', 'lessons done') + '</small></div></div>' +
          (nx ? '<div class="arc-q-bar big"><i style="--p:' + ((nDone - lg[0]) / (nx[0] - lg[0]) * 100).toFixed(0) + '%"></i></div><small class="arc-lg-n">' + L('До ліги', 'Do ligi', 'To') + ' ' + nx[1] + ' ' + L('ще ', 'jeszcze ', '· ') + (nx[0] - nDone) + ' ' + L('уроків', 'lekcji', 'lessons') + '</small>' : '<small class="arc-lg-n">' + L('Найвища ліга!', 'Najwyższa liga!', 'Top league!') + '</small>') +
          '<div class="arc-flame"><span>🔥</span><b>' + a.streak + '</b><small>' + L('днів поспіль · рекорд', 'dni z rzędu · rekord', 'day streak · best') + ' ' + a.best + '</small></div></a>' +
        '<div class="arc-pg-c arc-ach"><div class="arc-pg-h"><span>🎖️ ' + L('Досягнення', 'Osiągnięcia', 'Achievements') + '</span><em>' + got + ' / ' + ach.length + '</em></div><div class="arc-ach-g">' +
          ach.map(function (x, i) { return '<div class="arc-a' + (x[3] ? ' on' : '') + '" style="--ad:' + (i * 60) + 'ms" title="' + esc(x[1] + ' — ' + x[2]) + '"><span>' + (x[3] ? x[0] : '🔒') + '</span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div>'; }).join('') + '</div></div>' +
      '</div>';
    });
  }
  viewCatalog = function () { return viewCatalogX(); };
  /* cennik: aktualne ceny (kurs + pakiet), płatność przez Stripe */
  viewPricing = function () {
    return API.listCourses(false).then(function (courses) {
      var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł';
      var paid = courses.filter(function (c) { return !isFreeCourse(c); });
      var one = (paid[0] || {}).price || '49 zł';
      if (R.hasAttribute('data-ek')) { one = paid.map(function (c) { return c.price || ''; }).sort(function (a, b) { return parseFloat(a) - parseFloat(b); })[0] || one; $app.innerHTML = '<div class="x"><section class="x-sec" id="pricing"><div class="x-head"><div><span class="x-k" hidden></span><h2 class="x-h2">' + L('Платиш один раз', 'Płacisz raz', 'Pay once') + '</h2></div></div>' + ekPlans(one, bundle, courses) + '</section><section class="x-sec x-faq"><h2 class="x-h2">' + L('Питання', 'Pytania', 'Questions') + '</h2>' + (typeof faqHtml === 'function' ? faqHtml() : '') + '</section></div>'; life($app); return; }
      $app.innerHTML = '<div class="x"><section class="x-sec" id="pricing"><div class="x-head"><div><span class="x-k">' + L('Ціни', 'Cennik', 'Pricing') + '</span><h2 class="x-h2">' + L('Платиш один раз. Назавжди.', 'Płacisz raz. Na zawsze.', 'Pay once. Keep it forever.') + '</h2></div></div><div class="x-plans">' +
        '<div class="x-plan" data-r data-tilt><span class="x-k">' + L('Один курс', 'Jeden kurs', 'One course') + '</span><div class="x-price">' + esc(one) + '</div><ul><li>' + IC.check + L('Усі уроки курсу', 'Wszystkie lekcje kursu', 'Every lesson in the course') + '</li><li>' + IC.check + L('Пробний урок «Гаррі Поттера» безкоштовно', 'Darmowa lekcja próbna „Harry’ego Pottera”', 'Free Harry Potter trial lesson') + '</li><li>' + IC.check + L('Сертифікат', 'Certyfikat', 'Certificate') + '</li><li>' + IC.check + L('Доступ назавжди', 'Dostęp na zawsze', 'Lifetime access') + '</li></ul><a class="x-btn x-btn-g" href="#/catalog">' + L('Обрати курс', 'Wybierz kurs', 'Choose a course') + '</a></div>' +
        '<div class="x-plan hot" data-r data-tilt style="--d:120ms"><span class="x-badge">' + L('Найвигідніше', 'Najkorzystniej', 'Best value') + '</span><span class="x-k">' + L('Усі курси', 'Wszystkie kursy', 'All courses') + '</span><div class="x-price">' + esc(bundle) + '</div><ul><li>' + IC.check + courses.length + ' ' + kursyN(courses.length) + L(' + нові прем’єри', ' + nowe premiery', ' + new releases') + '</li><li>' + IC.check + L('Англійська, польська, українська', 'Angielski, polski, ukraiński', 'English, Polish, Ukrainian') + '</li><li>' + IC.check + L('Без підписки', 'Bez subskrypcji', 'No subscription') + '</li></ul><button type="button" class="x-btn x-btn-a" data-buy-bundle>' + L('Купити пакет', 'Kup pakiet', 'Buy the bundle') + '</button></div>' +
        '</div><p class="x-pay">' + L('Картка · Apple Pay · Google Pay', 'Karta · Apple Pay · Google Pay', 'Card · Apple Pay · Google Pay') + ' · <a href="#/gift">' + L('Подарувати курс', 'Podaruj kurs', 'Gift a course') + '</a></p></section>' +
        '<section class="x-sec x-faq">' + (typeof faqHtml === 'function' ? faqHtml() : '') + '</section></div>';
      life($app);
    });
  };
  /* zakup klucza: te same ceny co w cenniku (stary widok miał inne plany i przyciski prowadzące w kółko na #/buy) */
  viewBuy = function () {
    return viewPricing().then(function () {
      var k = $app.querySelector('#pricing .x-k'), h = $app.querySelector('#pricing .x-h2'), pay = $app.querySelector('#pricing .x-pay');
      if (k) k.textContent = L('Купівля доступу', 'Zakup dostępu', 'Get access');
      if (h) h.textContent = L('Як отримати доступ до курсу', 'Jak uzyskać dostęp do kursu', 'How to get access to a course');
      var info = String(LS().buy_info || '').trim();
      if (pay) pay.insertAdjacentHTML('afterend', '<div class="x-plans x-buyhow" style="margin-top:22px">' +
        '<div class="x-plan"><span class="x-k">' + L('Як це працює', 'Jak to działa', 'How it works') + '</span><ul>' +
          '<li>' + IC.check + L('Обери курс або пакет і заплати онлайн (картка, BLIK, Przelewy24).', 'Wybierz kurs lub pakiet i zapłać online (karta, BLIK, Przelewy24).', 'Pick a course or the bundle and pay online (card, BLIK, Przelewy24).') + '</li>' +
          '<li>' + IC.check + L('Курс одразу з’явиться в твоєму кабінеті — ключ вводити не треба.', 'Kurs od razu pojawi się na Twoim koncie — bez wpisywania klucza.', 'The course appears in your account right away, no key needed.') + '</li>' +
          (info ? '<li>' + IC.check + L('Інший спосіб: ', 'Inny sposób: ', 'Another way: ') + esc(info) + '</li>' : '') +
        '</ul></div>' +
        '<div class="x-plan" data-r style="--d:120ms"><span class="x-k">' + L('Уже маєш ключ?', 'Masz już klucz?', 'Already have a key?') + '</span><ul><li>' + IC.check + L('Активуй його в особистому кабінеті.', 'Aktywuj go w swoim koncie.', 'Activate it in your account.') + '</li></ul>' +
          '<a class="x-btn x-btn-g" href="' + (USER ? '#/cabinet' : '#/register') + '">' + (USER ? L('Перейти до кабінету', 'Przejdź do konta', 'Go to my account') : L('Створити кабінет', 'Załóż konto', 'Create an account')) + '</a></div></div>');
      life($app);
    });
  };
  viewCourse = function (id) { if (OLD_ONCE) { OLD_ONCE = false; return _course(id); } return viewCourseX(id); };
  viewCabinet = function () { return Promise.resolve(_cab()).then(function () { try { return R.hasAttribute('data-ek') ? cabE() : cabHero(); } catch (e) { console.warn(e); } }); };
  /* inne strony: tylko animacja pojawiania */
  var _route = route;
  window.addEventListener('hashchange', function () { setTimeout(function () { if (!$app.querySelector('.x')) { scrollFns = scrollFns.filter(function () { return false; }); life($app); } }, 400); });
  /* przełącznik w stopce */
  document.addEventListener('DOMContentLoaded', addSwitch); setTimeout(addSwitch, 1500);
  function addSwitch() { var f = document.querySelector('footer'); if (!f || document.getElementById('xSw')) return; var a = document.createElement('a'); a.id = 'xSw'; a.href = '#'; a.className = 'x-sw'; a.textContent = L('Повернути старий вигляд', 'Wróć do starego wyglądu', 'Back to the old look'); a.onclick = function (e) { e.preventDefault(); lsSet('ml_v5', '0'); location.reload(); }; if (R.hasAttribute('data-ek')) { a.textContent = L('Попередній вигляд', 'Poprzedni wygląd', 'Previous look'); a.onclick = function (e) { e.preventDefault(); lsSet('ml_ek', '0'); location.reload(); }; f.appendChild(a); return; } f.appendChild(a); var n = document.createElement('a'); n.href = '#'; n.className = 'x-sw'; n.style.marginRight = '14px'; n.textContent = L('Новий вигляд', 'Nowy wygląd', 'New look'); n.onclick = function (e) { e.preventDefault(); lsSet('ml_ek', '1'); location.reload(); }; f.appendChild(n); var b = document.createElement('a'); b.id = 'arcSw'; b.href = '#'; b.className = 'x-sw'; var on = R.hasAttribute('data-arc'); b.textContent = on ? L('Дизайн «Кіноніч»', 'Wygląd «Kinowa noc»', '«Movie night» look') : L('Дизайн «Аркада» 🎮', 'Wygląd «Arkada» 🎮', '«Arcade» look 🎮'); b.style.marginLeft = '14px'; b.onclick = function (e) { e.preventDefault(); lsSet('ml_arc', on ? '0' : '1'); location.reload(); }; f.appendChild(b); }

  /* =================== «СУБТИТРИ»: сторінки у вигляді кіно (html[data-sub]) =================== */
  if (R.hasAttribute('data-sub')) (function () {
    var SL = function (u, p, e) { return L(u, p, e); };
    var bg = function (c) { var s = c && c.slug ? 'assets/posters/s/' + c.slug + '-600.webp' : ''; return s ? 'url("' + s + '")' : 'none'; };
    var pl = function (n, one, few, many) { n = Math.abs(n); var m10 = n % 10, m100 = n % 100; return LANG === 'en' ? (n === 1 ? one : many) : m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many; };
    var lessonsW = function (n) { return n + ' ' + pl(n, SL('урок', 'lekcja', 'lesson'), SL('уроки', 'lekcje', 'lessons'), SL('уроків', 'lekcji', 'lessons')); };
    var kind = function (c) { return /serial|series|серіал|s\d/i.test((c.kind || c.type || '') + ' ' + (c.slug || '')) ? SL('Серіал', 'Serial', 'Series') : SL('Фільм', 'Film', 'Film'); };
    var lvl = function (c) { return esc(c.level || c.lvl || ''); };
    function rail(cs, prog) {
      return '<div class="sf-rail">' + cs.map(function (c) { var p = prog && prog[c.id];
        return '<a class="sf-pc" href="#/course/' + esc(c.id) + '"><span class="sf-pc-i">' + pst(c) + (lvl(c) ? '<em class="sf-lv">' + lvl(c) + '</em>' : '') + '</span>' +
          (p ? '<span class="sf-bar" style="--p:' + Math.round(p.d / Math.max(1, p.n) * 100) + '%"><i></i></span>' : '') +
          '<b>' + esc(tr(c, 'title')) + '</b><small>' + (p ? SL('Урок', 'Lekcja', 'Lesson') + ' ' + Math.min(p.n, p.d + 1) + ' ' + SL('з', 'z', 'of') + ' ' + p.n : kind(c) + ', ' + lessonsW(+c.lessons_count || 0)) + '</small></a>'; }).join('') + '</div>';
    }
    /* ---------- головна після входу: «сеанс триває» ---------- */
    function viewDashS() {
      return Promise.all([API.listCourses(false), API.myEnrollments().catch(function () { return []; }), API.myProgress().catch(function () { return []; })]).then(function (r) {
        var courses = r[0], enr = r[1], done = {}; r[2].forEach(function (p) { done[p.lesson_id] = p; });
        var mine = courses.filter(function (c) { return enr.indexOf(c.id) > -1 || isFreeCourse(c); }), other = courses.filter(function (c) { return mine.indexOf(c) < 0; });
        var name = first(USER.name || USER.email), hr = new Date().getHours();
        var hi = hr < 12 ? SL('Доброго ранку', 'Dzień dobry', 'Good morning') : hr < 18 ? SL('Добрий день', 'Dzień dobry', 'Good afternoon') : SL('Добрий вечір', 'Dobry wieczór', 'Good evening');
        var feat = mine[0] || courses[0];
        $app.innerHTML = '<div class="x sf-dash">' +
          '<section class="sf-show" id="sfShow" style="--bg:' + bg(feat) + '"><div class="sf-show-in"><p class="sf-hi">' + esc(hi) + ', ' + esc(name) + '</p><div id="sfNow"><h1 class="sf-t">' + esc(tr(feat, 'title')) + '</h1></div></div></section>' +
          '<section class="sf-week" id="sfWeek" aria-label="' + esc(SL('Твій тиждень', 'Twój tydzień', 'Your week')) + '"></section>' +
          (mine.length ? '<section class="sf-sec"><h2 class="sf-h">' + SL('Твої фільми', 'Twoje filmy', 'Your films') + '</h2><div id="sfMine">' + rail(mine, null) + '</div></section>' : '') +
          (other.length ? '<section class="sf-sec"><h2 class="sf-h">' + SL('Ще в прокаті', 'Jeszcze na ekranach', 'Also showing') + '</h2>' + rail(other, null) + '</section>' : '') +
          '<nav class="sf-more" aria-label="' + esc(SL('Ще', 'Więcej', 'More')) + '">' + [['#/words', SL('Словник', 'Słownik', 'Words')], ['#/chats', SL('Чати з героями', 'Czaty z bohaterami', 'Chats with characters')], ['#/guide', SL('Граматика', 'Gramatyka', 'Grammar')], ['#/test', SL('Тест рівня', 'Test poziomu', 'Level test')], ['#/top', SL('Рейтинг', 'Ranking', 'Leaderboard')], ['#/cabinet', SL('Кабінет', 'Konto', 'Account')]].map(function (x) { return '<a href="' + x[0] + '">' + esc(x[1]) + '</a>'; }).join('') + '</nav>' +
        '</div>';
        /* наступний урок */
        var best = null, progMap = {};
        Promise.all(mine.map(function (c) { return API.listLessonsIdx(c.id).then(function (ls) {
          var d = ls.filter(function (l) { return done[l.id]; }).length, nx = ls.filter(function (l) { return !done[l.id] && lessonTasks(l); })[0];
          progMap[c.id] = {d:d, n:ls.length};
          if (nx && (!best || (d > 0 && !best.d))) best = {c:c, l:nx, d:d, n:ls.length};
        }).catch(function () {}); })).then(function () {
          var m = document.getElementById('sfMine'); if (m) m.innerHTML = rail(mine, progMap);
          var box = document.getElementById('sfNow'), show = document.getElementById('sfShow'); if (!box) return;
          if (best) {
            show.style.setProperty('--bg', bg(best.c));
            box.innerHTML = '<p class="sf-k">' + (best.d ? SL('Ти зупинився тут', 'Tu skończyłeś', 'You stopped here') : SL('Перший сеанс', 'Pierwszy seans', 'First screening')) + '</p>' +
              '<h1 class="sf-t">' + esc(tr(best.c, 'title')) + '</h1>' +
              '<p class="sf-sub">' + SL('Урок', 'Lekcja', 'Lesson') + ' ' + best.l.num + '. ' + esc(tr(best.l, 'title')) + (lGram(best.l) ? ' <span>' + esc(lGram(best.l)) + '</span>' : '') + '</p>' +
              '<div class="sf-player"><a class="sf-play" href="#/lesson/' + esc(best.l.id) + '" aria-label="' + esc(SL('Дивитися урок', 'Oglądaj lekcję', 'Watch lesson')) + '"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></a>' +
              '<div class="sf-track"><span class="sf-bar" style="--p:' + Math.round(best.d / Math.max(1, best.n) * 100) + '%"><i></i></span><small>' + best.d + ' / ' + best.n + '</small></div>' +
              '<a class="x-btn x-btn-a" href="#/lesson/' + esc(best.l.id) + '">' + (best.d ? SL('Продовжити', 'Kontynuuj', 'Continue') : SL('Дивитися урок', 'Oglądaj lekcję', 'Watch lesson')) + ' ' + best.l.num + '</a></div>';
          } else {
            box.innerHTML = '<p class="sf-k">' + SL('Обери фільм', 'Wybierz film', 'Pick a film') + '</p><h1 class="sf-t">' + esc(tr(feat, 'title')) + '</h1><p class="sf-sub">' + (feat.free_first !== false ? SL('Перший урок безкоштовний.', 'Pierwsza lekcja jest darmowa.', 'The first lesson is free.') : SL('Спробуй безкоштовно перший урок «Гаррі Поттера».', 'Wypróbuj za darmo pierwszą lekcję „Harry’ego Pottera”.', 'Try the first Harry Potter lesson for free.')) + '</p><div class="sf-player"><a class="x-btn x-btn-a" href="#/course/' + esc(feat.id) + '">' + SL('Відкрити курс', 'Otwórz kurs', 'Open course') + '</a><a class="x-btn x-btn-g" href="#/catalog">' + SL('Усі фільми', 'Wszystkie filmy', 'All films') + '</a></div>';
          }
        });
        /* тиждень: 7 квитків */
        Promise.all([loadActivity().catch(function () { return {days:{}, streak:0, best:0}; }), srsRows().catch(function () { return {}; })]).then(function (x) {
          var a = x[0], rows = x[1], t = todayStr(), due = Object.keys(rows).filter(function (k) { return rows[k].due <= t; }).length, el = document.getElementById('sfWeek'); if (!el) return;
          var now = new Date(), dow = (now.getDay() + 6) % 7, names = LANG === 'en' ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : LANG === 'pl' ? ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'] : ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];
          var tk = names.map(function (n, i) { var d = new Date(now); d.setDate(now.getDate() - dow + i); var k = d.toISOString().slice(0, 10); return '<span class="sf-tk' + (a.days[k] ? ' on' : '') + (i === dow ? ' now' : '') + '">' + n + '</span>'; }).join('');
          el.innerHTML = '<div class="sf-wk"><b>' + a.streak + '</b><span>' + pl(a.streak, SL('день поспіль', 'dzień z rzędu', 'day in a row'), SL('дні поспіль', 'dni z rzędu', 'days in a row'), SL('днів поспіль', 'dni z rzędu', 'days in a row')) + '<br><small>' + SL('рекорд', 'rekord', 'best') + ' ' + a.best + '</small></span></div>' +
            '<div class="sf-tks" aria-label="' + esc(SL('Сеанси цього тижня', 'Seanse w tym tygodniu', 'Screenings this week')) + '">' + tk + '</div>' +
            '<a class="sf-wk sf-due" href="#/words"><b>' + due + '</b><span>' + pl(due, SL('слово чекає', 'słówko czeka', 'word waiting'), SL('слова чекають', 'słówka czekają', 'words waiting'), SL('слів чекають', 'słówek czeka', 'words waiting')) + '<br><small>' + SL('на повтор', 'na powtórkę', 'for review') + '</small></span></a>';
        });
      });
    }
    var _vh = viewHome; viewHome = function () { return USER ? viewDashS() : _vh(); };

    /* ---------- сторінка курсу: титри замість чипів, фон-кадр ---------- */
    var _vcS = viewCourse;
    viewCourse = function (id) { return Promise.resolve(_vcS(id)).then(function (x) { try { courseS(); } catch (e) {} return x; }); };
    function courseS() {
      var hero = $app.querySelector('.x-chero'); if (!hero || hero.dataset.sf) return; hero.dataset.sf = 1;
      var img = hero.querySelector('.x-chero-p img'); if (img) hero.style.setProperty('--bg', 'url("' + (img.currentSrc || img.src) + '")');
      var t = hero.querySelector('.x-chero-t'), chips = [].map.call(hero.querySelectorAll('.x-chips-s .x-chip'), function (x) { return x.textContent.trim(); });
      var gsec = [].filter.call($app.querySelectorAll('.x-sec'), function (s) { return s.querySelector('.x-gram'); })[0];
      var gram = gsec ? [].map.call(gsec.querySelectorAll('.x-gram span'), function (x) { return x.textContent.trim(); }) : [];
      var cr = document.createElement('dl'); cr.className = 'sf-credits';
      var rows = [[SL('Рівень', 'Poziom', 'Level'), chips[0]], [SL('Формат', 'Format', 'Format'), chips[1]], [SL('Сцени', 'Sceny', 'Scenes'), chips[2]]];
      if (gram.length) rows.push([SL('Граматика', 'Gramatyka', 'Grammar'), '§gram']);
      var shortG = function (g) { return g.split(/[:(]/)[0].replace(/\s+vs\s+.*/i, '').trim(); };
      var gHtml = function () { var seen = {}, u = gram.map(shortG).filter(function (g) { if (!g || seen[g]) return false; seen[g] = 1; return true; }); return '<span class="kr-gn">' + gram.length + ' ' + SL('тем', 'tematów', 'topics') + '</span> ' + u.slice(0, 3).map(function (g) { return '<span class="kr-gc">' + esc(g) + '</span>'; }).join('') + (gram.length > 3 ? '<details class="kr-gall"><summary>' + SL('Усі теми', 'Wszystkie tematy', 'All topics') + '</summary><ol>' + gram.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ol></details>' : ''); };
      cr.innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div' + (r[1] === '§gram' ? ' class="kr-gram"' : '') + '><dt>' + esc(r[0]) + '</dt><dd>' + (r[1] === '§gram' ? gHtml() : esc(r[1])) + '</dd></div>'; }).join('');
      var cta = t.querySelector('.x-cta'); if (cta) t.insertBefore(cr, cta); else t.appendChild(cr);
      var cs = hero.querySelector('.x-chips-s'); if (cs) cs.hidden = true;
      if (gsec) gsec.hidden = true;
      var ah = $app.querySelector('.x-arcs .x-head h2'); if (ah) ah.textContent = SL('Сцени фільму', 'Sceny filmu', 'The scenes');
      var ak = $app.querySelector('.x-arcs .x-head .x-k'); if (ak) ak.hidden = true;
    }

    /* ---------- кабінет: «акторська картка» ---------- */
    var _cabS = viewCabinet;
    viewCabinet = function () { return Promise.resolve(_cabS()).then(function (x) { try { var p = $app.querySelector('.cb-pass'); if (p && !p.querySelector('.sf-stub')) { p.insertAdjacentHTML('beforeend', '<div class="sf-stub" aria-hidden="true"><span>' + esc(SL('Сезон', 'Sezon', 'Season')) + ' ' + new Date().getFullYear() + '</span><b>№ ' + String((USER.id || '').replace(/\D/g, '').slice(0, 6) || '000001').padStart(6, '0') + '</b></div>'); } } catch (e) {} return x; }); };
  })();
  try { ROUTE_LAST = null; } catch (e) {}
})();

/* =================== «ЕКРАН»: відкриття курсу — плакат сам стає сценою і сідає на своє місце ===================
   Лише transform + opacity (без перемальовування), один елемент від початку до кінця. */
var EK_TINT = {'harry-potter-1':'#1b2150','dune-1':'#7a3c17','home-alone':'#1c3a6b','friends-s1':'#7c2e14','vampire-diaries-1':'#6b1019','himym-s1':'#4b2f66','zootopia':'#3f4c8c','game-of-thrones-1':'#2f3c5a','cars':'#6e2433','mentalist-1':'#6b3f2c'};
/* частинки поверх плаката: n — кількість, x/y — швидкість (px/с), s — розмір, c — колір, l — довжина сліду, w — погойдування, g — сяйво */
var EK_DUST = {'harry-potter-1':{n:34, x:6, y:-34, s:[1, 2.6], c:'255,216,120', w:14, g:1}, 'dune-1':{n:60, x:230, y:14, s:[.8, 1.8], c:'255,214,160', l:16, w:6}, 'home-alone':{n:54, x:10, y:62, s:[1.2, 3.2], c:'255,255,255', w:20}, 'game-of-thrones-1':{n:62, x:-44, y:78, s:[1, 3], c:'240,246,255', w:16}, 'himym-s1':{n:46, x:-40, y:620, s:[.8, 1.2], c:'205,222,255', l:22}, 'vampire-diaries-1':{n:26, x:-22, y:44, s:[1.6, 3.4], c:'255,92,92', w:26}, 'friends-s1':{n:26, x:4, y:-22, s:[1, 2.4], c:'255,206,140', w:12, g:1}, 'cars':{n:26, x:-760, y:0, s:[1, 1.6], c:'255,226,170', l:70}, 'zootopia':{n:28, x:26, y:20, s:[1.4, 3], c:'255,224,130', w:26}, 'mentalist-1':{n:24, x:8, y:-14, s:[1, 2.2], c:'255,224,180', w:14, g:1}};
function ekOn() { return document.documentElement.hasAttribute('data-ek') && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) && !!Element.prototype.animate; }
function ekDust(cv, slug) {
  var P = EK_DUST[slug]; if (!P) return function () {};
  var W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d'), a = [], run = true, t0 = 0;
  cv.width = W * d; cv.height = H * d; x.scale(d, d);
  for (var i = 0; i < P.n; i++) a.push({x:Math.random() * W, y:Math.random() * H, s:P.s[0] + Math.random() * (P.s[1] - P.s[0]), v:.6 + Math.random() * .8, f:Math.random() * 6.28, o:.35 + Math.random() * .55});
  function draw(t) {
    if (!run) return; var dt = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t; x.clearRect(0, 0, W, H);
    a.forEach(function (p) {
      p.x += (P.x * p.v + (P.w ? Math.sin(t / 700 + p.f) * P.w : 0)) * dt; p.y += P.y * p.v * dt;
      if (p.x < -80) p.x = W + 20; if (p.x > W + 80) p.x = -20; if (p.y < -40) p.y = H + 10; if (p.y > H + 40) p.y = -10;
      var o = p.o * (P.g ? .55 + .45 * Math.sin(t / 420 + p.f) : 1);
      if (P.l) { var k = P.l / Math.hypot(P.x, P.y); x.strokeStyle = 'rgba(' + P.c + ',' + (o * .7).toFixed(2) + ')'; x.lineWidth = p.s; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - P.x * k, p.y - P.y * k); x.stroke(); return; }
      if (P.g) { x.fillStyle = 'rgba(' + P.c + ',' + (o * .16).toFixed(3) + ')'; x.beginPath(); x.arc(p.x, p.y, p.s * 4, 0, 6.3); x.fill(); }
      x.fillStyle = 'rgba(' + P.c + ',' + o.toFixed(2) + ')'; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 6.3); x.fill();
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw); return function () { run = false; };
}
/* o: {src, slug, from:DOMRect|null, title, sub, eyebrow, stage:true|false}. Повертає Promise — коли плакат сів на сторінку курсу. */
function ekFly(o) {
  var R = document.documentElement, W = innerWidth, H = innerHeight, wide = W > 860, old = document.querySelector('.ekc'); if (old) old.remove();
  var box = document.createElement('div'); box.className = 'ekc' + (o.stage ? ' st' : '') + (wide ? ' wide' : '');
  /* сценічний розмір плаката 3:4: на телефоні накриває екран, на комп'ютері стоїть ліворуч від назви */
  var ph = wide ? Math.min(H * .78, 680) : Math.max(H, W * 4 / 3), pw = ph * 3 / 4, px = wide ? Math.max(40, W / 2 - pw - 24) : (W - pw) / 2, py = (H - ph) / 2;
  box.style.setProperty('--tint', EK_TINT[o.slug] || '#0d1b38');
  box.innerHTML = '<div class="ekc-bg"></div><div class="ekc-p"><img alt=""></div>' + (o.stage ? '<div class="ekc-sh"></div><canvas class="ekc-d"></canvas><div class="ekc-t"' + (wide ? ' style="left:' + (px + pw + 48) + 'px"' : '') + '>' + (o.eyebrow ? '<p><span>' + esc(o.eyebrow) + '</span></p>' : '') + '<h2>' + String(o.title || '').split(' ').map(function (w, i) { return '<span class="m"><span style="--i:' + i + '">' + esc(w) + '</span></span>'; }).join(' ') + '</h2>' + (o.sub ? '<p class="s"><span>' + esc(o.sub) + '</span></p>' : '') + '</div><button type="button" class="ekc-skip">' + L3('Пропустити', 'Pomiń', 'Skip') + '</button>' : '');
  var p = box.querySelector('.ekc-p'), bg = box.querySelector('.ekc-bg'), im = p.firstChild; im.src = o.src;
  p.style.cssText = 'left:' + px + 'px;top:' + py + 'px;width:' + pw + 'px;height:' + ph + 'px';
  var tf = function (r) { var k = r.height / ph; return 'translate3d(' + (r.left - px + (r.width - pw * k) / 2).toFixed(1) + 'px,' + (r.top - py).toFixed(1) + 'px,0) scale(' + k.toFixed(4) + ')'; };
  var rad = function (r, v) { return (v / (r.height / ph)).toFixed(1) + 'px'; };
  var from = o.from, cur = from ? {transform:tf(from), borderRadius:rad(from, 14)} : {transform:'translate3d(0,24px,0) scale(.94)', borderRadius:'0px', opacity:0};
  document.body.appendChild(box); R.classList.add('ek-fly');
  var OUT = 'cubic-bezier(.16,1,.3,1)', stop = function () {}, fin = false, done, pr = new Promise(function (r) { done = r; }), timer = 0;
  function target() { var t = document.querySelector('.x-chero-p .x-pst'); return t && t.offsetWidth ? t : null; }
  function land() {
    if (fin) return; fin = true; clearTimeout(timer);
    var tries = 0; (function wait() {
      var t = target(); if (!t && ++tries < 90) return requestAnimationFrame(wait);
      window.scrollTo({top:0, left:0, behavior:'instant'});
      var a = getComputedStyle(p), now = {transform:a.transform === 'none' ? 'translate3d(0,0,0) scale(1)' : a.transform, borderRadius:a.borderRadius};
      p.getAnimations().forEach(function (x) { x.cancel(); });
      box.classList.add('out');
      if (!t) { box.animate([{opacity:1}, {opacity:0}], {duration:260, fill:'forwards'}); setTimeout(end, 270); return; }
      var r = t.getBoundingClientRect(), D = o.stage ? 620 : 460;
      p.animate([now, {transform:tf(r), borderRadius:rad(r, 14)}], {duration:D, easing:o.stage ? 'cubic-bezier(.5,0,.1,1)' : OUT, fill:'forwards'});
      bg.animate([{opacity:getComputedStyle(bg).opacity}, {opacity:0}], {duration:D * .8, easing:'ease-in-out', fill:'forwards'});
      setTimeout(function () { R.classList.add('ek-fly-t'); }, D * .45);
      setTimeout(end, D + 10);
    })();
  }
  function end() { R.classList.remove('ek-fly'); setTimeout(function () { R.classList.remove('ek-fly-t'); }, 420); stop(); requestAnimationFrame(function () { box.remove(); done(); }); }
  p.animate([cur, {transform:'translate3d(0,0,0) scale(1)', borderRadius:wide ? '16px' : '0px', opacity:1}], {duration:o.stage ? 700 : 1, easing:OUT, fill:'both'}).pause();
  if (!o.stage) { p.getAnimations()[0].cancel(); p.style.transform = cur.transform; p.style.borderRadius = cur.borderRadius; bg.style.opacity = 0; land(); return pr; }
  (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () {
    if (fin) return; box.classList.add('in'); p.getAnimations().forEach(function (x) { x.play(); });
    stop = ekDust(box.querySelector('.ekc-d'), o.slug); timer = setTimeout(land, 1900);
  });
  box.addEventListener('click', land);
  return pr;
}
/* плавне підведення до потрібного уроку; дотик одразу віддає керування людині */
function ekGlide(el) {
  var y0 = scrollY, r = el.getBoundingClientRect(), y1 = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, y0 + r.top - innerHeight * .42)), d = Math.min(1300, 500 + Math.abs(y1 - y0) * .7), t0 = 0, stop = false;
  var off = function () { stop = true; }; ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, off, {once:true, passive:true}); });
  requestAnimationFrame(function st(t) { if (stop) return; if (!t0) t0 = t; var k = Math.min(1, (t - t0) / d), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; window.scrollTo({top:y0 + (y1 - y0) * e, behavior:'instant'}); if (k < 1) requestAnimationFrame(st); });
}
/* натиск на картку курсу (каталог, головна, кабінет) */
document.addEventListener('click', function (e) {
  if (!ekOn() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
  var a = e.target.closest && e.target.closest('a[href^="#/course/"]'); if (!a || e.target.closest('button')) return;
  var im = a.querySelector('.x-pst img'); if (!im || !im.complete || !im.naturalWidth) return;
  var r = im.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  ekFly({src:im.currentSrc || im.src, slug:(/posters\/(?:s\/)?([a-z0-9-]+?)(?:-\d{3})?\.webp/.exec(im.src) || [])[1], from:r, stage:false});
});

/* ===== Кнопка «Урок»: вибір курсу → «кінозаставка» → прокрутка до потрібного уроку ===== */
(function () {
  var L = function (uk, pl, en) { return tx({uk:uk, pl:pl, en:en}); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pSrc = function (c) { if (c.poster_url && /^https:\/\//.test(c.poster_url)) return cdnPoster(c.poster_url); return POSTER_ART.indexOf(c.slug) > -1 ? 'assets/posters/' + c.slug + '.webp?v=3' : ''; };
  var CINE = null;

  /* --- тематичні заставки (оригінальна графіка, без логотипів) --- */
  var THEME_OF = {'harry-potter-1':'magic','vampire-diaries-1':'blood','home-alone':'lights','friends-s1':'coffee','zootopia':'paws','himym-s1':'umbrella','cars':'race','game-of-thrones-1':'winter','dune-1':'sand','mentalist-1':'lens'};
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rep(n, f) { var h = ''; for (var i = 0; i < n; i++) h += f(i); return h; }
  function themeHtml(t) {
    if (t === 'magic') return '<svg class="w" viewBox="0 0 300 300"><path class="trail" d="M40 250 C 90 200, 70 120, 150 120 S 240 60, 250 40"/></svg>' +
      rep(26, function (i) { var a = i / 26 * 6.283, r = rnd(60, 140); return '<i class="sp" style="--x:' + Math.cos(a) * r + 'px;--y:' + Math.sin(a) * r + 'px;--d:' + (700 + rnd(0, 250)) + 'ms;--s:' + rnd(3, 7) + 'px"></i>'; }) + '<i class="core"></i>';
    if (t === 'blood') return '<i class="moon"></i><i class="drop"></i><i class="rip r1"></i><i class="rip r2"></i><i class="rip r3"></i>';
    if (t === 'lights') return '<svg class="wire" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 30 Q 100 90 200 40 T 400 50"/></svg>' +
      rep(9, function (i) { var x = 6 + i * 11, y = [38, 58, 62, 44, 34, 44, 56, 58, 46][i]; return '<i class="bulb c' + (i % 4) + '" style="left:' + x + '%;top:calc(50% - 60px + ' + y + 'px);--d:' + (180 + i * 110) + 'ms"></i>'; });
    if (t === 'coffee') return '<div class="cup"><i class="handle"></i></div>' + rep(3, function (i) { return '<i class="steam" style="--i:' + i + '"></i>'; });
    if (t === 'paws') return rep(7, function (i) { return '<svg class="paw" style="--i:' + i + ';left:' + (8 + i * 13) + '%;top:calc(50% + ' + (i % 2 ? -26 : 18) + 'px)" viewBox="0 0 40 40"><ellipse cx="20" cy="27" rx="9" ry="8"/><circle cx="9" cy="15" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="24" cy="9" r="4"/><circle cx="31" cy="15" r="4"/></svg>'; });
    if (t === 'umbrella') return rep(34, function () { return '<i class="rain" style="left:' + rnd(0, 100) + '%;--d:' + rnd(0, 900) + 'ms;--t:' + rnd(500, 800) + 'ms"></i>'; }) +
      '<svg class="umb" viewBox="0 0 200 200"><path class="can" d="M20 100 Q100 10 180 100 Q160 88 140 100 Q120 88 100 100 Q80 88 60 100 Q40 88 20 100Z"/><path class="stick" d="M100 100 V170 Q100 184 88 184 Q78 184 78 174"/></svg>';
    if (t === 'race') return '<div class="lamps">' + rep(4, function (i) { return '<i class="lamp" style="--i:' + i + '"></i>'; }) + '</div>' + rep(18, function () { return '<i class="streak" style="top:' + rnd(15, 85) + '%;--d:' + rnd(0, 250) + 'ms;--w:' + rnd(60, 220) + 'px"></i>'; });
    if (t === 'winter') return '<i class="frost"></i>' + rep(40, function () { return '<i class="flake" style="left:' + rnd(0, 100) + '%;--d:' + rnd(0, 800) + 'ms;--t:' + rnd(1200, 2000) + 'ms;--s:' + rnd(2, 6) + 'px;--x:' + rnd(-40, 40) + 'px"></i>'; }) + '<i class="ember"></i>';
    if (t === 'sand') return '<svg class="dunes" viewBox="0 0 400 200" preserveAspectRatio="none"><path class="d1" d="M0 140 Q 80 100 160 130 T 320 120 T 400 130 V200 H0Z"/><path class="d2" d="M0 165 Q 100 135 200 160 T 400 150 V200 H0Z"/></svg><i class="sun2"></i>' +
      rep(40, function () { return '<i class="grain" style="top:' + rnd(30, 80) + '%;--d:' + rnd(0, 900) + 'ms;--t:' + rnd(600, 1100) + 'ms"></i>'; });
    if (t === 'lens') return '<svg class="fp" viewBox="0 0 120 120">' + rep(7, function (i) { var r = 10 + i * 7; return '<path d="M' + (60 - r) + ' 70 Q ' + (60 - r) + ' ' + (40 - i * 4) + ' 60 ' + (40 - i * 5) + ' Q ' + (60 + r) + ' ' + (40 - i * 4) + ' ' + (60 + r) + ' 70" style="--i:' + i + '"/>'; }) + '</svg><div class="lens"><i></i></div>';
    return '';
  }
  /* --- кінозаставка --- */
  function cine(it) {
    var c = it.c, l = it.l, k = it.k, src = pSrc(c), n = l ? String(l.num).padStart(2, '0') : '01';
    var TH = THEME_OF[c.slug] || ''; var eyebrow = k === 'free' ? L('Безкоштовний урок', 'Darmowa lekcja', 'Free lesson') : k === 'start' ? L('Початок курсу', 'Początek kursu', 'Course start') : L('Продовжуємо', 'Kontynuujemy', 'Continuing');
    var o = document.createElement('div'); o.className = 'x-cine' + (RM ? ' rm' : '');
    o.innerHTML = '<div class="xc-bg"' + (src ? ' style="background-image:url(' + esc(src) + ')"' : '') + '></div><div class="xc-grain"></div>' +
      (TH ? '<div class="xc-th xc-th-' + TH + '">' + themeHtml(TH) + '</div>' : '<div class="xc-lead"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88"/><circle cx="100" cy="100" r="70"/><path d="M100 0v200M0 100h200"/></svg><div class="xc-sweep"></div><b class="xc-n">3</b></div>') +
      '<div class="xc-title"><span class="xc-eb">' + esc(eyebrow) + '</span><h2>' + esc(tr(c, 'title')) + '</h2>' + (l ? '<p><i>' + L('Урок', 'Lekcja', 'Lesson') + ' ' + n + '</i>' + esc(tr(l, 'title')) + '</p>' : '') + '</div>' +
      '<div class="xc-bar t"></div><div class="xc-bar b"></div><button type="button" class="xc-skip">' + L('Пропустити', 'Pomiń', 'Skip') + ' ›</button>';
    document.body.appendChild(o);
    var done, p = new Promise(function (r) { done = r; }), timers = [], fin = false;
    var at = function (ms, f) { timers.push(setTimeout(f, ms)); };
    var end = function () { if (fin) return; fin = true; timers.forEach(clearTimeout); o.classList.add('open'); setTimeout(function () { o.remove(); }, 700); setTimeout(done, 250); };
    o.querySelector('.xc-skip').onclick = end; o.addEventListener('click', function (e) { if (!e.target.closest('.xc-skip')) end(); });
    requestAnimationFrame(function () { o.classList.add('in'); });
    if (RM) { o.classList.add('t'); at(900, end); return p; }
    var nEl = o.querySelector('.xc-n') || document.createElement('b');
    at(150, function () { o.classList.add('lead'); });
    if (TH) { at(1500, function () { o.classList.add('flash', 't'); }); at(3150, end); return p; }
    at(550, function () { nEl.textContent = '2'; nEl.classList.remove('tick'); void nEl.offsetWidth; nEl.classList.add('tick'); });
    at(950, function () { nEl.textContent = '1'; nEl.classList.remove('tick'); void nEl.offsetWidth; nEl.classList.add('tick'); });
    at(1350, function () { o.classList.add('flash', 't'); });
    at(3000, end);
    return p;
  }
  window.__mlCine = function (slug) { return cine({c:{slug:slug, title:slug}, l:{num:3, title:'Test'}, k:'next'}); };
  /* --- перехід: заставка + сторінка курсу під нею --- */
  function play(it, from) {
    try { sessionStorage.setItem('ml_hl', JSON.stringify({c:it.c.id, l:it.l && it.l.id, k:it.k, t:Date.now()})); } catch (e) {}
    if (document.documentElement.hasAttribute('data-ek')) {
      if (!ekOn()) { location.replace('#/course/' + it.c.id); return; }
      var s600 = pSrc(it.c).replace(/^assets\/posters\/([a-z0-9-]+)\.webp.*$/, '/assets/posters/s/$1-600.webp');
      CINE = ekFly({src:s600, slug:it.c.slug, from:from || null, stage:true, title:tr(it.c, 'title'), eyebrow:it.k === 'free' ? L('Безкоштовний урок', 'Darmowa lekcja', 'Free lesson') : it.k === 'start' ? L('Початок курсу', 'Początek kursu', 'Course start') : L('Продовжуємо', 'Kontynuujemy', 'Continuing'), sub:it.l ? L('Урок', 'Lekcja', 'Lesson') + ' ' + it.l.num + '. ' + tr(it.l, 'title') : ''});
      setTimeout(function () { location.replace('#/course/' + it.c.id); }, 420); return;
    }
    CINE = cine(it);
    setTimeout(function () { location.replace('#/course/' + it.c.id); }, 60);
  }
  /* --- вибір курсу --- */
  function picker(items) {
    $app.innerHTML = '<div class="x-pick-page"></div>';
    var o = document.createElement('div'); o.className = 'x-pick';
    o.innerHTML = '<div class="xp-box"><div class="xp-h"><div><span class="xp-eb">' + L('Сеанс', 'Seans', 'Showtime') + '</span><h3>' + L('Що дивимось сьогодні?', 'Co dziś oglądamy?', 'What are we watching today?') + '</h3></div><button type="button" class="xp-x" aria-label="×">×</button></div><div class="xp-list">' +
      items.map(function (it, i) { var c = it.c, src = pSrc(c), pct = it.total ? Math.round(it.doneN / it.total * 100) : 0;
        var sub = it.k === 'free' ? L('Урок 1 — безкоштовно', 'Lekcja 1 — za darmo', 'Lesson 1 — free') : it.l ? L('Урок', 'Lekcja', 'Lesson') + ' ' + String(it.l.num).padStart(2, '0') + ' · ' + esc(tr(it.l, 'title')) : '';
        return '<button type="button" class="xp-c" data-i="' + i + '" style="--d:' + (i * 70) + 'ms"><span class="xp-p"' + (src ? ' style="background-image:url(' + esc(src) + ')"' : '') + '></span><span class="xp-t">' +
          (it.last ? '<em>' + L('Останній перегляд', 'Ostatnio oglądane', 'Last watched') + '</em>' : '') + '<b>' + esc(tr(c, 'title')) + '</b><small>' + sub + '</small>' +
          (it.k !== 'free' ? '<span class="xp-bar"><i style="width:' + pct + '%"></i></span>' : '') + '</span><span class="xp-go">▶</span></button>'; }).join('') + '</div></div>';
    /* постери для заставки — заздалегідь, щоб політ починався одразу після дотику */
    if (document.documentElement.hasAttribute('data-ek')) items.slice(0, 4).forEach(function (it) { var m = /^assets\/posters\/([a-z0-9-]+)\.webp/.exec(pSrc(it.c)); if (m) { var im = new Image(); im.src = '/assets/posters/s/' + m[1] + '-600.webp'; if (im.decode) im.decode().catch(function () {}); } });
    document.body.appendChild(o); requestAnimationFrame(function () { o.classList.add('in'); });
    var close = function (cb) { o.classList.remove('in'); o.classList.add('out'); setTimeout(function () { o.remove(); if (cb) cb(); }, 280); };
    o.querySelector('.xp-x').onclick = function () { close(function () { location.replace('#/'); }); };
    o.addEventListener('click', function (e) { if (e.target === o) close(function () { location.replace('#/'); }); var b = e.target.closest('.xp-c'); if (b) { var it = items[+b.dataset.i]; b.classList.add('pick'); if (document.documentElement.hasAttribute('data-ek')) { play(it, b.querySelector('.xp-p').getBoundingClientRect()); o.classList.add('gone'); setTimeout(function () { o.remove(); }, 420); return; } setTimeout(function () { close(); play(it); }, 220); } });
    var off = function () { if (!/^#\/trial/.test(location.hash) && document.body.contains(o)) o.remove(); window.removeEventListener('hashchange', off); };
    window.addEventListener('hashchange', off);
  }
  function infoFor(c, done) {
    return API.listLessonsIdx(c.id).then(function (ls) {
      var avail = ls.filter(function (l) { return lessonTasks(l); });
      var dn = avail.filter(function (l) { return done[l.id]; }).length;
      var nx = avail.filter(function (l) { return !done[l.id]; })[0] || avail[avail.length - 1];
      return {c:c, l:nx, k:dn ? 'next' : 'start', doneN:dn, total:avail.length, ids:ls.map(function (l) { return l.id; })};
    });
  }
  viewTrial = function () {
    var resume = null; try { resume = JSON.parse(localStorage.getItem('ml_resume') || 'null'); } catch (e) {}
    var lastL = resume && resume.tg === TARGET ? resume.lid : null;
    return Promise.all([API.listCourses(false), USER ? API.myEnrollments().catch(function () { return []; }) : Promise.resolve([]), USER ? API.myProgress().catch(function () { return []; }) : Promise.resolve([])]).then(function (r) {
      var cs = r[0].filter(function (c) { return c.lessons_count; }), cids = r[1] || [], done = {}; (r[2] || []).forEach(function (p) { done[p.lesson_id] = 1; });
      var mine = cs.filter(function (c) { return cids.indexOf(c.id) > -1 || isFreeCourse(c); });
      var paid = mine.length > 0;
      var list = paid ? mine : cs.filter(function (c) { return c.free_first !== false; });
      if (!list.length) { $app.innerHTML = '<div class="page"><div class="empty">' + L('Пробний урок з\'явиться згодом.', 'Lekcja próbna pojawi się wkrótce.', 'The free lesson is coming soon.') + '</div></div>'; return; }
      return Promise.all(list.map(function (c) { return infoFor(c, done); })).then(function (items) {
        items = items.filter(function (it) { return it.l; });
        if (!paid) items.forEach(function (it) { it.k = 'free'; });
        items.forEach(function (it) { it.last = !!(lastL && it.ids.indexOf(lastL) > -1); });
        items.sort(function (a, b) { return (b.last - a.last) || ((b.doneN > 0) - (a.doneN > 0)); });
        if (items.length === 1) { $app.innerHTML = '<div class="x-pick-page"></div>'; play(items[0]); return; }
        picker(items);
      });
    });
  };
  /* --- після рендеру курсу: чекаємо заставку, тоді прокрутка й підсвітка --- */
  var apply = function () {
    var h = null; try { h = JSON.parse(sessionStorage.getItem('ml_hl') || 'null'); } catch (e) {}
    if (!h || !h.l || Date.now() - h.t > 20000 || location.hash.indexOf(h.c) < 0) return;
    sessionStorage.removeItem('ml_hl');
    var wait = CINE || Promise.resolve(); CINE = null;
    var tries = 0;
    (function find() {
      var a = document.querySelector('a[href="#/lesson/' + h.l + '"]:not(.x-btn)');
      var li = a && a.closest('li');
      if (document.documentElement.hasAttribute('data-ek')) {
        var nd = document.querySelector('a.arc-node[href="#/lesson/' + h.l + '"]'), el = nd && nd.offsetParent ? nd : li;
        if (!el) { if (++tries < 40) setTimeout(find, 150); return; }
        wait.then(function () { setTimeout(function () { if (el.isConnected && scrollY < 40) ekGlide(el); }, 700); }); return;
      }
      if (!li) { if (++tries < 25) setTimeout(find, 150); return; }
      var det = li.closest('details'); if (det) det.open = true;
      var label = h.k === 'free' ? L('Безкоштовно', 'Za darmo', 'Free') : h.k === 'start' ? L('Почни тут', 'Zacznij tutaj', 'Start here') : L('Тут ти зупинився', 'Tu skończyłeś', 'You stopped here');
      li.classList.add('x-hl', 'x-hl-' + h.k);
      var b = document.createElement('span'); b.className = 'x-hl-badge'; b.textContent = label;
      var lt = li.querySelector('.x-lt'); if (lt) lt.insertBefore(b, lt.firstChild);
      window.scrollTo(0, 0);
      wait.then(function () {
        setTimeout(function () { li.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block: 'center'}); }, 350);
        setTimeout(function () { li.classList.add('x-hl-on'); if (h.k === 'free') { var cta = document.querySelector('.x-btn-a'); if (cta) cta.classList.add('x-hl-cta'); } }, 1100);
      });
    })();
  };
  var _vc = viewCourse;
  viewCourse = function (id) { return Promise.resolve(_vc(id)).then(function (x) { try { apply(); } catch (e) {} return x; }); };
})();


/* =================== «СУБТИТРИ» (html[data-sub]): чистка шаблонних прийомів, урок як кадр =================== */
(function () {
  var R = document.documentElement; if (!R.hasAttribute('data-sub')) return;
  var EMO = null; try { EMO = new RegExp('[\\p{Extended_Pictographic}\\u2600-\\u27BF\\u2B50\\u2B06\\u2934\\u2935][\\uFE0F\\u200D]*', 'gu'); } catch (e) {}
  var UI = 'h1,h2,h3,h4,button,a,label,summary,small,legend,th,.tab,.x-k,.eyebrow,.x-chip,.x-card-m,.arc-pg-h,.arc-q,.arc-lg,.arc-a,.arc-flame,.wx-tabs,.eco-tab,.ttag,.tstep,.tins,.hint,.cb-s,.x-sum,.ek-sum,.x-pay,.muted,.stat,.x-tile';
  var SKIP = '.kr,.tq,.tscene,.topts,.tline,.chat,.ch-msgs,.gd-main,.guide-body,textarea,input,.lesson-text,.wr-text,.x-pst,.tfb';
  var DOT = '.x-card-m,.eyebrow,.x-k,.hint,.x-sum,.ek-sum,.x-meta,.x-chero-m,small';
  function clean(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, todo = [];
    while ((n = w.nextNode())) { var p = n.parentElement; if (!p || !n.nodeValue.trim()) continue; if (p.closest(SKIP) || !p.closest(UI)) continue; todo.push(n); }
    todo.forEach(function (n) {
      var v = n.nodeValue, o = v;
      if (EMO) v = v.replace(EMO, '');
      v = v.replace(/\s*[→➜➔]\s*$/, '').replace(/^\s*[→➜➔]\s*/, '');
      if (n.parentElement.closest(DOT)) v = v.replace(/\s+·\s+/g, ', ');
      /* слова КАПСОМ у службових підписах → звичайний регістр (абревіатури до 4 літер лишаються) */
      v = v.replace(/[A-ZÉĄĆĘŁŃÓŚŹŻА-ЯІЇЄҐ][A-ZÉĄĆĘŁŃÓŚŹŻА-ЯІЇЄҐ\s'’-]{4,}/g, function (m, at) { return namesUp((/,\s*$/.test(v.slice(0, at)) ? m.charAt(0).toLowerCase() : m.charAt(0)) + m.slice(1).toLowerCase()); });
      /* короткі слова КАПСОМ у назвах завдань («НІЧ», «ДЕ?»), крім абревіатур */
      if (n.parentElement.closest('.ttag,.tstep')) v = v.replace(/(^|[\s«„“·])([A-ZÉĄĆĘŁŃÓŚŹŻА-ЯІЇЄҐ]{2,5})(?=$|[\s»”?!.,])/g, function (m, a, w, at) { return ABB2.test(w) ? m : a + (/[\d«]\s*$/.test(v.slice(0, at) + a) ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase()); });
      v = v.replace(/a\.M\./g, 'a.m.');
      if (v !== o) { if (!v.trim() && o.trim()) v = ''; n.nodeValue = v.replace(/^\s{2,}/, ' '); }
    });
  }
  /* імена, міста й абревіатури з підписів завдань: після зменшення КАПСУ велика літера має лишитися */
  var NAMES = {}; "alan alaric anna anna's anny arrakeen arrakin arya's aryi barney barney's barneya baron's barry bellwether bellwether's ben bennett bessie big's biga bonnie bonnie's bosco bran's brana buzz's buzza caladan caroline caroline's catelyn catelyn's chandler chandler's chandlera chani chicago china chiny christmas damon damon's damona devil's doc doc's doca doreah doreah's drogo drogo's dudley's dudleya duke duke's dumbledore dursleyami dursleys dziękczynienia elena's eleny emily emily's emperor's eve fillmore flo flo's fluffy francisco frank frederick fremen fremen's fremenów french frey's freya gideon gilbert gilberta gilbertów grace grill grillu gringott gringotts gurney gurneyem hagrid hagrid's hagrida halloween hand's hermiona hermione hound's hulud imperatora isobel isobel's jamis jane jane'a jane's janice jessica's jessiki joey's joeya john john's johna jon jona judy judy's julie kevin kevin's kevina kynes kynes's leaky lexi lexi's lily lily's logan london londyn luigi malfoy marcel marley marshall marshall's marshalla mater mater's minellego minelli minnesota mr mur muru mystic nana natalie ned's neda neville norbert north ogara paul paul's paula pearl pearl's pentos phoebe phoebe's quidditch quirrell rachel ramon ramone remembrall robb's robba robin robin's ron ron's rona ross's rossa sally sally's salvatore sam's san sansa's sansy sarge septem shai sierżant snape snape'a snape's snare stefan stefan's stefana ted ted's teda thanksgiving thufir's thufira tyrion's tyriona ursula valentine's vicki victoria walentynki year's złomek złomka аларік анна анни ар'ї арракін базза барні баррі белвезер бен беннет бессі бонні боско брана біга валентин валентинів віккі вікторія гелловін герміона геґрід геґріда гідеон гілберта гілбертів дадлі дамблдор деймон деймона джаміс джейн джейна дженіс джессіки джон джона джоуї джуді джулі док дока дореа дореї дрого дурслями емілі кайнс каладан квірел кевін кевіна кейтлін керолайн китай лексі логан лондон луїджі лілі марлі марсель маршалл маршалла мелфой метр метра мінеллі міннесота містик наталі невіл неда норберт олени перл пол пола пушок рамон рейчел робба робін рон рона росса різдво саллі сальваторе санси сардж сема снейп снейпа стейтен стефан стефана тед теда туфіра тіріона урсула фелл фло фоллс франциско фредерік френк фрея фібі філмор чані чендлер чендлера чикаго ізобел імператора ґрілі ґрінґотс ґурні".split(' ').forEach(function (w) { NAMES[w] = 1; });
  var ABBR = / (cbi|hq|tv|atm|cctv|dmv|usg|usa|узд|сша)(?=[ ,.!?]|$)/g, PHR = [[/red john/gi, 'Red John'], [/king['’]s landing/gi, "King's Landing"], [/new york/gi, 'New York'], [/central perk/gi, 'Central Perk'], [/mystic falls/gi, 'Mystic Falls'], [/san francisco/gi, 'San Francisco']];
  var ABB2 = /^(CBI|HQ|TV|ATM|CCTV|DMV|USG|SOR|USA|УЗД|США|UA|PL|EN|UK|II|III|IV|FBI|ФБР)$/;
  function namesUp(v) {
    v = v.replace(/[a-ząćęłńóśźżа-яіїєґ]+(?:['’][a-ząćęłńóśźżа-яіїєґ]+)?/gi, function (w) { return NAMES[w.toLowerCase().replace('’', "'")] ? w.charAt(0).toUpperCase() + w.slice(1) : w; });
    v = v.replace(ABBR, function (w) { return w.toUpperCase(); });
    PHR.forEach(function (x) { v = v.replace(x[0], x[1]); });
    return LANG === 'en' ? v.replace(/(^|\s)i(?=['’\s]|$)/g, '$1I') : v;
  }
  var t = 0; function soon() { clearTimeout(t); t = setTimeout(run, 60); }
  function run() {
    R.classList.toggle('sub-adm', typeof isAdm === 'function' && isAdm());
    try { if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) R.classList.add('sub-app'); } catch (e) {}
    var app = document.getElementById('app'), nav = document.querySelector('nav.top'), ft = document.querySelector('footer');
    [app, nav, ft].forEach(function (x) { if (x) clean(x); });
    /* урок: кадр з постера курсу, «дублі» замість сердечок */
    var card = document.getElementById('tcard'), c = window.ECO_LASTC;
    if (card && c && c.slug && !card.dataset.sf) { card.dataset.sf = 1; card.style.setProperty('--sub-frame', 'url("assets/posters/s/' + c.slug + '-600.webp")'); }
    var h = document.querySelector('.pl-hearts'); if (h) { var k = h.querySelectorAll('i.on').length; h.setAttribute('data-t', k + ' ' + (k === 1 ? L3x('дубль', 'dubel', 'take') : k > 1 && k < 5 ? L3x('дублі', 'duble', 'takes') : L3x('дублів', 'dubli', 'takes'))); }
  }
  var mo = new MutationObserver(soon);
  function start() { var app = document.getElementById('app'); if (app) mo.observe(app, {childList:true, subtree:true, characterData:false}); var nav = document.querySelector('nav.top'); if (nav) mo.observe(nav, {childList:true, subtree:true}); run(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

})();
/* =================== «НАЛІПКИ» (html[data-kr], гілка sub): головна для гостей =================== */
(function () {
  var R = document.documentElement; if (!R.hasAttribute('data-kr')) return;
  var L = L3x, POS = ['harry-potter-1','friends-s1','dune-1','mentalist-1','home-alone','vampire-diaries-1','himym-s1','cars','zootopia','game-of-thrones-1'];
  function img(c, w) { if (POS.indexOf(c.slug) > -1) return 'assets/posters/s/' + c.slug + '-' + (w || 360) + '.webp'; return c.poster_url && /^https:\/\//.test(c.poster_url) ? (typeof cdnPoster === 'function' ? cdnPoster(c.poster_url) : c.poster_url) : ''; }
  function ttl(c) { return typeof tr === 'function' ? tr(c, 'title') : c.title; }
  function hero(cs) {
    var f = cs.filter(function (c) { return img(c); }).slice(0, 7), n = f.length;
    return '<section class="kr-hero"><img class="kr-mascot kr-m1" src="assets/kr/owl.svg" alt=""><img class="kr-mascot kr-m2" src="assets/kr/cat.svg" alt=""><div class="kr-w">' +
      '<span class="kr-tag">' + L('Мова через кіно, а не через підручник', 'Język przez kino, nie przez podręcznik', 'Language through film, not textbooks') + '</span>' +
      '<h1 class="kr-ht"><span>' + L('Вчи мову', 'Ucz się języka', 'Learn a language') + '</span><span>' + L('з фільмів, які <em class="kr-s">вже</em>', 'z filmów, które <em class="kr-s">już</em>', 'from films you <em class="kr-s">already</em>') + '</span><span>' + L('любиш', 'kochasz', 'love') + '</span></h1>' +
      '<p class="kr-lead">' + L('Ти всередині сцени: відповідаєш героям, торкаєшся слів і вирішуєш, що буде далі. Перший урок «Гаррі Поттера» безкоштовний.', 'Jesteś w scenie: odpowiadasz bohaterom, dotykasz słów i decydujesz, co dalej. Pierwsza lekcja „Harry’ego Pottera” jest darmowa.', 'You’re inside the scene: answer the characters, tap words, decide what happens next. The first Harry Potter lesson is free.') + '</p>' +
      '<div class="kr-cta"><a class="kr-btn" href="#/trial">' + L('Почати безкоштовно', 'Zacznij za darmo', 'Start for free') + ' <i></i></a><a class="kr-btn kr-g" href="#/test">' + L('Дізнатися свій рівень', 'Sprawdź swój poziom', 'Find your level') + '</a></div></div>' +
      '<div class="kr-fan">' + f.map(function (c, i) { var k = i - (n - 1) / 2; return '<a class="kr-card" href="#/course/' + esc(c.id) + '" style="--i:' + i + ';--k:' + k + ';--x:calc(' + k + ' * min(14vw, 190px));--r:' + (k * 6) + 'deg;bottom:' + (-40 + Math.abs(k) * 18) + 'px"><img src="' + img(c) + '" alt="" loading="eager" decoding="async"><span>' + esc(ttl(c)) + '</span></a>'; }).join('') + '</div></section>' +
      '<div class="kr-tick" aria-hidden="true"><div>' + (cs.map(function (c) { return '<b>' + esc(ttl(c)) + '</b>'; }).join('') + '<b>' + L('Сцени замість вправ', 'Sceny zamiast ćwiczeń', 'Scenes, not drills') + '</b><b>' + L('Чати з героями', 'Czaty z bohaterami', 'Chats with characters') + '</b>').repeat(2) + '</div></div>';
  }
  function demo() {
    return '<section class="kr-big kr-w"><h2 class="kr-rv">' + L('Школа вчить правила.<br>Ми вчимо <span class="kr-hl">говорити</span>', 'Szkoła uczy reguł.<br>My uczymy <span class="kr-hl">mówić</span>', 'School teaches rules.<br>We teach you <span class="kr-hl">to talk</span>') + '</h2>' +
      '<p class="kr-lead">' + L('Спробуй прямо тут: торкнись підкреслених слів, а потім відповідай героєві.', 'Spróbuj tutaj: dotknij podkreślonych słów, a potem odpowiedz bohaterowi.', 'Try it here: tap the underlined words, then answer the character.') + '</p>' +
      '<div class="kr-demo kr-rv"><div class="kr-frame"><img src="assets/posters/s/harry-potter-1-600.webp" alt="' + esc(L('Кадр сцени: замок над озером уночі', 'Kadr sceny: zamek nad jeziorem nocą', 'Scene still: a castle over a lake at night')) + '"><span class="kr-rec"><i></i>' + L('Сцена 1 з 36', 'Scena 1 z 36', 'Scene 1 of 36') + '</span>' +
      '<div class="kr-cap"><span class="kr-who">' + L('Хлопчик у купе поїзда', 'Chłopiec w przedziale pociągu', 'A boy in a train compartment') + '</span><p class="kr-line">— Is anyone <button class="kr-w8" type="button">sitting<span class="kr-tr">' + L('сидить', 'siedzi', 'sitting') + '</span></button> here? Everywhere else is <span style="white-space:nowrap"><button class="kr-w8" type="button">full<span class="kr-tr">' + L('зайнято', 'zajęte', 'taken') + '</span></button>.</span></p></div></div>' +
      '<div class="kr-you"><span class="kr-stamp" aria-hidden="true">+10<small>' + L('монет', 'monet', 'coins') + '</small></span><h3>' + L('Твоя репліка', 'Twoja kwestia', 'Your line') + '</h3><p>' + L('Місце вільне. Як відповіси?', 'Miejsce jest wolne. Co odpowiesz?', 'The seat is free. What do you say?') + '</p>' +
      '<div class="kr-opts" role="group" aria-label="' + esc(L('Варіанти відповіді', 'Warianty odpowiedzi', 'Answer options')) + '"></div><div class="kr-fb" aria-live="polite"></div><button class="kr-again" type="button" hidden>' + L('Ще раз', 'Jeszcze raz', 'Again') + '</button></div></div></section>';
  }
  var TABS = function () { return [
    [L('Сцени замість вправ', 'Sceny zamiast ćwiczeń', 'Scenes, not drills'), L('Ти в сцені, а не в підручнику', 'Jesteś w scenie, nie w podręczniku', 'You’re in the scene, not a textbook'), [L('Відповідаєш героям реплікою', 'Odpowiadasz bohaterom kwestią', 'Answer characters with a line'), L('Торкаєшся слова — бачиш переклад', 'Dotykasz słowa — widzisz tłumaczenie', 'Tap a word to see it translated'), L('Обираєш, що буде далі', 'Wybierasz, co będzie dalej', 'Choose what happens next')], 'harry-potter-1'],
    [L('Чати з героями', 'Czaty z bohaterami', 'Chats with characters'), L('Пишеш героям, і вони відповідають', 'Piszesz do bohaterów, a oni odpisują', 'Write to characters and they reply'), [L('Лист героєві після уроку', 'List do bohatera po lekcji', 'A letter to a character after the lesson'), L('Відповідь у стилі героя', 'Odpowiedź w stylu bohatera', 'A reply in the character’s voice'), L('Помилки виправляються м’яко', 'Błędy poprawiane delikatnie', 'Mistakes corrected gently')], 'friends-s1'],
    [L('Словник, що пам’ятає', 'Słownik, który pamięta', 'A word list that remembers'), L('Слово повертається вчасно', 'Słowo wraca na czas', 'Words come back on time'), [L('Слова зі сцен, а не зі списку', 'Słowa ze scen, nie z listy', 'Words from scenes, not lists'), L('Повтор саме тоді, коли забуваєш', 'Powtórka akurat, gdy zapominasz', 'Review right when you’d forget'), L('Картки на 5 хвилин', 'Fiszki na 5 minut', '5-minute flashcards')], 'dune-1'],
    [L('Вимова', 'Wymowa', 'Pronunciation'), L('Повторюй за героєм', 'Powtarzaj za bohaterem', 'Repeat after the character'), [L('Мікрофон слухає твою репліку', 'Mikrofon słucha twojej kwestii', 'The mic listens to your line'), L('Показує, яке слово підтягнути', 'Pokazuje, które słowo poprawić', 'Shows which word to work on'), L('Можна й без мікрофона', 'Można też bez mikrofonu', 'Works without a mic too')], 'mentalist-1']]; };
  function rest(cs) {
    var bundle = (SETTINGS && SETTINGS.bundle_price) || '149 zł', paid = cs.filter(function (c) { return !isFreeCourse(c); });
    var one = paid.map(function (c) { return c.price || ''; }).sort(function (a, b) { return parseFloat(a) - parseFloat(b); })[0] || '49 zł';
    var S = [['1', L('Слова сцени', 'Słowa sceny', 'Scene words'), 'var(--y)'], ['2', L('Послухай героя', 'Posłuchaj bohatera', 'Listen to the character'), 'var(--cor)'], ['3', L('Відповідай у діалозі', 'Odpowiadaj w dialogu', 'Answer in the dialogue'), 'var(--sky)'], ['4', L('Міні-проба', 'Mini-sprawdzian', 'Mini check'), 'var(--cr)']];
    var pr = function (s) { var m = String(s).match(/^([\d.,]+)\s*(.*)$/); return m ? esc(m[1]) + ' <small>' + esc(m[2]) + '</small>' : esc(s); };
    var ul = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
    return '<section class="kr-feat kr-w kr-rv"><div class="kr-tabs" role="tablist"></div><div class="kr-panel" role="tabpanel"></div></section>' +
      '<section class="kr-steps kr-w"><h2 class="kr-rv">' + L('Як проходить <span class="kr-s">один урок</span>', 'Jak wygląda <span class="kr-s">jedna lekcja</span>', 'How <span class="kr-s">one lesson</span> goes') + '</h2><div class="kr-blobs">' + S.map(function (s) { return '<div class="kr-blob kr-rv" style="background:' + s[2] + '"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div></section>' +
      '<section class="kr-films kr-w"><div class="kr-top"><h2 class="kr-rv">' + L('Обери свою <span class="kr-s">історію</span>', 'Wybierz swoją <span class="kr-s">historię</span>', 'Pick your <span class="kr-s">story</span>') + '</h2><div class="kr-arr"><button type="button" data-d="-1" aria-label="' + esc(L('Попередні', 'Poprzednie', 'Previous')) + '">‹</button><button type="button" data-d="1" aria-label="' + esc(L('Наступні', 'Następne', 'Next')) + '">›</button></div></div>' +
      '<div class="kr-row">' + cs.map(function (c) { var s = img(c); return '<a class="kr-pc" href="#/course/' + esc(c.id) + '"><div class="kr-im">' + (s ? '<img src="' + s + '" alt="" loading="lazy" decoding="async">' : '') + (c.level ? '<span class="kr-tag kr-lv">' + esc(c.level) + '</span>' : '') + '</div><h3>' + esc(ttl(c)) + '</h3><small>' + (c.lessons_count ? c.lessons_count + ' ' + L('уроків', 'lekcji', 'lessons') + ', ' : '') + esc(priceTxt(c)) + '</small></a>'; }).join('') + '</div><a class="kr-more" href="#/catalog">' + L('Увесь каталог', 'Cały katalog', 'Full catalog') + '</a></section>' +
      '<div class="kr-wave"></div><section class="kr-price" id="pricing"><div class="kr-w"><h2 class="kr-rv">' + L('Платиш <span class="kr-hl2">один раз</span>', 'Płacisz <span class="kr-hl2">raz</span>', 'Pay <span class="kr-hl2">once</span>') + '</h2><div class="kr-plans">' +
      '<div class="kr-plan kr-rv"><h3>' + L('Перший урок', 'Pierwsza lekcja', 'First lesson') + '</h3><div class="kr-p">0 <small>zł</small></div><p>' + L('Спробуй перший урок «Гаррі Поттера».', 'Wypróbuj pierwszą lekcję „Harry’ego Pottera”.', 'Try the first Harry Potter lesson.') + '</p><a class="kr-btn kr-g" href="#/trial">' + L('Спробувати', 'Wypróbuj', 'Try it') + '</a>' + ul([L('Урок 1 курсу «Гаррі Поттер»', 'Lekcja 1 kursu „Harry Potter”', 'Lesson 1 of the Harry Potter course'), L('Тест рівня', 'Test poziomu', 'Level test')]) + '</div>' +
      '<div class="kr-plan kr-hot kr-rv"><span class="kr-tag">' + L('Найвигідніше', 'Najkorzystniej', 'Best value') + '</span><h3>' + L('Усі курси', 'Wszystkie kursy', 'All courses') + '</h3><div class="kr-p">' + pr(bundle) + '</div><p>' + L('Усі фільми й серіали, і всі нові прем’єри.', 'Wszystkie filmy i seriale oraz nowe premiery.', 'Every film and series, plus every new release.') + '</p><button class="kr-btn" type="button" data-buy-bundle>' + L('Купити всі курси', 'Kup wszystkie kursy', 'Buy all courses') + ' <i></i></button>' + ul([L('Англійська, польська й українська', 'Angielski, polski i ukraiński', 'English, Polish and Ukrainian'), L('Доступ назавжди, без підписки', 'Dostęp na zawsze, bez subskrypcji', 'Lifetime access, no subscription'), L('Сертифікати після іспитів', 'Certyfikaty po egzaminach', 'Certificates after exams')]) + '</div>' +
      '<div class="kr-plan kr-rv"><h3>' + L('Один курс', 'Jeden kurs', 'One course') + '</h3><div class="kr-p"><small>' + L('від ', 'od ', 'from ') + '</small>' + pr(one) + '</div><p>' + L('Один фільм чи серіал, усі його уроки.', 'Jeden film lub serial, wszystkie jego lekcje.', 'One film or series, all its lessons.') + '</p><a class="kr-btn kr-g" href="#/catalog">' + L('Обрати фільм', 'Wybierz film', 'Choose a film') + '</a>' + ul([L('Усі 36 уроків курсу', 'Wszystkie 36 lekcji kursu', 'All 36 lessons of the course'), L('Сертифікат після іспиту', 'Certyfikat po egzaminie', 'Certificate after the exam'), L('Доступ назавжди', 'Dostęp na zawsze', 'Lifetime access')]) + '</div>' +
      '</div></div></section><div class="kr-wave kr-up"></div>' +
      '<section class="kr-faqk kr-w"><div><span class="kr-tag">' + L('Питання', 'Pytania', 'Questions') + '</span><h2>' + L('Перш ніж <span class="kr-s">почати</span>', 'Zanim <span class="kr-s">zaczniesz</span>', 'Before you <span class="kr-s">start</span>') + '</h2><img class="kr-mascot2" src="assets/kr/owl.svg" alt=""></div><div>' + (typeof faqHtml === 'function' ? faqHtml() : '') + '</div></section>' +
      '<section class="kr-w" style="padding:40px 20px"><div class="kr-sticks"><span class="kr-hint">' + L('Перетягуй наліпки', 'Przeciągaj naklejki', 'Drag the stickers') + '</span></div></section>' +
      '<section class="kr-end"><div class="kr-w"><h2 class="kr-rv">' + L('Будь у залі <span class="kr-s">першим</span>', 'Bądź na sali <span class="kr-s">pierwszy</span>', 'Be first <span class="kr-s">in the hall</span>') + '</h2><a class="kr-btn" href="#/trial">' + L('Почати безкоштовно', 'Zacznij za darmo', 'Start for free') + ' <i></i></a></div></section>';
  }
  function bind(root) {
    root.querySelectorAll('.kr-w8').forEach(function (w) { w.onclick = function () { w.classList.toggle('kr-on'); }; });
    var O = [['No, go ahead. Sit down.', 1, L('Саме так. Герой сідає, і розмова починається.', 'Właśnie tak. Bohater siada i zaczyna się rozmowa.', 'Exactly. He sits down and the conversation starts.')], ['Yes, I am full.', 0, L('Ой, так ти скажеш, що наївся. Спробуй ще.', 'Ojej, tak powiesz, że się najadłeś. Spróbuj jeszcze.', 'Oops, that means you’ve eaten enough. Try again.')], ['I sit is here.', 0, L('Майже. Порядок слів зламався, спробуй інший.', 'Prawie. Szyk zdania się posypał, spróbuj innej.', 'Close. The word order broke, try another.')]];
    var ob = root.querySelector('.kr-opts'), fb = root.querySelector('.kr-fb'), st = root.querySelector('.kr-stamp'), ag = root.querySelector('.kr-again');
    function deal() { ob.innerHTML = O.map(function (o, i) { return '<button class="kr-opt" type="button" data-i="' + i + '"><b>' + 'ABC'.charAt(i) + '</b>' + o[0] + '</button>'; }).join(''); fb.textContent = ''; st.classList.remove('kr-go'); ag.hidden = true;
      ob.querySelectorAll('.kr-opt').forEach(function (b) { b.onclick = function () { var o = O[b.dataset.i]; fb.textContent = o[2]; if (o[1]) { b.classList.add('kr-ok'); st.classList.add('kr-go'); ag.hidden = false; ob.querySelectorAll('.kr-opt').forEach(function (x) { x.disabled = true; }); } else { b.classList.remove('kr-no'); void b.offsetWidth; b.classList.add('kr-no'); } }; }); }
    ag.onclick = deal; deal();
    var T = TABS(), tabs = root.querySelector('.kr-tabs'), panel = root.querySelector('.kr-panel');
    tabs.innerHTML = T.map(function (x, i) { return '<button type="button" role="tab">' + x[0] + '</button>'; }).join('');
    function show(i) { tabs.querySelectorAll('button').forEach(function (b, j) { b.setAttribute('aria-selected', i === j); }); var x = T[i]; panel.classList.remove('kr-sw'); void panel.offsetWidth; panel.classList.add('kr-sw');
      panel.innerHTML = '<div><h3>' + x[1] + '</h3><ul>' + x[2].map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul><a class="kr-btn" href="#/trial">' + L('Спробувати', 'Wypróbuj', 'Try it') + ' <i></i></a></div><div class="kr-ph"><img src="assets/posters/s/' + x[3] + '-600.webp" alt="" loading="lazy"></div>'; }
    tabs.querySelectorAll('button').forEach(function (b, i) { b.onclick = function () { show(i); }; }); show(0);
    var row = root.querySelector('.kr-row'); root.querySelectorAll('.kr-arr button').forEach(function (b) { b.onclick = function () { row.scrollBy({left: row.clientWidth * .8 * b.dataset.d, behavior: 'smooth'}); }; });
    var box = root.querySelector('.kr-sticks'), K = [['t', L('Вчи з кіно', 'Ucz się z kina', 'Learn from film'), '8%', '22%', -8], ['t t2', L('Сцена 3!', 'Scena 3!', 'Scene 3!'), '62%', '18%', 6], ['t t3', L('Без зубріння', 'Bez wkuwania', 'No cramming'), '20%', '64%', 4], ['i', 'owl', '70%', '55%', -6], ['i', 'cat', '42%', '40%', 8], ['i', 'monkey', '6%', '40%', 5], ['t', 'A2 → B1', '62%', '80%', -4]];
    K.forEach(function (k) { var e = document.createElement('div'); e.className = 'kr-st ' + k[0].split(' ').map(function (x) { return 'kr-' + x; }).join(' '); e.style.left = k[2]; e.style.top = k[3]; e.style.transform = 'rotate(' + k[4] + 'deg)';
      if (k[0] === 'i') { var im = document.createElement('img'); im.src = 'assets/kr/' + k[1] + '.svg'; im.alt = ''; e.appendChild(im); } else e.textContent = k[1]; box.appendChild(e);
      e.addEventListener('pointerdown', function (ev) { ev.preventDefault(); e.setPointerCapture(ev.pointerId); e.classList.add('kr-dr'); var r = box.getBoundingClientRect(), ox = ev.clientX - e.offsetLeft, oy = ev.clientY - e.offsetTop;
        function mv(m) { e.style.left = Math.max(-20, Math.min(r.width - 40, m.clientX - ox)) + 'px'; e.style.top = Math.max(-20, Math.min(r.height - 30, m.clientY - oy)) + 'px'; }
        function up() { e.classList.remove('kr-dr'); e.removeEventListener('pointermove', mv); e.removeEventListener('pointerup', up); }
        e.addEventListener('pointermove', mv); e.addEventListener('pointerup', up); }); });
    if (!('IntersectionObserver' in window)) { root.querySelectorAll('.kr-rv').forEach(function (e) { e.classList.add('kr-in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('kr-in'); io.unobserve(x.target); } }); }, {threshold: .12});
    root.querySelectorAll('.kr-rv').forEach(function (e) { io.observe(e); });
  }
  /* ---------- «НАЛІПКИ»: головна після входу (дашборд) ---------- */
  var DAYS = function () { return [L('Пн', 'Pn', 'Mo'), L('Вт', 'Wt', 'Tu'), L('Ср', 'Śr', 'We'), L('Чт', 'Cz', 'Th'), L('Пт', 'Pt', 'Fr'), L('Сб', 'So', 'Sa'), L('Нд', 'Nd', 'Su')]; };
  var BI = {
    ticket: '<path d="M8 14h32v6a4 4 0 0 0 0 8v6H8v-6a4 4 0 0 0 0-8z" fill="#FFD84A" stroke="#050B1E" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 14v20" stroke="#050B1E" stroke-width="2.5" stroke-dasharray="3 3"/>',
    reel: '<circle cx="24" cy="24" r="15" fill="#FF7A6B" stroke="#050B1E" stroke-width="2.5"/><circle cx="24" cy="24" r="3.5" fill="#050B1E"/><circle cx="24" cy="15" r="3.5" fill="#F7F1E1" stroke="#050B1E" stroke-width="2"/><circle cx="24" cy="33" r="3.5" fill="#F7F1E1" stroke="#050B1E" stroke-width="2"/><circle cx="15" cy="24" r="3.5" fill="#F7F1E1" stroke="#050B1E" stroke-width="2"/><circle cx="33" cy="24" r="3.5" fill="#F7F1E1" stroke="#050B1E" stroke-width="2"/>',
    cal: '<rect x="9" y="12" width="30" height="27" rx="5" fill="#F7F1E1" stroke="#050B1E" stroke-width="2.5"/><path d="M9 20h30" stroke="#050B1E" stroke-width="2.5"/><path d="M17 9v6M31 9v6" stroke="#050B1E" stroke-width="2.5" stroke-linecap="round"/><path d="M18 29l4 4 8-8" fill="none" stroke="#050B1E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="M24 8l4.9 10 11 1.6-8 7.8 1.9 11L24 33.2l-9.8 5.2 1.9-11-8-7.8 11-1.6z" fill="#FFD84A" stroke="#050B1E" stroke-width="2.5" stroke-linejoin="round"/>',
    book: '<path d="M8 13c6-2 11-1 16 3 5-4 10-5 16-3v22c-6-2-11-1-16 3-5-4-10-5-16-3z" fill="#8FB4FF" stroke="#050B1E" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 16v22" stroke="#050B1E" stroke-width="2.5"/>',
    cup: '<path d="M15 10h18v8a9 9 0 0 1-18 0z" fill="#FFD84A" stroke="#050B1E" stroke-width="2.5" stroke-linejoin="round"/><path d="M15 13H9a5 5 0 0 0 6 7M33 13h6a5 5 0 0 1-6 7" fill="none" stroke="#050B1E" stroke-width="2.5"/><path d="M24 27v6M17 38h14l-2-5H19z" fill="#C8F08F" stroke="#050B1E" stroke-width="2.5" stroke-linejoin="round"/>'
  };
  function badge(b) { return '<div class="kr-bd' + (b[3] ? ' on' : '') + '"><span><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">' + BI[b[0]] + '</svg></span><b>' + esc(b[1]) + '</b><small>' + esc(b[2]) + '</small></div>'; }
  function dashKR() {
    var name = (USER.name || String(USER.email || '').split('@')[0] || '').split(/\s+/)[0], hr = new Date().getHours();
    var hi = hr < 5 ? L('Доброї ночі', 'Dobranoc', 'Good night') : hr < 12 ? L('Доброго ранку', 'Dzień dobry', 'Good morning') : hr < 18 ? L('Добрий день', 'Dzień dobry', 'Good afternoon') : L('Добрий вечір', 'Dobry wieczór', 'Good evening');
    return Promise.all([API.listCourses(false), API.myEnrollments().catch(function () { return []; }), API.myProgress().catch(function () { return []; }), loadActivity().catch(function () { return {days:{}, streak:0, best:0, today:{l:0, r:0}}; }), srsRows().catch(function () { return {}; })]).then(function (r) {
      var courses = (r[0] || []).filter(function (c) { return c.published !== false; }), enr = r[1] || [], done = {}, act = r[3], words = Object.keys(r[4] || {}).length;
      (r[2] || []).forEach(function (p) { done[p.lesson_id] = p; });
      var mine = courses.filter(function (c) { return enr.indexOf(c.id) > -1; }); if (!mine.length) mine = courses.filter(function (c) { return isFreeCourse(c); });
      var other = courses.filter(function (c) { return mine.indexOf(c) < 0; });
      var nDone = Object.keys(done).length, perf = (r[2] || []).some(function (p) { return +p.score >= 100; });
      var avg = nDone ? Math.round((r[2] || []).reduce(function (s, p) { return s + (+p.score || 0); }, 0) / nDone) : 0;
      /* тиждень: з понеділка */
      var wd = (new Date().getDay() + 6) % 7, week = [];
      for (var i = 0; i < 7; i++) { var k = todayStr(i - wd), a = act.days[k] || {l:0, r:0}; week.push({d:DAYS()[i], l:a.l || 0, r:a.r || 0, now:i === wd, fut:i > wd, on:!!act.days[k]}); }
      var mx = Math.max(1, Math.max.apply(null, week.map(function (w) { return w.l; }))), wl = week.reduce(function (s, w) { return s + w.l; }, 0);
      var B = [['ticket', L('Перший сеанс', 'Pierwszy seans', 'First screening'), L('1 урок', '1 lekcja', '1 lesson'), nDone >= 1], ['reel', L('Кіноман', 'Kinoman', 'Movie buff'), L('10 уроків', '10 lekcji', '10 lessons'), nDone >= 10], ['cal', L('Тиждень у залі', 'Tydzień na sali', 'A week in'), L('7 днів поспіль', '7 dni z rzędu', '7 days in a row'), act.best >= 7], ['star', L('Без жодної помилки', 'Bez błędu', 'Flawless'), L('урок на 100%', 'lekcja na 100%', 'a 100% lesson'), perf], ['book', L('Словник', 'Słownik', 'Word keeper'), L('50 слів', '50 słów', '50 words'), words >= 50], ['cup', L('Марафонець', 'Maratończyk', 'Marathoner'), L('36 уроків', '36 lekcji', '36 lessons'), nDone >= 36]];
      var nb = B.filter(function (b) { return b[3]; }).length;
      var d = document.createElement('div'); d.className = 'kr kr-dash';
      d.innerHTML = '<div class="kr-w"><header class="kr-dh"><div><p>' + esc(hi) + '</p><h1>' + esc(name) + '</h1></div><div class="kr-dlv"><span>' + L('Пройдено уроків', 'Ukończone lekcje', 'Lessons done') + '</span><b id="krAll">' + nDone + '</b><i><em id="krAllBar" style="width:0"></em></i></div></header>' +
        '<div class="kr-dg">' +
        '<section class="kr-cont" id="krCont"><span class="kr-chip">' + L('Продовжити', 'Kontynuuj', 'Continue') + '</span><h2>' + L('Шукаю наступну сцену…', 'Szukam następnej sceny…', 'Finding your next scene…') + '</h2></section>' +
        '<section class="kr-tiles">' +
          '<div class="kr-tile y"><span>' + L('Серія', 'Seria', 'Streak') + '</span><b>' + act.streak + '</b><small>' + L('днів поспіль', 'dni z rzędu', 'days in a row') + ', ' + L('рекорд ', 'rekord ', 'best ') + act.best + '</small></div>' +
          '<div class="kr-tile s"><span>' + L('Середній бал', 'Średni wynik', 'Average score') + '</span><b>' + avg + '<sup>%</sup></b><small>' + L('за всі уроки', 'ze wszystkich lekcji', 'across all lessons') + '</small></div>' +
          '<div class="kr-tile c"><span>' + L('Слова в пам’яті', 'Słowa w pamięci', 'Words kept') + '</span><b>' + words + '</b><small><a href="#/review">' + L('Повторити', 'Powtórz', 'Review') + '</a></small></div>' +
          '<div class="kr-tile w"><span>' + L('Нагороди', 'Nagrody', 'Badges') + '</span><b>' + nb + '<sup>/' + B.length + '</sup></b><small><a href="#/achievements">' + L('Усі нагороди', 'Wszystkie nagrody', 'All badges') + '</a></small></div>' +
        '</section>' +
        '<section class="kr-act"><div class="kr-act-h"><div><span>' + L('Твій тиждень', 'Twój tydzień', 'Your week') + '</span><b>' + wl + ' <small>' + L('уроків', 'lekcji', 'lessons') + '</small></b></div><a class="kr-mini" href="#/top">' + L('Рейтинг', 'Ranking', 'Leaderboard') + '</a></div>' +
          '<div class="kr-bars">' + week.map(function (w) { var h = w.l ? Math.max(18, Math.round(w.l / mx * 100)) : 10; return '<div class="kr-bar' + (w.now ? ' now' : '') + (w.fut ? ' fut' : '') + '"><div class="kr-bt"><i style="--h:' + h + '%">' + (w.now || w.l ? '<em>' + w.l + '</em>' : '') + '</i></div><span>' + w.d + '</span></div>'; }).join('') + '</div></section>' +
        '<section class="kr-streak"><h3>' + L('Серія тижня', 'Seria tygodnia', 'This week') + '</h3><div class="kr-pills">' + week.map(function (w) { return '<span class="' + (w.on ? 'on' : '') + (w.now ? ' now' : '') + (w.fut ? ' fut' : '') + '"><b>' + w.d + '</b><i aria-hidden="true"></i></span>'; }).join('') + '</div>' +
          (!act.today.l && act.streak ? '<p class="kr-warn">' + L('Один урок сьогодні, і серія не згорить.', 'Jedna lekcja dziś i seria przetrwa.', 'One lesson today keeps your streak.') + '</p>' : '<p class="kr-ok">' + (act.today.l ? L('Сьогодні вже є урок. Так тримати!', 'Dziś już jest lekcja. Tak trzymaj!', 'A lesson done today. Keep going!') : L('Почни серію з одного уроку.', 'Zacznij serię od jednej lekcji.', 'Start a streak with one lesson.')) + '</p>') + '</section>' +
        '<section class="kr-bds"><div class="kr-sh"><h3>' + L('Нагороди', 'Nagrody', 'Badges') + ' <span class="kr-cnt">' + nb + '</span></h3><a href="#/achievements">' + L('Усі', 'Wszystkie', 'View all') + '</a></div><div class="kr-bdr">' + B.map(badge).join('') + '</div></section>' +
        '</div>' +
        (mine.length ? '<section class="kr-my"><div class="kr-sh"><h3>' + L('Твої фільми', 'Twoje filmy', 'Your films') + '</h3><a href="#/catalog">' + L('Каталог', 'Katalog', 'Catalog') + '</a></div><div class="kr-myr">' + mine.map(function (c) { var s = img(c); return '<a class="kr-mc" href="#/course/' + esc(c.id) + '" data-c="' + esc(c.id) + '"><span class="kr-mi">' + (s ? '<img src="' + s + '" alt="" loading="lazy">' : '') + '</span><b>' + esc(ttl(c)) + '</b><i><em style="width:0"></em></i><small>…</small></a>'; }).join('') + '</div></section>' : '') +
        (other.length ? '<section class="kr-my kr-oth"><div class="kr-sh"><h3>' + L('Ще в прокаті', 'Jeszcze na ekranach', 'Also showing') + '</h3></div><div class="kr-myr">' + other.map(function (c) { var s = img(c); return '<a class="kr-mc" href="#/course/' + esc(c.id) + '"><span class="kr-mi">' + (s ? '<img src="' + s + '" alt="" loading="lazy">' : '') + '</span><b>' + esc(ttl(c)) + '</b><small>' + esc(c.level || '') + '</small></a>'; }).join('') + '</div></section>' : '') +
        '<nav class="kr-ql" aria-label="' + esc(L('Ще', 'Więcej', 'More')) + '">' + [['#/words', L('Словник', 'Słownik', 'Words')], ['#/chats', L('Чати з героями', 'Czaty z bohaterami', 'Character chats')], ['#/guide', L('Граматика', 'Gramatyka', 'Grammar')], ['#/review', L('Повторення', 'Powtórka', 'Review')], ['#/test', L('Тест рівня', 'Test poziomu', 'Level test')], ['#/class', L('Моя група', 'Moja grupa', 'My group')], ['#/cabinet', L('Кабінет', 'Konto', 'Account')]].map(function (x) { return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></div>';
      $app.innerHTML = ''; $app.appendChild(d); try { dashClass(d); } catch (e) {}
      /* наступний урок і прогрес курсів */
      var best = null, tot = 0, totD = 0;
      return Promise.all(mine.map(function (c) { return API.listLessonsIdx(c.id).then(function (ls) {
        var dn = ls.filter(function (l) { return done[l.id]; }).length, nx = ls.filter(function (l) { return !done[l.id] && lessonTasks(l); })[0];
        tot += ls.length; totD += dn;
        var a = d.querySelector('.kr-mc[data-c="' + c.id + '"]'); if (a) { a.querySelector('em').style.width = (ls.length ? Math.round(dn / ls.length * 100) : 0) + '%'; a.querySelector('small').textContent = dn + ' / ' + ls.length + ' ' + L('уроків', 'lekcji', 'lessons'); }
        if (nx && (!best || (dn > 0 && !best.d))) best = {c:c, l:nx, d:dn, n:ls.length};
      }).catch(function () {}); })).then(function () {
        var bar = d.querySelector('#krAllBar'); if (bar) bar.style.width = (tot ? Math.round(totD / tot * 100) : 0) + '%';
        var al = d.querySelector('#krAll'); if (al && tot) al.innerHTML = totD + '<sup>/' + tot + '</sup>';
        var box = d.querySelector('#krCont'); if (!box) return;
        if (!best) { box.innerHTML = '<span class="kr-chip">' + L('Що далі', 'Co dalej', 'What next') + '</span><h2>' + L('Обери фільм і почни першу сцену', 'Wybierz film i zacznij pierwszą scenę', 'Pick a film and start the first scene') + '</h2><a class="kr-go" href="#/catalog"><span>' + L('Каталог', 'Katalog', 'Catalog') + '</span></a>'; return; }
        var s = img(best.c, 600), pct = best.n ? Math.round(best.d / best.n * 100) : 0;
        box.style.setProperty('--bg', s ? 'url("' + s + '")' : 'none');
        box.innerHTML = '<div class="kr-ct"><span class="kr-chip">' + (best.d ? L('Продовжити урок', 'Kontynuuj lekcję', 'Continue lesson') : L('Перший урок', 'Pierwsza lekcja', 'First lesson')) + '</span><span class="kr-cn">' + (best.d + 1) + '/' + best.n + '</span></div>' +
          '<p class="kr-cf">' + esc(ttl(best.c)) + '</p><h2>' + esc(tr(best.l, 'title')) + '</h2><p class="kr-cg">' + esc(lGram(best.l) || '') + '</p>' +
          '<div class="kr-cp"><i><em style="width:' + pct + '%"></em></i><small>' + pct + '%</small></div>' +
          '<a class="kr-go" href="#/lesson/' + esc(best.l.id) + '" aria-label="' + esc(L('Грати сцену', 'Graj scenę', 'Play the scene')) + '"><span>' + L('Грати!', 'Graj!', 'Play!') + '</span></a>';
      });
    });
  }
  function viewHomeKR() {
    $app.removeAttribute('data-live');
    return API.listCourses(false).then(function (cs) {
      cs = (cs || []).filter(function (c) { return c.published !== false; });
      var d = document.createElement('div'); d.className = 'kr'; d.innerHTML = hero(cs) + demo() + rest(cs);
      $app.innerHTML = ''; $app.appendChild(d); bind(d);
    });
  }
  var _vh = viewHome;
  viewHome = function () { return (USER ? dashKR() : viewHomeKR()).catch(function (e) { try { console.warn(e); } catch (x) {} return _vh(); }); };
})();
/* ================= КІМНАТА ТАЛІСМАНА ================= */
function roomSec(E, c, s) {
  if (!window.MLROOM || !MLROOM.has(c.slug)) return '';
  var own = s.owned || [], rm = (s.equipped || {}).room || {}, its = E.items.filter(function (i) { return i.kind === 'room'; }), n = its.filter(function (i) { return own.indexOf(i.id) > -1; }).length;
  return '<h3 class="w-h" id="krRoom">' + L3('Кімната талісмана', 'Pokój maskotki', 'Mascot’s room') + ' <span class="rm-n">' + n + ' / ' + its.length + '</span></h3><div class="rm-g">' + its.map(function (i) {
    var has = own.indexOf(i.id) > -1, on = !!rm[i.id], poor = !s.admin && s.coins < i.price;
    return '<div class="rm-i eco-item' + (on ? ' on' : '') + '"><span class="rm-t">' + MLROOM.thumb(c.slug, i.id) + '</span><b>' + esc(wl(i.name)) + '</b>' +
      (has ? '<button type="button" class="kr-btn ' + (on ? 'kr-g' : '') + '" data-rm="' + i.id + '" data-on="' + (on ? 0 : 1) + '">' + (on ? L3('Прибрати', 'Schowaj', 'Put away') : L3('Поставити', 'Postaw', 'Place')) + '</button>'
        : '<button type="button" class="kr-btn' + (poor ? ' poor' : '') + '" data-rmbuy="' + i.id + '">' + ecoIco(E) + ' ' + i.price + '</button>') + '</div>';
  }).join('') + '</div>';
}
function roomBind(body, c, E, s, redraw) {
  body.querySelectorAll('[data-rmbuy]').forEach(function (b) { b.onclick = function () {
    var it = ecoItem(E, b.dataset.rmbuy); if (!s.admin && s.coins < it.price) { toast(L3('Не вистачає монет: ', 'Brakuje monet: ', 'Coins missing: ') + (it.price - s.coins) + '. ' + L3('Їх дають за уроки.', 'Dostaniesz je za lekcje.', 'Lessons pay them.'), 'err'); return; }
    ecoBuy(c, E, it.id, b).then(function (ns) { redraw(ns); roomShow(); }).catch(function () {});
  }; });
  body.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { b.disabled = true; rpc('eco_room', {p_course:c.id, p_item:b.dataset.rm, p_on:b.dataset.on === '1'}).then(function (ns) { ecoPut(c, ns); redraw(ns); roomShow(); }).catch(function (e) { b.disabled = false; toast(esc(e.message), 'err'); }); }; });
}
function roomShow() { var h = document.querySelector('.eco-home'); if (h) h.scrollIntoView({behavior:'smooth', block:'center'}); }

/* ================= КАРТКА «ПОДІЛИТИСЯ» ================= */
var PET_CSS = '.pe-o1 *,.pe-o2 *,.pe-o3 *{stroke-linejoin:round;stroke-linecap:round;opacity:1}.pe-o1 *{stroke:#050B1E!important;stroke-width:21px!important}.pe-o2 *{stroke:#F7F1E1!important;stroke-width:15px!important}.pe-o3 *{stroke:#050B1E!important;stroke-width:6px!important}.pe-seal{fill:#FFD84A;stroke:#050B1E;stroke-width:4}';
function svgImg(svg, w, h, css) {
  return new Promise(function (ok) {
    var s = svg.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" ').replace(/^(<svg[^>]*>)/, '$1' + (css ? '<style>' + css + '</style>' : ''));
    var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
function shareUrl(slug) { return myProf().catch(function () { return null; }).then(function (p) { return siteUrl().replace(/\/$/, '') + '/' + (p && p.friend_code ? '?ref=' + encodeURIComponent(p.friend_code) : '') + '#/team/' + slug; }); }
/* o: {c, F, kind:'team'|'lesson'|'exam', pct, title, num} → canvas 1080×1920 (сторіз) */
function shareCanvas(o) {
  var E = ecoOf(o.c), W = 1080, H = 1920, INK = '#050B1E', CR = '#F7F1E1', all = {}; if (window.MLROOM) MLROOM.ids.forEach(function (i) { all[i] = true; });
  var fnt = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 80px Unbounded', 'Ґя'), document.fonts.load('700 40px Onest', 'Ґя'), document.fonts.load('900 80px Unbounded', 'Aa'), document.fonts.load('700 40px Onest', 'Aa')]).catch(function () {}) : Promise.resolve();
  return Promise.all([fnt, window.MLROOM && MLROOM.has(o.c.slug) ? svgImg(MLROOM.svg(o.c.slug, all).replace(' slice', ' meet'), 1440, 1040) : null, E ? svgImg(kPet(E, 2, 'happy', o.F && o.F.color), 800, 800, PET_CSS) : null]).then(function (r) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var rr = function (a, b, w, h, q) { x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath(); };
    var box = function (a, b, w, h, q, f) { x.fillStyle = INK; rr(a + 12, b + 12, w, h, q); x.fill(); x.fillStyle = f; rr(a, b, w, h, q); x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); };
    var fit = function (t, max, size, f) { do { x.font = f.replace('$', size); size -= 2; } while (x.measureText(t).width > max && size > 24); };
    var wrap = function (t, max) { var ws = String(t).split(/\s+/), ls = [], l = ''; ws.forEach(function (w) { if (l && x.measureText(l + ' ' + w).width > max) { ls.push(l); l = w; } else l = l ? l + ' ' + w : w; }); if (l) ls.push(l); return ls; };
    x.fillStyle = '#0A1430'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(247,241,225,.08)'; for (var i = 30; i < W; i += 54) for (var j = 30; j < H; j += 54) { x.beginPath(); x.arc(i, j, 4, 0, 7); x.fill(); }
    x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = '900 52px Unbounded'; x.fillStyle = CR; x.fillText('Movi', 80, 250); var lw = x.measureText('Movi').width; box(92 + lw, 210, x.measureText('Lang').width + 36, 78, 16, '#FFD84A'); x.fillStyle = INK; x.fillText('Lang', 110 + lw, 251);
    x.textAlign = 'center';
    var head = o.kind === 'team' ? L3('Моя команда', 'Moja drużyna', 'My team') : o.kind === 'exam' ? L3('Іспит складено!', 'Egzamin zdany!', 'Exam passed!') : L3('Урок ', 'Lekcja ', 'Lesson ') + (o.num || '') + L3(' пройдено!', ' za mną!', ' done!');
    fit(head, 920, 82, '900 $px Unbounded'); x.fillStyle = CR; x.fillText(head, W / 2, 385);
    x.fillStyle = '#C6CEE2'; fit(tr(o.c, 'title'), 920, 42, '700 $px Onest'); x.fillText(tr(o.c, 'title'), W / 2, 465);
    var bx = 70, by = 530, bw = 940, bh = 680; x.fillStyle = INK; rr(bx + 16, by + 16, bw, bh, 48); x.fill(); x.save(); rr(bx, by, bw, bh, 48); x.clip(); x.fillStyle = wTone(o.c); x.fillRect(bx, by, bw, bh); if (r[1]) x.drawImage(r[1], bx, by, bw, bh); if (r[2]) x.drawImage(r[2], W / 2 - 185, by + bh - 420, 370, 370); x.restore(); x.lineWidth = 10; x.strokeStyle = CR; rr(bx, by, bw, bh, 48); x.stroke();
    if (o.kind !== 'team' && o.pct != null) { x.save(); x.translate(885, 1165); x.rotate(.14); x.fillStyle = INK; x.beginPath(); x.arc(10, 10, 122, 0, 7); x.fill(); x.fillStyle = '#FFD84A'; x.beginPath(); x.arc(0, 0, 122, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.fillStyle = INK; x.font = '900 66px Unbounded'; x.fillText(o.pct + '%', 0, 4); x.restore(); }
    var F = o.F, y = o.kind === 'team' ? 1290 : 1315;
    if (F) { box(120, y, 840, 170, 36, F.color); x.fillStyle = '#0A1430'; x.beginPath(); x.arc(220, y + 85, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = CR; x.stroke(); x.font = '62px sans-serif'; x.fillStyle = '#fff'; x.fillText(wEmo(F.icon), 220, y + 90); x.fillStyle = wInk(F.color); x.textAlign = 'left'; fit(wl(F), 610, 52, '900 $px Unbounded'); x.fillText(wl(F), 310, y + 65); fit(wl(F.motto), 610, 34, '700 $px Onest'); x.fillText(wl(F.motto), 310, y + 122); x.textAlign = 'center'; y += 210; }
    if (o.kind !== 'team' && o.title) { x.fillStyle = CR; x.font = '700 40px Onest'; wrap('«' + o.title + '»', 860).slice(0, 2).forEach(function (t, k, ar) { x.fillText(t, W / 2, y + 24 + k * 50); if (k === ar.length - 1) y += 60 + k * 50; }); }
    var ask = F ? L3('А ти за яку команду?', 'A ty w której drużynie?', 'Which team are you?') : L3('А ти зможеш?', 'A ty dasz radę?', 'Can you do it?');
    y = Math.max(y + 30, 1540); x.save(); x.translate(W / 2, y + 60); x.rotate(-.025); box(-420, -55, 840, 118, 26, '#FFD84A'); x.fillStyle = INK; fit(ask, 760, 48, '900 $px Unbounded'); x.fillText(ask, 0, 5); x.restore();
    x.fillStyle = CR; x.font = '700 38px Onest'; x.fillText(location.host.replace(/^www\./, '') + ' ' + L3('· тест на 5 питань', '· test, 5 pytań', '· 5-question test').replace('· ', '— '), W / 2, y + 180);
    return cv;
  });
}
function shareOpen(o) {
  var w = mbox('<div class="kr sh"><h3>' + L3('Поділитися', 'Udostępnij', 'Share') + '</h3><div class="sh-p"><p>' + L3('Малюю картку…', 'Rysuję kartę…', 'Drawing your card…') + '</p></div><div class="sh-b"><button type="button" class="kr-btn" data-s hidden>' + L3('Поділитися', 'Udostępnij', 'Share') + '</button><button type="button" class="kr-btn kr-g" data-d disabled>' + L3('Зберегти картинку', 'Zapisz obrazek', 'Save image') + '</button><button type="button" class="kr-btn kr-g" data-l>' + L3('Копіювати посилання', 'Kopiuj link', 'Copy link') + '</button></div></div>') || document.getElementById('mBox');
  w = document.getElementById('mBox'); var url = siteUrl();
  shareUrl(o.c.slug).then(function (u) { url = u; });
  w.querySelector('[data-l]').onclick = function () { navigator.clipboard.writeText(url).then(function () { toast(L3('Посилання скопійовано', 'Link skopiowany', 'Link copied')); }).catch(function () { prompt('', url); }); };
  shareCanvas(o).then(function (cv) {
    cv.toBlob(function (bl) {
      if (!bl || !document.body.contains(w)) return; var src = URL.createObjectURL(bl), nm = 'movilang-' + o.c.slug + '.png', file = null; try { file = new File([bl], nm, {type:'image/png'}); } catch (e) {}
      w.querySelector('.sh-p').innerHTML = '<img src="' + src + '" alt="' + esc(L3('Твоя картка', 'Twoja karta', 'Your card')) + '">';
      var d = w.querySelector('[data-d]'), s = w.querySelector('[data-s]'); d.disabled = false; d.onclick = function () { var a = document.createElement('a'); a.href = src; a.download = nm; document.body.appendChild(a); a.click(); a.remove(); };
      if (file && navigator.canShare && navigator.canShare({files:[file]})) { s.hidden = false; s.onclick = function () { navigator.share({files:[file], text:(o.F ? L3('Моя команда: ', 'Moja drużyna: ', 'My team: ') + wl(o.F) + '. ' + L3('А твоя?', 'A twoja?', 'What about yours?') : L3('Вчу мову з фільмів', 'Uczę się języka z filmów', 'Learning a language from films')) + ' ' + url}).catch(function () {}); }; }
    }, 'image/png');
  }).catch(function (e) { try { console.warn(e); } catch (x) {} var p = w.querySelector('.sh-p'); if (p) p.innerHTML = '<p>' + L3('Не вдалося намалювати картку. Посилання можна скопіювати.', 'Nie udało się narysować karty. Możesz skopiować link.', 'Could not draw the card. You can still copy the link.') + '</p>'; });
}
/* кнопка на екрані результату кожного уроку */
function shareLesson(card, pct, lesson) {
  var host = card.querySelector('.tres'); if (!host || !lesson || !lesson.course_id || host.querySelector('.sh-go')) return;
  var b = document.createElement('button'); b.type = 'button'; b.className = 'sh-go'; b.textContent = L3('Поділитися результатом', 'Udostępnij wynik', 'Share my result'); host.appendChild(b);
  b.onclick = function () { b.disabled = true; API.getCourse(lesson.course_id).then(function (c) { return (worldOf(c) ? wFaction(c).catch(function () { return null; }) : Promise.resolve(null)).then(function (f) { var ex = !!(lesson.variants && lesson.variants.cert) && pct >= 70; shareOpen({c:c, F:f && worldOf(c).factions[f], kind:ex ? 'exam' : 'lesson', pct:pct, num:lesson.num, title:tr(lesson, 'title')}); }); }).catch(function () {}).then(function () { b.disabled = false; }); };
}
/* публічна сторінка тесту: #/team або #/team/<slug>, акаунт не потрібен */
function viewTeam(slug) {
  return API.listCourses(false).then(function (cs) {
    cs = cs.filter(function (c) { return c.published !== false && worldOf(c); }); var c = cs.filter(function (x) { return x.slug === slug; })[0];
    if (!c) { $app.innerHTML = '<div class="kr kx"><div class="kr-w"><h1>' + L3('За яку команду ти?', 'W której drużynie jesteś?', 'Which team are you?') + '</h1><p class="kx-l">' + L3('Обери фільм і дай відповідь на 5 питань. Акаунт не потрібен.', 'Wybierz film i odpowiedz na 5 pytań. Konto nie jest potrzebne.', 'Pick a film and answer 5 questions. No account needed.') + '</p><div class="tm-g">' + cs.map(function (x) { return '<a href="#/team/' + esc(x.slug) + '" style="--cp:' + wTone(x) + '"><span>' + kPet(ecoOf(x), 2) + '</span><b>' + esc(tr(x, 'title')) + '</b></a>'; }).join('') + '</div></div></div>'; return; }
    var W = worldOf(c), E = ecoOf(c);
    return wFaction(c).catch(function () { return null; }).then(function (f) {
      var F = f && W.factions[f], all = {}; if (window.MLROOM) MLROOM.ids.forEach(function (i) { all[i] = true; });
      $app.innerHTML = '<div class="kr kx"><div class="kr-w tm"><div class="tm-r">' + (window.MLROOM && MLROOM.has(c.slug) ? MLROOM.svg(c.slug, all) : '') + '<span>' + kPet(E, 2, 'happy', F ? F.color : '') + '</span></div><div class="tm-t"><p class="kx-l">' + esc(tr(c, 'title')) + '</p>' +
        (F ? '<h1>' + esc(wl(F)) + '</h1><div class="ob-teams">' + wCrest(F) + '</div><p>' + esc(wl(F.motto)) + '</p><div class="kx-r"><button type="button" class="kr-btn" id="tmS">' + L3('Поділитися', 'Udostępnij', 'Share') + '</button><a class="kr-btn kr-g" href="#/course/' + esc(c.id) + '">' + (c.free_first !== false ? L3('Перший урок безкоштовно', 'Pierwsza lekcja za darmo', 'First lesson free') : L3('Подивитися курс', 'Zobacz kurs', 'See the course')) + '</a></div><p><a href="#/team">' + L3('Тест за іншим фільмом', 'Test z innego filmu', 'Test for another film') + '</a></p>'
          : '<h1>' + esc(wl(W.ritual.title)) + '</h1><div class="ob-teams">' + Object.keys(W.factions).map(function (k) { return wCrest(W.factions[k]); }).join('') + '</div><p>' + L3('5 питань, і ти знаєш свою команду. Акаунт не потрібен.', '5 pytań i znasz swoją drużynę. Konto nie jest potrzebne.', '5 questions and you know your team. No account needed.') + '</p><button type="button" class="kr-btn" id="tmG">' + L3('Пройти тест', 'Zrób test', 'Take the test') + '</button>') + '</div></div></div>';
      var g = document.getElementById('tmG'), s = document.getElementById('tmS');
      if (g) g.onclick = function () { startGate(c, {tut:false, test:true}, 36, function () { viewTeam(slug); }); };
      if (s) s.onclick = function () { shareOpen({c:c, F:F, kind:'team'}); };
    });
  });
}

/* ================= КАБІНЕТ УЧИТЕЛЯ І ГРУПА УЧНЯ ================= */
function hwTitle(h) { return (h.num ? h.num + '. ' : '') + (LANG === 'pl' ? h.title_pl || h.title : LANG === 'en' ? h.title_en || h.title : h.title); }
function dayTxt(d) { if (!d) return ''; try { return new Date(d + 'T12:00:00').toLocaleDateString(LANG === 'uk' ? 'uk-UA' : LANG === 'pl' ? 'pl-PL' : 'en-GB', {day:'numeric', month:'long'}); } catch (e) { return d; } }
function sure(b, fn) { b.onclick = function () { if (b.dataset.ok) { b.disabled = true; fn(); return; } b.dataset.ok = 1; var o = b.textContent; b.textContent = L3('Точно? Натисни ще раз', 'Na pewno? Kliknij jeszcze raz', 'Sure? Tap again'); setTimeout(function () { if (document.body.contains(b)) { delete b.dataset.ok; b.textContent = o; } }, 4000); }; }
function xErr(e) { var m = String(e && e.message || e); toast(/no group/.test(m) ? L3('Групи з таким кодом немає', 'Nie ma grupy z takim kodem', 'No group with this code') : /own group/.test(m) ? L3('Це твоя власна група', 'To twoja własna grupa', 'This is your own group') : /too many/.test(m) ? L3('Забагато: досягнуто ліміту', 'Osiągnięto limit', 'Limit reached') : L3('Не вдалося. Спробуй ще раз.', 'Nie udało się. Spróbuj ponownie.', 'That did not work. Try again.'), 'err'); }
function viewTeacher(gid) {
  if (!requireUser()) return Promise.resolve(); if (needSb()) return Promise.resolve();
  if (gid) return viewTeacherGroup(gid);
  return rpc('t_groups').then(function (gs) {
    if (!gs) { $app.innerHTML = '<div class="kr kx"><div class="kr-w"><h1>' + L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area') + '</h1><p class="kx-l">' + L3('Групи, домашні завдання й прогрес учнів в одному місці. ' + (USER.role === 'admin' ? 'На цьому акаунті доступ учителя ще не ввімкнено.' : 'Напиши, кого навчаєш, і ми розглянемо заявку.'), 'Grupy, prace domowe i postępy uczniów w jednym miejscu. ' + (USER.role === 'admin' ? 'Na tym koncie dostęp nauczyciela nie jest jeszcze włączony.' : 'Napisz, kogo uczysz, a rozpatrzymy prośbę.'), 'Groups, homework and student progress in one place. ' + (USER.role === 'admin' ? 'Teacher access is not on for this account yet.' : 'Tell us who you teach and we will review your request.')) + '</p>' + (USER.role === 'admin' ? '<button type="button" class="kr-btn" id="tMe">' + L3('Увімкнути для мого акаунта', 'Włącz dla mojego konta', 'Turn on for my account') + '</button><p class="kx-h"><a href="#/admin" id="tAdm">' + L3('Дати доступ іншій людині', 'Dostęp dla innej osoby', 'Give access to someone else') + '</a></p>' : '<div id="tReq"></div>') + '</div></div>'; tchApply(); var me = document.getElementById('tMe'), ta = document.getElementById('tAdm'); if (me) me.onclick = function () { me.disabled = true; rpc('t_set', {p_user:USER.id, p_on:true}).then(function () { lsSet('ml_tch', USER.id); toast(L3('Доступ учителя відкрито', 'Dostęp nauczyciela włączony', 'Teacher access is on')); viewTeacher(); }).catch(function (e) { me.disabled = false; xErr(e); }); }; if (ta) ta.onclick = function () { adminTab = 'teachers'; }; return; }
    $app.innerHTML = '<div class="kr kx"><div class="kr-w"><h1>' + L3('Мої групи', 'Moje grupy', 'My groups') + '</h1><p><button type="button" class="kx-x kx-how" id="tHow">' + L3('Як це працює', 'Jak to działa', 'How it works') + '</button></p><form class="kx-f" id="tgF"><label>' + L3('Назва нової групи', 'Nazwa nowej grupy', 'New group name') + '<input maxlength="60" required id="tgN" placeholder="' + esc(L3('Наприклад: 7-А, англійська', 'Na przykład: 7A, angielski', 'For example: 7A, English')) + '"></label><button class="kr-btn">' + L3('Створити', 'Utwórz', 'Create') + '</button></form>' +
      (gs.length ? '<div class="kx-g">' + gs.map(function (g) { return '<a class="kx-c" href="#/teacher/' + esc(g.id) + '"><b>' + esc(g.name) + '</b><span><strong>' + g.members + '</strong> ' + L3('учнів', 'uczniów', 'students') + '</span><span><strong>' + g.active + '</strong> ' + L3('активні за тиждень', 'aktywni w tym tygodniu', 'active this week') + '</span><span><strong>' + g.homework + '</strong> ' + L3('завдань', 'zadań', 'assignments') + '</span></a>'; }).join('') + '</div>' : '<p class="kx-e">' + L3('Груп ще немає. Створи першу, і ти отримаєш код для учнів.', 'Nie ma jeszcze grup. Utwórz pierwszą, a dostaniesz kod dla uczniów.', 'No groups yet. Create one and you will get a code for your students.') + '</p>') + '</div></div>';
    document.getElementById('tHow').onclick = tchTour; tchTourAuto(gs);
    document.getElementById('tgF').onsubmit = function (e) { e.preventDefault(); var n = document.getElementById('tgN').value.trim(); if (!n) return; rpc('t_group_new', {p_name:n}).then(function (id) { location.hash = '#/teacher/' + id; }).catch(xErr); };
  });
}
/* ---- звіт про помилки: дані з task_times (c — скільки пунктів на навичку, e — помилки) ---- */
function skName(k) { return ({gra:L3('Граматика', 'Gramatyka', 'Grammar'), voc:L3('Слова', 'Słówka', 'Vocabulary'), ord:L3('Порядок слів', 'Szyk zdania', 'Word order'), wri:L3('Письмо й правопис', 'Pisanie i pisownia', 'Writing and spelling'), dia:L3('Репліки в діалозі', 'Kwestie w dialogu', 'Dialogue lines'), sto:L3('Розуміння сцени', 'Rozumienie sceny', 'Understanding the scene'), spk:L3('Мовлення', 'Mówienie', 'Speaking')})[k] || ''; }
function teStats(rows) {
  var K = {}, M = {}, Ls = {}, bad = 0, all = 0, str = function (x) { return typeof x === 'string' ? x.slice(0, 200) : ''; };
  rows.forEach(function (a) { var n = 0, q = 0; (Array.isArray(a.t) ? a.t : []).forEach(function (z) {
      Object.keys(z.c && typeof z.c === 'object' ? z.c : {}).forEach(function (k) { var v = Math.min(200, Math.max(0, +z.c[k] || 0)); if (!skName(k)) return; (K[k] = K[k] || {n:0, b:0}).n += v; q += v; });
      (Array.isArray(z.e) ? z.e : []).slice(0, 12).forEach(function (e) { if (!Array.isArray(e) || !skName(e[0])) return; n++; (K[e[0]] = K[e[0]] || {n:0, b:0}).b++;
        var id = norm(str(e[1])) + '|' + norm(str(e[3])), m = M[id] = M[id] || {k:e[0], q:str(e[1]), r:str(e[3]), g:{}, u:{}, n:0, l:a}; m.n++; m.u[a.u] = 1; var gv = str(e[2]); m.g[gv] = (m.g[gv] || 0) + 1; }); });
    if (!q) return; bad += n; all += q; var L = Ls[a.l + a.tg] = Ls[a.l + a.tg] || {a:a, b:0, n:0}; L.b += n; L.n += q; });
  var pc = function (x) { return Math.min(100, Math.round(x.b / Math.max(1, x.n) * 100)); };
  return {bad:bad, all:all, pc:pc, sk:Object.keys(K).filter(function (k) { return K[k].n; }).map(function (k) { return {k:k, n:K[k].n, b:K[k].b, p:pc(K[k])}; }).sort(function (a, b) { return b.p - a.p || b.b - a.b; }),
    ls:Object.keys(Ls).map(function (k) { return Ls[k]; }).filter(function (x) { return x.b; }).sort(function (a, b) { return pc(b) - pc(a) || b.b - a.b; }), top:Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return b.n - a.n || Object.keys(b.u).length - Object.keys(a.u).length; })};
}
function teLoad(g, CS) {
  var who = '', days = 30, more = false, data = [], N = {}; g.members.forEach(function (m) { N[m.id] = m.name; });
  function draw() {
    var B = document.getElementById('teB'); if (!B) return; var from = Date.now() - days * 864e5, rows = data.filter(function (a) { return (!who || a.u === who) && Date.parse(a.at) >= from; }), S = teStats(rows), old = rows.some(function (a) { return !(a.t || []).length; });
    var h = '<form class="kx-f kx-tf"><label>' + L3('Чиї помилки', 'Czyje błędy', 'Whose mistakes') + '<select id="teW"><option value="">' + L3('Уся група', 'Cała grupa', 'Whole group') + '</option>' + g.members.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === who ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select></label><label>' + L3('За який час', 'Z jakiego okresu', 'Period') + '<select id="teD">' + [[7, L3('Останні 7 днів', 'Ostatnie 7 dni', 'Last 7 days')], [30, L3('Останні 30 днів', 'Ostatnie 30 dni', 'Last 30 days')], [90, L3('Останні 90 днів', 'Ostatnie 90 dni', 'Last 90 days')]].map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === days ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label></form>';
    if (!S.all) h += '<p class="kx-e">' + (rows.length ? L3('Ці уроки пройдено до появи звіту, тому деталей у них немає. Помилки з’являться після наступного завершеного уроку.', 'Te lekcje ukończono, zanim powstał raport, więc nie mają szczegółów. Błędy pojawią się po następnej ukończonej lekcji.', 'These lessons were finished before this report existed, so they have no details. Mistakes will appear after the next finished lesson.') : L3('За цей час ніхто не завершив урок. Помилки з’являються, коли учень доходить до кінця уроку.', 'W tym czasie nikt nie ukończył lekcji. Błędy pojawiają się, gdy uczeń dojdzie do końca lekcji.', 'Nobody finished a lesson in this period. Mistakes appear once a student reaches the end of a lesson.')) + '</p>';
    else if (!S.bad) h += '<p class="kx-e">' + L3('Жодної помилки за цей час.', 'Ani jednego błędu w tym czasie.', 'No mistakes in this period.') + '</p>';
    else {
      var w = S.sk.filter(function (x) { return x.n >= 5; })[0] || S.sk[0];
      h += '<div class="te-sum"><p><b>' + skName(w.k) + '</b> ' + L3('дається найважче: неправильно ', 'sprawia najwięcej trudności: źle ', 'is the hardest part: ') + w.p + '% ' + L3('відповідей.', 'odpowiedzi.', 'of answers were wrong.') + '</p><p>' + L3('Усього помилок: ', 'Wszystkich błędów: ', 'Mistakes in total: ') + '<b>' + S.bad + '</b> ' + L3('на ', 'na ', 'in ') + S.all + ' ' + L3('відповідей', 'odpowiedzi', 'answers') + '</p></div>' +
        '<h3 class="te-h">' + L3('Що дається найважче', 'Co sprawia trudność', 'What is hard') + '</h3><ul class="te-sk">' + S.sk.map(function (x) { return '<li><span>' + skName(x.k) + '</span><i aria-hidden="true"><u style="width:' + x.p + '%"></u></i><b>' + x.b + ' ' + L3('з', 'z', 'of') + ' ' + x.n + '</b></li>'; }).join('') + '</ul>' +
        '<h3 class="te-h">' + L3('У яких уроках', 'W których lekcjach', 'In which lessons') + '</h3><ul class="te-ls">' + S.ls.slice(0, 5).map(function (x) { return '<li><span><b>' + esc(hwTitle(x.a)) + '</b><small>' + esc(CS[x.a.co] ? tr(CS[x.a.co], 'title') : '') + ', ' + esc(langName(x.a.tg)) + '</small></span><strong>' + S.pc(x) + '% ' + L3('помилок', 'błędów', 'wrong') + '</strong></li>'; }).join('') + '</ul>' +
        '<h3 class="te-h">' + L3('Найчастіші помилки', 'Najczęstsze błędy', 'Most common mistakes') + '</h3><ol class="te-ms">' + S.top.slice(0, more ? 60 : 8).map(function (m) { var gs = Object.keys(m.g).filter(Boolean).sort(function (a, b) { return m.g[b] - m.g[a]; }).slice(0, 3), us = Object.keys(m.u).map(function (u) { return N[u]; }).filter(Boolean);
          return '<li><em>' + skName(m.k) + '</em><p class="q">' + esc(m.q.replace(/_{3,}/g, '…')) + '</p><p>' + (!gs.length && m.k === 'spk' ? L3('Пропущено або не зараховано', 'Pominięte albo niezaliczone', 'Skipped or not passed') : !gs.length && !m.r ? L3('Не зараховано', 'Niezaliczone', 'Not passed') : gs.length ? L3('Відповідь: ', 'Odpowiedź: ', 'Answer: ') + gs.map(function (x) { return '<s>' + esc(x) + '</s>'; }).join(', ') : L3('Без відповіді', 'Bez odpowiedzi', 'No answer')) + '</p>' + (m.r ? '<p>' + L3('Правильно: ', 'Poprawnie: ', 'Correct: ') + '<b>' + esc(m.r) + '</b></p>' : '') + '<small>' + (m.n > 1 ? L3('Разів: ', 'Razy: ', 'Times: ') + m.n + '. ' : '') + (who ? '' : esc(us.slice(0, 4).join(', ')) + (us.length > 4 ? ' +' + (us.length - 4) : '') + '. ') + esc(hwTitle(m.l)) + '</small></li>'; }).join('') + '</ol>' +
        (S.top.length > 8 && !more ? '<button type="button" class="kr-btn kr-g" id="teM">' + L3('Показати більше', 'Pokaż więcej', 'Show more') + '</button>' : '') +
        (old ? '<p class="kx-h">' + L3('Частину уроків пройдено до появи звіту, вони сюди не входять.', 'Część lekcji ukończono, zanim powstał raport, więc ich tu nie ma.', 'Some lessons were finished before this report existed and are not counted.') + '</p>' : '');
    }
    B.innerHTML = h;
    B.querySelector('#teW').onchange = function () { who = this.value; more = false; draw(); }; B.querySelector('#teD').onchange = function () { days = +this.value; more = false; draw(); }; var mb = B.querySelector('#teM'); if (mb) mb.onclick = function () { more = true; draw(); };
  }
  $app.querySelectorAll('[data-err]').forEach(function (b) { b.onclick = function () { who = b.dataset.err; more = false; draw(); var H = document.getElementById('teH'); if (H) H.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block:'start'}); }; });
  return rpc('t_errors', {p_group:g.id, p_days:90}).then(function (d) { data = d || []; draw(); }).catch(function () { var B = document.getElementById('teB'); if (B) B.innerHTML = '<p class="kx-e">' + L3('Не вдалося завантажити помилки. Онови сторінку.', 'Nie udało się wczytać błędów. Odśwież stronę.', 'Could not load mistakes. Refresh the page.') + '</p>'; });
}
/* ---- навчання для вчителя: одразу після схвалення; повтор — кнопка на сторінці й «FAQ» ---- */
function tchSlides() {
  var T = L3; return [
    {h:T('Ти маєш доступ учителя. Створи групу', 'Masz dostęp nauczyciela. Utwórz grupę', 'You have teacher access. Create a group'), v:'<div class="tt-c y"><b>' + T('7-А, англійська', '7A, angielski', '7A, English') + '</b><span>12 ' + T('учнів', 'uczniów', 'students') + '</span></div>',
     p:T('Група — це твій клас. Відкрий «Кабінет учителя», введи назву й натисни «Створити». Груп може бути до 30.', 'Grupa to twoja klasa. Otwórz „Panel nauczyciela”, wpisz nazwę i kliknij „Utwórz”. Możesz mieć do 30 grup.', 'A group is your class. Open the Teacher area, type a name and tap Create. You can have up to 30 groups.')},
    {h:T('Надішли учням запрошення', 'Wyślij uczniom zaproszenie', 'Send students the invite'), v:'<div class="tt-c g"><small>' + T('Код для учнів', 'Kod dla uczniów', 'Student code') + '</small><b class="cd">K7M2QXP</b></div>',
     p:T('У групі натисни «Копіювати запрошення» і надішли його учням. Учень відкриває посилання, входить у свій акаунт і з’являється в списку.', 'W grupie kliknij „Kopiuj zaproszenie” i wyślij je uczniom. Uczeń otwiera link, loguje się i pojawia się na liście.', 'In the group, tap Copy invite and send it to your students. They open the link, log in and appear on the list.')},
    {h:T('Задай домашнє завдання', 'Zadaj pracę domową', 'Assign homework'), v:'<div class="tt-c w"><b>' + T('1. Перша сцена', '1. Pierwsza scena', '1. First scene') + '</b><span>' + T('Здали 8 з 12', 'Zrobiło 8 z 12', '8 of 12 done') + '</span></div>',
     p:T('Обери курс, урок і термін. Завдання з’явиться в учнів на головній, а ти бачиш, хто зробив, на який бал і хто запізнився.', 'Wybierz kurs, lekcję i termin. Zadanie pojawi się uczniom na stronie głównej, a ty widzisz, kto je zrobił, z jakim wynikiem i kto jest po terminie.', 'Pick a course, a lesson and a due date. It shows on the students’ home page, and you see who did it, their score and who is late.')},
    {h:T('Дивися, де вони помиляються', 'Zobacz, gdzie się mylą', 'See where they slip up'), v:'<ul class="te-sk tt-b"><li><span>' + skName('gra') + '</span><i><u style="width:62%"></u></i></li><li><span>' + skName('ord') + '</span><i><u style="width:38%"></u></i></li><li><span>' + skName('voc') + '</span><i><u style="width:16%"></u></i></li></ul>',
     p:T('У блоці «Помилки учнів» видно, що дається найважче, у яких уроках і що саме відповіли учні. Можна дивитися всю групу або одного учня.', 'W sekcji „Błędy uczniów” widać, co sprawia trudność, w których lekcjach i co dokładnie odpowiedzieli. Możesz oglądać całą grupę albo jednego ucznia.', 'The Student mistakes section shows what is hard, in which lessons and what exactly they answered. View the whole group or one student.')},
    {h:T('Які уроки відкриті учням', 'Które lekcje są otwarte', 'Which lessons are open'), v:'<div class="tt-l"><div class="tt-c g"><b>1</b><span>' + T('«Гаррі Поттер», відкритий усім', '„Harry Potter”, otwarta dla wszystkich', 'Harry Potter, open to all') + '</span></div><div class="tt-c w"><b>' + T('Інші', 'Inne', 'Others') + '</b><span>' + T('потрібен курс', 'potrzebny kurs', 'course needed') + '</span></div></div>',
     p:T('Група не відкриває курсів. Безкоштовний лише перший урок «Гаррі Поттера». Для всіх інших учень потребує доступу до курсу. Це навчання можна відкрити знову через «FAQ».', 'Grupa nie otwiera kursów. Darmowa jest tylko pierwsza lekcja „Harry’ego Pottera”. Do wszystkich innych uczeń potrzebuje dostępu do kursu. Ten samouczek otworzysz ponownie przez „FAQ”.', 'A group does not unlock courses. Only the first Harry Potter lesson is free. For all others a student needs access to the course. You can reopen this tour from FAQ.')}
  ];
}
function tchTour() { var seen = function () { if (USER) lsSet('ml_tch_tour', USER.id); }; seen(); startGate({}, {slides:tchSlides(), title:L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area'), tone:'#8FB4FF', end:L3('До кабінету', 'Do panelu', 'Open the teacher area')}, 0, function () { if (!/^#\/teacher/.test(location.hash)) location.hash = '#/teacher'; }); }
/* сам відкривається один раз: коли доступ щойно дали й груп ще немає */
function tchTourAuto(gs) { if (!USER || lsGet('ml_tch_tour', '') === USER.id || document.querySelector('.kr-ob')) return; (gs ? Promise.resolve(gs) : rpc('t_groups')).then(function (g) { if (g && !g.length && !document.querySelector('.kr-ob')) tchTour(); }).catch(function () {}); }
/* форма заявки на доступ */
function tchApply() {
  var bx = document.getElementById('tReq'); if (!bx) return;
  var show = function (s) {
    if (s === 'yes') { viewTeacher(); return; }
    if (s) { bx.innerHTML = '<p class="kx-e">' + (s === 'new' ? L3('Заявку надіслано. Щойно власник сайту її схвалить, тут і в меню відкриється кабінет учителя з коротким навчанням.', 'Prośba wysłana. Gdy właściciel strony ją zaakceptuje, tutaj i w menu pojawi się panel nauczyciela z krótkim samouczkiem.', 'Request sent. Once the site owner approves it, the teacher area opens here and in the menu, with a short tour.') : L3('Заявку відхилено. Якщо це помилка, ', 'Prośba została odrzucona. Jeśli to pomyłka, ', 'The request was declined. If that is a mistake, ') + '<a href="#/support">' + L3('напиши нам', 'napisz do nas', 'write to us') + '</a>.') + '</p>'; return; }
    bx.innerHTML = '<form class="kx-f" id="tRq"><label class="w">' + L3('Кого й де ти навчаєш', 'Kogo i gdzie uczysz', 'Who you teach and where') + '<input id="tRn" maxlength="300" required placeholder="' + esc(L3('Наприклад: англійська, 7 клас, школа №5', 'Na przykład: angielski, klasa 7, szkoła nr 5', 'For example: English, year 7, School No. 5')) + '"></label><button class="kr-btn">' + L3('Попросити доступ', 'Poproś o dostęp', 'Ask for access') + '</button></form>';
    document.getElementById('tRq').onsubmit = function (e) { e.preventDefault(); var b = this.querySelector('button'); b.disabled = true; rpc('t_apply', {p_note:document.getElementById('tRn').value}).then(show).catch(function (x) { b.disabled = false; xErr(x); }); };
  };
  rpc('t_apply_state').then(show).catch(function () { bx.innerHTML = '<a class="kr-btn" href="#/support">' + L3('Написати', 'Napisz', 'Write to us') + '</a>'; });
}
function viewTeacherGroup(gid) {
  return Promise.all([rpc('t_group', {p_group:gid}).catch(function () { return null; }), API.listCourses(false)]).then(function (r) {
    var g = r[0], cs = r[1].filter(function (c) { return c.published !== false; }), CS = {}; cs.forEach(function (c) { CS[c.id] = c; });
    if (!g) { $app.innerHTML = '<div class="kr kx"><div class="kr-w"><p class="kx-e">' + L3('Групу не знайдено.', 'Nie znaleziono grupy.', 'Group not found.') + ' <a href="#/teacher">' + L3('До моїх груп', 'Do moich grup', 'My groups') + '</a></p></div></div>'; return; }
    var link = siteUrl().replace(/\/$/, '') + '/#/class/' + g.code, today = todayStr();
    var cell = function (v, h) { return v == null ? '<em class="' + (h.due && h.due < today ? 'late' : 'no') + '">' + (h.due && h.due < today ? L3('прострочено', 'po terminie', 'overdue') : L3('ще ні', 'jeszcze nie', 'not yet')) + '</em>' : '<em class="yes">' + v + '%</em>'; };
    $app.innerHTML = '<div class="kr kx"><div class="kr-w"><p><a href="#/teacher">' + L3('Усі групи', 'Wszystkie grupy', 'All groups') + '</a></p><h1>' + esc(g.name) + '</h1>' +
      '<section class="kx-code"><div><span>' + L3('Код для учнів', 'Kod dla uczniów', 'Student code') + '</span><b>' + esc(g.code) + '</b></div><button type="button" class="kr-btn" id="tCp">' + L3('Копіювати запрошення', 'Kopiuj zaproszenie', 'Copy invite') + '</button></section>' +
      '<h2>' + L3('Учні', 'Uczniowie', 'Students') + ' <span class="rm-n">' + g.members.length + '</span></h2>' +
      (g.members.length ? '<div class="kx-m">' + g.members.map(function (m) { return '<div class="kx-st"><b>' + esc(m.name) + '</b><span>' + L3('Уроків: ', 'Lekcje: ', 'Lessons: ') + m.done + (m.avg != null ? ', ' + L3('середній бал ', 'średnio ', 'average ') + m.avg + '%' : '') + '</span><span>' + L3('За тиждень: ', 'W tym tygodniu: ', 'This week: ') + m.week + (m.last ? ', ' + L3('востаннє ', 'ostatnio ', 'last seen ') + dayTxt(m.last) : '') + '</span><button type="button" class="kr-btn kx-er" data-err="' + esc(m.id) + '">' + L3('Показати помилки', 'Pokaż błędy', 'Show mistakes') + '</button><button type="button" class="kx-x" data-kick="' + esc(m.id) + '">' + L3('Прибрати з групи', 'Usuń z grupy', 'Remove from group') + '</button></div>'; }).join('') + '</div>' : '<p class="kx-e">' + L3('Надішли учням код або посилання. Вони з’являться тут, щойно приєднаються.', 'Wyślij uczniom kod albo link. Pojawią się tutaj, gdy dołączą.', 'Send students the code or link. They appear here once they join.') + '</p>') +
      (g.members.length ? '<h2 id="teH">' + L3('Помилки учнів', 'Błędy uczniów', 'Student mistakes') + '</h2><div id="teB"><p class="kx-h">' + L3('Завантажую…', 'Wczytuję…', 'Loading…') + '</p></div>' : '') +
      '<h2>' + L3('Домашні завдання', 'Prace domowe', 'Homework') + '</h2><form class="kx-f" id="hwF"><label>' + L3('Курс', 'Kurs', 'Course') + '<select id="hwC">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(tr(c, 'title')) + '</option>'; }).join('') + '</select></label><label>' + L3('Урок', 'Lekcja', 'Lesson') + '<select id="hwL"></select></label><label>' + L3('Здати до', 'Termin', 'Due') + '<input type="date" id="hwD" min="' + today + '"></label><label class="w">' + L3('Коментар для учнів', 'Komentarz dla uczniów', 'Note for students') + '<input id="hwN" maxlength="300"></label><button class="kr-btn">' + L3('Задати', 'Zadaj', 'Assign') + '</button></form><p class="kx-h">' + L3('Усім відкритий лише перший урок «Гаррі Поттера». Для інших уроків учневі потрібен доступ до курсу.', 'Dla wszystkich otwarta jest tylko pierwsza lekcja „Harry’ego Pottera”. Do innych lekcji uczeń potrzebuje dostępu do kursu.', 'Only the first Harry Potter lesson is open to everyone. For other lessons a student needs access to the course.') + '</p>' +
      g.hw.map(function (h) { var ok = g.members.filter(function (m) { return m.hw[h.id] != null; }).length; return '<details class="kx-hw"><summary><span><b>' + esc(hwTitle(h)) + '</b><small>' + esc(CS[h.course] ? tr(CS[h.course], 'title') : '') + (h.due ? ', ' + L3('до ', 'do ', 'due ') + dayTxt(h.due) : '') + '</small></span><strong>' + ok + ' / ' + g.members.length + '</strong></summary>' + (h.note ? '<p>' + esc(h.note) + '</p>' : '') + '<ul>' + g.members.map(function (m) { return '<li><span>' + esc(m.name) + '</span>' + cell(m.hw[h.id], h) + '</li>'; }).join('') + '</ul><button type="button" class="kx-x" data-hw="' + esc(h.id) + '">' + L3('Скасувати завдання', 'Usuń zadanie', 'Remove assignment') + '</button></details>'; }).join('') +
      '<p class="kx-end"><button type="button" class="kx-x" id="tDel">' + L3('Видалити групу', 'Usuń grupę', 'Delete group') + '</button></p></div></div>';
    var re = function () { return viewTeacherGroup(gid); }, sc = document.getElementById('hwC'), sl = document.getElementById('hwL');
    var fill = function () { var id = sc.value; sl.innerHTML = ''; API.listLessonsIdx(id).then(function (ls) { if (sc.value !== id) return; sl.innerHTML = ls.map(function (l) { return '<option value="' + esc(l.id) + '">' + l.num + '. ' + esc(tr(l, 'title')) + '</option>'; }).join(''); }); };
    if (sc.options.length) { fill(); sc.onchange = fill; }
    if (g.members.length) teLoad(g, CS);
    document.getElementById('hwF').onsubmit = function (e) { e.preventDefault(); if (!sl.value) return; rpc('t_hw_new', {p_group:gid, p_lesson:sl.value, p_due:document.getElementById('hwD').value || null, p_note:document.getElementById('hwN').value}).then(function () { toast(L3('Завдання задано', 'Zadanie dodane', 'Homework assigned')); re(); }).catch(xErr); };
    document.getElementById('tCp').onclick = function () { navigator.clipboard.writeText(L3('Приєднуйся до групи «', 'Dołącz do grupy „', 'Join the group “') + g.name + L3('» на MoviLang: ', '” na MoviLang: ', '” on MoviLang: ') + link).then(function () { toast(L3('Запрошення скопійовано', 'Zaproszenie skopiowane', 'Invite copied')); }).catch(function () { prompt('', link); }); };
    $app.querySelectorAll('[data-kick]').forEach(function (b) { sure(b, function () { rpc('t_kick', {p_group:gid, p_user:b.dataset.kick}).then(re).catch(xErr); }); });
    $app.querySelectorAll('[data-hw]').forEach(function (b) { sure(b, function () { rpc('t_hw_del', {p_hw:b.dataset.hw}).then(re).catch(xErr); }); });
    sure(document.getElementById('tDel'), function () { rpc('t_group_del', {p_group:gid}).then(function () { location.hash = '#/teacher'; }).catch(xErr); });
  });
}
function hwList(gs) {
  var today = todayStr();
  return gs.map(function (g) { return g.hw.map(function (h) { var d = h.score != null; return '<a class="kx-task' + (d ? ' ok' : h.due && h.due < today ? ' late' : '') + '" href="#/lesson/' + esc(h.lesson) + '"><span><b>' + esc(hwTitle(h)) + '</b><small>' + esc(g.name) + (h.due ? ', ' + L3('до ', 'do ', 'due ') + dayTxt(h.due) : '') + (h.note ? '. ' + esc(h.note) : '') + '</small></span><strong>' + (d ? h.score + '%' : L3('Почати', 'Zacznij', 'Start')) + '</strong></a>'; }).join(''); }).join('');
}
function viewClass(code) {
  if (!USER && code) { lsSet('ml_join', code); location.hash = '#/register'; toast(L3('Створи акаунт або увійди, і ми додамо тебе до групи.', 'Załóż konto albo zaloguj się, a dodamy cię do grupy.', 'Create an account or log in and we will add you to the group.'), 'info'); return Promise.resolve(); }
  if (!requireUser()) return Promise.resolve(); if (needSb()) return Promise.resolve();
  return Promise.all([rpc('g_mine'), rpc('is_teacher').catch(function () { return false; })]).then(function (r) {
    var gs = r[0] || [];
    $app.innerHTML = '<div class="kr kx"><div class="kr-w"><h1>' + L3('Моя група', 'Moja grupa', 'My group') + '</h1>' + (r[1] ? '<p><a href="#/teacher">' + L3('Перейти до кабінету вчителя', 'Przejdź do panelu nauczyciela', 'Go to the teacher area') + '</a></p>' : '') +
      '<form class="kx-f" id="gjF"><label>' + L3('Код від учителя', 'Kod od nauczyciela', 'Code from your teacher') + '<input id="gjC" maxlength="12" autocapitalize="characters" autocomplete="off" required value="' + esc(code || '') + '"></label><button class="kr-btn">' + L3('Приєднатися', 'Dołącz', 'Join') + '</button></form><p class="kx-h">' + L3('Учитель групи бачитиме твоє ім’я, пройдені уроки, бали, дні занять і помилки в завданнях разом із твоїми відповідями. Вийти можна будь-коли.', 'Nauczyciel grupy zobaczy twoje imię, ukończone lekcje, wyniki, dni nauki oraz błędy w zadaniach razem z twoimi odpowiedziami. Możesz wyjść w każdej chwili.', 'The group’s teacher will see your name, finished lessons, scores, study days and your mistakes in tasks, including your answers. You can leave any time.') + '</p>' +
      gs.map(function (g) { return '<section class="kx-grp"><h2>' + esc(g.name) + '</h2>' + (g.teacher ? '<p class="kx-h">' + L3('Учитель: ', 'Nauczyciel: ', 'Teacher: ') + esc(g.teacher) + '</p>' : '') + (g.hw.length ? hwList([g]) : '<p class="kx-e">' + L3('Завдань поки немає.', 'Na razie brak zadań.', 'No homework yet.') + '</p>') + '<button type="button" class="kx-x" data-lv="' + esc(g.id) + '">' + L3('Вийти з групи', 'Opuść grupę', 'Leave group') + '</button></section>'; }).join('') + (r[1] ? '' : '<p class="kx-h">' + L3('Навчаєш інших? ', 'Uczysz innych? ', 'Do you teach? ') + '<a href="#/teacher">' + L3('Попроси доступ учителя', 'Poproś o dostęp nauczyciela', 'Ask for teacher access') + '</a></p>') + '</div></div>';
    document.getElementById('gjF').onsubmit = function (e) { e.preventDefault(); rpc('g_join', {p_code:document.getElementById('gjC').value}).then(function (n) { lsSet('ml_join', null); toast(L3('Ти в групі: ', 'Jesteś w grupie: ', 'You joined: ') + esc(n)); if (code) location.hash = '#/class'; else viewClass(); }).catch(xErr); };
    $app.querySelectorAll('[data-lv]').forEach(function (b) { sure(b, function () { rpc('g_leave', {p_group:b.dataset.lv}).then(function () { viewClass(); }).catch(xErr); }); });
  });
}
/* домашка на головній учня; посилання вчителю; повернення до коду після реєстрації */
function dashClass(d) {
  if (!USER || !SB()) return; var jc = lsGet('ml_join', null); if (jc) { lsSet('ml_join', null); location.hash = '#/class/' + jc; return; }
  rpc('g_mine').then(function (gs) { var open = (gs || []).map(function (g) { return Object.assign({}, g, {hw:g.hw.filter(function (h) { return h.score == null; })}); }), n = open.reduce(function (a, g) { return a + g.hw.length; }, 0); if (!n || !document.body.contains(d)) return;
    var s = document.createElement('section'); s.className = 'kx-dash'; s.innerHTML = '<div class="kr-sh"><h3>' + L3('Домашнє завдання', 'Praca domowa', 'Homework') + ' <span class="kr-cnt">' + n + '</span></h3><a href="#/class">' + L3('Моя група', 'Moja grupa', 'My group') + '</a></div>' + hwList(open); var g = d.querySelector('.kr-dg'); g.parentNode.insertBefore(s, g); }).catch(function () {});
  tchCheck().then(function (t) { if (t && document.body.contains(d)) tchTourAuto(); var g = d.querySelector('.kr-dg'); if (t && g && document.body.contains(d) && !d.querySelector('.kx-tch')) g.insertAdjacentHTML('beforebegin', '<p class="kx-tch"><a class="kr-btn" href="#/teacher">' + L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area') + '</a></p>'); });
}
function adminTeachers(body) {
  return Promise.all([rpc('t_list'), API.adminData(), rpc('t_requests').catch(function () { return []; })]).then(function (r) {
    var ts = r[0] || [], T = {}; ts.forEach(function (x) { T[x.id] = 1; });
    var rq = r[2] || [];
    body.innerHTML = '<div class="kr kx in">' + (rq.length ? '<h2>' + L3('Заявки', 'Prośby o dostęp', 'Requests') + ' <span class="rm-n">' + rq.length + '</span></h2><div class="kx-m">' + rq.map(function (x) { return '<div class="kx-st"><b>' + esc(x.name || x.email) + '</b><span>' + esc(x.email) + '</span><span>' + esc(x.note) + '</span><button type="button" class="kr-btn" data-yes="' + esc(x.id) + '">' + L3('Схвалити', 'Zaakceptuj', 'Approve') + '</button><button type="button" class="kx-x" data-no="' + esc(x.id) + '">' + L3('Відхилити', 'Odrzuć', 'Decline') + '</button></div>'; }).join('') + '</div><h2>' + L3('Учителі', 'Nauczyciele', 'Teachers') + '</h2>' : '') + '<form class="kx-f" id="atF"><label class="w">' + L3('Пошта користувача', 'E-mail użytkownika', 'User email') + '<input id="atE" type="email" list="atL" required autocomplete="off"><datalist id="atL">' + r[1].users.filter(function (u) { return !T[u.id]; }).map(function (u) { return '<option value="' + esc(u.email) + '">' + esc(u.name || '') + '</option>'; }).join('') + '</datalist></label><button class="kr-btn">' + L3('Зробити вчителем', 'Nadaj rolę nauczyciela', 'Make a teacher') + '</button></form><p class="kx-h">' + L3('Людина має спершу зареєструватися. Якщо забрати доступ, групи збережуться й повернуться разом із ним.', 'Osoba musi najpierw się zarejestrować. Po odebraniu dostępu grupy zostają i wrócą razem z nim.', 'The person must sign up first. If you remove access, groups are kept and come back with it.') + '</p>' +
      (ts.length ? '<div class="kx-m">' + ts.map(function (x) { return '<div class="kx-st"><b>' + esc(x.name || x.email) + '</b><span>' + esc(x.email) + '</span><span>' + L3('Груп: ', 'Grupy: ', 'Groups: ') + x.groups + ', ' + L3('учнів: ', 'uczniowie: ', 'students: ') + x.students + '</span><button type="button" class="kx-x" data-off="' + esc(x.id) + '">' + L3('Забрати доступ', 'Odbierz dostęp', 'Remove access') + '</button></div>'; }).join('') + '</div>' : '<p class="kx-e">' + L3('Учителів ще немає.', 'Nie ma jeszcze nauczycieli.', 'No teachers yet.') + '</p>') + '</div>';
    body.querySelector('#atF').onsubmit = function (e) { e.preventDefault(); var m = body.querySelector('#atE').value.trim().toLowerCase(), u = r[1].users.filter(function (x) { return String(x.email).toLowerCase() === m; })[0]; if (!u) { toast(L3('Немає користувача з такою поштою', 'Nie ma użytkownika z takim adresem', 'No user with this email'), 'err'); return; } rpc('t_set', {p_user:u.id, p_on:true}).then(function () { toast(L3('Доступ учителя відкрито', 'Dostęp nauczyciela włączony', 'Teacher access is on')); adminTeachers(body); }).catch(xErr); };
    var ans = function (id, ok) { return rpc('t_answer', {p_user:id, p_ok:ok}).then(function () { toast(ok ? L3('Доступ відкрито', 'Dostęp włączony', 'Access is on') : L3('Заявку відхилено', 'Prośba odrzucona', 'Request declined')); adminTeachers(body); }).catch(xErr); };
    body.querySelectorAll('[data-yes]').forEach(function (b) { b.onclick = function () { b.disabled = true; ans(b.dataset.yes, true); }; }); body.querySelectorAll('[data-no]').forEach(function (b) { sure(b, function () { ans(b.dataset.no, false); }); });
    body.querySelectorAll('[data-off]').forEach(function (b) { sure(b, function () { rpc('t_set', {p_user:b.dataset.off, p_on:false}).then(function () { adminTeachers(body); }).catch(xErr); }); });
  });
}
function adminIdeas(body) {
  return rpc('ideas_list').then(function (rows) {
    var ST = {'new':L3('Нова', 'Nowy', 'New'), plan:L3('У планах', 'W planach', 'Planned'), done:L3('Зроблено', 'Zrobione', 'Done'), no:L3('Не робимо', 'Odrzucone', 'Declined')};
    body.innerHTML = '<div class="kr kx in">' + (rows.length ? rows.map(function (i) { return '<div class="kx-idea s-' + esc(i.status) + '"><p>' + esc(i.text) + '</p><small>' + esc(i.name || L3('Без імені', 'Bez imienia', 'No name')) + ', ' + fmtDate(i.created_at) + (i.page ? ', ' + esc(i.page) : '') + '</small><select data-id="' + i.id + '" aria-label="' + esc(L3('Стан', 'Status', 'Status')) + '">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === i.status ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select></div>'; }).join('') : '<p class="kx-e">' + L3('Ідей ще немає. Учні надсилають їх через помічника в кутку сайту.', 'Nie ma jeszcze pomysłów. Uczniowie wysyłają je przez pomocnika w rogu strony.', 'No ideas yet. Learners send them through the helper in the corner.') + '</p>') + '</div>';
    body.querySelectorAll('[data-id]').forEach(function (s) { s.onchange = function () { rpc('idea_status', {p_id:+s.dataset.id, p_status:s.value}).then(function () { s.parentNode.className = 'kx-idea s-' + s.value; toast(L3('Збережено', 'Zapisano', 'Saved')); }).catch(xErr); }; });
  });
}

/* ================= БОТ-ПОМІЧНИК ================= */
var HB = {msgs:[], busy:false};
var HB_GO = {teacher:['#/teacher', 'Кабінет учителя', 'Panel nauczyciela', 'Teacher area'], home:['#/', 'На головну', 'Strona główna', 'Home'], catalog:['#/catalog', 'Каталог', 'Katalog', 'Catalog'], test:['#/test', 'Тест рівня', 'Test poziomu', 'Level test'], team:['#/team', 'Тест на команду', 'Test drużyny', 'Team test'], pricing:['#/pricing', 'Ціни', 'Ceny', 'Pricing'], review:['#/review', 'Повторення', 'Powtórka', 'Review'], words:['#/words', 'Словник', 'Słownik', 'Words'], guide:['#/guide', 'Граматика', 'Gramatyka', 'Grammar'], chats:['#/chats', 'Чати з героями', 'Czaty z bohaterami', 'Character chats'], friends:['#/friends', 'Друзі', 'Znajomi', 'Friends'], top:['#/top', 'Рейтинг', 'Ranking', 'Leaderboard'], 'class':['#/class', 'Моя група', 'Moja grupa', 'My group'], cabinet:['#/cabinet', 'Кабінет', 'Konto', 'Account'], achievements:['#/achievements', 'Нагороди', 'Nagrody', 'Badges'], gift:['#/gift', 'Подарувати курс', 'Podaruj kurs', 'Gift a course'], support:['#/support', 'Підтримка', 'Pomoc', 'Support']};
function hbFaq() { return [
  [L3('Як почати?', 'Jak zacząć?', 'How do I start?'), L3('Спробуй безкоштовно перший урок «Гаррі Поттера», а потім обери фільм у каталозі. Якщо не знаєш рівень, спершу пройди короткий тест.', 'Wypróbuj za darmo pierwszą lekcję „Harry’ego Pottera”, a potem wybierz film w katalogu. Jeśli nie znasz poziomu, zrób najpierw krótki test.', 'Try the first Harry Potter lesson for free, then pick a film in the catalog. Not sure of your level? Take the short test first.'), 'catalog'],
  [L3('Скільки це коштує?', 'Ile to kosztuje?', 'How much is it?'), L3('Курс купується один раз, без підписки, і доступ лишається назавжди. Є й пакет з усіма курсами. Актуальні ціни на сторінці цін.', 'Kurs kupujesz raz, bez subskrypcji, a dostęp zostaje na zawsze. Jest też pakiet ze wszystkimi kursami. Aktualne ceny są na stronie cen.', 'You buy a course once, no subscription, and keep it for good. There is also a bundle with every course. Current prices are on the pricing page.'), 'pricing'],
  [L3('Навіщо монети?', 'Po co są monety?', 'What are coins for?'), L3('Монети дають за уроки. У світі курсу на них беруть підказки, захист серії, одяг для талісмана й меблі для його кімнати.', 'Monety dostajesz za lekcje. W świecie kursu kupisz za nie podpowiedzi, ochronę serii, stroje dla maskotki i meble do jej pokoju.', 'Lessons pay coins. In the course world they buy hints, streak protection, outfits for your mascot and furniture for its room.'), 'none'],
  [L3('Я вчитель', 'Uczę innych', 'I am a teacher'), L3('Для вчителів є групи, домашні завдання й прогрес учнів. Надішли заявку на сторінці кабінету вчителя. Коли її схвалять, з’явиться коротке навчання.', 'Dla nauczycieli są grupy, prace domowe oraz postępy i błędy uczniów. Wyślij prośbę na stronie panelu nauczyciela. Po akceptacji pojawi się krótki samouczek.', 'Teachers get groups, homework, and student progress and mistakes. Send a request on the teacher page. Once it is approved you will see a short tour.'), 'teacher']]; }
/* усі навчання сайту — щоб відкрити ще раз */
function hbTours() { var out = [[L3('Як проходити курс', 'Jak działa kurs', 'How a course works'), function () { API.listCourses(false).then(function (cs) { var c = (cs || []).filter(function (x) { return window.ECO_LASTC && x.id === ECO_LASTC.id; }).concat(cs || []).filter(function (x) { return worldOf(x); })[0]; if (c) startGate(c, {tut:true, test:false, again:true}, 36); }); }],
  [L3('Пояснення ігор в уроці', 'Objaśnienia gier w lekcji', 'Game tips in lessons'), function () { try { localStorage.removeItem('ml_pl_seen'); } catch (e) {} toast(L3('Готово. Пояснення знову з’являться над кожною грою.', 'Gotowe. Objaśnienia znów pojawią się nad każdą grą.', 'Done. Tips will show above each game again.')); }]];
  if (tchKnown()) out.push([L3('Кабінет учителя', 'Panel nauczyciela', 'Teacher area'), tchTour]); return out; }
function hbInit() {
  if (document.getElementById('krHelp')) return;
  var b = document.createElement('button'); b.type = 'button'; b.id = 'krHelp'; b.className = 'hb-b'; b.setAttribute('aria-label', L3('Помічник', 'Pomocnik', 'Helper')); b.innerHTML = '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h22v15H15l-6 5v-5H5z"/><path d="M12 13v3M20 13v3"/></svg>';
  b.onclick = hbOpen; var place = function () { var th = document.getElementById('v2Theme'), top = window.innerWidth <= 860 && th && th.offsetWidth; b.classList.toggle('in-top', !!top); if (top) { if (b.nextSibling !== th) th.parentNode.insertBefore(b, th); } else if (b.parentNode !== document.body) document.body.appendChild(b); };
  document.body.appendChild(b); place(); window.addEventListener('resize', place); hbVis(); window.addEventListener('hashchange', function () { hbVis(); });
}
function hbVis() { var b = document.getElementById('krHelp'); if (b) b.hidden = /^#\/(lesson|admin|login|register|buy)/.test(location.hash); }
function hbClose() { var p = document.getElementById('krHelpP'); if (p) p.remove(); var b = document.getElementById('krHelp'); if (b) { hbVis(); b.focus({preventScroll:true}); } }
function hbOpen() {
  if (document.getElementById('krHelpP')) return hbClose();
  var p = document.createElement('div'); p.id = 'krHelpP'; p.className = 'kr hb'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', L3('Помічник', 'Pomocnik', 'Helper'));
  p.innerHTML = '<div class="hb-h"><b>' + L3('FAQ і помічник', 'FAQ i pomocnik', 'FAQ and helper') + '</b><small>' + L3('ШІ може помилятися', 'AI może się mylić', 'AI can make mistakes') + '</small><button type="button" class="ob-x" aria-label="' + esc(L3('Закрити', 'Zamknij', 'Close')) + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="hb-m" aria-live="polite"></div>' +
    (USER && SB() ? '<form class="hb-f"><input maxlength="600" autocomplete="off" aria-label="' + esc(L3('Твоє питання або ідея', 'Twoje pytanie lub pomysł', 'Your question or idea')) + '" placeholder="' + esc(L3('Питання або ідея', 'Pytanie lub pomysł', 'Question or idea')) + '"><button class="kr-btn" aria-label="' + esc(L3('Надіслати', 'Wyślij', 'Send')) + '"><i></i></button></form>' : '<p class="hb-l"><a href="#/login">' + L3('Увійди', 'Zaloguj się', 'Log in') + '</a> ' + L3('і став свої питання або надсилай ідеї.', 'i zadawaj własne pytania albo wysyłaj pomysły.', 'to ask your own questions or send ideas.') + '</p>');
  document.body.appendChild(p); document.getElementById('krHelp').hidden = true;
  p.querySelector('.ob-x').onclick = hbClose; p.addEventListener('keydown', function (e) { if (e.key === 'Escape') hbClose(); });
  p.addEventListener('click', function (e) { if (e.target.closest('a')) hbClose(); });
  var f = p.querySelector('.hb-f'); if (f) { f.onsubmit = function (e) { e.preventDefault(); var i = f.querySelector('input'), v = i.value.trim(); if (!v || HB.busy) return; i.value = ''; hbAsk(v); }; if (window.innerWidth > 700) f.querySelector('input').focus(); }
  hbDraw();
}
function hbDraw() {
  var m = document.querySelector('#krHelpP .hb-m'); if (!m) return; var F = hbFaq();
  m.innerHTML = '<div class="hb-q bot">' + L3('Привіт! Поясню, як тут усе працює. А якщо чогось бракує, розкажи, і я передам ідею власнику сайту.', 'Cześć! Wyjaśnię, jak tu wszystko działa. A jeśli czegoś brakuje, opowiedz, a przekażę pomysł właścicielowi strony.', 'Hi! I can explain how things work here. If something is missing, tell me and I will pass the idea to the site owner.') + '</div>' +
    HB.msgs.map(function (x, k) { return '<div class="hb-q ' + (x.r === 'me' ? 'me' : 'bot') + '">' + esc(x.t) + (x.go && HB_GO[x.go] ? '<a class="hb-go" href="' + HB_GO[x.go][0] + '">' + L3(HB_GO[x.go][1], HB_GO[x.go][2], HB_GO[x.go][3]) + '</a>' : '') + (x.idea ? (x.sent ? '<small>' + L3('Ідею надіслано. Дякуємо!', 'Pomysł wysłany. Dziękujemy!', 'Idea sent. Thank you!') + '</small>' : '<span class="hb-i">' + esc(x.idea) + '</span><button type="button" class="kr-btn" data-idea="' + k + '">' + L3('Надіслати ідею', 'Wyślij pomysł', 'Send this idea') + '</button>') : '') + '</div>'; }).join('') +
    (HB.busy ? '<div class="hb-q bot hb-w"><i></i><i></i><i></i></div>' : '<div class="hb-c">' + F.map(function (x, k) { return HB.msgs.some(function (y) { return y.t === x[0]; }) ? '' : '<button type="button" data-f="' + k + '">' + x[0] + '</button>'; }).join('') + (USER && SB() && !HB.msgs.length ? '<button type="button" data-n>' + L3('Маю ідею для сайту', 'Mam pomysł na stronę', 'I have an idea') + '</button>' : '') + '</div>');
  if (!HB.msgs.length && !HB.busy) { var TR = hbTours(); m.insertAdjacentHTML('beforeend', '<div class="hb-t"><b>' + L3('Навчання: подивитися ще раз', 'Samouczki: obejrzyj ponownie', 'Tours: watch again') + '</b><div class="hb-c">' + TR.map(function (x, k) { return '<button type="button" data-tr="' + k + '">' + x[0] + '</button>'; }).join('') + '</div></div>'); m.querySelectorAll('[data-tr]').forEach(function (b) { b.onclick = function () { hbClose(); TR[+b.dataset.tr][1](); }; }); }
  m.scrollTop = HB.msgs.length ? m.scrollHeight : 0;
  m.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { var x = F[+b.dataset.f]; HB.msgs.push({r:'me', t:x[0]}, {r:'bot', t:x[1], go:x[2]}); hbDraw(); }; });
  var n = m.querySelector('[data-n]'); if (n) n.onclick = function () { HB.msgs.push({r:'bot', t:L3('Розкажи своїми словами: що додати, змінити чи полагодити?', 'Opowiedz własnymi słowami: co dodać, zmienić albo naprawić?', 'Tell me in your own words: what should we add, change or fix?')}); hbDraw(); var i = document.querySelector('.hb-f input'); if (i) i.focus(); };
  m.querySelectorAll('[data-idea]').forEach(function (b) { b.onclick = function () { var x = HB.msgs[+b.dataset.idea]; b.disabled = true; rpc('idea_add', {p_text:x.idea, p_page:location.hash.slice(0, 100)}).then(function () { x.sent = true; hbDraw(); }).catch(function (e) { b.disabled = false; toast(/limit/.test(e.message) ? L3('На сьогодні досить ідей. Приходь завтра!', 'Na dziś wystarczy pomysłów. Wróć jutro!', 'That is enough ideas for today. Come back tomorrow!') : L3('Не надіслалося. Спробуй ще раз.', 'Nie wysłano. Spróbuj ponownie.', 'Not sent. Try again.'), 'err'); }); }; });
}
function hbAsk(text) {
  var C = window.MOVILANG_CONFIG || {}; HB.msgs.push({r:'me', t:text}); HB.busy = true; hbDraw();
  var say = function (o) { HB.busy = false; HB.msgs.push(Object.assign({r:'bot'}, o)); hbDraw(); };
  API.token().then(function (tk) {
    return fetch(C.SUPABASE_URL + '/functions/v1/helper', {method:'POST', headers:{'Content-Type':'application/json', apikey:C.SUPABASE_ANON_KEY, Authorization:'Bearer ' + tk}, body:JSON.stringify({messages:HB.msgs.slice(-8).map(function (m) { return {r:m.r, t:m.t}; }), lang:LANG, page:location.hash.replace(/[0-9a-f-]{20,}/g, '').slice(0, 60)})});
  }).then(function (r) { return r.json().then(function (j) { return {s:r.status, j:j}; }); }).then(function (r) {
    if (r.s === 429) return say({t:L3('На сьогодні ліміт питань вичерпано. Завтра відповім знову, а термінове напиши в підтримку.', 'Dzisiejszy limit pytań się skończył. Jutro znów odpowiem, a pilne sprawy zgłoś do pomocy.', 'You have used up today’s questions. I will be back tomorrow; for anything urgent, write to support.'), go:'support'});
    if (r.s !== 200 || !r.j.reply) throw new Error(r.j.error || r.s);
    say({t:r.j.reply, go:r.j.go, idea:String(r.j.idea || '').length >= 5 ? r.j.idea : ''});
  }).catch(function (e) { try { console.warn('[helper]', e); } catch (x) {} say({t:L3('Зараз не можу відповісти. Спробуй за хвилину або напиши в підтримку.', 'Nie mogę teraz odpowiedzieć. Spróbuj za chwilę albo napisz do pomocy.', 'I cannot answer right now. Try again in a minute or write to support.'), go:'support'}); });
}
setTimeout(hbInit, 2500);
})();
