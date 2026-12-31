# перевірка джерел: python3 chk.py  (слова без повторів, пропуски однакові в 3 мовах, довжини)
import glob,re,importlib,sys,os
D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
M=re.compile(r'\[([^\]]+)\]'); seen=[{},{},{}]
for f in sorted(glob.glob(D+'/l[0-9][0-9].py')):
    n=f[-6:-3]; m=importlib.import_module(n)
    rev=getattr(m,'REV',False)
    for t,w,ss in m.SC:
        assert len(w.split(';'))==len(ss)==6,(n,t)
        for x in w.split(';'):
            a=x.split('|'); assert len(a)==3,(n,x)
            for i in range(3):
                if a[i] in seen[i] and not rev: print('POWTÓRKA',n,a[i],seen[i][a[i]])
                seen[i].setdefault(a[i],n)
    for s in [s for x in m.SC for s in x[2]]+m.READ:
        a=s.split('|'); assert len(a)==3,(n,s)
        g=[M.findall(x) for x in a]; assert all(len(x)==1 for x in g),(n,s)
        c=[len(x[0].split('/')) for x in g]; assert len(set(c))==1,(n,c,s)
        for x in g: assert len(set(x[0].split('/')))==c[0],(n,s)
        q=[(x.count('„'),x.count('”'),x.count('«'),x.count('»'),x.count('“')) for x in a]
        if q[1][0]!=q[1][1] or q[0][2]!=q[0][3] or q[2][4]!=q[2][1]: print('CUDZYSŁÓW',n,s)
        if re.search('[іїєґа-я]',a[1]+a[2],re.I) or re.search('[a-z]',a[0],re.I): print('ALFABET',n,s)
    for q,o in m.CHK: assert len(q.split('|'))==3 and all(len(x.split('|'))==3 for x in o) and len(o)==3,(n,q)
    L=[]
    for tg in('en','pl','uk'):
        r=m.RT[tg]; L.append(len(r['text'].split())); assert len(r['words'])>=5 and len(r['items'])>=6 and all(len(set(o))==3 for _,o in r['items']),(n,tg)
        if tg!='uk' and re.search('[іїєґа-я]',str(r),re.I) or tg=='uk' and re.search('[a-z]',' '.join([r['text'],r['title']]+[a+b for a,b in r['words']]+[q+''.join(o) for q,o in r['items']]),re.I): print('ALFABET RT',n,tg)
    print(n,'zdań',len(m.READ),'rtext en/pl/uk',L)
