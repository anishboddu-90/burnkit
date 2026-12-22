"use strict";
const $=id=>document.getElementById(id);

/* Selected Lucide 1.31.0 and Feather icons, bundled for offline use.
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const shapes={
  "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>",
  "chevron-down": "<path d=\"m6 9 6 6 6-6\"/>",
  "arrow-up-right": "<path d=\"M7 7h10v10\"/><path d=\"M7 17 17 7\"/>",
  "edit": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/>",
  "download": "<path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/>",
  "minus": "<path d=\"M5 12h14\"/>",
  "plus": "<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>",
  "label": "<path d=\"M12 4v16\"/><path d=\"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2\"/><path d=\"M9 20h6\"/>",
  "fit": "<path d=\"M8 3H5a2 2 0 0 0-2 2v3\"/><path d=\"M21 8V5a2 2 0 0 0-2-2h-3\"/><path d=\"M3 16v3a2 2 0 0 0 2 2h3\"/><path d=\"M16 21h3a2 2 0 0 0 2-2v-3\"/>",
  "reset": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>",
  "back": "<path d=\"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z\"/><path d=\"M3 20V4\"/>",
  "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/>",
  "pause": "<rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/>",
  "next": "<path d=\"M21 4v16\"/><path d=\"M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z\"/>",
  "close": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>",
  "arrow-right": "<path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/>"
};

function icon(key){
  const fill=key==="play"||key==="pause"?"currentColor":"none";
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="${fill}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${shapes[key]}</svg>`;
}
document.querySelectorAll("[data-i]").forEach(el=>el.insertAdjacentHTML("afterbegin",icon(el.dataset.i)));

/* d3-array 3.2.4, src/group.js. The only keys here are integers, so use native Map.
Copyright 2010-2023 Mike Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
*/
function rollup(values, reduce, ...keys) {
  return nest(values, x=>x, reduce, keys);
}

function nest(values, map, reduce, keys) {
  return (function regroup(values, i) {
    if (i >= keys.length) return reduce(values);
    const groups = new Map();
    const keyof = keys[i++];
    let index = -1;
    for (const value of values) {
      const key = keyof(value, ++index, values);
      const group = groups.get(key);
      if (group) group.push(value);
      else groups.set(key, [value]);
    }
    for (const [key, values] of groups) {
      groups.set(key, regroup(values, i));
    }
    return map(groups);
  })(values, 0);
}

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
const graph=$("graph");
const ink="#203954", blue="#105cca", spread="#95e4d9", teal="#00756f";
let height=430, preferredRadius=18, layoutKey, thumbnails;
function positionTree(){
  // On narrow screens, give the long diagonal arms more vertical room.
  const narrow=window.innerWidth<560;
  height=narrow && layoutKey===0?704:430;
  points=thumbnails;
  if(height===704){
    points=thumbnails.map(([x,y],v)=>{
      if(v<5)return [224+88*v,352];
      const dir=x<400?-1:1, level=(y-215)/50;
      // Keep the outermost centres 56 units from the edge, including room for the ignition ring.
      const offset=level?Math.abs(level)*51:(Math.abs(x-400)-144)*84/95;
      return [400+dir*(176+offset),352+level*95];
    });
  }
  let spacing=100;
  points.forEach(([x,y],v)=>points.slice(0,v).forEach(([a,b])=>{
    spacing=Math.min(spacing,Math.hypot(x-a,y-b));
  }));
  preferredRadius=Math.min(narrow?36:window.innerWidth<1120?24:20,spacing*.4);
  graph.style.aspectRatio="800 / "+height;
}
function view(){
  graph.toggleAttribute("data-zoomed",zoom>1);
  graph.setAttribute("viewBox",[400-400/zoom-dx,height/2-height/2/zoom-dy,800/zoom,height/zoom].join(" "));
  $("minus").disabled=zoom<=1;
  $("plus").disabled=zoom>=3;
}
function resetView(){zoom=1;dx=dy=0;view()}
function loadTree(tree,key,name,sources,round=1){
  const best=sources||optimal(tree);
  if(timeline(tree,best).frames.at(-1).count!==tree.n)throw Error("Invalid solution");
  stop();g=tree;plan=best;seq=plan;manual=false;t=Math.min(round,plan.length);
  $("preset").innerHTML=presets.map(([title],idx)=>option(idx,title)).join("")+(key<0?option(-1,name):"");
  $("preset").value=String(key);
  $("treeName").textContent=key<0?name:presets[key][0];
  $("size").textContent=g.n+" "+(g.n===1?"vertex":"vertices")+", "+g.edges.length+" "+(g.edges.length===1?"edge":"edges");
  layoutKey=key;
  thumbnails=layout(g,key);
  positionTree();resetView();render();
}
function preset(k,r=1){const e=presets[k][1];loadTree(build(e.length+1,e),k,null,null,r)}
$("preset").onchange=()=>{if(+$("preset").value>=0)preset(+$("preset").value)};

// Small multiples use the same positions as the large figure, without its labels.
function miniature(edges,coords,burnTimes=[],round=0){
  const isHot=v=>burnTimes[v]<=round;
  let contents="";
  for(const [u,v] of edges){
    const [x,y]=coords[u],[x2,y2]=coords[v];
    contents+='<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(isHot(u)&&isHot(v)?teal:"#8c9eb1")+'" stroke-width="12"/>';
  }
  coords.forEach(([x,y],v)=>{
    contents+='<circle cx="'+x+'" cy="'+y+'" r="21" fill="'+(isHot(v)?blue:"#71869d")+'"/>';
  });
  return '<svg aria-hidden="true" class="mini" viewBox="0 0 800 430">'+contents+'</svg>';
}
function diagram(interactive){
  const ignited=seq.slice(0,t);
  let markup="";
  const strokeWidth=Math.max(1.6,radius*.09);
  for(const [u,v] of g.edges){
    const [x,y]=points[u],[x2,y2]=points[v];
    const hot=times[u]<=t && times[v]<=t;
    markup+='<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(hot?teal:"#637991")+'" stroke-width="'+strokeWidth*(hot?1.55:1)+'"/>';
  }
  points.forEach(([x,y],v)=>{
    const source=ignited.includes(v),burn=times[v]<=t,current=v===ignited.at(-1),pick=interactive&&manual&&!burn;
    const fill=source?blue:burn?spread:"white",stroke=source?blue:burn?teal:ink;
    const title=`Vertex ${v}, ${source?"source in round "+(seq.indexOf(v)+1):burn?"burned in round "+times[v]:"unburned"}`;
    markup+=`<g transform="translate(${x},${y})" data-v="${v}" aria-label="${title}" ${pick?'class="pick" role="button" tabindex="0"':'role="img"'}><title>${title}</title>
      ${current?`<circle r="${radius*1.21}" fill="white" stroke="${blue}" stroke-width="${radius*.075}"/>`:""}
      <circle class="disk" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>
      ${labels?`<text text-anchor="middle" y=".34em" font-family="IBM Plex Sans, Arial, sans-serif" font-weight="600" font-size="${radius*.88}" fill="${source?"white":ink}">${v}</text>`:""}</g>`;
  });
  return markup;
}
function draw(){
  radius=preferredRadius;
  graph.innerHTML=diagram(true);
}
function saveFigure(){
  // Write a portable vector figure from validated, numeric graph data. Ignore zoom.
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" width="800" height="${height}"><title>Tree on ${g.n} vertices, round ${t}</title>${diagram(false)}</svg>`;
  save("tree-round-"+t+".svg",svg,"image/svg+xml");
}
function caption(){
  if(!t)return manual?"Choose an unburned vertex to start.":"Play the sequence or step forward one round.";
  const source=seq[t-1];
  const extra=frames[t].newly.filter(v=>v!==source);
  let text="Vertex "+source+" ignites.";
  if(extra.length===1)text+=" Fire spreads to vertex "+extra[0]+".";
  if(extra.length>1&&extra.length<=5){
    const last=extra.pop();
    text+=" Fire spreads to "+extra.join(", ")+" and "+last+".";
  }else if(extra.length>5)text+=" Fire reaches "+extra.length+" other vertices.";
  if(t===1&&g.n>1)text+=" It starts spreading in round 2.";
  return text;
}
function render(){
  ({frames,times}=timeline(g,seq));
  const count=frames[t].count,complete=count===g.n;
  $("auto").setAttribute("aria-pressed",String(!manual));
  $("manual").setAttribute("aria-pressed",String(manual));
  $("picker").hidden=!manual||complete;
  if(manual&&!complete){
    const choices=g.a.map((_,v)=>v).filter(v=>times[v]>t);
    $("chooseSource").innerHTML=choices.map(v=>option(v,"Vertex "+v)).join("");
  }
  $("round").textContent=manual?(t?"Round "+t:"Your turn"):"Round "+t+" / "+seq.length;
  $("phase").textContent=complete?"Complete":"";
  $("count").textContent=count+" of "+g.n+" burned";
  $("mapnote").textContent=caption();
  $("scrub").max=seq.length||1;
  $("scrub").value=t;
  $("scrub").disabled=!seq.length;
  $("scrub").setAttribute("aria-valuetext","Round "+t+" of "+seq.length);
  $("progress").style.width=100*t/(seq.length||1)+"%";
  $("ticks").innerHTML=Array.from({length:seq.length+1},(_,i)=>'<i class="'+(i<=t?"past":"")+'"></i>').join("");
  $("prev").disabled=t===0;
  $("next").disabled=t===seq.length;
  $("play").disabled=!seq.length;
  $("play").innerHTML=icon(timer?"pause":"play");
  $("play").title=timer?"Pause":t&&t===seq.length?"Replay":"Play";
  $("play").setAttribute("aria-label",$("play").title);
  const stepFocus=$("steps").contains(document.activeElement);
  $("steps").innerHTML=seq.map((v,i)=>{
    const n=frames[i+1].newly.length;
    return `<button class="step" ${i+1===t?'aria-current="step"':""} data-round="${i+1}" aria-label="Round ${i+1}, source vertex ${v}, ${n} newly burned">
      <span class="round-num"><span class="compact">Round </span>${i+1}</span>${miniature(g.edges,thumbnails,times,i+1)}
      <span class="vertex-num"><span class="compact">Vertex </span>${v}</span><span class="delta">+${n}</span></button>`;
  }).join("")||'<p class="small">Choose a source on the tree or use the vertex menu.</p>';
  const active=$("steps").querySelector("[aria-current]");
  if(active){
    $("steps").scrollTop=Math.max(0,active.offsetTop+active.offsetHeight-$("steps").clientHeight);
    // The ledger scrolls horizontally under the graph on narrow screens.
    const strip=$("steps");
    if(active.offsetLeft<strip.scrollLeft)strip.scrollLeft=active.offsetLeft;
    else if(active.offsetLeft+active.offsetWidth>strip.scrollLeft+strip.clientWidth)
      strip.scrollLeft=active.offsetLeft+active.offsetWidth-strip.clientWidth;
    if(stepFocus)active.focus({preventScroll:true});
  }
  const lower=Math.ceil(Math.sqrt(g.diam+1));
  const units=(n,noun="round")=>n+" "+noun+(n===1?"":"s");
  const reason=plan.length===1?"A single ignition covers the only vertex.":
    lower===plan.length?`The longest path has ${g.diam+1} vertices. In ${units(lower-1)}, fire can reach at most ${(lower-1)**2} of them.`:
    `A longest path needs ${units(lower)}. The solver ruled out every placement of ${plan.length-1} fires on the whole tree.`;
  const explain=manual?(complete?(t===plan.length?"You matched the minimum.":"This sequence takes "+units(t-plan.length)+" more than the minimum."):"Try to burn the whole tree in "+units(plan.length)+"."):reason;
  $("summary").innerHTML=`<h2 aria-label="Burning number ${plan.length}">Burning number <span>b(T) = ${plan.length}</span></h2><p>${explain}</p>`;
  document.querySelector(".below summary").textContent=manual?"What is the optimal sequence?":"Why is this sequence optimal?";
  const rows=plan.map((v,i)=>{
    const r=plan.length-1-i,hits=g.d[v].flatMap((d,j)=>d<=r?[j]:[]);
    return `<tr><td>${i+1}</td><td>${v}</td><td>${r}</td><td>{${hits.join(", ")}}</td></tr>`;
  }).join("");
  $("explain").innerHTML=`<div><h3>Lower bound</h3><p>A longest path has ${g.diam+1} ${g.n===1?"vertex":"vertices"}. On this path, a ball of radius <i>r</i> covers at most 2<i>r</i> + 1 vertices. In <i>k</i> rounds the sum of these bounds is <i>k</i>². Thus <i>b</i>(<i>T</i>) ≥ ⌈√${g.diam+1}⌉ = ${lower}.</p>
  ${lower===plan.length?"":`<p>The longest path alone cannot rule out ${plan.length-1} rounds. The solver searched for a cover of the entire tree and found none with radii ${Array.from({length:plan.length-1},(_,i)=>plan.length-i-2).join(", ")}. Any shorter cover would extend to one with these radii.</p>`}</div>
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
  dx=Math.max(-350,Math.min(350,drag.dx+x/scale));dy=Math.max(-height*.44,Math.min(height*.44,drag.dy+y/scale));view();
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
  modal("Export tree",`<p>Tree JSON preserves vertex labels. The cover file pairs each source with its final radius, starting with the first round.</p><button class="wide" id="figurefile">Current round as SVG</button><button class="wide" id="treefile">Tree JSON</button><button class="wide dark" id="certfile" ${full?"":"disabled"}>Cover certificate</button><p class="small">${full?"The certificate includes all listed rounds, even when playback is paused.":"Complete the manual sequence to export a certificate."}</p>`);
  $("figurefile").onclick=saveFigure;
  $("treefile").onclick=()=>json("tree",{order:g.n,edges:g.edges});
  $("certfile").onclick=()=>json("cover",certificate(g,seq));
};
$("package").onclick=()=>modal("BurnKit for Python",`<p>With Python 3.10 or later, install <a href="https://pypi.org/project/burnkit/1.1.0/">BurnKit from PyPI</a>.</p>
<pre>python3 -m pip install burnkit==1.1.0</pre>
<p>For offline use, extract the <a href="https://github.com/anishboddu-90/burnkit/releases/download/v1.1.0/BurnKit-1.1.0.zip">release ZIP</a> and run these commands in the BurnKit folder.</p>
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
  const counts=rollup(matches,rows=>rows.length,r=>r.b);
  $("dist").innerHTML=[1,2,3,4].map(k=>`<span><i>b</i> = ${k} &nbsp;<strong>${fmt(counts.get(k)||0)}</strong></span>`).join("");
  $("rows").innerHTML=rows.map(r=>`<tr data-id="${r.id}"><td><div class="tree-id">${miniature(r.edges,layout(build(r.n,r.edges),-1))}<span>#${r.id}</span></div></td><td>${familyNames[families.indexOf(r.family)]}</td><td>${r.n}</td><td>${r.leaves}</td><td>${r.branches}</td><td>${r.d}</td><td><strong>${r.b}</strong></td><td>${r.sources.join(" → ")}</td><td><button aria-label="Replay tree ${r.id}">Replay</button></td></tr>`).join("")||'<tr><td colspan="9">No trees match. Try clearing a filter.</td></tr>';
  $("page").textContent=matches.length?`${fmt(page*10+1)}–${fmt(page*10+rows.length)} of ${fmt(matches.length)}`:"0 results";
  $("earlier").disabled=page===0;$("later").disabled=(page+1)*10>=matches.length;$("csv").disabled=!matches.length;
}
$("rows").onclick=e=>{const r=e.target.closest("tr[data-id]");if(r)showEntry(+r.dataset.id)};
function setAtlas(values){
  for(const [key] of filters)$("f-"+key).value=values[key]??"";
  filter();
}
function leaveAtlasExample(){
  if(location.hash==="#atlas/11-spiders")location.hash="atlas";
}
$("filters").onchange=()=>{leaveAtlasExample();filter()};
$("resetfilters").onclick=()=>{leaveAtlasExample();setAtlas({})};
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
  const targets=new Map(),failed=[];
  for(const r of domain){
    const target=off+({root:Math.ceil(Math.sqrt(r.n)),floor:Math.floor(Math.sqrt(r.n)),diam:Math.ceil(Math.sqrt(r.d+1)),radius:Math.ceil(r.d/2)+1,leaf:Math.ceil(Math.sqrt(r.n-r.leaves+2)),fixed:0})[$("formula").value];
    const ok=({"≤":r.b<=target,"=":r.b===target,"≥":r.b>=target})[$("op").value];
    targets.set(r.id,[target,ok]);
    if(!ok)failed.push(r);
  }
  const hist=rollup(domain,rows=>{
    const passed=rows.filter(r=>targets.get(r.id)[1]).length;
    return [passed,rows.length];
  },r=>r.n);
  const first=failed[0];
  display.innerHTML=`<p class="outcome">${equation()}</p>
  <h2>${fmt(domain.length-failed.length)} of ${fmt(domain.length)} trees passed</h2>
  ${first?`<p id="failDetail"></p>
  <div id="failureNav"><button id="prevFailure" aria-label="Previous counterexample">Previous</button>
  <span id="failureIndex"></span><button id="nextFailure" aria-label="Next counterexample">Next</button>
  <button id="failureCSV" class="link">Export failures</button><button id="counter" class="dark wide"></button></div>`:
  "<p>Every selected tree satisfies the bound. Larger trees may behave differently.</p>"}
  <div class="bar"><h3>Results by order</h3><button class="link" id="resultsCSV">Download results</button></div>
  ${Array.from(hist).map(([n,[k,total]])=>`<div class="checkrow"><span>n = ${n}</span><i aria-hidden="true"><i style="width:${100*k/total}%"></i></i><span>${fmt(k)} / ${fmt(total)}</span></div>`).join("")}
  <p class="small">Each row shows how many trees of that order satisfy the bound. Red marks failures.</p>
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
    <p><a href="#move9">Play Move 9</a> to try both trees. The atlas labels its vertices differently.</p>
    <p>Move the tip of the four-edge arm to the end of the two-edge arm. The longest path shrinks from seven edges to six. Why does the more compact tree need an extra round?</p>
    <div id="spiderPair">${[[110,2,3,4],[172,3,3,3]].map(([id,a,b,c])=>{
      const item=entries[id-1];
      const spokes=[[-.866,-.5,a],[.866,-.5,b],[0,1,c]];
      return `<button data-tree="${id}" aria-label="Replay arms ${a}, ${b}, ${c}">
        <svg viewBox="0 0 240 175" aria-hidden="true">${spokes.map(([u,v,n])=>{
          const x=i=>120+27*u*i,y=i=>53+27*v*i;
          return `<path d="M120 53 L${x(n)} ${y(n)}" stroke="#637991" stroke-width="2"/>`+
            Array.from({length:n},(_,i)=>`<circle cx="${x(i+1)}" cy="${y(i+1)}" r="7" stroke="#203954" fill="${i+1===n?'#95e4d9':'white'}" stroke-width="2"/>`).join("");
        }).join("")}<circle cx="120" cy="53" r="8" fill="#105cca"/></svg>
        <b>(${a}, ${b}, ${c}) · ${item.b} rounds</b><span>Replay #${id} →</span></button>`;
    }).join("")}</div>
    <h3>Three rounds work on (2, 3, 4)</h3>
    <p>Light the hub. In round two, light the third vertex out along the longest arm. In round three, light the tip of the middle-length arm. The hub covers the first two vertices of each arm. The other two fires finish the longer arms. In atlas #110 the picks are 1, 8 and 4. Two rounds reach at most four of the eight vertices on the longest path.</p>
    <h3>Why three rounds fail on (3, 3, 3)</h3>
    <p>Three rounds give balls of radii 2, 1 and 0. Any two leaves are six edges apart, so no ball can cover two leaves. Each ball must therefore cover a different leaf.</p>
    <p>The radius-zero ball covers just its leaf. Who covers the vertex next to that leaf? It lies five edges from each of the other leaves. Even the largest ball has diameter at most four, so neither remaining ball can reach it while covering its own leaf.</p>
    <p>Four rounds suffice. Start at the hub and pick any unburned vertex in each later round. By round four, the first fire reaches every leaf.</p>
    <p>What if you add one edge to an arm of (2, 3, 4)? <a href="#atlas/11-spiders">Compare the eight three-arm trees on eleven vertices.</a></p>
    <details><summary>Compare all seven three-arm trees on ten vertices</summary>
    <div class="scroll"><table><thead><tr><th>Arms</th><th>Diameter</th><th>b(T)</th><th>Replay</th></tr></thead>
    <tbody>${cases.map(r=>`<tr><td>${r.arms.join(", ")}</td><td>${r.d}</td><td>${r.b}</td><td><button data-tree="${r.id}">#${r.id}</button></td></tr>`).join("")}</tbody></table></div></details>
    <p class="small">Arm lengths count edges. See <a href="https://arxiv.org/pdf/1910.04399#page=8" target="_blank" rel="noopener noreferrer">Tan and Teh, Lemma 2.8 and Theorem 2.9</a> with <i>n</i> = <i>m</i> = 3.</p>`;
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
document.querySelectorAll("[data-proof]").forEach(b=>b.onclick=()=>{
  if(location.hash==="#proofs/spiders" && b.dataset.proof!=="spiders")location.hash="proofs";
  lesson(b.dataset.proof);
});
function openMove9(){
  const frame=$("move9Frame");
  // Keep the same frame on later visits so a trip to the atlas preserves the game.
  if(!frame.hasAttribute("srcdoc")){
    frame.onload=()=>{ if(!$("move9").hidden)frame.focus({preventScroll:true}) };
    frame.srcdoc=$("move9Page").content.textContent;
  }else frame.focus({preventScroll:true});
}
function route(){
  stop();
  const page=location.hash.slice(1);
  let key=["move9","atlas","test","proofs"].includes(page)?page:"simulator";
  if(page==="proofs/spiders"){
    key="proofs";
    lesson("spiders");
  }else if(page==="atlas/11-spiders"){
    key="atlas";
    setAtlas({n:"11",family:"spider",leaves:"3"});
  }
  document.querySelectorAll("main > section").forEach(s=>s.hidden=s.id!==key);
  document.querySelectorAll("nav a").forEach(a=>{if(a.hash==="#"+key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(key==="move9")openMove9();
  document.title=document.querySelector("#"+key+" h1").textContent+" | BurnKit";
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
window.addEventListener("resize",()=>{
  const oldHeight=height;
  positionTree();
  if(oldHeight!==height)resetView();
  draw();
});
$("help").onclick=()=>{
  const rules=$("rules");
  rules.open=true;
  rules.querySelector("summary").focus();
  rules.scrollIntoView({block:"nearest"});
};
$("pathLesson").onclick=()=>lesson("paths");
preset(0,2);filter();updateTest();run();lesson("balls");route();
$("about").onclick=()=>modal("Methods, credits and references",`
<h3>Burning number</h3>
<p>The least number of rounds needed to burn every vertex of a graph <i>G</i> is its burning number <i>b</i>(<i>G</i>). The simulator accepts finite, nonempty, unweighted trees.</p>
<h3>Exact computation</h3>
<p>The solver tries deadlines in increasing order. For <i>k</i> rounds it must cover the tree with balls of radii <i>k</i> − 1 down to 0. At each radius it compares the sets of uncovered vertices each ball would reach. It keeps one copy of each distinct set and skips any set contained in a larger candidate set. Two different sets of the same size can both matter.</p>
<p>After exhausting all choices at one step, the solver records the uncovered vertices and the remaining radii. It skips that same subproblem if it comes up again. The first feasible deadline gives the burning number.</p>
<p>A second algorithm checks the atlas by tracking which sets of vertices can burn in each round. The archive includes both algorithms, the SQLite data and instructions for repeating the checks.</p>
<h3>References</h3>
<p>A. Bonato, J. Janssen and E. Roshanbin, <cite>How to burn a graph</cite>. <a target="_blank" rel="noopener noreferrer" href="https://arxiv.org/abs/1507.06524">arXiv:1507.06524</a></p>
<p>T. S. Tan and W. C. Teh, <cite>Graph Burning: Tight Bounds on the Burning Numbers of Path Forests and Spiders</cite>. <a target="_blank" rel="noopener noreferrer" href="https://arxiv.org/abs/1910.04399">arXiv:1910.04399</a></p>
<h3>Software</h3>
<p>BurnKit contributors. <cite>BurnKit: Graph burning on trees</cite>, version 1.1.0. <a href="https://doi.org/10.5281/zenodo.25508710">Zenodo</a> · <a href="https://github.com/anishboddu-90/burnkit">Source code</a></p>
<p>The interface uses IBM Plex Sans and IBM Plex Mono under the SIL Open Font License, selected <a href="https://lucide.dev/">Lucide</a> and Feather icons and the grouping function from <a href="https://d3js.org/d3-array">D3 Array</a>. The source includes the font and library licenses.</p>
<h3>Development and verification</h3>
<p>AI assisted with the code, tests and explanations. All computations run locally using graph algorithms. For each of the 32,508 atlas entries, a separate search over burned vertex sets checked the minimum. The Lean files cover specific mathematical statements. They do not certify the program or the entire atlas.</p>
<p class="small">© 2026 BurnKit contributors. Distributed under the MIT License. See LICENSE in the source archive.</p>`);
