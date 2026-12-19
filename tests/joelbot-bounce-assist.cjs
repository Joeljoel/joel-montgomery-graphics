// v0.60 COMBAT-03: the bounce (spring) enemy landing assist. Real game step, the practice playground's
// spring enemy held in place, Joelbot dropped from above at set offsets. A near miss from above is
// nudged into a normal bounce with the same height; deliberate misses (steering away), far misses,
// side/below approaches, other enemy kinds and walls get no help.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=playground'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
const p=player,log=[];
assert(!demo||!demo.greybox,'practice playground');
const e=enemies.find(x=>x.kind==='spring'&&x.range>2);assert(e,'arena spring');
// Hold the spring where it stands, so each drop is deterministic.
reset('arena');for(let i=0;i<30;i++)step(1/120);
const home={x:e.x,y:e.y,z:e.z};
function hold(){Object.assign(e,{x:home.x,y:home.y,z:home.z});if(!(e.stun>0))e.stun=0;e.dead=false}
// The spring patrols and hunts inside the game's enemy update; put it back right after that update so
// it stands still for the stomp and assist checks that follow in the same step.
{const update=updateEnemies;updateEnemies=dt=>{update(dt);Object.assign(e,{x:home.x,y:home.y,z:home.z})}}
// Drop from 'above' over the head, offset (ox,oz) from its centre, optionally holding a key.
function drop(ox,oz,above,keyName){
  keys.clear();e.stun=0;hold();resetMoves();
  Object.assign(p,{x:home.x+ox,y:home.y+.87+above,z:home.z+oz,vx:0,vy:-1,vz:0});
  airborne=true;flight='ordinary';angle=targetAngle=0;grace=0;
  if(keyName)keys.add(keyName);
  let bounced=false,rebound=0,moved=0,closest=99;const sx=p.x,sz=p.z;
  for(let i=0;i<240;i++){
    hold();const before=e.stun;step(1/120);
    if(e.stun>0&&!before)bounced=true;
    if(bounced)rebound=Math.max(rebound,p.vy);
    closest=Math.min(closest,Math.hypot(p.x-home.x,p.z-home.z));
    if(!airborne&&!bounced)break;
    if(bounced&&p.vy<0)break;
  }
  keys.clear();
  return {bounced,rebound,dx:p.x-sx,dz:p.z-sz,closest};
}
// 1. A direct hit bounces; its rebound speed is the reference.
const direct=drop(.4,0,1.2);assert(direct.bounced,'direct hit bounces');
// 2. A near miss from above (1.0 out, just past the .82 radius) is nudged in and bounces the same.
const near=drop(1.0,0,1.2);
assert(near.bounced,'near miss from above is helped '+JSON.stringify(near));
assert(Math.abs(near.rebound-direct.rebound)<1e-6,'same bounce '+[near.rebound,direct.rebound]);
// 3. The same miss with the assist used up (as if disabled) misses: the nudge is what helped.
{keys.clear();e.stun=0;hold();resetMoves();Object.assign(p,{x:home.x+1,y:home.y+.87+1.2,z:home.z,vx:0,vy:-1,vz:0});airborne=true;flight='ordinary';
 let bounced=false;for(let i=0;i<240&&airborne;i++){hold();bounceAssistUsed=.35;const b=e.stun;step(1/120);if(e.stun>0&&!b)bounced=true}
 assert(!bounced,'without the nudge the same drop misses')}
// 4. Steering away (D, away from a spring to the west) is a deliberate miss: no nudge.
const away=drop(1.0,0,1.2,'KeyD');assert(!away.bounced&&away.dx>0,'steering away misses '+JSON.stringify(away));
// 5. Further out than the assist reaches: no movement toward it.
const far=drop(1.6,0,1.2);assert(!far.bounced&&Math.abs(far.dx)<1e-9&&Math.abs(far.dz)<1e-9,'far miss untouched '+JSON.stringify(far));
// 6. From the side and below the head (already lower than its top): no nudge.
const side=drop(1.0,0,-.3);assert(!side.bounced&&Math.abs(side.dx)<1e-9,'side/below untouched '+JSON.stringify(side));
// 7. Other enemy kinds (a spiked helmet in the same spot) get no help.
e.kind='helmet';const spiked=drop(1.0,0,1.2);e.kind='spring';
assert(Math.abs(spiked.dx)<1e-9&&Math.abs(spiked.dz)<1e-9,'no nudge toward a helmet '+JSON.stringify(spiked));
// 8. A wall between Joelbot and the head stops the nudge (it goes through normal movement).
{
  const wall={x:home.x+.9,z:home.z,w:.06,d:4,h:home.y+6,thickness:30,noClimb:true};
  platforms.unshift(wall);const blocked=drop(1.0,0,1.2);platforms.splice(platforms.indexOf(wall),1);
  assert(!blocked.bounced&&blocked.closest>.92,'wall holds the nudge back '+JSON.stringify(blocked));
}
// 9. The nudge is tiny and capped: a long fall from higher up moves at most .35 sideways.
const tall=drop(1.25,0,1.55);assert(Math.hypot(tall.dx,tall.dz)<=.35+1e-9,'capped '+JSON.stringify(tall));
log.push('direct and assisted bounces match ('+direct.rebound.toFixed(2)+'), near miss nudged '+(1-near.closest).toFixed(2)+'; steering away, far, side/below, helmet and walled drops untouched; nudge capped');
console.log('Bounce assist passed: '+log.join('; '));
`,sandbox);
