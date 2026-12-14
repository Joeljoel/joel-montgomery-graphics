// v0.58: Canopy Court, the first playable loop 3. Real inputs except placed starts. The hub lift is dead
// until Filter Works is restored, then rides to the bridge over the plaza; the bridge, tower stairs,
// shade deck, timber bridges and landforms carry Joelbot to the creek sluice; the sluice fills the
// basin and lifts its floats; primed Pump 2 raises the hub gap; the return gate opens a boardwalk to
// a one-way overlook drop into the plaza. Plus reloads, old saves, no early way in, and recovery.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight,demo.level]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,C=g.canopy,key='joelbot.greybox-v2.splash.v1';
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function goTo(x,z,tol=.5,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
function hop(x,z){const dx=O+x-p.x,dz=z-p.z;head(dx,dz);press('KeyW');press('Space');ticks(30);release('Space');press('Space');until(()=>Math.hypot(O+x-p.x,z-p.z)<1.2||!airborne&&Math.hypot(O+x-p.x,z-p.z)<1.6,240);keys.clear();until(()=>!airborne,300);ticks(20)}
function spin(){tap('KeyF');ticks(50)}
const log=[];
const pumped=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63}});
const restored=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}});
function load(raw){saves.set(key,raw);g.parkSave.load();reset('greybox')}
// 1. Before Filter Works is restored the hub lift is dead.
load(pumped);assert(!g.works.online);
at(12,8,46);ticks(600);assert(C.lift.h===8&&Math.abs(p.y-8)<.01,'lift dead without power');
assert.match(g.objective(p)[0],/No power · Restore Filter Works/);
log.push('hub lift dead until Filter Works is restored');
// 2. Powered: ride up, cross the bridge over the plaza, down the tower stairs to the shade deck.
load(restored);assert(g.works.online);
at(12,8,40);assert.match(g.objective(p)[0],/Hub lift powered/);goTo(12,46,.4);
until(()=>C.lift.h===36,900);assert(Math.abs(p.y-36)<.01,'rode the lift up');
for(const [x,z] of [[12,42.6],[24,20.2],[36,-2],[48,-21],[60.3,-39.2],[62,-44],[62,-50],[62,-66],[62,-76]])goTo(x,z,.5);
assert(g.aboard(p,C.deck)&&p.y===10&&g.parkSave.stop==='canopy','shade deck checkpoint '+JSON.stringify(p));
log.push('lift ride, bridge over the plaza, tower stairs to the shade deck (checkpoint)');
// 3. Pump 2 is dry until primed.
at(137,10,-74.6);head(0,-1);spin();assert(g.pumps===1);assert.match(g.message,/Pump 2 dry/);
// 4. Bridges and landforms to the sluice deck; spin the sluice; the basin fills and the floats rise.
at(62,10,-76);for(const [x,z] of [[76,-76],[87,-76],[90,-80],[93,-93.5],[102.5,-93.5],[108,-94.5]])goTo(x,z,.5);
assert(g.aboard(p,C.sluiceDeck),'sluice deck '+JSON.stringify(p));
goTo(110,-94.5,.4);assert.match(g.objective(p)[0],/Spin · Open the creek sluice/);spin();assert(C.open,'sluice open');
assert(C.floats.every(f=>f.h<4),'floats still low');
ticks(120*7);assert(C.fill===1&&C.floats.every(f=>f.h>9.2),'basin full, floats up '+C.basin.surface);
assert(JSON.parse(saves.get(key)).canopy.open===true);
log.push('sluice spun open: basin fills, floats rise ('+C.floats[0].h.toFixed(2)+')');
// 5. Across the floats to the pump island; Pump 2 runs; the hub gap starts rising.
goTo(102.5,-93.5,.5);goTo(98,-93.5,.5);goTo(97,-80,.5);goTo(101.4,-76,.4);
for(const f of C.floats)hop(f.x-O,-76);
hop(131,-76);assert(g.aboard(p,C.island),'pump island '+JSON.stringify(p));
goTo(137,-74.6,.4);head(0,-1);spin();
assert.equal(g.pumps,2);assert(C.returnGate.broken,'return gate open');
log.push('floats to the island, primed Pump 2 on, return gate open');
// 6. The return: back over the floats, the shade deck, the boardwalk and the overlook drop.
for(const f of [...C.floats].reverse())hop(f.x-O,-76);hop(98,-76);
for(const [x,z] of [[76,-76],[62,-76],[51,-76],[45,-76],[45,-50],[45,-26],[42,-18.5]])goTo(x,z,.5);
assert(Math.abs(p.y-14)<.01&&g.aboard(p,C.overlook),'overlook '+JSON.stringify(p));
head(-1,0);press('KeyW');until(()=>!airborne&&p.y===8,400);keys.clear();ticks(30);
assert(g.inPlaza(p)&&p.y===8&&health===3&&g.parkSave.stop==='hub','dropped into the plaza '+JSON.stringify(p));
// The plaza side can't climb back up the overlook.
for(let i=0;i<3;i++){const a=i*.4-.4;angle=targetAngle=Math.PI/2+a;press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne,600);
  assert(p.y<9,'plaza chain onto the overlook '+JSON.stringify(p));at(36.5,8,-15)}
log.push('return gate, boardwalk, overlook drop to the plaza (one-way)');
// 7. Pump 2's payoff: the hub gap rises to 7.9 and the floats there line up.
until(()=>g.level===7.9,120*20);assert(g.floats.every(f=>f.h>=7.99),'hub floats up');
log.push('hub gap at '+g.level+', floats at '+g.floats[0].h.toFixed(2));
// 8. Reloads, checkpoints and old saves.
{
  const c=createGreybox();c.parkSave.load();assert(c.pumps===2&&c.canopy.open&&c.canopy.fill===1&&c.canopy.returnGate.broken);
  saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));
  const d=createGreybox();d.parkSave.load();assert.equal(d.parkSave.stop,'canopy');
  const q={};d.reset(q,true);assert(Math.abs(q.x-d.origin-62)<.01&&q.y===10,'canopy spawn on the shade deck');
  saves.set(key,JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63}}));
  const e=createGreybox();e.parkSave.load();assert.equal(e.parkSave.stop,'hub','canopy save without power falls back to the plaza');
  saves.set(key,JSON.stringify({stop:'hub',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));
  const f=createGreybox();f.parkSave.load();assert(f.canopy.open&&f.canopy.fill===1&&f.canopy.returnGate.broken,'old Pump 2 saves have Canopy done');
  saves.set(key,JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}}));
  const h=createGreybox();h.parkSave.load();assert(h.canopy.open&&h.canopy.fill===1&&h.pumps===1&&!h.canopy.returnGate.broken,'sluice opened, pump not yet');
}
log.push('reloads: canopy checkpoint spawns on the deck; old Pump 2 saves count Canopy done; unpowered canopy saves fall back');
// 9. The plaza test valve is gone; nothing on the plaza runs Pump 2.
load(restored);assert(g.valves.length===2&&g.valves[1].x-O>100);
at(-16,8,-15);head(0,-1);spin();tap('KeyE');ticks(5);assert.equal(g.pumps,1);
// No early way in: before power, plaza chains at the lift don't reach the bridge.
load(pumped);for(const [dx,dz] of [[0,-1],[1,-1],[-1,-1]]){at(12,8,46);head(dx,dz);press('KeyW');tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne,600);assert(p.y<9,'reached the bridge early '+JSON.stringify(p))}
log.push('plaza test valve gone; no early way onto the lift bridge');
// 10. Recovery: a fall into the unprimed basin climbs out by the ladder; shallow water is a safe floor.
load(restored);at(110,3,-70);ticks(30);assert(p.y<4,'in the basin');
at(103.6,2.05,-70);head(-1,0);press('KeyW');until(()=>p.y>=9.79&&!airborne,600);ticks(40);keys.clear();
assert(p.y>=9.79,'ladder out of the basin '+JSON.stringify(p));
at(80,6.5,-90);ticks(60);assert(p.y===6&&health===3,'shallow water floor');
log.push('basin ladder out, shallow water floor');
console.log('Canopy Court passed: '+log.join('; '));
`,sandbox);
