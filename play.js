/* MoviLang — ігровий режим уроку. Бере ГОТОВІ завдання уроку й розігрує їх як міні-ігри; дані в базі не змінюються.
   app.js викликає: MLPLAY.on(slug) · start(api) · render(api) → true, якщо гру намальовано · gate(api, cb) — лікування / реванш.
   Нові курси: додати slug у SKINS (фон, вороги, назви). */
(function () {
'use strict';
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var SKINS = {
  'harry-potter-1': {
    foes: [ /* по арках: до якого уроку включно */
      {to:5,  k:'shadow', n:['Тінь під сходами', 'Cień spod schodów', 'The shadow under the stairs']},
      {to:11, k:'chest',  n:['Кусюча скриня', 'Gryząca skrzynia', 'The biting trunk']},
      {to:17, k:'ghost',  n:['Замковий привид', 'Zamkowy duch', 'The castle ghost']},
      {to:23, k:'troll',  n:['Підвальний троль', 'Troll z lochów', 'The dungeon troll']},
      {to:29, k:'spider', n:['Лісовий павук', 'Leśny pająk', 'The forest spider']},
      {to:99, k:'knight', n:['Кам’яний кінь', 'Kamienny skoczek', 'The stone knight']}
    ]
  }
};
var A = null, S = null;                       /* api поточного завдання, стан уроку */
function L(uk, pl, en) { return A.L(uk, pl, en); }
function esc(s) { return A.esc(s == null ? '' : s); }
function skin() { return SKINS[A.slug] || SKINS['harry-potter-1']; }
function foe() { var n = +A.lesson.num || 1; return skin().foes.filter(function (f) { return n <= f.to; })[0]; }
function foeName() { return L.apply(null, foe().n); }
function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function plain(s) { return String(s || '').replace(/<[^>]+>/g, ''); }
function an(el, kf, o) { if (!el || !el.animate) return {finished:Promise.resolve()}; if (RM) o = Object.assign({}, o, {duration:1, delay:0}); return el.animate(kf, o); }
function wait(ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 350) : ms); }); }

/* ---------- малюнки (персонажі та сцени — у play-fx.js) ---------- */
var WING = '<path d="M34 21C31 9 21 1 6 1c3 3 5 5 6 7C8 8 5 8 2 9c3 2 5 4 7 6-3 0-5 1-7 2 9 7 21 8 32 4z"/><path d="M31 18C27 11 20 6 11 4M30 20c-6-4-12-6-19-6" fill="none" stroke="#a9b9ee" stroke-width="1.300"/>';
var KEY = '<svg class="pl-key" viewBox="0 0 92 44" aria-hidden="true"><g class="wg bk">' + WING + '</g><g class="wg">' + WING + '</g><path class="k" fill-rule="evenodd" d="M44 12a10 10 0 0 1 9.600 7H86v10h-6v-4h-5v6h-6v-6H53.600A10 10 0 1 1 44 12zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/><path d="M54 20.500h31" stroke="#fff6c8" stroke-width="1.500"/></svg>';
var LOCK = '<svg class="pl-lock" viewBox="0 0 40 50" aria-hidden="true"><path class="sh" d="M11 24V14a9 9 0 0 1 18 0v10"/><rect class="bd" x="5" y="22" width="30" height="25" rx="4"/><path class="kh" d="M20 30a3.500 3.500 0 0 1 1.800 6.500L23 42h-6l1.200-5.500A3.500 3.500 0 0 1 20 30z"/></svg>';
var BOTTLE = '<svg class="pl-btl" viewBox="0 0 40 56" aria-hidden="true"><path class="lq" d="M9 34h22l3 10c1 5-2 8-6 8H12c-4 0-7-3-6-8z"/><path class="gl" d="M15 6h10M16 6v13L6 43c-2 6 1 10 6 10h16c5 0 8-4 6-10L24 19V6"/><path class="ck" d="M15 1h10v7H15z"/></svg>';
var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.500A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>';

/* ---------- стан уроку: серця і помилки ---------- */
function key() { return 'ml_pl_' + A.lesson.id + '_' + A.TARGET; }
function save() { try { localStorage.setItem(key(), JSON.stringify(S)); } catch (e) {} }
function start(api) {
  A = api; var old = null;
  if (!api.fresh) try { old = JSON.parse(localStorage.getItem(key()) || 'null'); } catch (e) {}
  S = old && old.miss ? old : {h:5, miss:[], heal:0, won:0}; hud();
}
function hud() {
  var h = A.hud; if (!h) return; var n = S.miss.filter(function (m) { return !m.w; }).length;
  h.innerHTML = '<div class="pl-hearts" role="img" aria-label="' + esc(L('Серця', 'Serca', 'Hearts')) + ': ' + S.h + ' / 5">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < S.h ? 'on' : '') + '">' + HEART + '</i>'; }).join('') + '</div>' +
    (n ? '<span class="pl-rvc">' + L('На реванш', 'Do rewanżu', 'For the rematch') + ' <b>' + n + '</b></span>' : '') +
    '<button type="button" class="pl-off">' + L('Без ігор', 'Bez gier', 'No games') + '</button>';
  h.querySelector('.pl-off').onclick = A.off;
}
function hurt() { if (A.replay) return; if (S.h > 0) { S.h--; var i = A.hud && A.hud.querySelectorAll('.pl-hearts i')[S.h]; if (i) { i.classList.remove('on'); if (!RM) ['l', 'r'].forEach(function (d) { var q = document.createElement('u'); q.className = 'pl-half ' + d; q.innerHTML = HEART; i.appendChild(q); var k = d === 'l' ? -1 : 1; q.animate([{transform:'scale(1)'}, {transform:'scale(1.55)', offset:.18}, {transform:'translate(' + k * 5 + 'px,-3px) rotate(' + k * 14 + 'deg) scale(1.4)', offset:.36}, {transform:'translate(' + k * 15 + 'px,34px) rotate(' + k * 70 + 'deg) scale(.9)', opacity:0}], {duration:860, easing:'cubic-bezier(.3,.1,.6,1)', fill:'forwards'}).finished.then(function () { q.remove(); }); }); } } save(); }
function miss(it) { if (A.replay) return; S.miss.push({t:A.cur, it:it}); save(); }
/* пункт для реваншу: лише те, на що можна відповісти кількома дотиками */
function forRev(it) {
  var o = {q:it.q, tr:it.tr, exp:it.exp, options:it.options, answer:it.answer, k:it.k || 'mc'};
  ['uk', 'pl', 'en'].forEach(function (l) { ['q_', 'tr_', 'exp_'].forEach(function (p) { if (it[p + l]) o[p + l] = it[p + l]; }); });
  if (o.k === 'type' && /\s/.test(String(it.options[0]).trim()) && !/_{3,}/.test(it.q || '')) { o.k = 'order'; o.options = String(it.options[0]).replace(/[.!?]+$/, '').split(/\s+/); }
  return o;
}

/* пояснення гри показуємо лише вперше */
function once(kind, txt) { var k = 'ml_pl_seen', o = {}; try { o = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) {} o[kind] = (o[kind] || 0) + 1; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} return o[kind] > 2 ? '' : txt; }
/* ---------- каркас ---------- */
function frame(kind, title, sub, inner) {
  A.card.innerHTML = A.head() + '<div class="pl pl-' + kind + '"><div class="pl-t"><h3>' + title + '</h3>' + (sub && once(kind, 1) ? '<p>' + sub + '</p>' : '') + '</div>' + inner + '</div>' + A.foot();
  A.bind(); A.card.setAttribute('data-play', kind); A.adminSkip();
  return A.card.querySelector('.pl');
}
function alive(el) { return document.body.contains(el); }
function gapQ(q) { return esc(q).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/_{3,}/g, '<span class="pl-gap"></span>'); }
function qBlock(it) {
  var loc = A.lf(it, 'q'), q = /_{3,}/.test(it.q || '') && !/_{3,}/.test(loc || '') ? it.q : loc, tr = A.lf(it, 'tr');
  return '<div class="pl-q">' + gapQ(q) + '</div>' + (tr && !foreign(tr) && plain(q).indexOf(plain(tr).replace(/[.!?]+$/, '')) < 0 ? '<div class="pl-tr">' + esc(tr) + '</div>' : '');
}
/* у частині курсів поля *_en лишились українською — не показуємо їх не-українцям */
function foreign(s) { return A.LANG !== 'uk' && /[а-яіїєґ]/i.test(s || '') && A.TARGET !== 'uk'; }
function rightText(it) { var k = it.k || 'mc'; return k === 'mc' ? it.options[+it.answer] : k === 'order' ? it.options.join(' ') : it.options[0]; }
/* підсумок гри: статичний, його зберігає програвач */
function log(root, rows, big) {
  root.innerHTML = '<div class="pl-end"><b class="pl-big">' + big + '</b><ul class="pl-log">' + rows.map(function (r) { return '<li class="' + (r.ok ? 'ok' : 'bad') + '">' + r.h + '</li>'; }).join('') + '</ul></div>';
}
function rowOf(it, ok) {
  var a = rightText(it), k = it.k || 'mc', loc = A.lf(it, 'q'), q = /_{3,}/.test(it.q || '') ? it.q : loc;
  return {ok:ok, h: k === 'order' ? '<b>' + esc(a) + '</b>' : /_{3,}/.test(q || '') ? esc(plain(q)).replace(/_{3,}/, '<b>' + esc(a) + '</b>') : esc(plain(q)) + ' <b>' + esc(a) + '</b>'};
}

/* ---------- відповідь на один пункт: варіанти, плитки слів, літери, клавіатура ---------- */
function ask(box, it, look) {
  return new Promise(function (res) {
    var k = it.k || 'mc', fin = false, end = function (ok, el) { if (fin) return; fin = true; box.querySelectorAll('button,input').forEach(function (x) { x.disabled = true; }); res({ok:ok, el:el}); };
    box._end = end;
    if (k === 'mc') {
      var mx = Math.max.apply(null, it.options.map(function (o) { return String(o).length; }));
      var ops = it.options.map(function (o, i) { return {o:o, i:i}; }); ops = shuf(ops);
      box.innerHTML = '<div class="pl-ops pl-ops-' + (look || 'std') + (mx > 13 ? ' long' : '') + '">' + ops.map(function (x, n) { return '<button type="button" class="pl-op" data-i="' + x.i + '" style="--n:' + n + '">' + (look === 'rings' ? '<span class="pl-ring"></span>' : look === 'portraits' ? portrait(n) : '') + '<span class="pl-ol">' + esc(x.o) + '</span></button>'; }).join('') + '</div>';
      box.querySelectorAll('.pl-op').forEach(function (b) { b.onclick = function () { var ok = +b.dataset.i === +it.answer; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) box.querySelector('[data-i="' + (+it.answer) + '"]').classList.add('right'); var g = box.parentNode.querySelector('.pl-gap'); if (g) { g.textContent = it.options[+it.answer]; g.classList.add('in'); } end(ok, b); }; });
      return;
    }
    if (k === 'order') {
      var words = it.options, order = shuf(words.map(function (_, i) { return i; })), pick = [];
      if (words.length > 1 && order.every(function (x, i) { return x === i; })) order.reverse();
      box.innerHTML = '<div class="pl-line" aria-live="polite"></div><div class="pl-tiles">' + order.map(function (i, n) { return '<button type="button" class="pl-tile" data-i="' + i + '" style="--n:' + n + '">' + esc(words[i]) + '</button>'; }).join('') + '</div>';
      var line = box.querySelector('.pl-line');
      var put = function (b) {
        var i = +b.dataset.i, a = b.getBoundingClientRect(), c = document.createElement('button'); c.type = 'button'; c.className = 'pl-tile up'; c.textContent = words[i]; c.dataset.i = i; line.appendChild(c); pick.push(i); b.classList.add('gone'); b.disabled = true;
        var z = c.getBoundingClientRect(); an(c, [{transform:'translate(' + (a.left - z.left) + 'px,' + (a.top - z.top) + 'px)'}, {transform:'translate(0,-10px)', offset:.75}, {transform:'none'}], {duration:380, easing:'cubic-bezier(.2,.8,.3,1)'}); A.sound('tick');
        c.onclick = function () { if (fin) return; pick.splice([].indexOf.call(line.children, c), 1); c.remove(); b.classList.remove('gone'); b.disabled = false; };
        if (pick.length === words.length) setTimeout(function () { if (fin || pick.length !== words.length) return; var ok = A.norm(pick.map(function (j) { return words[j]; }).join(' ')) === A.norm(words.join(' ')); line.classList.add(ok ? 'good' : 'bad'); end(ok, line); }, 480);
      };
      box.querySelectorAll('.pl-tiles .pl-tile').forEach(function (b) { b.onclick = function () { put(b); }; });
      return;
    }
    /* type: коротке слово складається з літер, речення пишеться з клавіатури */
    var ans = String(it.options[0]), short = ans.length <= 16 && ans.split(/\s+/).length <= 3 && /^[^\d]+$/.test(ans);
    var check = function (v) { return it.options.some(function (o) { return A.norm(o) === A.norm(v); }); };
    if (!short) {
      box.innerHTML = '<div class="pl-kb"><input class="inp-s" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(L('Напиши сам(а)…', 'Napisz sam(a)…', 'Type it yourself…')) + '"><button type="button" class="pl-go">' + L('Готово', 'Gotowe', 'Done') + '</button></div>';
      var inp = box.querySelector('input'), go = function () { if (!inp.value.trim()) { inp.focus(); return; } var ok = check(inp.value); inp.classList.add(ok ? 'good' : 'bad'); end(ok, inp); };
      box.querySelector('.pl-go').onclick = go; inp.onkeydown = function (e) { if (e.key === 'Enter') go(); }; if (matchMedia('(hover:hover)').matches) inp.focus(); return;
    }
    var chars = ans.split(''), need = chars.filter(function (c) { return /\S/.test(c); }), abc = {en:'aeiorstnl', pl:'aeiorznwy', uk:'аеиорнтвс'}[A.TARGET] || 'aeiorst';
    var pool = need.map(function (c) { return c.toLowerCase(); }); shuf(abc.split('')).slice(0, need.length < 8 ? 3 : 2).forEach(function (c) { pool.push(c); });
    var got = [];
    box.innerHTML = '<div class="pl-slots" aria-live="polite">' + chars.map(function (c) { return /\S/.test(c) ? '<i></i>' : '<u></u>'; }).join('') + '</div><div class="pl-runes">' + shuf(pool).map(function (c, n) { return '<button type="button" class="pl-rune" style="--n:' + n + '">' + esc(c) + '</button>'; }).join('') + '<button type="button" class="pl-back" aria-label="' + esc(L('Стерти', 'Usuń', 'Delete')) + '">⌫</button></div>';
    var slots = box.querySelectorAll('.pl-slots i'), paint = function () { slots.forEach(function (s, i) { s.textContent = got[i] ? got[i].textContent : ''; s.classList.toggle('on', !!got[i]); }); };
    var spell = function () { var j = 0; return chars.map(function (c) { return /\S/.test(c) ? got[j++].textContent : c; }).join(''); };
    box.querySelectorAll('.pl-rune').forEach(function (b) { b.onclick = function () { if (got.length >= need.length) return; got.push(b); b.disabled = true; b.classList.add('gone'); paint(); A.sound('tick'); if (got.length === need.length) setTimeout(function () { if (fin || got.length !== need.length) return; var ok = check(spell()); box.querySelector('.pl-slots').classList.add(ok ? 'good' : 'bad'); end(ok, box.querySelector('.pl-slots')); }, 260); }; });
    box.querySelector('.pl-back').onclick = function () { var b = got.pop(); if (b) { b.disabled = false; b.classList.remove('gone'); paint(); } };
    box._key = function (e) { if (fin || e.ctrlKey || e.metaKey) return; if (e.key === 'Backspace') { box.querySelector('.pl-back').click(); e.preventDefault(); return; } var ch = e.key.toLowerCase(); if (ch.length !== 1) return; var f = [].filter.call(box.querySelectorAll('.pl-rune'), function (b) { return !b.disabled && b.textContent === ch; })[0]; if (f) { f.click(); e.preventDefault(); } };
  });
}
document.addEventListener('keydown', function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; var b = document.querySelector('.pl-a'); if (b && b._key) b._key(e); });
function portrait(n) {
  var hair = ['M14 22C12 6 36 4 38 20c2 6 0 10-2 12 0-10-6-12-12-12s-10 4-9 12c-2-2-2-6-1-10z', 'M12 40c-2-20 2-32 14-32s15 12 13 32l-5-2c2-12-2-18-8-18s-10 6-8 18z', 'M15 17c2-9 20-9 22 0l-2 3H17z'][n % 3], extra = ['', '', '<path class="hr" d="M19 32c2 14 12 14 14 0-3 4-11 4-14 0z"/>'][n % 3];
  return '<span class="pl-por"><svg viewBox="0 0 52 60" aria-hidden="true"><path class="cl" d="M4 60c0-14 10-20 22-20s22 6 22 20z"/><ellipse class="fc" cx="26" cy="27" rx="10" ry="12"/><path class="hr" d="' + hair + '"/>' + extra + '<path class="ey" d="M20.500 26h3M28.500 26h3"/><path class="mo" d="M24 34h4"/></svg></span>';
}

/* ---------- сцени, що реагують на відповіді ---------- */
var SC = {
  duel: {look:'std', fx:'duel', t:function () { return L('Дуель', 'Pojedynek', 'Duel'); }, s:function () { return L('Правильне слово — твоє закляття. Помилка — удар у відповідь.', 'Dobre słowo to twoje zaklęcie. Błąd to cios od rywala.', 'The right word is your spell. A mistake is a counter-attack.'); }, big:function (win) { return win ? foeName() + ': ' + L('переможено', 'pokonany!', 'defeated') : L('Суперник вистояв. Чекай на реванш', 'Rywal się obronił. Czeka cię rewanż', 'Your rival held out. A rematch awaits'); },
    html:function (n) { return '<div class="pl-st"><div class="pl-hp"><span>' + esc(foeName()) + '</span><div>' + '<i></i>'.repeat(n) + '</div></div><b class="pl-dmg"></b></div>'; },
    on:function (st, ok, c) { setTimeout(function () { if (ok) { var ps = st.querySelectorAll('.pl-hp i:not(.lost)'), z = ps[ps.length - 1]; if (z) { z.classList.add('lost'); an(z, [{transform:'scale(1)', background:'#fff'}, {transform:'scale(1.9,2.4)', background:'#fff', offset:.3}, {transform:'none'}], {duration:460}); } } var d = st.querySelector('.pl-dmg'); if (ok && c < 3) return; d.textContent = ok ? L('Серія ×', 'Seria ×', 'Streak ×') + c : ''; an(d, [{opacity:0, transform:'translateY(14px) scale(.6) rotate(-6deg)'}, {opacity:1, transform:'scale(1.15) rotate(-4deg)', offset:.18}, {opacity:1, transform:'rotate(-4deg)', offset:.7}, {opacity:0, transform:'translateY(-16px)'}], {duration:1100, fill:'forwards'}); }, RM ? 0 : ok ? 520 : 620); }},
  lift: {look:'std', fx:'lift', t:function () { return L('Левітація', 'Lewitacja', 'Levitation'); }, s:function () { return L('Піднімай слова по черзі, щоб вийшла репліка. Перо злітає з кожною вдалою.', 'Unoś słowa po kolei, aż powstanie kwestia. Z każdą udaną pióro leci wyżej.', 'Raise the words in order to build the line. The feather climbs with every good one.'); }, big:function (win) { return win ? L('Перо під самою стелею', 'Pióro pod samym sufitem', 'The feather touched the ceiling') : L('Перо впало. Спробуємо ще', 'Pióro spadło. Spróbujemy jeszcze raz', 'The feather fell. We will try again'); }},
  torch: {look:'std', fx:'torch', t:function () { return L('Темний коридор', 'Ciemny korytarz', 'The dark corridor'); }, s:function () { return L('Склади слово з літер — і спалахне смолоскип.', 'Ułóż słowo z liter, a zapłonie pochodnia.', 'Spell the word from letters and a torch lights up.'); }, big:function (win) { return win ? L('У коридорі світло, можна йти', 'W korytarzu jasno, można iść', 'The corridor is lit, go ahead') : L('Ще темнувато…', 'Wciąż ciemnawo…', 'Still a bit dark…'); }},
  door: {look:'std', fx:'door', t:function () { return L('Замкнені двері', 'Zamknięte drzwi', 'The locked door'); }, s:function () { return L('Кожна правильна відповідь за текстом знімає замок.', 'Każda dobra odpowiedź do tekstu zdejmuje jedną kłódkę.', 'Every right answer about the text removes a lock.'); }, big:function (win) { return win ? L('Двері відчинено', 'Drzwi otwarte', 'The door is open') : L('Кілька замків заїло', 'Kilka kłódek się zacięło', 'Some locks are jammed'); }},
  stairs: {look:'std', fx:'stairs', t:function () { return L('Рухомі сходи', 'Ruchome schody', 'Moving stairs'); }, s:function () { return L('Кожне речення — ще одна сходинка. Дійди до дверей.', 'Każde zdanie to kolejny stopień. Dojdź do drzwi.', 'Every sentence is one more step. Reach the door.'); }, big:function (win) { return win ? L('Ти нагорі', 'Jesteś na górze', 'You made it to the top') : L('Сходи повернули не туди', 'Schody skręciły nie tam', 'The stairs turned the wrong way'); }},
  heal: {look:'std', fx:'heal', t:function () { return L('Лікарняне крило', 'Skrzydło szpitalne', 'The hospital wing'); }, s:function () { return L('Серця скінчились. Три правильні відповіді на свої помилки — і ти знову в грі.', 'Serca się skończyły. Trzy dobre odpowiedzi na własne błędy i wracasz do gry.', 'You are out of hearts. Fix your own mistakes and you are back in the game.'); }, big:function () { return L('Серця відновлено', 'Serca wróciły', 'Hearts restored'); }},
  rings: {look:'rings', t:function () { return L('Три кільця', 'Trzy obręcze', 'Three hoops'); }, s:function () { return L('Кидай м’яч у кільце з правильною формою.', 'Rzucaj piłkę w obręcz z poprawną formą.', 'Throw the ball through the hoop with the correct form.'); }, big:function (win, g, n) { return (win ? L('Матч твій', 'Mecz wygrany', 'You win the match') : L('Програш по очках', 'Przegrana na punkty', 'Lost on points')) + ': ' + g * 10 + ' : ' + (n - g) * 10; }, html:function () { return '<div class="pl-score"><span>' + L('Ти', 'Ty', 'You') + ' <b>0</b></span><span><b>0</b> ' + L('Воротар', 'Obrońca', 'Keeper') + '</span></div>'; },
    init:function (st, w) { this.bg = MLFX.scene(w, 'field'); this.ball = MLFX.scene(w, 'ball', {over:1}); },
    hit:function (st, ok, k, n, c, r) { var q = r.el.querySelector('.pl-ring'), a = q.getBoundingClientRect(), z = this.ball.st.cv.getBoundingClientRect(); return this.ball.throw_(ok, a.left - z.left + a.width / 2, a.top - z.top + a.height / 2, a.width / 2).then(function () { var s = st.querySelectorAll('b')[ok ? 0 : 1]; s.textContent = +s.textContent + 10; an(s, [{transform:'scale(2.1)'}, {transform:'scale(.9)', offset:.6}, {transform:'none'}], {duration:460, easing:'ease-out'}); an(q, ok ? [{transform:'scale(1)'}, {transform:'scale(1.22)'}, {transform:'scale(.94)'}, {transform:'none'}] : [{transform:'none'}, {transform:'rotate(9deg)'}, {transform:'rotate(-6deg)'}, {transform:'none'}], {duration:560, easing:'ease-out'}); return wait(200); }); }},
  portraits: {look:'portraits', t:function () { return L('Балакучі портрети', 'Gadające portrety', 'Talking portraits'); }, s:function () { return A.lf(A.tk, 'ins') || ''; }, big:function (win) { return win ? L('Портрети шепочуться: «Оце слух!»', 'Portrety szepczą: „Co za słuch!”', 'The portraits whisper: “What an ear!”') : L('Портрети позіхають', 'Portrety ziewają', 'The portraits are yawning'); }, html:function (n) { return '<div class="pl-dots">' + '<i></i>'.repeat(n) + '</div>'; },
    init:function (st, w) { this.ov = MLFX.scene(w, 'over', {over:1}).st; },
    hit:function (st, ok, k, n, c, r) { st.children[k].className = ok ? 'on' : 'bad'; var p = r.el.querySelector('.pl-por'), a = p.getBoundingClientRect(), z = this.ov.cv.getBoundingClientRect(), x = a.left - z.left + a.width / 2, y = a.top - z.top + a.height / 2; r.el.classList.add(ok ? 'talk' : 'away'); if (ok) { this.ov.burst(x, y, 34, 230, ['#ffd84a', '#fff', '#7fe0b0']); this.ov.ring(x, y, 78, '#ffd84a', 480, 7); an(p, [{transform:'none'}, {transform:'rotate(-5deg) scale(1.1)'}, {transform:'rotate(4deg) scale(1.05)'}, {transform:'none'}], {duration:620}); } else { this.ov.smoke(x, y, 6, '#8a7fa8', {a:.5}); an(p, [{transform:'none', transformOrigin:'50% 0'}, {transform:'rotate(12deg)', transformOrigin:'50% 0'}, {transform:'rotate(-7deg)', transformOrigin:'50% 0'}, {transform:'rotate(3deg)', transformOrigin:'50% 0'}, {transform:'none', transformOrigin:'50% 0'}], {duration:900}); } return wait(620); }}
};
SC.rev = Object.assign({}, SC.duel, {t:function () { return L('Реванш', 'Rewanż', 'Rematch'); }, s:function () { return L('Тут зібрані всі твої помилки. Відіграєш усі з одного завдання — завдання зарахується.', 'Tu są wszystkie twoje błędy. Odrobisz wszystkie z jednego zadania, a zadanie się zaliczy.', 'All your mistakes are here. Fix every one from a task and that task counts as passed.'); }});

/* послідовність пунктів у сцені; повертає масив true/false */
function run(root, items, name, o) {
  var sc = SC[name], res = [], combo = 0, n = items.length; o = o || {};
  root.innerHTML = '<div class="pl-t"><h3>' + sc.t() + '</h3>' + (name === 'portraits' || once(name, 1) ? '<p>' + esc(sc.s()) + '</p>' : '') + '</div><div class="pl-w">' + (sc.html ? sc.html(n) : '<div class="pl-st"></div>') + '<div class="pl-b"><div class="pl-qw" aria-live="polite"></div><div class="pl-a"></div><div class="pl-fb"></div></div></div>';
  var pw = root.querySelector('.pl-w'), st = pw.firstElementChild, fx = sc.fx ? MLFX.scene(st, sc.fx, {n:n, foe:foe().k}) : null, qw = root.querySelector('.pl-qw'), a = root.querySelector('.pl-a'), fb = root.querySelector('.pl-fb');
  if (sc.init) sc.init(st, pw);
  function step(k) {
    if (k >= n) { var g = res.filter(Boolean).length, win = g / n >= .7; return Promise.resolve(fx && fx.end ? fx.end(win) : wait(150)).then(function () { return res; }); }
    var it = items[k]; fb.innerHTML = ''; a._key = null;
    qw.innerHTML = '<span class="pl-n">' + (k + 1) + ' / ' + n + (A.lf(it, 'tag') ? ' · ' + esc(A.lf(it, 'tag')) : '') + '</span>' + qBlock(it); an(qw, [{opacity:0, transform:'translateX(18px)'}, {opacity:1, transform:'none'}], {duration:240, easing:'ease-out'});
    return ask(a, it, sc.look).then(function (r) {
      res[k] = r.ok; combo = r.ok ? combo + 1 : 0; A.sound(r.ok ? 'ok' : 'bad');
      if (!r.ok) { hurt(); miss(forRev(it)); }
      if (sc.on) sc.on(st, r.ok, combo);
      return Promise.resolve(fx ? fx.hit(r.ok, k, n, combo) : sc.hit(st, r.ok, k, n, combo, r)).then(function () {
        if (!alive(root)) return new Promise(function () {});
        if (r.ok) return wait(fx ? 160 : 320);
        var ex = A.lf(it, 'exp') || rightText(it); fb.innerHTML = '<p><b>' + esc(rightText(it)) + '</b>' + (!foreign(ex) && plain(ex) !== plain(rightText(it)) ? esc(ex) : '') + '</p><button type="button" class="pl-go">' + L('Зрозуміло', 'Rozumiem', 'Got it') + '</button>';
        fb.scrollIntoView({block:'nearest', behavior:'smooth'}); return new Promise(function (go) { fb.querySelector('button').onclick = go; fb.querySelector('button').focus({preventScroll:true}); });
      }).then(function () { return step(k + 1); });
    });
  }
  return step(0);
}
function drill(name) {
  var root = frame(name, '', '', ''), its = A.tk.items;
  run(root, its, name).then(function (res) { if (!alive(root)) return; var g = res.filter(Boolean).length, win = g / its.length >= .7;
    log(root, its.map(function (it, i) { return rowOf(it, res[i]); }), SC[name].big(win, g, its.length)); A.done(win, g + ' / ' + its.length); });
}
function drillKind(tk) {
  var its = tk.items || []; if (!its.length || tk.kind !== 'set') return null;
  if (its.some(function (i) { return (i.k || 'mc') === 'mc' && !((i.options || []).length > 1 && i.options[+i.answer] != null); })) return null;
  if (tk.fx) return 'portraits';
  var tag = (its[0].tag_en || '').toLowerCase(), c = {mc:0, order:0, type:0}; its.forEach(function (i) { c[i.k || 'mc']++; });
  if (tag === 'word' && !c.order && !c.type) return 'chase'; if (tag === 'grammar' && c.mc === its.length) return 'rings'; if (tag === 'story' && c.mc === its.length) return 'door';
  if (c.type && c.order) return 'stairs'; if (c.order > its.length / 2) return 'lift'; if (c.type > its.length / 2) return its.some(function (i) { return i.k === 'type' && String(i.options[0]).length > 16; }) ? 'stairs' : 'torch';
  return 'duel';
}

/* ---------- погоня: ворог наближається, слова відкидають його ---------- */
function chase() {
  var its = A.tk.items, k = 0, res = [], pos = 0, last = 0, on = false, busy = false, SP = 1 / 13;
  var root = frame('chase', L('Погоня', 'Pościg', 'The chase'), esc(foeName()) + ' ' + L('іде просто на тебе. Кожне вгадане слово відкидає його назад.', 'idzie prosto na ciebie. Każde trafione słowo go odpycha.', 'is coming straight at you. Every correct word pushes it back.'),
    '<div class="pl-w"><div class="pl-st"></div><div class="pl-b"><div class="pl-qw"></div><div class="pl-a"><button type="button" class="pl-go">' + L('Чарівну паличку напоготів!', 'Różdżka w pogotowiu!', 'Wand at the ready!') + '</button></div><div class="pl-fb"></div></div></div>');
  var st = root.querySelector('.pl-st'), fx = MLFX.scene(st, 'chase', {foe:foe().k}), qw = root.querySelector('.pl-qw'), a = root.querySelector('.pl-a'), fb = root.querySelector('.pl-fb');
  function put() { fx.set(pos); }
  function tick(t) { if (!alive(st)) return; if (on && !busy && !document.hidden) { pos += Math.min(.05, (t - last) / 1000) * SP; if (pos >= 1) { pos = 1; if (a._end) a._end(false, null); } put(); } last = t; requestAnimationFrame(tick); }
  function push(to) { var p0 = pos, t0 = null; return new Promise(function (r) { requestAnimationFrame(function s(t) { t0 = t0 || t; var q = Math.min(1, (t - t0) / 380); pos = p0 + (to - p0) * (1 - Math.pow(1 - q, 3)); put(); q < 1 && alive(st) ? requestAnimationFrame(s) : r(); }); }); }
  function step() {
    if (k >= its.length) { on = false; var g = res.filter(Boolean).length, win = g / its.length >= .7; fx.end(win).then(function () { log(root, its.map(function (it, i) { return rowOf(it, res[i]); }), win ? L('Відбився!', 'Udało się!', 'You held it off!') : L('Ледве втік', 'Ledwo uciekasz', 'A narrow escape')); A.done(win, g + ' / ' + its.length); }); return; }
    var it = its[k]; fb.innerHTML = ''; qw.innerHTML = '<span class="pl-n">' + (k + 1) + ' / ' + its.length + '</span>' + qBlock(it); busy = false;
    ask(a, it, 'std').then(function (r) { busy = true; res[k] = r.ok; A.sound(r.ok ? 'ok' : 'bad'); if (!r.ok) { hurt(); miss(forRev(it)); if (!r.el) { var x = a.querySelector('[data-i="' + (+it.answer) + '"]'); if (x) x.classList.add('right'); } }
      k++; (r.ok ? fx.hit(true).then(function () { return push(Math.max(0, pos - .42)); }) : (fx.hit(false), push(Math.min(1, pos + .12)).then(function () { return wait(900); }).then(function () { return push(Math.min(pos, .45)); }))).then(function () { return wait(200); }).then(function () { if (alive(st)) step(); }); });
  }
  root.querySelector('.pl-go').onclick = function () { on = !RM; fx.start(); step(); }; requestAnimationFrame(tick); put();
}

/* ---------- пари слів: ключі, картки, зілля ---------- */
function pairMiss(p, ps) { var o = shuf(ps.filter(function (x) { return x !== p; })).slice(0, 2).map(function (x) { return x.r; }), i = Math.floor(Math.random() * 3); o.splice(i, 0, p.r); miss({k:'mc', q:'«' + p.l + '» = ?', options:o, answer:i}); }
function pairEnd(root, ps, bad, big, okk) { log(root, ps.map(function (p) { return {ok:bad.indexOf(p) < 0, h:'<b>' + esc(p.l) + '</b> ' + esc(p.r)}; }), big); A.done(okk, okk ? L('Чудово!', 'Świetnie!', 'Great!') : L('Помилок: ', 'Błędy: ', 'Mistakes: ') + bad.length); }
function floaters(sky, els, sp) { /* кожен елемент має свою доріжку, тож вони не перекриваються */
  var t0 = performance.now(), seeds = els.map(function (_, i) { return {p:Math.random() * 6.28, v:(.5 + Math.random() * .4) * sp * (i % 2 ? 1 : -1)}; });
  function place(t) { var W = sky.clientWidth, H = sky.clientHeight, lane = H / els.length; els.forEach(function (e, i) { if (e._stop) return; var s = seeds[i], m = Math.max(0, W - e.offsetWidth - 8), ph = s.p + (t - t0) / 1000 * s.v; var v = Math.cos(ph) * s.v; e._x = 4 + (Math.sin(ph) * .5 + .5) * m; e._y = lane * i + (lane - e.offsetHeight) / 2 + Math.sin(ph * 2.6 + i) * 6; e._v = v; e.style.transform = 'translate3d(' + e._x + 'px,' + e._y + 'px,0) rotate(' + (Math.cos(ph * 2.6 + i) * 3.2 * (v < 0 ? -1 : 1)) + 'deg)'; if (Math.abs(v) > .06) e.classList.toggle('flip', v < 0); }); }
  (function loop(t) { if (!alive(sky)) return; place(t || performance.now()); if (!RM) requestAnimationFrame(loop); })();
}
function keys() {
  var ps = A.pairs(), queue = shuf(ps), bad = [], cur = 0;
  var root = frame('keys', L('Летючі ключі', 'Latające klucze', 'Flying keys'), L('Злови ключ, що підходить до замка.', 'Złap klucz, który pasuje do zamka.', 'Catch the key that fits the lock.'),
    '<div class="pl-w"><div class="pl-sky">' + shuf(ps).map(function (p) { return '<button type="button" class="pl-fk" data-i="' + p.i + '">' + KEY + '<span>' + esc(p.l) + '</span></button>'; }).join('') + '</div><div class="pl-keyhole">' + LOCK + '<div aria-live="polite"><small></small><b></b></div></div></div>');
  MLFX.scene(root.querySelector('.pl-sky'), 'night'); var ov = MLFX.scene(root.querySelector('.pl-w'), 'over', {over:1}).st;
  var kh = root.querySelector('.pl-keyhole'), els = [].slice.call(root.querySelectorAll('.pl-fk'));
  function show() { kh.querySelector('small').textContent = L('Замок ', 'Zamek ', 'Lock ') + (cur + 1) + ' / ' + ps.length; kh.querySelector('b').textContent = queue[cur].r; an(kh.querySelector('div'), [{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none'}], {duration:240}); }
  els.forEach(function (e) { e.onclick = function () { if (kh._b) return; var p = queue[cur];
    if (+e.dataset.i !== p.i) { A.sound('bad'); if (bad.indexOf(p) < 0) { bad.push(p); pairMiss(p, ps); } hurt(); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); an(kh, [{transform:'none'}, {transform:'translateX(-6px)'}, {transform:'translateX(6px)'}, {transform:'none'}], {duration:280}); return; }
    kh._b = 1; e._stop = 1; e.disabled = true; e.classList.add('go'); A.sound('ok'); var lk = kh.querySelector('svg').getBoundingClientRect(), z0 = ov.cv.getBoundingClientRect(), o = {x:e._x, y:e._y, s:1, r:0}, lx = lk.left - z0.left + lk.width / 2, ly = lk.top - z0.top + lk.height * .62;
    ov.burst(o.x + 40, o.y + 24, 16, 170, ['#ffd84a', '#fff']); ov.keep = 1; ov.up = function (dt) { e.style.transform = 'translate3d(' + o.x + 'px,' + o.y + 'px,0) rotate(' + o.r + 'deg) scale(' + o.s + ')'; ov.p(3, function () { return {x:o.x + 40 * o.s + Math.random() * 20 - 10, y:o.y + 24 * o.s + Math.random() * 12 - 6, vx:Math.random() * 30 - 15, vy:Math.random() * 30 - 5, l:.3 + Math.random() * .4, r:2 + Math.random() * 3, col:'#ffd84a'}; }); };
    ov.tw(o, {y:o.y - 34, r:-14, s:1.15}, 200, 'out').then(function () { ov.tw(o, {x:lx - 24, r:20, s:.42}, 380, 'io'); return ov.tw(o, {y:ly - 14}, 380, 'in'); }).then(function () { ov.keep = 0; ov.up = null; ov.stop(40); ov.shake(3); ov.burst(lx, ly, 40, 260, ['#ffd84a', '#fff', '#7fe0b0']); ov.ring(lx, ly, 64, '#ffd84a', 460, 7);
      e.style.visibility = 'hidden'; kh.classList.add('ok'); return wait(420); }).then(function () { if (!alive(root)) return; kh.classList.remove('ok'); kh._b = 0; cur++; if (cur < ps.length) show(); else pairEnd(root, ps, bad, L('Усі замки відчинено', 'Wszystkie zamki otwarte', 'Every lock is open'), bad.length <= 1); });
  }; });
  show(); floaters(root.querySelector('.pl-sky'), els, .9);
  if (!RM) (function dust() { if (!alive(root) || !els[0].isConnected) return; if (!document.hidden) els.forEach(function (e) { if (e._stop || Math.random() > .5) return; ov.p(1, function () { return {x:e._x + (e._v < 0 ? e.offsetWidth - 14 : 16), y:e._y + 24 + Math.random() * 8 - 4, vx:Math.random() * 14 - 7, vy:8 + Math.random() * 18, l:.6 + Math.random() * .5, r:1.2 + Math.random() * 1.8, col:'#ffe48a', a:.8}; }); }); setTimeout(dust, 70); })();
}
function memory() {
  var ps = A.pairs(), sel = [], left = ps.length, bad = 0, lock = true;
  var c = function (p, s) { return '<button type="button" class="pl-mc" data-i="' + p.i + '" data-s="' + s + '" aria-label="' + esc(L('Картка', 'Karta', 'Card')) + '"><span class="f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/></svg></span><span class="k">' + esc(s ? p.r : p.l) + '</span></button>'; };
  var L1 = shuf(ps), R1 = shuf(ps), h = ''; ps.forEach(function (_, i) { h += c(L1[i], 0) + c(R1[i], 1); });
  var root = frame('memo', L('Чарівні картки', 'Magiczne karty', 'Magic cards'), L('Запам’ятай, де що лежить: ліворуч слова, праворуч переклад. Потім відкривай пари.', 'Zapamiętaj, co gdzie leży: po lewej słowa, po prawej tłumaczenia. Potem odkrywaj pary.', 'Remember what is where: words on the left, translations on the right. Then find the pairs.'), '<div class="pl-mgrid">' + h + '</div>');
  var ov = MLFX.scene(root.querySelector('.pl-mgrid'), 'over', {over:1}).st, cs = root.querySelectorAll('.pl-mc'); cs.forEach(function (x, i) { x.classList.add('up'); an(x, [{transform:'translateY(60px) rotateY(0) rotateZ(' + (i % 2 ? 8 : -8) + 'deg) scale(.7)', opacity:0}, {transform:'rotateY(180deg)', opacity:1}], {duration:520, delay:i * 45, easing:'cubic-bezier(.2,.9,.3,1.15)', fill:'backwards'}); });
  setTimeout(function () { cs.forEach(function (x, i) { setTimeout(function () { x.classList.remove('up'); }, i * 40); }); lock = false; }, 4200);
  cs.forEach(function (b) { b.onclick = function () { if (lock || b.classList.contains('up')) return; if (sel.length && sel[0].dataset.s === b.dataset.s) { sel[0].classList.remove('up'); sel = []; } b.classList.add('up'); A.sound('tick'); sel.push(b); if (sel.length < 2) return; lock = true;
    var ok = sel[0].dataset.i === sel[1].dataset.i; setTimeout(function () { if (!alive(root)) return; if (ok) { A.sound('ok'); sel.forEach(function (x) { x.classList.add('won'); var cx = x.offsetLeft + x.offsetWidth / 2, cy = x.offsetTop + x.offsetHeight / 2; ov.burst(cx, cy, 24, 230, ['#ffd84a', '#7fe0b0', '#fff']); ov.ring(cx, cy, 80, '#7fe0b0', 480, 6); }); left--; } else { bad++; sel.forEach(function (x) { x.classList.remove('up'); }); } sel = []; lock = false;
      if (!left) wait(500).then(function () { pairEnd(root, ps, [], L('Усі пари знайдено', 'Wszystkie pary znalezione', 'All pairs found') + (bad ? '' : ' ' + L('з першого разу', 'za pierwszym razem', 'first time')), true); }); }, ok ? 380 : 950); }; });
}
function potion() {
  var ps = A.pairs(), queue = shuf(ps), bad = [], cur = 0, COL = ['#7fe0b0', '#f5a9b8', '#b9cdfb', '#ffd84a', '#ff9d6b', '#c9a3ff'];
  var root = frame('pot', L('Зілля', 'Eliksir', 'The potion'), L('Кидай у казан інгредієнти за рецептом: торкнись пляшечки або перетягни її.', 'Wrzucaj składniki według przepisu: dotknij buteleczki albo ją przeciągnij.', 'Follow the recipe: tap a bottle or drag it into the cauldron.'),
    '<div class="pl-w"><div class="pl-st pl-lab"><p class="pl-rec" aria-live="polite"><small></small><b></b></p></div><div class="pl-shelf">' + shuf(ps).map(function (p, n) { return '<button type="button" class="pl-ing" data-i="' + p.i + '" style="--c:' + COL[n % 6] + '">' + BOTTLE + '<span>' + esc(p.l) + '</span></button>'; }).join('') + '</div></div>');
  var rec = root.querySelector('.pl-rec'), cw = root.querySelector('.pl-lab'), fx = MLFX.scene(root.querySelector('.pl-w'), 'pot', {over:1, stage:cw});
  function show() { rec.querySelector('small').textContent = L('Рецепт, крок ', 'Przepis, krok ', 'Recipe, step ') + (cur + 1) + ' / ' + ps.length; rec.querySelector('b').textContent = queue[cur].r; an(rec, [{opacity:0, transform:'translateY(-8px)'}, {opacity:1, transform:'none'}], {duration:260}); }
  function drop(b, dx, dy) {
    if (cw._b) return; cw._b = 1; var p = queue[cur], ok = +b.dataset.i === p.i, svg = b.querySelector('svg'), a = svg.getBoundingClientRect(); svg.style.visibility = 'hidden'; setTimeout(function () { if (alive(root)) A.sound(ok ? 'ok' : 'bad'); }, RM ? 0 : 1000);
    fx.pour(ok, {left:a.left + (dx || 0), top:a.top + (dy || 0), width:a.width, height:a.height}, b.style.getPropertyValue('--c')).then(function () {
      if (!alive(root)) return; svg.style.visibility = ''; if (ok) { b.classList.add('used'); b.disabled = true; cur++; } else { an(svg, [{transform:'scale(0)'}, {transform:'none'}], {duration:320, easing:'cubic-bezier(.2,.9,.3,1.4)'}); if (bad.indexOf(p) < 0) { bad.push(p); pairMiss(p, ps); } hurt(); }
      return wait(120).then(function () { cw._b = 0; if (!ok || !alive(root)) return; if (cur < ps.length) show(); else fx.end(bad.length <= 1).then(function () { if (alive(root)) pairEnd(root, ps, bad, bad.length <= 1 ? L('Зілля вдалося', 'Eliksir gotowy', 'A perfect potion') : L('Зілля вийшло… цікавим', 'Eliksir wyszedł… ciekawy', 'The potion turned out… interesting'), bad.length <= 1); }); });
    });
  }
  root.querySelectorAll('.pl-ing').forEach(function (b) { var s = null, sv = b.querySelector('svg');
    b.addEventListener('pointerdown', function (e) { if (b.disabled) return; s = {x:e.clientX, y:e.clientY, m:false}; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener('pointermove', function (e) { if (!s) return; var dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.m && Math.hypot(dx, dy) < 8) return; s.m = true; b.style.zIndex = 5; sv.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    var up = function (e) { if (!s) return; var m = s.m, dx = e.clientX - s.x, dy = e.clientY - s.y; s = null; sv.style.transform = ''; b.style.zIndex = ''; if (!m) return; b._drag = 1; setTimeout(function () { b._drag = 0; }, 60); var z = cw.getBoundingClientRect(); if (e.type === 'pointerup' && e.clientX > z.left && e.clientX < z.right && e.clientY < z.bottom + 6 && e.clientY > z.top - 40) drop(b, dx, dy); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.onclick = function () { if (!b._drag) drop(b); }; });
  show();
}

/* ---------- світлячки: швидкий раунд ---------- */
function wisps() {
  var sp = A.speed(), T = A.tk.sec || 45, i = 0, good = 0, left = T, tm = null, over = false, rows = [];
  var root = frame('wisp', L('Світлячки', 'Świetliki', 'Fireflies'), L('Лови світлячка з правильним перекладом. У тебе ', 'Łap świetlika z dobrym tłumaczeniem. Masz ', 'Catch the firefly with the right translation. You have ') + T + ' ' + L('секунд.', 'sekund.', 'seconds.'),
    '<div class="pl-w"><div class="pl-wt"><span><i></i></span><b>' + T + '</b></div><div class="pl-ww" aria-live="polite">' + sp.length + ' ' + L('слів', 'słów', 'words') + '</div><div class="pl-sky forest"><button type="button" class="pl-go">' + L('Почати', 'Zaczynamy', 'Start') + '</button></div></div>');
  var sky = root.querySelector('.pl-sky'), ww = root.querySelector('.pl-ww'), bar = root.querySelector('.pl-wt i'), num = root.querySelector('.pl-wt b'), hd = root.querySelector('.pl-ww'), ov = MLFX.scene(root.querySelector('.pl-w'), 'over', {over:1}).st, lights = [], fly = null, jar = {n:0, p:0}; MLFX.scene(sky, 'woods');
  jarScene();
  function pos(b) { return {x:b._x + 12, y:sky.offsetTop + 10 + b._y + b.offsetHeight / 2}; }
  function jarScene() { ov.keep = 1; var c = ov.c, gl = MLFX.colors; ov.draw = function (_, t) {
      lights.forEach(function (b, i) { if (!b.isConnected || b._x == null || b.classList.contains('gone')) return; var p = pos(b), k = b.classList.contains('no') ? .25 : 1, pu = 1 + Math.sin(t * 5 + i * 2) * .16; ov.light(p.x, p.y, 46 * pu, '#ffe27a', .42 * k); ov.light(p.x, p.y, 17 * pu, '#fff3b8', k); c.globalAlpha = .55 * k; c.fillStyle = '#fff'; [-1, 1].forEach(function (d) { c.beginPath(); c.ellipse(p.x + d * 5, p.y - 5, 6, 2.6 + Math.abs(Math.sin(t * 38 + i)) * 2.4, d * -.6, 0, 6.3); c.fill(); }); c.globalAlpha = 1; if (!MLFX.RM && Math.random() < .3) ov.p(1, function () { return {x:p.x, y:p.y, vx:Math.random() * 16 - 8, vy:Math.random() * 16 - 4, l:.5 + Math.random() * .4, r:1.5 + Math.random() * 1.6, col:'#ffe27a', a:.8}; }); });
      var jx = ov.w - 32, jy = hd.offsetTop + hd.offsetHeight / 2 + 2, s = 1 + jar.p * .22; c.save(); c.translate(jx, jy); c.scale(s, s); c.fillStyle = 'rgba(20,33,61,.86)'; c.beginPath(); c.moveTo(-9, -15); c.bezierCurveTo(-17, -10, -15, 6, -14, 13); c.quadraticCurveTo(-13, 18, -8, 18); c.lineTo(8, 18); c.quadraticCurveTo(13, 18, 14, 13); c.bezierCurveTo(15, 6, 17, -10, 9, -15); c.fill(); for (var i = 0; i < jar.n; i++) ov.light(Math.sin(t * (1 + i * .13) + i * 2.1) * 8, 3 + Math.cos(t * (1.2 + i * .1) + i * 1.7) * 9, 8 + Math.sin(t * 6 + i) * 1.5, '#ffe27a', .85); c.fillStyle = '#8c5a2c'; c.fillRect(-10, -21, 20, 6); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, -8); c.quadraticCurveTo(-13, 2, -10, 11); c.stroke(); c.restore();
      if (fly) { ov.light(fly.x, fly.y, 40, '#ffe27a', .6); ov.light(fly.x, fly.y, 16, '#ffffff', 1); ov.p(2, function () { return {x:fly.x, y:fly.y, vx:Math.random() * 30 - 15, vy:Math.random() * 30 - 15, l:.3 + Math.random() * .3, r:2 + Math.random() * 3, col:'#ffe27a'}; }); } }; }
  function catchIt(b) { var p = pos(b), o = fly = {x:p.x, y:p.y}; b.classList.add('gone'); ov.burst(p.x, p.y, 20, 190, ['#ffe27a', '#fff']); ov.ring(p.x, p.y, 44, '#ffe27a', 360, 5); ov.tw(o, {x:ov.w - 32}, 380, 'io'); ov.tw(o, {y:hd.offsetTop + hd.offsetHeight / 2}, 380, 'back').then(function () { if (fly === o) fly = null; jar.n++; jar.p = 1; ov.tw(jar, {p:0}, 460, 'spring'); ov.burst(ov.w - 32, hd.offsetTop + 20, 9, 110, ['#ffe27a']); }); }
  function end() { if (over || !alive(root)) return; over = true; clearInterval(tm); for (var j = i; j < sp.length; j++) { rows.push({ok:false, h:'<b>' + esc(sp[j].w) + '</b> ' + esc(sp[j].tr)}); } var ok = good >= Math.ceil(sp.length * .7); log(root, rows, L('Зловлено: ', 'Złapane: ', 'Caught: ') + good + ' / ' + sp.length); A.done(ok, good + ' / ' + sp.length + ' · ' + (T - left) + 's'); }
  function round() { if (over || !alive(root)) return; if (i >= sp.length) return end(); var c = sp[i], ops = shuf([c.tr].concat(shuf(sp.filter(function (x) { return x.tr !== c.tr; })).slice(0, 2).map(function (x) { return x.tr; }))), t = 0;
    ww.textContent = c.w; an(ww, [{transform:'scale(.8)', opacity:0}, {transform:'none', opacity:1}], {duration:260, easing:'cubic-bezier(.2,.9,.3,1.4)'}); var old = sky.querySelector('.pl-fld,.pl-go'); if (old) old.remove(); sky.insertAdjacentHTML('beforeend', '<div class="pl-fld">' + ops.map(function (o) { return '<button type="button" class="pl-wsp"><i></i><span>' + esc(o) + '</span></button>'; }).join('') + '</div>'); var fld = sky.querySelector('.pl-fld'), els = [].slice.call(fld.children); floaters(fld, els, 1.5); lights = els;
    els.forEach(function (b) { b.onclick = function () { if (t || over) return; t = 1; var ok = b.textContent === c.tr; b._stop = 1; b.classList.add(ok ? 'got' : 'no'); A.sound(ok ? 'ok' : 'bad'); rows.push({ok:ok, h:'<b>' + esc(c.w) + '</b> ' + esc(c.tr)}); if (ok) { good++; catchIt(b); } else { els.forEach(function (x) { if (x.textContent === c.tr) x.classList.add('got'); }); hurt(); var o = shuf(ops), n = o.indexOf(c.tr); miss({k:'mc', q:'«' + c.w + '» = ?', options:o, answer:n}); } i++; setTimeout(round, ok ? 360 : 850); }; }); }
  sky.querySelector('.pl-go').onclick = function () { tm = setInterval(function () { if (!alive(root)) return clearInterval(tm); if (document.hidden) return; left--; num.textContent = left; bar.style.transform = 'scaleX(' + left / T + ')'; if (left <= 0) end(); }, 1000); round(); };
}

/* ---------- словник сцени: колода карток ---------- */
function deck() {
  var ws = A.tk.items || []; if (!ws.length) return false; var q = ws.map(function (w) { return w; }), known = 0;
  A.card.innerHTML = A.head() + '<div class="pl pl-deck"><div class="pl-t"><h3>' + L('Нові слова', 'Nowe słowa', 'New words') + '</h3><p>' + L('Торкнись картки, щоб перевернути. Не запам’ятав — вона повернеться.', 'Dotknij karty, aby ją odwrócić. Nie pamiętasz? Wróci.', 'Tap a card to flip it. If it has not stuck, it will come back.') + '</p></div><div class="pl-dk"></div><div class="pl-dn"><button type="button" class="pl-no">' + L('Ще раз', 'Jeszcze raz', 'Again') + '</button><button type="button" class="pl-yes">' + L('Знаю', 'Znam', 'Got it') + '</button></div><p class="pl-dc"></p></div><div class="tnav"><button type="button" class="skipb" id="plSkip">' + L('Далі без карток', 'Dalej bez kart', 'Skip the cards') + '</button></div>';
  A.bind(); A.card.setAttribute('data-play', 'deck'); var dk = A.card.querySelector('.pl-dk'), dn = A.card.querySelector('.pl-dn'), dc = A.card.querySelector('.pl-dc'), busy = false;
  function draw() {
    if (!q.length) { A.pass(); return; } var w = q[0]; dc.textContent = L('Лишилось ', 'Zostało ', 'Left: ') + q.length;
    dk.innerHTML = (q.length > 2 ? '<i class="u2"></i>' : '') + (q.length > 1 ? '<i class="u1"></i>' : '') + '<div class="pl-cd" role="button" tabindex="0"><div class="fr"><b>' + esc(w.w) + '</b><small>' + esc(w.ipa || '') + '</small><span>' + L('торкнись', 'dotknij', 'tap') + '</span></div><div class="bk"><b>' + esc(A.meaning(w)) + '</b>' + (w.line ? '<p>' + esc(w.line) + '</p>' : '') + (w.who ? '<small>' + esc(A.lf(w, 'who')) + '</small>' : '') + '</div></div><button type="button" class="pl-snd" aria-label="' + esc(L('Прослухати', 'Posłuchaj', 'Listen')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg></button>';
    var c = dk.querySelector('.pl-cd'), fl = function () { c.classList.toggle('fl'); dn.classList.add('on'); A.sound('tick'); }, s = null; dn.classList.remove('on');
    dk.querySelector('.pl-snd').onclick = function () { A.say(w.w); }; c.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fl(); } };
    c.addEventListener('pointerdown', function (e) { s = {x:e.clientX, y:e.clientY, d:0}; try { c.setPointerCapture(e.pointerId); } catch (x) {} });
    c.addEventListener('pointermove', function (e) { if (!s) return; s.d = e.clientX - s.x; if (dn.classList.contains('on') && Math.abs(s.d) > 8) c.style.translate = s.d + 'px 0', c.style.rotate = s.d / 18 + 'deg'; });
    var up = function (e) { if (!s) return; var d = s.d, dy = Math.abs(e.clientY - s.y); s = null; c.style.translate = c.style.rotate = ''; if (e.type === 'pointercancel') return; if (Math.abs(d) > 80 && dn.classList.contains('on')) return go(d > 0); if (Math.abs(d) < 8 && dy < 8) fl(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  function go(yes) { if (busy) return; busy = true; var c = dk.querySelector('.pl-cd'); A.sound(yes ? 'ok' : 'tick'); an(c, [{translate:'0 0', rotate:'0deg', opacity:1}, {translate:(yes ? 260 : -260) + 'px 20px', rotate:(yes ? 18 : -18) + 'deg', opacity:0}], {duration:260, easing:'ease-in', fill:'forwards'}).finished.then(function () { busy = false; var w = q.shift(); if (!yes) q.splice(Math.min(3, q.length), 0, w); draw(); }); }
  dn.querySelector('.pl-no').onclick = function () { go(false); }; dn.querySelector('.pl-yes').onclick = function () { go(true); }; A.card.querySelector('#plSkip').onclick = A.pass; draw(); return true;
}

/* ---------- читання: сторінка пише себе сама ---------- */
function page() {
  var its = A.tk.items || [], gaps = its.filter(function (x) { return (x.options || []).length; }), g = 0, n = 0; if (!gaps.length) return false;
  var root = frame('page', L('Сторінка, що пише сама', 'Strona, która pisze się sama', 'The page that writes itself'), L('Чорнило зупиняється, коли бракує слова. Підкажи його.', 'Atrament staje, gdy brakuje słowa. Podpowiedz je.', 'The ink stops when a word is missing. Give it the word.'), (A.lf(A.tk, 'title') ? '<h4>' + esc(A.lf(A.tk, 'title')) + '</h4>' : '') + '<div class="pl-pg" aria-live="polite"></div><div class="pl-ink"></div>');
  var pg = root.querySelector('.pl-pg'), qi = document.createElement('i'); qi.className = 'pl-quill'; qi.setAttribute('aria-hidden', 'true'); qi.innerHTML = '<svg viewBox="0 0 60 60"><path d="M4 57 13 41C15 20 32 5 57 3c-1 25-15 41-36 44L6 58z" fill="#fff"/><path d="M4 57C16 38 32 21 57 3M17 37l-3-9M25 29l-3-11M33 22l-1-9M20 40l14 1M28 32l14-1M36 25l12-3" fill="none" stroke="#a9b6dc" stroke-width="1.600"/><path d="M4 57l9-16 5 5z" fill="#5a3420"/></svg>'; root.querySelector('.pl-pg').parentNode.appendChild(qi);
  function pen(el, busy) { var rr = document.createRange(); rr.selectNodeContents(el); rr.collapse(false); var a = rr.getClientRects(); a = a[a.length - 1] || el.getBoundingClientRect(); var z = qi.offsetParent.getBoundingClientRect(); qi.style.transform = 'translate(' + (a.right - z.left - 3) + 'px,' + (a.bottom - z.top - 52) + 'px)'; qi.classList.toggle('wr', busy); }
  var ink = root.querySelector('.pl-ink');
  function write(t) { var s = document.createElement('span'); pg.appendChild(s); if (RM) { s.textContent = t; return Promise.resolve(); } var w = t.split(/(\s+)/), i = 0; return new Promise(function (r) { (function f() { if (!alive(pg)) return; if (i >= w.length) return r(); var sp = document.createElement('span'); sp.className = 'iw'; sp.textContent = w[i++]; s.appendChild(sp); pen(sp, true); setTimeout(f, 34); })(); }); }
  function step(k) {
    if (!alive(root)) return; if (k >= its.length) { ink.remove(); qi.remove(); var ok = n >= Math.ceil(gaps.length * .67); A.done(ok, n + ' / ' + gaps.length); return; }
    var it = its[k], p = plain(it.q).split(/_{3,}/); if (!(it.options || []).length) return write(p.join('') + ' ').then(function () { step(k + 1); });
    write(p[0]).then(function () { if (!alive(root)) return; var b = document.createElement('b'); b.className = 'wait'; b.textContent = '   '; pg.appendChild(b); pen(pg.lastChild.previousSibling || b, false); b.scrollIntoView({block:'center', behavior:'smooth'});
      ink.innerHTML = '<small>' + (g + 1) + ' / ' + gaps.length + '</small>' + it.options.map(function (o, j) { return '<button type="button" data-j="' + j + '">' + esc(o) + '</button>'; }).join('');
      ink.querySelectorAll('button').forEach(function (x) { x.onclick = function () { var ok = +x.dataset.j === +it.answer; ink.querySelectorAll('button').forEach(function (y) { y.disabled = true; }); g++; if (ok) n++; else { hurt(); miss({k:'mc', q:plain(it.q).trim(), options:it.options, answer:it.answer}); x.classList.add('wrong'); }
        A.sound(ok ? 'ok' : 'bad'); b.className = ok ? 'ok' : 'bad'; b.innerHTML = (ok ? '' : '<s>' + esc(it.options[+x.dataset.j]) + '</s> ') + esc(it.options[+it.answer]); an(b, [{opacity:.2}, {opacity:1}], {duration:300}); wait(ok ? 220 : 900).then(function () { ink.querySelectorAll('button').forEach(function (y) { y.style.visibility = 'hidden'; }); return write((p[1] || '') + ' '); }).then(function () { step(k + 1); }); }; }); });
  }
  step(0); return true;
}

/* ---------- лікування і реванш між завданнями ---------- */
function gate(api, cb) {
  A = api; var open = S.miss.filter(function (m) { return !m.w; }), last = api.last;
  if (last ? !open.length : S.h > 0) return cb();
  if (!last && !open.length) { S.h = 5; save(); hud(); return cb(); }
  var set = (last ? open.slice(0, 12) : open.slice(-3)), name = last ? 'rev' : 'heal'; A.replay = true;
  A.card.innerHTML = '<div class="pl pl-' + name + '"></div><div class="tnav"><button type="button" class="skipb" id="plSkip">' + (last ? L('Без реваншу', 'Bez rewanżu', 'Skip the rematch') : L('Пропустити', 'Pomiń', 'Skip')) + '</button><button class="btn btn-red" type="button" id="tnext" hidden>' + (last ? L('До результату', 'Do wyniku', 'See the result') : L('Повернутися в гру', 'Wracam do gry', 'Back to the game')) + '</button></div>'; A.card.setAttribute('data-play', name); A.card.scrollIntoView({block:'start'});
  var root = A.card.querySelector('.pl'), out = false, leave = function () { if (out) return; out = true; S.h = 5; save(); hud(); cb(); };
  A.card.querySelector('#plSkip').onclick = leave;
  run(root, set.map(function (m) { return m.it; }), name).then(function (r) { if (!alive(root) || out) return; var g = 0; r.forEach(function (ok, i) { if (ok) { set[i].w = 1; g++; } }); save();
    var back = last ? A.redeem(S.miss) : 0; S.h = 5; save(); hud();
    log(root, set.map(function (m, i) { return rowOf(m.it, r[i]); }), last ? (back ? L('Відіграно завдань: ', 'Odrobione zadania: ', 'Tasks won back: ') + back : L('Виправлено помилок: ', 'Poprawione błędy: ', 'Mistakes fixed: ') + g + ' / ' + set.length) : SC.heal.big());
    A.card.querySelector('#plSkip').remove(); var b = A.card.querySelector('#tnext'); b.hidden = false; b.onclick = leave; b.focus(); });
}

/* ---------- чорнильні жуки: знайди зіпсоване слово ---------- */
function ink() {
  var its = A.tk.items || [], k = 0, res = []; if (!its.length || its.some(function (i) { return !i.tok || !(i.opts || []).length; })) return false;
  var root = frame('bug', L('Чорнильні жуки', 'Atramentowe żuki', 'Ink beetles'), L('Жуки зіпсували рядки. Торкнись слова з помилкою — або скажи, що рядок цілий.', 'Żuki popsuły tekst. Dotknij błędnego słowa albo powiedz, że wszystko gra.', 'Beetles have spoiled the lines. Tap the wrong word, or say the line is fine.'), '<div class="pl-w"><div class="pl-scr"><span class="pl-n"></span><p class="pl-ln"></p></div><div class="pl-b"><div class="pl-a"></div><div class="pl-fb"></div></div></div>');
  var scr = root.querySelector('.pl-scr'), ln = root.querySelector('.pl-ln'), a = root.querySelector('.pl-a'), fb = root.querySelector('.pl-fb'), fx = MLFX.scene(scr, 'bugs', {over:1});
  function at(el) { var q = el.getBoundingClientRect(), z = fx.st.cv.getBoundingClientRect(); return [q.left - z.left + q.width / 2, q.top - z.top + q.height / 2]; }
  function whole(it) { var t = it.tok.slice(); if (it.bad != null) t.splice(it.bad, it.blen || 1, it.fix); return t.join(' '); }
  function fin(ok, note) { var it = its[k]; res[k] = ok; A.sound(ok ? 'ok' : 'bad'); a.innerHTML = '';
    if (!ok) { hurt(); if (it.bad != null && it.opts.length > 1) { var q = it.tok.slice(); q.splice(it.bad, it.blen || 1, '___'); miss({k:'mc', q:q.join(' '), options:it.opts, answer:it.opts.indexOf(it.fix)}); } } else fx.clear();
    k++; (ok ? wait(850) : new Promise(function (go) { fb.innerHTML = '<p>' + (note ? esc(note) : '') + '<b>' + esc(whole(it)) + '</b></p><button type="button" class="pl-go">' + L('Зрозуміло', 'Rozumiem', 'Got it') + '</button>'; fb.querySelector('button').onclick = go; fb.scrollIntoView({block:'nearest', behavior:'smooth'}); })).then(function () { if (alive(root)) step(); }); }
  function step() { fb.innerHTML = '';
    if (k >= its.length) { var g = res.filter(Boolean).length, win = g >= Math.ceil(its.length * .67); log(root, its.map(function (it, i) { return {ok:res[i], h:'<b>' + esc(whole(it)) + '</b>'}; }), win ? L('Сувій врятовано', 'Zwój uratowany', 'The scroll is saved') : L('Жуки ще повернуться', 'Żuki jeszcze wrócą', 'The beetles will be back')); A.done(win, g + ' / ' + its.length); return; }
    var it = its[k], bl = it.blen || 1; fx.fresh(); root.querySelector('.pl-n').textContent = (k + 1) + ' / ' + its.length; ln.innerHTML = it.tok.map(function (w, j) { return '<button type="button" data-j="' + j + '" style="--n:' + j + '">' + esc(w) + '</button>'; }).join(' '); a.innerHTML = '<button type="button" class="pl-op pl-clean">' + L('Рядок цілий', 'Tu nie ma błędu', 'This line is fine') + '</button>';
    var ws = [].slice.call(ln.children), lock = false, mark = function () { ws.slice(it.bad, it.bad + bl).forEach(function (x) { x.classList.add('was'); }); };
    a.querySelector('.pl-clean').onclick = function () { if (lock) return; lock = true; ws.forEach(function (x) { x.disabled = true; }); if (it.bad == null) { ln.classList.remove('gold'); void ln.offsetWidth; ln.classList.add('gold'); var c = at(ln); fx.zap(c[0], c[1], true); fin(true); } else { mark(); fin(false, ''); } };
    ws.forEach(function (w, j) { w.onclick = function () { if (lock) return; lock = true; ws.forEach(function (x) { x.disabled = true; }); var p = at(w);
      if (it.bad == null || j < it.bad || j >= it.bad + bl) { w.classList.add('miss'); fx.zap(p[0], p[1], false); if (it.bad != null) mark(); return fin(false, it.bad == null ? L('Помилки не було. ', 'Tu nie było błędu. ', 'There was no mistake. ') : ''); }
      A.sound('tick'); fx.zap(p[0], p[1], true); mark(); a.innerHTML = '<div class="pl-ops pl-ops-std">' + shuf(it.opts).map(function (o, n) { return '<button type="button" class="pl-op" style="--n:' + n + '">' + esc(o) + '</button>'; }).join('') + '</div>';
      a.querySelectorAll('.pl-op').forEach(function (b) { b.onclick = function () { var ok = b.textContent === it.fix; a.querySelectorAll('.pl-op').forEach(function (x) { x.disabled = true; if (x.textContent === it.fix) x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); var f = ws[it.bad]; for (var n = 1; n < bl; n++) ws[it.bad + n].remove(); f.textContent = it.fix; f.className = 'new'; var c = at(f); fx.zap(c[0], c[1], ok); wait(500).then(function () { if (alive(root)) fin(ok, ''); }); }; }); }; }); }
  step(); return true;
}
/* ---------- вир спогадів: склади події за порядком ---------- */
function memories() {
  var its = (A.tk.items || []).map(function (t, i) { return {t:t, i:i}; }), ord = [], n = its.length; if (n < 3 || its.some(function (x) { return typeof x.t !== 'string'; })) return false; var mix = shuf(its); if (mix.every(function (x, i) { return x.i === i; })) mix.reverse();
  var root = frame('mem', L('Вир спогадів', 'Wir wspomnień', 'The pool of memories'), L('Торкайся спогадів у тому порядку, як усе сталося.', 'Dotykaj wspomnień w kolejności, w jakiej wszystko się wydarzyło.', 'Tap the memories in the order they happened.'), '<div class="pl-w pl-mm"><div class="pl-ms">' + its.map(function (_, i) { return '<div class="pl-sl"><b>' + (i + 1) + '</b></div>'; }).join('') + '</div><div class="pl-mp">' + mix.map(function (x, j) { return '<button type="button" class="pl-mi" data-i="' + x.i + '" style="--n:' + j + '">' + esc(x.t) + '</button>'; }).join('') + '</div><button type="button" class="pl-go" hidden>' + L('Оживити спогад', 'Ożyw wspomnienie', 'Bring the memory to life') + '</button></div>');
  var sl = root.querySelectorAll('.pl-sl'), pool = root.querySelector('.pl-mp'), go = root.querySelector('.pl-go'), ov = MLFX.scene(root.querySelector('.pl-w'), 'over', {over:1}).st, busy = false;
  function xy(el) { var q = el.getBoundingClientRect(), z = ov.cv.getBoundingClientRect(); return [q.left - z.left + q.width / 2, q.top - z.top + q.height / 2, q.width]; }
  function move(b, to) { var p = b.getBoundingClientRect(); to.appendChild(b); var z = b.getBoundingClientRect(); an(b, [{transform:'translate(' + (p.left - z.left) + 'px,' + (p.top - z.top) + 'px) scale(' + p.width / z.width + ')', borderRadius:'26px'}, {transform:'translate(' + (p.left - z.left) * .3 + 'px,' + ((p.top - z.top) * .3 - 14) + 'px) scale(1.03)', offset:.6}, {transform:'none'}], {duration:460, easing:'cubic-bezier(.3,.8,.3,1)'}).finished.then(function () { if (to.className === 'pl-sl' && alive(root)) { var c = xy(b); ov.ring(c[0], c[1], c[2] * .45, '#8ab4ff', 380, 4); } }); }
  root.querySelectorAll('.pl-mi').forEach(function (b) { b.onclick = function () { if (busy) return; A.sound('tick'); var i = ord.indexOf(b); if (i > -1) { ord[i] = null; move(b, pool); } else { i = ord.indexOf(null); if (i < 0) i = ord.length; ord[i] = b; move(b, sl[i]); } go.hidden = ord.filter(Boolean).length !== n; if (!go.hidden) go.scrollIntoView({block:'nearest', behavior:'smooth'}); }; });
  go.onclick = function () { busy = true; go.hidden = true; var good = 0, o = {k:0}; ov.keep = 1; var c0 = xy(sl[0]), c1 = xy(sl[n - 1]), lx = xy(sl[0])[0] - c0[2] / 2 + 17; ov.draw = function () { ov.light(lx, c0[1] + (c1[1] - c0[1]) * o.k, 54, '#8ab4ff', .8); ov.light(lx, c0[1] + (c1[1] - c0[1]) * o.k, 18, '#ffffff', 1); }; ov.up = function () { ov.p(2, function () { return {x:lx, y:c0[1] + (c1[1] - c0[1]) * o.k, vx:Math.random() * 50 - 25, vy:Math.random() * 50 - 25, l:.3 + Math.random() * .4, r:2 + Math.random() * 3, col:'#8ab4ff'}; }); };
    (function run1(j) { if (!alive(root)) return; if (j >= n) { ov.keep = 0; ov.draw = ov.up = null; var win = good >= Math.ceil(n * .67); if (!win) hurt(); wait(win ? 500 : 900).then(function () { if (!alive(root)) return; log(root, its.map(function (x, i) { return {ok:+ord[i].dataset.i === i, h:'<b>' + (i + 1) + '.</b> ' + esc(x.t)}; }), win ? L('Спогад ожив', 'Wspomnienie ożyło', 'The memory is alive') : L('Спогад розплився', 'Wspomnienie się rozmyło', 'The memory blurred')); A.done(win, good + ' / ' + n); }); return; }
      ov.tw(o, {k:n > 1 ? j / (n - 1) : 0}, j ? 340 : 10, 'io').then(function () { var ok = +ord[j].dataset.i === j, c = xy(sl[j]); if (ok) good++; sl[j].classList.add(ok ? 'ok' : 'bad'); A.sound(ok ? 'ok' : 'bad'); if (ok) { ov.burst(c[0], c[1], 22, 210, ['#8ab4ff', '#fff', '#ffd84a']); } else { ov.smoke(c[0], c[1], 7, '#6b6f96', {sx:60}); an(ord[j], [{transform:'none'}, {transform:'translateX(-7px)'}, {transform:'translateX(7px)'}, {transform:'none'}], {duration:300}); } return wait(170); }).then(function () { run1(j + 1); }); })(0); };
  return true;
}
/* ---------- сцени над завданнями, які лишаються у звичайному вигляді ---------- */
var DR = null;
function dress(api) {
  A = api; DR = null; var c = api.card, tk = api.tk, t = tk.type, nm = {cold:'owl', cliff:'owl', intro:api.cur > 4 ? 'book' : 'letter', choice:'fork', quest:'path', speaking:'voice', final:'desk'}[t];
  if (!nm || c.querySelector('.tlock') || c.getAttribute('data-play') || c.querySelector('.pl-dress')) return;
  var d = document.createElement('div'); d.className = 'pl-st pl-dress pl-d-' + t; c.insertBefore(d, c.firstChild); c.setAttribute('data-dress', t);
  var fx = MLFX.scene(d, nm, {n:(tk.opts || []).length, away:t === 'cliff'}); DR = {t:t, fx:fx, el:d};
  if (t === 'choice') c.addEventListener('click', function f(e) { var b = e.target.closest && e.target.closest('.xch-o'); if (!alive(d)) return c.removeEventListener('click', f); if (b) { c.removeEventListener('click', f); fx.pick(+b.dataset.i); A.sound('ok'); d.scrollIntoView({block:'nearest', behavior:'smooth'}); } });
  if (t === 'quest') c.addEventListener('click', function f(e) { if (!alive(d)) return c.removeEventListener('click', f); var b = e.target.closest && e.target.closest('[data-qi]'); if (b && !b._s) { b._s = 1; var ok = b.classList.contains('right'); A.sound(ok ? 'ok' : 'bad'); if (!ok) hurt(); fx.hit(ok); } else if (e.target.id === 'qgo' && c.querySelector('.qstep')) fx.next(); });
  if (t === 'speaking') { var mb = c.querySelector('#micBtn'); if (mb) new MutationObserver(function () { fx.listen(mb.disabled); }).observe(mb, {attributes:true, attributeFilter:['disabled']}); }
  if (t === 'final') { var ta = c.querySelector('#tfinal'); if (ta) ta.addEventListener('input', function () { fx.ink(ta.value.trim().split(/\s+/).filter(Boolean).length / (+tk.answer || 40)); }); }
}
function onDone(ok) { if (!DR || !alive(DR.el)) return; var f = DR.fx; if (DR.t === 'quest') f.end(ok); else if (f.hit) f.hit(ok); }
function result(card, pct) { var o = card.querySelector('.tres') || card; var d = document.createElement('div'); d.className = 'pl-st pl-dress pl-d-res'; o.insertBefore(d, o.firstChild); MLFX.scene(d, 'fire', {big:pct >= 70}); }

function render(api) {
  A = api; var tk = api.tk, t = tk.type, k; api.card.removeAttribute('data-play');
  if (t === 'match') { var ps = A.pairs(); if (ps.length < 3 || ps.length > 7) return false; var c = 0; for (var i = 0; i < api.cur; i++) if (api.tasks[i].type === 'match') c++; [keys, memory, potion][c % 3](); return true; }
  if (t === 'speed') { if (A.speed().length < 4) return false; wisps(); return true; }
  if (t === 'glossary') return deck();
  if (t === 'fix') return ink();
  if (t === 'montage') return memories();
  if (t === 'reading') return page();
  if (t === 'drill' && (k = drillKind(tk))) { if (k === 'chase') chase(); else drill(k); return true; }
  return false;
}
window.MLPLAY = {on:function (s) { return !!SKINS[s] && !!window.MLFX; }, start:start, render:render, gate:gate, dress:dress, onDone:onDone, result:result, clear:function () { try { localStorage.removeItem(key()); } catch (e) {} if (A && A.hud) A.hud.innerHTML = ''; }};
})();
