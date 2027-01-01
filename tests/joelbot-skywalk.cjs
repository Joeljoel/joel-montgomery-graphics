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
d.power=d.installed=d.connected=d.water=true;d.restoreMachinery();from(-86,-50,12);
d.fuse=d.pressure=d.combined=true;d.circuit=3;d.restoreMachinery();
const s=d.sky;
function hop(axis,target){
  const dir=target>p[axis]?1:-1;
  press('Space');press(axis==='x'?'KeyD':dir>0?'KeyS':'KeyW');
  until(()=>(target-p[axis])*dir<1.45);keys.clear();until(()=>!airborne);ticks(64);
}
function checkLocked(){
  from(-68,-92,d.lift.dock);spin();assert(!d.ascent&&!d.ready()&&d.lift.h===d.lift.dock&&d.steps[1].broken);
  const mouth={x:-68,y:d.height,z:-87,vy:-3};
  d.constrain(mouth,-86.9,1/120);assert(!d.ride);
}
d.pressure=d.combined=false;d.restoreMachinery();
from(-84,-73,22.6);ticks(140);assert(!s.ride&&s.net.broken);
from(-144,10,50);ticks(3);assert(!d.canopy&&s.stairs[0].broken);
d.pressure=d.combined=true;d.restoreMachinery();checkLocked();
// Miss a sunshade and climb back with single jumps.
from(-97,-73,50);walk('x',-100.5);until(()=>!airborne);assert(d.aboard(p,s.recovery));
walk('z',-77.6);walk('x',-110);
for(const x of [-107,-104,-101,-98])hop('x',x);
assert(d.aboard(p,s.start));
for(const phase of [0,1.2,2.4,3.6]){
  d.clock=phase;from(-97,-75,50);
  for(const b of s.shades){jump(b.x,-75);assert(d.aboard(p,b),JSON.stringify([p,b]));walk('x',b.x);ticks(205);assert(d.aboard(p,b),JSON.stringify([p,b]))}
  jump(-132,-75);assert(d.aboard(p,s.bend));
}
// The optional route only skips the shades.
from(-96,-70,50);
for(const b of s.awnings){jump(b.x,b.z,2.7);ticks(40);assert(d.aboard(p,b),JSON.stringify([p,b]))}
jump(-135,-70);assert(d.aboard(p,s.bend)&&!d.canopy);
from(-168,-93,44);ticks(3);assert(s.finish.broken);checkLocked();
from(-134,12,50);ticks(4);assert(d.canopy&&!s.stairs[0].broken);
walk('x',-110);ticks(60);walk('z',8);until(()=>flight==='float');assert(!d.downhill);
from(-168,-30,44);ticks(3);assert(d.downhill);
from(-168,-77,44);ticks(3);assert.equal(s.cleared,0);
from(-168,-93,44);ticks(3);assert(s.finish.broken);checkLocked();
function crossGap(edge,b){
  walk('z',edge+1.6);press('KeyW');until(()=>p.z<edge+.35);
  press('Space');ticks(39);release('Space');press('Space');ticks(35);release('Space');
  tap('ShiftLeft');ticks(22);tap('Space');
  until(()=>p.z<b.z+1.6);keys.clear();until(()=>!airborne);ticks(40);assert(d.aboard(p,b),JSON.stringify(p));
}
// Miss each gap, climb the east ledges, then retry from rest.
for(const [i,b] of [s.runout,...s.pads].entries()){
  const edge=b.z-b.d/2;
  from(b.x,b.z,b.h);walk('z',edge-2);until(()=>!airborne);
  assert(d.aboard(p,s.net)&&s.cleared===i,JSON.stringify(p));
  walk('x',-161);walk('z',b.z+5);
  for(const z of [b.z+2.9,b.z,b.z-2.9])hop('z',z);
  jump(b.x,b.z-2);assert(d.aboard(p,b),JSON.stringify([p,b]));
  crossGap(edge,s.pads[i]||s.turn);
}
assert(!d.ready()&&!s.finish.broken&&d.steps[1].broken);
const copy=createLands();copy.parkSave.load();
assert(copy.skyDone&&copy.sky.cleared===3&&copy.steps[1].broken);
d.clear();assert(!d.ready()&&s.net.broken&&s.finish.broken&&!s.cleared);
console.log('Skywalk shade phases, both recovery routes, Sky Circuit, staff stairs, dash retries and interlocks passed');
`,sandbox);
