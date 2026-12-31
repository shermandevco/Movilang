# kontrola złożonych lekcji: /tmp/lv/out vs /tmp/lv/live ; zapis tools/fixes/b2/got-1/NN.json
import json,re,sys,os
SL=sys.argv[1]; D={'game-of-thrones-1':'got-1','himym-s1':'himym','dune-1':'dune-1','mentalist-1':'mentalist-1'}[SL]
R='/home/claude/movilang/'
os.makedirs(R+'tools/fixes/b2/'+D,exist_ok=True); P=re.compile(r"[\[\]|]"); bad=0; L=[]
import glob
for f in sorted(glob.glob('/tmp/lv/'+SL+'/out/*.json')):
    n=int(f[-7:-5]); o=json.load(open(f)); l=json.load(open('/tmp/lv/'+SL+'/live/%02d.json'%n)); live={'en':l['tasks'],'pl':l['variants']['pl'],'uk':l['variants']['uk']}
    for tg in o:
        a=[t['type'] for t in o[tg]]; b=[t['type'] for t in live[tg]]
        A=[x for x in a if x!='rtext']; B=[x for x in b if x!='rtext']
        if A!=B: print('STRUKTURA',n,tg,a,b); bad+=1
        for t in o[tg]:
            for it in (t.get('items') or []):
                if isinstance(it,dict) and 'options' in it and 'answer' in it:
                    op=it['options']
                    if len(set(map(str.lower,op)))!=len(op) or not(0<=it['answer']<len(op)): print('OPCJE',n,tg,t.get('label_en'),op); bad+=1
                    if any(P.search(x) for x in op): print('ZNAK',n,tg,op); bad+=1
            if t['type']=='glossary':
                for x in t['items']:
                    k={'uk':'who','pl':'who_pl','en':'who_en'}[tg]
                    assert x['line']==x[k],(n,tg,x['w'])
    L.append(dict(num=n,**{k:o[k] for k in('en','pl','uk')}))
[json.dump(x,open(R+'tools/fixes/b2/'+D+'/%02d.json'%x['num'],'w'),ensure_ascii=False,separators=(',',':')) for x in L]
print('lekcji',len(L),'błędów',bad)
