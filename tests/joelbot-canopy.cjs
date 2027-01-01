const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2800){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([p,demo.objective(p),airborne,flight]))}
function tap(k){press(k);release(k)}
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);
 if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
const d=demo,e=d.entry;
function from(x,z,y=0){keys.clear();reset('park');Object.assign(p,{x,z,y,vx:0,vz:0,vy:0});angle=targetAngle=0;airborne=false;ticks(2)}
// Hold a direction with every movement trick for a while. Nothing may carry the player out of bounds.
function thrash(keysDown,n=360){
  for(const k of keysDown)press(k);
  for(let i=0;i<n;i+=60){tap('Space');ticks(8);press('Space');ticks(16);release('Space');tap('ShiftLeft');ticks(10);tap('KeyF');ticks(26)}
  keys.clear();ticks(40);
}
function setup({returned=true,fuse=false,pressure=false}={}){
  d.clear();
  d.power=d.installed=d.connected=d.water=true;
  d.wing.returned=returned;
  if(fuse){d.fuse=true;d.circuit=3}
  if(pressure)d.pressure=true;
  d.restoreMachinery();ticks(150);
}
function reloaded(){
  d.parkSave.save();
  const copy=createLands(),spawn={vy:0};
  copy.parkSave.load();copy.reset(spawn,true);
  assert(copy.platforms.some(b=>copy.aboard(spawn,b)));
  return {copy,spawn};
}

for(const flags of [{},{fuse:true},{pressure:true}]){
  setup(flags);
  assert(!e.gates[2].broken);
  for(const [z,dir] of [[70,[]],[66,['KeyW']],[74,['KeyS']]]){
    from(-56,z);thrash(['KeyD',...dir]);assert(p.x< -47&&!e.inTrail(p));
  }
  from(-20,24);thrash(['KeyS']);assert(p.z<31,JSON.stringify(p));
}
setup({fuse:true,pressure:true});assert(e.gates[2].broken);
from(-80,-60.5,12);ticks(320);assert(!d.combined&&p.y===12);
// Scripted starts bracket the two safe checkpoints. A fall on the wheel
// should never reload Joelbot onto a moving gondola.
from(d.sun.x,d.sun.z+10,d.sun.floor);
walk('z',d.sun.z);until(()=>d.boarded&&p.y>8);
assert.equal(reloaded().copy.parkSave.label,'Sun Wheel');
Object.assign(p,{y:-15});ticks(2);
assert(d.aboard(p,e.forecourt)&&!d.boarded);
from(-56,70);
const started=d.clock;
walk('x',-32);walk('z',80);walk('x',d.sun.x);assert.equal(p.y,d.sun.floor);
assert.equal(reloaded().copy.parkSave.label,'Sun Wheel');
walk('z',d.sun.z);assert(!d.combined);
const approach=d.clock-started;
until(()=>d.boarded&&d.sun.aligned(d.boarded));walk('x',d.sun.exit.x);
assert(d.combined&&d.aboard(p,d.sun.exit));

assert.equal(reloaded().copy.parkSave.label,'Sun landing');
walk('z',55);assert(d.aboard(p,d.entry.overlook));
const hp=health;
press('KeyW');until(()=>flight==='float'||flight==='submerged');keys.clear();
until(()=>flight==='float');assert.equal(d.waterAt(p),d.entry.canopyPool);assert.equal(health,hp);
walk('z',45);press('KeyW');press('Space');until(()=>p.z<42);keys.clear();until(()=>!airborne);ticks(36);
assert(d.aboard(p,d.entry.courtDecks[0])&&d.court,JSON.stringify(p));

assert.equal(d.parkSave.label,'Canopy Court');
const {copy,spawn}=reloaded();
assert(copy.court&&copy.aboard(spawn,copy.entry.courtDeck));
walk('z',40);walk('x',0);walk('z',46);walk('x',-15);
assert(d.aboard(p,d.entry.ledge));
const returning=d.clock;
walk('x',-32);assert.equal(p.y,0);walk('z',70);walk('x',-56);
console.log('Plaza to apron',approach.toFixed(2),'s, ledge to plaza',(d.clock-returning).toFixed(2),'s');
assert(approach<16&&d.clock-returning<16);
assert.equal(health,hp);assert.match(d.objective(p)[0],/Gate 4/);

// Check both ends of the return and the divider with the full jump chain.
function charged(key){
  combo=4;chainTime=.42;press('ControlLeft');press('Space');ticks(6);keys.clear();
  press(key);until(()=>p.vy<=0);tap('Space');until(()=>p.vy<=0);
  tap('ShiftLeft');ticks(1);tap('Space');until(()=>p.vy<=0);
  const peak=p.y;
  until(()=>!airborne);keys.clear();ticks(40);
  return peak;
}
for(const z of [41.3,46,50.6]){
  from(-18,z);
  const peak=charged('KeyD');
  assert(peak<e.ledge.h&&p.x< -16,JSON.stringify({peak,p}));
  thrash(['KeyD']);assert(p.x< -16&&p.y<e.ledge.h);
}
from(-32,80);press('ShiftLeft');walk('x',d.sun.x);keys.clear();assert.equal(p.y,d.sun.floor);
from(-32,70);thrash(['KeyD']);assert(p.x< -27);
from(14,40,6.5);assert(charged('KeyS')<d.sun.exit.h);assert(p.z<52&&p.y<d.sun.exit.h);
d.parkSave.mark('court');Object.assign(p,{x:-3,z:43,y:-20});ticks(2);
assert(d.aboard(p,e.courtDeck));
// A missed service lift returns to floor level, with no airborne save.
const lift=d.sun.service;
from(lift.x,lift.z,12);until(()=>p.y>16);press('KeyS');until(()=>p.z>-56);keys.clear();
until(()=>lift.h===12&&!airborne);assert.equal(p.y,12);
walk('z',lift.z);until(()=>p.y===d.sun.terrace.h);
assert.equal(reloaded().copy.parkSave.label,'Pump Deck');
walk('z',-68);assert.equal(reloaded().copy.parkSave.label,'Upper boardwalk');
localStorage.setItem('joelbot.splash.v1',JSON.stringify({stop:'court',flags:['court'],circuit:0,returned:false,seen:[],taken:[]}));
const bad=createLands();bad.parkSave.load();assert(!bad.court);
console.log('Dedicated Gate 3, low decks, ledge, saves, respawn and reverse checks passed');
`,sandbox);
