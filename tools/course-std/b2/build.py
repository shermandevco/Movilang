# Складає урок рівня B2: новий текст (lNN.py) + незмінні картки живого уроку. python3 build.py <slug> NN ; /tmp/lv/<slug>/live -> /tmp/lv/<slug>/out
import os,sys,json,re,random,copy
CF={'game-of-thrones-1':('g','crow'),'himym-s1':('m','ring'),'dune-1':('d','dune'),'mentalist-1':('m','letter')}
SL=sys.argv.pop(1); LT,IMG=CF[SL]; W0='/tmp/lv/'+SL+'/'
os.environ.update(CMODE='b',CSLUG=SL,CIMG=IMG,CWORDS='120')
R='/home/claude/movilang/tools/course-std'
sys.path.insert(0,R)
import lib; 
OUT={}
lib.Lesson.save=lambda s,slug,num:OUT.__setitem__(s.tg,s.t) or s.tg
import tri
from tri import sp,clean,hint,I,M
from lib import put
NUM=int(sys.argv[1]); sys.path.insert(0,R+'/'+SL+'/b2'); import importlib; 
try: import rev; REV=NUM in rev.READ
except ImportError: REV=False
class _N: pass
if REV: N=_N(); N.READ=rev.READ[NUM]; N.CHK=rev.CHK[NUM]
else: N=importlib.import_module('l%02d'%NUM)
def pairs(voc,sents):
    # слово -> речення саме з цим словом (порядок у джерелі довільний)
    from itertools import permutations
    V=voc.split(';'); assert len(V)==len(sents)==6,voc
    ab=str.maketrans('ąćęłńóśźż','acelnoszz')
    def cp(a,b):
        a,b=a.lower().translate(ab),b.lower().translate(ab); n=0
        for x,y in zip(a,b):
            if x!=y: break
            n+=1
        return n
    def sc(v,s):
        r=0
        for a,b in zip(sp(v),sp(s)):
            g=M.search(b).group(1).split('/')[0]
            r+=max(cp(x,y)/max(len(x),4) for x in re.sub(r'^to ','',a).split() for y in g.split())
        return r
    S=[[sc(v,s) for s in sents] for v in V]
    p=max(permutations(range(6)),key=lambda p:sum(S[i][p[i]] for i in range(6)))
    for i in range(6):
        if S[i][p[i]]<1.3: print('   ? słabe dopasowanie',NUM,V[i],'<->',sents[p[i]][-90:])
    return [(V[i],sents[p[i]]) for i in range(6)]
src=open(R+'/'+SL+'/'+LT+'%02d.py'%NUM).read()
cap={}
exec(compile(src.replace('from tri import build','build=lambda n,d,t,boss=False:cap.update(d)'),'g33','exec'),{'cap':cap})
d=cap
def cpairs(voc,sents):
    global NUM
    return pairs(voc,sents)
if REV:
    A,B=rev.words(NUM,pairs); T=[x[0] for x in d['sc']]; OLD=[x[2] for x in d['sc']]; W=A[:6]+B
    N.SC=[(T[i],';'.join(v for v,_ in W[i*6:i*6+6]),[s for _,s in W[i*6:i*6+6]]) for i in range(3)]
    d['sc']=[(T[0],N.SC[0][1],[s for _,s in A[:len(OLD[0])]])]+[(T[i],N.SC[i][1],OLD[i]) for i in(1,2)]
else: d['sc']=N.SC
d['read']=N.READ; d['chk']=N.CHK; d['fin']=((N.FIN[0] if hasattr(N,'FIN') else re.sub(r'\b\d+\+','120+',d['fin'][0])),d['fin'][1]); d['words']=max(120,d.get('words') or 0)+(30 if NUM==36 else 0)
tri.build(NUM,d,['uk','pl','en'],boss=REV)
L=json.load(open(W0+'live/%02d.json'%NUM)); live={'en':L['tasks'],'pl':L['variants']['pl'],'uk':L['variants']['uk']}
def gitems(tg,voc,sents,old):
    k=I[tg]; o=[]
    for v,s in pairs(voc,sents):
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
        elif REV and ty=='drill' and re.match(r'SCENE [23] ·',le): n=None  # powtórka: gramatyka i fabuła łuku bez zmian
        elif ty=='drill' and re.match(r'SCENE \d ·',le): n=next(x for x in new if x.get('type')=='drill' and x.get('label_en','').startswith(le[:9]))
        elif le in('READING CHECK','WRITE AND BUILD','LESSON WORDS') or ty=='reading': n=by['READING' if ty=='reading' else le]
        elif ty=='final':
            W='150+' if NUM==36 else '120+'
            up=lambda x: re.sub(r'\b\d+\+',W,x) if isinstance(x,str) else ({k:up(v) for k,v in x.items()} if isinstance(x,dict) else ([up(v) for v in x] if isinstance(x,list) else x))
            n=dict(up(t),answer=type(t['answer'])(W[:3])) if t.get('answer') else up(t)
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
        elif ty=='montage' and not any(x['type']=='reading' for x in out): n=None  # przed czytaniem zostaje stary montaż
        elif ty=='montage': n=dict(t,items=[clean(sp(x)[k]) for x in N.READ[1:7]])
        elif ty=='rtext': continue  # GRAMMAR i reszta: bez zmian, prosto z bazy (są tam poprawki)
        if n is None: n=t; mark='='
        else: mark='*'
        out.append(n)
        if tg=='en' or 1: print(tg,mark,ty,n.get('label_pl')) if tg=='pl' and os.environ.get('V') else None
        if ty=='reading' and not REV:
            r=N.RT[tg]; tmpl=next(x for x in live['en'] if x['type']=='rtext'); q=copy.deepcopy(tmpl)
            q.update(title=r['title'],title_pl=r['title'],title_en=r['title'],text=r['text'],words=[{'w':a,'d':b} for a,b in r['words']])
            its=[]
            for qq,o in r['items']:
                c=o[0]; o=o[:]; rnd.shuffle(o); its.append({'q':qq,'options':o,'answer':o.index(c)})
            q['items']=its; out.append(q)
    res[tg]=out
json.dump(res,open(W0+'out/%02d.json'%NUM,'w'),ensure_ascii=False)
# przegląd
for tg in res:
    for t in res[tg]:
        assert t.get('type'),t
        for it in (t.get('items') or []):
            if isinstance(it,dict) and it.get('options') and 'answer' in it:
                o=it['options']; assert len(set(o))==len(o)>=2 and 0<=it['answer']<len(o),(tg,it)
sys.path.insert(0,'/tmp/lv')
