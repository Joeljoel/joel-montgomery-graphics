const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function ticks(n){for(let i=0;i<n;i++)step(1/120)}


function fresh(){keys.clear();reset()}
function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<300&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}


reset('ride');
player.z=(ramp.from+ramp.to)/2;
player.y=rampHeight(player.z)+4;
airborne=true;tap('ControlLeft');
until(()=>player.vy>0&&mega);
assert.ok(player.y>=rampHeight(player.z));
reset('ride');press('KeyW');tap('ControlLeft');
let actions=new Set();
for(let i=0;i<720&&player.z> -158;i++){
 ticks(1);if(grinding)actions.add('grind');if(slide)actions.add('slide');if(skim)actions.add('skim');if(flight==='jet')actions.add('jet');
}
assert.equal(actions.size,4);assert.equal(collected,6);
release('KeyW');ticks(40);assert.equal(player.y,3.35);
tap('Space');ticks(24);tap('ControlLeft');ticks(68);assert(cracked.broken);assert(player.y<3.35);
console.log('ride, six coins and floor passed');
reset('arena');assert(cracked.broken);
const spring=enemies.find(e=>e.home===arena&&e.kind==='spring');
Object.assign(player,{x:spring.x,z:spring.z+1.1});
tap('KeyF');ticks(1);assert(spring.dead);assert.equal(health,3);
Object.assign(player,{x:-5,z:-162});ticks(660);assert(spring.dead);
reset('arena');assert(spring.dead);
reset('ride');assert(!spring.dead);assert(!cracked.broken);
reset('arena');Object.assign(player,{x:spring.x,z:spring.z,y:spring.y+1,vy:-6});airborne=true;grace=0;ticks(5);
assert(!spring.dead);assert(player.vy>13);
const flyer=enemies.find(e=>e.kind==='flyer');
Object.assign(player,{x:flyer.x,z:flyer.z,y:flyer.y});canDash=false;tap('KeyF');ticks(1);assert(flyer.dead);assert(canDash);
console.log('spin, persistence, spring and flyer passed');
keys.clear();reset(true);press('KeyW');ticks(140);assert.equal(flight,'float');tap('ShiftLeft');ticks(15);assert(waterBurst>0&&flight==='float');tap('ControlLeft');ticks(14);assert.equal(flight,'submerged');
keys.clear();reset('ride');press('KeyW');tap('ControlLeft');ticks(214);assert(grinding);tap('Space');ticks(3);assert(airborne&&!grinding&&player.vy>8);
console.log('skim into dive and rail jump passed')

// The jet redirects its launch to the approach heading.
keys.clear();
for(const face of [0,Math.PI/2,-Math.PI/2,Math.PI]){
  reset('ride');Object.assign(player,{x:jet.x,z:jet.z,y:0,face});ticks(1);
  assert.equal(flight,'jet');assert(player.vx*Math.sin(face)+player.vz*Math.cos(face)>4.5);
}
reset(true);Object.assign(player,{z:-29,y:floatY,face:Math.PI/2});enterWater();
tap('ShiftLeft');ticks(24);assert.equal(player.y,floatY);assert(player.x>1);
tap('ControlLeft');until(()=>flight==='submerged');ticks(42);
const depth=player.y,side=player.x;tap('ShiftLeft');assert.equal(player.y,depth);
ticks(12);assert(player.y<depth&&player.x>side+.4&&plunge.used);
ticks(8);tap('ShiftLeft');assert(!plunge.burst);
console.log('Directional jets, surface and submerged thrust passed');
const guard=enemies.find(e=>e.kind==='armour'),spikes=enemies.find(e=>e.kind==='helmet');
reset('arena');
Object.assign(player,{x:guard.x,z:guard.z+1.18,y:guard.y});
const startX=guard.x,startZ=guard.z;
tap('KeyF');ticks(55);assert(guard.brace>0&&!guard.dead&&guard.x===startX&&guard.z===startZ);
ticks(57);assert(guard.hunting&&guard.alert>0);
ticks(54);assert(guard.z>startZ);
player.z=-120;ticks(110);assert(!guard.hunting&&!guard.returning);
health=maxHealth;reset('arena');Object.assign(player,{x:spikes.x,z:spikes.z,y:spikes.y+1,vy:-7});
airborne=true;ticks(5);assert(spikes.laugh>.9&&!spikes.dead&&health===2);
ticks(125);assert(!spikes.laugh);
reset('arena');Object.assign(player,{x:spring.x,z:spring.z,y:spring.y+2,vy:-2});
airborne=true;tap('KeyF');tap('ControlLeft');assert(corkscrew);ticks(55);assert(spring.dead);
console.log('Shield block, pursuit, return, taunt and corkscrew passed');
`,sandbox);
