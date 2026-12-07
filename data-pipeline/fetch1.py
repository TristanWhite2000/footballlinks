import json, time
from util import get
R=json.load(open('resolved.json'))
fix={'André Silva':'Q15113616','Ronaldinho':'Q39444','Gary Lineker':'Q47778','Yannick Bolasie':'Q4022527'}
ids={n:(fix.get(n) or v['qid']) for n,v in R.items()}
q2n={v:k for k,v in ids.items()}
ents={}
qs=list(ids.values())
for i in range(0,len(qs),40):
    b=qs[i:i+40]
    d=get('https://www.wikidata.org/w/api.php',dict(action='wbgetentities',ids='|'.join(b),props='claims|labels|sitelinks|descriptions',languages='en',sitefilter='enwiki',format='json'))
    ents.update(d['entities']); print(i,flush=True)
json.dump(ents,open('players_raw.json','w'))
# sanity
for q,e in ents.items():
    cl=e['claims']
    occ=[c['mainsnak']['datavalue']['value']['id'] for c in cl.get('P106',[]) if 'datavalue' in c['mainsnak']]
    isfb='Q937857' in occ
    p54=len(cl.get('P54',[]))
    t=e.get('sitelinks',{}).get('enwiki',{}).get('title')
    if not isfb or p54<2 or not t: print('CHECK',q2n[q],q,isfb,p54,t,e['descriptions'].get('en',{}).get('value'))
json.dump({'ids':ids},open('ids.json','w'))
