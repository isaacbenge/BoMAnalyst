"""Exhaustive *verse-start* windows. Always restrict to one modern chapter."""
from collections import Counter, defaultdict
from itertools import groupby
from texts import words,read,write,data,research
import sys

FIRST=set('i me my mine we us our ours'.split())
SECOND=set('ye you your yours thee thou thy thine'.split())
THIRD=set('he him his she her hers they them their theirs'.split())
LINK=set('and or but for if that when then because therefore wherefore as while lest until since although notwithstanding nevertheless yea behold now yet except thus even also after before'.split())
NEG=set('no nor neither not never nothing none cannot without'.split())
AUX=set('am is are was were be been being had have hath has do did doth shall shalt will wilt must may might would wouldst can could should'.split())
COMMON=set('a an the of to in on from at by with unto into out upon all every this there it which who whom these those what both about over up against through so some according great very'.split()) | FIRST|SECOND|THIRD|LINK|NEG|AUX
def groups(vs):
    for k,g in groupby(vs,key=lambda r:r.split(':')[0]):
        starts,loc,x=[],[],[]
        for r in g:
            w=words(vs[r])
            starts.append((r,len(x)))
            x.extend(w)
            loc.extend([r]*len(w))
        yield k,starts,loc,x
def windows(vs,n):
    for k,starts,loc,x in groups(vs):
        for r,i in starts:
            if i+n<=len(x):
                yield k,r,loc[i+n-1],x[i:i+n]
def runs(s):
    return sum(1 for _ in groupby(s))
def score(x):
    c=Counter(x)
    loc=defaultdict(list)
    for i,t in enumerate(x):loc[t].append(i)
    pairs=set(zip(x,x[1:]))
    # positional and vocabulary metrics
    yield 'flips',sum(a<b and (b,a) in pairs for a,b in pairs)
    yield 'hinge',sum(a==b!=m for a,m,b in zip(x,x[1:],x[2:]))
    yield 'ticks',sum(i-a==b-i for p in loc.values() for a,i,b in zip(p,p[1:],p[2:]))
    yield 'doubles',sum(n==2 for n in c.values())
    yield 'diverse',len(c)
    yield 'compression',len(x)-len(c)
    yield 'tails',max(Counter(t[-4:] for t in c if len(t)>4).values(),default=0)
    yield 'roots',max(Counter(t[:4] for t in c if len(t)>4).values(),default=0)
    yield 'pronoun',runs(1 if t in FIRST else 2 for t in x if t in FIRST or t in SECOND)
    yield 'number',runs(t in {'i','me','my','mine'} for t in x if t in FIRST)
    yield 'neg',sum(c[t] for t in NEG)
    yield 'links',len(LINK & c.keys())
    yield 'aux',sum(c[t] for t in AUX)
    yield 'gap',max((len(list(g)) for k,g in groupby(x,key=lambda t:t!='and') if k),default=0)
    yield 'without',max((len(list(g)) for k,g in groupby(x,key=lambda t:t not in COMMON) if k),default=0)
    yield 'reach',len({t for t in x[:len(x)//3] if t not in COMMON}&set(x[len(x)*2//3:])-set(x[len(x)//3:len(x)*2//3]))
    yield 'triad',len({t for t in x[:len(x)//3] if t not in COMMON}&set(x[len(x)*2//3:])&set(x[len(x)//3:len(x)*2//3]))
    yield 'pairs',sum(a!=b and (a,b) in pairs for a,b in zip(x,x[1:]))-sum(a!=b for a,b in pairs)
    frames=defaultdict(set)
    cont=defaultdict(set)
    for a,m,b in zip(x,x[1:],x[2:]):
        frames[a,b].add(m)
        cont[a,m].add(b)
    yield 'slots',max(map(len,frames.values()))
    yield 'fork',max(map(len,cont.values()))
    yield 'lattice',sum(len(s)>=3 for s in frames.values())
    yield 'bridge',sum(1 for a,b in pairs if a not in COMMON and b not in COMMON and (b,a) in pairs and a<b)
    yield 'spelling',max(Counter(len(t) for t in c if len(t)>=7).values(),default=0)
    yield 'balance',sum(a in c and n==c[a] for t,n in c.items() if n>=2 for a in (t+'s',t+'ed',t+'ing'))
    # fixed constructions
    yield 'possessive',len({b for a,b in zip(x,x[1:]) if a in {'my','our','thy','your','his','her','their'}})
    yield 'or',len({(a,b) for a,m,b in zip(x,x[1:],x[2:]) if m=='or'})
    yield 'chains',sum(a in LINK and b in LINK for a,b in zip(x,x[1:]))
    yield 'sandwich',sum(n>=3 and t not in COMMON for t,n in c.items())
    yield 'clusters',sum((b-a<=6) for t,p in loc.items() if t not in COMMON for a,b in zip(p,p[1:]))
    yield 'pairvar',len({(a,b) for a,b in pairs if a in LINK and b in LINK})
def scan(vs,n):
    best=defaultdict(dict)
    count=0
    for k,r,end,x in windows(vs,n):
        count+=1
        for name,value in score(x):
            if k not in best[name] or value>best[name][k][0]:
                best[name][k]=value,r,end
    return {m:sorted(v.values(),key=lambda z:-z[0]) for m,v in best.items()},count
if __name__=='__main__':
    for n in map(int,sys.argv[1:] or ['120']):
        for src in ['1830','modern','kjv']:
            out,count=scan(read(data/(src+'.json')),n)
            print(n,src,count,flush=True)
            write(research/(src+str(n)+'.json'),dict(rows=out,windows=count))
