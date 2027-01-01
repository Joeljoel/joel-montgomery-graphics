const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
// Repeatable distances on the level practice runway, without ledge assistance.
function ticks(n){while(n-->0)step(1/120)}
function run(sprint=false){
 keys.clear();reset('track');press('KeyW');
 if(sprint)press('ShiftLeft');
 ticks(90);
}
function measure(name,inputs={}){
 const start=player.z,base=player.y;
 press('Space');
 let high=0,frames=0;
 do{
  if(inputs[frames])inputs[frames]();
  step(1/120);frames++;
  high=Math.max(high,player.y-base);
  assert(frames<480);
 }while(airborne);
 release('Space');
 assert.equal(player.y,base);
 const distance=start-player.z;
 console.log(name,high.toFixed(2),distance.toFixed(2),(frames/120).toFixed(2));
 return {high,distance};
}
function jumpAgain(){release('Space');press('Space')}
// Compare the whole dash with the v0.64 runway at 120 Hz, including the exit tick.
for(const sprint of [false,true]){
 run(sprint);
 press('Space');ticks(41);
 if(sprint)release('ShiftLeft');
 const startZ=player.z;
 press('ShiftLeft');release('ShiftLeft');
 const speeds=[];
 while(dashTime>0&&speeds.length<30){
   ticks(1);
   speeds.push(Math.hypot(player.vx,player.vz));
 }
 assert.equal(speeds.length,26);
 assert(speeds[0]>(sprint?19.5:21)&&speeds.every((v,i)=>!i||v<=speeds[i-1]));
 assert(Math.abs(speeds.at(-1)-(sprint?8.3:5.7))<.001);
 const distance=startZ-player.z;
 assert(Math.abs(distance/(sprint?2.809:2.625)-1)<.05);
 assert(airborne&&!canDash&&canDouble);
 console.log('Air dash',sprint?'sprint':'run',speeds[0],speeds.at(-1),distance);
}
console.log('Move / height / travel / seconds');
run();const first=measure('Run');
for(let i=2,last=first;i<=5;i++){
 ticks(13);
 const next=measure('Chain '+i);
 assert(next.high>last.high&&next.distance>last.distance);
 last=next;
}
run(true);assert(measure('Sprint').distance>first.distance);
run();const double=measure('Double',{41:jumpAgain});
run();const dash=measure('Double + dash',{41:jumpAgain,82:()=>press('ShiftLeft')});
run();const extra=measure('Double + dash + jump',{41:jumpAgain,82:()=>press('ShiftLeft'),103:jumpAgain});
assert(double.distance<dash.distance&&dash.distance<extra.distance);
keys.clear();reset('track');press('ControlLeft');
assert(measure('Crouch').high>double.high);
`,sandbox);
