// Run from any cwd with happy-dom installed. No network, browser or real timers.
'use strict';
const { readFileSync }=require('node:fs');
const { resolve,join }=require('node:path');
const assert=require('node:assert/strict');
const {Window}=require('happy-dom');
const html=readFileSync(process.argv[2] ? resolve(process.argv[2]) : join(__dirname,'../web/move9.html'),'utf8');
const stable=html.match(/<script>([\s\S]+?)<\/script>/i);
assert.ok(stable);
const execute=Function('document','window','location','setTimeout',stable[1]);
const boardNames=['A','B'];
const all=Array.from({length:10},(_,i)=>i);
const arms=[[[1,2],[3,4,5],[6,7,8,9]],[[1,2,9],[3,4,5],[6,7,8]]];
// Distances computed from the arms, independent of the app's state/update rules.
const adj=arms.map(parts=>{
  const a=all.map(()=>[]);
  for (const arm of parts) {
    let parent=0;
    for(const v of arm){a[v].push(parent);a[parent].push(v);parent=v}
  }
  return a;
});
const dist=adj.map(a=>{
  const d=all.map(i=>all.map(j=>i===j?0:a[i].includes(j)?1:Infinity));
  for(const k of all)for(const i of all)for(const j of all)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
  return d;
});
function reference(b,picks) {
  const time=all.map(i=>Math.min(...picks.map((x,k)=>k+1+dist[b][i][x])));
  const dark=all.filter(i=>time[i]>picks.length);
  return {time,dark};
}
function fixture(protocol='file:',instant=true,host='example.invalid',path='/burnkit/challenge.html') {
  const clock=[];
  const w=new Window({url:'https://example.invalid/burnkit/challenge.html',settings:{
    disableJavaScriptEvaluation:true, disableCSSFileLoading:true,disableJavaScriptFileLoading:true,disableIframePageLoading:true,
    disableComputedStyleRendering:true,disableErrorCapturing:true
  }});
  const d=w.document;d.body.innerHTML=html.split('<body>')[1].split('<script>')[0];
  const loc={protocol,hostname:host,pathname:path};
  const by=id=>{const x=d.getElementById(id);assert.ok(x,'Missing #'+id);return x};
  const click=id=>by(id).click();
  w.matchMedia=q=>({matches:instant&&q.includes('prefers-reduced-motion')});
  execute(d,w,loc,(cb,ms)=>{clock.push({cb,ms});return clock.length});
  function picksNow(){return [...by('picks').querySelectorAll('b')].map(e=>e.textContent.trim()).filter(Boolean).map(Number)}
  function verify(b,picks,locked=false) {
    const tag=boardNames[b]+' ['+picks+']';
    const {time,dark}=reference(b,picks);
    const lit=10-dark.length;
    assert.deepEqual(picksNow(),picks,tag+' wrong visible choices');
    assert.equal(by('counter').textContent,lit+' of 10 lit',tag+' counter');
    // Check each connection on both ends directly from the accessible controls.
    const shownEdges=all.flatMap(i=>by('v'+i).getAttribute('aria-label').split('Connected to ')[1].split('.')[0].split(', ').map(j=>i+'-'+j))
    assert.equal(new Set(shownEdges).size,18);
    assert.equal(by('shape').textContent,'9 joined to '+(b?2:8),tag+' shape');
    assert.equal(by('controls').hidden,false);assert.equal(by('argument').hidden,true);
    assert.equal(by('key').hidden,false);
    assert.equal(by('undo').disabled,!picks.length||locked);
    assert.equal(by('reset').disabled,!picks.length||locked);
    for(const i of all){
      const dot=by('v'+i),seen=time[i]<=picks.length;
      assert.equal(dot.classList.contains('chosen'),picks.includes(i),tag+' source '+i);
      assert.equal(dot.classList.contains('spread'),seen&&!picks.includes(i),tag+' spread '+i);
      assert.equal(dot.getAttribute('aria-disabled'),String(locked||seen||picks.length===4),tag+' disabled '+i);
      const name=dot.getAttribute('aria-label');
      assert.ok(name.includes('Dot '+i+','),tag+' aria '+i);
      assert.ok(name.includes('Connected to '+adj[b][i].join(', ')+'.'),tag+' neighbors '+i);
      if(seen)assert.ok(name.includes('turn '+time[i]),tag+' time '+i);
      if(!locked&&picks.length>=3&&dark.length===1&&dark[0]===i){
        assert.ok(dot.classList.contains('missing'),tag+' missing '+i);
        assert.ok((by('prompt').textContent+' '+by('feedback').textContent).includes(String(i)),tag+' missed vertex');
      }
    }
    return dark;
  }
  const pick=v=>click('v'+v);
  function play(p){p.forEach(pick)}
  function checkStudy() {
    assert.equal(by('controls').hidden,true);assert.equal(by('argument').hidden,false);
    assert.equal(by('key').hidden,true);
    for(const [v,near] of [[9,2],[5,4],[8,7],[9,2]]){
      pick(v);
      for(const i of all){
        assert.equal(by('v'+i).getAttribute('aria-disabled'),String(![5,8,9].includes(i)));
        assert.equal(by('v'+i).classList.contains('missing'),i===near,'proof neighbor '+v);
        assert.equal(by('v'+i).classList.contains('chosen'),i===v,'proof last tip '+v);
      }
      const before=by('neighbor').textContent;
      for(const num of [5,8,9,near])assert.ok(before.includes(''+num),'proof names '+num);
      pick(0);assert.equal(by('neighbor').textContent,before,'invalid proof choice has no effect');
    }
  }
  return {w,d,clock,by,click,picksNow,verify,pick,play,checkStudy,close:()=>w.happyDOM.close()};
}
async function allStates() {
  const f=fixture();const {pick,by,click,verify}=f;
  for(const b of [0,1]){
    if(b)click('switch');
    const depth=[0,0,0,0],wins=[],one=[];
    const scan=p=>{
      depth[p.length]++;
      if(p.length===2){
        const expected=reference(b,p).time.filter(when=>when>3).length;
        const text=by('feedback').textContent;
        if(expected>1) assert.equal(parseInt(text,10),expected,'unreachable count, '+b+' '+p);
        if(expected===1)assert.match(text,/one dot/);
        if(expected===0)assert.match(text,/Every dot/);
      }
      const dark=verify(b,p);
      if(!dark.length)wins.push(p);
      if(p.length===3){
        if(dark.length===1)one.push(p);
        assert.equal(by('proof').hidden,!b);
        return;
      }
      for(const i of dark){pick(i);scan([...p,i]);click('undo')}
    };
    scan([]);
    verify(b,[]);
    assert.deepEqual(depth,[1,10,90,576]);
    assert.deepEqual(wins,b?[]:[[0,8,5],[0,9,5],[3,8,2]]);
    assert.equal(one.length,b?36:31);
    console.log(boardNames[b],depth.join('+'),'states,',wins.length,'wins,',one.length,'one short.');
  }
  await f.close();
}
async function instantReplays(){
  const f=fixture();const {play,by,click,pick,verify,clock}=f;
  for(const [p,miss] of [[[0,8,5],9],[[0,9,5],8],[[3,8,2],9]]){
    play(p);
    verify(0,p);assert.equal(by('go').hidden,false);
    pick(3);verify(0,p);
    click('go');
    assert.equal(clock.length,0,'Reduced-motion replay must not wait');
    assert.deepEqual(verify(1,p),[miss]);
    assert.equal(by('go').hidden,false);
    click('proof');f.checkStudy();click('back');verify(1,p);
    click('go');verify(1,[...p,miss]);
    click('proof');f.checkStudy();click('back');verify(1,[...p,miss]);
    click('undo');verify(1,p);click('reset');verify(1,[]);
    click('switch');verify(0,p);click('undo');verify(0,p.slice(0,-1));click('reset');verify(0,[]);
    console.log('Replayed',p.join(','),'after moving 9, missing',miss,'then 4th move, proof, undo, reset OK.');
  }
  f.play([0,1,2,5]);verify(0,[0,1,2,5]);pick(9);verify(0,[0,1,2,5]);
  click('go');verify(0,[]);pick(0);pick(0);verify(0,[0]);pick(8);pick(1);verify(0,[0,8]);
  click('switch');pick(5);click('switch');verify(0,[0,8]);click('switch');verify(1,[5]);
  await f.close();
}
async function timedReplay(){
  const f=fixture('https:',false);const {play,by,click,pick,verify,clock}=f;
  const p=[0,8,5];play(p);click('go');verify(1,[],true);
  assert.equal(by('graph').classList.contains('travel'),true);
  const frames=[];
  while(clock.length){
    const {cb,ms}=clock.shift();assert.ok(ms>0);cb();await Promise.resolve();await Promise.resolve();
    const seen=f.picksNow();frames.push(seen.length);
    if(clock.length){
      assert.equal(by('switch').disabled,true);assert.equal(by('examine').disabled,true);
      pick(4);click('switch');click('undo');click('reset');click('go');click('examine');
      verify(1,seen,true);
    }
    assert.ok(frames.length<=8,'Timers never settled');
  }
  assert.equal(by('graph').classList.contains('travel'),false);
  assert.deepEqual(frames.filter(n=>n>0),[1,2,3]);
  verify(1,p);await f.close();console.log('Timed replay and input locks passed.',frames);
}
async function paths(){
  for(const protocol of ['file:','https:']){
    const f=fixture(protocol),d=f.by;
    const url='https://anishboddu-90.github.io/burnkit/';
    assert.equal(d('atlas').getAttribute('href'),url+'#atlas/11-spiders');
    assert.equal(d('lesson').getAttribute('href'),url+'#proofs/spiders');
    for(const id of ['home','atlas','lesson'])assert.equal(d(id).target,'_top');
    await f.close();
  }
  console.log('Standalone lesson and atlas destinations passed.');
}
async function proofFromA() {
  const f=fixture();f.play([3,8]);f.verify(0,[3,8]);
  f.by('answer').open=true;f.click('examine');f.checkStudy();
  assert.equal(f.by('answer').open,false);f.click('back');f.verify(0,[3,8]);await f.close();
  console.log('Proof from first board returns to first board.');
}
(async()=>{for(const test of [allStates,instantReplays,timedReplay,paths,proofFromA]){
  try{await test()}catch(e){console.error(test.name,e);process.exitCode=1}
}})();
