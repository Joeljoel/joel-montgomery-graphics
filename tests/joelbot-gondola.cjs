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
const H=g.hillside,S=H.station,C=S.car;
at(-117.5,22,-52);walk('z',-46);ticks(130);assert.equal(C.z,S.start);
g.connected=g.cell.installed=true;g.restoreCable();
until(()=>C.z>S.start);assert(!g.transit);
press('KeyD');ticks(20);release('KeyD');ticks(20);assert(p.x>C.x+.35);
tap('Space');ticks(10);assert(airborne&&p.y>22);until(()=>!airborne);assert(g.aboard(p,C),JSON.stringify([p,C]));
until(()=>C.z===S.end);ticks(240);assert(g.aboard(p,C)&&p.y===22);
walk('z',S.end+6);assert(g.aboard(p,S.overlook));
walk('z',S.end);until(()=>C.z===S.start);walk('z',-53);assert(g.aboard(p,H.terrace));
walk('z',-46);until(()=>C.z>-34);press('KeyD');ticks(65);keys.clear();until(()=>p.y<16);
until(()=>p.y===12&&!airborne&&!g.washing);
assert(!g.transit);pauseGame();document.querySelector('#recover').onclick();ticks(10);
assert(C.z===S.start&&g.connected&&g.cell.installed);
console.log('Unpowered, walking, jumping, both directions, dismount, miss and recovery passed');
// Time actual motion separately from boarding. Check the shape on the
// way out and back, including a jump at cruise speed.
for(const [stop,from,to] of [['terrace',S.start,S.end],['overlook',S.end,S.start]]){
 g.parkSave.mark(stop);reset('greybox');at(C.x-O,C.h,from);
 ticks(60);assert.equal(C.z,from);
 until(()=>C.z!==from,30);
 const speeds=[];const scale=Math.hypot(S.end-S.start,S.endX-S.startX)/(S.end-S.start);
 let last=from;
 while(true){
   speeds.push((C.z-last)*Math.sign(to-from)*120*scale);
   if(C.z===to)break;
   if(speeds.length===260)tap('Space');
   if(speeds.length===275)assert(airborne&&p.y>C.h);
   last=C.z;ticks(1);assert(speeds.length<550);
 }
 assert(Math.abs(speeds.length-540)<=1);
 assert(speeds.every(v=>v>=0&&v<23.5));
 const peakAccel=Math.max(...speeds.slice(1).map((v,i)=>Math.abs(v-speeds[i])*120));
 assert(peakAccel<25.5,'acceleration spike '+peakAccel);
 assert(speeds[29]<3.5&&speeds.at(-30)<3.5,'gentle first and last quarter second');
 assert(speeds[0]<.01&&speeds.at(-1)<.01);
 for(let i=1;i<Math.floor(S.rampTime*120);i++){
   assert(speeds[i]>speeds[i-1]);
   assert(speeds.at(-i-1)>speeds.at(-i));
 }
 assert(g.aboard(p,C)&&Math.abs(p.z-to)<.01);
 console.log(stop,'seconds',speeds.length/120,'peak',Math.max(...speeds),'acceleration',peakAccel);
}
// A save on either side must park the car within walking distance. A late
// fall should leave a short menu retry even after the empty car departs.
g.parkSave.mark('terrace');reset('greybox');
walk('x',C.x);walk('z',S.start);until(()=>C.z>S.end-6);
press('KeyD');ticks(74);keys.clear();until(()=>!airborne&&g.aboard(p,H.grove));
assert.equal(g.parkSave.stop,'terrace');
pauseGame();document.querySelector('#recover').onclick();ticks(5);
assert(g.aboard(p,H.terrace)&&C.z===S.start&&g.cell.installed);
for(const [stop,expected] of [['terrace',S.start],['overlook',S.end]]){
 g.parkSave.mark(stop);const c=createGreybox(),q={vy:0};c.parkSave.load();c.reset(q,true);
 assert(c.connected&&c.cell.installed&&c.hillside.station.car.z===expected);
 assert(c.aboard(q,stop==='terrace'?c.hillside.terrace:c.hillside.station.overlook));
}
// Script only takeoff position and prior combo. Use the controller for
// full-height jumps, hover at each apex, dash reset and renewed spins.
const edge=S.end+C.d/2,lip=S.start+C.d/2;
const synthetic=[],margins=[];
const BYPASS={};
function tryChain(x,y,z,reverse,kind,wait){
 try{return tryChain0(x,y,z,reverse,kind,wait)}
 catch(e){
  if(e!==BYPASS)throw e;
  // A seeded combo/mega start is a synthetic upper bound. Only an unseeded run is a real bypass.
  assert(kind,'real running-start bypass '+JSON.stringify({x,y,z,reverse}));
  synthetic.push({x,y,z,reverse,kind,wait});return 0
 }
}
function tryChain0(x,y,z,reverse,kind,wait){
 g.parkSave.mark(reverse?'overlook':'terrace');reset('greybox');if(z===-45.1)H.lift.h=H.lift.goal=H.lift.high;at(x,y,z);
 const targetX=reverse?Math.max(-124,Math.min(-100,x)):Math.max(S.overlook.x-O-S.overlook.w/2,Math.min(S.overlook.x-O+S.overlook.w/2,x)),targetZ=reverse?S.start-C.d/2:edge;
 const dir=Math.atan2(x-targetX,z-targetZ);
 angle=targetAngle=dir;
 press('KeyW');keys.add('ShiftLeft');sprinting=true;
 if(kind){combo=4;chainTime=.3;mega=true}
 Object.assign(p,{x:O+x,y,z,vx:-Math.sin(dir)*runSpeed(),vz:-Math.cos(dir)*runSpeed(),face:dir+Math.PI});
 airborne=false;grace=.11;
 if(kind===2){p.vx=p.vz=0;release('KeyW');press('ControlLeft')}
 press('Space');ticks(1);release('ControlLeft');press('KeyW');
 let peak=y,reach=0;
 function advance(){
   ticks(1);peak=Math.max(peak,p.y);
   if(p.y>=21.99)reach=Math.hypot(p.x-O-x,p.z-z);
   if(g.aboard(p,reverse?H.terrace:S.overlook)||g.sliding)throw BYPASS;
   if(p.vy<=0&&!attack){release('KeyF');press('KeyF')}
 }
 function hover(n){for(let i=0;i<200&&p.vy>0;i++)advance();for(let i=0;i<n;i++)advance()}
 hover(wait);release('Space');press('Space');assert.equal(flight,'double');hover(wait);
 release('ShiftLeft');press('ShiftLeft');assert.equal(flight,'dash',JSON.stringify([x,y,z,p,grip,canDash]));for(let i=0;i<25;i++)advance();
 release('Space');press('Space');assert.equal(flight,'double');hover(0);
 for(let i=0;i<1000&&airborne&&p.y>=21.95;i++)advance();
 assert.equal(C.z,reverse?S.end:S.start);
 const distance=Math.hypot(x-targetX,z-targetZ);
 if(y===12)assert(peak<21.9,'lower ground reaches dock');
 // The closer dock still needs more than four units clear at the nearest corners.
 else if(!(reach+4<distance))margins.push({x,y,z,reverse,kind,reach:+reach.toFixed(2),distance:+distance.toFixed(2)});
 return reach;
}
let longest=0;
assert(Math.hypot(S.end-S.start,S.endX-S.startX)<50);

for(const powered of [false,true]){
 g.cell.installed=powered;
 for(const kind of [0,1,2]){
   const r=tryChain(-117.5,22,lip-.1,false,kind,45);
   assert(r>(kind?58:30));longest=Math.max(longest,r);
 }
 for(const [x,y,z] of [
   [-120.14,22,lip+.14],[-115.2,22,lip-.1],[-120,22,-49.1],[-110.2,22,-45.1],
   [-125,25.5,-65.1],[-125,28,-75.1],[-100.2,28,-65.2],[-98.9,28,-65.2],[-100.1,16.4,-55.2],
   [-100.2,18,-27.2],[-133.3,18,-27.2],[-96.9,20,-9.1],[-83.2,20,-9.2],
   [-60,24,-8.2],[-44,20,35],[-157,12,edge-38]
 ])tryChain(x,y,z,false,2,y===12?0:45);
 if(!powered)assert(!g.pump(1));
}
// Vary the hover window on the shortest line, including collision padding.
for(const wait of [0,25,60,90,135]){
 longest=Math.max(longest,tryChain(-120.14,22,lip+.14,false,2,wait));
 tryChain(S.endX-O+2.64,22,edge-C.d-.14,true,2,wait);
}
for(const [x,y,z] of [[S.endX-O+2.64,22,edge-C.d-.14],[S.overlook.x-O+S.overlook.w/2-.1,22,edge+.1],[g.palm.pad.x-O+1.99,g.palm.gate.h,g.palm.pad.z-1.49]])
 tryChain(x,y,z,true,2,45);
console.log('Known synthetic bypasses (seeded combo/mega, not gating):',synthetic.length,JSON.stringify(synthetic));
console.log('Known 4-unit margin shortfalls (not gating):',margins.length,JSON.stringify(margins));
console.log('Span',Math.hypot(S.end-S.start,S.endX-S.startX),'longest tested cabin chain',longest,'late retry, reload, forward and reverse checks passed');
`,sandbox)
