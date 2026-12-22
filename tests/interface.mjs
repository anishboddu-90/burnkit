// Optional source-level interaction tests using a detached DOM, with no network or browser.
import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
const {Window}=await import(pathToFileURL(createRequire(import.meta.url).resolve("happy-dom")).href);
const window=new Window({settings:{disableJavaScriptEvaluation:true,disableCSSFileLoading:true,disableJavaScriptFileLoading:true,disableIframePageLoading:true}});
const {document}=window;
const src=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const records=JSON.parse(src("data/trees.json"));
const template=src("web/template.html");
document.body.innerHTML=template.split("<body>")[1].split("<script>")[0];
const $=id=>document.getElementById(id);
const select=(id,v)=>{$(id).value=String(v);$(id).dispatchEvent(new window.Event("change",{bubbles:true}))};
const click=id=>$(id).click();
let tick=null;
const attach=Function("trees","window","document","location","setInterval","clearInterval",
  src("web/engine.js")+"\n"+src("web/app.js")+
  '\nconst downloads=[];save=(name,content)=>downloads.push([name,content]);return {route,layout,build,downloads};');
const location={hash:"",protocol:"file:"};
const ui=attach(records,window,document,location,cb=>{tick=cb;return 1},()=>{tick=null});
const downloads=ui.downloads;
assert.equal($("move9").hidden,true);
assert.equal($("move9Frame").hasAttribute("srcdoc"),false);
assert.equal(document.querySelector('nav a[href="#move9"]').getAttribute('aria-label'),"Play Move 9");
assert.equal($("count").textContent,"6 of 21 burned");
assert.equal($("match").textContent,"32,508 trees");
assert.match($("results").textContent,/32,508 of 32,508/);
assert.equal($("graph").querySelectorAll("g").length,21);
assert.equal($("explain").querySelectorAll("tbody tr").length,4);
click("about");assert.match($("mBody").textContent,/Bonato/);click("close");
click("play");tick();tick();assert.equal(tick,null);
assert.equal($("count").textContent,"21 of 21 burned");
click("export");click("certfile");click("close");
assert.deepEqual(JSON.parse(downloads.pop()[1]).centres,[0,4,14,20]);
click("manual");
for (const v of [0,4,14,20]){
  const g=$("graph").querySelector('g.pick[data-v="'+v+'"]');
  assert.ok(g);
  g.dispatchEvent(new window.MouseEvent("click",{bubbles:true}));
}
assert.match($("summary").textContent,/matched/);
click("prev");assert.match($("count").textContent,/15 of/);
click("restart");assert.equal($("count").textContent,"0 of 21 burned");
assert.equal($("picker").hidden,false);
select("chooseSource",4);click("ignite");assert.match($("steps").textContent,/Vertex 4/);
click("auto");click("next");assert.equal($("count").textContent,"6 of 21 burned");
for(let k=0;k<5;k++){select("preset",k);assert.ok(!/NaN|undefined/.test($("graph").innerHTML))}
click("edit");$("n").value="3";$("edge").value="0 1\n1 0";click("apply");
assert.match($("error").textContent,/repeated/);
$("edge").value="0,1\n1,2";click("apply");assert.match($("size").textContent,/3 vertices/);
click("labels");assert.equal($("graph").querySelectorAll("text").length,0);click("labels");
click("plus");assert.equal($("minus").disabled,false);click("fit");assert.equal($("minus").disabled,true);
location.hash="#atlas";ui.route();assert.equal($("atlas").hidden,false);
select("f-family","bispider");select("f-b",4);
assert.equal($("rows").querySelector("tr").dataset.id,"254");click("csv");assert.ok(downloads.pop()[1].includes("254,11,4"));
$("rows").querySelector("button").click();assert.match($("size").textContent,/11 vertices/);
click("resetfilters");click("later");assert.match($("page").textContent,/11–20/);click("earlier");
select("formula","floor");click("run");assert.match($("results").textContent,/25,420 of 32,508/);
click("resultsCSV");assert.equal(downloads.pop()[1].split("\r\n").length,32509);
click("saveCode");const [name,code]=downloads.pop();
assert.equal(name,"statement.py");assert.match(code,/isqrt\(n\)/);
assert.match(code,/order=1:16/);assert.match(code,/b\(tree\) <= target/);
assert.equal($("failureIndex").textContent,"1 of 7,088");
click("nextFailure");assert.match($("counter").textContent,/tree #3/);
click("counter");assert.match($("size").textContent,/3 vertices/);
click("prevFailure");assert.ok($("prevFailure").disabled);
click("failureCSV");const fails=downloads.pop()[1].split("\r\n");
assert.equal(fails.length,7089);assert.ok(fails.slice(1).every(row=>row.endsWith(",false")));
click("counter");assert.match($("size").textContent,/2 vertices/);
select("low",14);select("high",3);click("run");assert.match($("results").textContent,/No trees/);
for(const key of ["balls","contract","paths"]){
  document.querySelector('[data-proof="'+key+'"]').click();
  for(const button of $("demo").querySelectorAll("button")) {
    button.click();
    click("export");click("certfile");click("close");
    const witness=JSON.parse(downloads.pop()[1]);
    assert.equal(witness.centres.length,$("explain").querySelectorAll("tbody tr").length);
    if(witness.tree.order===9)assert.deepEqual(witness.centres,[2,6,8]);
}
}
document.querySelector('[data-proof="spiders"]').click();
assert.equal($("lesson").querySelectorAll("tbody tr").length,7);
for(const item of $("lesson").querySelectorAll("[data-tree]")){
  const id=+item.dataset.tree;
  item.click();
  assert.equal($("explain").querySelectorAll("tbody tr").length,id===172?4:3);
}
for(const [n,edges] of records){
  const pts=ui.layout(ui.build(n,edges),-1);
  assert.ok(pts.flat().every(Number.isFinite));assert.equal(new Set(pts.map(String)).size,n);
}
// The two challenge links must survive a reload, even after the filters changed.
select("f-d",3);select("f-b",4);
location.hash="#atlas/11-spiders";ui.route();
assert.equal($("atlas").hidden,false);
assert.equal($("match").textContent,"8 trees");
assert.deepEqual(["n","family","leaves","b","d"].map(k=>$("f-"+k).value),["11","spider","3","",""]);
assert.equal(document.querySelector("nav [aria-current]").hash,"#atlas");
select("f-b",3);
assert.deepEqual([...$("rows").querySelectorAll("tr")].map(r=>r.dataset.id),["238","259"]);
assert.notEqual(location.hash,"#atlas/11-spiders");
location.hash="#atlas/11-spiders";ui.route();click("resetfilters");
assert.equal($("match").textContent,"32,508 trees");
assert.notEqual(location.hash,"#atlas/11-spiders");
location.hash="#proofs/spiders";ui.route();
assert.equal($("proofs").hidden,false);
assert.equal(document.querySelector("nav [aria-current]").hash,"#proofs");
assert.equal($("lesson").querySelectorAll("tbody tr").length,7);
assert.ok($("lesson").querySelector('a[href="#atlas/11-spiders"]'));
document.querySelector('[data-proof="paths"]').click();
assert.notEqual(location.hash,"#proofs/spiders");
assert.ok($("demo").querySelector("button"));
const offline=src("BurnKit.html");
assert.equal(offline.split("<script>").length,2);
const script=offline.split("<script>")[1].split("</script>")[0];
const runBundle=Function("window","document","location","setInterval","clearInterval",script);
document.body.innerHTML=offline.split("<body>")[1].split("<script>")[0];
location.hash="";
runBundle(window,document,location,()=>1,()=>{});
assert.equal($("count").textContent,"6 of 21 burned");
click("next");assert.equal($("count").textContent,"15 of 21 burned");
assert.match($("results").textContent,/32,508 of 32,508/);
for(const [protocol,hash,expected] of [["file:","#move9","move9"],["https:","#move9","move9"],["http:","#proofs/spiders","proofs"],["https:","#atlas/11-spiders","atlas"],["https:","","simulator"]]){
  document.body.innerHTML=offline.split("<body>")[1].split("<script>")[0];
  runBundle(window,document,{hash,protocol},()=>1,()=>{});
  if(expected==="move9"){
    const frame=$("move9Frame");
    assert.equal(frame.getAttribute("srcdoc"),src("web/move9.html"));
    assert.equal(document.querySelector("nav [aria-current]").hash,"#move9");
    assert.equal(document.title,"Move 9 | BurnKit");
  }else assert.equal($("move9Frame").hasAttribute("srcdoc"),false);
  assert.equal($(expected).hidden,false);
  if(expected==="proofs")assert.match($("lesson").textContent,/equal arms/);
  if(expected==="atlas")assert.equal($("match").textContent,"8 trees");
  if(expected==="simulator")assert.equal($("count").textContent,"6 of 21 burned");
}
console.log("Move 9 links, atlas filters and standalone behavior passed.");
console.log("UI source tests passed for playback, manual mode, presets, edit, export, filters, counterexamples, lessons and all tree layouts.");
await window.happyDOM.close();
