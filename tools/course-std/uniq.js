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
console.log('ПОВТОРІВ: ' + bad); process.exit(bad ? 1 : 0);
