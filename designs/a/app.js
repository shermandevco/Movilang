/* Концепт A · «Сценарій»: редакційний стиль, мова кіносценарію, папір, маркер, друкарська машинка */
(function () {
  var M = ML, e = M.esc, V = M.views, C = M.COURSES;
  function shell(inner) { return inner; }
  function scene(txt) { return '<div class="a-slug">' + e(txt) + '</div>'; }
  function cover(c, i) {
    return '<a class="a-cover" href="#/course/' + c.id + '" data-r style="--c:' + c.color + ';--rot:' + ((i % 3) - 1) * 1.4 + 'deg"><div class="a-cover-img"><img src="' + c.art + '" alt="" loading="lazy"></div>' +
      '<div class="a-cover-t"><span class="a-stamp">' + e(c.lvl) + '</span><small>' + e(c.type) + ' · ' + c.n + ' сцен</small><b>' + e(c.s) + '</b><em>' + e(c.tag) + '</em></div></a>';
  }

  V.home = function () {
    return '<section class="a-hero"><div class="a-hero-l">' +
      '<div class="a-fade">FADE IN:</div>' + scene('INT. ТВОЯ КІМНАТА — ВЕЧІР') +
      '<h1 class="a-h1">Вчи мову так, ніби граєш <mark class="a-hl">головну роль</mark>.</h1>' +
      '<p class="a-type" data-type="Англійська, польська й українська — через сцени з фільмів і серіалів. 10 хвилин на день, одна сцена, одна тема граматики."></p>' +
      '<div class="a-cta"><a class="a-btn" href="#/lesson/hp/1">Зіграти першу сцену →</a><a class="a-btn ghost" href="#/catalog">Обрати фільм</a></div>' +
      '<div class="a-meta"><span><b data-count="10">0</b> курсів</span><span><b data-count="360">0</b> сцен</span><span><b data-count="3">0</b> мови</span></div></div>' +
      '<div class="a-hero-r"><div class="a-deck">' + C.slice(0, 5).map(function (c, i) { return '<a href="#/course/' + c.id + '" class="a-card" style="--i:' + i + '"><img src="' + c.art + '" alt=""><span>' + e(c.s) + '</span></a>'; }).join('') + '</div></div></section>' +
      '<div class="a-strip"><div class="a-strip-in">' + C.concat(C).map(function (c) { return '<span>' + e(c.s) + '</span><i>✦</i>'; }).join('') + '</div></div>' +
      '<section class="a-sec">' + scene('СЦЕНА 2. ЯК ЦЕ ПРАЦЮЄ') + '<h2 class="a-h2">Три дії. Як у кіно.</h2><div class="a-acts">' +
      [['I', 'Дивишся сцену', 'Короткий опис епізоду і живі фрази персонажів. Торкнись будь-якого слова — і побачиш переклад.'],
       ['II', 'Граєш роль', 'Шість коротких завдань: обираєш, вписуєш, складаєш речення, слухаєш, шукаєш пари.'],
       ['III', 'Пишеш свою репліку', 'Лист герою — і він відповідає. Слова з уроку повертаються в повтореннях.']].map(function (x) {
        return '<article class="a-act" data-r><span class="a-act-n">ДІЯ ' + x[0] + '</span><h3>' + x[1] + '</h3><p>' + x[2] + '</p></article>'; }).join('') + '</div></section>' +
      '<section class="a-sec a-try">' + scene('СЦЕНА 3. СПРОБУЙ ПРЯМО ЗАРАЗ') + '<div class="a-try-in" data-r><div class="a-page"><div class="a-page-h">ІНТ. КАВ’ЯРНЯ — РАНОК</div>' +
      '<p class="a-char">ОФІЦІАНТКА</p><p class="a-line">Morning! The <button class="l-w" data-t="звичайне, як завжди">usual</button>?</p>' +
      '<p class="a-char">ГІСТЬ</p><p class="a-line">Yes, please. And could you <button class="l-w" data-t="дістати, принести">grab</button> me a <button class="l-w" data-t="серветка">napkin</button>?</p>' +
      '<p class="a-dir">(Вона усміхається і зникає за стійкою.)</p></div><div class="a-try-t"><h3>Торкнись підкресленого слова</h3><p>Так виглядає кожна сцена: оригінальні діалоги, переклад під пальцем, озвучка носієм. Жодних сухих таблиць.</p><a class="a-btn" href="#/lesson/hp/1">Відкрити повний урок</a></div></div></section>' +
      '<section class="a-sec">' + scene('СЦЕНА 4. СЬОГОДНІ В ПРОКАТІ') + '<div class="a-row-h"><h2 class="a-h2">Обери свій фільм</h2><a href="#/catalog" class="a-link">Увесь каталог →</a></div><div class="a-covers">' + C.slice(0, 4).map(cover).join('') + '</div></section>' +
      '<section class="a-sec a-final" data-r><div class="a-fade">CUT TO:</div><h2 class="a-h2">Перша сцена — безкоштовно.</h2><p>Без картки. Без підписки. Просто натисни «мотор».</p><a class="a-btn big" href="#/lesson/hp/1">Мотор! 🎬</a></section>' + foot();
  };
  V.after_home = function () { typewriter(); words(); };

  V.catalog = function () {
    return '<section class="a-sec a-top">' + scene('КАТАЛОГ · 10 ФІЛЬМІВ І СЕРІАЛІВ') + '<h1 class="a-h1 sm">Що дивимось сьогодні?</h1>' +
      '<div class="a-filters"><input class="a-search" placeholder="Пошук фільму…" aria-label="Пошук"><div class="a-chips">' + ['Усі', 'A2', 'B1', 'B2', 'Фільми', 'Серіали'].map(function (x, i) { return '<button class="a-chip' + (i ? '' : ' on') + '" data-f="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<div class="a-covers grid">' + C.map(cover).join('') + '</div></section>' + foot();
  };
  V.after_catalog = function () {
    var chips = M.$$('.a-chip'), q = M.$('.a-search');
    function apply() { var f = (M.$('.a-chip.on') || {}).dataset.f || 'Усі', s = q.value.toLowerCase();
      M.$$('.a-cover').forEach(function (el, i) { var c = C[i], ok = (f === 'Усі' || c.lvl.indexOf(f) > -1 || (f === 'Фільми' && c.type === 'Фільм') || (f === 'Серіали' && c.type === 'Серіал')) && (!s || c.t.toLowerCase().indexOf(s) > -1); el.classList.toggle('hide', !ok); }); }
    chips.forEach(function (b) { b.onclick = function () { chips.forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); apply(); }; }); q.oninput = apply;
  };

  V.course = function (id) {
    var c = M.course(id), L = M.lessons(c), done = M.ST.done[c.id] || 0;
    return '<section class="a-course" style="--c:' + c.color + '"><div class="a-course-img" data-r><img src="' + c.art + '" alt=""><span class="a-stamp big">' + e(c.lvl) + '</span></div><div class="a-course-t">' +
      scene((c.type === 'Фільм' ? 'ФІЛЬМ' : 'СЕРІАЛ') + ' · ' + c.n + ' СЦЕН · ' + e(c.tag.toUpperCase())) + '<h1 class="a-h1 sm">' + e(c.t) + '</h1><p class="a-logline"><b>Логлайн:</b> ' + e(c.desc) + '</p>' +
      '<div class="a-prog"><div class="a-prog-b"><i style="width:' + Math.round(done / c.n * 100) + '%"></i></div><span>' + done + ' / ' + c.n + ' сцен зіграно</span></div>' +
      '<div class="a-cta"><a class="a-btn" href="#/lesson/' + c.id + '/' + (done + 1) + '">' + (done ? 'Продовжити: сцена ' + (done + 1) : 'Безкоштовна сцена 1') + ' →</a><a class="a-btn ghost" href="#/pricing">Купити курс · ' + c.price + ' zł</a></div>' +
      '<a class="a-world" href="#/world/' + c.id + '"><span class="a-world-p">' + M.pet(c) + '</span><span><b>Світ курсу</b><small>Твій спутник ' + e(c.petName) + ', лавка й кубок місяця</small></span><em>→</em></a></div></section>' +
      '<section class="a-sec">' + scene('СЦЕНАРІЙ КУРСУ') + '<div class="a-toc">' + M.ARCS.map(function (a, k) {
        return '<details class="a-actbox" ' + (k === Math.floor(done / 6) ? 'open' : '') + ' data-r><summary><span>АКТ ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][k] + '</span><b>' + e(a) + '</b><em>' + Math.max(0, Math.min(6, done - k * 6)) + '/6</em></summary><ol>' +
          L.slice(k * 6, k * 6 + 6).map(function (l) { var st = l.i < done ? 'done' : l.i === done ? 'now' : 'lock'; return '<li class="' + st + (l.boss ? ' boss' : '') + '"><a href="#/lesson/' + c.id + '/' + l.n + '"><span class="a-n">' + String(l.n).padStart(2, '0') + '</span><span class="a-lt">' + e(l.t) + '</span><span class="a-lg">' + e(l.g) + '</span><span class="a-lm">' + (st === 'done' ? '✓' : st === 'now' ? '▶' : l.min + ' хв') + '</span></a></li>'; }).join('') + '</ol></details>';
      }).join('') + '</div></section>' + foot();
  };

  V.lesson = function (id, n) {
    var c = M.course(id);
    return '<div class="a-lesson" style="--c:' + c.color + '"><div class="a-lbar"><a href="#/course/' + c.id + '" class="a-x" aria-label="Закрити">✕</a><div class="a-lprog"><i data-prog></i></div><span class="a-hearts">♥ <b data-hearts>5</b></span></div>' +
      '<div class="a-sheet">' + scene('СЦЕНА ' + (n || 1) + '. ' + M.LESSON.title.toUpperCase()) + '<div data-task class="a-task"></div></div><div data-foot class="l-foot"></div></div>';
  };
  V.after_lesson = function (id) {
    var c = M.course(id);
    M.lessonEngine(M.$('.a-lesson'), {okText:'Знято з першого дубля!', badText:'Ще один дубль', onRight:function () { M.ST.coins += 3; M.save(); },
      finish:function (p) { return '<div class="a-fin">' + scene('КІНЕЦЬ СЦЕНИ') + '<h2 class="a-h1 sm">' + p + '% — браво!</h2><p>+25 ' + c.cur + ' ' + e(c.curName) + ' · +1 день серії 🔥</p><div class="a-fin-p">' + M.pet(c, 2, 'happy') + '</div><div class="a-cta"><a class="a-btn" href="#/course/' + c.id + '">До сценарію курсу</a><a class="a-btn ghost" href="#/world/' + c.id + '">До спутника</a></div></div>'; }});
  };

  V.world = function (id) {
    var c = M.course(id), S = M.ST;
    return '<section class="a-sec a-top" style="--c:' + c.color + '">' + scene('СВІТ КУРСУ · ' + e(c.s.toUpperCase())) + '<h1 class="a-h1 sm">Твій куточок у історії</h1>' +
      '<div class="a-desk"><div class="a-pet-card" data-r><div class="a-pet-big">' + M.pet(c, 2, 'happy', true) + '</div><div class="a-bubble">Слово дня: <b>brave</b> — хоробрий</div><h3>' + e(c.petName) + ' · рівень 6</h3><div class="a-xp"><i style="width:62%"></i></div><small>ще 40 XP до наступної форми</small>' +
      '<div class="a-cta"><button class="a-btn" id="aFeed">Нагодувати · ' + c.cur + ' 8</button></div></div>' +
      '<div class="a-wallet" data-r><small>ГАМАНЕЦЬ</small><b><span id="aCoins">' + S.coins + '</span> ' + c.cur + '</b><em>' + e(c.curName) + '</em><div class="a-cup"><h4>Кубок місяця</h4>' +
      [['Ґрифіндор', 1240, '#c4302b'], ['Рейвенклов', 980, '#3b6fd4'], ['Слизерин', 610, '#2e8b57'], ['Гафелпаф', 420, '#d9a400']].map(function (x, i) { return '<div class="a-cup-r"><span>' + (i ? i + 1 : '👑') + '</span><b>' + x[0] + '</b><i style="--w:' + x[1] / 12.4 + '%;--fc:' + x[2] + '"></i><em>' + x[1] + '</em></div>'; }).join('') + '</div></div></div>' +
      '<h2 class="a-h2" data-r>Реквізит у лавці</h2><div class="a-props">' + [['📜', 'Шпаргалка', 'Прибирає половину неправильних відповідей', 12], ['⏳', 'Маховик часу', 'Рятує серію, якщо пропустиш день', 50], ['🧪', 'Зілля удачі', 'Наступний урок — подвійні монети', 45], ['🧣', 'Шарф факультету', 'Одяг для спутника', 80], ['🕯️', 'Тема «Великий зал»', 'Оформлення уроків', 260], ['🐸', 'Стікери', 'Для чатів із героями', 30]].map(function (x) {
        return '<div class="a-prop" data-r><span>' + x[0] + '</span><div><b>' + x[1] + '</b><small>' + x[2] + '</small></div><button class="a-buy" data-p="' + x[3] + '">' + c.cur + ' ' + x[3] + '</button></div>'; }).join('') + '</div></section>' + foot();
  };
  V.after_world = function () {
    var feed = M.$('#aFeed'); if (feed) feed.onclick = function () { var p = M.$('.a-pet-big'); p.classList.remove('eat'); void p.offsetWidth; p.classList.add('eat'); buy(8); };
    M.$$('.a-buy').forEach(function (b) { b.onclick = function () { if (buy(+b.dataset.p)) { b.textContent = '✓ Твоє'; b.disabled = true; b.closest('.a-prop').classList.add('got'); } }; });
    function buy(p) { var el = M.$('#aCoins'); if (M.ST.coins < p) { el.parentNode.classList.add('shake'); setTimeout(function () { el.parentNode.classList.remove('shake'); }, 400); return false; } el.dataset.from = M.ST.coins; M.ST.coins -= p; M.save(); M.count(el, M.ST.coins, 500); return true; }
  };

  V.cabinet = function () {
    var S = M.ST, days = []; for (var i = 0; i < 84; i++) days.push(i > 70 ? 3 : Math.floor(Math.abs(Math.sin(i * 1.7)) * 4));
    return '<section class="a-sec a-top">' + scene('РЕЖИСЕРСЬКИЙ ЩОДЕННИК') + '<h1 class="a-h1 sm">Привіт, Олено 👋</h1>' +
      '<div class="a-dash"><a class="a-cont" href="#/lesson/hp/8" data-r><img src="' + C[0].art + '" alt=""><div><small>ПРОДОВЖИТИ</small><b>Гаррі Поттер · сцена 8</b><span>Поїзд на північ · Past Continuous</span><div class="a-prog-b"><i style="width:20%"></i></div></div><em>▶</em></a>' +
      '<div class="a-stat" data-r><b data-count="' + S.streak + '">0</b><span>днів поспіль 🔥</span></div><div class="a-stat" data-r><b data-count="' + S.xp + '">0</b><span>очок досвіду</span></div><div class="a-stat" data-r><b data-count="' + S.words + '">0</b><span>слів вивчено</span></div>' +
      '<div class="a-goal" data-r><h4>Мета на сьогодні</h4><div class="a-dots">' + [0, 1, 2].map(function (k) { return '<i class="' + (k < S.today ? 'on' : '') + '"></i>'; }).join('') + '</div><p>' + S.today + ' з ' + S.goal + ' сцен. Ще одна — і день зараховано.</p></div>' +
      '<div class="a-heat" data-r><h4>Останні 12 тижнів</h4><div class="a-heat-g">' + days.map(function (d) { return '<i class="h' + d + '"></i>'; }).join('') + '</div></div>' +
      '<div class="a-rev" data-r><h4>Слова на повторення · 12</h4><div class="a-flash" id="aFlash"><div class="a-fl-f">envelope</div><div class="a-fl-b">конверт</div></div><div class="a-cta"><button class="a-btn ghost" id="aNo">Не пам’ятаю</button><button class="a-btn" id="aYes">Знаю</button></div></div>' +
      '<div class="a-mine" data-r><h4>Мої курси</h4>' + C.slice(0, 2).map(function (c) { var d = M.ST.done[c.id] || 0; return '<a href="#/course/' + c.id + '"><img src="' + c.art + '" alt=""><span><b>' + e(c.s) + '</b><small>' + d + '/36</small></span><div class="a-prog-b"><i style="width:' + d / 36 * 100 + '%"></i></div></a>'; }).join('') + '</div></div></section>' + foot();
  };
  V.after_cabinet = function () {
    var W = [['envelope', 'конверт'], ['owl', 'сова'], ['brave', 'хоробрий'], ['ink', 'чорнило']], k = 0, f = M.$('#aFlash');
    f.onclick = function () { f.classList.toggle('flip'); M.speak(W[k][0]); };
    function next() { k = (k + 1) % W.length; f.classList.remove('flip'); f.classList.add('swap'); setTimeout(function () { M.$('.a-fl-f', f).textContent = W[k][0]; M.$('.a-fl-b', f).textContent = W[k][1]; f.classList.remove('swap'); }, 220); }
    M.$('#aYes').onclick = next; M.$('#aNo').onclick = next;
  };

  V.pricing = function () {
    return '<section class="a-sec a-top">' + scene('КАСА') + '<h1 class="a-h1 sm">Квиток на фільм — назавжди.</h1><p class="a-lead">Без підписки. Платиш раз — сцени твої.</p><div class="a-tickets">' +
      '<div class="a-ticket" data-r><div class="a-tk-l"><small>КВИТОК</small><h3>Один курс</h3><b>49–69 zł</b><ul><li>36 сцен і завдань</li><li>Спутник, лавка, кубок</li><li>Сертифікат у кінці</li></ul><a class="a-btn" href="#/catalog">Обрати фільм</a></div><div class="a-tk-r"><span>ADMIT ONE</span></div></div>' +
      '<div class="a-ticket gold" data-r><div class="a-tk-l"><small>АБОНЕМЕНТ</small><h3>Усі курси</h3><b>149 zł</b><ul><li>10 курсів і всі нові</li><li>3 мови навчання</li><li>Подарунок другу −20 %</li></ul><a class="a-btn" href="#/login">Купити абонемент</a></div><div class="a-tk-r"><span>ALL ACCESS</span></div></div></div>' +
      '<div class="a-faq">' + [['Чи потрібно мати сам фільм?', 'Ні. Уроки містять опис сцен і власні навчальні діалоги, а всі завдання ми створюємо самі.'], ['Який рівень потрібен?', 'Від A2. Пройди тест рівня — і ми підкажемо курс.'], ['Чи можна повернути гроші?', 'Так, протягом 14 днів, якщо пройдено менше 3 уроків.']].map(function (x) { return '<details data-r><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>' + foot();
  };

  V.login = function () {
    return '<section class="a-auth"><form class="a-index" data-r><div class="a-hole"></div><small>КАРТКА АКТОРА</small><h2>З поверненням!</h2><label>Пошта<input type="email" placeholder="you@mail.com"></label><label>Пароль<input type="password" placeholder="••••••••"></label>' +
      '<a class="a-btn" href="#/cabinet">Увійти</a><p>Немає акаунта? <a href="#/cabinet">Пройти кастинг</a></p></form></section>';
  };

  function foot() { return '<footer class="a-foot"><div class="a-fade">FADE OUT.</div><div><b>MoviLang</b><span>Мови через кіно · 2026</span></div><nav><a href="#/catalog">Каталог</a><a href="#/pricing">Тарифи</a><a href="#/login">Вхід</a></nav></footer>'; }
  function typewriter() { var el = M.$('.a-type'); if (!el) return; var s = el.dataset.type, i = 0; (function f() { el.textContent = s.slice(0, i++); if (i <= s.length) setTimeout(f, 16); else el.classList.add('done'); })(); }
  function words() { M.$$('.a-try .l-w').forEach(function (b) { b.onclick = function () { M.$$('.l-tip').forEach(function (x) { x.remove(); }); var t = document.createElement('span'); t.className = 'l-tip'; t.textContent = b.dataset.t; b.appendChild(t); M.speak(b.firstChild.textContent); }; }); }

  /* шапка */
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', '<header class="a-head"><a href="#/" class="a-logo"><i>▶</i>MoviLang</a><nav><a href="#/catalog" data-nav="catalog">Каталог</a><a href="#/world/hp" data-nav="world">Світ курсу</a><a href="#/pricing" data-nav="pricing">Тарифи</a><a href="#/cabinet" data-nav="cabinet">Кабінет</a></nav><a class="a-btn sm" href="#/login">Увійти</a></header>' +
      '<nav class="a-tab"><a href="#/" data-nav="home">⌂<span>Головна</span></a><a href="#/catalog" data-nav="catalog">▦<span>Каталог</span></a><a href="#/lesson/hp/1" data-nav="lesson">▶<span>Урок</span></a><a href="#/cabinet" data-nav="cabinet">◉<span>Кабінет</span></a></nav>');
    var hd = M.$('.a-head'); addEventListener('scroll', function () { hd.classList.toggle('scr', scrollY > 10); }, {passive:true});
    M.start('a');
  });
})();
