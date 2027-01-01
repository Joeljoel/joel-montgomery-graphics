// Opt-in Filter Works crawler corridor. Fixed-step controls and campaign isolation.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:''},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
const files=withChase=>['progress','slide-park','arrival','lands','greybox','thrower','boss',...(withChase?['chase']:[]),'game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
const common=`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const rec=()=>JSON.stringify({p:[player.x,player.y,player.z].map(v=>+v.toFixed(4)),h:health,e:enemies.filter(e=>e.kind!=='thrower').map(e=>[+(e.x||0).toFixed(4),+(e.z||0).toFixed(4),!!e.dead,e.kind||''])});
`;
function run(withChase,script){
  const sb=Object.assign({},sandbox,{saves:new Map()});
  sb.localStorage={getItem:k=>sb.saves.get(k),setItem:(k,v)=>sb.saves.set(k,v)};
  const out=[];sb.out=out;
  vm.runInNewContext(files(withChase)+common+script,sb);
  return out;
}
const inv=`
out.push(rec());ticks(400);out.push(rec());
reset('park');ticks(300);out.push(rec());
reset('greybox');ticks(300);out.push(rec());
reset(false);press('KeyW');ticks(240);release('KeyW');tap('Space');ticks(120);out.push(rec());
`;
const A=run(true,inv),B=run(false,inv);
for(let i=0;i<A.length;i++)assert.deepEqual(JSON.parse(A[i]),JSON.parse(B[i]),'invariant @'+i);
console.log('invariance ok over',A.length,'checkpoints');
const behave=`
const CS=chaseStation,B=CS.boss,P=CS.pad,C=CS.t,log=[];
const until=(f,max=6000)=>{let n=0;while(!f()&&n++<max)ticks(1);assert(f(),'timeout '+f+' '+JSON.stringify([CS.state,B.mode,player.z,B.z]))};
assert(CS&&!CS.active&&CS.state==='off','inert by default');ticks(300);assert(!CS.active);
// entry: placed at the start line, boss dormant at the far end during the countdown
reset('chase');assert(CS.active&&CS.state==='countdown'&&checkpoint==='chase'&&selector.value==='chase','enter');
assert(Math.abs(player.x-P.x)<.01&&Math.abs(player.z-CS.startZ)<.01&&player.y===P.h,'start line');
const z0=B.z;ticks(Math.floor(120*(C.COUNT-.5)));assert.equal(B.z,z0,'boss dormant during the countdown');assert.equal(CS.state,'countdown');
until(()=>CS.state==='chasing');assert.equal(B.mode,'drag');
log.push('opt-in entry, start line, dormant countdown, wakes');
// no health or kill state of any kind on the robot; stomp and spin do nothing to it (it is not an enemy)
for(const k of ['hp','health','hits','dead','defeated'])assert(!(k in B),'no '+k+' on the robot');
assert(!enemies.includes(B)&&!enemies.some(e=>e.kind==='claw'),'not in the enemies list');
// pursuit: stand still and it closes the gap in alternating pulls, telegraphs a swing, then catches you once
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');
const gaps=[];let last=B.z,pulls=0,wasPull=false;
until(()=>{if(B.pulling&&!wasPull)pulls++;wasPull=B.pulling;gaps.push(player.z-B.z);return B.mode==='tele'},4000);
assert(pulls>=2,'drags itself in separate claw pulls '+pulls);assert(gaps[gaps.length-1]<C.SWING_GAP+.1&&gaps[0]>gaps[gaps.length-1],'closes the gap');
assert(B.zone&&B.zone.z1>B.zone.z0,'swing zone marked on the floor');
log.push('claw-planted pulls close the gap, swing zone telegraphed');
// Real jumps, including mistiming. The old test held a falling player at
// y=1.6 at the start of the swing rather than taking off on the warning.
function dodge(side,jumpTick,shouldHit){
  reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');
  if(side){const key=side<0?'KeyA':'KeyD';press(key);ticks(96);release(key)}
  until(()=>B.mode==='tele');
  const x0=player.x-P.x;
  if(side)assert(side*x0>4.38&&B.side===side,'approach the edge');
  let hit=-1,i=0;
  while(i<160&&(B.mode==='tele'||B.mode==='swing')){
    if(i===jumpTick)press('Space');
    if(i===jumpTick+24)release('Space');
    ticks(1);
    if(health<maxHealth&&hit<0){
      assert(B.mode==='swing'&&B.struck&&B.swingT>=C.SWING*.12&&B.swingT<=C.SWING*.8,'during the cutting pass only');
      hit=i;
    }
    i++;
  }
  assert.equal(B.mode,'drag');assert.equal(health,maxHealth-(shouldHit?1:0),'swipe '+[side,jumpTick,hit]);
  return hit;
}
// Lock the swipe to the right. Step to the left DURING the tell,
// checking the trailing end of the sweep independently of its start.
reset('chase');health=maxHealth;protection=0;until(()=>B.mode==='tele');assert.equal(B.side,1);
press('KeyA');ticks(58);release('KeyA');until(()=>B.mode==='swing');ticks(27);
assert(player.x<P.x-2.6&&health===maxHealth,'far side safe until the hook reaches it');
until(()=>B.mode==='drag');assert.equal(health,maxHealth-1,'far side swept after centre');
reset('chase');health=maxHealth;protection=0;until(()=>B.mode==='tele');
press('KeyS');until(()=>B.mode==='drag');release('KeyS');
assert(health===maxHealth&&CS.gap(player)>8,'running clear of the pass');
const centre=dodge(0,-1,true);
for(const side of [-1,1]){
  const edge=dodge(side,-1,true);assert(edge>=0&&edge<centre,'near edge is reached first');
  dodge(side,37,false);
}
dodge(0,0,true);dodge(0,37,false);dodge(0,70,true);
log.push('arc hits both edges and centre, jumps on cue clear, early and late fail');
// Verify the hand pins actually stay fixed over multiple full hauls,
// including when the chassis draws ahead of a wrist.
reset('chase');until(()=>CS.state==='chasing');press('KeyS');press('ShiftLeft');
let anchor,drawn=0,past=false;
while(B.gait<5){
  ticks(1);
  if(!B.pulling)continue;
  const a=CS.arms[B.planted%2];
  if(B.planted!==drawn){drawn=B.planted;anchor=[a.x,a.y,a.z+B.z]}
  assert(Math.hypot(anchor[0]-a.x,anchor[1]-a.y,anchor[2]-a.z-B.z)<1e-6,'planted hand slid');
  if(a.z<0)past=true;
}
release('KeyS');release('ShiftLeft');assert(drawn>=5&&past,'crawler passed its pin');
// caught: one hit, then it staggers and does not chain-hit
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');
until(()=>B.mode==='stagger',9000);assert(health<maxHealth,'caught costs health');const h1=health;ticks(Math.floor(120*(C.STAGGER-.4)));assert.equal(health,h1,'staggers instead of chain-hitting');
log.push('caught: one hit then stagger');
// retry: reset restores the start
reset('chase');assert(CS.state==='countdown'&&Math.abs(B.z-CS.topZ-6)<.01&&Math.abs(player.z-CS.startZ)<.01&&B.mode==='idle','retry restarts at the start');
// Sprint to the service bay. The crawler follows until the end stop.
health=maxHealth;protection=0;until(()=>CS.state==='chasing');press('KeyS');press('ShiftLeft');
let minGap=99;until(()=>{minGap=Math.min(minGap,player.z-B.z);return CS.state==='closing'},30000);release('KeyS');release('ShiftLeft');
assert(minGap>3.7,'sprinting stays ahead of it, min gap '+minGap.toFixed(1));assert(player.z>CS.exitZ);until(()=>CS.state==='slam');
const zEnd=B.z;ticks(170);assert.equal(B.z,zEnd,'stays planted in slam phase');
log.push('running reaches the bay (min gap '+minGap.toFixed(1)+'), robot plants');
// a plain run (no sprint) is still a chase: it gains when you dawdle
reset('chase');health=maxHealth;protection=0;until(()=>CS.state==='chasing');press('KeyS');ticks(240);release('KeyS');
const g1=player.z-B.z;ticks(360);assert(player.z-B.z<g1,'dawdling lets it catch up');
// Optional oil barrel, using normal movement, attacks, damage and retry.
const oil=CS.oil;
function crack(at){
  reset('chase');health=maxHealth;protection=0;
  until(()=>CS.state==='chasing');
  press('KeyD');ticks(46);release('KeyD');ticks(at-46);
  assert.equal(oil.phase,'ready','walking next to drum is harmless');
  tap('KeyF');until(()=>oil.phase==='flight',15);
  assert(B.mode!=='blind'&&oil.flight>.35,'oil travels before hitting the visor');
}
reset('chase');until(()=>CS.state==='chasing');tap('KeyF');ticks(30);
assert.equal(oil.phase,'ready','cannot burst the barrel from centre');
crack(139);until(()=>oil.phase==='wild',120);
assert(B.mode==='blind'&&!B.zone,'interrupt the normal warning on impact');
const stopped=B.z;let first=-1,high=[false,false],low=[false,false];
for(let i=0;i<550&&oil.phase!=='spent';i++){
  ticks(1);
  for(const [id,a] of CS.arms.entries()){
    for(const key of ['x','y','z','ex','ey','ez','yaw','pitch'])assert(Number.isFinite(a[key]),key);
    high[id]||=a.y>3.5;low[id]||=a.y<1.2&&a.z>4.8;
  }
  if(health<maxHealth&&first<0){
    first=i;assert.equal(oil.hit,0);assert(oil.phase==='wild'&&CS.arms[1].y<1.2);
  }
  if(B.mode==='blind')assert.equal(B.z,stopped);
}
assert(first>=0&&high.every(Boolean)&&low.every(Boolean),'both arms reach and swing low');
assert.equal(oil.phase,'spent');assert.equal(B.mode,'drag');ticks(70);
assert(B.z>stopped+.4,'chase resumes');
crack(46);until(()=>oil.phase==='wild',120);
assert(CS.gap(player)>9,'out of reach');tap('KeyF');ticks(60);tap('KeyF');
until(()=>oil.phase==='whirl');assert.equal(oil.hit,-1);assert.equal(health,maxHealth);
until(()=>oil.phase==='spent');assert.equal(health,maxHealth);assert.equal(oil.turns,3);
crack(139);until(()=>oil.phase==='wild');press('KeyS');press('ShiftLeft');
until(()=>oil.phase==='spent');assert.equal(health,maxHealth,'escape on contact');
until(()=>CS.state==='closing');release('ShiftLeft');release('KeyS');
for(const phase of ['flight','wild','whirl']){
  crack(98);until(()=>oil.phase===phase);reset('chase');
  assert.equal(oil.phase,'ready');assert(!oil.age&&B.mode==='idle'&&!B.zone);
}
log.push('oil flight, interrupted tell, articulated flails, in/out of range, head spin, pursuit, escape, retries');
{
// Amber drum. The same left lane that gets hit normally becomes safe
// during the short pass. Walking closer still puts the player at risk.
const amber=CS.amber;
function gum(activate=true){
  reset('chase');health=maxHealth;protection=0;
  until(()=>CS.state==='chasing');
  press('KeyA');ticks(46);release('KeyA');
  assert.equal(amber.phase,'ready');
  if(activate){
    tap('KeyF');until(()=>amber.phase==='flight',15);
    assert.equal(amber.bind,0);until(()=>amber.bind===1,160);
    assert.equal(oil.phase,'ready');
  }
}
function cutTest(activate,close=false){
  gum(activate);until(()=>B.mode==='tele');
  const time=CS.stateT,width=B.zone.width,tip=B.zone.z1;
  if(close){press('KeyW');ticks(27);release('KeyW')}
  until(()=>B.mode==='swing');const start=CS.stateT;
  let reach=-1;
  while(B.mode==='swing'){
    if(B.swingT>=C.CUT_IN*C.SWING&&B.swingT<=C.CUT_OUT*C.SWING)
      reach=Math.max(reach,CS.arms[0].z);
    ticks(1);
  }
  const harm=maxHealth-health;
  assert.equal(harm,activate&&!close?0:1,'short sweep has a real inner hit');
  return {time,width,reach,tip,duration:CS.stateT-start};
}
const dry=cutTest(false),thick=cutTest(true);
assert(thick.time>dry.time+1&&thick.width<dry.width-2&&thick.reach<dry.reach-1.5);
assert(thick.duration>dry.duration+.25&&thick.tip<dry.tip-1.4);
cutTest(true,true);
gum();press('KeyS');press('ShiftLeft');
let anchor=null,strokes=0;
while(amber.phase==='stuck'){
  ticks(1);assert.notEqual(B.mode,'blind');
  if(B.pulling&&amber.bind===1){
    if(!anchor||anchor.id!==B.planted){
      anchor={id:B.planted,z:B.pin};strokes++;
    }
    assert(Math.abs(B.z+CS.arms[B.planted%2].z-anchor.z)<.00001,'pinned in the slowdown');
  }
}
assert.equal(amber.bind,0);assert(strokes>2);
const gait=B.gait;ticks(120);assert(Math.abs(B.gait-gait-1)<1e-6,'restored cadence');
until(()=>CS.state==='closing');release('KeyS');release('ShiftLeft');
for(const order of [0,1]){
  if(order)crack(46);else gum();
  const key=order?'KeyA':'KeyD';
  press(key);ticks(91);release(key);tap('KeyF');
  until(()=>oil.phase==='wild'&&amber.phase==='stuck');
  assert.equal(B.mode,'blind');
  assert(amber.bind>0||amber.age>=amber.flight);
  until(()=>oil.phase==='spent');assert.equal(B.mode,'drag');assert(amber.bind>0);
  reset('chase');assert(amber.bind===0&&amber.phase==='ready'&&oil.phase==='ready');
}
log.push('amber flight, reduced reach and pace, close hit, pinned haul, recovery, escape and both orders');
}
// End deck. Use physical inputs all the way from the start line.
{
  const end=CS.end,key='joelbot.lab.crawler.ice.1';
  const walk=(key,n)=>{press(key);ticks(n);release(key)};
  function reachBay(){
    reset('chase');health=maxHealth;protection=0;
    until(()=>CS.state==='chasing');press('KeyS');press('ShiftLeft');
    until(()=>CS.state==='closing');release('KeyS');release('ShiftLeft');
    assert(B.z<end.stopZ-5,'still has to haul to the stop');
    until(()=>B.mode==='aim');
    assert.equal(B.z,end.stopZ);assert(!end.bait);
  }
  reachBay();
  const target=[end.x,end.z];until(()=>end.struck);
  assert(health===maxHealth-1&&end.time>=end.lock&&end.time<end.lock+.01,'one hit on impact');
  ticks(69);assert.equal(health,maxHealth-1);
  reachBay();until(()=>end.time>.96);press('Space');until(()=>end.struck);release('Space');
  assert(player.y>P.h+1.04&&health===maxHealth,'clear the impact');
  reachBay();walk('KeyD',46);tap('KeyF');ticks(36);
  assert.deepEqual([end.x,end.z],target,'never track after lock');
  assert(CS.state==='slam'&&!end.bait,'player cannot rupture pipe');
  until(()=>end.struck);assert.equal(health,maxHealth);
  until(()=>B.mode==='aim');assert(end.bait,'next lock on port');
  const aim=end.x;walk('KeyA',55);assert(Math.abs(aim-player.x)>2);
  until(()=>CS.state==='freeze');assert(end.struck&&CS.arms[1].y<1.7,'claw hit the port');
  assert(Math.abs(B.x+CS.arms[1].x-aim)<1e-6);
  tap('Space');tap('KeyF');ticks(600);
  assert.equal(health,maxHealth);assert(!attack&&!airborne&&!jumpBuffer);
  until(()=>CS.state==='frozen');assert.equal(localStorage.getItem(key),'1');
  assert.equal(B.mode,'frozen');assert.equal(health,maxHealth);
  walk('KeyW',136);assert(player.z>B.z+2.6,'solid hull');
  walk('KeyD',90);walk('KeyW',173);assert(player.z<B.z-3&&health===maxHealth,'pass by');
  reset(false);reset('chase');assert(CS.state==='frozen'&&B.z===end.stopZ);
  ticks(500);assert(B.z===end.stopZ&&health===maxHealth);
  document.querySelector('#reset').onclick({currentTarget:{blur(){}}});
  assert.equal(CS.state,'countdown');assert.equal(localStorage.getItem(key),'0');
  log.push('fixed slam, hit, jump, dodge, claw-only rupture, no-damage freeze, passage, restore and replay');
}
// leaving stops it
reset(false);assert(!CS.active&&CS.state==='off','leaving stops the test');
out.push(log.join('; '));
`;
const L=run(true,behave);
console.log('Chase passed: '+L[0]);
