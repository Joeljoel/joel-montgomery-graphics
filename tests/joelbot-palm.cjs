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
change('greybox');assert(demo===g&&g.pumps===0&&g.level===0);
const original=saves.get('joelbot.splash.v1');
// Arrive by keys and save the plaza.
press('KeyW');ticks(960);keys.clear();ticks(45);assert.equal(g.parkSave.stop,'hub');
if(g.opening?.playing){press('Space');release('Space');ticks(90)}
assert(!g.opening,'control returned before route checks');
assert.match(g.objective(p)[0],/Protect the guests/);
for(let i=0;i<40&&g.evac.pending;i++){
  press('KeyF');ticks(30);release('KeyF');ticks(24);
}
assert.equal(g.evac.mask,63);ticks(480);
assert.match(g.objective(p)[0],/Pump 1 is west at Palm River/);
// Wrong order, all by keys: pump 2 refused, Filter Works shut, slide pad caged.
// v0.58: pump 2 lives in Canopy Court (the plaza test valve is gone); it still refuses before pump 1.
at(g.valves[1].x-O,g.valves[1].y,g.valves[1].z+1.4);tap('KeyE');ticks(2);assert(g.pumps===0&&g.reject>0);assert.match(g.objective(p)[0],/Pump 1 at Palm River first/);
at(42,8,25);press('KeyD');ticks(240);keys.clear();ticks(5);assert(p.x-O<46.4&&!g.works.shutter.broken,'dry shutter '+JSON.stringify(p)); // v0.72 south-corridor mouth
at(g.palm.pad.x-O,g.palm.pad.h,g.palm.pad.z-6);press('KeyS');ticks(240);keys.clear();ticks(5);assert(p.z<g.palm.pad.z-1.5&&!g.sliding&&g.palm.gate.broken!==true,'dry gate '+JSON.stringify(p));
log.push('wrong order: test pump 2 refused, Filter Works shut, dry slide caged');
// True launch route by keys: plaza → west mouth → under the flume → across the level terrace → Palm River.
at(-26,8,1);let under=null;
{const key='KeyA';press(key);until(()=>{if(Math.abs(p.x-O+55)<.4)under={y:p.y,tube:g.flume.samples.under.find(s=>s[2]>=0)};return p.x-O< -69},2400);release(key);ticks(30);}
assert(under&&under.y===8&&under.tube[1]-g.flume.radius-(under.y+1.12)>3,'underpass '+JSON.stringify(under));
walk('z',-24);assert(p.y===8&&g.aboard(p,g.palm.deck),'deck '+JSON.stringify(p));
ticks(5);assert.equal(g.parkSave.stop,'palm');assert.match(g.objective(p)[0],/Follow the trail/);
walk('x',O-64);walk('z',-30.6);tap('KeyF');ticks(100);assert.equal(g.pumps,0);
at(g.valves[0].x-O,g.valves[0].y,g.valves[0].z-1);tap('KeyF');ticks(100);assert.equal(g.pumps,0);
g.connected=true;g.restoreCable();assert(!g.pump(1));g.cell.installed=true;ticks(10);
tap('KeyF');until(()=>g.pumps===1,120);assert.equal(g.pumps,1);
// The pump feeds the gap, but the turbine waits for stage-one water.
assert(g.palm.clear.active&&!g.palm.gate.broken&&!g.staff.stairGate.broken,'v0.412: a fresh Pump 1 keeps the gates solid while they ease open');assert(g.level<g.levels[1]-.5&&!g.turbineOn&&!g.works.shutter.broken);until(()=>g.palm.gate.broken===true&&g.staff.stairGate.broken===true,400);
log.push('route by keys: west mouth, under the flume ('+(under.tube[1]-g.flume.radius-under.y-1.12).toFixed(1)+' headroom), terrace, then scripted upper start and spin');
// Reload at Palm River keeps the pump and the open slide, separately from the original save.
{const c=createGreybox();c.parkSave.load();assert(c.parkSave.stop==='overlook'&&c.pumps===1&&c.palm.gate.broken===true&&c.turbineOn&&c.works.shutter.broken===true);}
assert.equal(saves.get('joelbot.splash.v1'),original);
// Ride the return slide by walking onto its pad.
walk('x',g.palm.pad.x);press('KeyS');until(()=>g.sliding,600);keys.clear();
let rode=0,peak=0;const startedAt=g.sliding.s;
{const c=createGreybox();c.parkSave.load();c.reset({},true);assert(c.parkSave.stop==='overlook'&&!c.sliding);} // reload mid-ride returns to Palm River
until(()=>{if(g.sliding){rode++;peak=Math.max(peak,p.y);assert(!demo.ride&&demo.transit.arrived&&Math.hypot(cx-p.x,cz-p.z)<.01,'camera follows rider')}return !g.sliding&&flight==='float'},2000);
assert(rode>500&&g.waterAt(p)===g.runout&&flight==='float','runout '+JSON.stringify([p,flight,rode]));
log.push('slide: '+(rode/120).toFixed(1)+' s ride into the runout pool');
until(()=>g.turbineOn);assert.match(g.objective(p)[0],/Gap filled to mark|Hop out|Wade up the shallows/);
// Hop out north onto the plaza.
angle=targetAngle=0;press('KeyW');until(()=>{if((flight==='float'||g.waterAt(p)===g.runout)&&!airborne)tap('Space');return p.y===8&&!airborne&&flight!=='float'},900);keys.clear();ticks(30);
assert(g.parkSave.stop==='hub'&&!g.waterAt(p)&&g.inPlaza(p),'hop out '+JSON.stringify(p));log.push('runout: hop out onto the plaza saves the hub');
// The turbine has opened Filter Works; walk in by keys to the hall.
until(()=>!g.notice);assert(g.works.shutter.broken===true);assert.match(g.objective(p)[0],/Filter Works open/);
at(44,8,25);walk('x',g.origin+59);at(59,8,g.works.hall.z);walk('x',g.works.hall.x);/* v0.87: real walk to the L bend, placed at the turn (works-corridor walks the whole L) */assert(g.aboard(p,g.works.hall)&&p.y===8);assert.match(g.objective(p)[0],/Filter Works · 3/);
log.push('turbine at stage one opens only the Filter Works entrance');
// Falls on the Palm River route return to the last checkpoint.
at(-66,8,-20);ticks(5);assert.equal(g.parkSave.stop,'palm');
// The old hole is paved. Walk it, then simulate a fall outside the park.
at(-60,8,-1);walk('z',-14);assert(g.aboard(p,g.palm.court.floor));
at(-66,-12,-20);until(()=>p.y===8&&!airborne&&Math.abs(p.z+24)<.5,1200);keys.clear();
assert(g.aboard(p,g.palm.deck),'fall reset '+JSON.stringify(p));log.push('fall from the path: back to Palm River');
// Pump 2 (Canopy Court since v0.58) runs after pump 1 once its basin is primed (greybox-canopy.cjs plays that).
g.canopy.open=true;g.canopy.fill=1;at(g.valves[1].x-O,g.valves[1].y,g.valves[1].z+1.4);tap('KeyE');ticks(2);assert.equal(g.pumps,2);
// Erase the greybox only: everything closes again; original save untouched.
pauseGame();{const b=document.querySelector('#reset');b.onclick({currentTarget:b});b.onclick({currentTarget:b});}
assert(g.pumps===0&&g.level===0&&g.palm.gate.broken!==true&&g.works.shutter.broken!==true&&!g.turbineOn&&p.z===86);
assert.equal(saves.get('joelbot.splash.v1'),original);
// Original maps still switch in and back.
change('park');assert(demo!==g&&!g.active);change('');change('greybox');assert(demo===g&&g.pumps===0);
log.push('erase resets only the greybox; original maps switch cleanly');
console.log('Palm River slice passed: '+log.join('; '));
`,sandbox);
