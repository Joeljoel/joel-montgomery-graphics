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
const d=demo,e=d.entry;let stepCount=0;const stepOrig=step;step=dt=>{stepCount++;return stepOrig(dt)};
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
function jump(x,z,brake=1.85){
 const dx=x-p.x,dz=z-p.z;
 angle=targetAngle=Math.atan2(-dx,-dz);
 press('KeyW');press('Space');ticks(39);release('Space');press('Space');
 until(()=>Math.hypot(p.x-x,p.z-z)<brake);keys.clear();
 until(()=>!airborne&&flight!=='submerged');ticks(33);angle=targetAngle=0;
}
const log=[];
// 1. Gate 3 stays shut until both Filter Works repairs are done.
setup();
assert(!e.gates[2].broken);
from(-56,70);press('KeyD');ticks(300);keys.clear();thrash(['KeyD']);from(-52,66);thrash(['KeyD','KeyW']);from(-52,74);thrash(['KeyD','KeyS']);
assert(!(p.x> -47.05&&p.z>63&&p.z<77)&&!e.inTrail(p),'gate 3 shut '+JSON.stringify(p));

// 2. It opens with the repairs. Walk the dog-leg by keys into the trail top.
setup({fuse:true,pressure:true});
assert(e.gates[2].broken);
from(-56,70);assert.match(d.objective(p)[0],/Gate 3 · Sun Wheel and Canopy Court/);
walk('x',-18);assert.match(d.objective(p)[0],/Gate 3 · Sun Wheel/);
for(const [a,v] of [['z',50],['x',-36],['z',36],['x',-20],['z',20]])walk(a,v);
assert(e.inTrail(p)&&p.z<25&&p.y===0,'dog-leg reaches the trail '+JSON.stringify(p));
assert.match(d.objective(p)[0],/Follow the trail to Sun Wheel/);
// The shoulders cannot be jumped to cut the dog-leg.
from(-30,66);thrash(['KeyW']);assert(p.z>59.9,'shoulder 1 '+JSON.stringify(p));
from(-16,51);thrash(['KeyW']);assert(p.z>45.9&&p.y<8.9,'shoulder 2 '+JSON.stringify(p));
log.push('gate 3 lock, dog-leg, shoulders');

// 3. Trail to the relay court, then board and leave Sun Wheel with no button.
from(-20,25);walk('z',-52);walk('x',-62);assert.equal(p.y,12);
walk('x',-78.5);walk('z',-60.6);assert(!d.combined);
until(()=>d.boarded&&p.y>=22.6);walk('x',-63);assert(d.combined&&d.aboard(p,d.sun.exit));
log.push('wheel boarded and left at the landing');

// 4. The overlook is the only way down. Jump into the pool; no damage.
const hp=health;
walk('x',-55);assert(d.aboard(p,e.overlook));assert.match(d.objective(p)[0],/Jump into Canopy Court/);
press('KeyD');until(()=>flight==='float'||flight==='submerged');keys.clear();
until(()=>flight==='float');assert.equal(d.waterAt(p),e.canopyPool);assert.equal(health,hp);
assert.match(d.objective(p)[0],/Canopy Court · Climb onto the decks/);
// Swim to the first deck and climb out with an ordinary jump.
walk('x',-45);walk('z',-66);angle=targetAngle=0;press('KeyW');press('Space');until(()=>p.z< -68.5);keys.clear();until(()=>!airborne);ticks(36);assert(d.aboard(p,e.courtDecks[0])&&p.y===7.6,JSON.stringify(p));
assert(d.court&&d.parkSave.label==='Canopy Court'&&d.notice);
{const {copy,spawn}=reloaded();assert(copy.court&&copy.parkSave.label==='Canopy Court'&&copy.aboard(spawn,copy.entry.courtDeck));}
log.push('overlook jump, swim out, checkpoint and reload');

// 5. Nothing in the court climbs back to the overlook, the aqueduct pier or the ridges.
from(-44,-71,7.6);thrash(['KeyA','KeyS']);thrash(['KeyA','KeyW']);assert(p.y<20,'overlook '+JSON.stringify(p));
from(-55,-85,7.5);ticks(30);thrash(['KeyA']);assert(p.x> -61&&p.y<20,'west wall '+JSON.stringify(p));
from(-30,-90,7.6);thrash(['KeyW']);thrash(['KeyS']);assert(p.z> -98.5&&p.y<14,'south wall '+JSON.stringify(p));
log.push('court bounds');

// 6. Cross the decks by keys and take the signed ledge drop onto the trail.
from(-44,-70,7.6);walk('x',-26);walk('z',-63);walk('z',-60);
assert.match(d.objective(p)[0],/Ledge drop/);
walk('x',-20);press('KeyS');until(()=>p.z> -55&&!airborne);keys.clear();ticks(30);
assert(p.y===0&&e.inTrail(p)&&health===hp,'ledge drop '+JSON.stringify(p));
assert.match(d.objective(p)[0],/Basin Plaza · Gate 3/);
// The drop cannot be climbed, from below or from the rise ramp.
from(-20,-52);thrash(['KeyW']);thrash(['KeyW','KeyA']);thrash(['KeyW','KeyD']);assert(p.y<7,'ledge reverse '+JSON.stringify(p));
from(-44,-52,6);thrash(['KeyW']);thrash(['KeyW','KeyD']);assert(p.z> -56.1&&p.y<19,'rise ridge '+JSON.stringify(p));
from(-56,-52,11.2);thrash(['KeyW']);thrash(['KeyW','KeyA']);assert(!(p.x> -60&&p.z< -56.1),'rise top ridge '+JSON.stringify(p));
log.push('ledge drop and reverse blocking');

// 7. Walk home by keys: trail, dog-leg, Gate 3, plaza. The plaza names the next step.
from(-20,-52);walk('z',36);walk('x',-36);walk('z',50);walk('x',-18);walk('z',70);walk('x',-56);
assert(p.y===0&&p.x< -50&&!e.inTrail(p),JSON.stringify(p));
assert.match(d.objective(p)[0],/Next · Aqueduct via the Sun Wheel terrace/);
log.push('return to the plaza');

// 8. A respawn from a fall in the court returns to the deck. Bad saves are refused.
d.parkSave.mark('court');Object.assign(p,{x:-30,z:-80,y:-20});reset('park');assert(d.aboard(p,e.courtDeck),JSON.stringify(p));
localStorage.setItem('joelbot.splash.v1',JSON.stringify({stop:'court',flags:['court'],circuit:0,returned:false,seen:[],taken:[]}));
{const copy=createLands();copy.parkSave.load();assert(!copy.court&&copy.parkSave.label!=='Canopy Court');}
log.push('respawn and save validation');
console.log('Gate 3 Canopy loop passed: '+log.join('; '));
`,sandbox);
