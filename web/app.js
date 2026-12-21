"use strict";
const $=id=>document.getElementById(id);
const paths={
  edit:"M14 5l5 5M4 20l5-1L21 7l-5-5L4 14z",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  terminal:"M4 5l6 6-6 6m8 1h8", label:"M4 4h16M12 4v16m-4 0h8",
  fit:"M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",minus:"M5 12h14",plus:"M5 12h14M12 5v14",
  reset:"M4 10a8 8 0 1 1 1 7M4 4v6h6",back:"M6 5v14M18 5 8 12l10 7z",next:"M18 5v14M6 5l10 7-10 7z",
  close:"M5 5l14 14M19 5 5 19", play:"M6 4v16l13-8z", pause:"M6 5h4v14H6zM14 5h4v14h-4z",
  tree:"M12 7v5M5 17v-5h14v5M9 2h6v5H9zM2 17h6v5H2zm14 0h6v5h-6z"
};
function icon(k){return `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="${["play","pause"].includes(k)?"currentColor":"none"}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`}
document.querySelectorAll("[data-i]").forEach(b=>b.insertAdjacentHTML("afterbegin",icon(b.dataset.i)));
$("treeicon").innerHTML=icon("tree");
function option(v,s=v){return `<option value="${v}">${s}</option>`}
function range(n,start=1){return Array.from({length:n},(_,i)=>option(start+i)).join("")}
function modal(title,body){stop();$("mTitle").textContent=title;$("mBody").innerHTML=body;$("modal").showModal()}
$("close").onclick=()=>$("modal").close();
function save(name,content,type="application/json"){
  const a=document.createElement("a");
  a.download=name;a.href=URL.createObjectURL(new Blob([content],{type}));document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function json(name,obj){save(name+".json",JSON.stringify(obj,null,2)+"\n")}
const fmt=n=>n.toLocaleString("en-US");
let g,plan,seq,frames,times,t=2,manual=false,timer=null,labels=true,points,zoom=1,dx=0,dy=0,drag=null,radius=17;
const graph=$("graph");
let preferredRadius=18;
function layout(g,key){
  const {n,a,d,diam}=g;
  if(key===0){
    const mid=4, step=72;
    const p=Array.from({length:mid+1},(_,i)=>[400+(i-mid/2)*step,215]);
    for(const dir of [-1,1])for(const count of [3,2,3]){
      const sign=p.length===(dir<0?mid+1:mid+1+8)?-1:count===2?0:1;
      for(let j=1;j<=count;j++)p.push([400+dir*(mid/2*step+j*(sign?51:95)),215+sign*j*50]);
    }
    return p;
  }
  if(g.branches===0){
    let start=d.findIndex(r=>r.includes(diam));
    return a.map((_,i)=>[400+(d[start][i]-diam/2)*Math.min(91,704/(diam||1)),215]);
  }
  if(g.branches===1){
    const root=a.findIndex(row=>row.length>2), p=a.map(()=>[400,215]);
    const len=Math.max(...d[root]);
    a[root].forEach((w,i)=>{
      const ang=(i/a[root].length)*2*Math.PI-Math.PI/2;
      let parent=root;
      while(w!==undefined){
        p[w]=[400+Math.sin(ang)*d[root][w]*270/len,215+Math.cos(ang)*d[root][w]*148/len];
        const next=a[w].find(x=>x!==parent);parent=w;w=next;
      }
    });
    return p;
  }
  // Place the tree from its centre, allocating one row per terminal.
  const root=d.findIndex(r=>Math.max(...r)===Math.ceil(diam/2)), p=[];
  let row=0,depth=0;
  function visit(v,par,k){
    depth=Math.max(k,depth);
    const children=a[v].filter(w=>w!==par).map(w=>visit(w,v,k+1));
    const y=children.length?(children[0]+children.at(-1))/2:row++;
    p[v]=[k,y];return y;
  }
  visit(root,-1,0);
  return p.map(([k,y])=>[85+630*k/depth,65+300*y/(row-1)]);
}
function resetView(){zoom=1;dx=dy=0;view()}
function view(){graph.toggleAttribute("data-zoomed",zoom>1);graph.setAttribute("viewBox",[400-400/zoom-dx,215-215/zoom-dy,800/zoom,430/zoom].join(" "));$("minus").disabled=zoom<=1;$("plus").disabled=zoom>=3}
function loadTree(tree,key,name,sources,round=1){
  const best=sources||optimal(tree);
  if(timeline(tree,best).frames.at(-1).count!==tree.n)throw Error("Invalid solution");
  stop();g=tree;plan=best;seq=plan;manual=false;t=Math.min(round,plan.length);
  $("preset").innerHTML=presets.map(([title],idx)=>option(idx,title)).join("")+(key<0?option(-1,name):"");
  $("preset").value=String(key);
  $("size").textContent=g.n+" "+(g.n===1?"vertex":"vertices")+" · "+g.edges.length+" "+(g.edges.length===1?"edge":"edges");
  points=layout(g,key);
  let spacing=60;
  points.forEach(([x,y],v)=>points.slice(0,v).forEach(([a,b])=>spacing=Math.min(spacing,Math.hypot(x-a,y-b))));
  preferredRadius=Math.min(24,spacing*.41);
  resetView();render();
}
function preset(k,r=1){const e=presets[k][1];loadTree(build(e.length+1,e),k,null,null,r)}
$("preset").onchange=()=>{if(+$("preset").value>=0)preset(+$("preset").value)};
function draw(){
  radius=Math.min(window.innerWidth<=600?24:18,preferredRadius);
  let markup="";
  const ignited=seq.slice(0,t);
  for(const [u,v] of g.edges){
    const [x,y]=points[u],[x2,y2]=points[v];
    const hot=times[u]<=t && times[v]<=t;
    markup+=`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${hot?"#f07839":"#94a8b9"}" stroke-width="${hot?3.6:2.6}"/>`;
  }
  points.forEach(([x,y],v)=>{
    const source=ignited.includes(v),burn=times[v]<=t,current=v===ignited.at(-1),pick=manual&&!burn;
    const fill=source?"#c34014":burn?"#ffd4b6":"white",stroke=source?"#a43511":burn?"#f08748":"#48617a";
    const title=`Vertex ${v}, ${source?"source in round "+(seq.indexOf(v)+1):burn?"burned in round "+times[v]:"unburned"}`;
    markup+=`<g transform="translate(${x},${y})" data-v="${v}" aria-label="${title}" ${pick?'class="pick" role="button" tabindex="0"':'role="img"'}><title>${title}</title>
    ${current?`<circle r="${radius*1.65}" fill="#fa5520" fill-opacity=".10" stroke="#f9ad84" stroke-width="1.4"/><circle r="${radius*1.29}" fill="#fdc5a5"/>`:""}
    <circle class="disk" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${source?1.5:2.1}"/>
    ${labels?`<text text-anchor="middle" y=".34em" font-size="${radius*(window.innerWidth<=600 ? .95 : .83)}" fill="${source?"white":burn?"#98350c":"#152e49"}">${v}</text>`:""}</g>`;
  });
  graph.innerHTML=markup;
}
function render(){
  ({frames,times}=timeline(g,seq));
  const count=frames[t].count,complete=count===g.n,percent=Math.round(100*count/g.n);
  $("auto").setAttribute("aria-pressed",String(!manual));$("manual").setAttribute("aria-pressed",String(manual));
  $("picker").hidden=!manual||complete;
  if(manual&&!complete){
    const choices=g.a.map((_,v)=>v).filter(v=>times[v]>t);
    $("chooseSource").innerHTML=choices.map(v=>option(v,"Vertex "+v)).join("");
  }
  $("round").textContent="Round "+t;
  $("phase").textContent=complete?"Complete":!t?"Ready":manual?"Your turn":timer?"Playing":"Paused";
  $("count").textContent=count+" of "+g.n+" burned";
  $("percent").textContent=percent+"%";document.querySelector(".track div").style.width=percent+"%";
  $("clock").textContent=t+" / "+seq.length;
  $("scrub").max=seq.length;$("scrub").value=t;$("scrub").disabled=!seq.length;
  $("prev").disabled=t===0;$("next").disabled=t===seq.length;$("play").disabled=!seq.length;
  $("play").innerHTML=icon(timer?"pause":"play");$("play").title=timer?"Pause":complete?"Replay":"Play";$("play").setAttribute("aria-label",$("play").title);
  $("mapnote").textContent=manual&&!complete?"Choose a source":t?"Ignition at vertex "+seq[t-1]:"No vertices burned";
  $("steps").innerHTML=seq.map((v,i)=>`<button class="step ${i+1<t?"done":""}" ${i+1===t?'aria-current="step"':""} data-round="${i+1}"><b>${i+1}</b> Vertex ${v}<span>+${frames[i+1].newly.length}</span></button>`).join("")||'<p class="small">Rewind to any round to try a different source.</p>';
  const active=$("steps").querySelector("[aria-current]");
  if(active)$("steps").scrollTop=Math.max(0,(t-4)*48);
  const lower=Math.ceil(Math.sqrt(g.diam+1));
  const units=(num,noun="round")=>num+" "+noun+(num===1?"":"s");
  const explanation=manual?(complete?(t===plan.length?"You matched the minimum.":"This sequence takes "+units(t-plan.length)+" more than necessary."):"Choose a white vertex or use the source menu."):lower===plan.length?"The longest path alone requires "+units(lower)+".":"The search ruled out every sequence of "+units(plan.length-1)+".";
  $("summary").innerHTML=`<b>Burning number &nbsp; <i>b</i>(<i>T</i>) = ${plan.length}</b>${explanation}`;
  const rows=plan.map((v,i)=>{
    const r=plan.length-1-i,hits=g.d[v].flatMap((d,j)=>d<=r?[j]:[]);
    return `<tr><td>${i+1}</td><td>${v}</td><td>${r}</td><td>{${hits.join(", ")}}</td></tr>`;
  }).join("");
  $("explain").innerHTML=`<div><h3>Lower bound</h3><p>A longest path has ${g.diam+1} ${g.n===1?"vertex":"vertices"}. On this path, a ball of radius <i>r</i> covers at most 2<i>r</i> + 1 vertices. In <i>k</i> rounds the sum of these bounds is <i>k</i>². Thus <i>b</i>(<i>T</i>) ≥ ⌈√${g.diam+1}⌉ = ${lower}.</p>
  ${lower===plan.length?"":`<p>The path bound alone leaves a gap. An exact search rules out a cover with radii ${Array.from({length:plan.length-1},(_,i)=>plan.length-i-2).join(", ")}. Any shorter cover would extend to one with these radii.</p>`}</div>
  <div><h3>Upper bound</h3><p>Ignite ${plan.join(", ")} in that order. The ball for round <i>i</i> has radius ${plan.length} − <i>i</i>. The union of the sets below contains every vertex.</p></div>
  <div class="balltable"><table><thead><tr><th>Round</th><th>Centre</th><th>Radius</th><th>Vertices in the final ball</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="small ballnote">The table gives one optimal cover. Balls can overlap, so their sizes need not equal the counts of newly burned vertices. Exporting a cover gives a witness for the upper bound.</p>`;
  draw();
}
function stop(){if(timer){clearInterval(timer);timer=null;render()}}
function go(t2){stop();t=Math.max(0,Math.min(seq.length,t2));render()}
function play(){
  if(timer){stop();return}
  if(t>=seq.length)t=0;
  timer=setInterval(()=>{t++;if(t>=seq.length)stop();render()},1350/Number($("speed").value));
  render();
}
$("speed").onchange=()=>{if(timer){stop();play()}};
$("play").onclick=play;$("prev").onclick=()=>go(t-1);$("next").onclick=()=>go(t+1);
$("restart").onclick=()=>{stop();if(manual)seq=[];go(0)};
$("scrub").oninput=e=>go(+e.target.value);
$("steps").onclick=e=>{const item=e.target.closest("[data-round]");if(item)go(+item.dataset.round)};
$("manual").onclick=()=>{if(!manual){stop();manual=true;seq=[];go(0)}};
$("auto").onclick=()=>{if(manual){stop();manual=false;seq=plan;go(1)}};
$("labels").onclick=()=>{labels=!labels;$("labels").setAttribute("aria-pressed",String(labels));draw()};
$("plus").onclick=()=>{zoom=Math.min(3,zoom+.5);view()};
$("minus").onclick=()=>{zoom=Math.max(1,zoom-.5);if(zoom===1)resetView();else view()};
$("fit").onclick=resetView;
function ignite(v){
  if(!manual || times[v]<=t)return;
  stop();seq=[...seq.slice(0,t),v];t++;render();
}
$("ignite").onclick=()=>ignite(Number($("chooseSource").value));
function choose(target){
  const item=target.closest("g.pick");
  if(!manual||!item)return;
  const v=+item.dataset.v;
  ignite(v);
}
graph.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(e.target)}};
graph.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY,dx,dy,moved:false};if(!e.target.closest("g.pick"))graph.setPointerCapture(e.pointerId);
};
graph.onpointermove=e=>{
  if(!drag || !e.buttons)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(Math.hypot(x,y)>5)drag.moved=true;
  if(zoom===1||!drag.moved)return;
  const scale=graph.getScreenCTM().a;
  dx=Math.max(-350,Math.min(350,drag.dx+x/scale));dy=Math.max(-190,Math.min(190,drag.dy+y/scale));view();
};
graph.onclick=e=>{if(!drag?.moved)choose(e.target);drag=null};
graph.onpointercancel=()=>drag=null;
$("edit").onclick=()=>{
  modal("Edit tree",`<p>Use labels from 0 to n − 1. Enter one pair per edge, separated by a space or comma.</p><label>Vertices (1–30)<input id="n" type="number" value="${g.n}" min="1" max="30"></label>
  <label>Edges<textarea id="edge" rows="7" spellcheck="false">${g.edges.map(e=>e.join(" ")).join("\n")}</textarea></label>
  <label>Or import a BurnKit tree or cover<input type="file" id="import" accept=".json"></label><p role="alert" id="error"></p><button class="wide dark" id="apply">Solve tree</button>`);
  $("import").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>100000)throw Error("Use a JSON file under 100 KB.");
      const raw=JSON.parse(await file.text()),data=raw.tree||raw;
      const h=build(data.order,data.edges);
      $("n").value=h.n;$("edge").value=h.edges.map(e=>e.join(" ")).join("\n");
      $("error").textContent="Tree loaded. Solving will recompute the optimum.";
    }catch(err){$("error").textContent=err.message}
  };
  $("apply").onclick=()=>{
    try{
      const edges=$("edge").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>{
        if(!/^\d+(?:\s*,\s*|\s+)\d+$/.test(x))throw Error("Use two nonnegative integers per line.");
        return x.split(/[\s,]+/).map(Number);
      });
      loadTree(build(+$("n").value,edges),-1,"Custom tree");$("modal").close();
    }catch(err){$("error").textContent=err.message}
  };
};
$("export").onclick=()=>{
  const full=timeline(g,seq).frames.at(-1).count===g.n;
  modal("Export tree",`<p>Tree JSON preserves vertex labels. The cover file pairs each source with its final radius, starting with the first round.</p><button class="wide" id="treefile">Tree JSON</button><button class="wide dark" id="certfile" ${full?"":"disabled"}>Cover certificate</button><p class="small">${full?"The certificate includes all listed rounds, even when playback is paused.":"Complete the manual sequence to export a certificate."}</p>`);
  $("treefile").onclick=()=>json("tree",{order:g.n,edges:g.edges});
  $("certfile").onclick=()=>json("cover",certificate(g,seq));
};
$("package").onclick=()=>modal("BurnKit for Python",`<p>Use Python 3.10 or later. In the extracted BurnKit folder, install the included wheel.</p>
<pre>python3 -m pip install --no-index ./dist/burnkit-1.1.0-py3-none-any.whl
python3 -m burnkit --help</pre><p>From Export, choose Tree JSON. Keep the browser’s vertex labels by loading that file in Python. Two optimal schedules can use different sources.</p><pre>import json
from pathlib import Path
from burnkit import Tree, b, burning_sequence

data = json.loads(Path("tree.json").read_text())
tree = Tree.from_json(data)
print(b(tree), burning_sequence(tree))</pre>
<p>To verify an exported cover, run the following in the folder where you saved it.</p><pre>python3 -m burnkit check-certificate cover.json</pre>`);

// The atlas keeps the same IDs as the SQLite file even when filtered.
const families=["path","spider","bispider","other"],familyNames=["Path","Spider","Bispider","3+ branches"];
const familyChoices=option("","All families")+families.map((f,i)=>option(f,familyNames[i])).join("");
const entries=trees.map(([n,edges,b,sources,leaves,branches,d,family],i)=>({id:i+1,n,edges,b,sources,leaves,branches,d,family}));
function showEntry(id){
  const r=entries[id-1];
  loadTree(build(r.n,r.edges),-1,"Atlas #"+id,r.sources);location.hash="simulator";
}
const filters=[["n","Vertices",range(16)],["family","Family",familyChoices],["b","Burning number",range(4)],["leaves","Leaves",range(16,0)],["d","Diameter",range(16,0)]];
$("filters").innerHTML=filters.map(([key,label,opts])=>`<label>${label}<select id="f-${key}">${key==="family"?"":option("","All")}${opts}</select></label>`).join("")+'<button id="resetfilters">Clear</button>';
let matches=entries,page=0;
function filter(){
  matches=entries.filter(r=>filters.every(([key])=>{const v=$("f-"+key).value;return !v||String(r[key])===v}));
  page=0;table();
}
function table(){
  const rows=matches.slice(page*10,page*10+10);
  $("match").textContent=fmt(matches.length)+(matches.length===1?" tree":" trees");
  $("dist").textContent=[1,2,3,4].map(k=>"b="+k+" × "+fmt(matches.filter(r=>r.b===k).length)).join("  ·  ");
  $("rows").innerHTML=rows.map(r=>`<tr data-id="${r.id}"><td>#${r.id}</td><td>${familyNames[families.indexOf(r.family)]}</td><td>${r.n}</td><td>${r.leaves}</td><td>${r.branches}</td><td>${r.d}</td><td><span class="badge">${r.b}</span></td><td>${r.sources.join(" → ")}</td><td><button aria-label="Replay tree ${r.id}">Replay</button></td></tr>`).join("")||'<tr><td colspan="9">No trees match. Try clearing a filter.</td></tr>';
  $("page").textContent=matches.length?`${fmt(page*10+1)}–${fmt(page*10+rows.length)} of ${fmt(matches.length)}`:"0 results";
  $("earlier").disabled=page===0;$("later").disabled=(page+1)*10>=matches.length;$("csv").disabled=!matches.length;
}
$("rows").onclick=e=>{const r=e.target.closest("tr[data-id]");if(r)showEntry(+r.dataset.id)};
$("filters").onchange=filter;
$("resetfilters").onclick=()=>{filters.forEach(([k])=>$("f-"+k).value="");filter()};
$("earlier").onclick=()=>{page--;table()};$("later").onclick=()=>{page++;table()};
function csv(rows,name,targets){
  const header="id,n,b,leaves,branches,diameter,family,sources,edges"+(targets?",bound,passed":"");
  save(name+".csv",[header,...rows.map(r=>[r.id,r.n,r.b,r.leaves,r.branches,r.d,r.family,'"'+JSON.stringify(r.sources)+'"','"'+JSON.stringify(r.edges)+'"',...(targets?[targets.get(r.id)[0],targets.get(r.id)[1]]:[])].join(","))].join("\r\n"),"text/csv");
}
$("csv").onclick=()=>csv(matches,"burnkit-atlas");
$("low").innerHTML=$("high").innerHTML=range(16);$("high").value="16";$("family").innerHTML=familyChoices;
function equation(){
  const off=+$("offset").value,formula=$("formula"),name=formula.options[formula.selectedIndex].textContent;
  const rhs=formula.value==="fixed"?String(off):name+(off>0?" + "+off:off<0?" − "+Math.abs(off):"");
  return "b(T) "+$("op").value+" "+rhs;
}
function updateTest(){
  $("equation").textContent=equation();
  $("results").innerHTML='<h2>Ready to test</h2><p>Run the test to check the selected trees. If the bound fails, you can replay a counterexample of minimum order.</p>';
}
function predicateCode(low,high,family,offset,formula,op){
  // Only fixed fragments and validated integers enter the exported Python.
  const branch={path:"len(tree.branches) == 0",spider:"len(tree.branches) == 1",
                bispider:"len(tree.branches) == 2",other:"len(tree.branches) >= 3"};
  const rhs={root:"ceil_root(n)",floor:"isqrt(n)",diam:"ceil_root(d + 1)",
             radius:"(d + 1) // 2 + 1",leaf:"ceil_root(n - len(tree.leaves) + 2)",fixed:"0"};
  const compare={"≤":"<=","≥":">=","=":"=="};
  const lines=[
    "# Replay with BurnKit 1.1.0 from the folder containing this file",
    "# python3 -m burnkit test-statement statement.py --range order="+low+":"+high+" --all-failures",
    "from math import isqrt","from burnkit import b",""
  ];
  if(["root","diam","leaf"].includes(formula)){
    lines.push("","def ceil_root(x):","    return isqrt(x - 1) + 1","");
  }
  lines.push("","def predicate(tree):","    n = tree.order");
  if(family)lines.push("    if not ("+branch[family]+"):","        return None");
  if(["diam","radius"].includes(formula)){
    lines.push("    dist = tree.distances(0)","    d = max(tree.distances(dist.index(max(dist))))");
  }
  lines.push("    target = "+rhs[formula]+(offset<0?" - "+(-offset):offset>0?" + "+offset:""),
             "    return b(tree) "+compare[op]+" target","");
  return lines.join("\n");
}
function run(){
  const low=+$("low").value,high=+$("high").value,family=$("family").value,off=+$("offset").value;
  const display=$("results");
  if(!Number.isInteger(off)||Math.abs(off)>30||!$("offset").value){display.textContent="Choose an integer offset from −30 to 30.";return}
  const domain=entries.filter(r=>r.n>=low&&r.n<=high&&(!family||r.family===family));
  if(!domain.length){display.textContent="No trees in this range. Adjust the vertex limits or family.";return}
  const targets=new Map(),failed=[],hist={};
  for(const r of domain){
    const target=off+({root:Math.ceil(Math.sqrt(r.n)),floor:Math.floor(Math.sqrt(r.n)),diam:Math.ceil(Math.sqrt(r.d+1)),radius:Math.ceil(r.d/2)+1,leaf:Math.ceil(Math.sqrt(r.n-r.leaves+2)),fixed:0})[$("formula").value];
    const ok=({"≤":r.b<=target,"=":r.b===target,"≥":r.b>=target})[$("op").value];
    targets.set(r.id,[target,ok]);
    (hist[r.n]??=[0,0])[1]++;
    if(ok)hist[r.n][0]++;else failed.push(r);
  }
  const first=failed[0];
  display.innerHTML=`<span class="badge ${first?"":"pass"}">${first?"Counterexample found":"Finite check passed"}</span>
  <h2>${fmt(domain.length-failed.length)} of ${fmt(domain.length)} trees passed</h2>
  ${first?`<p id="failDetail"></p>
  <div id="failureNav"><button id="prevFailure" aria-label="Previous counterexample">Previous</button>
  <span id="failureIndex"></span><button id="nextFailure" aria-label="Next counterexample">Next</button>
  <button id="failureCSV" class="link">Export failures</button><button id="counter" class="dark wide"></button></div>`:
  "<p>The bound holds for the selected trees. Larger orders require a separate argument.</p>"}
  <div class="bar"><h3>Results by order</h3><button class="link" id="resultsCSV">Download results</button></div>
  ${Object.entries(hist).map(([n,[k,total]])=>`<div class="checkrow"><span>n = ${n}</span><i style="background:linear-gradient(to right,#378475 ${100*k/total}%,#fa8157 ${100*k/total}%)"></i><span>${fmt(k)} / ${fmt(total)}</span></div>`).join("")}
  <p class="small">Each row gives the number satisfying the relation out of all selected trees of that order.</p>
  <details id="reproduce"><summary>Reproduce this test in Python</summary><p class="small">The command at the top of this file enumerates the trees again. Run it in the folder where you save the file. Review the code first.</p><pre id="sourceCode"></pre><button id="saveCode">Save statement.py</button></details>`;
  const code=predicateCode(low,high,family,off,$("formula").value,$("op").value);
  $("sourceCode").textContent=code;
  $("saveCode").onclick=()=>save("statement.py",code,"text/plain");
  if(first){
    let i=0;
    function chooseFailure(index){
      i=index;
      const item=failed[i], target=targets.get(item.id)[0];
      $("failDetail").textContent=`Tree #${item.id} has ${item.n} ${item.n===1?"vertex":"vertices"}. Its burning number is ${item.b}. The right side is ${target}. `+
        (item.n===first.n?"No smaller tree in this selection fails.":"The smallest failures have order "+first.n+".");
      $("failureIndex").textContent=fmt(i+1)+" of "+fmt(failed.length);
      $("counter").textContent="Replay tree #"+item.id;
      $("prevFailure").disabled=i===0;
      $("nextFailure").disabled=i===failed.length-1;
    }
    $("nextFailure").onclick=()=>chooseFailure(i+1);
    $("prevFailure").onclick=()=>chooseFailure(i-1);
    $("counter").onclick=()=>showEntry(failed[i].id);
    $("failureCSV").onclick=()=>csv(failed,"burnkit-failures",targets);
    chooseFailure(0);
  }
  $("resultsCSV").onclick=()=>csv(domain,"burnkit-test",targets);
}
["op","formula","offset","low","high","family"].forEach(k=>{$(k).oninput=updateTest;$(k).onchange=updateTest});
$("run").onclick=run;
function spiderExample(){
  const cases=entries.filter(r=>r.family==="spider"&&r.n===10&&r.leaves===3).map(r=>{
    const tree=build(r.n,r.edges),hub=tree.a.findIndex(row=>row.length===3);
    const arms=tree.a.flatMap((row,i)=>row.length===1?[tree.d[hub][i]]:[]).sort((a,b)=>a-b);
    return {...r,arms};
  }).sort((a,b)=>a.arms[0]-b.arms[0]||a.arms[1]-b.arms[1]);
  $("lesson").innerHTML=`<h2>When equal arms cost a round</h2>
    <p>A spider with three arms and ten vertices has nine edges to divide among its arms. There are seven ways to do that, up to reordering. Move one edge from the longest arm of (2, 3, 4) to the shortest. The diameter drops from seven to six, yet the burning number rises.</p>
    <div id="spiderPair">${[[110,2,3,4],[172,3,3,3]].map(([id,a,b,c])=>{
      const item=entries[id-1];
      const spokes=[[0,-1,a],[-.866,.5,b],[.866,.5,c]];
      return `<button data-tree="${id}" aria-label="Replay arms ${a}, ${b}, ${c}">
        <svg viewBox="0 0 240 175" aria-hidden="true">${spokes.map(([u,v,n])=>{
          const x=i=>120+30*u*i,y=i=>103+30*v*i;
          return `<path d="M120 103 L${x(n)} ${y(n)}" stroke="#587085" stroke-width="2"/>`+
            Array.from({length:n},(_,i)=>`<circle cx="${x(i+1)}" cy="${y(i+1)}" r="7" stroke="#243f58" fill="${i+1===n?'#ffd4b6':'white'}" stroke-width="2"/>`).join("");
        }).join("")}<circle cx="120" cy="103" r="8" fill="#132d46"/></svg>
        <b>(${a}, ${b}, ${c}) · ${item.b} rounds</b><span>Replay #${id} →</span></button>`;
    }).join("")}</div>
    <h3>Why three rounds fail on (3, 3, 3)</h3>
    <p>Three rounds give balls of radii 2, 1 and 0. Any two leaves are six edges apart, so no ball can cover two leaves. Each ball must therefore cover a different leaf.</p>
    <p>The radius-zero ball covers just its leaf. Who covers the vertex next to that leaf? It lies five edges from each of the other leaves. Even the largest ball has diameter at most four, so neither remaining ball can reach it while covering its own leaf.</p>
    <p>Four rounds suffice. Start at the hub and the first fire reaches every leaf by round four. On (2, 3, 4), the sequence 1, 8, 4 in the atlas labelling finishes in three. Its longest path has eight vertices, so two rounds cannot suffice.</p>
    <details><summary>Compare all seven spiders</summary>
    <div class="scroll"><table><thead><tr><th>Arms</th><th>Diameter</th><th>b(T)</th><th>Replay</th></tr></thead>
    <tbody>${cases.map(r=>`<tr><td>${r.arms.join(", ")}</td><td>${r.d}</td><td>${r.b}</td><td><button data-tree="${r.id}">#${r.id}</button></td></tr>`).join("")}</tbody></table></div></details>
    <p class="small">Arm lengths count edges. For the wider problem, see Tan and Teh on path forests and spiders in Methods, credits and references.</p>`;
  $("lesson").querySelectorAll("[data-tree]").forEach(button=>button.onclick=()=>showEntry(+button.dataset.tree));
}
const lessons={
  balls:["From fire to a ball cover","Graph.burnedAfter_iff_arrivesBy · FiniteGraph.burningNumber_le_iff",
    "Write <i>B</i>(<i>v</i>, <i>r</i>) for the set of vertices at distance at most <i>r</i> from <i>v</i>. A source lit at round <i>i</i> has <i>m</i> − <i>i</i> rounds to spread. Thus after <i>m</i> rounds the burned set is the union of these balls.",
    "b(G) ≤ m &nbsp; ⇔ &nbsp; V(G) = ⋃<sub>i=1</sub><sup>m</sup> B(x<sub>i</sub>, m − i) &nbsp; for some x<sub>1</sub>, …, x<sub>m</sub>.",
    "For the forward direction, an early finish only makes the balls larger at the later deadline. Fill any unused slots arbitrarily. Conversely, read a cover in order of decreasing radius. If its next centre has already burned, the fire that reached it will cover the whole proposed ball by the deadline. Choose any unburned vertex instead, or stop if none remains.",
    "On the path 0–1–2–3–4, two rounds reach at most 3 + 1 = 4 vertices. Three suffice with sources 0, 3, 4. Vertex 4 is still unburned at the start of round 3, so it is a legal last choice even though fire from 3 reaches it that round."],
  contract:["Contracting an edge","Graph.coverable_contract · contraction_converse_counterexample",
    "Identify the endpoints of an edge <i>e</i>. Every walk projects to a walk no longer than the original, since each traversal of <i>e</i> can be deleted.",
    "b(T / e) ≤ b(T)",
    "Project the centres of a cover as well. Each vertex remains within range of its former centre, so the same radii suffice. Repeated contractions give the same conclusion when we shorten several subdivided edges.",
    "The inequality can be strict. The path on two vertices needs two rounds. After contracting its only edge, a single ignition suffices."],
  paths:["Why a path takes ⌈√n⌉ rounds","",
    "On a path, a ball of radius r meets at most 2r + 1 vertices. In k rounds the largest possible total is (2k − 1) + (2k − 3) + ⋯ + 1 = k². Thus any schedule for n vertices needs at least ⌈√n⌉ rounds.",
    "b(P<sub>n</sub>) = ⌈√n⌉",
    "For the other direction take k = ⌈√n⌉. Starting at the left end, take consecutive blocks of lengths 2k − 1, 2k − 3, and so on. Shorten the final block if needed. Each block fits inside the ball of the corresponding radius about a middle vertex. The ball-cover argument lets us ignore unused slots and replace any redundant source.",
    "Nine vertices fit exactly into blocks of lengths 5, 3 and 1. Ignite 2, 6 and 8. Try the same three rounds on the path with ten vertices. Even if the balls are disjoint, one vertex must remain."]
};
function lesson(key){
  document.querySelectorAll("[data-proof]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.proof===key)));
  if(key==="spiders"){spiderExample();return}
  const [title,lean,intro,formula,idea,example]=lessons[key];
  $("lesson").innerHTML=`<h2>${title}</h2><p>${intro}</p><div class="formula">${formula}</div><p>${idea}</p><h3>Example</h3><p>${example}</p>
  <div class="tools" id="demo"></div>${lean?`<hr><h3>Formal statement</h3><p><code>${lean}</code></p><p class="small">The full names appear in <code>proofs/Checkpoints.lean</code>. Run <code>python3 replay.py</code> in the proofs directory to check them.</p>`:""}`;
  const examples={balls:[5],contract:[2,1],paths:[9,10]}[key];
  for(const n of examples){
    const btn=document.createElement("button");btn.textContent="Open P"+String(n).replace(/[0-9]/g,d=>"₀₁₂₃₄₅₆₇₈₉"[d]);
    const known={5:[0,3,4],9:[2,6,8]};
    btn.onclick=()=>{loadTree(build(n,path(n)),-1,"Path on "+n,known[n]);location.hash="simulator"};
    $("demo").append(btn);
  }
}
document.querySelectorAll("[data-proof]").forEach(b=>b.onclick=()=>lesson(b.dataset.proof));
function route(){
  stop();const page=location.hash.slice(1),key=["atlas","test","proofs"].includes(page)?page:"simulator";
  document.querySelectorAll("main section").forEach(s=>s.hidden=s.id!==key);
  document.querySelectorAll("nav a").forEach(a=>{if(a.hash==="#"+key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  document.title=document.querySelector("#"+key+" h1").textContent+" | BurnKit";
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
window.addEventListener("resize",draw);
preset(0,2);filter();updateTest();run();lesson("balls");route();
$("about").onclick=()=>modal("Methods, credits and references",`
<h3>Burning number</h3>
<p>The least number of rounds needed to burn every vertex of a graph <i>G</i> is its burning number <i>b</i>(<i>G</i>). The simulator accepts finite, nonempty, unweighted trees.</p>
<h3>Exact computation</h3>
<p>For an edited tree, the browser tries increasing time limits. At each limit it searches for a cover by balls of decreasing radius. If a ball covers no more of the remaining set than another ball of the same radius, it can be discarded. A stored failed state prevents repeating that search.</p>
<p>For the atlas, a second algorithm explores sets of burned vertices in order of increasing time. This checks the minimum independently of the cover search. The archive includes both algorithms, the SQLite data and instructions for repeating the checks.</p>
<h3>References</h3>
<p>A. Bonato, J. Janssen and E. Roshanbin, <cite>How to burn a graph</cite>. <a target="_blank" rel="noopener noreferrer" href="https://arxiv.org/abs/1507.06524">arXiv:1507.06524</a></p>
<p>T. S. Tan and W. C. Teh, <cite>Graph Burning: Tight Bounds on the Burning Numbers of Path Forests and Spiders</cite>. <a target="_blank" rel="noopener noreferrer" href="https://arxiv.org/abs/1910.04399">arXiv:1910.04399</a></p>
<h3>Development and verification</h3>
<p>AI assisted with the code, tests and explanations. All computations run locally using graph algorithms. For each of the 32,508 atlas entries, a separate search over burned vertex sets checked the minimum. The Lean files cover specific mathematical statements. They do not certify the program or the entire atlas.</p>
<p class="small">© 2026 BurnKit contributors. Distributed under the MIT License. See LICENSE in the source archive.</p>`);
