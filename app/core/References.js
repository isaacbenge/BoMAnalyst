import {corpora} from '#app/core/Library.js';

// Match the names in this edition first. A short form is always explicit.
// Never silently choose between Mormon, Moroni and Mosiah.
const aliases={
  '1 Nephi':'1ne 1neph','2 Nephi':'2ne 2neph','3 Nephi':'3ne 3neph','4 Nephi':'4ne 4neph',
  Jacob:'jac',Jarom:'jar','Words of Mormon':'wom wofm wm wordsofmorm',Mosiah:'mos mosia',
  Alma:'al alm',Helaman:'hel hela',Mormon:'morm',Ether:'eth',Moroni:'moro moron',
  'D&C':'dc dandc doctrineandcovenants doctrinecovenants section sec',
  Abraham:'abr ab','Joseph Smith—History':'jsh jshistory josephsmithh',
  'Joseph Smith—Matthew':'jsm jsmatt jsmatthew josephsmithm','Articles of Faith':'af aof aoff articlesoffaith',
  Genesis:'gen ge',Exodus:'ex exo exod',Leviticus:'lev lv',Numbers:'num nm',Deuteronomy:'deut dt',
  Joshua:'josh',Judges:'judg jdg',Ruth:'ru','1 Samuel':'1sam 1sa','2 Samuel':'2sam 2sa',
  '1 Kings':'1kgs 1ki 1kings','2 Kings':'2kgs 2ki','1 Chronicles':'1chr 1chron','2 Chronicles':'2chr 2chron',
  Ezra:'ezr',Nehemiah:'neh',Esther:'est esth',Psalms:'ps psalm psa pss',Proverbs:'prov pr',
  Ecclesiastes:'eccl ecc',"Solomon's Song":'songofsolomon songofsolomons songofsongs sos song',
  Isaiah:'isa is',Jeremiah:'jer',Lamentations:'lam',Ezekiel:'ezek eze',Daniel:'dan dn',Hosea:'hos',
  Joel:'jl',Amos:'am',Obadiah:'obad ob',Jonah:'jon',Micah:'mic',Nahum:'nah',Habakkuk:'hab',
  Zephaniah:'zeph',Haggai:'hag',Zechariah:'zech',Malachi:'mal',Matthew:'matt mt mat',Mark:'mk mrk',
  Luke:'lk luk',John:'jn joh jhn',Acts:'ac',Romans:'rom ro','1 Corinthians':'1cor 1co','2 Corinthians':'2cor 2co',
  Galatians:'gal',Ephesians:'eph',Philippians:'philip phil php',Colossians:'col',
  '1 Thessalonians':'1thes 1thess 1th','2 Thessalonians':'2thes 2thess 2th',
  '1 Timothy':'1tim 1ti','2 Timothy':'2tim 2ti',Titus:'tit',Philemon:'philem phlm',
  Hebrews:'heb',James:'jas jam','1 Peter':'1pet 1pe','2 Peter':'2pet 2pe',
  '1 John':'1jn 1joh','2 John':'2jn 2joh','3 John':'3jn 3joh',Revelation:'rev revelations'
};
const normalize=s=>s.toLowerCase().replace(/^(first|1st|i)\s+/,'1').replace(/^(second|2nd|ii)\s+/,'2')
  .replace(/^(third|3rd|iii)\s+/,'3').replace(/^(fourth|4th|iv)\s+/,'4').replace(/[^a-z0-9]/g,'');
const format='Try Alma 5:38–40, John 3:16 or D&C 14.';
export default class References {
  #books=new Map();
  constructor(texts){
    for(const key of Object.keys(texts)){
      if(key==='1830'&&texts.modern)continue;
      const chapters=new Map();
      for(const ref of Object.keys(texts[key])){
        const [,book,n,v]=ref.match(/^(.+) (\d+):(\d+)$/);
        if(!chapters.has(book))chapters.set(book,new Map());
        chapters.get(book).set(+n,+v);
      }
      for(const [book,sizes] of chapters){
        for(const name of [normalize(book),...(aliases[book]||'').split(' ').filter(Boolean)])
          this.#books.set(name,{book,sizes,key});
      }
    }
  }
  lookup(value,edition){
    if(typeof value!=='string'||value.length>150)return null;
    const input=value.trim().replace(/[–—−]/g,'-').replace(/\s*([:-])\s*/g,'$1');
    if(!/\d/.test(input))return null;
    const parts=input.match(/^(.+?)(\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+))?$/);
    const name=normalize(parts?.[1]||'');
    const match=this.#books.get(name);
    if(!parts||!match){
      if(/\d:|\d-\d/.test(input)||/\d+-$/.test(input))return {error:'Check the book and verse numbers. '+format};
      return null;
    }
    const {book,sizes}=match;
    const key=['1830','modern'].includes(match.key)?edition:match.key;
    let chapter=+parts[2],start=parts[3]?+parts[3]:1;
    const single=sizes.size===1&&!parts[3]&&(chapter>1||parts[5]);
    if(single){start=chapter;chapter=1;}
    if(!sizes.has(chapter))return {error:book+' has '+sizes.size+(book==='D&C'?' sections.':sizes.size===1?' chapter.':' chapters.')+' Check the number.'};
    if(parts[5]&&!parts[3]&&!single)return {error:'For a range, give the chapter and both verse numbers. '+format};
    const last=parts[4]?+parts[4]:chapter,end=parts[5]?+parts[5]:start;
    if(!sizes.has(last))return {error:'Check the last chapter. '+book+' ends at '+sizes.size+'.'};
    for(const [c,v] of [[chapter,start],[last,end]])if(v<1||v>sizes.get(c))
      return {error:book+' '+c+' has verses 1–'+sizes.get(c)+'. Choose a verse in that range.'};
    if(last<chapter||(last===chapter&&end<start))return {error:'Put the earlier verse first. '+format};
    const ref=book+' '+chapter+':'+start,through=book+' '+last+':'+end;
    const label=(!single&&!parts[3]?book+' '+chapter:ref)+(ref===through?'':'–'+(last===chapter?'':last+':')+end);
    return {ref,through,label,key,work:corpora[key],firstChapter:chapter,lastChapter:last,book};
  }
}
