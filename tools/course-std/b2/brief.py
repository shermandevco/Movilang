import sys,re
D,L=sys.argv[1],sys.argv[2]
e=lambda x:x.split('|')[-1]
C=lambda s:re.sub(r'\[([^\]/]+)[^\]]*\]',r'\1',s)
for n in map(int,sys.argv[3:]):
    c={}
    s=open('/home/claude/movilang/tools/course-std/%s/%s%02d.py'%(D,L,n)).read()
    exec(compile(s[s.index('from tri'):].replace('from tri import build','build=lambda n,d,t,boss=False:cap.update(d)'),'g','exec'),{'cap':c})
    print('=====',n,c['rt'],'\nROLE',e(c['role']))
    print('RULE',c['rule']['en'][:260],'\n  PL',c['rule']['pl'][:200],'\n  UA',c['rule']['uk'][:200])
    for t,w,ss in c['sc']: print('*',t,'|',[e(x) for x in w.split(';')],'\n  ',' '.join(C(e(x)) for x in ss))
    print('READ',C(' '.join(e(x) for x in c['read'])))
