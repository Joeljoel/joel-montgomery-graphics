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
ticks(165);assert(!second.entering&&health===hp);
for(const e of active())assert(Number.isFinite(e.travel+e.generation)&&Math.hypot(e.x-e.home.x,e.z-e.home.z)<e.home.radius-.35);
tap('KeyE');ticks(75);assert(!g.carrying);
tap('KeyE');ticks(65);assert(g.carrying==='battery'&&wave.age>3&&active().length===2);
at(-108,21.7,-71);until(()=>!g.zapping&&!g.toss);
pickup();ticks(80);
assert(wave.age>3&&active().length===2&&enemies.length===count);
pauseGame();document.querySelector('#recover').onclick();ticks(20);
assert(!g.carrying&&active().length===2&&!first.entering&&!second.entering);
assert(g.aboard(p,H.terrace)&&!g.cell.installed);
at(first.x-O,22,first.z+1.18);tap('KeyF');ticks(60);
assert(first.dead&&reload().guards[1].dead);
pickup();ticks(140);assert(first.dead&&active().length===1);
change('park');change('');change('greybox');ticks(12);
assert.equal(enemies.length,count);assert.deepEqual(active(),[second]);
saves.set(key,JSON.stringify({stop:'terrace',cable:true,pumps:0}));
assert(!reload().released,'old unpowered stop starts with the approach guard');
saves.set(key,JSON.stringify({stop:'overlook',cable:true,gondola:true,pumps:0}));
assert(reload().guards.every(e=>e.dead),'do not ambush an old completed save');
g.clear();reset('greybox');assert.deepEqual(active(),[guard]);assert(!wave.released);
console.log('Pond geometry, guard, staggered launches, safe landing, drop, zap, recovery, defeat, map switch, reload and erase passed');
`,sandbox)
