const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function ticks(n){while(n-->0)step(1/120)}
function until(f){for(let i=0;i<2800&&!f();i++)ticks(1);assert(f(),JSON.stringify([p,demo.objective(p),airborne,flight]))}
function tap(k){press(k);release(k)}
function walk(axis,to){
 const sign=Math.sign(to-p[axis]);
 if(Math.abs(to-p[axis])<.27)return;
 const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
 press(key);until(()=>(to-p[axis])*sign<.24);release(key);ticks(37)
}
function spin(){tap('KeyF');ticks(49)}
function slam(){press('Space');ticks(22);press('ControlLeft');until(()=>!airborne);keys.clear();ticks(34)}
function jump(x,z,brake=1.85){
 const dx=x-p.x,dz=z-p.z;
 angle=targetAngle=Math.atan2(-dx,-dz);
 press('KeyW');press('Space');ticks(39);release('Space');press('Space');
 until(()=>Math.hypot(p.x-x,p.z-z)<brake);keys.clear();
 until(()=>!airborne);ticks(33);angle=targetAngle=0;
}
const d=demo;
function from(x,z,y){
  keys.clear();reset('park');Object.assign(p,{x,z,y});
  angle=targetAngle=0;
}
d.installed=d.connected=d.power=d.water=d.fuse=d.pressure=d.combined=d.canopy=d.downhill=true;
d.circuit=3;d.restoreMachinery();
const [bank,ferry,island,raft,rescue,pier]=d.steps;
function stand(b){from(b.x,b.z,b.h);ticks(3)}
function checkLiftLocked(){
  stand(d.lift);spin();assert(!d.ready()&&!d.ascent&&!d.ride&&d.lift.h===d.lift.dock);
  d.constrain({x:-68,z:-87,y:d.height,vy:-1},-86,1/120);
  assert(!d.ride&&pier.broken);
}
stand(bank);spin();assert(!d.ferryFlow&&ferry.broken);checkLiftLocked();
d.skyDone=true;d.restoreMachinery();
stand(island);spin();assert(!d.liftFlow&&raft.broken);checkLiftLocked();
stand(bank);spin();assert(d.ferryFlow&&ferry.h<20.4&&ferry.h>18.55);
ticks(190);assert.equal(ferry.h,20.4);checkLiftLocked();
const copy=createLands();copy.parkSave.load();assert(copy.ferryFlow&&!copy.liftFlow&&!copy.ready());
// Miss the crossing on both sides and swim back under normal controls.
for(const b of [bank,rescue]){
  from(b.x,b===bank?-84.25:-83.3,18.8);airborne=true;until(()=>flight==='float');ticks(70);
  press('KeyS');press('Space');until(()=>p.z>b.z-.9);keys.clear();
  until(()=>!airborne);ticks(40);assert(d.aboard(p,b),JSON.stringify(p));
}
stand(island);spin();assert(!d.ready()&&d.liftFlow);
d.spin({...d.lift,y:22,vy:0});assert(!d.ascent);
until(()=>d.ready());assert(raft.h===21.5&&!raft.broken);
// Wait on board through a full cycle, then deliberately miss into the lagoon.
stand(raft);const offset=p.z-raft.z;
for(let i=0;i<720;i++){
  ticks(1);assert(d.aboard(p,raft)&&Math.abs(p.z-raft.z-offset)<.001);
  assert(raft.z-raft.d/2> -90&&raft.z+raft.d/2<pier.z-pier.d/2);
}
press('KeyS');until(()=>p.z> -82);keys.clear();until(()=>flight==='float');ticks(65);
walk('x',rescue.x);press('Space');press('KeyW');until(()=>p.z< -80);keys.clear();
until(()=>!airborne);ticks(35);assert(d.aboard(p,rescue),JSON.stringify(p));
stand(d.exitLane.retry);
press('KeyD');press('Space');until(()=>grip);keys.clear();
until(()=>!airborne);ticks(30);assert(d.aboard(p,d.exitLane.retry)&&!d.pierOpen);
walk('x',-64.6);walk('z',-92);press('KeyD');press('Space');until(()=>grip);
keys.clear();press('KeyA');press('Space');until(()=>p.x< -67);
keys.clear();until(()=>!airborne);ticks(35);assert(d.aboard(p));
assert(d.pierOpen&&!pier.broken);spin();assert(d.ascent>0);
const restored=createLands();restored.parkSave.load();assert(restored.ready()&&restored.pierOpen&&!restored.steps[5].broken);
d.clear();assert(!d.ready()&&ferry.broken&&raft.broken&&pier.broken);
console.log('Aqueduct sequence, early lift and flume, water recovery, pier and persistence passed');
`,sandbox);
