# Generuje kreatywne karty kursu: python3 gen_creative.py <slug> <prefiks plików> -> tools/fixes/creative-<slug>.json
import sys, os, json, random, re
SLUG, PRE = sys.argv[1], sys.argv[2]
os.environ['CSLUG'] = SLUG
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, SLUG))
import shutil
if not os.path.exists(os.path.join(HERE, SLUG + '_ids.txt')) and os.path.exists(os.path.join(HERE, SLUG, SLUG + '_ids.txt')): shutil.copy(os.path.join(HERE, SLUG, SLUG + '_ids.txt'), os.path.join(HERE, SLUG + '_ids.txt'))
import tri
from tri import sp, clean, hint, I
from lib import mc, put
import creative as CR
C, INTERRO = CR.C, getattr(CR, 'INTERRO', {})
THEME = getattr(CR, 'THEME', 'std')
cap = {}
tri.build = lambda num, d, tgs, boss=False: cap.__setitem__(num, d)
import glob
for f in sorted(glob.glob(os.path.join(HERE, SLUG, PRE + '[0-9][0-9]*.py'))):
    exec(compile(open(f).read(), f, 'exec'), {'__name__': 'x'})
M = re.compile(r'\[([^\]]+)\]')
def tl(tri3, tg):  # tekst w języku nauki + tłumaczenia dla interfejsu
    a = sp(tri3); h = hint(a, tg).split('|'); k = I[tg]
    d = {'t': clean(a[k])}; d['tr'], d['tr_pl'], d['tr_en'] = h; return d
def ui(tri3, key, d):
    a = [clean(x) for x in sp(tri3)]; d[key], d[key + '_pl'], d[key + '_en'] = a
COMBOS = [('fix', 'montage', 'who'), ('speed', 'dub', 'fix'), ('montage', 'who', 'speed'), ('dub', 'fix', 'montage'), ('who', 'speed', 'dub')]
out = []
for n in sorted(cap):
    if n not in C: continue
    d = cap[n]; c = C[n]
    for tg in ('uk', 'pl', 'en'):
        k = I[tg]; rnd = random.Random(n * 31 + k)
        cold = {'type': 'cold', 'cx': 1, 'lines': [tl(x, tg) for x in c['cold']]}; put(cold, 'label', 'ХОЛОДНИЙ СТАРТ|ZIMNY START|COLD OPEN')
        if n - 1 in C: cold['echo'] = {'from': n - 1, 'opts': [tl(o[2], tg) for o in C[n - 1]['ch'][1]]}
        q, opts = c['ch']; ch = {'type': 'choice', 'cx': 1, 'opts': []}; put(ch, 'label', 'ТИ ВИРІШУЄШ|TY DECYDUJESZ|YOUR CALL'); ui(q, 'q', ch)
        for o in opts:
            x = tl(o[0], tg); ui(o[1], 'fb', x); ch['opts'].append(x)
        cliff = {'type': 'cliff', 'cx': 1, 'lines': [tl(c['cliff'], tg)]}; put(cliff, 'label', 'ДАЛІ БУДЕ|CIĄG DALSZY|TO BE CONTINUED')
        who, aq, atip = c['alt']; alt = {}; ui(who, 'who', alt); ui(aq, 'q', alt); alt['tip'] = clean(sp(atip)[k])
        # napraw scenariusz
        g = [sp(t) for t in d['gram']]; rnd.shuffle(g); fx = []
        for j, a in enumerate(g[:6]):
            s = a[k]; m = M.search(s)
            if not m: continue
            ops = m.group(1).split('/'); good = ops[0]; bad = j < 4 and len(ops) > 1
            put_w = rnd.choice(ops[1:]) if bad else good
            pre, post = clean(s[:m.start()]).split(), clean(s[m.end():]).split()
            # przyklej interpunkcję przyległą do luki
            bi = len(pre)
            if post and re.match(r'^[,.!?;:…»”]', s[m.end():]):
                suf = post[0]; good2 = good + suf; wrong2 = put_w + suf; post = post[1:]
            else: suf = ''; good2, wrong2 = good, put_w
            span = wrong2.split(); tok = pre + span + post
            it = {'tok': tok, 'bad': bi if bad else None, 'blen': len(span), 'fix': good2, 'opts': sorted([good2, wrong2] if bad else [good2], key=lambda _: rnd.random())}
            if bad and len(ops) > 2:
                third = [o for o in ops[1:] if o != put_w][0] + suf
                it['opts'] = sorted([good2, wrong2, third], key=lambda _: rnd.random())
            fx.append(it)
        rnd.shuffle(fx)
        fixc = {'type': 'fix', 'cx': 1, 'items': fx}; put(fixc, 'label', 'ВИПРАВ СЦЕНАРІЙ|NAPRAW SCENARIUSZ|FIX THE SCRIPT')
        put(fixc, 'q', 'Сценарист наробив помилок. Знайди їх!|Scenarzysta narobił błędów. Znajdź je!|The scriptwriter made mistakes. Find them!')
        put(fixc, 'ins', 'Торкнись неправильного слова й обери виправлення або натисни «Без помилки»|Dotknij błędnego słowa i wybierz poprawkę albo naciśnij „Bez błędu”|Tap the wrong word and choose the fix, or press “No mistake”'); put(fixc, 'tip', 'Потрібно 70%+.|Potrzeba 70%+.|You need 70%+.')
        # montażysta
        rs = [clean(sp(t)[k]) for t in d['read']]; st = 1 if len(rs) > 8 else 0
        mon = {'type': 'montage', 'cx': 1, 'items': rs[st:st + 6]}; put(mon, 'label', 'МОНТАЖЕР|MONTAŻYSTA|THE EDITOR')
        put(mon, 'q', 'Кадри сцени переплутались!|Klatki sceny się pomieszały!|The frames got mixed up!')
        put(mon, 'ins', 'Торкайся кадрів у правильному порядку: 1, 2, 3…|Dotykaj klatek we właściwej kolejności: 1, 2, 3…|Tap the frames in the right order: 1, 2, 3…'); put(mon, 'tip', 'Потрібно 70%+.|Potrzeba 70%+.|You need 70%+.')
        # szybka runda
        vs = [sp(v) for sc in d['sc'] for v in sc[1].split(';')]; rnd.shuffle(vs); vs = vs[:10]
        def pr(a, ui_i): t2 = a[2] if (ui_i == k and k != 2) else (a[0] if ui_i == k else a[ui_i]); return a[k] + '=' + t2
        spd = {'type': 'speed', 'cx': 1, 'theme': THEME, 'sec': 45, 'pairs': [pr(a, 0) for a in vs], 'pairs_pl': [pr(a, 1) for a in vs], 'pairs_en': [pr(a, 2) for a in vs]}
        put(spd, 'label', 'ШВИДКИЙ РАУНД|SZYBKA RUNDA|SPEED ROUND'); put(spd, 'q', '10 слів за 45 секунд!|10 słów w 45 sekund!|10 words in 45 seconds!')
        put(spd, 'ins', 'Обирай переклад якнайшвидше|Wybieraj tłumaczenie jak najszybciej|Pick the translation as fast as you can'); put(spd, 'tip', 'Потрібно 70%+.|Potrzeba 70%+.|You need 70%+.')
        cards = {'fix': fixc, 'montage': mon, 'speed': spd}
        if n in INTERRO:
            ti, stmt, qs = INTERRO[n]; its = []
            for qq, oo in qs:
                o = [sp(x)[k] for x in oo]; cc = o[0]; rnd.shuffle(o); its.append(mc(sp(qq)[k], o, o.index(cc), cc + '|' + cc + '|' + cc, hint(sp(qq), tg)))
            iv = {'type': 'drill', 'kind': 'set', 'fx': 'interro', 'cx': 1, 'items': its}
            put(iv, 'label', 'ДОПИТ|PRZESŁUCHANIE|INTERROGATION'); s0 = sp(stmt)[k]; iv['q'] = iv['q_pl'] = iv['q_en'] = s0
            ui(ti, 'ins', iv); put(iv, 'tip', 'Потрібно 70%+.|Potrzeba 70%+.|You need 70%+.'); cards['interro'] = iv
        combo = list(COMBOS[n % 5])
        if n in INTERRO:
            for j, x in enumerate(combo):
                if x != 'fix': combo[j] = 'interro'; break
        slots = {}; rest = []
        for x in combo:
            if x == 'fix' and 'B' not in slots: slots['B'] = x
            elif x == 'montage' and 'C' not in slots: slots['C'] = x
            else: rest.append(x)
        for sl in 'ABC':
            if sl not in slots and rest: slots[sl] = rest.pop(0)
        out.append({'slots': slots, 'num': n, 'tg': tg, 'cold': cold, 'choice': ch, 'cliff': cliff, 'alt': alt, 'combo': combo, 'cards': cards})
P = os.path.join(HERE, '..', 'fixes', 'creative-%s.json' % SLUG)
json.dump({'slug': SLUG, 'names': [dict(zip(('en', 'pl', 'uk', 'canon'), x)) for x in getattr(CR, 'NAMES', [])], 'cast': getattr(CR, 'CAST', []), 'lessons': out}, open(P, 'w'), ensure_ascii=False)
print(len(out), os.path.getsize(P))
