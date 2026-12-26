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
const d=demo,e=d.entry;
function from(x,z,y=0){keys.clear();reset('park');Object.assign(p,{x,z,y,vx:0,vz:0,vy:0});angle=targetAngle=0;airborne=false;ticks(2)}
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



const expressDeck=d.finale;
from(expressDeck.x,expressDeck.z);tap('KeyF');ticks(40);assert(!d.transit&&d.liftLock());
setup({fuse:true,pressure:true});
d.combined=d.court=d.canopy=d.downhill=d.skyDone=d.ferryFlow=d.liftFlow=d.pierOpen=true;
d.restoreMachinery();from(expressDeck.x,expressDeck.z);ticks(490);
assert(!d.transit&&!d.liftLock());
for(const key of ['installed','connected','power','water','returned','pressure','fuse','combined','court','skyDone','ferryFlow','liftFlow','pierOpen']){
 const obj=key==='returned'?d.wing:d;
 obj[key]=false;d.spin(p);assert(d.liftLock()&&!d.transit&&expressDeck.h===0,key);obj[key]=true;
}
for(const v of d.sluices){
 v.fill=.99;d.spin(p);assert(!d.transit&&d.liftLock());v.fill=1;
}
d.spin({...p,vy:1});assert(!d.transit);
d.spin({...p,x:expressDeck.x+4});assert(!d.transit);
tap('KeyF');ticks(100);assert(d.transit.finale&&p.y>5&&p.y<26);
const saved=reloaded();assert.equal(saved.copy.parkSave.label,'Basin Plaza');assert(!saved.copy.liftLock()&&!saved.copy.transit);
ticks(112);assert(p.y>26&&p.y<52&&d.transit.finale);
assert.equal(reloaded().copy.parkSave.label,'Basin Plaza');
until(()=>!d.transit);until(()=>!airborne);assert(d.aboard(p,d.lift)&&!d.ride);
assert.equal(reloaded().copy.parkSave.label,'Summit');
// Deliberately miss to the west. The summit remains playable.
press('KeyD');until(()=>p.x< -72);keys.clear();until(()=>!airborne);ticks(630);
assert(!d.ride&&p.y===22&&d.lift.h===d.lift.dock,JSON.stringify(p));
Object.assign(p,{y:-30});ticks(4);assert.equal(p.y,22);
from(expressDeck.x,expressDeck.z);tap('KeyF');ticks(45);reset('park');assert(!d.transit&&expressDeck.h===0&&p.y===0);
d.clear();assert(d.liftLock()&&!d.transit&&expressDeck.h===0);
// Existing saves store flags and a stop, never the lift height.
const flags=['installed','connected','power','water','pressure','fuse','combined','court','canopy','downhill','skyDone','ferryFlow','liftFlow','pierOpen'];
for(const returned of [false,true]){
 localStorage.setItem('joelbot.splash.v1',JSON.stringify({stop:'hill4',flags,circuit:3,returned,seen:['splash'],taken:[]}));
 const old=createLands(),spawn={vy:0};
 old.parkSave.load();old.reset(spawn,true);
 assert.equal(old.parkSave.label,'Basin Plaza');
 assert.equal(!old.liftLock(),returned);
 assert(old.ready()&&!old.transit&&old.finale.h===0);
}
console.log('Plaza lift interlocks, rider transfer, reload and miss recovery passed');
`,sandbox);
