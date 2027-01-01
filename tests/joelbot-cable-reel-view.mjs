// v0.374 quick-reel view: the real game (greybox) drives the real Joelbot rig and the shared supply
// view during a reel. Arms only: body, head and facing hold still while one arm cranks a full
// circle; the plug is drawn at the reeling end; the battery cell is never moved by the reel.
import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const {robot}=await import(process.cwd()+'/joelbot/models.js');
const {supplyView}=await import(process.cwd()+'/joelbot/demo.js');
const T=await import(process.cwd()+'/joelbot/vendor/three.module.min.js');
const scene=new T.Scene(),pose=robot(scene);
const get=n=>scene.getObjectByName(n);
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const frames=[];
let record=null;
const sandbox={box:{},console,assert,navigator:{getGamepads:()=>[]},isSecureContext:true,
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){},blur(){},showModal(){},close(){}},querySelectorAll:()=>[],addEventListener(){}},
  URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},performance,onkeydown:null,onkeyup:null,onblur:null,
  start:({player,smooth})=>({resize(){},draw(s){
    pose(player,s,smooth);scene.updateMatrixWorld(true);
    scene.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite),m.name));
    if(record)record(s);
  }})};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
startGame(start,()=>{});
function tick(n){for(let i=0;i<n;i++){step(1/120);if(i%2===0)render(1/60)}}
function at(x,y,z,face=0){keys.clear();flight='ordinary';Object.assign(player,{x,y,z,vx:0,vy:0,vz:0,face});angle=targetAngle=0;airborne=false;tick(3)}
function tap(k){press(k);release(k)}
box.api={tick,at,tap,reset:id=>reset(id),get demo(){return demo},player};`,sandbox);
const G=sandbox.box.api,g=G.demo,p=G.player;
G.reset('greybox');G.tick(6);
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// The raft supply view, wrapped exactly as greybox-view.js wraps it.
const raft=supplyView(scene,scene,Object.create(g,{bank:{value:g.reel},carrying:{get:()=>g.carrying==='plug'&&!g.plugFrom?'plug':null},transfer:{get:()=>g.transfer}}),scene,p);
// Lay the lead along the bank and drop it, then stand partway along it.
const R=g.reel;
G.at(R.x,12,R.z+1.2,Math.PI);G.tap('KeyE');G.tick(5);assert(g.carrying==='plug');
for(const [x,z] of [[R.x+4,R.z+.9],[R.x+10,R.z+1.4]]){
  for(let i=0;i<800;i++){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.02)break;const s=Math.min(.09,d);p.x+=dx/d*s;p.z+=dz/d*s;p.face=Math.atan2(dx,dz);G.tick(1)}
}
G.tap('KeyE');G.tick(60);
const m={x:R.x+5,z:R.z+1.1},n=g.rope.reduce((a,b)=>near(b,m)<near(a,m)?b:a);
G.at(n.x,12,n.z+.85,Math.PI);G.tick(40);   // settle the stand pose (well before the idle look at 1.6 s)
const rel=name=>{const root=get('Joelbot').getWorldQuaternion(new T.Quaternion()).invert();return new T.Euler().setFromQuaternion(root.multiply(get(name).getWorldQuaternion(new T.Quaternion())),'YXZ')};
const sample=s=>({yaw:get('Joelbot').rotation.y,body:rel('Chassis'),flip:rel('Flip'),head:rel('Helmet'),
  crank:{x:get('LeftArm').rotation.x,z:get('LeftArm').rotation.z},guide:{x:get('RightArm').rotation.x,z:get('RightArm').rotation.z},kind:s.transfer?.kind,u:s.transfer?.u});
record=s=>frames.push(sample(s));
G.tick(4);
const idle=frames.at(-1);frames.length=0;
const cellBefore=(raft(),scene.children.find(o=>o.children.length>=8&&o.position.distanceTo(new T.Vector3(R.x,12+1.67,R.z))<.01)?.position.clone());
G.tap('KeyE');
assert.equal(g.transfer?.kind,'reel','reel started');
let plugChecks=0;
while(g.transfer){
  G.tick(2);
  if(g.transfer&&g.loose){
    raft();
    const {plug}=raft.parts,e=g.plugAt();
    assert(plug.visible&&Math.hypot(plug.position.x-e.x,plug.position.z-e.z)<1e-6,'plug drawn at the reeling end');
    plugChecks++;
  }
}
const reel=frames.filter(f=>f.kind==='reel');
assert(reel.length>=20,'reel frames '+reel.length);
// Arms only: body, flip pivot, head and facing stay where they were.
for(const f of reel){
  // .06 covers the idle breath; a body spin or the old place/insert bend would be far larger.
  for(const k of ['body','flip','head'])for(const a of ['x','y','z'])assert(Math.abs(f[k][a]-idle[k][a])<.06,k+'.'+a+' moved '+(f[k][a]-idle[k][a]).toFixed(3));
}
// Facing: one short turn toward the handoff point at the start, then held (no spin).
const yawEnd=reel.at(-1).yaw,turned=Math.abs(yawEnd-idle.yaw);
assert(turned<Math.PI/2,'only a face-the-lead turn '+turned.toFixed(2));
for(const f of reel.slice(Math.ceil(reel.length/3)))assert(Math.abs(f.yaw-yawEnd)<.02,'no body spin '+(f.yaw-yawEnd).toFixed(3));
// The crank arm sweeps a big circle: wide in both axes and winding round more than once.
const settled=reel.slice(6);
const span=k=>Math.max(...settled.map(f=>f.crank[k]))-Math.min(...settled.map(f=>f.crank[k]));
assert(span('x')>1.2&&span('z')>.7,'big circle '+span('x').toFixed(2)+' x '+span('z').toFixed(2));
const cx=settled.reduce((a,f)=>a+f.crank.x,0)/settled.length,cz=settled.reduce((a,f)=>a+f.crank.z,0)/settled.length;
let wind=0;
for(let i=1;i<settled.length;i++){
  const a=Math.atan2(settled[i-1].crank.z-cz,settled[i-1].crank.x-cx),b=Math.atan2(settled[i].crank.z-cz,settled[i].crank.x-cx);
  wind+=Math.atan2(Math.sin(b-a),Math.cos(b-a));
}
assert(Math.abs(wind)>Math.PI*2*1.1,'crank winds round '+(wind/Math.PI/2).toFixed(2)+' turns');
const gx=Math.max(...settled.map(f=>f.guide.x))-Math.min(...settled.map(f=>f.guide.x));
assert(gx<.25,'guide arm steady '+gx.toFixed(2));
// Ends in the carry pose, and the battery cell never moved.
G.tick(60);
assert(g.carrying==='plug');
const after=frames.at(-1);
assert(Math.abs(after.crank.x-after.guide.x)<.35,'both arms back to the carry '+[after.crank.x,after.guide.x].map(v=>v.toFixed(2)));
raft();
const cellAfter=scene.children.find(o=>o.children.length>=8&&o.position.distanceTo(new T.Vector3(R.x,12+1.67,R.z))<.01)?.position.clone();
assert(cellBefore&&cellAfter&&cellBefore.distanceTo(cellAfter)<1e-9,'battery cell untouched by the reel');
console.log('cable-reel-view passed: '+reel.length+' reel frames, '+plugChecks+' plug-at-end checks, crank '+(Math.abs(wind)/Math.PI/2).toFixed(2)+' turns over '+span('x').toFixed(2)+' x '+span('z').toFixed(2)+' rad, body/flip/head within .06 of idle, one '+turned.toFixed(2)+' rad face turn then held, guide arm '+gx.toFixed(2)+', back to carry');
