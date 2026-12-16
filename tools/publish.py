from scan import *
from parallels import build
from stories import stories
from texts import csv

def highlight(m,x):
    pos=defaultdict(list)
    for i,t in enumerate(x):pos[t].append(i)
    if m=='chains':return sorted({j for i,(a,b) in enumerate(zip(x,x[1:])) if a in LINK and b in LINK for j in (i,i+1)})
    if m=='ticks':return sorted({j for p in pos.values() for a,i,b in zip(p,p[1:],p[2:]) if b-i==i-a for j in (a,i,b)})
    if m=='reach':
        n=len(x)//3
        keys=(set(x[:n])&set(x[2*n:]))-set(x[n:2*n])-COMMON
    else:keys={'neg':NEG,'aux':AUX,'links':LINK,'doubles':{t for t,p in pos.items() if len(p)==2},'pronoun':FIRST|SECOND,'number':FIRST}[m]
    return [i for i,t in enumerate(x) if t in keys]
def compile_data():
    allpos=read(research/'all-starts.json')
    sets={name:read(data/(name+'.json')) for name in ('1830','modern','kjv')}
    history=build(sets)
    math=[]
    for i,(metric,title,unit,ref,summary,method,limit) in enumerate(stories,1):
        math.append(dict(type='pattern',id=f'M{i:02}',metric=metric,title=title,unit=unit,ref=ref,summary=summary,method=method,limit=limit,results={}))
    math[0]['composition']=read(research/'composition.json')
    for name,vs in sets.items():
        for n in (90,120,150):
            result=read(research/(name+str(n)+'.json'))
            wx={r:x for k,r,e,x in windows(vs,n)}
            for s in math[:9]:
                m=s['metric']
                rows=result['rows'][m]
                points=[]
                for p,r,e in rows if name!='kjv' else rows[:1]:
                    x=wx[r]
                    points.append([p,r.split(':')[0],r,e,highlight(m,x)])
                s['results'][name+str(n)]=dict(rows=points,eligible=len(rows),windows=result['windows'],every=allpos[name][str(n)]['best'].get(m))
        for s in math[9:]:
            m=s['metric']
            if name=='kjv' and m=='rare':continue
            rows=read(research/(name+'-'+m+'.json'))
            s['results'][name]=dict(rows=rows if name!='kjv' else rows[:1],eligible=len(rows))
    lex={k:sorted(a) for k,a in [('first',FIRST),('second',SECOND),('third',THIRD),('links',LINK),('neg',NEG),('aux',AUX),('common',COMMON)]}
    write(data/'atlas.json',dict(records=math+history,lex=lex))
    report(math,history,lex)

def report(math,history,lex):
    lines=['# Book of Mormon | Field notes','',
      'Twelve exploratory measurements and twelve historical comparisons. The measured rankings are reproducible within these transcriptions. First publication, composition in any particular language and historical identity are unresolved. The literary features and archaeological discoveries themselves are often known. See [methods and prior work](METHODS.md) and the [query log](search-log.json). The [12 additional studies of Christ](CHRIST.md) cover names, descriptions and teachings.',
      '','## Text measurements','',
      'The first nine rows compare maxima among verse-start windows of 120 tokens contained in one modern chapter. M10 counts strings per pair of chapters, M11 measures divergence and M12 counts books. Ties show the first result in text order except for the pair graph, which follows trigram encounter order. Detailed rankings are in the adjacent JSON files.','',
      '| ID | Measure | 1830 peak | Modern peak | KJV peak |','|---|---|---|---|---|']
    def fmt(s,name):
        r=s['results'].get(name+('120' if len(s['results'])>3 else ''))
        if not r:return 'Filter only'
        score,k,*rest=r['rows'][0]
        return f"{score} · {rest[0] if len(rest)==3 else ' + '.join(k) if isinstance(k,list) else k}"
    for s in math:lines.append('| '+' | '.join([s['id'],s['unit']]+[fmt(s,t) for t in ['1830','modern','kjv']])+' |')
    for i,s in enumerate(math):
        lines+=['',f"### {s['id']} · {s['title']}",'',s['summary'],'',s['method'],'',s['limit']]
        if i==0:
            lines+=['','#### Does vocabulary alone explain the gap?','',
              'A separate check uses adjacent blocks of 120 words, starting at the first token and allowing chapter crossings. It preserves the number of linking words per block in the comparison. For k linking words in a block, a uniform shuffle predicts k(k−1)/120 adjacent pairs. Ratios below one indicate fewer neighboring links than that benchmark.','',
              '| Corpus | Blocks | Pairs | Expected | Ratio | Ratio without “behold” |','|---|---|---|---|---|---|']
            for a,b in zip(s['composition']['full'],s['composition']['omit']):
                lines.append(f"| {a['key']} | {a['blocks']} | {a['pairs']} | {a['expected']:.2f} | {a['ratio']:.3f} | {b['ratio']:.3f} |")
            lines+=['','The 1830 text is close to the shuffled count. The KJV and the three period samples contain fewer pairs than their within-block word counts predict. Removing “behold” narrows the gap. A shuffle removes syntax, so the ratio cannot establish intent or origin. The 1812 sample has only six blocks. [Source and excerpt rules](METHODS.md) · [Block summaries](period.csv) · [Term omissions](sensitivity.csv).']
        if i<9:
            lines+=['','| Width | 1830 | Modern | KJV |','|---|---|---|---|']
            for n in ('90','120','150'):
                def entry(src):
                    p,k,r,e,h=s['results'][src+n]['rows'][0]
                    return f'{p} · {r}'
                lines+=['| '+n+' | '+' | '.join(entry(src) for src in ['1830','modern','kjv'])+' |']
    lines+=['','## Comparisons with material evidence','',
        'The dates in the citations refer to research or reporting. Chapter counts below require at least one word from each of three hand-picked groups, in any order. The shortest span includes both endpoints. The cited passage may be broader than this mechanical match. The filter does not read meaning, and no score rates the probability of historical contact.']
    with (research/'spans.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow(['id','edition','chapter','tokens','start','end','zero_based_offset','hits'])
        for s in history:
            k=s['chapter']
            rows=s['results']
            anchor=next(x for x in rows['1830'] if x[1]==k)
            for key,rs in rows.items():
                for p,ch,r,e,i,a in rs:w.writerow([s['id'],key,ch,p,r,e,i,' / '.join(t+' @ '+v for t,v in a)])
            counts=', '.join(f"{len(rs)} of {1189 if src=='kjv' else 239} ({src.upper()})" for src,rs in rows.items())
            lines+=['',f"### {s['id']} · {s['title']}",'',f"**{k}:{s['verses']} · {s['place']}**",'',s['summary'],'',s['observation']+f" [{s['source']}]({s['url']})",'',s['limit'],'',f"**Next test** — {s['test']}",'',
             ' / '.join(' '.join(g) for g in s['terms']),'',f"Matches by chapter — {counts}. The selected 1830 chapter spans **{anchor[0]} tokens** from {anchor[2]} through {anchor[3]}. See [all hits](spans.csv)."]
    lines+=['','## Word lists','']+['- **'+k+'** — '+' '.join(v) for k,v in lex.items()]
    (research/'FINDINGS.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
if __name__=='__main__': compile_data()
