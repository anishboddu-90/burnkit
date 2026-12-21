// node tests/web.cjs — no npm install required.
const assert = require("node:assert/strict");
const {build, timeline, optimal, certificate, presets, path} = require("../web/engine.js");
const atlas = require("../data/trees.json");
function replay(g,seq) {
  const seen=new Set(),{frames}=timeline(g,seq);
  const cert=certificate(g,seq);
  for(let i=0;i<seq.length;i++){
    assert(!seen.has(seq[i]));
    const prev=[...seen];
    seen.add(seq[i]);for(const v of prev)for(const w of g.a[v])seen.add(w);
    assert.equal(frames[i+1].count,seen.size);
    assert.equal(cert.radii[i],seq.length-i-1);
  }
  assert.equal(seen.size,g.n);
}
assert.equal(atlas.length,32508);
for(const [n,e,b,s,l,h,d] of atlas){
  const g=build(n,e),seq=optimal(g);
  assert.deepEqual([seq.length,g.leaves,g.branches,g.diam],[b,l,h,d]);
  replay(g,seq);replay(g,s);
}
for(const [,e] of presets){const g=build(e.length+1,e);replay(g,optimal(g))}
for(const [n,e] of [[0,[]],[3,[[1,1],[1,0]]],[4,[[0,1],[1,2],[2,0]]],[3,[[1,0],[0,1]]],[2,[[0,2]]]])assert.throws(()=>build(n,e));
assert.throws(()=>timeline(build(2,[[0,1]]),[0,0]));
for(let n=1;n<=30;n++){
  const g=build(n,path(n)),seq=optimal(g);
  assert.equal(seq.length,Math.ceil(Math.sqrt(n)));
  replay(g,seq);
}
for(const [id,expected] of [[110,[2,3,4]],[172,[3,3,3]]]){
  const [n,e]=atlas[id-1],tree=build(n,e),hub=tree.a.findIndex(r=>r.length===3);
  const arms=tree.a.flatMap((r,i)=>r.length===1?[tree.d[hub][i]]:[]).sort();
  assert.deepEqual(arms,expected);
}
assert.deepEqual(atlas[109][3],[1,8,4]);
console.log("All 32508 atlas entries, five presets and paths up to order 30 passed.");
