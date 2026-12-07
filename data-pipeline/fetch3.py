import json, re, concurrent.futures as cf, urllib.parse
from util import get
rows=json.load(open('coach_rows_p6087.json'))
cand=set(json.load(open('cand.json')))
arts={}
for r in rows:
    if r['coach'] in cand and r['art'] and not re.match(r'^Q\d+$',r['name']): arts[r['coach']]=urllib.parse.unquote(r['art'].split('/wiki/')[-1]).replace('_',' ')
print(len(arts))
def wt(t):
    d=get('https://en.wikipedia.org/w/api.php',dict(action='query',titles=t,prop='revisions',rvprop='content',rvslots='main',format='json',formatversion=2,redirects=1))
    p=d['query']['pages'][0]
    return p['revisions'][0]['slots']['main']['content'][:30000] if 'revisions' in p else ''
out={}
def f(item): return item[0],wt(item[1])
with cf.ThreadPoolExecutor(5) as ex:
    for i,(q,t) in enumerate(ex.map(f,arts.items())):
        out[q]=t
        if i%100==0: print(i,flush=True)
json.dump(dict(arts=arts,wt=out),open('coach_wt.json','w'))
