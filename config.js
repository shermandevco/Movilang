// MoviLang — налаштування підключення до бази даних Supabase.
// Поки поля порожні, сайт працює в ДЕМО-режимі (дані лише в браузері).
// Як заповнити — див. README.md, крок 2.
// Адреса сайту. Щоб змінити домен: python3 tools/set-domain.py нова-адреса.pl
window.MOVILANG_SITE = {
  URL: "https://movilang.pages.dev",   // головна адреса сайту
  REDIRECT_FROM: ["movielang.pages.dev"]                     // старі адреси, з яких автоматично перекидати на URL
};
window.MOVILANG_CONFIG = {
  SUPABASE_URL: "https://qbzrnvwijfupkthuvilg.supabase.co",       // напр. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFienJudndpamZ1cGt0aHV2aWxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1NTc5NzMsImV4cCI6MjExMTEzMzk3M30._-oigTYNXlDSUeDa6-l1PBoCyrjSr5_EMLXPe6cEfLQ"   // Project Settings → API → anon public key
};
// Перекидання зі старих адрес на головну. Тут, а не в index.html: CSP (файл _headers) блокує вбудовані <script>.
(function () { var S = window.MOVILANG_SITE || {}; try { if (S.URL && (S.REDIRECT_FROM || []).indexOf(location.hostname) > -1) { location.replace(S.URL.replace(/\/$/, '') + location.pathname + location.search + location.hash); } } catch (e) {} })();
/* Перший кадр: тема, мова й вигляд сторінки відомі ще до малювання — без «стрибка» макета (CSP не дозволяє вбудований <script>). */
(function () {
  var R = document.documentElement, g = function (k) { try { var v = localStorage.getItem(k); return v && v.charAt(0) === '"' ? JSON.parse(v) : v; } catch (e) { return null; } };
  var nv = String(navigator.language || '').slice(0, 2).toLowerCase(), l = g('ml_lang') || (nv === 'pl' || nv === 'en' ? nv : 'uk');
  R.lang = l; R.setAttribute('data-target', g('ml_target') || 'en'); R.setAttribute('data-theme', g('ml_theme') || 'dark');
  if (String(g('ml_v5') || '1') === '0') return;
  R.setAttribute('data-v5', '1');
  if (String(g('ml_arc') || '1') !== '0') R.setAttribute('data-arc', '1');
  if (String(g('ml_ek') || '1') !== '0') R.setAttribute('data-ek', '1');
  /* вигляд «Субтитри» (гілка sub, на перевірці): вимкнути — ml_sub = "0" */
  if (R.hasAttribute('data-ek') && String(g('ml_sub') || '1') !== '0') R.setAttribute('data-sub', '1');
  /* «Наліпки»: нова головна для гостей (гілка sub): вимкнути — ml_kr = "0" */
  if (R.hasAttribute('data-ek') && String(g('ml_kr') || '1') !== '0') R.setAttribute('data-kr', '1');
  var u = g('ml_boot_u'), h = location.hash.replace(/^#\/?/, '');
  if (!h && (!u || u === 'null')) R.setAttribute('data-shell', '1');
})();
