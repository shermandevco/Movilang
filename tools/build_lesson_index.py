"""Легкий покажчик уроків: content/lesson-index.json (назви, теми, арки) і content/cold/<slug>.json (перші субтитри уроків) — без завдань.
Головна, кабінет, каталог і сторінка курсу беруть його замість повних уроків (~6 МБ на курс).

Запускати після додавання курсу або зміни назв уроків:  python3 tools/build_lesson_index.py
Потім підняти LIDX_V в app.js, зібрати (sh tools/build.sh) і опублікувати.
Читає лише публічні дані (list_lessons_lite як гість) + tools/fixes/creative-*.json.
"""
import glob, json, os, re, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = open(os.path.join(ROOT, 'config.js'), encoding='utf-8').read()
URL = re.search(r'SUPABASE_URL:\s*"([^"]+)"', cfg).group(1); KEY = re.search(r'SUPABASE_ANON_KEY:\s*"([^"]+)"', cfg).group(1)
H = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'}
def req(p, body=None): return json.load(urllib.request.urlopen(urllib.request.Request(URL + p, data=json.dumps(body).encode() if body else None, headers=H), timeout=120))
cold = {}
for f in glob.glob(os.path.join(ROOT, 'tools/fixes/*creative*.json')):
    j = json.load(open(f, encoding='utf-8')); slug = 'harry-potter-1' if isinstance(j, list) else j['slug']
    for l in (j if isinstance(j, list) else j['lessons']):
        c = l.get('cold') or {}
        cold.setdefault((slug, l['num']), {})[l['tg']] = c.get('lines') if isinstance(c, dict) else c
out = {}; os.makedirs(os.path.join(ROOT, 'content/cold'), exist_ok=True)
for c in req('/rest/v1/courses?select=id,slug&published=eq.true&order=created_at'):
    rows = []
    for l in req('/rest/v1/rpc/list_lessons_lite', {'p_course': c['id'], 'p_target': 'en'}):
        v = l.get('variants') or {}
        rows.append({'id': l['id'], 'n': l['num'], 't': [l.get('title') or '', l.get('title_pl') or '', l.get('title_en') or ''], 'g': l.get('grammar') or '',
                     'l': (['en'] if l.get('tasks') else []) + [k for k in ('pl', 'uk') if isinstance(v.get(k), list) and v[k]],
                     'v': {k: x for k, x in v.items() if not isinstance(x, list)}})
    cs = {str(l['n']): cold.get((c['slug'], l['n']), {}) for l in rows}
    json.dump(cs, open(os.path.join(ROOT, 'content/cold', c['slug'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    out[c['id']] = rows; print(c['slug'], len(rows), 'cold', sum(1 for x in cs.values() if len(x) == 3))
p = os.path.join(ROOT, 'content/lesson-index.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(os.path.getsize(p) // 1024, 'KB')
