const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function ticks(n){for(let i=0;i<n;i++)step(1/120)}


function fresh(){keys.clear();reset()}
function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<650&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}
// Knock Joelbot past the right edge. Press jump during the hit, steer back.
fresh();player.x=3.43;damage(3,player.z);ticks(6);tap('Space');press('KeyA');ticks(14);
assert(player.x>3.5&&flight==='double'&&player.vy>7);until(()=>!airborne);assert.equal(player.y,0);assert(player.x<3.5);
fresh();reset('track');press('KeyW');press('ShiftLeft');ticks(13);assert(-player.vz>10);ticks(55);assert(Math.abs(player.vz+8.3)<.12);
fresh();Object.assign(player,{z:-29,y:floatY,vz:-6,vy:-12});enterWater();ticks(12);
assert(player.y<floatY-.2&&player.z< -29.44&&player.vz< -4);
ticks(120);assert(Math.abs(player.y-floatY)<.02);
const start=player.z;tap('ShiftLeft');ticks(48);assert(!skim&&flight==='float'&&start-player.z<3.8);
fresh();Object.assign(player,{z:-29,y:floatY,vz:-8.4,vy:-16});enterWater();ticks(15);assert.equal(flight,'float');assert(player.y> -1.55);
tap('Space');ticks(1);assert(airborne&&player.vy>5);
fresh();press('Space');ticks(20);release('Space');tap('ShiftLeft');assert(!canDash&&canDouble);
tap('Space');assert(!canDash&&!canDouble);until(()=>!airborne);assert(canDash&&canDouble);
console.log('Ledge recovery, sprint, water entry and skim passed');
`,sandbox);
