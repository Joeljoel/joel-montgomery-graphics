import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const {robot,patrol}=await import(process.cwd()+'/joelbot/models.js');
const T=await import(process.cwd()+'/joelbot/vendor/three.module.min.js');
const scene=new T.Scene(),pose=robot(scene),enemy=patrol(scene);
for(const kind of ['armour','helmet'])patrol(scene,kind)({heading:0,x:0,y:0,z:0,travel:1,stun:0,generation:2},1);
const canvas={clientWidth:968,clientHeight:953};
const sandbox={console,document:{querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=playground'},addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
let steps=[],heights=[];let low=0,high=0, count=0;
function boot(n){
 const m=scene.getObjectByName(n).children[0],a=m.geometry.attributes.position;
 let y=Infinity,v=new T.Vector3();
 for(let i=0;i<a.count;i+=3)y=Math.min(y,v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).y);
 return y;
}
sandbox.checkIdle=visible=>assert.equal(scene.getObjectByName('Hologram').visible,visible);
let sprintFrames=null;
// SPRINT-02: torso (Chassis) and head (Helmet) pitch relative to Joelbot's facing, each rendered frame.
sandbox.leanTrace=null;
function pitch(name){
 const root=scene.getObjectByName('Joelbot'),part=scene.getObjectByName(name);
 const q=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(part.getWorldQuaternion(new T.Quaternion()));
 return new T.Euler().setFromQuaternion(q,'YXZ').x;
}
sandbox.checkLean=(runAt,sprintFrom,sprintTo)=>{
 const t=sandbox.leanTrace,run=t[runAt],sprint=t.slice(sprintFrom,sprintTo),last=t.at(-1);
 const body=sprint.reduce((a,f)=>a+f.body,0)/sprint.length,head=sprint.reduce((a,f)=>a+f.head,0)/sprint.length;
 assert(body>run.body+.13&&body<.53,'forward lean at full sprint '+body.toFixed(3));
 assert(run.body>.15,'normal forward run lean '+run.body.toFixed(3));
 assert(Math.abs(head-run.head)<.05,'head keeps looking along the run '+[head,run.head].map(v=>v.toFixed(3)));
 let jump=0;for(let i=1;i<t.length;i++)jump=Math.max(jump,Math.abs(t[i].body-t[i-1].body));
 // v0.58 (no lean) already stepped 0.068 per frame at sprint release; the eased lean must stay under that.
 assert(jump<.055,'lean eases in and out, no pop '+jump.toFixed(3));
 assert(Math.abs(last.body-run.body)<.04,'back to the run lean after release '+[last.body,run.body].map(v=>v.toFixed(3)));
 console.log('SPRINT-02 lean',{run:+run.body.toFixed(3),sprint:+body.toFixed(3),headRun:+run.head.toFixed(3),headSprint:+head.toFixed(3),maxStep:+jump.toFixed(3),after:+last.body.toFixed(3)});
 sandbox.leanTrace=null;
};
sandbox.clearSteps=()=>{steps=[];sprintFrames=[]};
sandbox.checkSteps=()=>{
 assert(steps.length>=9&&steps.length<=11);
 assert(steps.every((v,i)=>!i||steps[i-1]===-v));
 const steady=sprintFrames.slice(40);
 const contacts=steady.filter(f=>f.foot);
 assert(contacts.length>=6);
 const spacing=(contacts[0].z-contacts.at(-1).z)/(contacts.length-1);
 assert(Math.abs(spacing-1.69)<.04,'sprint step length');
 assert(contacts.every(f=>Math.abs(f.minY)<.004),'sound on contact');
 const flight=steady.filter(f=>f.minY>.004).length/steady.length;
 assert(flight>.52&&flight<.66,'both boots clear between steps');
 for(let i=1;i<steady.length;i++){
   const a=steady[i-1],b=steady[i];
   if(a.leftY<.001&&b.leftY<.001)assert(Math.abs(a.leftZ-b.leftZ)<.015,'planted boot slid');
 }
 sprintFrames=null;
};
const strokes=[];
sandbox.start=({player,enemies,smooth})=>({resize(){},draw(s){
 const frame=pose(player,s,smooth); if(frame.foot)steps.push(frame.foot); if(frame.foot)assert(!s.airborne&&!s.grinding&&!s.slide);enemy(enemies[0],s.time);scene.updateMatrixWorld(true);
 scene.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite),m.name+' '+s.flight));
 if(s.flight==='float'){
   const angle=(side,joint,axis)=>scene.getObjectByName(side+joint).rotation[axis];
   strokes.push({speed:Math.hypot(player.vx,player.vz),lean:pitch('Chassis'),
     arms:angle('Left','Arm','z')+angle('Right','Arm','z'),
     feet:angle('Left','Leg','x')-angle('Right','Leg','x'),
     scull:angle('Left','Arm','z')});
 }
 if(sandbox.leanTrace)sandbox.leanTrace.push({body:pitch('Chassis'),head:pitch('Helmet')});
 if(sprintFrames){
   const leftY=boot('LeftBoot')-player.y;
   const leftZ=scene.getObjectByName('LeftBoot').getWorldPosition(new T.Vector3()).z;
   sprintFrames.push({leftY,leftZ,z:player.z,foot:frame.foot,minY:Math.min(leftY,boot('RightBoot')-player.y)});
 }
 const inset=scene.getObjectByName('Thrust inset');
 assert.equal(inset.visible,!s.canDouble||!s.canDash);
 if(inset.visible)assert.equal(inset.scale.x,s.canDouble||s.canDash?.052:.076);
 if(s.corkscrew&&s.diveTime>.18){assert(frame.barrel>.99&&frame.sweepOut===0)}
 const lamp=scene.getObjectByName('Charge').material.color;
 if(s.health===1&&!s.protection)assert(lamp.r>lamp.g&&lamp.b===0);
 if(s.protection>1&&Math.cos(s.protection*33)>-.35)assert(lamp.r===1&&lamp.g<.05);
 if(!s.airborne&&s.flight==='ordinary'&&s.time>.6&&s.time<1.95){
 heights.push(scene.getObjectByName('Helmet').getWorldPosition(new T.Vector3()).y-player.y); const a=boot('LeftBoot')-player.y,b=boot('RightBoot')-player.y;
 low=Math.min(low,a,b);high=Math.max(high,Math.min(a,b));
 }
 count++;
}});
// Paint both startup frames, then let the deterministic ticks below own the clock.
let paints=0,ready=0;
Object.assign(sandbox,{setTimeout,clearTimeout,sceneReady(){ready++},requestAnimationFrame(fn){
 if(++paints<=2)queueMicrotask(()=>fn(paints*16));
}});
await vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
(async()=>{
await startGame(start,sceneReady);
function tick(n){for(let i=0;i<n;i++){step(1/120);if(i%2===0)render(1/60)}}
function tap(k){press(k);release(k)}
reset();health=1;tick(30);health=3;damage(0,0);tick(30);reset();press('KeyF');tick(300);release('KeyF');tick(90);press('Space');tick(46);release('Space');tap('KeyF');tick(10);tap('ControlLeft');tick(160);
reset();tick(1100);checkIdle(true);press('KeyW');tick(23);checkIdle(false);release('KeyW');
reset('track');clearSteps();press('ShiftLeft');press('KeyW');tick(240);checkSteps();release('ShiftLeft');tick(10);release('KeyW');
// SPRINT-02: run, sprint, release to run; frames are rendered every other tick (60 a second).
reset('track');leanTrace=[];press('KeyW');tick(120);press('ShiftLeft');tick(240);release('ShiftLeft');tick(120);release('KeyW');checkLean(55,150,180);tick(30);
for(let i=0;i<3;i++){press('Space');tick(42);release('Space');if(i==2)tap('ControlLeft');tick(98)}
tap('Space');tick(26);tap('Space');tick(18);tap('ShiftLeft');tick(8);tap('Space');tick(31);tap('ControlLeft');tick(154);
reset('board');press('KeyW');tick(50);tap('ControlLeft');tick(420);release('KeyW');
reset('walls');press('KeyA');press('Space');tick(60);release('Space');release('KeyA');tap('Space');tick(90);reset();tick(500);
reset(true);player.x=-3.6;angle=targetAngle=-Math.PI/2;player.z=cz=-29;player.y=floatY;flight='float';
tick(200);press('KeyW');tick(180);release('KeyW');
})();
`,sandbox);
assert.equal(ready,1);
assert.equal(paints,3);
const tread=strokes.filter(f=>f.speed<.1),crawl=strokes.filter(f=>f.speed>3.8);
assert(tread.length>65&&crawl.length>45,'idle and travelling swimming frames');
assert(Math.max(...tread.map(f=>f.scull))-Math.min(...tread.map(f=>f.scull))>.65,'sculling while treading');
for(const key of ['arms','feet']){
 const values=crawl.map(f=>f[key]);
 assert(Math.min(...values)<-.5&&Math.max(...values)>.5,key+' alternate during crawl');
}
assert(crawl.at(-1).lean>.8&&tread.at(-1).lean<.3,'swim leans forward');
console.log({range:Math.max(...heights)-Math.min(...heights),count,low,high});
