# Складає урок рівня B2: новий текст (lNN.py) + незмінні картки живого уроку. python3 build.py NN -> /tmp/lv/out/NN.json
import os,sys,json,re,random,copy
os.environ.update(CMODE='b',CSLUG='game-of-thrones-1',CIMG='crow',CWORDS='120')
R='/home/claude/movilang/tools/course-std'
sys.path.insert(0,R)
import lib; 
OUT={}
lib.Lesson.save=lambda s,slug,num:OUT.__setitem__(s.tg,s.t) or s.tg
import tri
from tri import sp,clean,hint,I,M
from lib import put
NUM=int(sys.argv[1]); sys.path.insert(0,R+'/game-of-thrones-1/b2'); import importlib; N=importlib.import_module('l%02d'%NUM)
src=open(R+'/game-of-thrones-1/g%02d.py'%NUM).read()
cap={}
exec(compile(src.replace('from tri import build','build=lambda n,d,t,boss=False:cap.update(d)'),'g33','exec'),{'cap':cap})
d=cap; d['sc']=N.SC; d['read']=N.READ; d['chk']=N.CHK; d['fin']=((N.FIN[0] if hasattr(N,'FIN') else d['fin'][0].replace('90+','120+')),d['fin'][1]); d['words']=120
tri.build(NUM,d,['uk','pl','en'])
L=json.load(open('/tmp/lv/live/%02d.json'%NUM+'')); live={'en':L['tasks'],'pl':L['variants']['pl'],'uk':L['variants']['uk']}
def gitems(tg,voc,sents,old):
    k=I[tg]; o=[]
    for v,s in zip(voc.split(';'),sents):
        a=sp(v); f=[clean(x) for x in sp(s)]
        it={'w':a[k],'ipa':'','pos':'','lvl':'B2','line':f[k],'ex':f[k],'who':f[0],'who_pl':f[1],'who_en':f[2]}
        it.update({'uk':a[0],'uk_pl':a[1],'uk_en':a[2]} if tg=='en' else {'uk':a[0] if tg!='uk' else a[2],'uk_uk':a[0],'uk_pl':a[1],'uk_en':a[2]}); o.append(it)
    return o
res={}
for tg in('en','pl','uk'):
    k=I[tg]; new=OUT[tg]; by={t.get('label_en'):t for t in new if t.get('label_en')}
    old=live[tg]; out=[]; rnd=random.Random(NUM*31+k)
    G=[gitems(tg,v,s,None) for _,v,s in N.SC]; allg=[x for g in G for x in g]
    used=set()
    for t in old:
        le=t.get('label_en') or ''; ty=t['type']; n=None
        m=re.match(r'Scene (\d)',le)
        if ty=='glossary':
            i=int(m.group(1))-1; n=dict(t,items=G[i]); lab=sp(N.SC[i][0])
            n['label'],n['label_pl'],n['label_en']='Сцена %d · %s'%(i+1,lab[0]),'Scena %d · %s'%(i+1,lab[1]),'Scene %d · %s'%(i+1,lab[2])
        elif ty=='match' : n=by[le]
        elif ty=='drill' and re.match(r'SCENE \d ·',le): n=next(x for x in new if x.get('type')=='drill' and x.get('label_en','').startswith(le[:9]))
        elif le in('GRAMMAR','READING CHECK','WRITE AND BUILD','LESSON WORDS') or ty=='reading': n=by['READING' if ty=='reading' else le]
        elif ty=='final': n=dict(t,**by['FINAL']); 
        elif t.get('fx')=='dub':
            g=allg[:]; rnd.shuffle(g); its=[]
            for x in g[:6]:
                oth=[y['line'] for y in g if y is not x]; rnd.shuffle(oth); o=[x['line']]+oth[:2]; rnd.shuffle(o)
                its.append({'q':x['who'],'q_pl':x['who_pl'],'q_en':x['who_en'],'options':o,'answer':o.index(x['line']),'exp':x['line'],'exp_pl':x['line'],'exp_en':x['line'],'tag':'Дубляж','tag_pl':'Dubbing','tag_en':'Dubbing'})
            n=dict(t,items=its)
        elif ty=='speed':
            v=[sp(x) for _,w,_ in N.SC for x in w.split(';')]; random.Random(NUM).shuffle(v); v=v[:10]
            pr=lambda a,j:a[k]+'='+(a[j] if j!=k else (a[2] if k!=2 else a[0]))
            n=dict(t,pairs=[pr(a,0) for a in v],pairs_pl=[pr(a,1) for a in v],pairs_en=[pr(a,2) for a in v])
        elif ty=='montage': n=dict(t,items=[clean(sp(x)[k]) for x in N.READ[1:7]])
        elif ty=='rtext': continue
        if n is None: n=t; mark='='
        else: mark='*'
        out.append(n)
        if tg=='en' or 1: print(tg,mark,ty,n.get('label_pl')) if tg=='pl' else None
        if ty=='reading':
            r=N.RT[tg]; tmpl=next(x for x in live['en'] if x['type']=='rtext'); q=copy.deepcopy(tmpl)
            q.update(title=r['title'],title_pl=r['title'],title_en=r['title'],text=r['text'],words=[{'w':a,'d':b} for a,b in r['words']])
            its=[]
            for qq,o in r['items']:
                c=o[0]; o=o[:]; rnd.shuffle(o); its.append({'q':qq,'options':o,'answer':o.index(c)})
            q['items']=its; out.append(q)
    res[tg]=out
json.dump(res,open('/tmp/lv/out/%02d.json'%NUM,'w'),ensure_ascii=False)
# przegląd
for tg in res:
    for t in res[tg]:
        assert t.get('type'),t
        for it in (t.get('items') or []):
            if isinstance(it,dict) and it.get('options') and 'answer' in it:
                o=it['options']; assert len(set(o))==len(o)>=2 and 0<=it['answer']<len(o),(tg,it)
sys.path.insert(0,'/tmp/lv')
