// Position is the verse index within a book. Presence is binary, regardless of repetitions.
const prefix=x=>{
  const a=[0];
  for(const v of x)a.push(a.at(-1)+v);
  return (i,n)=>a[i+n]-a[i];
};
export function haar(x,size){
  const sum=prefix(x),out=[];
  for(let i=0;i+size<=x.length;i++){
    const left=sum(i,size/2),right=sum(i+size/2,size/2);
    if(left!==right)out.push({i,left,right,score:Math.abs(right-left)/Math.sqrt(size)});
  }
  return out;
}
// Complex Morlet wavelet with Gaussian sigma = period/2 and finite support ±period.
// Subtract the finite kernel mean so a constant signal has zero response.
export function phases(x,period){
  const k=Array.from({length:period*2+1},(_,i)=>{
    const u=i/period-1,w=Math.exp(-2*u*u);
    return [Math.cos(2*Math.PI*u)*w,Math.sin(2*Math.PI*u)*w];
  });
  const mean=k.reduce((a,b)=>a+b[0],0)/k.length;
  const out=Array(x.length).fill(null);
  for(let i=period;i<x.length-period;i++){
    let a=0,b=0;
    for(let j=0;j<k.length;j++)if(x[i+j-period]){a+=k[j][0]-mean;b+=k[j][1];}
    if(Math.hypot(a,b)>1e-6)out[i]=Math.atan2(b,a);
  }
  return out;
}
export function locking(x,y,period){
  const a=phases(x,period),b=phases(y,period),nx=prefix(x),ny=prefix(y);
  const out=[],width=2*period;
  for(let i=period;i+width+period<=x.length;i+=Math.max(1,period/4)){
    const left=nx(i,width),right=ny(i,width);
    if(left<3||right<3)continue;
    let re=0,im=0,n=0;
    for(let j=i;j<i+width;j++)if(a[j]!=null&&b[j]!=null){
      re+=Math.cos(a[j]-b[j]);im+=Math.sin(a[j]-b[j]);n++;
    }
    if(n>=width*.75)out.push({i,left,right,score:Math.min(1,Math.hypot(re,im)/n),degrees:Math.round(Math.atan2(im,re)*180/Math.PI)});
  }
  return out;
}
export function entropy(counts,n){
  let h=0;
  for(const m of counts)if(m)h-=m/n*Math.log2(m/n);
  return h;
}
export function information(tags,lag=1){
  const a=new Int32Array(8),b=new Int32Array(8),pairs=new Int32Array(64);
  for(let i=lag;i<tags.length;i++){
    a[tags[i-lag]]++;b[tags[i]]++;pairs[8*tags[i-lag]+tags[i]]++;
  }
  const n=tags.length-lag;
  return Math.max(0,entropy(a,n)+entropy(b,n)-entropy(pairs,n));
}
export function wordClasses(lex){
  const categories=new Map();
  ['first','second','third','links','neg','aux','common'].forEach((key,i)=>{
    for(const w of lex[key])if(!categories.has(w))categories.set(w,i);
  });
  return categories;
}
export function landscapes(rows,size,lex){
  const categories=wordClasses(lex);
  const results=[];
  for(let i=0;i<rows.length;i++){
    const counts=new Map(),tags=[];
    let j=i;
    while(j<rows.length&&rows[j].book===rows[i].book&&tags.length<size){
      for(const w of rows[j++].x){
        counts.set(w,(counts.get(w)||0)+1);
        tags.push(categories.get(w)??7);
        if(tags.length===size)break;
      }
    }
    if(tags.length===size)results.push({i,last:j-1,h:entropy(counts.values(),size),mi:information(tags),halves:information(tags,tags.length/2),unique:counts.size});
  }
  return results;
}
