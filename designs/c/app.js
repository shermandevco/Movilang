/* Концепт C · «Студія»: преміальний мінімалізм — бенто, кінематографічний плеєр-урок, сюжетний скрол, світла/темна тема */
(function () {
  var M = ML, e = M.esc, V = M.views, C = M.COURSES;
  function tile(cls, inner, attrs) { return '<div class="c-tile ' + (cls || '') + '" data-r ' + (attrs || '') + '>' + inner + '</div>'; }

  V.home = function () {
    return '<section class="c-hero"><div class="c-eyebrow" data-r>Англійська · Польська · Українська</div><h1 class="c-h1"><span class="c-line"><span>Кіно —</span></span><span class="c-line"><span>найкращий</span></span><span class="c-line"><span class="c-grad">підручник.</span></span></h1>' +
      '<p class="c-lead" data-r>Сцени з улюблених фільмів і серіалів перетворюються на короткі уроки. 10 хвилин на день — і ти розумієш мову, як героїв.</p>' +
      '<div class="c-cta" data-r><a class="c-btn mag" href="#/lesson/hp/1">Спробувати безкоштовно</a><a class="c-btn ghost" href="#/catalog">Переглянути каталог</a></div>' +
      '<div class="c-player" data-r><img src="' + C[0].art + '" alt=""><div class="c-player-sh"></div><button class="c-play" aria-label="Відтворити">▶</button><div class="c-sub" id="cSub"><span class="c-sub-en"></span><span class="c-sub-uk"></span></div><div class="c-scrub"><i></i></div></div></section>' +
      '<section class="c-rail"><div class="c-rail-in">' + C.concat(C).map(function (c) { return '<a href="#/course/' + c.id + '" class="c-rail-c"><img src="' + c.art + '" alt="" loading="lazy"><span>' + e(c.s) + '</span></a>'; }).join('') + '</div></section>' +
      '<section class="c-story"><div class="c-story-l">' + [['01', 'Дивишся сцену', 'Короткий опис епізоду й живі репліки. Будь-яке слово — переклад одним дотиком.'], ['02', 'Граєш у шість міні-ігор', 'Вибір, пропуск, порядок слів, аудіо, пари. Кожна — 20 секунд.'], ['03', 'Пишеш героєві', 'Лист персонажу — і він відповідає у своєму стилі. Слова повертаються в повтореннях.']].map(function (x, i) {
        return '<div class="c-step" data-step="' + i + '"><span>' + x[0] + '</span><h2>' + x[1] + '</h2><p>' + x[2] + '</p></div>'; }).join('') + '</div>' +
      '<div class="c-story-r"><div class="c-phone"><div class="c-phone-s" id="cPhone">' + phone(0) + '</div></div></div></section>' +
      '<section class="c-sec"><h2 class="c-h2" data-r>Усе, що потрібно. Нічого зайвого.</h2><div class="c-bento">' +
      tile('w2 h2 spot', '<div class="c-pet-hero">' + M.pet(C[0], 2, 'happy') + '</div><h3>Спутник, що росте разом з тобою</h3><p>Яйце → малюк → дорослий → легенда. Одяг, корм і слово дня.</p>') +
      tile('spot', '<b class="c-big" data-count="360">0</b><p>сцен-уроків у 10 курсах</p>') +
      tile('spot', '<b class="c-big">3</b><p>мови навчання й інтерфейсу</p>') +
      tile('w2 spot', '<h3>Переклад під пальцем</h3><p class="c-demo">«Could you <button class="l-w" data-t="дістати, принести">grab</button> me a <button class="l-w" data-t="серветка">napkin</button>?»</p>') +
      tile('spot', '<h3>🔥 Серії</h3><p>Заморозка рятує, якщо пропустив день.</p>') +
      tile('spot', '<h3>🏆 Кубок місяця</h3><p>Монети йдуть у скарбницю твоєї фракції.</p>') + '</div></section>' +
      '<section class="c-sec c-final" data-r><h2 class="c-h1 sm">Перша сцена — <span class="c-grad">безкоштовно.</span></h2><a class="c-btn mag big" href="#/lesson/hp/1">Почати зараз</a></section>' + foot();
  };
  function phone(k) {
    return [
      '<img src="' + C[0].art + '" class="c-ph-bg" alt=""><div class="c-ph-sub"><b>One morning, a letter <u>arrived</u>.</b><small>Одного ранку прийшов лист.</small></div>',
      '<div class="c-ph-q"><small>Обери слово</small><b>The boy ___ the letter.</b><i class="ok">found</i><i>find</i><i>finding</i></div>',
      '<div class="c-ph-chat"><div class="me">Dear Harry, I loved the scene with the owl!</div><div class="him">Thanks! That owl is a bit dramatic, though. What would you send by owl?</div></div>'][k];
  }
  V.after_home = function () {
    var s = M.$('#cSub'); if (s) { var lines = [['One morning, a letter arrived.', 'Одного ранку прийшов лист.'], ['The envelope was heavy.', 'Конверт був важкий.'], ['And the ink was green.', 'А чорнило — зелене.']], k = 0;
      var set = function () { if (!document.body.contains(s)) return clearInterval(window.cSubT); s.classList.remove('on'); setTimeout(function () { M.$('.c-sub-en', s).textContent = lines[k][0]; M.$('.c-sub-uk', s).textContent = lines[k][1]; s.classList.add('on'); k = (k + 1) % lines.length; }, 300); };
      set(); clearInterval(window.cSubT); window.cSubT = setInterval(set, 2800); M.$('.c-play').onclick = function () { M.speak(lines[(k + 2) % 3][0]); }; }
    var steps = M.$$('.c-step'), ph = M.$('#cPhone');
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { steps.forEach(function (x) { x.classList.toggle('on', x === en.target); }); ph.classList.remove('sw'); void ph.offsetWidth; ph.classList.add('sw'); ph.innerHTML = phone(+en.target.dataset.step); } }); }, {threshold:.6});
    steps.forEach(function (x) { io.observe(x); });
    words();
  };

  V.catalog = function () {
    var f = C[2];
    return '<section class="c-sec top"><h1 class="c-h1 sm">Каталог</h1><a class="c-feat" href="#/course/' + f.id + '" data-r><img src="' + f.art + '" alt=""><div><span class="c-tag">Прем’єра</span><h2>' + e(f.t) + '</h2><p>' + e(f.desc) + '</p><span class="c-btn sm">Дивитись курс →</span></div></a>' +
      '<div class="c-seg" role="tablist">' + ['Усі', 'A2', 'B1', 'B2', 'Фільми', 'Серіали'].map(function (x, i) { return '<button class="' + (i ? '' : 'on') + '" data-f="' + x + '">' + x + '</button>'; }).join('') + '<i class="c-seg-i"></i></div>' +
      '<div class="c-grid">' + C.map(function (c) { return '<a class="c-card spot" href="#/course/' + c.id + '" data-r><div class="c-card-i"><img src="' + c.art + '" alt="" loading="lazy"></div><div class="c-card-t"><small>' + e(c.type) + ' · ' + e(c.lvl) + '</small><b>' + e(c.s) + '</b><span>' + c.n + ' уроків · ' + c.price + ' zł</span></div></a>'; }).join('') + '</div></section>' + foot();
  };
  V.after_catalog = function () {
    var seg = M.$('.c-seg'), ind = M.$('.c-seg-i'), bs = M.$$('button', seg);
    function place(b) { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)'; }
    place(bs[0]);
    bs.forEach(function (b) { b.onclick = function () { bs.forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); place(b); var f = b.dataset.f;
      M.$$('.c-card').forEach(function (el, i) { var c = C[i], ok = f === 'Усі' || c.lvl.indexOf(f) > -1 || (f === 'Фільми' && c.type === 'Фільм') || (f === 'Серіали' && c.type === 'Серіал'); el.classList.toggle('hide', !ok); }); }; });
  };

  V.course = function (id) {
    var c = M.course(id), L = M.lessons(c), done = M.ST.done[c.id] || 0;
    return '<section class="c-chero"><img src="' + c.art + '" alt="" class="c-chero-bg"><div class="c-chero-in"><span class="c-tag">' + e(c.type) + ' · ' + e(c.lvl) + ' · ' + c.n + ' уроків</span><h1 class="c-h1 sm">' + e(c.t) + '</h1><p class="c-lead">' + e(c.desc) + '</p>' +
      '<div class="c-cta"><a class="c-btn mag" href="#/lesson/' + c.id + '/' + (done + 1) + '">' + (done ? 'Продовжити · урок ' + (done + 1) : 'Перший урок безкоштовно') + '</a><a class="c-btn ghost" href="#/pricing">Купити · ' + c.price + ' zł</a></div>' +
      '<div class="c-chips"><span><b>' + done + '/' + c.n + '</b> пройдено</span><span><b>~8 хв</b> урок</span><span><b>' + c.cur + '</b> ' + e(c.curName) + '</span></div></div></section>' +
      '<section class="c-sec"><div class="c-row-h"><h2 class="c-h2" data-r>Розділи</h2><div class="c-arrows"><button id="cPrev" aria-label="Назад">←</button><button id="cNext" aria-label="Вперед">→</button></div></div><div class="c-chapters" id="cCh">' + M.ARCS.map(function (a, k) {
        return '<div class="c-chap spot" data-r><span class="c-chap-n">' + String(k + 1).padStart(2, '0') + '</span><h3>' + e(a) + '</h3><ol>' + L.slice(k * 6, k * 6 + 6).map(function (l) { var st = l.i < done ? 'done' : l.i === done ? 'now' : ''; return '<li class="' + st + '"><a href="#/lesson/' + c.id + '/' + l.n + '"><i>' + (st === 'done' ? '✓' : l.n) + '</i><span>' + e(l.t) + '</span>' + (l.boss ? '<em>бос</em>' : '') + '</a></li>'; }).join('') + '</ol><div class="c-chap-b"><i style="width:' + Math.max(0, Math.min(6, done - k * 6)) / 6 * 100 + '%"></i></div></div>'; }).join('') + '</div></section>' +
      '<section class="c-sec"><div class="c-bento">' + tile('w2 spot c-wtile', '<div class="c-wpet">' + M.pet(c, 2, 'happy') + '</div><div><h3>Світ курсу</h3><p>' + e(c.petName) + ', лавка й кубок місяця.</p><a class="c-btn sm" href="#/world/' + c.id + '">Відкрити →</a></div>') +
      tile('spot', '<h3>Сертифікат</h3><p>Після фінального квесту — іменний PDF із рівнем.</p>') + tile('spot', '<h3>Чат із героями</h3><p>Пиши листи персонажам — вони відповідають.</p>') + '</div></section>' + foot();
  };
  V.after_course = function () { var ch = M.$('#cCh'); M.$('#cNext').onclick = function () { ch.scrollBy({left:ch.clientWidth * .8, behavior:'smooth'}); }; M.$('#cPrev').onclick = function () { ch.scrollBy({left:-ch.clientWidth * .8, behavior:'smooth'}); }; };

  V.lesson = function (id, n) {
    var c = M.course(id);
    return '<div class="c-stage"><img src="' + c.art + '" class="c-stage-bg" alt=""><div class="c-stage-sh"></div><div class="c-lesson"><div class="c-ltop"><a href="#/course/' + c.id + '" class="c-x" aria-label="Закрити">✕</a><div class="c-ltitle"><small>Урок ' + (n || 1) + ' · ' + e(c.s) + '</small><b>' + e(M.LESSON.title) + '</b></div><span class="c-lh">♥ <b data-hearts>5</b></span></div>' +
      '<div data-task class="c-task"></div><div data-foot class="l-foot"></div><div class="c-timeline"><i data-prog></i>' + [1, 2, 3, 4, 5].map(function (k) { return '<s style="left:' + k / 6 * 100 + '%"></s>'; }).join('') + '</div></div></div>';
  };
  V.after_lesson = function (id) {
    var c = M.course(id);
    M.lessonEngine(M.$('.c-lesson'), {okText:'Точно.', badText:'Не зовсім.', finish:function (p) { return '<div class="c-fin"><div class="c-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="t"/><circle cx="60" cy="60" r="52" class="v" style="stroke-dashoffset:' + (327 - 327 * p / 100) + '"/></svg><b>' + p + '%</b></div><h2>Сцену завершено</h2><p>+25 ' + c.cur + ' · +1 день серії · 6 нових слів</p><div class="c-cta"><a class="c-btn mag" href="#/course/' + c.id + '">Наступний урок</a><a class="c-btn ghost" href="#/world/' + c.id + '">До спутника</a></div></div>'; }});
  };

  V.world = function (id) {
    var c = M.course(id), S = M.ST;
    return '<section class="c-sec top"><span class="c-tag">' + e(c.s) + '</span><h1 class="c-h1 sm">Світ курсу</h1><div class="c-bento world">' +
      tile('w2 h2 spot c-petbox', '<div class="c-petbig" id="cPet">' + M.pet(c, 2, 'happy') + '</div><div class="c-petinfo"><small>Спутник · рівень 6</small><h3>' + e(c.petName) + '</h3><div class="c-xp"><i style="width:62%"></i></div><p>Слово дня: <b>brave</b> — хоробрий</p><div class="c-cta"><button class="c-btn sm" id="cFeed">Нагодувати · ' + c.cur + ' 8</button></div></div>') +
      tile('spot', '<small>Гаманець</small><b class="c-big"><span id="cCoins">' + S.coins + '</span></b><p>' + c.cur + ' ' + e(c.curName) + '</p>') +
      tile('spot c-cuptile', '<small>Кубок місяця</small>' + [['Ґрифіндор', 1240, '#c4302b'], ['Рейвенклов', 980, '#3b6fd4'], ['Слизерин', 610, '#2e8b57']].map(function (x) { return '<div class="c-cupr"><span style="--fc:' + x[2] + '"></span><b>' + x[0] + '</b><em>' + x[1] + '</em></div>'; }).join('')) +
      [['📜', 'Підказка', 12], ['⏳', 'Заморозка серії', 50], ['🧪', 'Бустер ×2', 45], ['🧣', 'Шарф', 80]].map(function (x) { return tile('spot c-shopt', '<span class="c-si">' + x[0] + '</span><b>' + x[1] + '</b><button class="c-btn sm ghost" data-p="' + x[2] + '">' + c.cur + ' ' + x[2] + '</button>'); }).join('') + '</div></section>' + foot();
  };
  V.after_world = function () {
    function buy(p) { var el = M.$('#cCoins'); if (M.ST.coins < p) return false; el.dataset.from = M.ST.coins; M.ST.coins -= p; M.save(); M.count(el, M.ST.coins, 500); return true; }
    M.$('#cFeed').onclick = function () { if (buy(8)) { var p = M.$('#cPet'); p.classList.remove('eat'); void p.offsetWidth; p.classList.add('eat'); } };
    M.$$('.c-shopt .c-btn').forEach(function (b) { b.onclick = function () { if (buy(+b.dataset.p)) { b.textContent = '✓ Куплено'; b.disabled = true; } }; });
  };

  V.cabinet = function () {
    var S = M.ST, wk = [3, 5, 2, 6, 4, 7, 3];
    return '<section class="c-sec top"><h1 class="c-h1 sm">Привіт, Олено.</h1><div class="c-bento">' +
      '<a class="c-tile w3 spot c-cont" href="#/lesson/hp/8" data-r><img src="' + C[0].art + '" alt=""><div><small>Продовжити</small><h3>Гаррі Поттер · урок 8</h3><p>Поїзд на північ · Past Continuous · 9 хв</p></div><span class="c-playbtn">▶</span></a>' +
      tile('spot c-streak', '<div class="c-ring sm"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="t"/><circle cx="60" cy="60" r="52" class="v" style="stroke-dashoffset:109"/></svg><b data-count="' + S.streak + '">0</b></div><p>днів поспіль · мета 2/3 сьогодні</p>') +
      tile('w2 spot', '<h3>Цей тиждень</h3><div class="c-bars">' + wk.map(function (v, i) { return '<div><i style="--h:' + v / 7 * 100 + '%"></i><span>' + ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'][i] + '</span></div>'; }).join('') + '</div>') +
      tile('spot', '<b class="c-big" data-count="' + S.words + '">0</b><p>слів вивчено</p>') +
      tile('spot', '<b class="c-big" data-count="' + S.xp + '">0</b><p>очок досвіду</p>') +
      tile('w2 spot', '<h3>Повторення · 12 слів</h3><div class="c-flash" id="cFlash"><b>envelope</b><span>конверт</span></div><p class="c-mute">Торкнись картки, щоб перевернути</p>') + '</div></section>' + foot();
  };
  V.after_cabinet = function () { var f = M.$('#cFlash'); f.onclick = function () { f.classList.toggle('flip'); M.speak('envelope'); }; };

  V.pricing = function () {
    return '<section class="c-sec top center"><h1 class="c-h1 sm">Один раз. <span class="c-grad">Назавжди.</span></h1><p class="c-lead">Без підписок і автоплатежів.</p><div class="c-prices">' +
      '<div class="c-price spot" data-r><small>Один курс</small><b>49–69 zł</b><ul><li>36 уроків-сцен</li><li>Спутник і лавка</li><li>Сертифікат</li></ul><a class="c-btn ghost" href="#/catalog">Обрати курс</a></div>' +
      '<div class="c-price spot hot" data-r><small>Усі курси</small><b>149 zł</b><ul><li>10 курсів і всі нові</li><li>3 мови</li><li>Подарунок другу −20 %</li></ul><a class="c-btn mag" href="#/login">Отримати доступ</a></div></div></section>' + foot();
  };
  V.login = function () {
    return '<section class="c-auth"><div class="c-auth-l">' + C.slice(0, 6).map(function (c, i) { return '<img src="' + c.art + '" alt="" style="--i:' + i + '">'; }).join('') + '</div><div class="c-auth-r" data-r><h1 class="c-h2">З поверненням.</h1><label>Пошта<input type="email" placeholder="you@mail.com"></label><label>Пароль<input type="password" placeholder="••••••••"></label><a class="c-btn mag" href="#/cabinet">Увійти</a><p class="c-mute">Ще немає акаунта? <a href="#/cabinet">Створити</a></p></div></section>';
  };

  function foot() { return '<footer class="c-foot"><b>MoviLang</b><nav><a href="#/catalog">Каталог</a><a href="#/pricing">Тарифи</a><a href="#/cabinet">Кабінет</a></nav><span>© 2026</span></footer>'; }
  function words() { M.$$('.c-demo .l-w').forEach(function (b) { b.onclick = function () { M.$$('.l-tip').forEach(function (x) { x.remove(); }); var t = document.createElement('span'); t.className = 'l-tip'; t.textContent = b.dataset.t; b.appendChild(t); M.speak(b.firstChild.textContent); }; }); }

  document.addEventListener('DOMContentLoaded', function () {
    var th = localStorage.getItem('mlc_theme') || 'dark'; document.documentElement.dataset.theme = th;
    document.body.insertAdjacentHTML('afterbegin', '<header class="c-head"><a href="#/" class="c-logo">MoviLang<sup>®</sup></a><nav><a href="#/catalog" data-nav="catalog">Каталог</a><a href="#/world/hp" data-nav="world">Світ курсу</a><a href="#/pricing" data-nav="pricing">Тарифи</a><a href="#/cabinet" data-nav="cabinet">Кабінет</a></nav><button class="c-theme" id="cTheme" aria-label="Тема">◐</button><a class="c-btn sm" href="#/login">Увійти</a></header>' +
      '<nav class="c-dock"><a href="#/" data-nav="home">Головна</a><a href="#/catalog" data-nav="catalog">Каталог</a><a href="#/lesson/hp/1" data-nav="lesson">Урок</a><a href="#/cabinet" data-nav="cabinet">Кабінет</a></nav>');
    M.$('#cTheme').onclick = function () { var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; localStorage.setItem('mlc_theme', t); };
    /* прожектор під курсором і «магнітні» кнопки */
    document.addEventListener('pointermove', function (ev) {
      var s = ev.target.closest && ev.target.closest('.spot'); if (s) { var r = s.getBoundingClientRect(); s.style.setProperty('--mx', ev.clientX - r.left + 'px'); s.style.setProperty('--my', ev.clientY - r.top + 'px'); }
      var m = ev.target.closest && ev.target.closest('.mag'); if (m) { var q = m.getBoundingClientRect(); m.style.transform = 'translate(' + (ev.clientX - q.left - q.width / 2) * .18 + 'px,' + (ev.clientY - q.top - q.height / 2) * .25 + 'px)'; }
    }, {passive:true});
    document.addEventListener('pointerout', function (ev) { var m = ev.target.closest && ev.target.closest('.mag'); if (m && !m.contains(ev.relatedTarget)) m.style.transform = ''; });
    var hd = M.$('.c-head'); addEventListener('scroll', function () { hd.classList.toggle('scr', scrollY > 10); }, {passive:true});
    M.start('c');
  });
})();
