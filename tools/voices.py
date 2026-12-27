"""Build compact speaker runs and verb lemmas. Offline once the CC BY archive is cached."""
import hashlib, json, re, zipfile, difflib
from pathlib import Path
from collections import Counter,defaultdict
from urllib.request import urlretrieve

root=Path(__file__).resolve().parents[1]
folder=root/'data'
url='https://github.com/mikaelweiss/standard-works-corpus/releases/download/data-2026-10-29-154147/scripture-json.zip'
archive=root/'output/scripture-json.zip'
if not archive.exists():
    archive.parent.mkdir(exist_ok=True)
    urlretrieve(url,archive)
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='31869d159a907c61c32d941c56c02fe46ebf7fe48a7b879301d89eada4affb16'
z=zipfile.ZipFile(archive)
for item in ['CREDITS.md','LICENSE-DATA.txt']:
    (folder/('corpus-'+item)).write_bytes(z.read(item))
def table(k):return json.loads(z.read(k+'.json'))
def names(k):return {t['id']:t['name'] for t in table(k)}
def words(t):return re.findall('[a-z]+',t.lower())

books=names('book')
books.update({22:"Solomon's Song",85:'D&C'})
chapters={r['id']:books[r['book_id']]+' '+str(r['number']) for r in table('chapter') if r['edition_id'] in [1,4,5,6]}
refs={r['id']:chapters[r['chapter_id']]+':'+str(r['number']) for r in table('verse')
      if r['chapter_id'] in chapters and r['number']}
lemmas={r['id']:r['text'].lower() for r in table('headword') if r['language_id']==1}
people=names('entity')
people.update({9103:'Alma the Elder',9104:'Alma the Younger',8562:'Nephi, son of Lehi',9152:'Jacob, son of Lehi',
               9101:'Helaman, son of Alma',9102:'Helaman, son of Helaman',9118:'King Benjamin',9109:'Samuel the Lamanite',
               9083:'Moroni, son of Mormon',9928:'Captain Moroni',9177:'Nephi, son of Helaman',9106:'Nephi, son of Nephi'})
# Short distinctions from the corpus entity descriptions. Keep IDs in the index only.
people.update({
    4169:'Aaron, brother of Moses',10722:'Aaron, son of Mosiah',
    4209:'Abimelech, king of Gerar',4210:'Abimelech, son of Gideon',
    4383:'Amaziah, king of Judah',4384:'Amaziah, priest of Bethel',
    4552:'Azariah, prophet to Asa',4560:'Azariah, chief priest',
    4832:'Darius the Mede',4833:'Darius, king of Persia',
    5170:'Gideon, judge of Israel',9263:'Gideon, teacher among the Nephites',
    5375:'Herod, tetrarch of Galilee',5376:'Herod the Great',
    5709:'Jehu, son of Hanani',5710:'Jehu, king of Israel',
    5840:'Joash, king of Judah',5841:'Joash, king of Israel',5842:'Joash, father of Gideon',
    5881:'John the Baptist',5882:'John, son of Zebedee',
    5892:'Jonadab, son of Rechab',5893:'Jonadab, nephew of David',
    5898:'Jonathan, son of Saul',5899:'Jonathan, son of Abiathar',5903:'Jonathan the Levite',
    5964:'Judas, the other apostle in John 14',5965:'Judas Iscariot',
    6012:'Laban, brother of Rebekah',9131:'Laban, keeper of the brass plates',
    6019:'Lamech, descendant of Cain',6020:'Lamech, father of Noah',
    6161:'Mary, sister of Martha',6162:'Mary, mother of Jesus',
    6281:'Micah of Mount Ephraim',6282:'Micah the prophet',
    6440:'Noah, builder of the ark',9542:'King Noah, son of Zeniff',
    6578:'Pharaoh in the days of Solomon',6580:'Pharaoh at the birth of Moses',
    6581:'Pharaoh of the Exodus',6582:'Pharaoh in the days of Abraham',6583:'Pharaoh in the days of Joseph',
    6588:'Philip the evangelist',6590:'Philip the apostle',
    6884:'Shemaiah, prophet to Rehoboam',6894:'Shemaiah in Jeremiah',6901:'Shemaiah in Nehemiah',
    7059:'Tamar, daughter of David',7061:'Tamar, daughter-in-law of Judah',
    7252:'Zechariah, priest in the temple court',7260:'Zechariah the prophet',7265:'Zechariah, father of John the Baptist',
    7275:'Zedekiah, opponent of Micaiah',7276:'Zedekiah, king of Judah',
    8565:'Jared at the great tower',9690:'Jared, son of Omer',
    9138:'Laman, son of Lehi',10784:'Laman, servant of the Lamanite king',
    9340:'Ammon, son of Mosiah',9500:'Ammon, descendant of Zarahemla',
    9494:'Angel of the Lord sent to Laman and Lemuel',9746:'Angel of the Lord sent to Alma',
    11363:'Angel of the Lord sent to Joseph',
    10854:'Servants in the parable of the vineyard',11650:'Servants of the nobleman in John',
    11544:'The son in Proverbs',12069:'The young man in Ecclesiastes'
})
by_speech=defaultdict(list)
for p in table('speech_speaker'):by_speech[p['speech_id']].append(p['entity_id'])
starts=defaultdict(list)
for p in table('speech'):
    start,end=p['first_word_id'],p['last_word_id']
    assert end>=start
    ids=by_speech[p['id']]
    starts[start].append((end-start,start,end,ids[0] if len(ids)==1 else -1,p['speech_mode_id']))
# The narrowest enclosing quotation wins. A tie with different speakers is uncertain.
by_ref=defaultdict(list)
active=[]
prev=0
for line in z.open('word.json'):
    w=json.loads(line.strip().strip(b'[],'))
    i=w['id']
    assert i>prev
    prev=i
    if i in starts:active.extend(starts[i])
    active=[s for s in active if s[2]>=i]
    ref=refs.get(w['verse_id'])
    if not ref:continue
    tag=(0,7,0)
    if active:
        size,a,b,speaker,mode=min(active)
        if any(p[0]==size and p[3]!=speaker for p in active):speaker=-1
        tag=(speaker,mode,int(len(active)>1))
    lemma=lemmas.get(w['headword_id']) if w['part_of_speech_id']==4 else None
    for j,token in enumerate(words(w['text'])):by_ref[ref].append((token,tag,lemma if j==0 else None,w['part_of_speech_id']==2))
print('Source references',len(by_ref),flush=True)

def align(text,source):
    if text==[x[0] for x in source]:return source
    output=[(w,(0,0,0),None,False) for w in text]
    for a,b,n in difflib.SequenceMatcher(None,text,[x[0] for x in source],autojunk=False).get_matching_blocks():
        output[a:a+n]=source[b:b+n]
    return output

def narrator(ref):
    chapter,v=ref.split(':')
    book,c=chapter.rsplit(' ',1)
    if book=='Omni':
        return next(x for stop,x in [(3,9765),(8,9846),(9,9847),(11,9848),(30,9849)] if int(v)<=stop)
    if book=='Mormon' and int(c)>=8:return 9083
    if book=='Mosiah' and int(c) in (9,10):return 9662
    return {'1 Nephi':8562,'2 Nephi':8562,'Jacob':9152,'Enos':9637,'Jarom':9764,
            'Ether':9083,'Moroni':9083}.get(book,9082)

def groups(x):
    for i in range(len(x)-7):yield tuple(x[i:i+8])
parallel={g for t in json.loads((folder/'kjv.json').read_bytes()).values() for g in groups(words(t))}
results={'people':{},'modes':{**names('speech_mode'),0:'Unaligned',6:'Likely narrator',7:'No speech tag'},'sha':{},'proper':{}}
seen=set()
for key in ['modern','1830','dc','pearl','kjv']:
    raw=(folder/(key+'.json')).read_bytes()
    results['sha'][key]=hashlib.sha256(raw).hexdigest()
    src=json.loads(raw)
    data=[]
    totals=Counter()
    proper=set()
    verbcount=0
    for ref,body in src.items():
        aligned=align(words(body),by_ref[ref])
        spans=[]
        verbs=[]
        for pos,(token,(speaker,mode,nested),verb,is_name) in enumerate(aligned):
            if is_name:proper.add(token)
            if key in ['modern','1830'] and mode==7:
                speaker,mode=narrator(ref),6
            totals[speaker]+=1
            if speaker>0:seen.add(speaker)
            if not spans or spans[-1][2:]!=[speaker,mode,nested]:
                spans.append([pos,pos+1,speaker,mode,nested])
            else:spans[-1][1]+=1
            if verb:
                verbs.append([pos,verb])
                verbcount+=1
        echoes=[]
        if key!='kjv':
            for pos,g in enumerate(groups(words(body))):
                if g in parallel:
                    if echoes and echoes[-1][1]>=pos:echoes[-1][1]=pos+8
                    else:echoes.append([pos,pos+8])
        data.append([spans,verbs,echoes])
    results[key]=data
    results['proper'][key]=sorted(proper)
    print(key,len(src),'no reference',sum(not by_ref[r] for r in src),'verbs',verbcount,[(i,people.get(i),n) for i,n in totals.most_common(8)])
duplicates=[name for name,n in Counter(people[i] for i in seen).items() if n>1]
if duplicates:raise ValueError(f'Add readable distinctions for speakers named {duplicates}')
for i in sorted(seen):
    results['people'][i]=people[i]
(folder/'voices.json').write_text(json.dumps(results,separators=(',',':')),encoding='utf-8')
