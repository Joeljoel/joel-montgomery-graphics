const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));
  return controls.get(q)
};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight,demo.level]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin;
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
function at(x,y,z){keys.clear();Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function change(value){pauseGame();selector.value=value;selector.onchange({target:selector});assert(!paused)}
const log=[];
const at0=at;at=(x,y,z)=>{flight='ordinary';at0(x,y,z)};
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
// Walk by held W, steering toward a local point.
// Hold W toward a local point until a condition holds.
function steer(x,z,done,max=1800){press('KeyW');until(()=>{head(O+x-p.x,z-p.z);return done()},max);keys.clear();ticks(20)}
// Every strong chain the controller has: jump, double jump, dash, jump again, spin, held forward.
function chain(keysDown){
  for(const k of keysDown)press(k);
  tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);
  keys.clear();until(()=>!airborne,1200);ticks(20);
}
function goTo(x,z,tol=.5,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
change('greybox');assert(demo===g);
const H=g.hillside,R=H.reeds,wave=R.encounter,[guard,first,second]=wave.guards;
const key='joelbot.greybox-v2.splash.v1',count=enemies.length;
assert.equal(R.water.d,49);assert.equal(R.islands.length,3);
assert(R.stones.every(s=>s.radius<1.4)&&R.islands.every(s=>s.radius>3));
for(let i=1;i<R.route.length;i++){
  const a=R.route[i-1],b=R.route[i],gap=Math.hypot(a.x-b.x,a.z-b.z)-a.radius-b.radius;
  assert(gap>.4&&gap<2.2,'single-jump gap '+gap);
}
const active=()=>wave.guards.filter(e=>!e.dead);
function reload(){
  const c=createGreybox();c.parkSave.load();c.reset({},true);
  return c.hillside.reeds.encounter;
}
function pickup(){
  at(R.pedestal.x-O,22,R.pedestal.z+.9);
  tap('KeyE');assert.equal(g.carrying,'battery');
}
g.connected=true;g.restoreCable();g.parkSave.mark('terrace');
assert.deepEqual(active(),[guard]);
at(guard.x-O,22,guard.z+1.24);tap('KeyF');ticks(55);
assert(guard.dead&&guard.cleared,'approach patrol can be defeated');
pickup();assert(wave.released);assert(first.dead&&second.dead);
ticks(69);assert(first.entering&&!first.dead&&second.dead);
assert(Math.hypot(first.x-wave.mouth.x,first.z-wave.mouth.z)<1);
const mid=reload();
assert(mid.released&&mid.guards[0].dead&&!mid.guards[1].dead&&!mid.guards[2].dead);
ticks(85);assert(first.entering&&second.entering);
const hp=health;
ticks(40);assert(!first.entering&&second.entering&&first.safeUntil>waterClock);
tap('KeyE');until(()=>!g.carrying&&!g.transfer,65);
protection=5;at(first.x-O-.8,22,first.z);tap('KeyF');ticks(41);
assert(first.dead&&first.cleared&&second.entering,JSON.stringify([first.dead,first.cleared,second.entering,wave.age,airborne,flight,health,attack]));
at(g.cell.battery.x-O,22,g.cell.battery.z);
const state=e=>[e.x,e.y,e.z,e.path,e.travel,e.generation,e.dead,e.entering];
const survivor=state(second),approach=state(guard),progress=wave.progress(second);
tap('KeyE');assert.equal(g.carrying,'battery');
assert.deepEqual(state(second),survivor);
assert.deepEqual(state(guard),approach);
assert.equal(wave.progress(second),progress);
assert(first.dead&&!first.cleared,'only the missing guard queued');
ticks(68);
assert(first.entering&&!first.dead&&!second.dead);
ticks(165);assert(!second.entering&&health===hp);
for(const e of active())assert(Number.isFinite(e.travel+e.generation)&&Math.hypot(e.x-e.home.x,e.z-e.home.z)<e.home.radius-.35);
tap('KeyE');ticks(75);assert(!g.carrying);
tap('KeyE');ticks(65);assert(g.carrying==='battery'&&wave.age>3&&active().length===2);
at(-108,21.7,-71);until(()=>!g.zapping&&!g.toss);
assert.deepEqual({...g.cell.battery},{...R.pedestal});
pickup();ticks(80);
// Move the held battery through two distinct grounded island visits. A flyover
// and the small stone that Joelbot recovers onto must leave each anchor intact.
const stone=R.stones[0];
for(const island of R.islands.slice(0,2)){
  protection=10;
  at(island.x-O,island.h,island.z);assert(!airborne&&g.aboard(p,island));
  Object.assign(p,{x:R.isle.x,y:23.4,z:R.isle.z,vy:0});airborne=true;
  ticks(3);assert(airborne);
  at(stone.x-O,stone.h,stone.z);assert(g.aboard(p,stone));
  const heading=targetAngle;
  at(stone.x-O+stone.radius+.35,21.7,stone.z);
  assert(g.zapping&&g.toss);
  press('KeyQ');ticks(34);release('KeyQ');
  assert(targetAngle>heading+.3,'camera input during zap');
  until(()=>!g.zapping&&!g.toss);
  assert(g.aboard(p,stone),'player recovered to the nearby stepping stone');
  assert.deepEqual({...g.cell.battery},{x:island.x,y:island.h,z:island.z});
  at(island.x-O,island.h,island.z+.8);
  tap('KeyE');assert.equal(g.carrying,'battery');
}
assert(wave.age>3&&active().length===2&&enemies.length===count);
pauseGame();document.querySelector('#recover').onclick();ticks(20);
assert(!g.carrying&&active().length===2&&!first.entering&&!second.entering);
assert(g.aboard(p,H.terrace)&&!g.cell.installed);
at(first.x-O,22,first.z+1.18);tap('KeyF');ticks(60);
assert(first.dead&&reload().guards[1].dead);
pickup();ticks(180);assert(!first.dead&&!first.entering&&active().length===2);
change('park');change('');change('greybox');ticks(12);
assert.equal(enemies.length,count);assert.deepEqual(active(),[first,second]);
saves.set(key,JSON.stringify({stop:'terrace',cable:true,pumps:0}));
assert(!reload().released,'old unpowered stop starts with the approach guard');
{
  const legacy=createGreybox();legacy.parkSave.load();legacy.reset({},true);
  const pond=legacy.hillside.reeds, footing=pond.stones[0];
  Object.assign(legacy.cell.battery,{x:footing.x,y:footing.h,z:footing.z});
  const q={x:footing.x,y:footing.h,z:footing.z,vy:0};
  legacy.interact(q);assert.equal(legacy.carrying,'battery');
  legacy.advance(q,1/120,0,true);
  q.x+=footing.radius+.35;q.y=21.7;
  assert.equal(legacy.conduit(q,1/120),'rescue');
  for(let i=0;i<190;i++){
    if(legacy.zapping)legacy.conduit(q,1/120);
    else legacy.advance(q,1/120);
  }
  assert.deepEqual({...legacy.cell.battery},{...pond.pedestal},'no island visit falls back to pedestal after legacy load');
}
saves.set(key,JSON.stringify({stop:'overlook',cable:true,gondola:true,pumps:0}));
assert(reload().guards.every(e=>e.dead),'do not ambush an old completed save');
g.clear();reset('greybox');assert.deepEqual(active(),[guard]);assert(!wave.released);
console.log('Pond geometry, guard, staggered launches, safe landing, drop, zap, recovery, defeat, map switch, reload and erase passed');
`,sandbox)
