/* MoviLang — «Шлях»: учень сам обирає, куди йти далі; порядок завдань уроку змінюється, а світ пам'ятає його вибір.
   Дані уроку не змінюються: 23 завдання розкладено на місця (сцени, граматика, читання, квест…), місця відкриваються за правилами PRE.
   Світи — play-worlds.js (MLFX.K.SC['w_<slug>']), тексти — window.MLWT. Опис: tools/course-std/GAMES.md */
(function () {
'use strict';
var RM = window.MLFX && MLFX.RM, A = null, J = null, OC = ['#ffd84a', '#7fd0ff', '#ff9ec0'];
/* що має бути пройдено раніше, щоб місце відкрилось */
var PRE = {S1:[], S2:['S1'], S3:['S2'], G:[], V:['S1'], F:['G'], W:['S2'], Q:['S2'], R:['S3'], M:['S3'], I:['R']};
function L(a, b, c) { return A.L(a, b, c); }
function esc(s) { return A.esc(s); }
function lang3(v, l) { var a = String(v || '').split('|'); return a.length < 3 ? a[0] : l === 'uk' ? a[0] : l === 'pl' ? a[1] : a[2]; }
function ui(v) { return lang3(v, A.LANG); }
function tg(v) { return lang3(v, A.TARGET); }
function X() { return window.MLWT[A.slug]; }
function T() { return window.MLTH[A.slug]; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 250) : ms); }); }
function kind(tk) {
  var s = String(tk.label_en || tk.label || '').toUpperCase(), m = /^SCENE (\d)/.exec(s);
  if (m) return 'S' + m[1]; if (tk.type === 'cold') return 'P'; if (tk.type === 'choice' || tk.type === 'final' || tk.type === 'cliff') return 'E';
  if (tk.fx === 'interro') return 'I'; if (/^RULE|^GRAMMAR/.test(s)) return 'G'; if (tk.type === 'reading' || /^READING/.test(s)) return 'R'; if (tk.type === 'quest' || /^WRITE/.test(s)) return 'Q';
  if (tk.type === 'speaking') return 'V'; if (tk.type === 'speed' || /^LESSON WORDS/.test(s)) return 'W'; if (tk.type === 'fix') return 'F'; if (tk.type === 'montage') return 'M'; if (tk.type === 'intro') return 'P'; return '';
}
/* план уроку; null — структура незнайома, урок іде по-старому */
function plan(tasks, num) {
  var P = [], E = [], B = {}, last = 'P', order = [];
  tasks.forEach(function (tk, i) { var k = kind(tk) || last; if (k === 'P' && order.length) k = last; last = k; if (k === 'P') P.push(i); else if (k === 'E') E.push(i); else { if (!B[k]) { B[k] = []; order.push(k); } B[k].push(i); } });
  if (!B.S1 || !B.S2 || !B.S3 || order.length < 6 || !E.length) return null;
  return {v:1, P:P, E:E, B:B, keys:order, seq:[], star:{}, r:3, evs:[], tr:{}, num:num || 1, fin:0, n:tasks.length};
}
function rest(j) { return j.keys.filter(function (k) { return j.seq.indexOf(k) < 0; }); }
function order(j) { var o = j.P.slice(); j.seq.concat(rest(j)).forEach(function (k) { o = o.concat(j.B[k]); }); return o.concat(j.E); }
function decided(j) { return j.P.length + j.seq.reduce(function (s, k) { return s + j.B[k].length; }, 0); }
function fogged(j, i) { return i >= decided(j) && i < j.n - j.E.length; }
function open(j) { return rest(j).filter(function (k) { return (PRE[k] || []).every(function (p) { return !j.B[p] || j.seq.indexOf(p) > -1; }); }); }
/* пропонуємо головну сцену й один-два обхідні шляхи; набір залежить від номера уроку */
function offer(j, mx) { var o = open(j), s = o.filter(function (k) { return k[0] === 'S'; }), x = o.filter(function (k) { return k[0] !== 'S'; }), r = x.length ? (j.num * 7 + j.seq.length * 3) % x.length : 0; x = x.slice(r).concat(x.slice(0, r)); o = s.slice(0, 1).concat(x).slice(0, mx); if (j.seq.length && (j.num + j.seq.length) % 2) o.reverse(); return o; }
function name(k) {
  if (k[0] === 'S') { var tk = A.base[J.B[k][J.B[k].length - 1]], f = function (l) { var v = l === 'uk' ? tk.label_uk || tk.label : tk['label_' + l] || tk.label; v = String(v || '').split('·').pop().trim().toLowerCase(); return v.charAt(0).toUpperCase() + v.slice(1); }; return [f(A.TARGET), f(A.LANG)]; }
  var p = X().p[k] || X().p.Q; return [tg(p), ui(p)];
}
/* перше, що бачить учень на кнопці, — що саме він робитиме; назва місця стоїть другим рядком */
var WHAT = {S:'Нові слова, сцена |Nowe słowa, scena |New words, scene ', G:'Граматика|Gramatyka|Grammar', R:'Читання|Czytanie|Reading', Q:'Діалог і письмо|Dialog i pisanie|Dialogue and writing', V:'Говоріння|Mówienie|Speaking', W:'Слова на швидкість|Słowa na czas|Words at speed', F:'Знайди помилки|Znajdź błędy|Find the mistakes', M:'Розстав події|Ułóż wydarzenia|Put events in order', I:'Хто це сказав?|Kto to powiedział?|Who said that?'};
function what(k) { return ui(WHAT[k[0]]) + (k[0] === 'S' ? k[1] : ''); }
function pl(n, a, b, c) { var m = n % 10, h = n % 100; return n + ' ' + (A.LANG === 'en' ? (n === 1 ? a : c) : n === 1 || A.LANG === 'uk' && m === 1 && h !== 11 ? a : m > 1 && m < 5 && (h < 12 || h > 14) ? b : c); }
function size(k) { var n = 0; J.B[k].forEach(function (i) { var t = A.base[i], z = t.items || t.pairs || t.options; if (t.type === 'quest') { z = t.steps || t.items || t.quest; n += Array.isArray(z) ? z.length : z && typeof z === 'object' ? Object.keys(z).length : 5; return; } n += t.type === 'speaking' ? 1 : Array.isArray(z) && z.length ? z.length : t.type === 'intro' ? 0 : 1; }); n = Math.max(1, n); var m = Math.max(1, Math.round(n / 6)); return L(pl(n, 'завдання', 'завдання', 'завдань'), pl(n, 'zadanie', 'zadania', 'zadań'), pl(n, 'task', 'tasks', 'tasks')) + L(', приблизно ', ', około ', ', about ') + m + L(' хв', ' min', ' min'); }
function icon(k) { var z = T(), g = z.ing || ['letter', 'candle', 'book', 'feather', 'scroll']; return k[0] === 'S' ? g[(+k[1] - 1) % g.length] : {G:z.rule || 'scroll', R:z.intro || 'scroll', Q:z.mark || g[3], V:z.spirit || 'feather', W:z.shot || g[4], F:z.cards || g[0], M:'photo', I:'eye'}[k] || g[0]; }

function step(api, cb) {
  A = api; J = api.way; if (api.cur !== decided(J) - 1) return false;
  var left = rest(J); if (!left.length && J.fin) return false; MLFX.theme(T());
  var prev = J.seq[J.seq.length - 1], bonus = false;
  if (prev && J.star[prev] == null) { var a0 = decided(J) - J.B[prev].length, ok = true; for (var i = a0; i <= api.cur; i++) if (api.res[i] === false) ok = false; J.star[prev] = ok ? 1 : 0; bonus = ok; if (ok) J.r = Math.min(9, J.r + 1); }
  var x = X(), card = api.card, off = left.length ? offer(J, x.max || 3) : [];
  var many = off.length > 1, N = J.keys.length, D = J.seq.length;
  card.innerHTML = '<div class="pl pl-way"><div class="pl-t"><h3>' + esc(!left.length ? L('Усе пройдено!', 'Wszystko zrobione!', 'All done!') : many ? (prev ? L('Що далі?', 'Co dalej?', 'What next?') : L('З чого почнеш?', 'Od czego zaczniesz?', 'Where do you start?')) : L('Далі', 'Dalej', 'Next')) + '</h3><p class="wy-how">' + esc(!left.length ? '' : (!prev ? L('В уроці ' + pl(N, 'частина', 'частини', 'частин') + '. Їхній порядок обираєш ти. ', 'Lekcja ma ' + pl(N, 'część', 'części', 'części') + '. Kolejność wybierasz ty. ', 'This lesson has ' + pl(N, 'part', '', 'parts') + '. You choose the order. ') : '') + (many ? L('Торкнись кнопки, і почнеться ця частина.', 'Dotknij przycisku, a zacznie się ta część.', 'Tap a button to start that part.') : '')) + '</p><div class="wy-pr" role="img" aria-label="' + D + ' / ' + N + '"><b>' + J.keys.map(function (_, i) { return '<i class="' + (i < D ? 'on' : '') + '"></i>'; }).join('') + '</b><span>' + esc(L('Пройдено ', 'Zrobione ', 'Done ')) + D + L(' з ', ' z ', ' of ') + N + '</span></div></div><div class="wy-st"></div><div class="wy-res" aria-live="polite" hidden></div><div class="wy-b" aria-live="polite"></div></div>'; card.setAttribute('data-play', 'way');
  var host = card.querySelector('.wy-st'), box = card.querySelector('.wy-b'), rs = card.querySelector('.wy-res'), W = J;
  W.icon = icon; W.nm = function (k) { return name(k)[0]; }; W.off = off; W.cols = OC; W.cur = prev || null; W.th = T(); W.first = !prev;
  var fx = MLFX.scene(host, 'w_' + A.slug, W), gone = function () { return !document.body.contains(host); };
  /* запас сил показуємо лише тоді, коли він змінюється, і одразу кажемо чому */
  function res(d) { rs.hidden = !d; if (d) rs.innerHTML = '<span>' + esc(ui(x.r)) + (d === 9 ? '' : d > 0 ? ' +1' : ' −1') + '</span><b>' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (q) { return '<i class="' + (q < J.r ? 'on' : '') + '"></i>'; }).join('') + '</b><small>' + esc(L('Що більше, то кращий фінал уроку.', 'Im więcej, tym lepszy finał lekcji.', 'The more you have, the better the ending.')) + '</small>'; }
  function line(h, cls) { box.innerHTML = '<div class="wy-q ' + (cls || '') + '">' + h + '</div>'; }
  function btn(t, f) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-red wy-go'; b.textContent = t; b.onclick = function () { b.disabled = true; f(); }; box.appendChild(b); try { b.focus({preventScroll:true}); } catch (e) {} }
  function opts(list, f) { var d = document.createElement('div'); d.className = 'wy-ops n' + list.length; list.forEach(function (o, n) { var b = document.createElement('button'); b.type = 'button'; b.className = 'wy-op'; b.style.setProperty('--oc', o.col || OC[n % 3]); b.innerHTML = o.h; b.setAttribute('data-k', o.k == null ? n : o.k); b.onclick = function () { if (d._x) return; d._x = 1; A.sound('tick'); [].forEach.call(d.children, function (z) { z.disabled = true; z.classList.toggle('sel', z === b); }); f(o, n, d, b); }; d.appendChild(b); }); box.appendChild(d); }
  function two(a, b) { return '<b>' + esc(a) + '</b>' + (b && b !== a ? '<small>' + esc(b) + '</small>' : ''); }
    if (!left.length) return finale(), true;
  opts(off.map(function (k) { var nm = name(k); return {k:k, h:(many ? '<i class="wy-n">' + (off.indexOf(k) + 1) + '</i>' : '') + '<span><b>' + esc(what(k)) + '</b><small>' + esc(nm[1] || nm[0]) + '</small><em>' + esc(size(k)) + '</em></span>'}; }), function (o) {
    J.seq.push(o.k); A.reorder(); box.classList.add('go');
    Promise.resolve(fx.go(o.k)).then(function () { if (gone()) return; box.classList.remove('go'); J.cur = o.k; arrive(o.k); });
  });
  if (fx.pick) host.onclick = function (e) { var r = host.getBoundingClientRect(), k = fx.pick(e.clientX - r.left, e.clientY - r.top), b = k && box.querySelector('.wy-op[data-k="' + k + '"]'); if (b && !b.disabled) b.click(); };
  if (host.scrollIntoView && card.getBoundingClientRect().top < 60) card.scrollIntoView({block:'start'});
  if (!many) setTimeout(function () { if (gone()) return; var b = box.querySelector('.wy-op'); if (b) b.focus({preventScroll:true}); }, 60);
  return true;

  function arrive(k) { host.onclick = null; var n = J.seq.length; if (x.sus && [1, 3, 5, 7, 9].indexOf(n) > -1) return clue(); if (x.traps) return trap(k); if ([2, 5, 8].indexOf(n) > -1 && x.ev && x.ev.length) return event(); cb(); }
  /* подія дорогою: репліки — мовою навчання, переклад — на дотик */
  function event() {
    var N = J.evs.length, e = x.ev[(J.num * 3 + N) % x.ev.length], sw = (J.num + N) % 2; J.evs.push(1);
    line(two(tg(e[0]), ui(e[0])), 'ev'); var o = [e[1], e[2]]; if (sw) o.reverse();
    opts(o.map(function (z) { return {z:z, h:'<span>' + two(tg(z[0]), ui(z[0])) + '</span>'}; }), function (q) {
      var good = q.z[2] > 0; J.r = Math.max(0, Math.min(9, J.r + q.z[2])); A.sound(good ? 'ok' : 'bad'); res(q.z[2]); rs.classList.remove('up'); void rs.offsetWidth; rs.classList.add(good ? 'up' : 'dn'); A.saveWay();
      Promise.resolve(fx.ev ? fx.ev(good ? 1 : -1) : 0).then(function () { if (gone()) return; line(two(tg(q.z[1]), ui(q.z[1])), good ? 'good' : 'bad'); btn(L('Йдемо далі', 'Idziemy dalej', 'Keep going'), cb); });
    });
  }
  /* «Сам удома»: обери пастку для кімнати — вона спрацює у розв'язці */
  function trap(k) {
    var p = x.traps, r = (J.num + J.seq.length * 2) % p.length, o = [p[r], p[(r + 1) % p.length], p[(r + 3) % p.length]];
    line(esc(ui(x.tq))); opts(o.map(function (z) { return {z:z, h:'<i class="wy-ic"><img src="' + MLFX.iconUrl(z[0]) + '" alt=""></i><span>' + two(tg(z[1]), ui(z[1])) + '</span>'}; }), function (q) { J.tr[k] = q.z[0]; A.saveWay(); Promise.resolve(fx.ev(1, q.z[0])).then(function () { if (!gone()) cb(); }); });
  }
  /* «Менталіст»: свідок описує злочинця мовою навчання; прибери того, хто не підходить */
  function clue() {
    var i = J.cl || 0, a = J.sus.attr[i], bad = J.sus.list.filter(function (s) { return !s.out && !s.a[a]; })[0]; if (!bad) return cb(); var c = x.sus[a][(J.num + i) % x.sus[a].length], tries = 0;
    line(two(tg(c)) + '<small class="wy-h" hidden>' + esc(ui(c)) + '</small><em>' + esc(ui(x.sq)) + '</em>', 'ev');
    (function ask() { var d0 = box.querySelector('.wy-ops'); if (d0) d0.remove(); opts(J.sus.list.filter(function (s) { return !s.out; }).map(function (s) { return {s:s, k:s.n, col:'#f0e2c4', h:'<b>' + s.n + '</b>'}; }), function (q) {
      if (q.s === bad) { bad.out = 1; J.cl = i + 1; A.sound('ok'); if (!tries) { J.r = Math.min(9, J.r + 1); res(1); } A.saveWay(); return Promise.resolve(fx.ev(1, q.s.n)).then(function () { if (gone()) return; var lf = J.sus.list.filter(function (s) { return !s.out; }).length; line(esc(lf > 1 ? L('Викреслено. Підозрюваних лишилось: ', 'Wykreślony. Podejrzanych zostało: ', 'Ruled out. Suspects left: ') + lf : L('Лишився один. Це він!', 'Został jeden. To on!', 'Only one left. That is him!')), 'good'); btn(L('Далі', 'Dalej', 'Next'), cb); }); }
      tries++; A.sound('bad'); J.r = Math.max(0, J.r - 1); res(-1); box.querySelector('.wy-h').hidden = false; Promise.resolve(fx.ev(-1, q.s.n)).then(function () { if (!gone()) ask(); });
    }); box.querySelector('.wy-ops').classList.add('sus'); host.onclick = function (e) { var r = host.getBoundingClientRect(), n = fx.who(e.clientX - r.left, e.clientY - r.top), b = n && box.querySelector('.wy-op[data-k="' + n + '"]'); if (b && !b.disabled) b.click(); }; })();
  }
  function finale() {
    var st = J.keys.filter(function (k) { return J.star[k]; }).length, tier = J.r >= 7 ? 0 : J.r >= 4 ? 1 : 2; res(9); line(esc(ui(x.f0 || 'Усі місця пройдено. Тепер розв’язка.|Wszystkie miejsca za tobą. Czas na finał.|Every place is behind you. Time for the finale.')));
    btn(L('Дивитись розв’язку', 'Zobacz finał', 'See how it ends'), function () { box.innerHTML = ''; Promise.resolve(fx.fin(tier)).then(function () { if (gone()) return; J.fin = 1 + tier; A.saveWay(); A.sound('ok'); line(two(tg(x.f[tier]), ui(x.f[tier])) + '<em>' + L('Місць без помилок: ', 'Miejsca bez błędów: ', 'Places without a mistake: ') + st + ' / ' + J.keys.length + '</em>', 'good'); btn(L('До останнього вибору', 'Do ostatniej decyzji', 'To the last decision'), cb); }); });
  }
}
/* підозрювані: кожна прикмета прибирає рівно одного */
function suspects(num) {
  var all = ['hat', 'glasses', 'beard', 'scarf', 'bag', 'tie', 'umb'], s = num * 97 + 13, rn = function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, at = all.map(function (a) { return [rn(), a]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (z) { return z[1]; }).slice(0, 5), list = [], i, k;
  for (i = 0; i < 6; i++) { var a = {}; for (k = 0; k < 5; k++) a[at[k]] = i === 5 ? 1 : k < i ? 1 : k === i ? 0 : rn() < .55 ? 1 : 0; list.push({a:a, h:Math.floor(rn() * 5), c:Math.floor(rn() * 6), o:rn()}); }
  list.sort(function (a, b) { return a.o - b.o; }); list.forEach(function (z, i) { z.n = i + 1; }); return {attr:at, list:list};
}
window.MLWAY = {on:function (s) { return !!(window.MLWT && MLWT[s] && window.MLFX && MLFX.K.SC['w_' + s]); }, plan:function (tasks, num, slug) { var j = plan(tasks, num); if (j && slug === 'mentalist-1') j.sus = suspects(num || 1); return j; }, order:order, fogged:fogged, step:step, kind:kind,
  dump:function (j) { var o = {}; ['v', 'P', 'E', 'B', 'keys', 'seq', 'star', 'r', 'evs', 'tr', 'num', 'fin', 'n', 'sus', 'cl'].forEach(function (k) { if (j[k] != null) o[k] = j[k]; }); return o; }};
})();
