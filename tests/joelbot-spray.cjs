const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player;
function from(x,z,y=0){
  keys.clear();reset('park');
  Object.assign(p,{x,z,y});
}
function hold(key,n){
  if(key)press(key);while(n-->0)step(1/120);if(key)release(key);
}
const d=demo,w=d.wing;
d.installed=d.connected=d.power=d.catwalk=d.skyValve=true;
function ticks(n){while(n-->0)step(1/120)}
function until(f){for(let i=0;i<450&&!f();i++)ticks(1);assert(f(),JSON.stringify([p,flight]))}
function hop(key){
  press(key);press('Space');ticks(72);release('Space');release(key);
  until(()=>!airborne);ticks(95);
}
from(-203.9,-51,28.5);
for(const b of w.stairs){
  hop('KeyA');assert.equal(p.y,b.h,JSON.stringify(p));
}
hold('KeyA',75);assert.equal(p.y,32.5);
hold('KeyW',45);hop('KeyW');assert.equal(p.y,33.5,JSON.stringify(p));
hop('KeyW');assert.equal(p.y,34.5);
from(-206,-43,27.3);hop('KeyD');assert.equal(p.y,28.5);
const spring=enemies.find(e=>e.home===w.corner);
from(-226,-50,32.5);hold('KeyF',36);assert(spring.dead);
ticks(220);assert(spring.dead);
Object.assign(p,{x:spring.x,z:spring.z});ticks(80);assert(spring.dead);
hold('KeyD',45);assert(!spring.dead&&spring.safeUntil>waterClock);
from(spring.x,spring.z,34);until(()=>flight==='rebound');
press('KeyA');until(()=>p.x< -231);keys.clear();until(()=>!airborne);assert.equal(p.y,w.prize.h,JSON.stringify(p));
from(-185,-46,34.96);d.press(p);assert(d.water&&!w.ride);
ticks(120);assert(d.fill>.24&&d.fill<.26);assert(d.floats[0].h>5.36&&d.floats[2].h<6);
ticks(380);assert.equal(d.fill,1);assert(!w.returned);
const raft=d.floats[2];
from(raft.x,raft.z,raft.h);ticks(240);assert(Math.abs(p.x-raft.x)<.01);
for(const q of w.track){
  const obstruction=w.parts.find(b=>b.kind==='garden'&&q.y<b.h+.5&&inBounds(b,q.x,q.z,2));
  assert(!obstruction,JSON.stringify([q,obstruction]));
}
console.log('Normal jumps, recovery, Bouncer respawn, prize deck, pre-ride fill, raft carry and ride clearance passed');
`,sandbox);
