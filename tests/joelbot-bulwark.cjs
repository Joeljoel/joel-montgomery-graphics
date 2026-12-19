// v0.61 COMBAT-02 prototype: the shielded, head-spiked "bulwark" in the practice arena. Real game step and
// inputs, the enemy held in place after the game's enemy update. Spin braces it and a stomp or plain dive
// hurts Joelbot; a slide and a corkscrew dive defeat it. The landing assist never pulls toward it, and
// the existing armour and helmet bots behave as before.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=playground'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player,log=[];
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const B=enemies.find(x=>x.kind==='bulwark'),A=enemies.find(x=>x.kind==='armour'&&x.home.z===-167),H=enemies.find(x=>x.kind==='helmet'&&x.home.z===-167);
assert(B&&A&&H,'arena bots');
let held=null,spot=null;
{const update=updateEnemies;updateEnemies=dt=>{update(dt);if(held&&!held.dead)Object.assign(held,spot)}}
function setup(e){
  reset('arena');ticks(20);
  for(const o of enemies)if(o!==e&&o.home.z===-167)Object.assign(o,{dead:true});
  held=e;spot={x:0,y:e.home.h,z:-170};e.dead=false;e.stun=0;e.brace=0;Object.assign(e,spot);
  health=3;protection=0;keys.clear();resetMoves();
}
function air(ox,oz,above){Object.assign(p,{x:spot.x+ox,y:spot.y+.87+above,z:spot.z+oz,vx:0,vy:-1,vz:0});airborne=true;flight='ordinary';angle=targetAngle=0;grace=0;canDouble=true;canDash=true}
function settle(){for(let i=0;i<300&&(airborne||flight==='dive');i++)ticks(1);ticks(10)}
// 1. Spin beside it: the shield braces, it survives.
setup(B);Object.assign(p,{x:spot.x+1.2,y:spot.y,z:spot.z,vx:0,vy:0,vz:0});airborne=false;ticks(2);
tap('KeyF');ticks(40);assert(!B.dead&&B.brace>0,'spin braces the bulwark');
// 2. A normal stomp from above lands on the spikes.
setup(B);air(.2,0,1.2);settle();assert(!B.dead&&health===2,'stomp hurts '+health);
// 3. A plain dive from above (no spin) lands on the spikes too.
setup(B);air(.2,0,2.5);tap('ControlLeft');settle();assert(!B.dead&&health===2,'plain dive hurts '+health);
// 4. A slide (Ctrl while running at it) knocks it down.
setup(B);Object.assign(p,{x:spot.x,y:spot.y,z:spot.z+5,vx:0,vy:0,vz:0});airborne=false;angle=targetAngle=0;ticks(2);
press('KeyW');ticks(36);tap('ControlLeft');ticks(60);keys.clear();ticks(20);
assert(B.dead&&health===3,'slide defeats '+JSON.stringify([B.dead,health]));
// 5. A corkscrew dive (spin, then dive, in the air) from above breaks through the spikes.
setup(B);air(.2,0,2.6);tap('KeyF');ticks(3);tap('ControlLeft');ticks(2);
let drilled=false;for(let i=0;i<300&&!B.dead;i++){ticks(1);drilled||=corkscrew}
settle();assert(drilled&&B.dead&&health===3,'corkscrew dive defeats '+JSON.stringify([drilled,B.dead,health]));
log.push('bulwark: spin braces, stomp and plain dive hurt, slide and corkscrew dive defeat');
// 6. The landing assist never pulls toward it.
setup(B);air(1.0,0,1.2);const sx=p.x;for(let i=0;i<24;i++)ticks(1);
assert(Math.abs(p.x-sx)<1e-9&&Math.abs(p.z-spot.z)<1e-9,'no landing assist toward the bulwark');
log.push('no landing assist toward it');
// 7. The existing armour and helmet bots behave as before.
setup(A);Object.assign(p,{x:spot.x+1.2,y:spot.y,z:spot.z,vx:0,vy:0,vz:0});airborne=false;ticks(2);tap('KeyF');ticks(40);assert(!A.dead&&A.brace>0,'armour braces a spin');
setup(A);air(.2,0,1.2);settle();assert(A.dead&&health===3,'armour falls to a stomp');
setup(H);air(.2,0,1.2);settle();assert(!H.dead&&health===2,'helmet spikes a stomp');
setup(H);Object.assign(p,{x:spot.x+1.2,y:spot.y,z:spot.z,vx:0,vy:0,vz:0});airborne=false;ticks(2);tap('KeyF');ticks(40);assert(H.dead,'helmet falls to a spin');
log.push('armour and helmet unchanged');
console.log('Bulwark prototype passed: '+log.join('; '));
`,sandbox);
