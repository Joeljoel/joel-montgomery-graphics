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
const f=d.works;
ticks(2);assert.equal(d.parkSave.label,'Pump Deck');
// Grabbing the final contact early and hitting the relay from the wrong side
// must not count as either repair.
from(-130,-91,12);ticks(5);assert.equal(d.circuit,0);
from(-125,-92,12);spin();assert(!d.fuse&&!f.door.broken&&d.message.includes('hatch'));
// Reaching the breakable hatch or the pump pad by any route is enough: neither a
// prior spring bounce nor the exact rotor crossing is required. Water still is.
d.water=false;from(-109,-89,18.46);slam();assert(!d.pressure&&d.message.includes('water'));d.water=true;
from(-125,-80.5,19.5);assert(!f.bounced);slam();assert(f.hatch.broken&&f.bounced&&p.y===12);
from(-109,-89,18.46);slam();assert(d.pressure&&!d.fuse&&!f.door.broken);
d.clear();d.power=d.installed=d.connected=d.water=true;d.restoreMachinery();
// A spin can remove the traversal spring. It returns when the player moves away.
from(-130,-61.7,12);spin();assert(f.spring.dead);
walk('z',-59);until(()=>!f.spring.dead);assert(!f.bounced);
// A landing on the far edge alone is not a crossing.
until(()=>f.rotor.z< -74.9);
from(f.rotor.x,f.rotor.z,f.rotor.h);ticks(5);jump(-110,-79);
assert(d.aboard(p,f.ledge)&&!f.crossed);
from(-110,-63,12);
function board(){
  until(()=>Math.abs(f.angle%(Math.PI*2)-5.68)<.01);
  jump(-110,-67);assert(d.aboard(p,f.rotor));
}
board();press('KeyD');until(()=>!f.riding&&p.y===12);keys.clear();ticks(60);
assert(!f.crossed&&!d.pressure&&health===3);
walk('z',-63);walk('x',-110);board();
until(()=>f.rotor.z< -74.8);jump(-110,-79);assert(f.crossed);
jump(-105,-84);jump(-109,-89);slam();
assert(d.pressure&&!d.fuse&&!d.turn&&!d.wheelShot);
const copy=createLands();copy.parkSave.load();assert(copy.pressure&&!copy.fuse&&!copy.turn);
walk('x',-117);
walk('z',-51);walk('x',-130);walk('z',-60);
press('Space');press('KeyW');until(()=>flight==='rebound');until(()=>p.z< -68);keys.clear();until(()=>!airborne);ticks(36);
assert(f.bounced&&d.aboard(p,f.blocks.find(b=>b.name==='Foot')));
walk('z',-70);press('KeyA');press('Space');until(()=>grip);
keys.clear();press('Space');press('KeyD');until(()=>p.x> -126);
keys.clear();until(()=>!airborne);ticks(32);
walk('z',-80);assert(d.aboard(p,f.hatch));slam();assert(f.hatch.broken&&p.y===12);
walk('x',-132);walk('z',-82.5);
until(()=>Math.hypot(f.guard.x-p.x,f.guard.z-p.z)<2);
slam();ticks(26);assert(f.guard.dead);
walk('z',-88);walk('x',-136);walk('z',-91);walk('x',-126);spin();
assert(d.circuit===3&&d.fuse&&f.door.broken&&d.pressure&&d.turn>0&&d.wheelShot>0);
ticks(430);spin();assert(!d.wheelShot&&!d.combined);
const repaired=createLands();repaired.parkSave.load();
assert(repaired.fuse&&repaired.pressure&&repaired.works.hatch.broken&&repaired.works.door.broken&&!repaired.wheelShot);
// Even after both repairs a high dash toward the boardwalk cannot unlock it.
from(-92,-62,21);airborne=true;press('KeyW');tap('ShiftLeft');ticks(85);keys.clear();
assert(p.z>d.sun.terrace.z+d.sun.terrace.d/2&&!d.combined);
d.clear();assert(!d.pressure&&!d.fuse&&!f.door.broken&&!f.hatch.broken&&!f.bounced);
console.log('Filter Works prerequisites, rotor recovery, pressure first, persistence and wheel gate passed');
`,sandbox);
