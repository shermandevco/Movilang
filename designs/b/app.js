/* Концепт B · «Аркада»: ігровий світ — мапа рівнів, спутники-маскоти, квести, ліги, соковиті кнопки */
(function () {
  var M = ML, e = M.esc, V = M.views, C = M.COURSES;
  var CANDY = ['#b8f34a', '#ff5fa2', '#5ad1ff', '#ffd23a', '#a78bff', '#ff8a3d'];

  V.home = function () {
    return '<section class="b-hero"><div class="b-hero-t"><span class="b-pill">🎮 Сезон 1 · новий світ щомісяця</span>' +
      '<h1 class="b-h1">' + ['Мови', '—', 'це', 'гра.'].map(function (w, i) { return '<span style="--i:' + i * 3 + '">' + e(w) + '</span>'; }).join(' ') + '<br><em>Обери свій світ.</em></h1>' +
      '<p class="b-lead">Проходь фільми й серіали як рівні: збирай монети, вирощуй спутника, змагайся в лігах. 10 хвилин на день — і англійська, польська чи українська прокачується сама.</p>' +
      '<div class="b-cta"><a class="b-btn lime" href="#/lesson/hp/1">▶ Грати безкоштовно</a><a class="b-btn" href="#/catalog">Усі світи</a></div>' +
      '<div class="b-stats"><div><b data-count="360">0</b><span>рівнів</span></div><div><b data-count="10">0</b><span>світів</span></div><div><b data-count="3">0</b><span>мови</span></div></div></div>' +
      '<div class="b-hero-v"><div class="b-orbit"></div><div class="b-mascot" id="bMascot">' + M.pet(C[0], 2, 'happy') + '</div><div class="b-mname" id="bMname">' + e(C[0].petName) + ' · ' + e(C[0].s) + '</div>' +
      '<div class="b-float f1">+25 🪙</div><div class="b-float f2">🔥 12</div><div class="b-float f3">⭐ рівень 6</div></div></section>' +
      '<section class="b-sec"><h2 class="b-h2" data-r>Мапа світів</h2><p class="b-sub" data-r>Кожен фільм — окремий світ зі своєю валютою, спутником і босами.</p><div class="b-map">' +
      C.map(function (c, i) { return '<a class="b-island" href="#/course/' + c.id + '" data-r style="--c:' + c.color + ';--y:' + ((i % 2) * 40) + 'px"><div class="b-isl-img"><img src="' + c.art + '" alt="" loading="lazy"></div><div class="b-isl-pet">' + M.pet(c, 1, 'happy') + '</div><b>' + e(c.s) + '</b><small>' + c.cur + ' ' + e(c.curName) + ' · ' + e(c.lvl) + '</small></a>'; }).join('') + '</div></section>' +
      '<section class="b-sec"><h2 class="b-h2" data-r>Що тебе чекає</h2><div class="b-feats">' +
      [['🗺️', 'Рівні-сцени', 'Кожен урок — сцена з фільму і 6 міні-ігор: вибір, пропуск, пазл слів, аудіо, пари.', CANDY[0]], ['🐣', 'Свій спутник', 'Вилуплюється з яйця, росте від твоїх уроків, носить одяг з лавки і щодня каже слово дня.', CANDY[1]],
       ['🏆', 'Ліги й кубок', 'Монети йдуть у скарбницю твоєї фракції. Переможці місяця отримують корону.', CANDY[3]], ['💬', 'Чат із героями', 'Напиши лист персонажу — і він відповість у своєму стилі.', CANDY[2]]].map(function (x) {
        return '<div class="b-feat" data-r style="--c:' + x[3] + '"><span>' + x[0] + '</span><h3>' + x[1] + '</h3><p>' + x[2] + '</p></div>'; }).join('') + '</div></section>' +
      '<section class="b-sec b-final" data-r><div class="b-chest">🎁</div><h2 class="b-h2">Перший рівень — у подарунок</h2><a class="b-btn lime big" href="#/lesson/hp/1">Почати гру</a></section>';
  };
  V.after_home = function () {
    var i = 0, m = M.$('#bMascot'), n = M.$('#bMname'); if (!m) return;
    clearInterval(window.bMasc); window.bMasc = setInterval(function () { if (!document.body.contains(m)) return clearInterval(window.bMasc); i = (i + 1) % C.length; m.classList.add('out');
      setTimeout(function () { m.innerHTML = M.pet(C[i], 2, 'happy'); n.textContent = C[i].petName + ' · ' + C[i].s; m.classList.remove('out'); }, 350); }, 2600);
  };

  V.catalog = function () {
    return '<section class="b-sec top"><h1 class="b-h2">Обери світ</h1><div class="b-tabs">' + ['Усі', 'A2', 'B1', 'B2', 'Фільми', 'Серіали'].map(function (x, i) { return '<button class="b-tab' + (i ? '' : ' on') + '" data-f="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
      '<div class="b-grid">' + C.map(function (c, i) { return '<a class="b-tile" href="#/course/' + c.id + '" data-r style="--c:' + c.color + '"><div class="b-tile-img"><img src="' + c.art + '" alt="" loading="lazy"><span class="b-lvl">' + e(c.lvl) + '</span></div><div class="b-tile-pet">' + M.pet(c, 2, 'happy') + '</div><div class="b-tile-t"><b>' + e(c.s) + '</b><small>' + e(c.tag) + '</small><div class="b-tile-f"><span>' + c.cur + ' ' + e(c.curName) + '</span><em>' + c.price + ' zł</em></div></div></a>'; }).join('') + '</div></section>';
  };
  V.after_catalog = function () {
    var tabs = M.$$('.b-tab');
    tabs.forEach(function (b) { b.onclick = function () { tabs.forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); var f = b.dataset.f;
      M.$$('.b-tile').forEach(function (el, i) { var c = C[i], ok = f === 'Усі' || c.lvl.indexOf(f) > -1 || (f === 'Фільми' && c.type === 'Фільм') || (f === 'Серіали' && c.type === 'Серіал'); el.classList.toggle('hide', !ok); }); }; });
  };

  V.course = function (id) {
    var c = M.course(id), L = M.lessons(c), done = M.ST.done[c.id] || 0, nodes = '', W = 360, y = 40, pts = [];
    L.forEach(function (l, i) { var x = W / 2 + Math.sin(i * .9) * 110; pts.push([x, y]); y += l.boss ? 120 : 92; });
    var path = 'M' + pts.map(function (p) { return p[0].toFixed(0) + ' ' + p[1]; }).join(' L');
    L.forEach(function (l, i) { var st = i < done ? 'done' : i === done ? 'now' : 'lock', p = pts[i];
      if (i % 6 === 0) nodes += '<div class="b-zone" style="top:' + (p[1] - 30) + 'px"><span>Зона ' + (l.arc + 1) + '</span><b>' + e(M.ARCS[l.arc]) + '</b></div>';
      nodes += '<a class="b-node ' + st + (l.boss ? ' boss' : '') + '" href="#/lesson/' + c.id + '/' + l.n + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px" title="' + e(l.t) + '"><span>' + (l.boss ? '👑' : st === 'done' ? '★' : st === 'lock' ? '🔒' : l.n) + '</span>' +
        (st === 'now' ? '<div class="b-node-tip"><b>' + e(l.t) + '</b><small>' + e(l.g) + ' · ' + l.min + ' хв</small><em>Грати</em></div><div class="b-node-pet">' + M.pet(c, 2, 'happy') + '</div>' : '') + '</a>'; });
    return '<section class="b-chero" style="--c:' + c.color + '"><img class="b-chero-bg" src="' + c.art + '" alt=""><div class="b-chero-in"><a href="#/catalog" class="b-back">← Світи</a><span class="b-pill">' + e(c.type) + ' · ' + e(c.lvl) + '</span><h1 class="b-h2">' + e(c.t) + '</h1><p>' + e(c.desc) + '</p>' +
      '<div class="b-cbar"><div class="b-prog"><i style="width:' + done / c.n * 100 + '%"></i></div><span>' + done + '/' + c.n + '</span></div><div class="b-cta"><a class="b-btn lime" href="#/lesson/' + c.id + '/' + (done + 1) + '">▶ Рівень ' + (done + 1) + '</a><a class="b-btn" href="#/world/' + c.id + '">🐣 Світ</a><a class="b-btn ghost" href="#/pricing">' + c.price + ' zł</a></div></div></section>' +
      '<section class="b-mapwrap"><div class="b-path" style="height:' + (y + 40) + 'px"><svg viewBox="0 0 ' + W + ' ' + (y + 40) + '" width="' + W + '" height="' + (y + 40) + '"><path d="' + path + '" class="b-road"/><path d="' + path + '" class="b-road-done" style="stroke-dasharray:' + (done * 96) + ' 99999"/></svg>' + nodes + '</div></section>';
  };
  V.after_course = function () { var n = M.$('.b-node.now'); if (n) setTimeout(function () { n.scrollIntoView({behavior:'smooth', block:'center'}); }, 500); };

  V.lesson = function (id, n) {
    var c = M.course(id);
    return '<div class="b-lesson" style="--c:' + c.color + '"><div class="b-lbar"><a class="b-x" href="#/course/' + c.id + '">✕</a><div class="b-lprog"><i data-prog></i></div><span class="b-combo" id="bCombo">🔥 0</span><span class="b-hearts">❤️ <b data-hearts>5</b></span></div>' +
      '<div class="b-lbody"><div data-task class="b-task"></div></div><div class="b-lpet" id="bLpet">' + M.pet(c, 2, 'happy') + '</div><div data-foot class="l-foot"></div></div>';
  };
  V.after_lesson = function (id) {
    var c = M.course(id), combo = 0;
    M.lessonEngine(M.$('.b-lesson'), {okText:'Влучно! 🎯', badText:'Мимо! 💥', onRight:function () { combo++; var el = M.$('#bCombo'); el.textContent = '🔥 ' + combo; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); var p = M.$('#bLpet'); p.classList.remove('jump'); void p.offsetWidth; p.classList.add('jump'); },
      finish:function (p) { return '<div class="b-fin"><div class="b-stars">' + [0, 1, 2].map(function (k) { return '<span class="' + (p > k * 40 ? 'on' : '') + '" style="--i:' + k + '">★</span>'; }).join('') + '</div><h2 class="b-h2">Рівень пройдено!</h2><div class="b-rew"><div><b>+' + (20 + Math.round(p / 10)) + '</b><span>' + c.cur + '</span></div><div><b>+' + p + '</b><span>XP</span></div><div><b>🔥 13</b><span>серія</span></div></div><div class="b-cta"><a class="b-btn lime" href="#/course/' + c.id + '">На мапу</a><a class="b-btn" href="#/world/' + c.id + '">До спутника</a></div></div>'; }});
  };

  V.world = function (id) {
    var c = M.course(id), S = M.ST;
    return '<section class="b-sec top" style="--c:' + c.color + '"><div class="b-room"><div class="b-room-l" data-r><div class="b-room-bg"></div><div class="b-bigpet" id="bPet">' + M.pet(c, 2, 'happy') + '</div><div class="b-say">Слово дня: <b>brave</b> 🔊</div></div>' +
      '<div class="b-room-r" data-r><span class="b-pill">Спутник</span><h1 class="b-h2">' + e(c.petName) + '</h1><div class="b-lvlring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="t"/><circle cx="20" cy="20" r="17" class="v" style="stroke-dasharray:66 107"/></svg><b>6</b></div>' +
      '<div class="b-bars"><label>Настрій<div class="b-bar"><i style="width:86%;--c:#ff5fa2"></i></div></label><label>Ситість<div class="b-bar"><i style="width:54%;--c:#ffd23a"></i></div></label><label>Досвід<div class="b-bar"><i style="width:62%;--c:#b8f34a"></i></div></label></div>' +
      '<div class="b-cta"><button class="b-btn lime" id="bFeed">🍪 Нагодувати · 8</button><button class="b-btn" id="bPat">🤚 Погладити</button></div><div class="b-coins">' + c.cur + ' <b id="bCoins">' + S.coins + '</b> ' + e(c.curName) + '</div></div></div>' +
      '<h2 class="b-h2" data-r>Магазин</h2><div class="b-shop">' + [['📜', 'Підказка', 12, 'common'], ['⏳', 'Заморозка серії', 50, 'rare'], ['🧪', 'Бустер ×2', 45, 'rare'], ['🧣', 'Шарф', 80, 'epic'], ['🎩', 'Капелюх чарівника', 150, 'epic'], ['🕯️', 'Тема «Великий зал»', 260, 'legend']].map(function (x) {
        return '<div class="b-item ' + x[3] + '" data-r><span class="b-rar">' + {common:'звичайне', rare:'рідкісне', epic:'епічне', legend:'легендарне'}[x[3]] + '</span><div class="b-item-i">' + x[0] + '</div><b>' + x[1] + '</b><button class="b-btn sm" data-p="' + x[2] + '">' + c.cur + ' ' + x[2] + '</button></div>'; }).join('') + '</div>' +
      '<h2 class="b-h2" data-r>Кубок місяця</h2><div class="b-podium" data-r>' + [['Рейвенклов', 980, '#3b6fd4', 2], ['Ґрифіндор', 1240, '#c4302b', 1], ['Слизерин', 610, '#2e8b57', 3]].map(function (x) { return '<div class="b-pod p' + x[3] + '" style="--fc:' + x[2] + '"><span>' + (x[3] === 1 ? '👑' : x[3]) + '</span><b>' + x[0] + '</b><em>' + x[1] + '</em><div class="b-pod-col"></div></div>'; }).join('') + '</div></section>';
  };
  V.after_world = function () {
    var pet = M.$('#bPet');
    function bump(cls) { pet.classList.remove(cls); void pet.offsetWidth; pet.classList.add(cls); }
    M.$('#bPat').onclick = function () { bump('pat'); hearts(); };
    M.$('#bFeed').onclick = function () { if (buy(8)) { bump('eat'); hearts(); } };
    M.$$('.b-item .b-btn').forEach(function (b) { b.onclick = function () { if (buy(+b.dataset.p)) { b.textContent = '✓'; b.disabled = true; b.closest('.b-item').classList.add('got'); M.confetti(30); } }; });
    function buy(p) { var el = M.$('#bCoins'); if (M.ST.coins < p) { el.parentNode.classList.add('shake'); setTimeout(function () { el.parentNode.classList.remove('shake'); }, 400); return false; } el.dataset.from = M.ST.coins; M.ST.coins -= p; M.save(); M.count(el, M.ST.coins, 500); return true; }
    function hearts() { for (var i = 0; i < 6; i++) { var h = document.createElement('i'); h.className = 'b-heart'; h.textContent = '💖'; h.style.cssText = 'left:' + (40 + Math.random() * 20) + '%;--dx:' + (Math.random() - .5) * 120 + 'px;animation-delay:' + i * .06 + 's'; pet.parentNode.appendChild(h); setTimeout(function (x) { return function () { x.remove(); }; }(h), 1400); } }
  };

  V.cabinet = function () {
    var S = M.ST;
    return '<section class="b-sec top"><div class="b-prof" data-r><div class="b-ava">О<i>6</i></div><div><h1 class="b-h2">Олена</h1><span class="b-pill">Ліга: Срібна 🥈</span></div><div class="b-flame"><span>🔥</span><b data-count="' + S.streak + '">0</b><small>днів</small></div></div>' +
      '<div class="b-dgrid"><div class="b-card quests" data-r><h3>Щоденні квести</h3>' + [['Пройди 3 рівні', 2, 3, '🎯'], ['Збери 50 монет', 34, 50, '🪙'], ['Повтори 10 слів', 10, 10, '🔁']].map(function (q) { return '<div class="b-q' + (q[1] >= q[2] ? ' ok' : '') + '"><span>' + q[3] + '</span><div><b>' + q[0] + '</b><div class="b-bar"><i style="width:' + q[1] / q[2] * 100 + '%;--c:#b8f34a"></i></div></div><em>' + q[1] + '/' + q[2] + '</em></div>'; }).join('') + '</div>' +
      '<a class="b-card cont" href="#/lesson/hp/8" data-r><img src="' + C[0].art + '" alt=""><div><small>Продовжити</small><b>Гаррі Поттер · рівень 8</b></div><span class="b-play">▶</span></a>' +
      '<div class="b-card" data-r><h3>Статистика</h3><div class="b-mini"><div><b data-count="' + S.xp + '">0</b><span>XP</span></div><div><b data-count="' + S.words + '">0</b><span>слів</span></div><div><b data-count="7">0</b><span>рівнів</span></div></div></div>' +
      '<div class="b-card league" data-r><h3>Ліга тижня</h3>' + [['Марко', 2140], ['Олена (ти)', 1980], ['Ія', 1720], ['Тарас', 1500], ['Зоя', 1210]].map(function (r, i) { return '<div class="b-lr' + (i === 1 ? ' me' : '') + '"><span>' + (i + 1) + '</span><b>' + r[0] + '</b><em>' + r[1] + ' XP</em></div>'; }).join('') + '</div>' +
      '<div class="b-card ach" data-r><h3>Досягнення</h3><div class="b-badges">' + [['🥚', 'Перше яйце', 1], ['🔥', '7 днів', 1], ['🎯', '100% урок', 1], ['👑', 'Перший бос', 1], ['📚', '100 слів', 1], ['🌍', '3 мови', 0], ['💎', 'Легенда', 0], ['🏆', 'Кубок', 0]].map(function (b) { return '<div class="b-badge' + (b[2] ? '' : ' lock') + '"><span>' + b[0] + '</span><small>' + b[1] + '</small></div>'; }).join('') + '</div></div></div></section>';
  };

  V.pricing = function () {
    return '<section class="b-sec top center"><h1 class="b-h2">Відкрий скарбниці</h1><p class="b-sub">Платиш один раз — світ твій назавжди.</p><div class="b-chests">' +
      '<div class="b-chestcard" data-r><div class="b-chest">📦</div><h3>Один світ</h3><b>49–69 zł</b><ul><li>36 рівнів і боси</li><li>Спутник і лавка</li><li>Сертифікат</li></ul><a class="b-btn" href="#/catalog">Обрати світ</a></div>' +
      '<div class="b-chestcard gold" data-r><div class="b-badge-top">ВИГІДНО</div><div class="b-chest">🧰</div><h3>Усі світи</h3><b>149 zł</b><ul><li>10 світів і всі нові</li><li>3 мови</li><li>Подарунок другу −20 %</li></ul><a class="b-btn lime" href="#/login">Забрати все</a></div></div></section>';
  };
  V.login = function () {
    return '<section class="b-start"><div class="b-start-pets">' + C.slice(0, 5).map(function (c, i) { return '<div style="--i:' + i + '">' + M.pet(c, 2, 'happy') + '</div>'; }).join('') + '</div><div class="b-start-card" data-r><h1 class="b-h2">Продовжити гру</h1><input placeholder="Пошта" type="email" aria-label="Пошта"><input placeholder="Пароль" type="password" aria-label="Пароль"><a class="b-btn lime" href="#/cabinet">▶ Увійти</a><p>Новий гравець? <a href="#/cabinet">Створити персонажа</a></p></div></section>';
  };

  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', '<header class="b-head"><a href="#/" class="b-logo"><i>▶</i>MoviLang</a><nav><a href="#/catalog" data-nav="catalog">🗺️ Світи</a><a href="#/world/hp" data-nav="world">🐣 Спутник</a><a href="#/cabinet" data-nav="cabinet">🏆 Профіль</a><a href="#/pricing" data-nav="pricing">💎 Тарифи</a></nav><div class="b-hud"><span>🔥 12</span><span>🪙 <b class="b-hc">' + M.ST.coins + '</b></span></div><a class="b-btn sm lime" href="#/login">Грати</a></header>' +
      '<nav class="b-tabbar"><a href="#/" data-nav="home"><span>🏠</span>Дім</a><a href="#/catalog" data-nav="catalog"><span>🗺️</span>Світи</a><a href="#/lesson/hp/1" data-nav="lesson" class="b-tab-play"><span>▶</span></a><a href="#/world/hp" data-nav="world"><span>🐣</span>Спутник</a><a href="#/cabinet" data-nav="cabinet"><span>🏆</span>Профіль</a></nav>');
    M.start('b');
  });
})();
