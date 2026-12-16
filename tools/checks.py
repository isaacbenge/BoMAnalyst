"""Move the starting point one word at a time, rather than depending on later verse starts."""
from scan import *

def every(vs,n):
    best={}
    total=0
    for k,starts,loc,x in groups(vs):
        if len(x)<n: continue
        total+=len(x)-n+1
        for name,arr,width in [('chains',[int(a in LINK and b in LINK) for a,b in zip(x,x[1:])],n-1),
                               ('neg',[int(t in NEG) for t in x],n),
                               ('aux',[int(t in AUX) for t in x],n)]:
            z=sum(arr[:width])
            for i in range(len(x)-n+1):
                if i>0:z+=arr[i+width-1]-arr[i-1]
                if name not in best or z>best[name][0]:
                    best[name]=z,loc[i],loc[i+n-1],i
    return dict(best=best,count=total)
if __name__=='__main__':
    out={}
    for src in ('1830','modern','kjv'):
        vs=read(data/(src+'.json'))
        out[src]={str(w):every(vs,w) for w in (90,120,150)}
        print(src,out[src])
    write(research/'all-starts.json',out)
