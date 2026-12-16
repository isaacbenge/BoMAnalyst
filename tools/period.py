"""Separate register check. Numbered excerpts and other passages, compared on adjacent blocks."""
from scan import *
from texts import csv,hashlib,re
from math import ceil
from stories import stories

def corpora():
    for src in ['1830','modern','kjv']:
        yield src,words(' '.join(read(data/(src+'.json')).values()))
    comps=research/'comparators'
    files=sorted(comps.glob('*.md'))
    assert len(files)==3
    hashes={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
    if (research/'period-hashes.json').exists():
        assert hashes==read(research/'period-hashes.json')
    else:write(research/'period-hashes.json',hashes)
    for file in files:
        lines=file.read_text(encoding='utf-8-sig').splitlines()
        if 'Andrew' in file.name:
            selected=[s for s in lines[29:365] if not re.match(r'^(?:Chapter|Chpater|Tune|January|November|March|April)\b',s.strip())]
            key='Andrew 1815'
        elif 'John' in file.name:
            selected=[s for s in lines[11:] if re.match(r'^\d+\.',s)]
            key='John 1812'
        elif 'War' in file.name:
            selected=[s for s in lines[273:4677] if re.match(r'^\d+\s+[A-Za-z]',s)]
            key='Hunt 1816 excerpt'
        yield key,words(' '.join(selected))
def proximity(key,x,links):
    n=len(x)//120
    expected=observed=0
    for i in range(n):
        w=x[120*i:120*i+120]
        k=sum(t in links for t in w)
        observed+=sum(a in links and b in links for a,b in zip(w,w[1:]))
        expected+=k*(k-1)/120
    return dict(key=key,blocks=n,pairs=observed,expected=round(expected,4),ratio=round(observed/expected,5))

def main():
    adjustment={tag:[] for tag in ('full','omit')}
    with (research/'period.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(['text','tokens','full blocks','measure','mean','p50','p95','max','first maximum block (1-based)'])
        for key,x in corpora():
            adjustment['full'].append(proximity(key,x,LINK))
            adjustment['omit'].append(proximity(key,x,LINK-{'behold'}))
            rows=[dict(score(x[i:i+120])) for i in range(0,len(x)-119,120)]
            print(key,len(x),len(rows))
            for metric,*_ in stories[:9]:
                values=[r[metric] for r in rows]
                ordered=sorted(values)
                quant=lambda q:ordered[ceil(len(values)*q)-1]
                w.writerow([key,len(x),len(rows),metric,round(sum(values)/len(values),5),quant(.5),quant(.95),max(values),values.index(max(values))+1])
    write(research/'composition.json',adjustment)
if __name__=='__main__': main()
