import json, re, concurrent.futures as cf
from util import get
ids=json.load(open('ids.json'))['ids']
raw=json.load(open('players_raw.json'))
titles={n:raw[q]['sitelinks']['enwiki']['title'] for n,q in ids.items()}
def wt(t):
    d=get('https://en.wikipedia.org/w/api.php',dict(action='query',titles=t,prop='revisions',rvprop='content',rvslots='main',format='json',formatversion=2,redirects=1))
    return d['query']['pages'][0]['revisions'][0]['slots']['main']['content']
out={}
def f(n):
    return n,wt(titles[n])
with cf.ThreadPoolExecutor(4) as ex:
    for n,t in ex.map(f,titles): out[n]=t
json.dump(out,open('wikitext.json','w'))
json.dump(titles,open('titles.json','w'),ensure_ascii=False)
print(len(out))
