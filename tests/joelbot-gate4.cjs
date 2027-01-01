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


setup({fuse:true,pressure:true});
const gate=e.gates[3];from(-64,75);ticks(490);
for(const z of [85.3,90,94.7]){
  from(-55,z);assert.match(d.objective(p)[0],/Canopy/);
  thrash(['KeyD']);assert(p.x< -47&&!gate.broken&&!d.transit);
}
// The two approach corners meet immediately behind the east shutters.
for(const x of [-35.7,-32,-30.3]){
  from(x,80);press('KeyS');ticks(210);keys.clear();assert(p.z<85,'Gate 3 bypass at '+x);
  thrash(['KeyS']);assert(p.z<85);
}
from(-22,80,2);thrash(['KeyS']);assert(p.z<85);
from(-35,137,4.65);thrash(['KeyW']);assert(p.z>116);
d.combined=true;from(-55,90);ticks(130);assert(!gate.broken);
d.court=true;ticks(140);assert(gate.broken&&reloaded().copy.entry.gates[3].broken);
walk('x',-35);walk('z',108);walk('x',-4);assert(d.aboard(p,e.intake));
press('KeyD');until(()=>d.transit);keys.clear();
assert.equal(reloaded().copy.parkSave.label,'Basin Plaza');
until(()=>!d.transit);
assert(d.aboard(p,d.sun.terrace)&&!d.skyDone&&!d.ferryFlow&&!d.ready());
assert.equal(reloaded().copy.parkSave.label,'Upper boardwalk');
Object.assign(p,{y:-20});ticks(3);assert(d.aboard(p,d.sun.terrace));
walk('z',-73);walk('x',-84);until(()=>p.y===50);assert(!d.skyDone);
// Scripted summit starts verify the switch, interlocks and one-way runout.
const sw=d.spillSwitch;
from(sw.x,sw.z,sw.y);tap('KeyF');ticks(55);assert(!d.transit&&!d.pierOpen);
d.canopy=d.downhill=d.skyDone=d.ferryFlow=true;d.restoreMachinery();
tap('KeyF');ticks(55);assert(!d.transit&&!d.ready());
d.liftFlow=true;ticks(190);assert(d.ready()&&d.pierOpen);
from(-64.5,-92,22.4);walk('z',-98);walk('x',-80);tap('KeyF');ticks(55);
assert(d.transit?.spill&&p.x===e.spillway.x);
assert.equal(reloaded().copy.parkSave.label,'Summit');
until(()=>flight==='float');assert(d.waterAt(p)===e.wave&&health===3);
const home=reloaded().copy;assert(home.ready()&&home.pierOpen&&home.parkSave.label==='Basin Plaza');
from(-97,64,5.45);tap('KeyF');ticks(90);assert(!d.transit&&p.z>60);
console.log('Gate 4 lock, flanks, entry, transit, save, recovery and Skywalk connection passed');
`,sandbox);
