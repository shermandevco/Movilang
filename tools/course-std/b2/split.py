import json,sys,re
r=json.load(open(sys.argv[1]))['result']
i=r.index('>\n[{')+2; j=r.rindex('}]')+2
import os
d=sys.argv[2]; os.makedirs(d,exist_ok=True)
for x in json.loads(r[i:j]): json.dump(x,open('%s/%02d.json'%(d,x['num']),'w'),ensure_ascii=False); print(x['num'],x['id'],[len(x['tasks'])]+[len(x['variants'][k]) for k in('pl','uk')])
