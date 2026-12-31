import sys;sys.path.insert(0,'/home/claude/work')
from bot import *
R='/home/claude/movilang/'
DD={}
def DS(s):
    if s not in DD:
        j=json.load(open(R+'tools/fixes/'+('hp-creative' if s=='harry-potter-1' else 'creative-'+s)+'.json'));DD[s]={(x['num'],x['tg']):x for x in (j if isinstance(j,list) else j['lessons'])}
    return DD[s]
def lesson(n,tg,slug='harry-potter-1'):
    D=DS(slug);j=json.load(open(R+f'content/std/{slug}/{n:02d}_{tg}.json'));t=[x for x in j['tasks'] if x.get('type')];d=D[(n,tg)]
    pre=[x for x in (d.get('cold'),) if x];mid=list((d.get('cards') or {}).values());post=[x for x in (d.get('choice'),d.get('cliff')) if x]
    fi=[x for x in t if x['type']=='final'];t=[x for x in t if x['type']!='final']
    if fi and d.get('alt'): fi[0]=dict(fi[0],alt=d['alt'])
    return dict(L1,num=n,_x=0,tasks=pre+t+mid+post[:1]+fi+post[1:],title=j.get('title') or L1['title'],variants={tg:pre+t+mid+post[:1]+fi+post[1:]} if tg!='en' else None)
if __name__=='__main__':
    T=[a.split(':') for a in sys.argv[1:]]
    with sync_playwright() as p:
        b=p.chromium.launch()
        for slug,n,tg,lang,err in T:
            P=json.load(open('/tmp/lv/'+slug+'/out/%02d.json'%int(n)));l=dict(L1,num=int(n),tasks=P['en'],title='Król Północy',title_pl='Król Północy',title_en='The King in the North',variants={'pl':P['pl'],'uk':P['uk']});L1b=l
            c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='uk-UA',service_workers='block')
            c.add_init_script(seed+"localStorage.setItem('movielang_demo_session','u0');(function(){if(sessionStorage.__p)return;sessionStorage.__p=1;var k='movielang_demo_db_v1',d=JSON.parse(localStorage.getItem(k));d.lessons=["+json.dumps(l)+"];d.courses.forEach(function(x){if(x.id===d.lessons[0].course_id)x.slug='"+slug+"'});localStorage.setItem(k,JSON.stringify(d));localStorage.setItem('ml_lang','"+lang+"');localStorage.setItem('ml_target','"+tg+"');localStorage.setItem('ml_cookie_ok','1');d.courses.forEach(function(x){localStorage.setItem('ml_world_'+x.id,JSON.stringify('x'));localStorage.setItem('ml_tut_'+x.id,'1')});})();")
            g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:250]));g.on('console',lambda m:er.append(m.text[:250]) if m.type in('error','warning') else None)
            g.goto('http://localhost:8098/#/lesson/'+l['id']);g.wait_for_timeout(3200)
            lg=play(g,f'M_{slug}_{n}',err=float(err),lang=lang,maxs=900)
            g.wait_for_timeout(1500);g.screenshot(path=W+f'M_{slug}_{n}_result.png')
            print(slug,n,tg,lang,'tasks',len(l['tasks']),'RESULT' if g.query_selector('.tres') else 'NOT FINISHED','|',' '.join(f'{x[0]}' for x in lg if not x[0].endswith('_end')),'| last',lg[-1],er[:4],flush=True);tm=g.evaluate("(JSON.parse(localStorage.getItem('movielang_demo_db_v1')).times||[]).slice(-1)[0]");json.dump(tm,open('/tmp/tm_'+slug+n+tg+'.json','w'),ensure_ascii=False);print('   WAY',g.evaluate('window.__W'),flush=True)
            c.close()
