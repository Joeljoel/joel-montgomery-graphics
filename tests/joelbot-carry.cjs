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
// v0.31.2: holding the battery or cable allows one jump from the ground per airtime. A
// second Space in the air (or the hurt save-jump) does nothing; empty hands keep the full
// double jump, and it comes back as soon as the load is put down.
const H=g.hillside,R=H.reeds;
function attempt(label){
  // Jump, then try to jump again near the top; record the rise and the flights seen.
  ticks(30);const y0=p.y,flights=new Set();let top=y0;
  const tk=ticks;ticks=m=>{while(m-->0){tk(1);top=Math.max(top,p.y);flights.add(flight)}};
  tap('Space');ticks(14);tap('Space');ticks(14);tap('Space');until(()=>!airborne&&p.vy===0,600);ticks=tk;ticks(20);
  return {label,rise:+(top-y0).toFixed(2),double:flights.has('double')};
}
function hurtSave(){
  // A hit knocks Joelbot up; Space while knocked back is the save jump.
  ticks(30);protection=0;const hp=health;damage(p.x+1,p.z);const flights=new Set();
  tap('Space');for(let i=0;i<120;i++){ticks(1);flights.add(flight)}until(()=>!airborne&&p.vy===0,600);ticks(60);
  health=hp;protection=0;return flights.has('double');
}
const results={};
at(-112,12,-22);results.empty=attempt('empty');
assert(results.empty.double&&results.empty.rise>2,'empty-handed double jump '+JSON.stringify(results.empty));
assert(hurtSave(),'empty-handed hurt save-jump');
// The cable, taken from its reel.
at(g.reel.x-O,12,g.reel.z+1.2);tap('KeyE');ticks(5);assert.equal(g.carrying,'plug');
{const [text,target]=g.objective(p);assert.equal(text,'Carry the cable across the flat section · Single jump while carrying');assert(target===g.outlet,'cable cue target')}
results.cable=attempt('cable');
assert(!results.cable.double&&results.cable.rise<1.1,'carried air jump with the cable '+JSON.stringify(results.cable));
assert(!hurtSave(),'hurt save-jump with the cable');assert.equal(g.carrying,'plug');
// v0.372: on dry floor the plug stays where it is set down, with its laid route.
tap('KeyE');ticks(5);{const end=g.plugAt();assert(g.carrying===null&&g.rope.length===41&&end&&!end.rest&&Math.hypot(end.x-p.x,end.z-p.z)<.6,'cable set down at Joelbot')}
results.afterCable=attempt('after cable');assert(results.afterCable.double&&results.afterCable.rise>2,'double jump back after the cable');
// The battery, from its pedestal on the reed island.
at(R.pedestal.x-O,22,R.pedestal.z+.9);tap('KeyE');ticks(60);assert.equal(g.carrying,'battery');
{const [text,target]=g.objective(p);assert.equal(text,'Keep it dry · Stones back to the terrace · Single jump while carrying');assert(target===H.station.seat,'battery cue target')}
results.battery=attempt('battery');
assert(!results.battery.double&&results.battery.rise<1.1,'carried air jump with the battery '+JSON.stringify(results.battery));
assert(!hurtSave(),'hurt save-jump with the battery');assert.equal(g.carrying,'battery');
tap('KeyE');ticks(60);assert(g.carrying===null,'battery set down');
results.afterBattery=attempt('after battery');assert(results.afterBattery.double&&results.afterBattery.rise>2,'double jump back after the battery');
console.log('Carry jump rule passed: '+Object.values(results).map(r=>r.label+' rise '+r.rise+(r.double?' (double)':' (single only)')).join('; ')+'; hurt save-jump only empty-handed; cable and battery hints add Single jump while carrying, destination cue kept');
`,sandbox);
