// Чи не схожі курси між собою: спільні вороги, назви ігор, предмети, фірмові сцени, кольори.
//   node tools/course-std/uniq.js   → має закінчитись «ПОВТОРІВ: 0»
global.window = {}; require('../../play-themes.js'); const T = window.MLTH, S = Object.keys(T); let bad = 0;
const SIG = ['chess', 'race', 'ride', 'cafe', 'joust', 'sneak', 'traps', 'sun', 'lie', 'train', 'safe'];
function rep(title, m) { Object.entries(m).filter(x => new Set(x[1]).size > 1).forEach(x => { bad++; console.log(title + ': ' + x[0] + ' → ' + [...new Set(x[1])].join(', ')); }); }
const add = (m, k, s) => { if (k) (m[k] = m[k] || []).push(s); };
const foes = {}, names = {}, scenes = {};
S.forEach(s => { T[s].foes.forEach(f => { add(foes, f.k, s); add(names, f.n.split('|')[0], s); }); Object.values(T[s].tx).forEach(t => add(names, (t[0] || '').split('|')[0], s)); new Set(Object.values(T[s].roles).flat()).forEach(k => { if (SIG.includes(k)) add(scenes, k, s); }); if (!SIG.some(k => T[s].roles.duel.includes(k))) { bad++; console.log('немає фірмової гри: ' + s); } });
rep('спільний ворог', foes); rep('спільна назва', names); rep('фірмова гра у двох курсах', scenes);
['stack', 'lift', 'lamp', 'vessel', 'fly', 'slot', 'cards', 'ball', 'tgt', 'bird', 'spirit', 'spark', 'acc', 'wood', 'intro', 'rule', 'mark', 'shot'].forEach(k => { const m = {}; S.forEach(s => add(m, T[s][k], s)); rep('спільне «' + k + '»', m); });
// власні «дії» (play-acts.js), світ «Шляху» (play-worlds.js) і тексти: є в кожного курсу й не повторюються
const fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/../../' + f, 'utf8'), ac = rd('play-acts.js'), wd = rd('play-worlds.js'); require('../../play-way-tx.js');
const LT = {}; new Function('window', ac.slice(ac.indexOf('window.MLAT =')))(LT); const at = {}, wt = {}, has = (src, id) => src.includes("SC['" + id + "']") || src.includes('SC.' + id + ' ');
S.forEach(s => { [['a_', ac], ['b_', ac], ['w_', wd]].forEach(z => { if (!has(z[1], z[0] + s)) { bad++; console.log('немає сцени ' + z[0] + s); } }); const m = LT.MLAT[s], w = window.MLWT[s]; if (!m || !w) { bad++; return console.log('немає текстів: ' + s); } ['a', 'b'].forEach(k => add(at, m[k][0].split('|')[0], s)); add(wt, w.t.split('|')[0], s); add(wt, w.r.split('|')[0], s); (w.ev || []).forEach(e => add(wt, e[0].split('|')[0], s)); const r = T[s].roles; if (!r.duel.includes('A') || !r.lift.includes('B')) { bad++; console.log('дії не задіяні: ' + s); } });
rep('спільна дія', at); rep('спільний шлях', wt);
console.log('ПОВТОРІВ: ' + bad); process.exit(bad ? 1 : 0);
