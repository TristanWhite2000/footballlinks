import json, re
W=json.load(open('wikitext.json'))
def strip_refs(s):
    s=re.sub(r'<ref[^>]*?/>','',s)
    s=re.sub(r'<ref.*?</ref>','',s,flags=re.S)
    s=re.sub(r'<!--.*?-->','',s,flags=re.S)
    return s
def infobox(t):
    i=t.find('{{Infobox football biography'); 
    if i<0:
        m=re.search(r'\{\{\s*Infobox (football|soccer) biography',t,re.I); 
        if not m: return None
        i=m.start()
    depth=0;j=i
    while j<len(t):
        if t.startswith('{{',j): depth+=1; j+=2
        elif t.startswith('}}',j):
            depth-=1; j+=2
            if depth==0: break
        else: j+=1
    return strip_refs(t[i:j])
def fields(ib):
    f={}
    # split on top-level |key = 
    depth=0;cur='';parts=[]
    k=0
    while k<len(ib):
        two=ib[k:k+2]
        if two in('{{','[['): depth+=1;cur+=two;k+=2;continue
        if two in('}}',']]'): depth-=1;cur+=two;k+=2;continue
        if ib[k]=='|' and depth==1: parts.append(cur);cur=''
        else: cur+=ib[k]
        k+=1
    parts.append(cur)
    for p in parts[1:]:
        if '=' in p:
            a,b=p.split('=',1); f[a.strip()]=b.strip()
    return f
def link_target(s):
    m=re.search(r'\[\[([^\]\|#]+)(?:#[^\]\|]*)?(?:\|([^\]]*))?\]\]',s)
    return (m.group(1).strip(),(m.group(2) or m.group(1)).strip()) if m else (None,None)
def years(s):
    s=re.sub(r'\{\{[^}]*\}\}','',s)
    nums=re.findall(r'\d{4}',s)
    if not nums: return None
    a=int(nums[0])
    if len(nums)>=2: b=int(nums[1])
    elif re.search(r'[–—-]\s*$',s.strip()) or re.search(r'[–—-]\s*(present|$)',s.strip()): b=None
    else: b=a
    return a,b
YOUTH=re.compile(r'\bU-?\d{2}\b|under[- ]\d|youth|Olympic|(?<![\w.])B(?![\w.])|\bII\b|\bIII\b|reserve|Castilla|academy|juvenil|Juniors?$|Primavera|amateur|\bXI\b|futsal|beach|women|\(B\)|\bB team|Mallorca B|Atlètic|Filial',re.I)
def parse_player(t):
    ib=infobox(t)
    if not ib: return None
    f=fields(ib)
    clubs=[];nats=[]
    for n in range(1,60):
        c=f.get(f'clubs{n}'); y=f.get(f'years{n}')
        if c is None: 
            if n>30: break
            continue
        if re.search(r'youth',c,re.I): continue
        tg,tx=link_target(c)
        if not tg or YOUTH.search(tg) or YOUTH.search(tx or ''): continue
        yy=years(y or '')
        if not yy: continue
        clubs.append(dict(t=tg,x=tx,a=yy[0],b=yy[1],loan=bool(re.search('loan',c,re.I))))
    for n in range(1,40):
        c=f.get(f'nationalteam{n}') or f.get(f'national_team{n}'); y=f.get(f'nationalyears{n}') or f.get(f'national_years{n}')
        caps=f.get(f'nationalcaps{n}') or f.get(f'national_caps{n}') or ''
        if c is None: continue
        tg,tx=link_target(c)
        if not tg: continue
        if YOUTH.search(tg) or YOUTH.search(tx or ''): continue
        if not re.search(r'national.*(football|soccer)\s+team',tg,re.I): continue
        cm=re.match(r'\s*(\d+)',caps)
        if cm and int(cm.group(1))==0: continue
        yy=years(y or '') or (None,None)
        nats.append(dict(t=tg,x=tx,a=yy[0],b=yy[1]))
    return clubs,nats
NONWIN=re.compile(r'runner|second place|third place|fourth|finalist|bronze|silver|nominee|nominat|shortlist|team of the|squad of|team of|best xi|all-star|all star|hall of fame|top (three|five|ten|10)|candidate|\b(2nd|3rd|4th)\b|\bplace\b|\bfinal\b|appearances|record|most |youngest|oldest|fastest|walk of fame|inducted|order of|knight|\bMBE\b|\bOBE\b|honorary|freedom|medal of|legion|cavaliere|commander|officer|grand|golden foot|player of the (month|week)|goal of the|team of|XI',re.I)
def honours(t):
    t=strip_refs(t)
    m=re.search(r'^==\s*(Honou?rs[^=]*)==\s*$',t,re.M)
    if not m: return None
    rest=t[m.end():]
    m2=re.search(r'^==[^=].*==\s*$',rest,re.M)
    sec=rest[:m2.start()] if m2 else rest
    out=[]; ctx=''; skip=False
    for line in sec.split('\n'):
        l=line.strip()
        hm=re.match(r'^(={3,})\s*(.*?)\s*\1$',l)
        bm=re.match(r"^'''(.*?)'''\s*:?$",l)
        if hm or bm:
            ctx=(hm.group(2) if hm else bm.group(1)); 
            skip=bool(NONWIN.search(ctx)) or bool(re.search(r'\bU-?\d{2}\b|under[- ]?\d|youth|olympic|junior',ctx,re.I))
            continue
        if l.startswith('*') and not l.startswith('**'):
            if skip: continue
            body=l.lstrip('* ').strip()
            head=body.split(':')[0] if ':' in body else body
            # head part before colon
            if NONWIN.search(head): continue
            # require some year after the colon? allow
            lk=[x for x in re.findall(r'\[\[([^\]\|#]+)(?:\|([^\]]*))?\]\]',head) if not re.match(r'^\d{4}',x[0])]
            if lk: tg=lk[0][0].strip(); tx=re.sub(r'\[\[|\]\]','',head); tx=re.sub(r"'''?",'',tx).strip()
            else:
                tx=re.sub(r"'''?",'',head).strip(); tg=None
            tx=re.sub(r'\s*\(\d+\)\s*$','',tx).strip()
            if len(tx)<3: continue
            out.append(dict(t=tg,x=tx,ctx=ctx))
    return out
if __name__=='__main__':
    res={}
    for n,t in W.items():
        p=parse_player(t)
        from honours import honours as H2
        h=H2(t)
        res[n]={'clubs':p[0] if p else None,'nats':p[1] if p else None,'hon':h}
        if not p or not p[0]: print('NOINFOBOX/CLUBS',n)
        if h is None: print('NOHONOURS',n)
    json.dump(res,open('parsed.json','w'),ensure_ascii=False)
    import collections
    print(sum(len(v['clubs'] or []) for v in res.values()),sum(len(v['nats'] or []) for v in res.values()),sum(len(v['hon'] or []) for v in res.values()))
