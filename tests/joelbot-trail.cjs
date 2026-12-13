const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:''},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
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

// 1. Before Palm Plunge the mouth is a solid shutter, and its door frame cannot be walked round.
setup({returned:false});
assert(!e.gates[1].broken&&e.open[1]===0);
from(-57,70);press('KeyW');ticks(700);keys.clear();assert(p.z>50.1&&!e.inTrail(p),'shutter '+p.z);
for(const x of [-70,-66,-62.5,-51.5,-47]){
  from(x,49.4);thrash(['KeyD'],240);assert(!e.inTrail(p)&&!(p.x>-62&&p.x<-52&&p.z<50),JSON.stringify([x,p]));
  from(x,49.4);thrash(['KeyW','KeyD'],240);assert(!e.inTrail(p)&&!(p.x>-62&&p.x<-52&&p.z<50),JSON.stringify([x,p]));
  from(x,49.4);thrash(['KeyA'],240);assert(!(p.x>-62&&p.x<-52&&p.z<50),JSON.stringify([x,p]));
}
assert.match(d.objective(p)[0],/Gate 1/);

// 2. After Palm Plunge a fresh player walks straight to the relay court. No lift, no Central Basin.
setup();
assert(e.gates[1].broken&&!d.entry.staff.broken&&!e.flap.broken);
from(-57,70);
walk('z',24);assert(e.inTrail(p)&&p.y===0);
assert.match(d.objective(p)[0],/Follow the trail to Filter Works/);
walk('x',-20);walk('z',-52);walk('x',-62);ticks(40);
assert.equal(p.y,12,JSON.stringify(p));
assert(d.aboard(p,d.platforms.find(b=>b.name==='Relay court')));
assert(!d.lower.up&&d.lower.h===0&&!d.staffOpen&&d.lower.h===0);
assert.equal(d.parkSave.label,'Pump Deck');
// Walking back down the ramp, sprinting, keeps the player grounded on the trail.
press('ShiftLeft');walk('x',-24);keys.clear();ticks(60);assert.equal(p.y,0);assert(e.inTrail(p));

// 3. The lanes are walled in. Dash, jump and spin into every wall and the player never leaves.
for(const [x,z,k] of [[-57,36,['KeyA']],[-57,36,['KeyD']],[-40,24,['KeyW']],[-40,24,['KeyS']],[-20,-10,['KeyA']],[-20,-10,['KeyD']],[-20,-30,['KeyW','KeyD']],[-20,50,['KeyA']],[-36,-52,['KeyW']],[-36,-52,['KeyS']]]){
  from(x,z,x===-36?2.57:0);thrash(k,240);
  assert(e.inTrail(p),JSON.stringify([x,z,k,p]));
}
// A rebounding fall from the top of the ramp lands back on the ramp, not on the wrong side of a wall.
from(-56,-52,12);airborne=true;p.vy=9;press('KeyD');ticks(240);keys.clear();ticks(60);
assert(e.inTrail(p)&&p.y>=0,JSON.stringify(p));

// 4. The staff lane stays shut until both repairs, whichever repair comes last.
setup();
from(-20,27);press('KeyS');ticks(600);keys.clear();assert(p.z<32.3,'staff gate '+p.z);
assert(!e.flap.broken);
for(const order of ['fuse','pressure']){
  setup({fuse:order==='pressure',pressure:order==='fuse'});
  assert(!d.entry.staff.broken&&e.open[2]===0,order);
  from(-20,27);press('KeyS');ticks(400);keys.clear();assert(p.z<32.3,order+' still shut');
  if(order==='fuse'){d.fuse=true;d.circuit=3}else d.pressure=true;
  d.works.finish();
  assert(d.message.includes('staff exit'),d.message);
  ticks(150);
  assert(d.entry.staff.broken&&e.open[2]===1&&d.entry.open[1]===1,order);
  d.wheelShot=d.notice=0;from(-20,27);
  assert.match(d.objective(p)[0],/Staff exit/);
}

// 5. Gate 3's open state and the staff exit survive a reload and an old-style save.
const first=reloaded().copy;
assert(first.fuse&&first.pressure&&first.entry.staff.broken&&first.entry.open[2]===1&&first.entry.gates[2].broken);
localStorage.setItem('joelbot.splash.v1',JSON.stringify({stop:'wheel',flags:['installed','connected','power','water','fuse','pressure'],circuit:3,returned:true,seen:['splash','spray'],taken:[]}));
const old=createLands();old.parkSave.load();
assert.equal(old.parkSave.label,'Pump Deck');
assert(old.entry.staff.broken&&old.entry.open[2]===1&&old.entry.gates[1].broken);
const early={x:0,z:0,y:0,vy:0};old.reset(early,true);assert(old.platforms.some(b=>old.aboard(early,b)));
localStorage.setItem('joelbot.splash.v1',JSON.stringify({stop:'hill4',flags:['installed','connected','power','water'],circuit:0,returned:true,seen:['splash'],taken:[]}));
const mid=createLands();mid.parkSave.load();
assert.equal(mid.parkSave.label,'Basin Plaza');assert(mid.entry.gates[1].broken&&!mid.entry.staff.broken&&mid.entry.open[2]===0);

// 6. Staff exit: from the lane into the east wall, landing between Gates 3 and 4.
setup({fuse:true,pressure:true});
from(-62,-52,12);
walk('x',-20);walk('z',24);walk('z',80);
assert.match(d.objective(p)[0],/Staff exit/);
walk('x',-42.5);
assert.equal(e.flap.broken,true);
walk('x',-48.5);ticks(30);
assert(p.y===0&&p.z>=75&&p.z<=85&&!e.inTrail(p),JSON.stringify(p));
assert(d.notice>0&&d.message==='Staff exit · Gate 3 open',d.message);
// It is not Palm Plunge's landing, and Gate 3 is right beside it.
const wave=e.wave;
assert(Math.hypot(p.x-wave.x,p.z-wave.z)>35);
assert(Math.abs(e.gates[2].z-p.z)<15);
// One way only. Walking, jumping, dashing or spinning from the plaza cannot get back in.
assert.equal(e.flap.broken,false);
for(const k of [['KeyD'],['KeyD','KeyW'],['KeyD','KeyS']]){
  from(-48,80);thrash(k,300);assert(p.x<-44.4&&!e.inTrail(p),JSON.stringify([k,p]));
}
from(-48,80);airborne=true;p.vy=14;press('KeyD');tap('ShiftLeft');ticks(200);keys.clear();assert(p.x<-44.4&&!e.inTrail(p),JSON.stringify(p));

// 7. Gate 2 cannot be entered from the plaza even by someone who can leave through it.
setup({returned:false});
from(-57,24);walk('z',60);assert(p.z>50.2&&!e.inTrail(p));
press('KeyW');ticks(500);keys.clear();assert(p.z>50.1,'locked behind '+p.z);

// 8. A player who reaches the relay court by the old lift route can still walk home down the trail.
setup({returned:false});
from(-62,-52,12);walk('x',-20);walk('z',24);walk('x',-57);walk('z',60);
assert(p.z>50.2&&p.y===0&&!e.inTrail(p),JSON.stringify(p));

// 9. Falling or dropping off the relay court during all this still respawns somewhere safe.
setup();
from(-62,-52,12);ticks(60);d.parkSave.save();
Object.assign(p,{x:-90,z:-47,y:-9});reset('park');
assert(d.platforms.some(b=>d.aboard(p,b)),JSON.stringify(p));
console.log('Gate 2 trail, staff exit, locks, reverse blocking, saves and respawn passed');
`,sandbox);
