const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function ticks(n){for(let i=0;i<n;i++)step(1/120)}


function fresh(){keys.clear();reset()}
function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<300&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}

fresh();reset('track');press('KeyW');press('ShiftLeft');ticks(90);assert.ok(player.vz< -8);press('Space');ticks(20);release('Space');tap('ControlLeft');until(()=>mega);until(()=>!airborne);
for(let i=0;i<4;i++){ticks(12);tap('Space');ticks(1);assert.ok(player.vy>11);until(()=>!airborne)}
ticks(70);assert.ok(!mega);console.log('sprint and mega chain',player.z);
fresh();reset('walls');press('KeyA');press('Space');until(()=>grip);release('KeyA');release('Space');
for(let i=0;i<3;i++){console.log('grip',player.x,player.y);tap('Space');until(()=>grip||!airborne)};assert.equal(player.y,8)
fresh();reset('board');press('KeyW');ticks(50);tap('ControlLeft');until(()=>plunge);console.log('board depth',plunge.depth);assert.ok(plunge.depth>6);until(()=>flight==='rebound');console.log('board exit',player.z);
fresh();for(const e of enemies){fresh();Object.assign(player,{x:e.x,y:e.y+1,z:e.z,vy:-4,vx:0,vz:0});airborne=true;grace=0;ticks(5);if(e.kind==='helmet'||e.kind==='bulwark'){assert(!e.dead&&dazed);health=3}else assert.ok((e.kind==='spring'?!e.dead:e.dead)&&player.vy>9);console.log('enemy bounce',e.z)}
fresh();reset('gap');press('KeyW');
for(let i=0;i<2;i++){ticks(i?16:30);press('Space');ticks(46);release('Space');tap('Space');ticks(45);tap('ShiftLeft');until(()=>!airborne);console.log('gap landing',player.z,player.y);assert.ok(player.z<(i?-96:-82))}
console.log(total,pickups.filter(i=>i.taken).map(i=>[i.move,i.z]));`,sandbox);
