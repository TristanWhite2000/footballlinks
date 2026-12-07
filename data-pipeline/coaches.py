import json, re, requests, time
from util import H
P=json.load(open('parsed.json')); C=json.load(open('canon.json'))
teams=set()
for v in P.values():
    for c in (v['clubs'] or [])+(v['nats'] or []):
        q=C[c['t']]['qid']
        if q: teams.add(q)
teams=sorted(teams); print(len(teams))
def run(q):
    for i in range(6):
        r=requests.get('https://query.wikidata.org/sparql',params={'query':q},headers={**H,'Accept':'application/sparql-results+json'},timeout=120)
        if r.status_code==200: return r.json()['results']['bindings']
        print('retry',r.status_code,r.text[:100]); time.sleep(5+5*i)
    raise SystemExit('fail')
rows=[]
for i in range(0,len(teams),60):
    vals=' '.join('wd:'+t for t in teams[i:i+60])
    q=f'''SELECT ?team ?coach ?coachLabel ?s ?e ?art WHERE {{
 VALUES ?team {{ {vals} }}
 ?team p:P286 ?st . ?st ps:P286 ?coach . OPTIONAL {{?st pq:P580 ?s}} OPTIONAL {{?st pq:P582 ?e}}
 OPTIONAL {{ ?art schema:about ?coach ; schema:isPartOf <https://en.wikipedia.org/> }}
 SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}'''
    b=run(q)
    for x in b:
        rows.append(dict(team=x['team']['value'].split('/')[-1],coach=x['coach']['value'].split('/')[-1],name=x['coachLabel']['value'],s=x.get('s',{}).get('value'),e=x.get('e',{}).get('value'),art=x.get('art',{}).get('value')))
    print(i,len(rows),flush=True); time.sleep(2)
json.dump(rows,open('coach_rows.json','w'),ensure_ascii=False)
