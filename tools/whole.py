"""Chapter-wide diagnostics, independent of the 120-token window design."""
from scan import *
from math import log2
from itertools import combinations

def ngrams(x,n):
    return zip(*(x[i:] for i in range(n)))
def rare(vs,kjv,ng=3):
    # link two chapters if their shared trigram is exclusive to those chapters and not in KJV
    biblical={g for _,_,_,x in groups(kjv) for g in ngrams(x,ng)}
    by=defaultdict(dict)
    for k,_,loc,x in groups(vs):
        for i,g in enumerate(ngrams(x,ng)):
            if g not in biblical and not set(g)<=COMMON:
                by[g].setdefault(k,(i,loc[i]))
    links=defaultdict(list)
    for g,chapters in by.items():
        if len(chapters)!=2: continue
        (a,(i,ra)),(b,(j,rb))=chapters.items()
        if a.rsplit(' ',1)[0]==b.rsplit(' ',1)[0]:continue
        links[a,b].append((i,j,ra,rb,' '.join(g)))
    for pair,values in links.items():
        chosen=[]
        for row in sorted(values):
            if all(abs(row[0]-p[0])>=ng and abs(row[1]-p[1])>=ng for p in chosen):
                chosen.append(row)
        yield len(chosen),pair,chosen

def category(t):
    if t in FIRST:return '1st'
    if t in SECOND:return '2nd'
    if t in THIRD:return '3rd'
    if t in LINK:return 'link'
    if t in NEG:return 'neg'
    if t in AUX:return 'verb'
    if t in COMMON:return 'other'
    return 'rest'
def shift(vs,n=300):
    for k,_,loc,x in groups(vs):
        if len(x)<2*n:continue
        cats=list(map(category,x))
        a,b=[Counter(ngrams(s,2)) for s in (cats[:n],cats[-n:])]
        impact={}
        for t in sorted(a.keys()|b.keys()):
            z=a[t]+b[t]
            impact[' → '.join(t)]=sum(i*log2(2*i/z) for i in (a[t],b[t]) if i)/(2*(n-1))
        detail=[(' → '.join(t),a[t],b[t]) for t in sorted(a.keys()|b.keys(),key=lambda t:(-impact[' → '.join(t)],t))]
        yield round(sum(impact.values()),6),k,detail

def sources(vs,kjv,n=8):
    lookup=defaultdict(dict)
    for k,_,loc,x in groups(kjv):
        for i,g in enumerate(ngrams(x,n)):
            # Keep the first verse as a locator for each KJV book.

            lookup[g].setdefault(k.rsplit(' ',1)[0],loc[i])
    for k,_,loc,x in groups(vs):
        first={}
        for i,g in enumerate(ngrams(x,n)):
            hits=lookup.get(g,{})
            bs=[b for b in hits if vs is not kjv or b!=k.rsplit(' ',1)[0]]
            if len(bs)==1:
                name=next(iter(bs))
                first.setdefault(name,(loc[i],' '.join(g),hits[name]))
        yield len(first),k,first

def compute():
    bible=read(data/'kjv.json')
    for name in ('1830','modern','kjv'):
        vs=bible if name=='kjv' else read(data/(name+'.json'))
        for method in (shift,sources,rare):
            if name=='kjv' and method==rare:continue
            rows=sorted(method(vs) if method==shift else method(vs,bible),key=lambda r:-r[0])
            print(name,method.__name__,len(rows),[(p,k) for p,k,d in rows[:6]],flush=True)
            write(research/(name+'-'+method.__name__+'.json'),rows)
if __name__=='__main__': compute()

