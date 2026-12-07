"""Merge equivalent competitions after finalize.py (run: python3 post.py data.json)."""
import json,sys
f=sys.argv[1] if len(sys.argv)>1 else 'data.json'
D=json.load(open(f));H=D['honours']
ix={h['n']:i for i,h in enumerate(H)}
def merge(canon_name,dups,aliases,label):
    c=ix[canon_name]
    for d in dups:
        if d in ix:
            di=ix[d]
            for p in D['players']:
                if di in p['h']:
                    p['h']=[x for x in p['h'] if x!=di]
                    if c not in p['h']: p['h'].append(c)
            H[di]['hidden']=True
    H[c]['a']=sorted(set(H[c]['a']+aliases+[canon_name]))
    H[c]['n']=label
merge('UEFA Champions League',['European Cup'],['European Cup',"European Champion Clubs' Cup",'Champions League'],'UEFA Champions League / European Cup')
merge('UEFA Europa League',['UEFA Cup'],['UEFA Cup','Europa Cup','Europa League','UEFA Cup / Europa League'],'UEFA Europa League / UEFA Cup')
json.dump(D,open(f,'w'),ensure_ascii=False,separators=(',',':'))
