// v0.97 Sun Wheel intake: lazy-river water -> small pipe through the brown wall -> far-bank turbine -> Sun Wheel.
// Derived from the river surface only (no switch): dry is still; the cleared fill starts the flow once the surface passes
// the intake lip, the turbine follows, then the wheel. Reloads agree. Pumps and gates are untouched; nothing is a passage.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const p=player,g=greybox,O=g.origin,C=g.canopy,H=C.hydro,key='joelbot.greybox-v2.splash.v1',log=[];
const pumped=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}});
const cleared=JSON.stringify({stop:'canopy',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}});
function load(raw){saves.set(key,raw);g.parkSave.load();reset('greybox')}
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});airborne=false;ticks(3)}
const still=()=>H.q===0&&H.turbine.speed===0&&H.turbine.spin===0&&H.wheel.speed===0&&H.wheel.angle===0;
// Geometry: a small pipe (about a third of the culvert), intake in the river shelf, outlet over the far bank's pit.
assert(H.r*2<=C.culvert.r*2/2.5&&H.r*2>=C.culvert.r*2/4,'about a third of the culvert '+[H.r,C.culvert.r]);
assert(C.geom.channelAt(H.intake.x+1,H.z)&&H.outlet.x<33&&H.outlet.y>H.turbine.y+H.turbine.r,'intake in the river; outlet above the paddles');
assert(H.wheel.x<1&&Math.abs(H.wheel.yaw)>.35,'wheel runs southwest to northeast');
// 1. Dry (Filter Works restored, Canopy not cleared): nothing moves, however long we wait.
load(pumped);assert(!C.open&&g.pumps===1);ticks(120*12);assert(still(),'dry: still '+JSON.stringify([H.q,H.turbine,H.wheel]));
log.push('dry: no flow, turbine and wheel stationary over 12 s');
// 2. The real clear: guards down -> jam bursts -> river rises -> over the lip -> flow -> turbine -> wheel.
for(const e of C.guards){e.dead=true;e.onDefeat&&e.onDefeat()}
const T={};let t=0,maxQdry=0;
for(let i=0;i<120*30;i++){ticks(1);t+=1/120;const s=C.river.surface;
  if(s<=H.lip)maxQdry=Math.max(maxQdry,H.q,H.turbine.speed,H.wheel.speed);
  if(T.fill===undefined&&C.fill>0)T.fill=t;if(T.lip===undefined&&s>H.lip)T.lip=t;if(T.flow===undefined&&H.q>0)T.flow=t;
  if(T.turb===undefined&&H.turbine.speed>.8)T.turb=t;if(T.wheel===undefined&&H.wheel.speed>.02)T.wheel=t;if(T.full===undefined&&C.fill===1)T.full=t;
  if(T.turb===undefined)assert(H.wheel.angle===0&&H.wheel.speed===0,'wheel still until the turbine drives it');assert(g.pumps===1,'pumps untouched')}
assert(C.open&&maxQdry===0,'nothing moves while the river is below the lip');
assert(T.fill<T.lip&&T.lip<=T.flow+1e-9&&T.flow<T.turb&&T.turb<T.wheel,'order fill < lip <= flow < turbine < wheel '+JSON.stringify(T));
assert(T.wheel-T.flow>1,'a legible delay from water to wheel '+(T.wheel-T.flow).toFixed(2));
assert(H.q===1&&H.turbine.speed>.95&&H.wheel.speed>.9,'running when full '+[H.q,H.turbine.speed,H.wheel.speed]);
log.push('clear: fill '+T.fill.toFixed(2)+'s, over lip '+T.lip.toFixed(2)+'s, flow '+T.flow.toFixed(2)+'s, turbine '+T.turb.toFixed(2)+'s, wheel '+T.wheel.toFixed(2)+'s, full '+T.full.toFixed(2)+'s');
// 3. Persist and reload: the cleared save restarts the same chain from the full river; a dry save stays still.
const saved=saves.get(key);assert(JSON.parse(saved).canopy?.open===true,'clear saved');
load(saved);assert(C.open&&C.fill===1&&H.turbine.speed===0&&H.wheel.speed===0,'reload starts from rest');
ticks(1);assert(H.q===1,'river full, flowing at once');ticks(120*12);assert(H.turbine.speed>.95&&H.wheel.speed>.9&&H.wheel.angle!==0,'reload: turbine and wheel run');
load(cleared);ticks(120*12);assert(H.wheel.speed>.9,'cleared save (Pump 1 only) runs the wheel');
load(pumped);ticks(120*6);assert(still(),'dry reload still');
log.push('reload: cleared saves spin up from the full river; dry save stays still');
// 4. Not a passage. Wall solid at the pipe; turbine house, intake stub and shaft solid; the far bank can be visited early.
assert(g.eastWall.contains(O+36,H.z)&&g.eastWall.contains(O+34,H.z),'brown wall solid where the pipe passes');
load(JSON.stringify({stop:'bank',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true},canopy:{open:true}}));
at(30,g.bank.h,-97.5);press('KeyW');for(let i=0;i<240;i++){head(0,-1);ticks(1)}keys.clear();assert(p.z>H.house.z1-.05&&p.y<g.bank.h+.2,'house front stops the walk '+[p.x-O,p.y,p.z]);
at(25.5,g.bank.h,-105);press('KeyW');for(let i=0;i<240;i++){head(1,0);ticks(1)}keys.clear();assert(p.x-O<H.house.x0+.05,'house side stops the walk '+[p.x-O,p.z]);
load(cleared);at(73.2,C.terrainAt(O+73.2,-102.6)+.02,-102.6);press('KeyW');for(let i=0;i<240;i++){head(0,-1);ticks(1)}keys.clear();assert(p.z>H.z+1.05,'intake stub is solid '+[p.x-O,p.y,p.z]);
log.push('wall solid at the pipe; house and intake stub block walking; no passage');
const W=H.wheel;
function walk(x,z){
 press('KeyW');
 for(let i=0;i<920;i++){
   const dx=O+x-p.x,dz=z-p.z;
   if(Math.hypot(dx,dz)<.42)break;
   head(dx,dz);ticks(1);
 }
 keys.clear();ticks(28);
 assert(Math.hypot(p.x-O-x,p.z-z)<1.2,'walking to '+[x,z]+' from '+[p.x-O,p.y,p.z]);
}
load(pumped);at(W.board.x-O,g.bank.h,W.board.z);ticks(700);assert(p.y===g.bank.h&&still()&&W.decks.every(b=>b.broken));
for(const [x,y,z] of [[-14,9.5,-87],[-13,9.5,-76],[-24,9.5,-66],[0,9.5,-113],[-17,13.5,-62]]){
 at(x,y,z);head(z<-70&&z>-100?-1:0,z<-70&&z>-100?0:-1);
 let peak=p.y;
 for(let j=0;j<5;j++){
 press('ControlLeft');press('Space');ticks(1);release('ControlLeft');release('Space');press('KeyW');
 for(let i=0;i<340;i++){ticks(1);peak=Math.max(peak,p.y);if(!airborne)break;if(i>10&&p.vy<.4&&canDouble){press('Space');ticks(2);release('Space')}}
 keys.clear();ticks(4);
 assert(!g.aboard(p,W.ridge)&&p.y<25.9,'climbed');
 }
 assert(peak<W.ridge.h,'charged jumps remain below the terrace');
}
for(const delay of [0,125,325]){
 load(JSON.stringify({stop:'bank',pumps:2,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}));
 ticks(delay);walk(W.board.x-O,W.board.z);
 for(let i=0;i<2200&&p.y<25.14;i++)ticks(1);

 assert(p.y>=25.14&&W.decks.some(b=>g.aboard(p,b)),'ride');
 head(-1,0);press('KeyW');press('Space');ticks(40);release('Space');ticks(73);keys.clear();ticks(50);

 assert(g.aboard(p,W.ridge),'dismount '+[delay,p.x-O,p.y,p.z,flight]);
 walk(-31.4,W.land.z);walk(-31.4,-92);
 walk(-19,-92);assert(g.aboard(p,g.orange.summit.land),'turn '+[p.x-O,p.y,p.z]);
 walk(-19,-98);walk(-32,-98);assert(g.aboard(p,g.orange.summit.deck),'launch');
}
log.push('unpowered station idle, three arrivals via bank to ridge and stairs to launch');
console.log('Sun Wheel intake passed: '+log.join('; '));
`,sandbox);
