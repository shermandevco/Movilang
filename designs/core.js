/* MoviLang · прототипи дизайну — спільне ядро: дані, роутер, стан, двигун уроку, перемикач концептів.
   Кожен концепт (a/b/c) реєструє свої сторінки через ML.views і викликає ML.start(). */
(function () {
  var P = '../../assets/posters/';
  var COURSES = [
    {id:'hp', t:'Гаррі Поттер і філософський камінь', s:'Гаррі Поттер', type:'Фільм', lvl:'B1', price:69, n:36, art:P + 'harry-potter-1.webp', color:'#7a5cff', pet:'owl', petName:'Совеня', cur:'🪙', curName:'галеони', tag:'Магія · пригоди', desc:'Від дивного листа до фінальної перемоги. Кожен урок — одна сцена й одна тема граматики.'},
    {id:'fr', t:'Друзі. Сезон 1', s:'Друзі', type:'Серіал', lvl:'A2–B1', price:69, n:36, art:P + 'friends-s1.webp', color:'#ff8a3d', pet:'monkey', petName:'Мавпочка', cur:'💵', curName:'чайові', tag:'Комедія · побут', desc:'Шість друзів, одна кав’ярня і тисяча побутових фраз, які реально знадобляться.'},
    {id:'du', t:'Дюна. Частина перша', s:'Дюна', type:'Фільм', lvl:'B1–B2', price:49, n:36, art:P + 'dune-1.webp', color:'#e0a050', pet:'mouse', petName:'Пустельна мишка', cur:'💧', curName:'краплі води', tag:'Фантастика · епос', desc:'Пустельна планета, політика великих домів і лексика, від якої мурашки.'},
    {id:'me', t:'Менталіст. Сезон 1', s:'Менталіст', type:'Серіал', lvl:'B2–C1', price:69, n:36, art:P + 'mentalist-1.webp', color:'#c9a26b', pet:'cat', petName:'Кошеня', cur:'☕', curName:'чашки чаю', tag:'Детектив', desc:'Дедукція, допити і тонкі натяки: англійська для тих, хто любить загадки.'},
    {id:'got', t:'Гра престолів. Сезон 1', s:'Гра престолів', type:'Серіал', lvl:'B2', price:69, n:36, art:P + 'game-of-thrones-1.svg', color:'#9aa8bd', pet:'wolf', petName:'Лютововченя', cur:'🪙', curName:'золоті дракони', tag:'Фентезі · драма', desc:'Інтриги, присяги й старовинна лексика королівств.'},
    {id:'vd', t:'Щоденники вампіра. Сезон 1', s:'Щоденники вампіра', type:'Серіал', lvl:'B1', price:69, n:36, art:P + 'vampire-diaries-1.webp', color:'#c2263a', pet:'raven', petName:'Воронятко', cur:'🌙', curName:'місячні камені', tag:'Містика · романтика', desc:'Маленьке містечко, великі таємниці й живі діалоги підлітків.'},
    {id:'ha', t:'Сам удома', s:'Сам удома', type:'Фільм', lvl:'A2', price:49, n:36, art:P + 'home-alone.webp', color:'#e04848', pet:'spider', petName:'Павучок', cur:'🍕', curName:'шматочки піци', tag:'Різдво · комедія', desc:'Найвідоміше Різдво в кіно: проста лексика, багато дій і сміху.'},
    {id:'hm', t:'Як я зустрів вашу маму. Сезон 1', s:'Як я зустрів вашу маму', type:'Серіал', lvl:'B1', price:69, n:36, art:P + 'himym-s1.webp', color:'#ffd23a', pet:'goat', petName:'Козеня', cur:'☂️', curName:'жовті парасольки', tag:'Комедія · ромком', desc:'Історія про пошуки кохання й легендарні фрази, які хочеться повторювати.'},
    {id:'ca', t:'Тачки', s:'Тачки', type:'Фільм', lvl:'A2', price:49, n:36, art:P + 'cars.svg', color:'#ff6a3a', pet:'tractor', petName:'Тракторець', cur:'🔩', curName:'поршні', tag:'Анімація · дорога', desc:'Дорожня пригода з простою лексикою про швидкість, дружбу й дім.'},
    {id:'zo', t:'Зоотрополіс', s:'Зоотрополіс', type:'Фільм', lvl:'A2', price:49, n:36, art:P + 'zootopia.svg', color:'#4fbf8a', pet:'sloth', petName:'Лінивець', cur:'🍭', curName:'лапсікли', tag:'Анімація · детектив', desc:'Місто тварин, детективна історія і проста зрозуміла лексика.'}
  ];
  var ARCS = ['Лист і запрошення', 'Новий світ', 'Перші друзі', 'Таємниця', 'Випробування', 'Фінал'];
  var LT = ['Дивний лист', 'Сова на підвіконні', 'Хатинка на скелі', 'Велетень біля дверей', 'Вулиця крамниць', 'Бос: перший квиток',
    'Платформа, якої немає', 'Поїзд на північ', 'Капелюх вирішує', 'Великий зал', 'Урок польотів', 'Бос: нічна прогулянка',
    'Тролль у підземеллі', 'Таємний коридор', 'Дзеркало бажань', 'Матч у небі', 'Заборонений ліс', 'Бос: розгадка',
    'Три пастки', 'Шахова партія', 'Зілля і логіка', 'Останні двері', 'Обличчя на потилиці', 'Бос: камінь',
    'Лікарняне крило', 'Очки домів', 'Прощальний бенкет', 'Додому на літо', 'Повторення I', 'Бос: іспит',
    'Слова року', 'Граматика року', 'Фрази року', 'Мій лист героєві', 'Фінальний квест', 'Сертифікат'];
  var GRAM = ['Past Simple', 'Present Perfect', 'Modal verbs', 'Comparatives', 'Questions', 'Future forms', 'Passive voice', 'Phrasal verbs'];
  function lessons(c) { return LT.map(function (t, i) { return {i:i, n:i + 1, t:c.id === 'hp' ? t : 'Сцена ' + (i + 1) + ': ' + ARCS[Math.floor(i / 6)].toLowerCase(), arc:Math.floor(i / 6), boss:i % 6 === 5, g:GRAM[i % GRAM.length], min:8 + (i * 3) % 7}; }); }

  /* демо-урок: оригінальні тексти (не цитати з фільму) */
  var LESSON = {title:'Дивний лист', scene:'Звичайний ранок. На килимку біля дверей лежить конверт із зеленим чорнилом — і він адресований саме тобі.', g:'Past Simple',
    tasks:[
      {k:'scene', en:'One morning, a letter arrived. The envelope was heavy, and the ink was green.', uk:'Одного ранку прийшов лист. Конверт був важкий, а чорнило — зелене.', words:[['arrived', 'прибув, прийшов'], ['envelope', 'конверт'], ['ink', 'чорнило']]},
      {k:'choice', q:'The boy ___ the letter under the door.', uk:'Хлопчик ___ лист під дверима.', opts:['find', 'found', 'finding', 'finds'], a:1, why:'Past Simple від find — found (неправильне дієслово).'},
      {k:'gap', q:'His uncle ___ (take) the letter away.', uk:'Його дядько забрав лист.', a:['took'], why:'take → took'},
      {k:'order', q:'Склади речення:', uk:'Він ніколи не отримував листів.', words:['He', 'never', 'got', 'letters', 'before'], a:'He never got letters before'},
      {k:'listen', say:'An owl was sitting on the window.', opts:['An owl was sitting on the window.', 'An old man was singing at the window.', 'The owls were sitting in the garden.'], a:0},
      {k:'match', pairs:[['letter', 'лист'], ['owl', 'сова'], ['door', 'двері'], ['window', 'вікно']]}
    ]};

  var PAGES = [['home', 'Головна'], ['catalog', 'Каталог'], ['course/hp', 'Курс'], ['lesson/hp/1', 'Урок'], ['world/hp', 'Світ курсу'], ['cabinet', 'Кабінет'], ['pricing', 'Тарифи'], ['login', 'Вхід']];
  var CONCEPTS = [['a', 'A · Сценарій'], ['b', 'B · Аркада'], ['c', 'C · Студія']];

  var KEY = 'mlproto';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var ST = Object.assign({xp:1240, coins:347, streak:12, words:186, done:{hp:7, fr:3}, petXp:430, outfit:'scarf', goal:3, today:2}, load());
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function course(id) { return COURSES.filter(function (c) { return c.id === id; })[0] || COURSES[0]; }
  function speak(t) { try { var u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  function pet(c, stage, mood, big) {
    var o = {owl:{svg:'scarf', col:'#9e1b2b', col2:'#d9a400'}, monkey:{svg:'cowboy', col:'#a8642a', col2:'#5a3420'}, mouse:{svg:'goggles'}, cat:{svg:'tophat', col:'#9e2a2b'}, wolf:{svg:'cloak', col:'#2a2a36', col2:'#cfc4b0'}, raven:{svg:'roses', col:'#c2263a'}, spider:{svg:'beanie', col:'#c2263a', col2:'#fff'}, goat:{svg:'tie', col:'#2a4a8a', col2:'#ffd23a'}, tractor:{svg:'cap', col:'#d23a3a', col2:'#fff'}, sloth:{svg:'shades'}}[c.pet];
    return window.MLPET ? MLPET.svg(c.pet, stage == null ? 2 : stage, mood || 'happy', ST.outfit ? o : null) : '';
  }
  function confetti(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cols = ['#ffd25a', '#ff6a6a', '#7ad8ff', '#9fe07a', '#c9a0ff', '#fff'];
    for (var i = 0; i < (n || 80); i++) { var d = document.createElement('i'); d.className = 'ml-conf'; d.style.cssText = 'left:' + Math.random() * 100 + 'vw;background:' + cols[i % 6] + ';animation-duration:' + (1.5 + Math.random() * 1.5) + 's;animation-delay:' + Math.random() * .3 + 's;--dx:' + (Math.random() - .5) * 220 + 'px;--r:' + Math.random() * 720 + 'deg';
      document.body.appendChild(d); setTimeout(function (x) { return function () { x.remove(); }; }(d), 3400); }
  }
  function count(el, to, ms) { if (!el) return; var t0 = performance.now(), from = +el.dataset.from || 0; (function f(t) { var k = Math.min(1, (t - t0) / (ms || 1000)), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e).toLocaleString('uk-UA'); if (k < 1) requestAnimationFrame(f); })(t0); }
  function reveal(root) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12, rootMargin:'0px 0px -6% 0px'});
    $$('[data-r]', root).forEach(function (el, i) { el.style.setProperty('--rd', (i % 6) * 70 + 'ms'); io.observe(el); });
    $$('[data-count]', root).forEach(function (el) { var io2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { count(el, +el.dataset.count); io2.disconnect(); } }); io2.observe(el); });
  }

  /* ---------- двигун уроку: концепт дає лише обгортку (класи) ---------- */
  function lessonEngine(host, opts) {
    var T = LESSON.tasks, i = 0, right = 0, hearts = 5, o = opts || {};
    function bar() { var b = $('[data-prog]', host); if (b) b.style.width = Math.round(i / T.length * 100) + '%'; var hh = $('[data-hearts]', host); if (hh) hh.textContent = hearts; }
    function done(ok, why) {
      if (ok) right++; else hearts = Math.max(0, hearts - 1);
      var f = $('[data-foot]', host); f.className = 'l-foot ' + (ok ? 'ok' : 'bad'); f.innerHTML = '<div class="l-fb"><b>' + (ok ? (o.okText || 'Чудово!') : (o.badText || 'Майже!')) + '</b>' + (why ? '<span>' + esc(why) + '</span>' : '') + '</div><button class="l-next" type="button">Далі</button>';
      bar(); $('.l-next', f).onclick = function () { i++; render(); }; if (ok && o.onRight) o.onRight();
    }
    function render() {
      bar(); var box = $('[data-task]', host), f = $('[data-foot]', host); f.className = 'l-foot'; f.innerHTML = '';
      if (i >= T.length) { var pct = Math.round(right / (T.length - 1) * 100); box.innerHTML = o.finish ? o.finish(pct) : '<h2>' + pct + '%</h2>'; confetti(); if (o.onFinish) o.onFinish(pct); return; }
      var t = T[i]; box.classList.remove('l-in'); void box.offsetWidth; box.classList.add('l-in');
      if (t.k === 'scene') {
        var en = esc(t.en); t.words.forEach(function (w) { en = en.replace(w[0], '<button class="l-w" data-t="' + esc(w[1]) + '">' + w[0] + '</button>'); });
        box.innerHTML = '<div class="l-kicker">Сцена · ' + esc(LESSON.g) + '</div><p class="l-scene">' + esc(LESSON.scene) + '</p><p class="l-en">' + en + '</p><button class="l-say" type="button">🔊 Послухати</button><p class="l-uk">' + esc(t.uk) + '</p><p class="l-hint">Торкнись підкресленого слова — побачиш переклад.</p>';
        $$('.l-w', box).forEach(function (b) { b.onclick = function () { $$('.l-tip', box).forEach(function (x) { x.remove(); }); var tp = document.createElement('span'); tp.className = 'l-tip'; tp.textContent = b.dataset.t; b.appendChild(tp); speak(b.textContent.replace(b.dataset.t, '')); }; });
        $('.l-say', box).onclick = function () { speak(t.en); };
        f.innerHTML = '<span></span><button class="l-next" type="button">Почати</button>'; $('.l-next', f).onclick = function () { i++; render(); };
      } else if (t.k === 'choice' || t.k === 'listen') {
        box.innerHTML = (t.k === 'listen' ? '<div class="l-kicker">Аудіювання</div><button class="l-big-say" type="button">🔊</button><p class="l-q">Що прозвучало?</p>' : '<div class="l-kicker">Обери слово</div><p class="l-q">' + esc(t.q).replace('___', '<span class="l-gap">___</span>') + '</p><p class="l-sub">' + esc(t.uk) + '</p>') +
          '<div class="l-opts">' + t.opts.map(function (x, k) { return '<button class="l-opt" data-k="' + k + '" type="button"><i>' + (k + 1) + '</i>' + esc(x) + '</button>'; }).join('') + '</div>';
        if (t.k === 'listen') { var sb = $('.l-big-say', box); sb.onclick = function () { speak(t.say); }; setTimeout(function () { speak(t.say); }, 400); }
        $$('.l-opt', box).forEach(function (b) { b.onclick = function () { if (box.dataset.lock) return; box.dataset.lock = 1; var ok = +b.dataset.k === t.a; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $('.l-opt[data-k="' + t.a + '"]', box).classList.add('right'); done(ok, t.why); }; });
        delete box.dataset.lock;
      } else if (t.k === 'gap') {
        box.innerHTML = '<div class="l-kicker">Впиши форму</div><p class="l-q">' + esc(t.q).replace('___', '<input class="l-in-gap" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Відповідь">') + '</p><p class="l-sub">' + esc(t.uk) + '</p>';
        var inp = $('.l-in-gap', box); setTimeout(function () { inp.focus(); }, 300);
        f.innerHTML = '<span></span><button class="l-next" type="button">Перевірити</button>';
        var chk = function () { var ok = t.a.indexOf(inp.value.trim().toLowerCase()) > -1; inp.classList.add(ok ? 'right' : 'wrong'); if (!ok) inp.value = t.a[0]; inp.disabled = true; done(ok, t.why); };
        $('.l-next', f).onclick = chk; inp.onkeydown = function (e) { if (e.key === 'Enter') chk(); };
      } else if (t.k === 'order') {
        var pool = t.words.slice().sort(function () { return Math.random() - .5; }), got = [];
        box.innerHTML = '<div class="l-kicker">Порядок слів</div><p class="l-sub">' + esc(t.uk) + '</p><div class="l-line"></div><div class="l-pool">' + pool.map(function (w, k) { return '<button class="l-chip" data-k="' + k + '" type="button">' + esc(w) + '</button>'; }).join('') + '</div>';
        var line = $('.l-line', box);
        $$('.l-chip', box).forEach(function (b) { b.onclick = function () { if (b.parentNode === line) { $('.l-pool', box).appendChild(b); got.splice(got.indexOf(b.textContent), 1); } else { line.appendChild(b); got.push(b.textContent); } }; });
        f.innerHTML = '<span></span><button class="l-next" type="button">Перевірити</button>';
        $('.l-next', f).onclick = function () { var ok = $$('.l-chip', line).map(function (x) { return x.textContent; }).join(' ') === t.a; line.classList.add(ok ? 'right' : 'wrong'); done(ok, ok ? '' : t.a); };
      } else if (t.k === 'match') {
        var L = t.pairs.map(function (p) { return p[0]; }), R = t.pairs.map(function (p) { return p[1]; }).sort(function () { return Math.random() - .5; }), sel = null, left = t.pairs.length;
        box.innerHTML = '<div class="l-kicker">Знайди пари</div><div class="l-match"><div>' + L.map(function (w) { return '<button class="l-m" data-s="L" data-w="' + esc(w) + '" type="button">' + esc(w) + '</button>'; }).join('') + '</div><div>' + R.map(function (w) { return '<button class="l-m" data-s="R" data-w="' + esc(w) + '" type="button">' + esc(w) + '</button>'; }).join('') + '</div></div>';
        $$('.l-m', box).forEach(function (b) { b.onclick = function () {
          if (b.classList.contains('right')) return;
          if (!sel || sel.dataset.s === b.dataset.s) { $$('.l-m.sel', box).forEach(function (x) { x.classList.remove('sel'); }); sel = b; b.classList.add('sel'); if (b.dataset.s === 'L') speak(b.dataset.w); return; }
          var a = sel.dataset.s === 'L' ? sel : b, z = sel.dataset.s === 'L' ? b : sel, ok = t.pairs.some(function (p) { return p[0] === a.dataset.w && p[1] === z.dataset.w; });
          [a, z].forEach(function (x) { x.classList.remove('sel'); x.classList.add(ok ? 'right' : 'wrong'); if (!ok) setTimeout(function () { x.classList.remove('wrong'); }, 500); });
          sel = null; if (ok && !--left) done(true, 'Усі пари знайдено!');
        }; });
      }
    }
    render();
  }

  /* ---------- роутер ---------- */
  var VIEWS = {}, APP;
  function route() {
    var h = location.hash.replace(/^#\/?/, '') || 'home', parts = h.split('/'), v = VIEWS[parts[0]] || VIEWS.home;
    document.body.dataset.page = parts[0]; APP.classList.remove('pg-in'); void APP.offsetWidth;
    APP.innerHTML = v.apply(null, parts.slice(1)); APP.classList.add('pg-in');
    window.scrollTo(0, 0); reveal(APP);
    if (VIEWS['after_' + parts[0]]) VIEWS['after_' + parts[0]].apply(null, parts.slice(1));
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === parts[0]); });
    var sw = $('#mlSwPg'); if (sw) sw.value = h;
  }
  function switcher(cur) {
    var d = document.createElement('div'); d.className = 'ml-sw'; d.innerHTML = '<button class="ml-sw-b" type="button" aria-label="Перемкнути дизайн">◐</button><div class="ml-sw-p"><b>Прототип MoviLang</b><div class="ml-sw-c">' +
      CONCEPTS.map(function (c) { return '<a href="../' + c[0] + '/' + location.hash + '" class="' + (c[0] === cur ? 'on' : '') + '">' + c[1] + '</a>'; }).join('') + '</div><label>Сторінка<select id="mlSwPg">' + PAGES.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select></label><a class="ml-sw-all" href="../">Усі концепти</a></div>';
    document.body.appendChild(d);
    $('.ml-sw-b', d).onclick = function () { d.classList.toggle('open'); };
    $('#mlSwPg', d).onchange = function () { location.hash = '#/' + this.value; d.classList.remove('open'); };
    window.addEventListener('hashchange', function () { $$('.ml-sw-c a', d).forEach(function (a, k) { a.href = '../' + CONCEPTS[k][0] + '/' + location.hash; }); });
  }
  window.ML = {COURSES:COURSES, ARCS:ARCS, LESSON:LESSON, PAGES:PAGES, ST:ST, save:save, esc:esc, $:$, $$:$$, course:course, lessons:lessons, speak:speak, pet:pet, confetti:confetti, count:count, lessonEngine:lessonEngine, views:VIEWS,
    start:function (id) { APP = document.getElementById('app'); switcher(id); window.addEventListener('hashchange', route); route(); }};
})();
