"""Rebuild the offline reference shelf from download-aids.ps1 inputs."""
from pathlib import Path
import json, re, csv, html, hashlib
from collections import Counter

root = Path(__file__).resolve().parents[1]
source = root/'output/aids'
def lines(name):
    return (source/name).open(encoding='utf-8-sig')
refs = list(json.loads((root/'data/kjv.json').read_text(encoding='utf-8')))
lookup = {r:i for i,r in enumerate(refs)}
books = list(dict.fromkeys(x.rsplit(' ',1)[0] for x in refs))
codes = 'Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split()
assert len(books)==len(codes)==66
names = dict(zip(codes,books))

def clean(s):
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', s)).split())

def dictionary():
    words = {}
    for word,body in csv.reader(lines('webster.csv')):
        text = '\n'.join(filter(None,map(clean,re.split('</p>|<br */?>',body))))
        if word and text:
            words.setdefault(word.strip().lower(),[]).append(text)
    return {w:'\n'.join(dict.fromkeys(parts)) for w,parts in words.items()}

def language():
    lex = {}
    for file in ['TBESH','TBESG']:
        for line in lines(file+'.txt'):
            x = line.split('\t')
            if len(x)>6 and re.fullmatch('[HG][0-9]{4}[a-z]?',x[0]):
                for key in (x[1].split(' ')[0],x[0].upper()):
                    lex.setdefault(key,[clean(x[3]),clean(x[4]),clean(x[6])])
    ids,terms,verses = {},[],[[] for _ in refs]
    skipped = Counter()
    for file in ['Gen-Deu','Jos-Est','Job-Sng','Isa-Mal','Mat-Jhn','Act-Rev']:
        greek = file in ('Mat-Jhn','Act-Rev')
        for line in lines(file+'.txt'):
            x = line.split('\t')
            m = re.match(r'^(\w{3})\.(\d+)\.(\d+)(.*?)#\d+\w*=(.*)',x[0])
            if not m: continue
            book,chapter,verse,other,flags = m.groups()
            mode = re.sub(r'\([^)]*\)','',flags).upper()
            if greek:
                if 'K' not in mode: continue
                override = re.search(r'\[(\d+)\.(\d+)\]',other)
                if override: chapter,verse = override.groups()
                lang = 'Greek'
                number = re.match(r'G\d{4}[A-Za-z]*',x[3])
                lemma,_,sense = x[4].partition('=')
            else:
                if not mode.startswith(('L','Q','R')): continue
                lang = 'Aramaic' if x[5].startswith('A') else 'Hebrew'
                number = re.search(r'(?<=\{)H\d{4}[A-Za-z]*',x[4])
                hint = re.search(r'\{H\w+=([^=}]+)=([^}»]+)',x[11])
                lemma,sense = hint.groups() if hint else ('','')
            ref = names[book]+' '+chapter+':'+verse
            if ref not in lookup:
                skipped[ref]+=1
                continue
            if not number: continue
            key = number.group()
            if (key,lang) not in ids:
                original,roman,gloss = lex.get(key,[clean(lemma),'',clean(sense.strip(': '))])
                if not original or not gloss: continue
                ids[key,lang] = len(terms)
                terms.append([key,original,roman,gloss.split('@')[0].replace('_',' '),lang])
            group = verses[lookup[ref]]
            if ids[key,lang] not in group: group.append(ids[key,lang])
    print('Languages',len(terms),'entries,',sum(map(bool,verses)),'of',len(refs),'verses, unmapped',len(skipped),skipped.most_common(5))
    return dict(terms=terms,verses=verses)

def places():
    locations = {x['id']:x['lonlat'] for x in map(json.loads,lines('modern.jsonl')) if x.get('lonlat')}
    result = []
    for row in map(json.loads,lines('ancient.jsonl')):
        if 'settlement' not in row['types'] or 'special' in row['types']: continue
        choices = sorted(row.get('modern_associations',{}).items(),key=lambda a:-a[1]['score'])
        if not choices: continue
        key,match = choices[0]
        if match['score']<600 or key not in locations: continue
        if len(choices)>1 and choices[1][1]['score']>=match['score']-100: continue
        lon,lat = map(float,locations[key].split(','))
        if not (-8<lon<52 and 20<lat<48): continue
        ids = set()
        for item in row.get('verses',[]):
            if 'kjv' not in item['translations']: continue
            s = item['sort']
            b = int(s[:2])-1
            if b<0 or b>=66: continue
            ref = f'{books[b]} {int(s[2:5])}:{int(s[5:8])}'
            if ref in lookup: ids.add(lookup[ref])
        if ids:
            result.append([row['friendly_id'],match['name'],round(lon,4),round(lat,4),sorted(ids)])
    return sorted(result)

def shapes(name):
    paths = []
    water = name=='rivers'
    for f in json.load(lines(name+'.json'))['features']:
        g,p = f['geometry'],f['properties']
        if not g: continue
        if water and not re.search('Jordan|Nile|Tigris|Euphrates|Orontes',str(p.get('name_en') or p.get('name'))): continue
        parts = g['coordinates'] if g['type'].startswith('Multi') else [g['coordinates']]
        for part in parts:
            if not water: part = part[0]
            if not any(-10<x<54 and 18<y<50 for x,y,*_ in part): continue
            # Clamp remote parts outside the viewport. Preserve the polygon edge.
            pts = []
            for x,y,*_ in part:
                pt = [round(max(-11,min(55,x)),3),round(max(17,min(51,y)),3)]
                if not pts or pts[-1]!=pt: pts.append(pt)
            if len(pts)>=2: paths.append(pts)
    return paths

if __name__=='__main__':
    shelf = dict(sha=hashlib.sha256((root/'data/kjv.json').read_bytes()).hexdigest(),webster=dictionary(),**language(),places=places(),**{k:shapes(k) for k in ('land','lakes','rivers')})
    print('Shelf',[(k,len(v)) for k,v in shelf.items()])
    assert len(shelf['webster'])>50000 and len(shelf['places'])>100 and sum(map(bool,shelf['verses']))>30000
    (root/'data/aids.json').write_text(json.dumps(shelf,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
