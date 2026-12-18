const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const sandbox={assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
async function run(){
const T=await import('../joelbot/vendor/three.module.min.js');
const {slideParkView}=await import('../joelbot/demo.js');
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
const {robot}=await import('../joelbot/models.js');
const pose=robot(scene);
sandbox.pose=pose;
let show,frames=0;
sandbox.paintPark=(d,p,blocksCamera,time)=>{
  if(!show)show=slideParkView(scene,d,p,blocksCamera);
  camera.position.set(p.x,p.y+4,p.z+8);
  show({time,elapsed:1/30},camera);
  scene.updateMatrixWorld();
  scene.traverseVisible(obj=>assert(obj.matrixWorld.elements.every(Number.isFinite)));
  frames++;
};
vm.runInNewContext(fs.readFileSync('joelbot/slide-park.js','utf8')+'\n'+fs.readFileSync('joelbot/game.js','utf8')+`
view={draw(frame){
  pose(player,frame,smooth);
  paintPark(demo,player,blocksCamera,waterClock);
}};
let tick=0;
function ticks(n){
  for(let i=0;i<n;i++){
    step(1/120);
    if(++tick%4===0)render(1/30);
  }
}



function tap(k){press(k);release(k)}
function until(f){for(let i=0;i<1100&&!f();i++)ticks(1);assert.ok(f(),JSON.stringify({player,flight,combo}))}
const p=player;
function walk(axis,goal){
  const sign=Math.sign(goal-p[axis]);
  if(Math.abs(goal-p[axis])<.3)return;
  const key=axis==='x'?(sign===1?'KeyD':'KeyA'):(sign===1?'KeyS':'KeyW');
  press(key);until(()=>(goal-p[axis])*sign<.24);release(key);ticks(32);
}
function slam(){
  press('Space');ticks(20);press('ControlLeft');until(()=>!airborne);
  release('ControlLeft');release('Space');ticks(134);
}
reset('demo');
Object.assign(p,{x:63,z:-54.4,y:10});airborne=true;press('KeyW');ticks(50);
assert(p.z>demo.fence);tap('KeyE');assert(!demo.opened);
keys.clear();reset('demo');
Object.assign(p,{x:76,z:-11});tap('KeyF');ticks(42);assert(!demo.powered);
Object.assign(p,{x:61.75,z:-54.4});tap('KeyF');ticks(42);assert(!demo.opened);
reset('demo');
walk('z',-4);assert.equal(p.y,.48);assert(!demo.pressed[0]);slam();assert(demo.pressed[0]);assert(Math.abs(p.y-.2)<.001);
walk('x',62);walk('z',-7);tap('KeyE');assert.equal(demo.carrying,'battery');ticks(19);assert(demo.transfer.u>.3);
press('KeyW');ticks(33);assert(p.vz< -2);release('KeyW');ticks(32);
tap('ControlLeft');assert.equal(slide,0);
press('Space');ticks(1);assert(p.vy>6&&p.vy<6.5);release('Space');
// v0.31.2: carrying allows one ground jump; a second Space in the air does nothing.
ticks(16);const vyBefore=p.vy;tap('Space');assert(canDouble&&p.vy<=vyBefore&&flight==='ordinary');
tap('ShiftLeft');tap('ControlLeft');assert(!dashTime&&flight==='ordinary');
until(()=>!airborne);walk('z',-15);tap('KeyE');assert(demo.installed&&demo.transfer.kind==='place');
tap('KeyE');ticks(55);assert(!demo.pressed[1]&&demo.carrying==='plug');
tap('KeyE');assert(!demo.carrying);
walk('z',-7);walk('x',77);slam();assert(demo.pressed[1]);
walk('x',62);walk('z',-15);tap('KeyE');assert.equal(demo.carrying,'plug');
walk('z',-9);press('KeyD');ticks(330);release('KeyD');ticks(30);
assert(demo.taut&&!demo.reaches);tap('KeyE');assert(!demo.carrying);
walk('x',62);walk('z',-15);tap('KeyE');walk('z',-18);walk('x',74);walk('z',-15);tap('KeyE');
// v0.372: the plug seats at the end of a short lift-and-insert; power waits for it.
assert(!demo.connected&&demo.transfer?.kind==='insert'&&demo.carrying==='plug','seating, not yet powered');
until(()=>demo.connected);assert(!demo.carrying&&!demo.transfer);
for(const n of demo.rope)for(const b of demo.posts)assert(Math.hypot(n.x-b.x,n.z-b.z)>=b.r);

assert(!demo.ready());walk('z',-12.3);walk('x',74.7);tap('KeyF');ticks(46);assert(demo.ready());
walk('z',-10);walk('x',84);walk('z',-49);
press('Space');press('KeyW');until(()=>p.z< -51.15);release('KeyW');release('Space');
until(()=>!airborne);assert.equal(p.y,1.25);
press('Space');press('KeyA');until(()=>p.x<81.15);release('KeyA');release('Space');
until(()=>!airborne);ticks(40);
assert(demo.aboard(p)&&!demo.ascent&&!demo.ride);
tap('KeyF');until(()=>demo.ascent);until(()=>!demo.ascent);
assert(airborne&&p.vy>5&&p.y>=demo.height&&!demo.ride);
until(()=>!airborne);ticks(280);assert(demo.aboard(p)&&demo.lift.h===demo.height);
press('Space');press('KeyW');until(()=>p.z> -48.9);release('KeyW');release('Space');
until(()=>demo.ride);
press('KeyA');until(()=>demo.ride>.2);release('KeyA');
press('KeyD');until(()=>demo.ride>.42);release('KeyD');
press('KeyA');until(()=>demo.ride>.63);release('KeyA');
assert(demo.count===9);assert(demo.lowering||demo.lift.h===2.5);
until(()=>demo.ride>.654);tap('Space');until(()=>demo.ride>.78);
assert(demo.coins.at(-1).taken&&!demo.onRail);
press('KeyD');until(()=>demo.launch);release('KeyD');assert.equal(demo.count,13);
until(()=>p.z<demo.fence);assert(p.y>8);
until(()=>demo.across);assert(p.z< -60&&demo.lift.h===2.5);ticks(100);
angle=targetAngle=0;
walk('x',63);walk('z',-57);tap('KeyE');assert(!demo.opened);tap('KeyF');ticks(46);assert(demo.opened);walk('z',-52);
demo.ride=.58;demo.count=0;for(const c of demo.coins)c.taken=false;
until(()=>demo.onRail);assert(!demo.hop);until(()=>demo.launch);assert.equal(demo.count,0);
console.log('Slide repair circuit and return gate passed');
`,sandbox);
console.log(frames,'scene updates verified');
}
run().catch(error=>{console.error(error);process.exitCode=1});
