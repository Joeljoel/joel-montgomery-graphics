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
for(const combo of ['spin','dash','plain','doubleSpin']){
  from(-80,132,4.65);ticks(5);
  if(combo==='spin')press('ShiftLeft');
  press('KeyW');until(()=>p.z<124.25);press('Space');ticks(47);
  if(combo==='doubleSpin'){release('Space');press('Space');ticks(27)}
  if(combo==='spin'||combo==='doubleSpin')press('KeyF');
  if(combo==='dash')tap('ShiftLeft');
  until(()=>!airborne);
  if(combo==='plain')assert.equal(p.y,d.entry.gap.h);
  else {
    assert.equal(p.y,d.entry.landing.h,combo);
    ticks(18);assert(p.z<116.4&&p.y===3.25,combo);
  }
}
// Surface swimming stops at the fence. The full route covers diving through it.
from(-37,160,4.3);press('KeyW');ticks(160);
assert(flight==='float'&&p.z>=156.32);
for(const x of [-116.7,-111.5,-106.3]){
  from(x,55,0);press('KeyW');ticks(160);assert(p.z>=50);
}
d.power=true;ticks(150);
assert(d.entry.gates[0].broken&&!d.entry.gates[1].broken);
for(const x of [-86,-73]){
  from(-80,120,.55);ticks(8);jump(x,120);assert(p.y>.55);
  jump(x,x===-86?127:113);
  assert.equal(p.y,x===-86?4.65:3.25);
}
console.log('Hillside gap routes, catch, retry, bailout, dive fence and gate locks passed');
`,sandbox);
