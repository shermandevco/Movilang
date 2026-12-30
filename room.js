/* MoviLang · кімната талісмана. Шість місць у кімнаті, у кожного курсу свої речі. Усе намальовано тут, без картинок.
   window.MLROOM.svg(slug, room) → фон кімнати; window.MLROOM.thumb(slug, item) → мініатюра; товари самі додаються в MOVILANG_ECO. */
(function () {
  var K = '#050B1E';
  function N(uk, pl, en) { return {uk:uk, pl:pl, en:en}; }
  function g(s, x, y, k) { return '<g fill="none" stroke="' + K + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + (x != null ? ' transform="translate(' + x + ' ' + y + ')' + (k ? ' scale(' + k + ')' : '') + '"' : '') + '>' + s + '</g>'; }
  function r(x, y, w, h, f, q) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (q || 0) + '" fill="' + f + '"/>'; }
  function c(x, y, q, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '"/>'; }
  function e(x, y, a, b, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"/>'; }
  function p(d, f) { return '<path d="' + d + '" fill="' + (f || 'none') + '"/>'; }
  function l(d, col, w) { return '<path d="' + d + '" stroke="' + col + '" stroke-width="' + (w || 3) + '" fill="none"/>'; }
  function nt(s) { return '<g stroke="none">' + s + '</g>'; }
  function star(x, y, q, f) { var d = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? q * .45 : q; d += (i ? 'L' : 'M') + (x + Math.cos(a) * R).toFixed(1) + ' ' + (y + Math.sin(a) * R).toFixed(1); } return p(d + 'Z', f); }
  function rep(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
  /* гірлянда через усю стіну */
  function line(n, f, sag) { sag = sag || 22; var y = function (x) { return 6 + sag * (1 - Math.pow((x - 180) / 180, 2)); }; return p('M0 6 Q180 ' + (6 + sag * 2) + ' 360 6') + rep(n, function (i) { var x = 360 / n * (i + .5); return f(x, y(x), i); }); }
  /* рамка-вікно: внутрішність 100×76 */
  function win(sky, inner, frame) { return r(0, 0, 100, 76, sky, 6) + inner + p('M50 0V76M0 38H100') + '<rect x="0" y="0" width="100" height="76" rx="6" stroke="' + frame + '" stroke-width="8"/>' + '<rect x="-4" y="-4" width="108" height="84" rx="9"/>'; }

  /* візерунки шпалер: a — тло, b — малюнок */
  var PAT = {
    stripe: function (b) { return rep(9, function (i) { return r(i * 40 + 10, 0, 20, 180, b); }); },
    star: function (b) { return rep(24, function (i) { return star(24 + (i % 8) * 46 + (i > 7 && i < 16 ? 22 : 0), 26 + Math.floor(i / 8) * 56, 7, b); }); },
    dot: function (b) { return rep(40, function (i) { return c(20 + (i % 10) * 37 + (Math.floor(i / 10) % 2 ? 18 : 0), 22 + Math.floor(i / 10) * 44, 5, b); }); },
    brick: function (b) { return rep(6, function (i) { return rep(7, function (j) { return r(j * 60 - (i % 2 ? 30 : 0) + 3, i * 30 + 3, 54, 24, b, 3); }); }); },
    check: function (b) { return rep(5, function (i) { return rep(9, function (j) { return (i + j) % 2 ? '' : r(j * 40, i * 36, 40, 36, b); }); }); },
    wave: function (b) { return rep(6, function (i) { return '<path d="M-10 ' + (22 + i * 32) + 'q30 -20 60 0t60 0t60 0t60 0t60 0t60 0t60 0" stroke="' + b + '" stroke-width="6" fill="none"/>'; }); },
    diamond: function (b) { return rep(28, function (i) { var x = 26 + (i % 7) * 52 + (Math.floor(i / 7) % 2 ? 26 : 0), y = 24 + Math.floor(i / 7) * 46; return p('M' + x + ' ' + (y - 13) + 'l10 13l-10 13l-10 -13z', b); }); },
    leaf: function (b) { return rep(24, function (i) { var x = 24 + (i % 8) * 46 + (i > 7 && i < 16 ? 22 : 0), y = 30 + Math.floor(i / 8) * 54; return p('M' + (x - 11) + ' ' + y + 'q11 -16 22 0q-11 16 -22 0z', b); }); }
  };
  var R = {
    'harry-potter-1': {fl:'#6B4A33', wall:['#2B3A73', '#3F5196', 'star'], rug:['#9E1B2B', '#FFD84A'],
      n:[N('Зоряні шпалери', 'Gwiezdna tapeta', 'Starry wallpaper'), N('Килим вітальні', 'Dywan pokoju wspólnego', 'Common room rug'), N('Вікно на нічне озеро', 'Okno na nocne jezioro', 'Window over the night lake'), N('Свічки в повітрі', 'Unoszące się świece', 'Floating candles'), N('Казан із зіллям', 'Kocioł z eliksirem', 'Potion cauldron'), N('Полиця з книгами', 'Regał z księgami', 'Shelf of old books')],
      art:win('#16204A', c(74, 20, 10, '#F7F1E1') + p('M0 60q26 -16 52 -6t48 -4V76H0z', '#0E1838') + nt(rep(5, function (i) { return c(12 + i * 13, 14 + (i % 2) * 12, 1.8, '#FFD84A'); })), '#8A6A3A'),
      top:rep(7, function (i) { var x = 26 + i * 51, y = 14 + (i % 3) * 12; return r(x - 5, y, 10, 24, '#F7F1E1', 3) + p('M' + x + ' ' + (y - 14) + 'q8 9 0 14q-8 -5 0 -14z', '#FFB02E'); }),
      left:p('M16 60h64l8 14q2 40 -40 40t-40 -40z', '#3A4155') + e(48, 60, 40, 10, '#6CD36A') + c(36, 48, 7, '#9BE88F') + c(56, 38, 5, '#9BE88F') + c(48, 24, 4, '#9BE88F') + p('M22 108l-6 12M74 108l6 12'),
      right:r(6, 4, 84, 114, '#8A5C36', 4) + r(13, 11, 70, 28, '#4A2F1B') + r(13, 46, 70, 28, '#4A2F1B') + r(13, 81, 70, 30, '#4A2F1B') + rep(5, function (i) { return r(16 + i * 12, 15, 10, 24, ['#C4302B', '#3B6FD4', '#FFD84A', '#2E8B57', '#C9B8FF'][i], 1); }) + rep(3, function (i) { return r(18 + i * 13, 50, 11, 24, ['#FFD84A', '#2E8B57', '#C4302B'][i], 1); }) + c(70, 64, 9, '#8FB4FF') + p('M22 108v-12h-3v-6h14v6h-3v12z', '#6CD36A') + rep(3, function (i) { return r(44 + i * 12, 86, 10, 25, ['#3B6FD4', '#E5A3B8', '#FFB02E'][i], 1); })},
    cars: {fl:'#8E8577', wall:['#F2B38A', '#E89A6C', 'stripe'], rug:['#2A2F3D', '#F7F1E1'],
      n:[N('Шпалери кольору каньйону', 'Tapeta w kolorach kanionu', 'Canyon wallpaper'), N('Гоночний килимок', 'Wyścigowy dywanik', 'Race-day mat'), N('Краєвид на траси', 'Widok na trasę', 'View of the open road'), N('Фінішні прапорці', 'Flagi mety', 'Finish line flags'), N('Гора шин', 'Stos opon', 'Tyre stack'), N('Стара колонка', 'Stary dystrybutor', 'Vintage fuel pump')],
      art:win('#FFD08A', c(74, 22, 11, '#FF7A6B') + p('M0 46l18 -20h16l10 16l14 -10h14l28 18V76H0z', '#C4603A') + p('M40 76l8 -28h6l12 28z', '#4A4F5E') + l('M51 54v6M52 66v6', '#FFD84A', 3), '#8A5A3A'),
      top:line(9, function (x, y, i) { return '<g transform="translate(' + (x - 13) + ' ' + y + ')">' + r(0, 0, 26, 20, '#F7F1E1') + nt(r(0, 0, 9, 7, K) + r(18, 0, 8, 7, K) + r(9, 7, 9, 7, K) + r(0, 14, 9, 6, K) + r(18, 14, 8, 6, K)) + '</g>'; }),
      left:rep(3, function (i) { return r(8, 24 + i * 32, 80, 30, '#2A2F3D', 14) + l('M22 ' + (32 + i * 32) + 'v14M38 ' + (32 + i * 32) + 'v14M54 ' + (32 + i * 32) + 'v14M72 ' + (32 + i * 32) + 'v14', '#6B7288', 4); }) + r(18, 8, 60, 16, '#C4302B', 8),
      right:r(20, 26, 54, 92, '#C4302B', 8) + c(47, 14, 13, '#FFD84A') + r(29, 36, 36, 22, '#F7F1E1', 4) + p('M34 50h26M40 44h14') + r(12, 112, 70, 8, '#4A4F5E', 3) + p('M74 50q16 2 12 26t-12 20') + r(30, 70, 34, 30, '#E8574F', 4)},
    'dune-1': {fl:'#B98548', wall:['#E8BC7A', '#D9A45C', 'wave'], rug:['#7A4A2B', '#F2C078'],
      n:[N('Піщані хвилі', 'Piaskowe fale', 'Sand wave walls'), N('Килим кочівників', 'Dywan nomadów', 'Nomad rug'), N('Вікно на два місяці', 'Okno na dwa księżyce', 'Window with two moons'), N('Пустельні ліхтарі', 'Pustynne lampiony', 'Desert lanterns'), N('Глек із водою', 'Dzban z wodą', 'Jar of water'), N('Кактус у горщику', 'Kaktus w doniczce', 'Potted cactus')],
      art:win('#5A3560', c(30, 24, 11, '#F7F1E1') + c(66, 18, 6, '#F2C078') + p('M0 58q24 -20 50 -4t50 -8V76H0z', '#B5762B') + p('M0 68q30 -10 60 0t40 -4V76H0z', '#8A5A2B'), '#6B4A2B'),
      top:rep(5, function (i) { var x = 44 + i * 68, h = 10 + (i % 2) * 12; return p('M' + x + ' 0V' + h) + p('M' + (x - 11) + ' ' + h + 'h22l4 10l-8 14h-14l-8 -14z', '#C4603A') + e(x, h + 12, 6, 7, '#FFD84A'); }),
      left:p('M30 34h36l-4 14q26 14 26 40q0 30 -24 30H32q-24 0 -24 -30q0 -26 26 -40z', '#B5653A') + r(26, 24, 44, 12, '#8A4A2B', 5) + l('M14 80q34 14 68 0', '#F2C078', 5) + p('M48 88q10 14 0 20q-10 -6 0 -20z', '#8FD0FF'),
      right:p('M36 84V26q0 -14 12 -14t12 14v58z', '#4F9A5B') + p('M36 62H24q-10 0 -10 -10v-8q0 -6 6 -6t6 6v6h10M60 52h12q8 0 8 -8v-6q0 -6 -5 -6t-5 6v4H60', '#4F9A5B') + p('M20 82h56l-8 36H28z', '#C4603A') + c(48, 10, 6, '#FF7A6B') + l('M44 34v6M52 50v6M44 66v6', '#F7F1E1', 3)},
    'friends-s1': {fl:'#A5683C', wall:['#A58BDB', '#8F72CC', 'dot'], rug:['#2E8B7A', '#FFD84A'],
      n:[N('Бузкові шпалери', 'Liliowa tapeta', 'Lilac wallpaper'), N('Килим кав’ярні', 'Dywan z kawiarni', 'Coffee house rug'), N('Меню на дошці', 'Menu na tablicy', 'Chalkboard menu'), N('Гірлянда вогників', 'Girlanda światełek', 'String lights'), N('Диван для своїх', 'Kanapa dla swoich', 'Sofa for the gang'), N('Гітара', 'Gitara', 'Guitar')],
      art:r(0, 0, 100, 76, '#2B4A3F', 6) + '<rect x="0" y="0" width="100" height="76" rx="6" stroke="#C98A4B" stroke-width="8"/><rect x="-4" y="-4" width="108" height="84" rx="9"/>' + p('M20 24h24v14q0 8 -12 8t-12 -8zM44 28q10 0 0 12', '#F7F1E1') + l('M26 18q-3 -4 0 -8M36 18q-3 -4 0 -8', '#F7F1E1', 2.5) + l('M58 24h26M58 36h20M20 58h64', '#F7F1E1', 3),
      top:line(12, function (x, y, i) { return p('M' + x + ' ' + y + 'v6') + e(x, y + 14, 6, 8, ['#FFD84A', '#FF7A6B', '#8FB4FF', '#C8F08F'][i % 4]); }),
      left:r(2, 52, 94, 40, '#E07A3A', 14) + r(-4, 68, 22, 40, '#C96326', 9) + r(80, 68, 22, 40, '#C96326', 9) + r(16, 80, 66, 24, '#F09655', 7) + p('M49 80v24') + p('M8 108v10M90 108v10') + r(26, 62, 22, 20, '#8FB4FF', 5),
      right:p('M44 58q-10 -20 6 -22t8 20q22 2 22 28t-28 30t-32 -26q-2 -24 24 -30z', '#D9903F') + c(50, 80, 10, '#5A3420') + r(46, -2, 9, 60, '#5A3420', 2) + r(42, -10, 17, 14, '#8A5634', 3) + l('M50 0v96', '#F7F1E1', 2) + r(40, 98, 20, 5, '#5A3420', 2)},
    'game-of-thrones-1': {fl:'#4F4A48', wall:['#6F7A86', '#7F8A96', 'brick'], rug:['#3A3F4A', '#B7CBD9'],
      n:[N('Кам’яна кладка', 'Kamienny mur', 'Stone walls'), N('Хутряна шкура', 'Futrzana skóra', 'Fur rug'), N('Щит зі схрещеними мечами', 'Tarcza ze skrzyżowanymi mieczami', 'Shield and crossed swords'), N('Прапори дому', 'Proporce rodu', 'House banners'), N('Жаровня', 'Żeliwny kosz z ogniem', 'Fire brazier'), N('Скриня зі скарбом', 'Skrzynia ze skarbem', 'Treasure chest')],
      art:l('M6 70L92 4M94 70L8 4', K, 12) + l('M6 70L92 4M94 70L8 4', '#DCE4EC', 6) + l('M14 52l16 16M86 52l-16 16', '#B8892B', 6) + p('M28 10h44v26q0 24 -22 34q-22 -10 -22 -34z', '#9B2226') + p('M50 10v60M28 34h44') + c(50, 34, 8, '#FFD84A'),
      top:rep(4, function (i) { var x = 24 + i * 90; return r(x, 0, 40, 5, '#8A5C36') + p('M' + (x + 4) + ' 5h32v36l-16 -10l-16 10z', ['#5B6B78', '#B8892B', '#9B2226', '#2F6B3A'][i]) + star(x + 20, 18, 7, '#F7F1E1'); }),
      left:p('M14 56h68l-12 26H26z', '#3A3F4A') + p('M30 82L18 118M66 82l12 36M48 82v36') + p('M22 56q-4 -22 12 -30q0 12 8 14q-2 -24 14 -34q-2 18 10 26q8 8 6 24z', '#FF8A2E') + p('M38 56q-2 -14 10 -22q0 12 8 14q2 4 0 8z', '#FFD84A'),
      right:p('M8 66q0 -30 40 -30t40 30z', '#8A5C36') + e(48, 66, 40, 9, '#FFD84A') + nt(c(30, 62, 6, '#FFE68A') + c(46, 58, 7, '#FFE68A') + c(62, 62, 6, '#FFE68A')) + r(8, 66, 80, 50, '#6B4527', 4) + r(20, 66, 9, 50, '#B7CBD9') + r(67, 66, 9, 50, '#B7CBD9') + r(39, 74, 18, 20, '#FFD84A', 3) + c(48, 83, 3, K)},
    'himym-s1': {fl:'#7A4A2B', wall:['#2F5B4C', '#3D6F5E', 'diamond'], rug:['#8A2B34', '#FFD84A'],
      n:[N('Зелені шпалери бару', 'Zielona tapeta baru', 'Green pub walls'), N('Бордовий килим', 'Bordowy dywan', 'Burgundy rug'), N('Нічне місто', 'Nocne miasto', 'City at night'), N('Лампи над столиком', 'Lampy nad stolikiem', 'Booth lamps'), N('Столик для компанії', 'Stolik dla paczki', 'Table for the gang'), N('Жовта парасолька', 'Żółta parasolka', 'Yellow umbrella')],
      art:win('#1B2550', c(80, 16, 7, '#F7F1E1') + p('M0 76V44h14V30h14v20h10V22h14v18h12V28h16v22h20V76z', '#0C1330') + nt(rep(9, function (i) { return r(6 + i * 10, 52 + (i % 3) * 7, 4, 5, '#FFD84A'); })), '#5A3420'),
      top:rep(3, function (i) { var x = 80 + i * 100; return p('M' + x + ' 0v14') + p('M' + (x - 24) + ' 34q4 -20 24 -20t24 20z', '#2E8B57') + e(x, 35, 9, 5, '#FFE68A'); }),
      left:r(44, 74, 9, 40, '#5A3420') + r(26, 112, 46, 7, '#5A3420', 3) + e(48, 72, 46, 11, '#B5764A') + r(18, 44, 18, 24, '#FFC44A', 3) + r(18, 40, 18, 8, '#F7F1E1', 4) + p('M36 50q10 0 0 13') + r(56, 48, 16, 20, '#FFC44A', 3) + r(56, 44, 16, 8, '#F7F1E1', 4),
      right:p('M48 20v84q0 12 12 12t10 -12') + p('M4 58q2 -46 44 -46t44 46q-8 -8 -15 0q-7 -8 -14 0q-8 -8 -15 0q-7 -8 -15 0q-7 -8 -14 0q-8 -8 -15 0z', '#FFD23A') + p('M33 58q0 -36 15 -46q15 10 15 46') + p('M48 12V4')},
    'home-alone': {fl:'#8A5634', wall:['#B5463C', '#A2382F', 'stripe'], rug:['#2E7D4F', '#F7F1E1'],
      n:[N('Святкові смуги', 'Świąteczne paski', 'Festive stripes'), N('Зелений килим', 'Zielony dywan', 'Green rug'), N('Вікно зі снігом', 'Okno ze śniegiem', 'Snowy window'), N('Ялинкова гірлянда', 'Świąteczna girlanda', 'Holiday garland'), N('Ялинка', 'Choinka', 'Christmas tree'), N('Камін із шкарпетками', 'Kominek ze skarpetami', 'Fireplace with stockings')],
      art:win('#223B78', p('M0 76V56q26 -12 50 -2t50 -4V76z', '#F7F1E1') + p('M22 58V42l14 -12l14 12v16z', '#C4603A') + r(32, 46, 8, 8, '#FFD84A') + nt(rep(12, function (i) { return c(8 + (i * 29) % 88, 8 + (i * 17) % 40, 2.2, '#F7F1E1'); })), '#F7F1E1'),
      top:line(14, function (x, y, i) { return c(x, y + 4, 9, '#2E7D4F') + (i % 2 ? c(x, y + 14, 5, ['#FFD84A', '#FF7A6B', '#8FB4FF'][i % 3]) : ''); }, 16),
      left:r(40, 100, 16, 18, '#6B4527') + p('M48 34l34 34H70l22 34H4l22 -34H14z', '#2E8B57') + p('M48 14l24 30H24z', '#3BA36A') + star(48, 10, 11, '#FFD84A') + nt(c(34, 60, 5, '#FF7A6B') + c(58, 54, 5, '#FFD84A') + c(26, 90, 5, '#8FB4FF') + c(50, 84, 5, '#FF7A6B') + c(72, 92, 5, '#FFD84A') + c(46, 36, 4, '#8FB4FF')),
      right:r(6, 34, 84, 84, '#A8503A', 3) + r(-2, 22, 100, 14, '#F7F1E1', 3) + p('M22 118V74q0 -16 26 -16t26 16v44z', '#1A1A28') + p('M32 118q-4 -22 10 -32q0 12 8 14q0 -12 8 -18q10 18 6 36z', '#FF8A2E') + p('M42 118q0 -12 8 -16q8 8 6 16z', '#FFD84A') + rep(3, function (i) { var x = 12 + i * 30; return p('M' + x + ' 36h12v14h8q4 8 -4 8h-16z', ['#C4302B', '#2E8B57', '#3B6FD4'][i]); })},
    'mentalist-1': {fl:'#9A7450', wall:['#CDE3DC', '#B9D6CC', 'check'], rug:['#2F6B5A', '#F7F1E1'],
      n:[N('Світлий офіс', 'Jasne biuro', 'Bright office walls'), N('Офісний килим', 'Dywan do biura', 'Office rug'), N('Дошка з доказами', 'Tablica z dowodami', 'Evidence board'), N('Лампи над столом', 'Lampy nad biurkiem', 'Office lamps'), N('Шкіряний диван', 'Skórzana kanapa', 'Leather couch'), N('Чайний столик', 'Stolik do herbaty', 'Tea table')],
      art:r(0, 0, 100, 76, '#D9A867', 4) + '<rect x="0" y="0" width="100" height="76" rx="4" stroke="#7A5230" stroke-width="7"/>' + r(10, 10, 22, 18, '#F7F1E1') + r(64, 12, 24, 16, '#F7F1E1') + r(38, 44, 24, 20, '#FFE68A') + r(72, 48, 18, 18, '#8FDCD3') + r(10, 46, 18, 18, '#F7F1E1') + l('M21 19L76 20L50 54L19 55M50 54L81 57', '#D6322B', 3) + nt(c(21, 19, 3, '#D6322B') + c(76, 20, 3, '#D6322B') + c(50, 54, 3, '#D6322B')),
      top:rep(2, function (i) { var x = 110 + i * 140; return p('M' + (x - 26) + ' 0v14M' + (x + 26) + ' 0v14') + r(x - 44, 14, 88, 12, '#4A5568', 4) + r(x - 38, 26, 76, 7, '#FFF3C4', 3); }),
      left:r(0, 50, 98, 38, '#8A5230', 12) + r(-6, 66, 22, 42, '#6F3F22', 9) + r(82, 66, 22, 42, '#6F3F22', 9) + r(14, 80, 70, 24, '#A5683C', 6) + p('M49 80v24M10 108v10M88 108v10') + nt(rep(4, function (i) { return c(22 + i * 18, 64, 2.5, K); })),
      right:p('M22 80v38M74 80v38') + r(8, 72, 80, 9, '#A5683C', 3) + p('M20 48h34v14q0 10 -17 10t-17 -10z', '#8FDCD3') + p('M54 52q14 0 0 14') + e(37, 48, 17, 4, '#B5653A') + l('M31 40q-4 -6 0 -12M43 40q-4 -6 0 -12', '#7C8AA0', 3) + r(62, 60, 20, 12, '#F7F1E1', 2)},
    'vampire-diaries-1': {fl:'#4A2A2E', wall:['#5A2436', '#6E3045', 'leaf'], rug:['#2A1A2E', '#E5A3B8'],
      n:[N('Старовинні шпалери', 'Stylowa tapeta', 'Antique wallpaper'), N('Темний килим', 'Ciemny dywan', 'Dark rug'), N('Вікно на повний місяць', 'Okno na pełnię', 'Full moon window'), N('Оксамитова завіса', 'Aksamitna kotara', 'Velvet drapes'), N('Канделябр', 'Kandelabr', 'Candelabra'), N('Старий годинник', 'Stary zegar', 'Grandfather clock')],
      art:win('#2A1A3E', c(52, 32, 20, '#F7E3B0') + p('M0 76V62l12 -8l10 8l14 -12l12 14l16 -10l14 8l22 -12V76z', '#120A1E') + p('M66 26q6 -8 10 0q6 -8 12 0q-8 0 -11 6q-4 -6 -11 -6z', '#120A1E'), '#3A1A22'),
      top:p('M0 0h360v10q-30 26 -60 0q-30 26 -60 0q-30 26 -60 0q-30 26 -60 0q-30 26 -60 0q-30 26 -60 0z', '#8B1E2F') + l('M0 12q30 26 60 0q30 26 60 0q30 26 60 0q30 26 60 0q30 26 60 0q30 26 60 0', '#FFD84A', 3) + p('M60 8v22M120 8v22M180 8v22M240 8v22M300 8v22'),
      left:p('M48 52v60M16 48q0 24 32 24t32 -24') + l('M48 52v60M16 48q0 24 32 24t32 -24', '#C9A24A', 3) + r(28, 110, 40, 8, '#C9A24A', 3) + rep(3, function (i) { var x = 16 + i * 32, y = i === 1 ? 24 : 24; return r(x - 6, y, 12, 26, '#F7F1E1', 2) + p('M' + x + ' ' + (y - 15) + 'q8 10 0 15q-8 -5 0 -15z', '#FFB02E'); }),
      right:p('M22 20L48 2l26 18z', '#5A3420') + r(20, 20, 56, 98, '#7A4A2B', 3) + c(48, 44, 18, '#F7E3B0') + p('M48 44V32M48 44l8 6') + r(32, 70, 32, 40, '#2A1A12', 3) + p('M48 70v22') + c(48, 96, 7, '#FFD84A')},
    zootopia: {fl:'#5F8A4A', wall:['#BFE3F2', '#A8D5EA', 'dot'], rug:['#FF9A4A', '#F7F1E1'],
      n:[N('Небесні шпалери', 'Niebiańska tapeta', 'Sky blue walls'), N('Помаранчевий килим', 'Pomarańczowy dywan', 'Orange rug'), N('Вид на мегаполіс', 'Widok na metropolię', 'City view'), N('Ліани', 'Liany', 'Hanging vines'), N('Велика монстера', 'Wielka monstera', 'Giant monstera'), N('Візок із морозивом', 'Wózek z lodami', 'Ice-cream cart')],
      art:win('#FFD9B8', c(20, 20, 9, '#FFB02E') + p('M0 76V54h12V40q8 -12 16 0v14h8V26l9 -12l9 12v30h8V38h16v14h10V30q6 -8 12 0V76z', '#6FA8D6') + nt(rep(7, function (i) { return r(6 + i * 13, 60 + (i % 2) * 6, 5, 5, '#FFF3C4'); })), '#FFFFFF'),
      top:rep(9, function (i) { var x = 14 + i * 41, h = 14 + (i * 13) % 22; return l('M' + x + ' 0v' + h, '#2E7D4F', 4) + p('M' + x + ' ' + h + 'q-13 2 -10 13q12 0 10 -13zM' + x + ' ' + (h - 8) + 'q13 0 11 12q-12 0 -11 -12z', '#5FB56A'); }),
      left:l('M48 84Q40 50 22 40M48 84Q50 40 48 20M48 84Q60 54 78 44', '#2E7D4F', 5) + p('M2 44q2 -26 30 -20q8 24 -14 32l2 -12zM30 22q4 -26 26 -20q18 16 -2 34l-4 -14zM66 52q0 -26 28 -22q6 24 -14 30l-2 -10z', '#4FA862') + p('M24 82h48l-7 36H31z', '#FF7A6B'),
      right:r(8, 58, 74, 42, '#F7F1E1', 6) + nt(rep(4, function (i) { return r(12 + i * 18, 60, 9, 38, '#FF9FC0'); })) + p('M45 58V22') + p('M2 24q6 -22 43 -22t43 22z', '#FF7A6B') + p('M30 24q2 -18 15 -22q13 4 15 22') + c(26, 106, 12, '#4A4F5E') + c(66, 106, 12, '#4A4F5E') + p('M82 66h12')}
  };
  var IDS = ['rm_wall', 'rm_rug', 'rm_art', 'rm_top', 'rm_left', 'rm_right'], PR = [40, 45, 70, 60, 95, 110];
  function part(D, k) {
    if (k === 'rm_wall') return '<g stroke="none"><rect width="360" height="180" fill="' + D.wall[0] + '"/>' + PAT[D.wall[2]](D.wall[1]) + '</g>';
    if (k === 'rm_rug') return g(e(180, 224, 118, 27, D.rug[0]) + '<ellipse cx="180" cy="224" rx="100" ry="20" stroke="' + D.rug[1] + '" stroke-width="4" stroke-dasharray="2 11"/>');
    if (k === 'rm_art') return g(D.art, 130, 48);
    if (k === 'rm_top') return g(D.top);
    if (k === 'rm_left') return g(D.left, 10, 98);
    return g(D.right, 256, 98);
  }
  function ghost(k) {
    var s = {rm_rug:'<ellipse cx="180" cy="224" rx="118" ry="27"/>', rm_art:'<rect x="130" y="48" width="100" height="76" rx="8"/>', rm_top:'<path d="M0 6Q180 50 360 6"/>', rm_left:'<rect x="12" y="110" width="88" height="104" rx="12"/>', rm_right:'<rect x="260" y="110" width="88" height="104" rx="12"/>'}[k];
    return s ? '<g fill="none" stroke="#F7F1E1" stroke-opacity=".38" stroke-width="2.5" stroke-dasharray="7 8">' + s + '</g>' : '';
  }
  function svg(slug, room, opt) {
    var D = R[slug] || R['harry-potter-1']; room = room || {};
    return '<svg class="ml-room" viewBox="0 0 360 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      (room.rm_wall ? part(D, 'rm_wall') : '<rect width="360" height="180" fill="#26376A"/>') +
      '<rect y="180" width="360" height="80" fill="' + D.fl + '"/><g stroke="' + K + '" stroke-opacity=".22" stroke-width="2"><path d="M0 206H360M0 234H360M70 180v26M190 180v26M300 180v26M120 206v28M250 206v28"/></g><path d="M0 180H360" stroke="' + K + '" stroke-width="4"/>' +
      ['rm_top', 'rm_art', 'rm_rug', 'rm_left', 'rm_right'].map(function (k) { return room[k] ? part(D, k) : opt && opt.ghost ? ghost(k) : ''; }).join('') + '</svg>';
  }
  function thumb(slug, k) {
    var D = R[slug] || R['harry-potter-1'], vb = {rm_wall:'0 0 160 120', rm_rug:'50 180 260 90', rm_art:'120 38 120 96', rm_top:'60 -4 180 60', rm_left:'-2 86 120 136', rm_right:'244 86 120 136'}[k];
    return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid ' + (k === 'rm_wall' ? 'slice' : 'meet') + '" aria-hidden="true">' + part(D, k) + '</svg>';
  }
  window.MLROOM = {svg:svg, thumb:thumb, ids:IDS, has:function (s) { return !!R[s]; }, list:Object.keys(R)};
  var ECO = window.MOVILANG_ECO || {};
  Object.keys(R).forEach(function (s) { if (ECO[s]) IDS.forEach(function (id, i) { ECO[s].items.push({id:id, kind:'room', price:PR[i], icon:'🛋️', name:R[s].n[i]}); }); });
})();
