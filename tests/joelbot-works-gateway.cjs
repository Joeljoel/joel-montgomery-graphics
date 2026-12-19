// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
const p=player,g=greybox,O=g.origin,w=g.works,log=[];
const flash=()=>g.shutterFlash||0;
// v0.249 FW-ENTRY-GATEWAY progression: shut during fill, one flash on the live turbine-ready unlock only.
g.pumps=0;reset('greybox');ticks(5);
assert(!g.turbineOn&&!w.shutter.broken&&flash()===0);
g.pumps=1;                       // Pump 1 pressed: water has not reached the turbine yet
ticks(2);assert(!g.turbineOn&&!w.shutter.broken&&flash()===0,'no trigger on press');
let n=0;while(!g.turbineOn&&n++<6000)ticks(1);
assert(g.turbineOn,'turbine-ready');
ticks(2);assert(flash()>2.9&&flash()<=3.2,'flash on unlock '+flash());assert(w.shutter.broken);
ticks(60);assert(flash()<2.8&&flash()>2,'decaying '+flash());
ticks(120*4);assert.equal(flash(),0);assert(w.shutter.broken,'stays open after flash');
log.push('closed during fill, no flash on Pump 1 press, one flash at turbine-ready');
// Collision: closed bed blocks, open bed passes (shutter bed is the same one as before).
const inside=()=>p.x-O>47.5&&p.z>=20&&p.z<=30;
const walk=()=>{keys.clear();Object.assign(p,{x:O+40,y:8,z:25,vx:0,vy:0,vz:0});angle=targetAngle=Math.atan2(-1,0);airborne=false;ticks(3);press('KeyW');ticks(420);keys.clear();ticks(5)};
walk();assert(inside(),'open: walks in '+p.x);
// Restore from an already-open save: no flash, open.
saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'hub',pumps:1}));
g.pumps=0;reset('greybox');ticks(2);saves.set('joelbot.greybox-v2.splash.v1',JSON.stringify({stop:'hub',pumps:1}));g.parkSave.load();reset('greybox');
ticks(300);
assert(g.turbineOn&&w.shutter.broken&&flash()===0,'restored open, no flash '+flash());
log.push('open-save restore: raised, no flash');
// Reset closes it again and clears any flash.
g.pumps=1;reset('greybox');ticks(1);g.shutterFlash=1.5;g.pumps=0;reset('greybox');ticks(5);
assert(!g.turbineOn&&!w.shutter.broken&&flash()===0,'reset closes');walk();assert(!inside()&&p.x-O<46.4,'shut after reset '+p.x);
log.push('reset: closed, flash cleared, blocks walking');
console.log('Works gateway passed: '+log.join('; '));
`,sandbox);
