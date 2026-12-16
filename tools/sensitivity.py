"""Remove each single lexicon entry in turn and rescan the 120-word verse starts."""
from scan import *
from texts import csv

def omit(vs):
    labels={'chains':LINK,'neg':NEG,'aux':AUX}
    best={m:{term:(-1,'') for term in sorted(dictionary)} for m,dictionary in labels.items()}
    for _,r,_,x in windows(vs,120):
        counts=Counter(x)
        edges=[(a,b) for a,b in zip(x,x[1:]) if a in LINK and b in LINK]
        affected=Counter(t for pair in edges for t in set(pair))
        for m,dictionary in labels.items():
            c=affected if m=='chains' else counts
            base=len(edges) if m=='chains' else sum(counts[t] for t in dictionary)
            for term,(old,ref) in best[m].items():
                if base-c[term]>old:best[m][term]=(base-c[term],r)
    return best
def main():
    a,b,k=[omit(read(data/(key+'.json'))) for key in ['1830','modern','kjv']]
    with (research/'sensitivity.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(['metric','removed','1830 max','1830 start','modern max','modern start','KJV max','KJV start'])
        for m in a:
            losing=[]
            for term in a[m]:
                w.writerow([m,term,*a[m][term],*b[m][term],*k[m][term]])
                if a[m][term][0]<=k[m][term][0]:
                    losing.append((term,a[m][term][0],k[m][term][0]))
            print(m,len(a[m])-len(losing),len(a[m]),losing,Counter(val[1].split(':')[0] for val in a[m].values()))
if __name__=='__main__':main()
