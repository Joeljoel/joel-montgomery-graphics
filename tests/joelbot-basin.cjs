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
d.catwalk=d.skyValve=d.power=d.installed=d.connected=true;
from(-62.5,-14,0);press('KeyW');ticks(125);keys.clear();
assert(p.z>=-18&&p.y===0&&d.bridge.broken);
from(-66,-50.5,12);spin();assert(!d.staffOpen&&d.bridge.broken);
from(-185,-46,34.96);d.press(p);assert(d.basinShot>0);
ticks(60);tap('Space');assert(!d.basinShot&&!airborne);ticks(450);
assert.equal(d.fill,1);
from(-66,-47,11);spin();assert(!d.staffOpen);
// Exercise different pontoon phases and check the full swept width.
for(const phase of [0,1.5,3,4.5,6,7.5]){
  d.clock=phase;
  from(-85,-28.6,7);
  for(const [i,b] of d.crossing.entries()){
    if(i>=2){
      angle=targetAngle=Math.atan2(p.x-b.x,p.z-b.z);
      press('KeyW');press('Space');ticks(i===4?32:65);keys.clear();until(()=>!airborne);ticks(40);angle=targetAngle=0;
    }else jump(b.x,b.z);
    assert(Math.abs(p.y-b.h)<.1,JSON.stringify(p));
  }
  jump(-73,-51);assert.equal(p.y,12);
}
for(let n=0;n<1000;n++){
  ticks(1);
  const last=d.floats[2],bank=d.bankSteps[3];
  assert(last.x+last.w/2+.32<bank.x-bank.w/2);
}
from(-86,-43,9.25);press('KeyS');until(()=>p.z> -39);keys.clear();until(()=>flight==='float');ticks(80);
walk('x',-93);walk('z',-40);press('KeyW');press('Space');until(()=>p.z< -42.5);keys.clear();until(()=>!airborne);ticks(45);
walk('x',-86);assert.equal(p.y,9.25);
jump(-80,-45,2.35);assert.equal(p.y,9.8);
from(-93,-36,7);until(()=>flight==='float');press('KeyD');tap('ShiftLeft');ticks(6);assert(waterBurst>0);
until(()=>p.x> -70);keys.clear();ticks(120);walk('x',-69);
assert(d.tokens.filter(t=>t.id.startsWith('wake-')).every(t=>t.taken));
for(const b of d.bankSteps){
  press('KeyW');press('Space');until(()=>p.z<b.z+.65);keys.clear();until(()=>!airborne);ticks(95);
  assert.equal(p.y,b.h,JSON.stringify(p));
}
press('KeyW');press('Space');until(()=>p.z< -49);keys.clear();until(()=>!airborne);ticks(50);
assert.equal(p.y,12);assert.equal(d.parkSave.label,'Pump Deck');
walk('x',-66);spin();assert(d.staffOpen);ticks(200);
walk('x',-62.5);walk('z',-20);assert.equal(p.y,12);
walk('z',-10);until(()=>!airborne);assert.equal(p.y,0);
d.parkSave.save();const copy=createLands();copy.parkSave.load();assert(copy.staffOpen&&!copy.bridge.broken);
d.clear();assert(!d.staffOpen&&d.bridge.broken);
console.log('Basin crossing, recovery ramp, water dash, Pump Deck and bridge passed');
`,sandbox);
