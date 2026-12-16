"""Generate compact offline evidence for semantic and dictionary comparisons."""
from pathlib import Path
import sys,os,hashlib,json,re,zlib
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'output/research-packages'))
os.environ['OPENBLAS_NUM_THREADS']='3'
os.environ['MKL_NUM_THREADS']='3'
import numpy as np
from tokenizers import Tokenizer
import onnxruntime as ort
cache=root/'output/minilm'
cache.mkdir(exist_ok=True,parents=True)
for file,digest in [('tokenizer.json','da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0'),
                     ('model_quantized.onnx','afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1')]:
    path=cache/file
    if not path.exists():
        from urllib.request import urlretrieve
        urlretrieve('https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/'+('onnx/' if file.endswith('onnx') else '')+file,path)
    assert hashlib.sha256(path.read_bytes()).hexdigest()==digest,file
keys=['1830','modern','kjv','pearl','dc']
raw={key:(root/'data'/f'{key}.json').read_bytes() for key in keys}
texts={k:json.loads(v) for k,v in raw.items()}
out={'sha':{k:hashlib.sha256(v).hexdigest() for k,v in raw.items()}}
pool=list(dict.fromkeys(s for book in texts.values() for s in book.values()))
vecfile=cache/(hashlib.sha256(json.dumps(pool).encode()).hexdigest()[:20]+'.npy')
if not vecfile.exists():
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=min(5,os.cpu_count() or 2)
    sess=ort.InferenceSession(str(cache/'model_quantized.onnx'),opts,providers=['CPUExecutionProvider'])
    tokenizer=Tokenizer.from_file(str(cache/'tokenizer.json'))
    tokenizer.no_padding()
    tokenizer.no_truncation()
    ids=[x.ids for x in tokenizer.encode_batch(pool)]
    assert max(map(len,ids))<=512
    # Split unusually long verses into segments of <=254 wordpieces. Weight by size.
    chunks=[(i,[101]+row[j:min(j+254,len(row)-1)]+[102]) for i,row in enumerate(ids) for j in range(1,len(row)-1,254)]
    chunks.sort(key=lambda r:len(r[1]))
    vectors=np.zeros((len(pool),384),dtype='float32')
    print(len(chunks),'input segments',flush=True)
    for start in range(0,len(chunks),64):
        batch=chunks[start:start+64]
        x=np.zeros((len(batch),len(batch[-1][1])),dtype=np.int64)
        for j,(i,seq) in enumerate(batch):x[j,:len(seq)]=seq
        mask=(x!=0).astype(np.int64)
        y=sess.run(None,{'input_ids':x,'attention_mask':mask,'token_type_ids':np.zeros_like(x)})[0]
        for j,(i,seq) in enumerate(batch):vectors[i]+=y[j,:len(seq)].sum(axis=0)
        if start%3200==0: print('Encoded',start,flush=True)
    vectors/=np.linalg.norm(vectors,axis=1,keepdims=True)
    assert np.isfinite(vectors).all()
    np.save(vecfile,vectors)
else:vectors=np.load(vecfile)
lookup=dict(zip(pool,vectors))
emb={k:np.stack([lookup[t] for t in b.values()]) for k,b in texts.items()}
def norm(s):return ' '.join(re.findall('[a-z]+',s.lower())).encode()
byte={k:list(map(norm,b.values())) for k,b in texts.items()}
def cost(x,prefix=b''):
    obj=zlib.compressobj(9,wbits=-15,zdict=prefix)
    return len(obj.compress(x)+obj.flush())
def scaled(x):return round(float(x)*1000)
for key,book in texts.items():
    X=emb[key]
    # KJV readers see the nearest modern BoM verse, all other works see the KJV.
    target='modern' if key=='kjv' else 'kjv'
    Y=emb[target]
    near=np.concatenate([(X[a:a+192]@Y.T).argmax(axis=1) for a in range(0,len(X),192)])
    rows=[]
    ch=[ref.split(':')[0] for ref in book]
    # Display coordinates only. Cosines and rankings always use the full 384 dimensions.
    from itertools import groupby
    xy=[]
    for _,members in groupby(range(len(ch)),key=lambda j:ch[j]):
        block=X[list(members)]
        centered=block-block.mean(axis=0)
        eigen,basis=np.linalg.eigh(centered@centered.T)
        coords=basis[:,-2:]*np.sqrt(np.maximum(eigen[-2:],0))
        xy.extend(np.pad(coords,((0,0),(0,2-coords.shape[1]))))
    rng=np.random.default_rng(731)
    for i,(v,j) in enumerate(zip(X,near)):
        prev=i>0 and ch[i]==ch[i-1]
        change=scaled(1-v@X[i-1]) if prev else None
        mirrors=[]
        for w in (2,3,4):
            if i<w or i+w>=len(X) or ch[i-w]!=ch[i+w]:
                mirrors.append(None)
                continue
            L,R=X[i-w:i],X[i+1:i+w+1][::-1]
            sim=L@R.T
            # Mean over all permutations of the right-hand verses is the grand mean.
            mirrors.append([scaled(sim.trace()/w),scaled(sim.mean())])
        block=byte[key][i]
        source=byte[target][j]
        base=cost(block)
        # Random word orders preserve the dictionary vocabulary and general byte length.
        shuffled=sorted(cost(block,b' '.join(rng.permutation(source.split()).tolist())) for _ in range(5))
        rows.append([change,*mirrors,int(j),scaled(v@Y[j]),base,cost(block,source),shuffled[2],
                     cost(block,byte[key][i-1]) if prev else None,*map(scaled,xy[i]),shuffled])
    out[key]=rows
    print(key,len(rows),'scores',flush=True)
(root/'data/semantic.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
