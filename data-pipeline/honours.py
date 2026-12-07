import re
from parse import strip_refs
NONWIN=re.compile(r"runner|second place|third place|fourth|finalist|bronze|silver|nominee|nominat|shortlist|team of the|squad of|team of|best xi|all-star|all star|hall of fame|top (three|five|ten|10)|candidate|\b(2nd|3rd|4th)\b|\bplace\b|(fifth|sixth|seventh|eighth|ninth|tenth)\b|coach\b|manager of the|appearances|\brecord\b|most |youngest|oldest|fastest|walk of fame|inducted|order of|knight|\bMBE\b|\bOBE\b|\bCBE\b|honorary|freedom of|medal of|legion|cavaliere|commander|officer|golden foot|of the (month|week)|goal of|man of the match|world team|world 11|world xi|dream team|fifa 100|iffhs|player of the (match|tournament)|fan'?s? (vote|choice)|appearance|international federation|tribute award|lifetime|legend|president's award|hall",re.I)
YOUTHCTX=re.compile(r'\bU-?\d{2}\b|under[- ]?\d|youth|olympic|junior|\bB\b team',re.I)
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
            ctx=(hm.group(2) if hm else bm.group(1))
            skip=bool(NONWIN.search(ctx)) or bool(YOUTHCTX.search(ctx))
            continue
        if l.startswith('*') and not l.startswith('**'):
            if skip: continue
            body=l.lstrip('* ').strip()
            if body.startswith('[[File') or body.startswith('[[Image'): continue
            head,rem=(body.split(':',1)+[''])[:2] if ':' in body else (body,'')
            if NONWIN.search(head): continue
            rem=re.split(r'[;,]?\s*(?:runners?-?\s*up|finalists?|second place|third place|semi-?finalists?|nominee)\b',rem,1,flags=re.I)[0]
            rem_plain=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',rem)
            if ':' in rem_plain: continue
            LK=[x for x in re.findall(r'\[\[([^\]\|]+)(?:\|([^\]]*))?\]\]',head) if not re.match(r'^\d{4}',x[0])]
            tx=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',head)
            tx=re.sub(r"'''?",'',tx); tx=re.sub(r'<[^>]+>','',tx); tx=re.sub(r'\{\{[^}]*\}\}','',tx)
            tx=re.sub(r'\s*\(\d+\)\s*$','',tx).strip()
            tg=LK[0][0].strip() if LK else None
            if len(tx)<3 or len(tx.split())>9: continue
            if YOUTHCTX.search(tx) : continue
            out.append(dict(t=tg,x=tx))
    return out
