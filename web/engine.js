"use strict";
// Small-tree engine. Vertex sets fit in a positive signed 32-bit word.
function build(n, edges) {
  if (!Number.isInteger(n) || n < 1 || n > 30) throw Error("Use 1 to 30 vertices.");
  if (!Array.isArray(edges) || edges.length !== n - 1) throw Error("A tree on "+n+" vertices needs "+(n-1)+" edges.");
  const a = Array.from({length:n},()=>[]);
  for (const e of edges) {
    if(!Array.isArray(e) || e.length!==2 || !e.every(v=>Number.isInteger(v) && v>=0 && v<n))
      throw Error("Use pairs of vertex labels between 0 and "+(n-1)+".");
    const [u,v]=e;
    if(u===v || a[u].includes(v)) throw Error("Remove loops or repeated edges.");
    a[u].push(v); a[v].push(u);
  }
  const d=a.map((_,i)=>{
    const row=a.map(()=>Infinity), q=[i]; row[i]=0;
    for(const v of q) for(const w of a[v]) if(row[w]===Infinity) {row[w]=row[v]+1; q.push(w)}
    return row;
  });
  if(d[0].includes(Infinity)) throw Error("Every vertex must be connected.");
  const diam=Math.max(...d.flat()), leaves=a.filter(s=>s.length===1).length, branches=a.filter(s=>s.length>=3).length;
  return {n,edges,a,d,diam,leaves,branches};
}
function timeline(g, seq) {
  const times=g.a.map(()=>Infinity), frames=[{newly:[],count:0}];
  for(let t=1;t<=seq.length;t++){
    const v=seq[t-1];
    if(!Number.isInteger(v) || !g.a[v] || times[v]<t) throw Error("Illegal source at round "+t);
    const newly=[];
    for(let w=0;w<g.n;w++){
      times[w]=Math.min(times[w],t+g.d[v][w]);
      if(times[w]===t) newly.push(w);
    }
    frames.push({newly,count:frames[t-1].count+newly.length});
  }
  return {times,frames};
}
function pop(x) {
  let n=0; for(;x;x&=x-1)n++; return n;
}
function optimal(g) {
  const full=(1<<g.n)-1, balls=[], maxCover=[0];
  // Any k balls meet a diameter in at most k² vertices.
  for(let k=1;k<=g.n;k++){
    const masks=g.d.map(ds=>ds.reduce((m,d,v)=>d<k?m|(1<<v):m,0));
    balls.push(masks);
    maxCover.push(maxCover[k-1]+Math.max(...masks.map(pop)));
    if(k*k<g.diam+1 || maxCover[k]<g.n)continue;
    const failed=balls.map(()=>new Set());
    function go(left,r) {
      if(!left)return [];
      if(r<0 || pop(left)>maxCover[r+1] || failed[r].has(left))return null;
      const moves=new Map();
      balls[r].forEach((mask,v)=>{const gain=left&mask;if(gain&&!moves.has(gain))moves.set(gain,v)});
      const gains=[...moves.keys()].sort((x,y)=>pop(y)-pop(x));
      for(let j=0;j<gains.length;j++){
        const x=gains[j];
        if(gains.slice(0,j).some(y=>(x&y)===x))continue;
        const tail=go(left^x,r-1);
        if(tail)return [moves.get(x),...tail];
      }
      failed[r].add(left);return null;
    }
    const cover=go(full,k-1);
    if(cover) {
      // A source reached in an earlier round adds no new final coverage.
      const seq=[];
      for(let i=0;i<k;i++){
        const {times}=timeline(g,seq);
        const v=times[cover[i]]>i?cover[i]:times.findIndex(t=>t>i);
        if(v<0)break;
        seq.push(v);
      }
      if(seq.length!==k || timeline(g,seq).frames[k].count!==g.n)throw Error("Cover validation failed");
      return seq;
    }
  }
  throw Error("No cover found");
}
function certificate(g,seq) {
  if(timeline(g,seq).frames.at(-1).count!==g.n)throw Error("Incomplete sequence");
  return {format:"burnkit-cover-v1",tree:{order:g.n,edges:g.edges},radii:seq.map((_,i)=>seq.length-1-i),centres:seq};
}
function path(n){return Array.from({length:n-1},(_,i)=>[i,i+1])}
function armTree(distance,left,right){
  const e=path(distance+1);
  for(const [root,lens] of [[0,left],[distance,right]])for(const len of lens){
    let u=root;
    for(let i=0;i<len;i++){e.push([u,e.length+1]);u=e.length}
  }
  return e;
}
const presets=[
  ["Bispider",armTree(4,[3,2,3],[3,2,3])],
  ["Path",path(12)],
  ["Star",armTree(0,Array(10).fill(1),[])],
  ["Spider",armTree(0,[3,3,3,3,3],[])],
  ["Binary tree",Array.from({length:14},(_,i)=>[Math.floor(i/2),i+1])],
];
if(typeof module!=="undefined")module.exports={build,timeline,optimal,certificate,presets,path};
