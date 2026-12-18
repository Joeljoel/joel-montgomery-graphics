const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
for(const [roofRoute,plazaRoute] of [[true,false],[false,true],[false,false]]){
saves.clear();
vm.runInNewContext(['progress','slide-park','arrival','lands','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function play(){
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
assert(demo.active&&demo.land&&player.z===237);
const d=demo;
function reloadAt(name){
  d.parkSave.save();
  const copy=createLands(),spawn={vy:0};
  copy.parkSave.load();copy.reset(spawn,true);
  assert.equal(copy.parkSave.label,name);
  assert.equal(copy.count,d.count);
  assert.equal(copy.tokens.filter(c=>c.taken).length,d.tokens.filter(c=>c.taken).length);
  assert(!copy.carrying&&!copy.ride&&!copy.launch);
  assert(copy.platforms.some(b=>copy.aboard(spawn,b)),name);
  return copy;
}
const lowerPool=d.baths[0],upperPool={...lowerPool,h:12,surface:15};
for(const pools of [[lowerPool,upperPool],[upperPool,lowerPool]]){
  assert.equal(waterAt(pools,{...lowerPool,y:3}),lowerPool);
  assert.equal(waterAt(pools,{...lowerPool,y:21}),upperPool);
  assert.equal(waterAt(pools,{...lowerPool,y:0}),null);
}
assert.equal(d.waterAt({x:-122,z:0,y:6}),d.wing.river);
assert.equal(d.waterAt({x:-165,z:12,y:7}),null);
const cues=[];globalThis.joelAudio={play:name=>cues.push(name)};
assert(!d.arrival);
function hopStep(z){
  press('KeyW');press('Space');until(()=>p.z<z);keys.clear();until(()=>!airborne);ticks(36);
}
walk('z',223);assert(!d.arrival&&!cues.includes('welcome'));
walk('z',220);hopStep(216);walk('z',212);hopStep(208);
walk('z',202);spin();walk('z',195);walk('x',-56);jump(-49,195);
walk('x',-37);walk('z',160);until(()=>flight==='float');ticks(60);
press('KeyW');ticks(30);press('Space');ticks(20);press('ControlLeft');until(()=>flight==='submerged');until(()=>p.z<153);keys.clear();ticks(180);
walk('z',146);hopStep(142);walk('z',136);walk('x',-55.7);spin();walk('x',-80);walk('z',130);
press('KeyW');until(()=>p.z<125);press('Space');ticks(42);release('Space');press('Space');ticks(32);tap('ShiftLeft');until(()=>p.z<116);keys.clear();until(()=>!airborne);ticks(60);
walk('z',112);assert(!d.arrival,'no title before the plaza deck');walk('x',-64);walk('z',95);
assert.equal(p.y,0);assert(d.arrival>0&&d.banner==='splash');
assert.equal(cues.filter(c=>c==='welcome').length,1);
{
  // A reload, a respawn at the plaza and ordinary hub visits never repeat the title.
  const again=reloadAt('Basin Plaza');again.parkSave.load();
  again.arrival=0;again.advance({x:-64,y:0,z:95,vy:0,vx:0,vz:0},1/120,{});
  assert(!again.arrival,'no repeat after reload');
}
walk('x',-80);walk('z',60);ticks(30);walk('z',95);d.arrival=0;ticks(40);
assert(!d.arrival&&cues.filter(c=>c==='welcome').length===1,'no repeat on a hub return');
walk('x',-78);walk('z',26);walk('x',-80);walk('z',23);
hopStep(20);assert.equal(p.y,.88);
walk('z',17);hopStep(14);assert.equal(p.y,1.76);
walk('z',3);spin();assert(d.count>=2);reloadAt('Power Plaza');
d.spin(d.controls[0]);assert(!d.power&&d.notice);
function use(){tap('KeyE');ticks(90)}
function hopTo(x,z){
  const dx=x-p.x,dz=z-p.z;
  angle=targetAngle=Math.atan2(-dx,-dz);
  press('KeyW');ticks(5);press('Space');
  until(()=>Math.hypot(p.x-x,p.z-z)<1.25);keys.clear();until(()=>!airborne);
  keys.clear();ticks(35);angle=targetAngle=0;
}
function carryBack(){
  if(Math.abs(p.x-d.battery.x)>1.5)walk('x',d.battery.x);
  use();assert.equal(d.carrying,'battery');
  assert(!reloadAt('Power Plaza').installed);
  walk('z',-12);until(()=>!airborne);assert.equal(p.y,0);
  walk('x',-74);walk('z',-11.35);use();assert(d.installed);
}
if(!roofRoute){
walk('x',-58);walk('z',-7.5);spin();
for(const b of [...d.district.crates,d.district.shelf]){
  hopTo(b.x,b.z);assert.equal(p.y,b.h);
}
carryBack();
}else{
walk('z',1);walk('x',-56);walk('z',9.9);walk('x',-42);assert.equal(p.y,2.4);
for(const b of d.district.roofs.slice(1)){
  jump(b.x,b.z,1.65);assert.equal(p.y,b.h);
}
jump(-37,-7,1.55);assert.equal(p.y,3.65);
use();assert.equal(d.carrying,'battery');use();assert.equal(d.battery.y,3.65);
carryBack();
}
use();assert.equal(d.carrying,'plug');
// v0.372: the plug seats at the end of a short lift-and-insert; power and the save wait for it.
walk('z',-7);walk('x',-84);walk('z',-9);tap('KeyE');ticks(4);assert(!d.connected&&d.transfer?.kind==='insert');until(()=>d.connected);assert.equal(reloadAt('Power Plaza').rope.length,41);
walk('z',-8);spin();assert(d.power);
if(roofRoute){console.log('Cabana ramp, rooftop jumps, shelf drop, walk back and breaker passed');return}
walk('x',-80);walk('z',5);jump(-80,12);walk('z',57);
walk('x',-111.5);walk('z',38);reloadAt('River steps');
walk('z',31);press('KeyW');until(()=>flight==='float');keys.clear();
for(const x of [-200,-218,-120,-113,-206]){
  const test=x===-120||x===-113?()=>p.x>x:()=>p.x<x;
  until(test);assert.equal(flight,'float');assert(!d.wing.beached);
}
angle=targetAngle=0;
press('KeyW');manualLook=1;until(()=>p.z< -1.5);press('Space');until(()=>p.z< -6);keys.clear();until(()=>!airborne);ticks(40);
assert(d.wing.beached);reloadAt("Spray Bay");walk('x',-208);
function spray(height){
  press('KeyW');until(()=>flight==='jet');keys.clear();
  until(()=>!airborne);ticks(30);assert.equal(p.y,height,JSON.stringify(p));
}
spray(13);walk('z',-20);walk('x',-228);spin();assert(d.catwalk);
walk('x',-216);spray(19);
walk('z',-34);press('KeyA');press('Space');until(()=>grip);
keys.clear();press('Space');press('KeyD');until(()=>p.x> -211);
keys.clear();until(()=>!airborne);ticks(32);assert.equal(p.y,22.5);
walk('x',-209);walk('z',-32);spin();assert(d.skyValve);spray(28.5);
reloadAt('Spray Bay balcony');
walk('z',-45);
for(const x of [-203,-215]){
  press('KeyA');until(()=>flight==='jet'||p.x<x+.32);keys.clear();until(()=>flight==='jet');
  until(()=>!airborne);ticks(40);assert.equal(p.y,x===-203?30.5:32.5,JSON.stringify(p));
}
walk('x',-224);walk('z',-53);
jump(-224,-56);jump(-224,-61);
walk('x',-211);jump(-205,-61);walk('x',-186);
walk('z',-46);walk('x',-185);slam();assert(d.water&&!d.wing.ride);
ticks(70);assert(d.fill>0&&!d.wing.returned);const full=reloadAt('Palm Plunge');assert.equal(full.fill,1);assert.equal(full.baths[0].surface,6.65);
press('KeyD');until(()=>d.wing.ride);keys.clear();
until(()=>d.wing.awaitingLanding);assert(!d.wing.returned);
until(()=>d.wing.returned);assert(d.tokens.filter(t=>t.id.startsWith('plunge-')).every(t=>t.taken));until(()=>flight==='float');ticks(90);
angle=targetAngle=0;assert.equal(d.fill,1);assert(reloadAt('Basin Plaza').entry.gates[1].broken);
until(()=>d.entry.gates[1].broken);walk('z',76);hopStep(72);
// Gate 2 now has its own ground-level trail. The old lift and Central Basin are not used.
walk('z',60);assert.match(d.objective(p)[0],/Gate 2 · Follow the trail to Filter Works/);assert.equal(d.objective(p)[1],d.entry.gates[1]);
walk('x',-57);walk('z',24);assert(d.entry.inTrail(p)&&p.y===0);assert.match(d.objective(p)[0],/Filter Works/);
walk('x',-20);walk('z',-40);assert.match(d.objective(p)[0],/Filter Works/);walk('z',-52);
walk('x',-62);ticks(40);
assert.equal(p.y,12,JSON.stringify(p));assert(!d.lower.up&&d.lower.h===0&&!d.staffOpen);
reloadAt('Pump Deck');
assert(!d.combined);
const f=d.works;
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
assert(d.circuit===3&&d.fuse&&f.door.broken&&!d.pressure&&!d.turn);
const relaySave=reloadAt('Pump Deck');assert(relaySave.fuse&&relaySave.works.door.broken);
walk('z',-88.5);walk('x',-117);walk('z',-63);walk('x',-110);
until(()=>Math.abs(f.angle%(Math.PI*2)-5.68)<.01);
jump(-110,-67);assert(d.aboard(p,f.rotor));
until(()=>f.rotor.z< -74.8);jump(-110,-79);assert(f.crossed);
jump(-105,-84);jump(-109,-89);slam();
assert(d.pressure&&d.wheelShot&&!d.combined);
tap('Space');assert(!d.wheelShot&&!airborne);
walk('x',-117);walk('z',-51);walk('x',-96);
// The staff bridge returns to the hub. Gate 3 has its own approach.
walk('x',-62.5);walk('z',-14);ticks(200);walk('x',-80);walk('z',5);jump(-80,12);walk('z',58);
walk('x',-56);walk('z',70);
walk('x',-32);walk('z',80);walk('x',d.sun.x);assert.equal(p.y,d.sun.floor);
walk('z',d.sun.z);assert(!d.combined);
until(()=>d.boarded&&d.sun.aligned(d.boarded));walk('x',d.sun.exit.x);
assert(d.combined&&d.aboard(p,d.sun.exit));
walk('z',55);assert(d.aboard(p,d.entry.overlook));
const hp=health;
press('KeyW');until(()=>flight==='float'||flight==='submerged');keys.clear();
until(()=>flight==='float');assert.equal(d.waterAt(p),d.entry.canopyPool);assert.equal(health,hp);
walk('z',45);press('KeyW');press('Space');until(()=>p.z<42);keys.clear();until(()=>!airborne);ticks(36);
assert(d.aboard(p,d.entry.courtDecks[0])&&d.court,JSON.stringify(p));
walk('z',40);walk('x',0);walk('z',46);walk('x',-15);
assert(d.aboard(p,d.entry.ledge));
walk('x',-32);assert.equal(p.y,0);walk('z',70);walk('x',-56);
assert.equal(health,hp);assert.match(d.objective(p)[0],/Gate 4/);
reloadAt('Basin Plaza');
// From the plaza use Gate 4, then the existing Skywalk circuit.
walk('z',90);walk('x',-35);walk('z',108);walk('x',-4);assert.equal(p.y,6);
press('KeyD');until(()=>d.transit);keys.clear();until(()=>!d.transit);
assert(d.aboard(p,d.sun.terrace));reloadAt('Upper boardwalk');
const sky=d.sky;
assert(d.steps[1].broken);
walk('x',-84);walk('z',-73);until(()=>p.y>=50);walk('x',-93);reloadAt('Skywalk');
walk('z',-75);walk('x',-97);
for(const b of sky.shades){
  jump(b.x,-75);
  assert(d.aboard(p,b),JSON.stringify([p,b]));
  walk('x',b.x); // Centre the next takeoff as in skywalk.cjs, independent of chain timing.
}
jump(-132,-75);assert(d.aboard(p,sky.bend));
walk('x',-140);walk('z',3);assert(d.canopy);reloadAt('Skywalk court');
walk('x',-168);walk('z',0);
press('Space');ticks(18);press('ControlLeft');until(()=>slide>0);
until(()=>p.z<=-24);assert(p.vz< -12);keys.clear();ticks(85);
assert(d.downhill&&d.aboard(p,sky.runout));reloadAt('Dash course');
function crossGap(edge,b){
  walk('z',edge+1.6);press('KeyW');until(()=>p.z<edge+.35);
  press('Space');ticks(39);release('Space');press('Space');ticks(35);release('Space');
  tap('ShiftLeft');ticks(22);tap('Space');
  until(()=>p.z<b.z+1.6);keys.clear();until(()=>!airborne);ticks(40);assert(d.aboard(p,b),JSON.stringify(p));
}
crossGap(-36,sky.pads[0]);crossGap(-50,sky.pads[1]);crossGap(-65,sky.pads[2]);
crossGap(-81,sky.turn);assert(d.skyDone&&d.steps[1].broken);reloadAt('East overlook');
walk('z',-96);walk('x',-80);walk('z',-76);until(()=>!airborne);ticks(45);
assert(d.aboard(p,d.sun.terrace));reloadAt('Upper boardwalk');
walk('z',-76);walk('x',-87);walk('z',-81);until(()=>!airborne);assert(d.aboard(p,d.steps[0]));
spin();assert(d.ferryFlow&&!d.ready());until(()=>d.steps[1].x< -82.9);jump(-82,-85,2.6);
// Arrival time varies with the wheel. Wait on the ferry itself, even if Joelbot landed left of centre.
assert(d.aboard(p,d.steps[1]));until(()=>d.steps[1].x> -77);assert(d.aboard(p,d.steps[1]));
jump(-72,-86);assert(d.aboard(p,d.steps[2]));reloadAt('Aqueduct');
spin();until(()=>d.ready());jump(-66,-85);assert(d.aboard(p,d.steps[3]));until(()=>d.steps[3].z< -87.3);assert(d.aboard(p,d.steps[3]));jump(-64.5,-92);assert(d.aboard(p,d.exitLane.retry),JSON.stringify(p));
if(plazaRoute){
 walk('z',-98);walk('x',-80);tap('KeyF');until(()=>d.transit?.spill);
 until(()=>flight==='float');ticks(100);assert(d.waterAt(p)===d.entry.wave);
 assert(!reloadAt('Basin Plaza').liftLock());
 angle=targetAngle=0;walk('x',-86);press('KeyD');press('Space');until(()=>p.x>-81);keys.clear();
 until(()=>!airborne);ticks(45);walk('x',d.finale.x);walk('z',d.finale.z);
 assert(d.aboard(p,d.finale));tap('KeyF');until(()=>d.transit?.finale);
 until(()=>!d.transit);until(()=>!airborne);assert(d.aboard(p,d.lift));
}else{
walk('z',-92);walk('x',-64.6);
press('KeyD');press('Space');until(()=>grip);assert(grip.b===d.exitLane.kickWall);
keys.clear();press('KeyA');press('Space');until(()=>p.x< -67);
keys.clear();until(()=>!airborne);ticks(35);assert(d.aboard(p),JSON.stringify(p));
spin();until(()=>p.y>51.9);until(()=>!airborne);assert(d.aboard(p));
}
press('Space');press('KeyW');until(()=>p.z> -89.4);keys.clear();until(()=>d.ride);
reloadAt('Summit');
let left=false,right=false;
while(d.ride){
 const u=d.ride;const old=p.face;
 ticks(1);
 const diff=Math.atan2(Math.sin(p.face-old),Math.cos(p.face-old));
 if(u>.04&&u<.41){if(diff>.001)left=true;if(diff<-.001)right=true}
 if(u>.025&&d.ride)assert(Math.cos(angle-p.face)<-.9,'camera '+u);
}
assert(left&&right);until(()=>d.across);assert(p.z< -120);ticks(90);
assert(d.arrival>0&&d.banner==='canyon');
assert.equal(cues.filter(c=>c==='frontier').length,1);
angle=targetAngle=0;walk('x',-84);walk('z',-128);spin();assert(d.opened);assert(reloadAt("Canyon Passage").across);
walk('x',-80);walk('z',-110);assert(!d.across);assert(reloadAt('Summit').opened);const net=d.track[30];
Object.assign(p,{x:net.x,y:net.y+3.2,z:net.z,vy:-12});
d.constrain(p,p.z,1/120);
assert(!d.ride&&p.y>=net.y+3.45&&p.vy===0);
d.clear();reset('park');assert.equal(p.z,237);assert.equal(reloadAt('Ticket gates').count,0);walk('z',224);assert(!d.arrival&&cues.filter(c=>c==='welcome').length===1,'no title at the ticket gate on a restart');
{const keep={...p};Object.assign(p,{x:-64,y:0,z:95,vx:0,vz:0,vy:0});ticks(3);
assert(cues.filter(c=>c==='welcome').length===2&&d.arrival>0&&d.banner==='splash','a fresh start shows the title on the plaza');
d.arrival=0;Object.assign(p,keep);ticks(3);}
d.spin(d.controls[3]);assert(d.notice&&d.controls[3].reject&&!d.fuse);
ticks(120);assert(!d.controls[3].reject&&d.angle===0);
for(const [i,b] of d.baths.entries()){
  reset('park');Object.assign(p,{x:-96,z:b.z,y:b.surface+1,vy:-4});
  airborne=true;
  until(()=>flight==='float');ticks(100);
  assert(Math.abs(p.y-b.surface+.58)<.1);
  press('KeyD');ticks(18);tap('ShiftLeft');ticks(25);keys.clear();
  assert(p.x> -95&&flight==='float',JSON.stringify([i,p,flight]));
  tap('ControlLeft');until(()=>flight==='submerged');ticks(32);
  assert(p.y<b.surface-1&&p.y>b.h);
  tap('Space');until(()=>flight==='rebound');
  assert(p.vy>0);
}
for(const start of [.65,.7,.72,null]){
  const ride=createLands(),token=ride.coins.find(c=>c.high);
  ride.ride=.61;
  let frames=0,pressed=false;
  while(ride.ride&&ride.ride<.95){
    if(start&&!pressed&&ride.ride>=start){ride.jumpGap();pressed=true}
    ride.rideStep(p,1/120,0);
    if(ride.hop)frames++;
  }
  assert.equal(token.taken,!!start);
  if(start)assert(frames>95&&frames<106);
}
const realStore=localStorage;
realStore.setItem('joelbot.splash.v1','{bad');
const clean=createLands();clean.parkSave.load();assert.equal(clean.parkSave.label,'Ticket gates');
realStore.getItem=()=>{throw Error('unavailable')};
const privatePark=createLands();privatePark.parkSave.load();
assert.match(privatePark.parkSave.label,/Session only/);
const blocked={x:-80,z:2,y:0,vy:0};privatePark.parkSave.tick(blocked,1);
privatePark.reset(blocked,true);assert.equal(blocked.z,4);
console.log('Full park, bends, canyon and return passed');
}
play();
`,{...sandbox,localStorage:{...localStorage},roofRoute,plazaRoute});
}
