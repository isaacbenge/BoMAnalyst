"""Recover 1830 text from BYU OpenScripture's aligned cells. Modern references are locators."""
import json, re, hashlib, csv, collections, sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data,raw,research = (root/name for name in ('data','raw','research'))
def read(file):
    return json.loads(file.read_text(encoding='utf-8-sig'))
def write(file,obj):
    file.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
def words(s):
    return re.findall("[a-z]+",s.lower())
def verses(testament):
    for b in read(raw/(testament+'.json'))['books']:
        for c in b['chapters']:
            for v in c['verses']:
                yield v['reference'],v['text']
def extract():
    modern=dict(verses('book-of-mormon'))
    kjv=dict(list(verses('old-testament'))+list(verses('new-testament')))
    pearl=dict(verses('pearl-of-great-price'))
    dc={v['reference']:v['text'] for section in read(raw/'doctrine-and-covenants.json')['sections'] for v in section['verses']}
    assert len({k.split(':')[0] for k in dc})==138 and len({k.split(':')[0] for k in pearl})==16
    old=collections.defaultdict(str)
    audit=collections.defaultdict(str)
    for f in sorted((raw/'byu').glob('*.tsv')):
        lines=f.read_text(encoding='utf-8-sig').splitlines()
        assert lines[0].split('\t')[2::7]==['1830','2013']
        for line in lines[1:]:
            row=line.split('\t')
            assert len(row)==10
            for target,i in [(old,2),(audit,9)]:
                target[row[0]]+=row[i].replace('∅','').replace('⌴',' ')
    assert set(modern)==set(old) and len(modern)==6604 and len(kjv)==31102
    old={r:re.sub(r'\s+',' ',old[r].replace('[hoofs]', '')).strip() for r in modern}
    for key,vs in [('1830',old),('modern',modern),('kjv',kjv),('pearl',pearl),('dc',dc)]:
        print(key,len(vs),len(set(r.split(':')[0] for r in vs)),sum(len(words(s)) for s in vs.values()))
        write(data/(key+'.json'),vs)
    diffs=[r for r in modern if words(audit[r])!=words(modern[r])]
    with open(research/'transcription-audit.csv','w',newline='',encoding='utf-8-sig') as fp:
        w=csv.writer(fp)
        w.writerow(['locator','OpenScripture 2013','bcbooks modern'])
        w.writerows((r,audit[r],modern[r]) for r in diffs)
    print('Modern token disagreements',len(diffs),'empty', [r for r,s in old.items() if not words(s)])
    print(collections.Counter(ch for s in old.values() for ch in s if ch not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ .,;!?-:'\""))
    manifest={f.relative_to(root).as_posix():hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(raw.rglob('*')) if f.is_file()}
    if (research/'sha256.json').exists():
        assert manifest==read(research/'sha256.json'),"Input hash has changed. Check edition before rebuilding."
    else: write(research/'sha256.json',manifest)
if __name__=='__main__':extract()

