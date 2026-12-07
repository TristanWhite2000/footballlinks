import json,re
from parse import infobox,fields,link_target,years,YOUTH
from util import get
W=json.load(open('coach_wt.json')); C=json.load(open('canon.json'))
items=[]
for q,t in W['wt'].items():
    ib=infobox(t)
    if not ib: continue
    f=fields(ib)
    for n in range(1,60):
        c=f.get(f'manager_clubs{n}') or f.get(f'managerclubs{n}'); y=f.get(f'manager_years{n}') or f.get(f'manageryears{n}')
        if c is None or y is None: continue
        if re.search(r'assistant|caretaker\s+assistant',c,re.I): continue
        tg,tx=link_target(c)
        if not tg or YOUTH.search(tg) or YOUTH.search(tx or ''): continue
        yy=years(y)
        if not yy: continue
        items.append(dict(coach=q,t=tg,a=yy[0],b=yy[1]))
need=sorted({i['t'] for i in items if i['t'] not in C})
print(len(items),len(need))
for k in range(0,len(need),50):
    b=need[k:k+50]
    d=get('https://en.wikipedia.org/w/api.php',dict(action='query',titles='|'.join(b),redirects=1,prop='pageprops',ppprop='wikibase_item',format='json',formatversion=2))
    qd=d['query']; norm={x['from']:x['to'] for x in qd.get('normalized',[])}; red={x['from']:x['to'] for x in qd.get('redirects',[])}
    pages={p['title']:p for p in qd['pages']}
    for t in b:
        n=norm.get(t,t); n2=red.get(n,n); p=pages.get(n2,{})
        C[t]=dict(title=n2,qid=p.get('pageprops',{}).get('wikibase_item'),missing=p.get('missing',False),dis=False)
json.dump(C,open('canon.json','w'),ensure_ascii=False)
for i in items: i['qid']=C[i['t']]['qid']
json.dump(items,open('coach_ib.json','w'))
print(sum(1 for i in items if i['qid']))
