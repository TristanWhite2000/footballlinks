import json, re, collections
from util import get
P=json.load(open('parsed.json'))
titles=set()
for v in P.values():
    for c in (v['clubs'] or [])+(v['nats'] or []): titles.add(c['t'])
    for h in v['hon'] or []:
        if h['t']: titles.add(h['t'].split('#')[0])
titles=sorted(titles); print(len(titles))
canon={}  # input title -> (final title, qid, desc)
for i in range(0,len(titles),50):
    b=titles[i:i+50]
    d=get('https://en.wikipedia.org/w/api.php',dict(action='query',titles='|'.join(b),redirects=1,prop='pageprops',ppprop='wikibase_item|disambiguation',format='json',formatversion=2))
    q=d['query']
    norm={x['from']:x['to'] for x in q.get('normalized',[])}
    red={x['from']:x['to'] for x in q.get('redirects',[])}
    pages={p['title']:p for p in q['pages']}
    for t in b:
        n=norm.get(t,t); n2=red.get(n,n)
        p=pages.get(n2,{})
        pp=p.get('pageprops',{})
        canon[t]=dict(title=n2,qid=pp.get('wikibase_item'),missing=p.get('missing',False),dis='disambiguation' in pp)
    print(i,flush=True)
json.dump(canon,open('canon.json','w'),ensure_ascii=False)
print([t for t,c in canon.items() if c['dis'] or c['missing']][:30])
