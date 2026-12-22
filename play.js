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

/* ---------- малюнки ---------- */
var EYES = function (x1, x2, y, r) { return '<g class="pl-eyes"><circle cx="' + x1 + '" cy="' + y + '" r="' + r + '"/><circle cx="' + x2 + '" cy="' + y + '" r="' + r + '"/></g>'; };
var FOE = {
  shadow: '<path class="b" d="M60 8C36 10 28 34 30 54 18 70 12 104 8 136c10-8 16-6 22 0 8-8 14-6 20 0 7-8 13-8 20 0 6-6 12-8 20 0 6-6 12-8 22 0-4-32-10-66-22-82 2-20-6-44-30-46z"/><path class="d" d="M60 22c-15 2-20 17-19 31 6 9 32 9 38 0 1-14-4-29-19-31z"/>' + EYES(52, 68, 43, 3.6),
  chest: '<path class="b" d="M14 58c0-24 12-34 46-34s46 10 46 34l-6 8H20z"/><path class="d" d="M20 66h80l-4 22H24z"/><path class="t" d="M22 66l6 11 6-11 7 11 6-11 7 11 6-11 7 11 6-11 7 11 6-11 6 11 6-11z"/><path class="t" d="M26 90l5-9 6 9 6-9 7 9 6-9 7 9 6-9 7 9 6-9 7 9 5-9z"/><path class="b" d="M18 90h84l-4 40H22z"/><path class="g" d="M52 96h16v16H52zM14 54h92v5H14zM20 118h80v5H20z"/>' + EYES(44, 76, 42, 5),
  ghost: '<path class="b" d="M60 10c-26 0-36 22-35 46 1 30-4 52-15 74 12 0 17-10 24-10s9 12 18 12 10-12 18-12 12 11 22 10c8-1 6-10 16-8-14-22-14-42-13-66 1-26-9-46-35-46z"/><ellipse class="d" cx="60" cy="64" rx="8" ry="11"/><path class="g" d="M34 82c8 7 44 7 52 0l3 8c-12 8-46 8-58 0z"/>' + EYES(48, 72, 42, 4.6),
  troll: '<path class="g" d="M98 20c10-4 18 4 16 14L98 96l-10-4z"/><path class="b" d="M60 12c-12 0-18 8-18 18C20 34 8 54 10 80c1 16 4 18 10 18 3 16 4 28 2 38h28l4-22h12l4 22h28c-2-10-1-24 2-38 8 2 12-6 10-18-3-24-12-42-32-50 0-10-6-18-18-18z"/><path class="d" d="M50 38c6 5 14 5 20 0l-3 7H53z"/><path class="t" d="M54 41l2-6 3 6zM62 41l3-6 2 6z"/><path class="b2" d="M34 64c6 8 6 22 0 32M86 64c-6 8-6 22 0 32"/>' + EYES(53, 67, 27, 3.2),
  spider: '<g class="l"><path d="M44 74C26 60 18 50 6 60M42 84C22 78 14 78 2 92M44 94C26 98 18 108 10 126M50 102c-10 12-14 20-14 34M76 74c18-14 26-24 38-14M78 84c20-6 28-6 40 8M76 94c18 4 26 14 34 32M70 102c10 12 14 20 14 34"/></g><ellipse class="b" cx="60" cy="58" rx="30" ry="32"/><ellipse class="b" cx="60" cy="92" rx="21" ry="18"/><path class="g" d="M60 34l7 13-7 13-7-13z"/><path class="t" d="M52 106l3 12 4-10zM68 106l-3 12-4-10z"/>' + EYES(51, 69, 92, 4.4) + EYES(57, 63, 84, 2),
  knight: '<path class="b" d="M30 118c0-28 26-34 24-54-8 8-18 10-28 16-8-4-12-12-10-18 8-14 14-34 30-44l4-12 10 10c26 4 38 28 36 58-1 16-4 30-4 44z"/><path class="b" d="M20 116h80l6 20H14z"/><path class="d" d="M62 20c18 10 24 30 22 56M24 62l6-2"/><path class="g" d="M20 116h80v5H20z"/><path class="b2" d="M58 34l8 12-6 8 10 14"/>' + EYES(44, 44, 42, 4.4)
};
function foeSvg(k) { return '<svg class="pl-foe pl-foe-' + k + '" viewBox="0 0 120 140" aria-hidden="true">' + FOE[k] + '</svg>'; }
var HERO = '<svg class="pl-hero" viewBox="0 0 90 120" aria-hidden="true"><path class="c" d="M44 40c-18 4-28 34-32 78h64C72 78 64 44 44 40z"/><path class="s" d="M26 50c10 9 28 9 36 0l3 9c-12 9-30 9-42 0z"/><path class="s2" d="M52 58l9 28 9-4-9-26z"/><circle class="f" cx="44" cy="38" r="12"/><path class="h" d="M44 2C40 14 34 24 27 30c-7 1-13 3-13 6 0 5 13 8 30 8s30-3 30-8c0-3-6-5-13-6C54 24 50 12 56 6z"/><path class="w" d="M64 74l22-26"/></svg>';
var KEY = '<svg class="pl-key" viewBox="0 0 92 44" aria-hidden="true"><path class="wg" d="M34 20C28 6 14 2 2 6c6 3 8 6 10 9-4 0-7 1-9 4 9 0 14 6 31 3z"/><path class="wg r" d="M34 24c-6 14-18 18-30 14 6-3 8-6 10-9-4 0-7-1-9-4 9 0 13-4 29-1z"/><path class="k" fill-rule="evenodd" d="M44 12a10 10 0 0 1 9.600 7H86v10h-6v-4h-5v6h-6v-6H53.600A10 10 0 1 1 44 12zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>';
var LOCK = '<svg class="pl-lock" viewBox="0 0 40 50" aria-hidden="true"><path class="sh" d="M11 24V14a9 9 0 0 1 18 0v10"/><rect class="bd" x="5" y="22" width="30" height="25" rx="4"/><path class="kh" d="M20 30a3.500 3.500 0 0 1 1.800 6.500L23 42h-6l1.200-5.500A3.500 3.500 0 0 1 20 30z"/></svg>';
var BOTTLE = '<svg class="pl-btl" viewBox="0 0 40 56" aria-hidden="true"><path class="lq" d="M9 34h22l3 10c1 5-2 8-6 8H12c-4 0-7-3-6-8z"/><path class="gl" d="M15 6h10M16 6v13L6 43c-2 6 1 10 6 10h16c5 0 8-4 6-10L24 19V6"/><path class="ck" d="M15 1h10v7H15z"/></svg>';
var CAULD = '<svg class="pl-cld" viewBox="0 0 200 130" aria-hidden="true"><ellipse class="lq" cx="100" cy="34" rx="74" ry="15"/><path class="b" d="M18 34c0 10 37 17 82 17s82-7 82-17c8 0 10 5 6 12-2 46-34 72-88 72S14 92 12 46c-4-7-2-12 6-12z"/><path class="b" d="M44 108l-12 18h14l12-13zM156 108l12 18h-14l-12-13z"/><path class="hl" d="M30 62c4 20 14 32 28 39"/></svg>';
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
function hurt() { if (A.replay) return; if (S.h > 0) { S.h--; var i = A.hud && A.hud.querySelectorAll('.pl-hearts i')[S.h]; if (i) { i.classList.remove('on'); an(i, [{transform:'scale(1.7) rotate(-14deg)'}, {transform:'scale(1)'}], {duration:420, easing:'ease-out'}); } } save(); }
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
  return '<span class="pl-por"><svg viewBox="0 0 52 60" aria-hidden="true"><path class="cl" d="M4 60c0-14 10-20 22-20s22 6 22 20z"/><ellipse class="fc" cx="26" cy="27" rx="10" ry="12"/><path class="hr" d="' + hair + '"/>' + extra + '<path class="ey" d="M20.500 26h3M28.500 26h3"/></svg></span>';
}

/* ---------- сцени, що реагують на відповіді ---------- */
var SC = {
  duel: {look:'std', t:function () { return L('Дуель', 'Pojedynek', 'Duel'); }, s:function () { return L('Правильне слово — твоє закляття. Помилка — удар у відповідь.', 'Dobre słowo to twoje zaklęcie. Błąd to cios od rywala.', 'The right word is your spell. A mistake is a counter-attack.'); },
    html:function (n) { return '<div class="pl-st pl-night">' + HERO + foeSvg(foe().k) + '<div class="pl-hp"><span>' + esc(foeName()) + '</span><div>' + '<i></i>'.repeat(n) + '</div></div><b class="pl-dmg"></b></div>'; },
    hit:function (st, ok, k, n, c) {
      var h = st.querySelector('.pl-hero'), f = st.querySelector('.pl-foe'), W = st.clientWidth, x = ok ? W * .24 : W * .74, dx = ok ? W * .48 : -W * .5, b = document.createElement('i'); b.className = 'pl-bolt ' + (ok ? 'me' : 'foe') + (ok && c >= 3 ? ' big' : ''); b.style.left = x + 'px'; st.appendChild(b);
      an(ok ? h : f, [{transform:'none'}, {transform:'translateX(' + (ok ? 12 : -14) + 'px) rotate(' + (ok ? 5 : -5) + 'deg)'}, {transform:'none'}], {duration:380});
      return an(b, [{transform:'translate(0,0) scale(.4)', opacity:0}, {transform:'translate(' + dx * .15 + 'px,-14px) scale(1)', opacity:1, offset:.2}, {transform:'translate(' + dx + 'px,0) scale(1.1)', opacity:1}], {duration:360, easing:'cubic-bezier(.5,0,.9,.6)'}).finished.then(function () {
        b.classList.add('boom'); setTimeout(function () { b.remove(); }, 380);
        an(ok ? f : h, [{transform:'none', filter:'none'}, {transform:'translateX(' + (ok ? 16 : -12) + 'px) rotate(' + (ok ? 7 : -7) + 'deg)', filter:'brightness(3)'}, {transform:'translateX(' + (ok ? -5 : 4) + 'px)', filter:'none'}, {transform:'none'}], {duration:440});
        if (ok) { var ps = st.querySelectorAll('.pl-hp i:not(.lost)'); if (ps.length) ps[ps.length - 1].classList.add('lost'); }
        var d = st.querySelector('.pl-dmg'); d.textContent = ok ? (c >= 3 ? L('Серія ×', 'Seria ×', 'Streak ×') + c : '') : '−♥'; d.className = 'pl-dmg ' + (ok ? 'r' : 'l'); an(d, [{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none', offset:.3}, {opacity:0, transform:'translateY(-20px)'}], {duration:900, fill:'forwards'});
      });
    },
    end:function (st, win) { return an(st.querySelector(win ? '.pl-foe' : '.pl-hero'), [{transform:'none', opacity:1}, {transform:'translateY(40px) rotate(' + (win ? 24 : -24) + 'deg)', opacity:0}], {duration:700, easing:'ease-in', fill:'forwards'}).finished; },
    big:function (win) { return win ? foeName() + ': ' + L('переможено', 'pokonany!', 'defeated') : L('Суперник вистояв. Чекай на реванш', 'Rywal się obronił. Czeka cię rewanż', 'Your rival held out. A rematch awaits'); }},

  lift: {look:'std', t:function () { return L('Левітація', 'Lewitacja', 'Levitation'); }, s:function () { return L('Піднімай слова по черзі, щоб вийшла репліка. Перо злітає з кожною вдалою.', 'Unoś słowa po kolei, aż powstanie kwestia. Z każdą udaną pióro leci wyżej.', 'Raise the words in order to build the line. The feather climbs with every good one.'); },
    html:function (n) { return '<div class="pl-st pl-tower" style="--n:' + n + '"><div class="pl-marks">' + '<i></i>'.repeat(n) + '</div><svg class="pl-fth" viewBox="0 0 60 60" aria-hidden="true"><path class="q" d="M52 6C30 6 12 20 12 42l4 3c22 0 34-16 36-39z"/><path class="v" d="M44 14C30 24 18 36 8 54M34 22l-2-9M27 29l-3-9M22 35l-6-5M31 26l10 1M24 33l10 2"/></svg>' + HERO + '</div>'; },
    hit:function (st, ok, k, n) { var f = st.querySelector('.pl-fth'); st._g = (st._g || 0) + (ok ? 1 : 0); if (ok) st.querySelectorAll('.pl-marks i')[n - st._g].classList.add('on'); f.style.setProperty('--up', st._g / n); return ok ? wait(520) : an(f, [{rotate:'0deg'}, {rotate:'-22deg'}, {rotate:'18deg'}, {rotate:'0deg'}], {duration:500}).finished; },
    end:function (st, win) { return win ? an(st.querySelector('.pl-fth'), [{opacity:1}, {translate:'0 -120px', opacity:0}], {duration:600, fill:'forwards'}).finished : wait(100); },
    big:function (win) { return win ? L('Перо під самою стелею', 'Pióro pod samym sufitem', 'The feather touched the ceiling') : L('Перо впало. Спробуємо ще', 'Pióro spadło. Spróbujemy jeszcze raz', 'The feather fell. We will try again'); }},

  torch: {look:'std', t:function () { return L('Темний коридор', 'Ciemny korytarz', 'The dark corridor'); }, s:function () { return L('Склади слово з літер — і спалахне смолоскип.', 'Ułóż słowo z liter, a zapłonie pochodnia.', 'Spell the word from letters and a torch lights up.'); },
    html:function (n) { return '<div class="pl-st pl-hall">' + Array.from({length:n}, function () { return '<span class="pl-tor"><i></i></span>'; }).join('') + '</div>'; },
    hit:function (st, ok, k) { st.querySelectorAll('.pl-tor')[k].classList.add(ok ? 'on' : 'out'); st._g = (st._g || 0) + (ok ? 1 : 0); st.style.setProperty('--lit', st._g / st.children.length); return wait(480); },
    end:function () { return wait(250); }, big:function (win) { return win ? L('У коридорі світло, можна йти', 'W korytarzu jasno, można iść', 'The corridor is lit, go ahead') : L('Ще темнувато…', 'Wciąż ciemnawo…', 'Still a bit dark…'); }},

  rings: {look:'rings', t:function () { return L('Три кільця', 'Trzy obręcze', 'Three hoops'); }, s:function () { return L('Кидай м’яч у кільце з правильною формою.', 'Rzucaj piłkę w obręcz z poprawną formą.', 'Throw the ball through the hoop with the correct form.'); },
    html:function () { return '<div class="pl-score"><span>' + L('Ти', 'Ty', 'You') + ' <b>0</b></span><span><b>0</b> ' + L('Воротар', 'Obrońca', 'Keeper') + '</span></div>'; },
    hit:function (st, ok, k, n, c, r, root) {
      var b = r.el, ring = b.querySelector('.pl-ring').getBoundingClientRect(), R = root.getBoundingClientRect(), ball = document.createElement('i'); ball.className = 'pl-ball'; root.appendChild(ball);
      var x0 = R.width / 2, y0 = R.height - 10, x1 = ring.left - R.left + ring.width / 2, y1 = ring.top - R.top + ring.height / 2;
      return an(ball, [{transform:'translate(' + x0 + 'px,' + y0 + 'px) scale(1.5)'}, {transform:'translate(' + (x0 + x1) / 2 + 'px,' + (y1 - 26) + 'px) scale(1.1)', offset:.6}, {transform:'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)'}], {duration:460, easing:'ease-out', fill:'forwards'}).finished.then(function () {
        var s = st.querySelectorAll('b')[ok ? 0 : 1]; s.textContent = +s.textContent + 10; an(s, [{transform:'scale(1.6)'}, {transform:'none'}], {duration:320});
        return an(ball, ok ? [{opacity:1, transform:'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)'}, {opacity:0, transform:'translate(' + x1 + 'px,' + y1 + 'px) scale(.15)'}] : [{opacity:1, transform:'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)'}, {opacity:0, transform:'translate(' + (x1 + 60) + 'px,' + (y0 + 20) + 'px) scale(1.2)'}], {duration:300, fill:'forwards'}).finished.then(function () { ball.remove(); });
      });
    }, end:function () { return wait(150); }, big:function (win, g, n) { return (win ? L('Матч твій', 'Mecz wygrany', 'You win the match') : L('Програш по очках', 'Przegrana na punkty', 'Lost on points')) + ': ' + g * 10 + ' : ' + (n - g) * 10; }},

  door: {look:'std', t:function () { return L('Замкнені двері', 'Zamknięte drzwi', 'The locked door'); }, s:function () { return L('Кожна правильна відповідь за текстом знімає замок.', 'Każda dobra odpowiedź do tekstu zdejmuje jedną kłódkę.', 'Every right answer about the text removes a lock.'); },
    html:function (n) { return '<div class="pl-st pl-gate"><div class="pl-dr"><i></i><i></i></div><div class="pl-lks">' + LOCK.repeat(n) + '</div></div>'; },
    hit:function (st, ok, k) { var l = st.querySelectorAll('.pl-lock')[k]; if (!ok) { l.classList.add('jam'); return an(l, [{transform:'none'}, {transform:'translateX(-5px)'}, {transform:'translateX(5px)'}, {transform:'none'}], {duration:320}).finished; } l.classList.add('open'); return an(l, [{transform:'none', opacity:1}, {transform:'translateY(-8px) rotate(-10deg)', opacity:1, offset:.35}, {transform:'translateY(110px) rotate(50deg)', opacity:0}], {duration:640, easing:'ease-in', fill:'forwards'}).finished; },
    end:function (st, win) { if (win) st.classList.add('opened'); return wait(win ? 800 : 100); }, big:function (win) { return win ? L('Двері відчинено', 'Drzwi otwarte', 'The door is open') : L('Кілька замків заїло', 'Kilka kłódek się zacięło', 'Some locks are jammed'); }},

  portraits: {look:'portraits', t:function () { return L('Балакучі портрети', 'Gadające portrety', 'Talking portraits'); }, s:function () { return A.lf(A.tk, 'ins') || ''; },
    html:function (n) { return '<div class="pl-dots">' + '<i></i>'.repeat(n) + '</div>'; },
    hit:function (st, ok, k) { st.children[k].className = ok ? 'on' : 'bad'; return wait(300); }, end:function () { return wait(100); },
    big:function (win) { return win ? L('Портрети шепочуться: «Оце слух!»', 'Portrety szepczą: „Co za słuch!”', 'The portraits whisper: “What an ear!”') : L('Портрети позіхають', 'Portrety ziewają', 'The portraits are yawning'); }},

  stairs: {look:'std', t:function () { return L('Рухомі сходи', 'Ruchome schody', 'Moving stairs'); }, s:function () { return L('Кожне речення — ще одна сходинка. Дійди до дверей.', 'Każde zdanie to kolejny stopień. Dojdź do drzwi.', 'Every sentence is one more step. Reach the door.'); },
    html:function (n) { return '<div class="pl-st pl-strs" style="--n:' + n + '">' + Array.from({length:n}, function (_, i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '<span class="pl-exit"></span>' + HERO + '</div>'; },
    hit:function (st, ok, k, n) { var s = st.querySelectorAll(':scope>i')[k]; s.classList.add(ok ? 'on' : 'brk'); st.querySelector('.pl-hero').style.setProperty('--at', k + 1); return wait(560); }, end:function () { return wait(200); },
    big:function (win) { return win ? L('Ти нагорі', 'Jesteś na górze', 'You made it to the top') : L('Сходи повернули не туди', 'Schody skręciły nie tam', 'The stairs turned the wrong way'); }},

  heal: {look:'std', t:function () { return L('Лікарняне крило', 'Skrzydło szpitalne', 'The hospital wing'); }, s:function () { return L('Серця скінчились. Три правильні відповіді на свої помилки — і ти знову в грі.', 'Serca się skończyły. Trzy dobre odpowiedzi na własne błędy i wracasz do gry.', 'You are out of hearts. Fix your own mistakes and you are back in the game.'); },
    html:function (n) { return '<div class="pl-st pl-ward"><div class="pl-hs">' + ('<i>' + HEART + '</i>').repeat(n) + '</div></div>'; },
    hit:function (st, ok, k) { st.querySelectorAll('.pl-hs i')[k].className = ok ? 'on' : 'no'; return wait(420); }, end:function () { return wait(150); }, big:function () { return L('Серця відновлено', 'Serca wróciły', 'Hearts restored'); }}
};
SC.rev = Object.assign({}, SC.duel, {t:function () { return L('Реванш', 'Rewanż', 'Rematch'); }, s:function () { return L('Тут зібрані всі твої помилки. Відіграєш усі з одного завдання — завдання зарахується.', 'Tu są wszystkie twoje błędy. Odrobisz wszystkie z jednego zadania, a zadanie się zaliczy.', 'All your mistakes are here. Fix every one from a task and that task counts as passed.'); }});

/* послідовність пунктів у сцені; повертає масив true/false */
function run(root, items, name, o) {
  var sc = SC[name], res = [], combo = 0, n = items.length; o = o || {};
  root.innerHTML = '<div class="pl-t"><h3>' + sc.t() + '</h3>' + (name === 'portraits' || once(name, 1) ? '<p>' + esc(sc.s()) + '</p>' : '') + '</div><div class="pl-w">' + sc.html(n) + '<div class="pl-b"><div class="pl-qw" aria-live="polite"></div><div class="pl-a"></div><div class="pl-fb"></div></div></div>';
  var st = root.querySelector('.pl-w').firstElementChild, qw = root.querySelector('.pl-qw'), a = root.querySelector('.pl-a'), fb = root.querySelector('.pl-fb');
  function step(k) {
    if (k >= n) { var g = res.filter(Boolean).length, win = g / n >= .7; return Promise.resolve(sc.end(st, win)).then(function () { return res; }); }
    var it = items[k]; fb.innerHTML = ''; a._key = null;
    qw.innerHTML = '<span class="pl-n">' + (k + 1) + ' / ' + n + (A.lf(it, 'tag') ? ' · ' + esc(A.lf(it, 'tag')) : '') + '</span>' + qBlock(it); an(qw, [{opacity:0, transform:'translateX(18px)'}, {opacity:1, transform:'none'}], {duration:240, easing:'ease-out'});
    return ask(a, it, sc.look).then(function (r) {
      res[k] = r.ok; combo = r.ok ? combo + 1 : 0; A.sound(r.ok ? 'ok' : 'bad');
      if (!r.ok) { hurt(); miss(forRev(it)); }
      return Promise.resolve(sc.hit(st, r.ok, k, n, combo, r, root.querySelector('.pl-w'))).then(function () {
        if (!alive(root)) return new Promise(function () {});
        if (r.ok) return wait(420);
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
    '<div class="pl-w"><div class="pl-st pl-wood">' + HERO + '<span class="pl-run">' + foeSvg(foe().k) + '</span></div><div class="pl-b"><div class="pl-qw"></div><div class="pl-a"><button type="button" class="pl-go">' + L('Чарівну паличку напоготів!', 'Różdżka w pogotowiu!', 'Wand at the ready!') + '</button></div><div class="pl-fb"></div></div></div>');
  var st = root.querySelector('.pl-st'), f = root.querySelector('.pl-run'), qw = root.querySelector('.pl-qw'), a = root.querySelector('.pl-a'), fb = root.querySelector('.pl-fb');
  function put() { f.style.transform = 'translate3d(' + (-pos * (st.clientWidth * .68)) + 'px,' + Math.abs(Math.sin(pos * 40)) * -5 + 'px,0) scale(' + (.8 + pos * .35) + ')'; st.style.setProperty('--dz', pos); }
  function tick(t) { if (!alive(st)) return; if (on && !busy && !document.hidden) { pos += Math.min(.05, (t - last) / 1000) * SP; if (pos >= 1) { pos = 1; if (a._end) a._end(false, null); } put(); } last = t; requestAnimationFrame(tick); }
  function push(to) { var p0 = pos, t0 = null; return new Promise(function (r) { requestAnimationFrame(function s(t) { t0 = t0 || t; var q = Math.min(1, (t - t0) / 380); pos = p0 + (to - p0) * (1 - Math.pow(1 - q, 3)); put(); q < 1 && alive(st) ? requestAnimationFrame(s) : r(); }); }); }
  function step() {
    if (k >= its.length) { on = false; var g = res.filter(Boolean).length, win = g / its.length >= .7; (win ? SC.duel.end({querySelector:function () { return f; }}, true) : wait(200)).then(function () { log(root, its.map(function (it, i) { return rowOf(it, res[i]); }), win ? L('Відбився!', 'Udało się!', 'You held it off!') : L('Ледве втік', 'Ledwo uciekasz', 'A narrow escape')); A.done(win, g + ' / ' + its.length); }); return; }
    var it = its[k]; fb.innerHTML = ''; qw.innerHTML = '<span class="pl-n">' + (k + 1) + ' / ' + its.length + '</span>' + qBlock(it); busy = false;
    ask(a, it, 'std').then(function (r) { busy = true; res[k] = r.ok; A.sound(r.ok ? 'ok' : 'bad'); if (!r.ok) { hurt(); miss(forRev(it)); if (!r.el) { var x = a.querySelector('[data-i="' + (+it.answer) + '"]'); if (x) x.classList.add('right'); } }
      if (r.ok) { var b = document.createElement('i'); b.className = 'pl-bolt me'; b.style.left = '22%'; st.appendChild(b); an(b, [{transform:'translateX(0) scale(.5)'}, {transform:'translateX(' + st.clientWidth * (.55 - pos * .5) + 'px) scale(1.1)'}], {duration:240}).finished.then(function () { b.remove(); }); }
      k++; (r.ok ? wait(200).then(function () { return push(Math.max(0, pos - .42)); }) : push(Math.min(1, pos + .12)).then(function () { return wait(900); }).then(function () { return push(Math.min(pos, .45)); })).then(function () { return wait(200); }).then(function () { if (alive(st)) step(); }); });
  }
  root.querySelector('.pl-go').onclick = function () { on = !RM; step(); }; requestAnimationFrame(tick); put();
}

/* ---------- пари слів: ключі, картки, зілля ---------- */
function pairMiss(p, ps) { var o = shuf(ps.filter(function (x) { return x !== p; })).slice(0, 2).map(function (x) { return x.r; }), i = Math.floor(Math.random() * 3); o.splice(i, 0, p.r); miss({k:'mc', q:'«' + p.l + '» = ?', options:o, answer:i}); }
function pairEnd(root, ps, bad, big, okk) { log(root, ps.map(function (p) { return {ok:bad.indexOf(p) < 0, h:'<b>' + esc(p.l) + '</b> ' + esc(p.r)}; }), big); A.done(okk, okk ? L('Чудово!', 'Świetnie!', 'Great!') : L('Помилок: ', 'Błędy: ', 'Mistakes: ') + bad.length); }
function floaters(sky, els, sp) { /* кожен елемент має свою доріжку, тож вони не перекриваються */
  var t0 = performance.now(), seeds = els.map(function (_, i) { return {p:Math.random() * 6.28, v:(.5 + Math.random() * .4) * sp * (i % 2 ? 1 : -1)}; });
  function place(t) { var W = sky.clientWidth, H = sky.clientHeight, lane = H / els.length; els.forEach(function (e, i) { if (e._stop) return; var s = seeds[i], m = Math.max(0, W - e.offsetWidth - 8), ph = s.p + (t - t0) / 1000 * s.v; e.style.transform = 'translate3d(' + (4 + (Math.sin(ph) * .5 + .5) * m) + 'px,' + (lane * i + (lane - e.offsetHeight) / 2 + Math.sin(ph * 3) * 5) + 'px,0)'; e.classList.toggle('flip', Math.cos(ph) * s.v < 0); }); }
  (function loop(t) { if (!alive(sky)) return; place(t || performance.now()); if (!RM) requestAnimationFrame(loop); })();
}
function keys() {
  var ps = A.pairs(), queue = shuf(ps), bad = [], cur = 0;
  var root = frame('keys', L('Летючі ключі', 'Latające klucze', 'Flying keys'), L('Злови ключ, що підходить до замка.', 'Złap klucz, który pasuje do zamka.', 'Catch the key that fits the lock.'),
    '<div class="pl-sky">' + shuf(ps).map(function (p) { return '<button type="button" class="pl-fk" data-i="' + p.i + '">' + KEY + '<span>' + esc(p.l) + '</span></button>'; }).join('') + '</div><div class="pl-keyhole">' + LOCK + '<div aria-live="polite"><small></small><b></b></div></div>');
  var kh = root.querySelector('.pl-keyhole'), els = [].slice.call(root.querySelectorAll('.pl-fk'));
  function show() { kh.querySelector('small').textContent = L('Замок ', 'Zamek ', 'Lock ') + (cur + 1) + ' / ' + ps.length; kh.querySelector('b').textContent = queue[cur].r; an(kh.querySelector('div'), [{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none'}], {duration:240}); }
  els.forEach(function (e) { e.onclick = function () { if (kh._b) return; var p = queue[cur];
    if (+e.dataset.i !== p.i) { A.sound('bad'); if (bad.indexOf(p) < 0) { bad.push(p); pairMiss(p, ps); } hurt(); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); an(kh, [{transform:'none'}, {transform:'translateX(-6px)'}, {transform:'translateX(6px)'}, {transform:'none'}], {duration:280}); return; }
    kh._b = 1; e._stop = 1; e.disabled = true; A.sound('ok'); var a = e.getBoundingClientRect(), z = kh.querySelector('svg').getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(e).transform);
    an(e, [{transform:'translate(' + m.e + 'px,' + m.f + 'px)', opacity:1}, {transform:'translate(' + (m.e + z.left - a.left - 20) + 'px,' + (m.f + z.top - a.top) + 'px) scale(.5)', opacity:0}], {duration:460, easing:'cubic-bezier(.4,0,.6,1)', fill:'forwards'}).finished.then(function () {
      e.style.visibility = 'hidden'; kh.classList.add('ok'); return wait(420); }).then(function () { if (!alive(root)) return; kh.classList.remove('ok'); kh._b = 0; cur++; if (cur < ps.length) show(); else pairEnd(root, ps, bad, L('Усі замки відчинено', 'Wszystkie zamki otwarte', 'Every lock is open'), bad.length <= 1); });
  }; });
  show(); floaters(root.querySelector('.pl-sky'), els, .9);
}
function memory() {
  var ps = A.pairs(), sel = [], left = ps.length, bad = 0, lock = true;
  var c = function (p, s) { return '<button type="button" class="pl-mc" data-i="' + p.i + '" data-s="' + s + '" aria-label="' + esc(L('Картка', 'Karta', 'Card')) + '"><span class="f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/></svg></span><span class="k">' + esc(s ? p.r : p.l) + '</span></button>'; };
  var L1 = shuf(ps), R1 = shuf(ps), h = ''; ps.forEach(function (_, i) { h += c(L1[i], 0) + c(R1[i], 1); });
  var root = frame('memo', L('Чарівні картки', 'Magiczne karty', 'Magic cards'), L('Запам’ятай, де що лежить: ліворуч слова, праворуч переклад. Потім відкривай пари.', 'Zapamiętaj, co gdzie leży: po lewej słowa, po prawej tłumaczenia. Potem odkrywaj pary.', 'Remember what is where: words on the left, translations on the right. Then find the pairs.'), '<div class="pl-mgrid">' + h + '</div>');
  var cs = root.querySelectorAll('.pl-mc'); cs.forEach(function (x) { x.classList.add('up'); });
  setTimeout(function () { cs.forEach(function (x, i) { setTimeout(function () { x.classList.remove('up'); }, i * 40); }); lock = false; }, 4200);
  cs.forEach(function (b) { b.onclick = function () { if (lock || b.classList.contains('up')) return; if (sel.length && sel[0].dataset.s === b.dataset.s) { sel[0].classList.remove('up'); sel = []; } b.classList.add('up'); A.sound('tick'); sel.push(b); if (sel.length < 2) return; lock = true;
    var ok = sel[0].dataset.i === sel[1].dataset.i; setTimeout(function () { if (!alive(root)) return; if (ok) { A.sound('ok'); sel.forEach(function (x) { x.classList.add('won'); }); left--; } else { bad++; sel.forEach(function (x) { x.classList.remove('up'); }); } sel = []; lock = false;
      if (!left) wait(500).then(function () { pairEnd(root, ps, [], L('Усі пари знайдено', 'Wszystkie pary znalezione', 'All pairs found') + (bad ? '' : ' ' + L('з першого разу', 'za pierwszym razem', 'first time')), true); }); }, ok ? 380 : 950); }; });
}
function potion() {
  var ps = A.pairs(), queue = shuf(ps), bad = [], cur = 0, COL = ['#7fe0b0', '#f5a9b8', '#b9cdfb', '#ffd84a', '#ff9d6b', '#c9a3ff'];
  var root = frame('pot', L('Зілля', 'Eliksir', 'The potion'), L('Кидай у казан інгредієнти за рецептом: торкнись пляшечки або перетягни її.', 'Wrzucaj składniki według przepisu: dotknij buteleczki albo ją przeciągnij.', 'Follow the recipe: tap a bottle or drag it into the cauldron.'),
    '<div class="pl-w"><div class="pl-st pl-lab"><p class="pl-rec" aria-live="polite"><small></small><b></b></p><div class="pl-cw"><span class="pl-bub">' + '<i></i>'.repeat(7) + '</span>' + CAULD + '</div></div><div class="pl-shelf">' + shuf(ps).map(function (p, n) { return '<button type="button" class="pl-ing" data-i="' + p.i + '" style="--c:' + COL[n % 6] + '">' + BOTTLE + '<span>' + esc(p.l) + '</span></button>'; }).join('') + '</div></div>');
  var rec = root.querySelector('.pl-rec'), cw = root.querySelector('.pl-cw');
  function show() { rec.querySelector('small').textContent = L('Рецепт, крок ', 'Przepis, krok ', 'Recipe, step ') + (cur + 1) + ' / ' + ps.length; rec.querySelector('b').textContent = queue[cur].r; an(rec, [{opacity:0, transform:'translateY(-8px)'}, {opacity:1, transform:'none'}], {duration:260}); }
  function drop(b, dx, dy) {
    if (cw._b) return; cw._b = 1; var p = queue[cur], ok = +b.dataset.i === p.i, svg = b.querySelector('svg'), a = svg.getBoundingClientRect(), z = cw.getBoundingClientRect(), tx = z.left + z.width / 2 - a.left - a.width / 2 + (dx || 0), ty = z.top + z.height * .2 - a.top - a.height / 2 + (dy || 0);
    b.style.zIndex = 5; an(svg, [{transform:'translate(' + (dx || 0) + 'px,' + (dy || 0) + 'px)'}, {transform:'translate(' + tx * .9 + 'px,' + (ty - 40) + 'px) rotate(130deg)', offset:.7}, {transform:'translate(' + tx + 'px,' + ty + 'px) rotate(170deg) scale(.7)'}], {duration:dx == null ? 480 : 260, easing:'ease-out'}).finished.then(function () {
      b.style.zIndex = ''; if (!alive(root)) return; A.sound(ok ? 'ok' : 'bad');
      if (ok) { b.classList.add('used'); b.disabled = true; cw.style.setProperty('--lq', b.style.getPropertyValue('--c')); cw.classList.remove('puff'); cw.classList.add('boil'); setTimeout(function () { cw.classList.remove('boil'); }, 900); an(cw, [{transform:'none'}, {transform:'scale(1.04,.96)'}, {transform:'none'}], {duration:300}); cur++; }
      else { if (bad.indexOf(p) < 0) { bad.push(p); pairMiss(p, ps); } hurt(); cw.classList.remove('puff'); void cw.offsetWidth; cw.classList.add('puff'); an(cw, [{transform:'none'}, {transform:'rotate(-3deg)'}, {transform:'rotate(3deg)'}, {transform:'none'}], {duration:360}); }
      return wait(ok ? 520 : 420).then(function () { cw._b = 0; if (!ok || !alive(root)) return; if (cur < ps.length) show(); else pairEnd(root, ps, bad, bad.length <= 1 ? L('Зілля вдалося', 'Eliksir gotowy', 'A perfect potion') : L('Зілля вийшло… цікавим', 'Eliksir wyszedł… ciekawy', 'The potion turned out… interesting'), bad.length <= 1); });
    });
  }
  root.querySelectorAll('.pl-ing').forEach(function (b) { var s = null, sv = b.querySelector('svg');
    b.addEventListener('pointerdown', function (e) { if (b.disabled) return; s = {x:e.clientX, y:e.clientY, m:false}; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener('pointermove', function (e) { if (!s) return; var dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.m && Math.hypot(dx, dy) < 8) return; s.m = true; b.style.zIndex = 5; sv.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    var up = function (e) { if (!s) return; var m = s.m, dx = e.clientX - s.x, dy = e.clientY - s.y; s = null; sv.style.transform = ''; b.style.zIndex = ''; if (!m) return; b._drag = 1; setTimeout(function () { b._drag = 0; }, 60); var z = cw.getBoundingClientRect(); if (e.type === 'pointerup' && e.clientX > z.left - 20 && e.clientX < z.right + 20 && e.clientY < z.bottom + 10 && e.clientY > z.top - 60) drop(b, dx, dy); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.onclick = function () { if (!b._drag) drop(b); }; });
  show();
}

/* ---------- світлячки: швидкий раунд ---------- */
function wisps() {
  var sp = A.speed(), T = A.tk.sec || 45, i = 0, good = 0, left = T, tm = null, over = false, rows = [];
  var root = frame('wisp', L('Світлячки', 'Świetliki', 'Fireflies'), L('Лови світлячка з правильним перекладом. У тебе ', 'Łap świetlika z dobrym tłumaczeniem. Masz ', 'Catch the firefly with the right translation. You have ') + T + ' ' + L('секунд.', 'sekund.', 'seconds.'),
    '<div class="pl-w"><div class="pl-wt"><span><i></i></span><b>' + T + '</b></div><div class="pl-ww" aria-live="polite">' + sp.length + ' ' + L('слів', 'słów', 'words') + '</div><div class="pl-sky forest"><button type="button" class="pl-go">' + L('Почати', 'Zaczynamy', 'Start') + '</button></div></div>');
  var sky = root.querySelector('.pl-sky'), ww = root.querySelector('.pl-ww'), bar = root.querySelector('.pl-wt i'), num = root.querySelector('.pl-wt b');
  function end() { if (over || !alive(root)) return; over = true; clearInterval(tm); for (var j = i; j < sp.length; j++) { rows.push({ok:false, h:'<b>' + esc(sp[j].w) + '</b> ' + esc(sp[j].tr)}); } var ok = good >= Math.ceil(sp.length * .7); log(root, rows, L('Зловлено: ', 'Złapane: ', 'Caught: ') + good + ' / ' + sp.length); A.done(ok, good + ' / ' + sp.length + ' · ' + (T - left) + 's'); }
  function round() { if (over || !alive(root)) return; if (i >= sp.length) return end(); var c = sp[i], ops = shuf([c.tr].concat(shuf(sp.filter(function (x) { return x.tr !== c.tr; })).slice(0, 2).map(function (x) { return x.tr; }))), t = 0;
    ww.textContent = c.w; sky.innerHTML = '<div class="pl-fld">' + ops.map(function (o) { return '<button type="button" class="pl-wsp"><i></i><span>' + esc(o) + '</span></button>'; }).join('') + '</div>'; var fld = sky.firstChild, els = [].slice.call(fld.children); floaters(fld, els, 1.5);
    els.forEach(function (b) { b.onclick = function () { if (t || over) return; t = 1; var ok = b.textContent === c.tr; b._stop = 1; b.classList.add(ok ? 'got' : 'no'); A.sound(ok ? 'ok' : 'bad'); rows.push({ok:ok, h:'<b>' + esc(c.w) + '</b> ' + esc(c.tr)}); if (ok) good++; else { els.forEach(function (x) { if (x.textContent === c.tr) x.classList.add('got'); }); hurt(); var o = shuf(ops), n = o.indexOf(c.tr); miss({k:'mc', q:'«' + c.w + '» = ?', options:o, answer:n}); } i++; setTimeout(round, ok ? 260 : 800); }; }); }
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
  var pg = root.querySelector('.pl-pg'), ink = root.querySelector('.pl-ink');
  function write(t) { var s = document.createElement('span'); pg.appendChild(s); if (RM) { s.textContent = t; return Promise.resolve(); } var w = t.split(/(\s+)/), i = 0; return new Promise(function (r) { (function f() { if (!alive(pg)) return; if (i >= w.length) return r(); s.textContent += w[i++]; setTimeout(f, 26); })(); }); }
  function step(k) {
    if (!alive(root)) return; if (k >= its.length) { ink.remove(); var ok = n >= Math.ceil(gaps.length * .67); A.done(ok, n + ' / ' + gaps.length); return; }
    var it = its[k], p = plain(it.q).split(/_{3,}/); if (!(it.options || []).length) return write(p.join('') + ' ').then(function () { step(k + 1); });
    write(p[0]).then(function () { if (!alive(root)) return; var b = document.createElement('b'); b.className = 'wait'; b.textContent = '   '; pg.appendChild(b); b.scrollIntoView({block:'center', behavior:'smooth'});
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

function render(api) {
  A = api; var tk = api.tk, t = tk.type, k; api.card.removeAttribute('data-play');
  if (t === 'match') { var ps = A.pairs(); if (ps.length < 3 || ps.length > 7) return false; var c = 0; for (var i = 0; i < api.cur; i++) if (api.tasks[i].type === 'match') c++; [keys, memory, potion][c % 3](); return true; }
  if (t === 'speed') { if (A.speed().length < 4) return false; wisps(); return true; }
  if (t === 'glossary') return deck();
  if (t === 'reading') return page();
  if (t === 'drill' && (k = drillKind(tk))) { if (k === 'chase') chase(); else drill(k); return true; }
  return false;
}
window.MLPLAY = {on:function (s) { return !!SKINS[s]; }, start:start, render:render, gate:gate, clear:function () { try { localStorage.removeItem(key()); } catch (e) {} if (A && A.hud) A.hud.innerHTML = ''; }};
})();
