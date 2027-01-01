const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function ticks(n){for(let i=0;i<n;i++)step(1/120)}


function fresh(){keys.clear();reset()}
function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<300&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}
fresh();
for(let i=1;i<=6;i++){
 press('Space');ticks(1);assert.equal(combo,Math.min(i,5));if(i>=3)assert.ok(flipTime>0);
 until(()=>!airborne);release('Space');ticks(24);
}
ticks(60);assert.equal(combo,0);console.log('jump chain and expiry passed');
// Delay the next press from actual touchdown, with identical Space holds.
for(const delay of [24,40,48,60]){
 fresh();ticks(2);
 function jumpPeak(){
   press('Space');ticks(1);assert.ok(airborne);
   let peak=player.y;
   until(()=>{peak=Math.max(peak,player.y);return !airborne});
   release('Space');return peak;
 }
 const first=jumpPeak();
 ticks(delay);
 const next=jumpPeak();
 assert.equal(combo,delay<=40?2:1);
 if(combo===1)assert.equal(next,first);
 else assert.ok(next>first);
}
fresh();press('Space');ticks(35);release('Space');tap('Space');assert.ok(!canDouble);ticks(30);tap('ShiftLeft');assert.ok(!canDash);ticks(15);assert.equal(player.vy,0);
console.log('double and dash',player);
fresh();press('Space');ticks(35);release('Space');tap('ControlLeft');let hangY=player.y;ticks(18);assert.equal(player.y,hangY);until(()=>impact);assert.equal(flight,'rebound');assert.ok(dust.length);
ticks(45);press('ControlLeft');until(()=>!airborne);ticks(18);assert(crouching());tap('Space');ticks(1);assert.equal(flight,'rebound');console.log('hang, tap, held landing and crouch jump passed');
fresh();press('KeyA');ticks(44);press('Space');ticks(20);release('Space');tap('Space');until(()=>grip);assert.equal(canDouble,false);ticks(45);tap('Space');assert.ok(player.vx>0&&player.vy>0&&canDouble);tap('Space');assert.equal(flight,'double');console.log('wall launch passed');
fresh();press('KeyA');ticks(44);press('Space');until(()=>grip);const y=player.y;ticks(100);assert.ok(grip&&player.y<y);ticks(30);assert.ok(!grip&&player.vy<0);console.log('wall timeout passed');
fresh();Object.assign(player,{x:2,y:1.1,z:-4,vz:-5,vy:-1});airborne=true;grace=0;press('KeyW');until(()=>vault);until(()=>!vault);assert.equal(player.y,2);console.log('vault passed');
fresh();Object.assign(player,{x:0,y:3.15,z:-74});press('KeyW');ticks(30);press('Space');ticks(46);release('Space');tap('Space');ticks(45);tap('ShiftLeft');until(()=>!airborne);console.log('gap',player.z,player.y);assert.equal(player.y,3.5);
console.log(total,pickups.filter(i=>i.taken).map(i=>[i.move,i.z]));`,sandbox);
