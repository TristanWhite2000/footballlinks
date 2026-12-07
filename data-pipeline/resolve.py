import openpyxl, json, time, concurrent.futures as cf
from util import get
H={'User-Agent':'FootballLinks/1.0 (contact: see repository)'}
names=[r[0] for r in openpyxl.load_workbook('List-of-250-players-in-game.xlsx').active.iter_rows(values_only=True) if r[0]]
names=[n.strip() for n in names]
print(len(names),len(set(names)))
def search(n):
    r=get("https://www.wikidata.org/w/api.php",dict(action="wbsearchentities",search=n,language="en",limit=8,format="json",type="item"))
    return [(x['id'],x.get('description','')) for x in r.get('search',[])]
def pick(n):
    c=search(n)
    # prefer description mentioning footballer / association football
    for q,d in c:
        dl=d.lower()
        if 'footballer' in dl or 'football player' in dl or 'soccer' in dl or 'football manager' in dl:
            return n,q,d,c
    return n,None,None,c
out={}
with cf.ThreadPoolExecutor(3) as ex:
    for n,q,d,c in ex.map(pick,names):
        out[n]={'qid':q,'desc':d,'cands':c[:4]}
json.dump(out,open('resolved.json','w'),ensure_ascii=False,indent=1)
bad=[n for n,v in out.items() if not v['qid']]
print('unresolved',bad)
for n,v in out.items(): print(n,v['qid'],v['desc'])
