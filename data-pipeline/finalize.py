import json, re, datetime as dt, collections
P=json.load(open('parsed.json')); C=json.load(open('canon.json')); R=json.load(open('resolved.json')); TT=json.load(open('titles.json'))
CR=json.load(open('coach_rows.json'))
TODAY=dt.date(2026,12,7)
def dparse(s):
    try: return dt.date.fromisoformat(s[:10])
    except: return None
def spell(a,b):
    if a is None: return None
    if b is None: return (dt.date(a,7,1),TODAY)
    if a==b: return (dt.date(a,1,1),dt.date(a,12,31))
    return (dt.date(a,7,1),dt.date(b,6,30))
ten=collections.defaultdict(list); cinfo={}
for r in CR:
    s=dparse(r['s']);e=dparse(r['e'])
    if not s: continue
    if re.match(r'^Q\d+$',r['name']): continue
    ten[r['team']].append((r['coach'],s,e or TODAY))
    cinfo[r['coach']]=(r['name'],r['art'])
IB=json.load(open('coach_ib.json'))
W3=json.load(open('coach_wt.json'))
dated={(r['team'],r['coach']) for r in CR if dparse(r['s'] or '')}
for i in IB:
    if not i['qid'] or (i['qid'],i['coach']) in dated: continue
    a,b=i['a'],i['b']
    s_=dt.date(a,1,1); e_=dt.date(b,12,31) if b else TODAY
    ten[i['qid']].append((i['coach'],s_,e_))
    cinfo.setdefault(i['coach'],(None,None))
    nm=W3['arts'].get(i['coach']); 
    cinfo[i['coach']]=(nm,'/wiki/'+nm.replace(' ','_')) if nm else cinfo[i['coach']]
NONFIFA=re.compile(r'Basque|Catalonia|Sardinia|Galicia|Andalusia|Brittany|Corsica|Occitan|Padania|Kurdistan|Tibet|Zanzibar',re.I)
def nclean(x,t):
    x=re.sub(r"\s*men's national.*|\s*national.*team",'',x).strip()
    if x=='West Germany': x='Germany'
    return x
def cclean(x): 
    x=re.sub(r'^→\s*','',x); x=re.sub(r'\s*\(loan\)','',x); return x.strip()
clubs={};clubd=collections.defaultdict(collections.Counter);clubw={}
nats={};natd=collections.defaultdict(collections.Counter)
def idx(d,k):
    if k not in d: d[k]=len(d)
    return d[k]
BLACK=re.compile(r"^(ESPN|FIFA|UEFA|RSSSF|Goal \(website\)|L'Équipe|GQ|FourFourTwo|Sports Illustrated|The Athletic|Kicker.*|World Soccer.*|Time 100|France Football|Football Writers' Association|Association of Football Statisticians|CIES.*|Sports journalism.*|Asian nations.*|IFFHS.*|Marca|Tuttosport|La Gazzetta dello Sport|El País.*|Placar|Football Supporters.*|National Union.*|Vereinigung.*)$|records and statistics|#(Notable players|All-time|Winners|Rankings and awards|Organizations|Greatest|Top scorers by season)",re.I)
hdisp=collections.defaultdict(collections.Counter)
players=[];coachset={}
for n,v in P.items():
    pc=[];pn=[];ph=set();pm={}
    for c in v['clubs']:
        ci=C[c['t']]; k=idx(clubs,ci['title']); clubd[ci['title']][cclean(c['x'])]+=1; clubw[ci['title']]=ci['title']
        if k not in pc: pc.append(k)
        sp=spell(c['a'],c['b'])
        if sp and ci['qid']:
            for (co,s,e) in ten.get(ci['qid'],[]):
                if (min(sp[1],e)-max(sp[0],s)).days>=60: pm.setdefault(co,[0,k])
    for c in v['nats']:
        if NONFIFA.search(c['t']): continue
        ci=C[c['t']]; k=idx(nats,ci['title']); natd[ci['title']][nclean(c['x'],c['t'])]+=1
        if k not in pn: pn.append(k)
        if c['a']:
            sp=(dt.date(c['a'],1,1),dt.date(c['b'],12,31) if c['b'] else TODAY)
            if ci['qid']:
                for (co,s,e) in ten.get(ci['qid'],[]):
                    if (min(sp[1],e)-max(sp[0],s)).days>=60: pm.setdefault(co,[1,k])
    for h in v['hon'] or []:
        if h['t']:
            base=h['t'].split('#')[0]; sec=('#'+h['t'].split('#',1)[1]) if '#' in h['t'] else ''
            if base not in C: continue
            key=C[base]['title']+sec
            if BLACK.search(key) or BLACK.search(h['t']): continue
            if C[base]['title'] in clubs or C[base]['title'] in natd: continue
        else: key='~'+h['x'].lower()
        if re.search(r'retired|shirt|\bpoll\b|Goal 50|Toulon|Équipe type|Castrol|Presidential|Jubilee|Laureus|Prince of Asturias|Sir Matt Busby|Sportsm[ae]n|Sportsperson|Sports Personality',h['x'],re.I): continue
        hdisp[key][h['x']]+=1; ph.add(key)
    players.append(dict(name=n,w=TT[n],pc=pc,pn=pn,ph=ph,pm=pm))
# merge keys with identical display
def dn(k): return hdisp[k].most_common(1)[0][0].lower().strip()
canonkey={}
for k in sorted(hdisp): canonkey.setdefault(dn(k),k)
for p in players: p['ph']={canonkey[dn(k)] for k in p['ph']}
for k in list(hdisp):
    ck=canonkey[dn(k)]
    if ck!=k: hdisp[ck].update(hdisp[k])
cnt=collections.Counter(k for p in players for k in p['ph'])
hkeys=sorted(k for k,c in cnt.items() if c>=2)
hidx={k:i for i,k in enumerate(hkeys)}
hons=[]
for k in hkeys:
    disp=hdisp[k].most_common(1)[0][0]
    hons.append(dict(n=disp,a=sorted(set(x for x in hdisp[k] if x!=disp)),w=None if k.startswith('~') else k.split('#')[0]))
# coaches
cidx={};coaches=[]
for p in players:
    for co in p['pm']:
        if co not in cidx:
            cidx[co]=len(coaches); nm,art=cinfo[co]
            coaches.append(dict(n=nm,w=art.split('/wiki/')[-1].replace('_',' ') if art else None))
import urllib.parse
for c in coaches:
    if c['w']: c['w']=urllib.parse.unquote(c['w'])
cl=[None]*len(clubs)
for k,i in clubs.items():
    names=clubd[k]; disp=names.most_common(1)[0][0]
    cl[i]=dict(n=disp,a=sorted(set(x for x in names if x!=disp)|{k}-{disp}),w=k)
nl=[None]*len(nats)
for k,i in nats.items():
    disp=natd[k].most_common(1)[0][0]
    nl[i]=dict(n=disp,w=k)
out=dict(meta=dict(built=TODAY.isoformat(),players=len(players),
        sources='Wikipedia (infoboxes, honours sections) and Wikidata (head-coach tenures)'),
    clubs=cl,nations=nl,honours=hons,coaches=coaches,
    players=[dict(id=i,n=p['name'],w=p['w'],c=p['pc'],t=p['pn'],h=sorted(hidx[k] for k in p['ph'] if k in hidx),
                  m=[[cidx[co],v[0],v[1]] for co,v in p['pm'].items()]) for i,p in enumerate(players)])
json.dump(out,open('data.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in out.items() if hasattr(v,'__len__')})
import os;print(os.path.getsize('data.json'))
# the 20 coaches coverage
names=['Mourinho','Oliver Glasner','Luis Enrique','Benítez','Capello','Ranieri','Hodgson','Allardyce','Postecoglou','Tuchel','Xabi Alonso','Iraola','Pochettino','Ancelotti','Guardiola','Conte','Van Gaal','Klopp','Unai Emery','Nuno']
for nm in names:
    ci=[i for i,c in enumerate(coaches) if nm.lower() in c['n'].lower()]
    print(nm,[coaches[i]['n'] for i in ci],[sum(1 for p in out['players'] if any(m[0]==i for m in p['m'])) for i in ci])
