// v0.375 raft-crossing water: the real greybox view builds a translucent rippled sheet over a visible
// submerged roller floor, with no change to the chute's collision beds, rafts or hazard height.
import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const T=await import(process.cwd()+'/joelbot/vendor/three.module.min.js');
const canvas={clientWidth:1000,clientHeight:700,width:1,height:1,style:{},getContext:()=>new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?()=>({data:new Uint8ClampedArray(4*1024*1024),width:1024,height:1024}):()=>{}, set:()=>true})};
const doc={createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){},blur(){},showModal(){},close(){}},querySelectorAll:()=>[],addEventListener(){}};
globalThis.document=doc;globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:()=>{}})}};
const sandbox={box:{},console,assert,navigator:{getGamepads:()=>[]},isSecureContext:true,
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:doc,
  URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},performance,onkeydown:null,onkeyup:null,onblur:null,
  start:({player})=>({resize(){},draw(){}})};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
startGame(start,()=>{});
function tick(n){for(let i=0;i<n;i++){step(1/120);if(i%2===0)render(1/60)}}
box.api={tick,reset:id=>reset(id),get demo(){return demo},player};`,sandbox);
const G=sandbox.box.api;G.reset('greybox');G.tick(6);
const d=G.demo,CH=d.hillside.chute;
const snapshot=()=>JSON.stringify([d.hillside.chuteBed.h,CH.surface,CH.top,CH.z0,CH.z1,CH.x0,CH.x1,CH.feed,CH.flat,CH.outlet,CH.rafts.map(r=>[r.w,r.h,r.thickness,r.phase,r.lane.v]),d.hillside.railings.map(r=>[r.x,r.z,r.h]),CH.dividers.map(r=>[r.x,r.z,r.h])]);
const before=snapshot();
const {greyboxView}=await import(process.cwd()+'/joelbot/greybox-view.js');
const scene=new T.Scene();
const noWater=()=>Object.assign(()=>{},{height:()=>0,lanes:new Map()});
const draw=greyboxView(scene,d,G.player,()=>noWater(),()=>null);
assert.equal(snapshot(),before,'chute physics data unchanged by the view');
const sheet=[],floor=[];
scene.traverse(o=>{
  if(o.isInstancedMesh&&o.name==='Raft crossing floor rollers')floor.push(o);
  if(o.isMesh&&o.name==='Raft crossing water')sheet.push(o);
});
assert.equal(sheet.length,1,'one translucent crossing sheet');
const m=sheet[0].material;
assert(m.transparent&&m.opacity>.45&&m.opacity<.75&&m.map,'semi-transparent, rippled');
scene.updateMatrixWorld(true);
const box=new T.Box3().setFromObject(sheet[0]);
assert(Math.abs(box.max.y-CH.surface)<1e-6,'surface height unchanged');
assert(Math.abs(box.min.y-CH.surface)<1e-6,'no vertical water faces');
assert(Math.abs(box.min.x-CH.x0-d.origin)<1e-5&&Math.abs(box.max.x-CH.flat.x1-d.origin)<1e-5,'full flat reach');
assert(box.min.z>CH.z0&&box.max.z<CH.z1&&box.min.z<=CH.z0+.3&&box.max.z>=CH.z1-.3,'water meets both retaining walls');
assert.equal(m.side,T.DoubleSide,'surface also visible from below');
assert.equal(floor.length,1,'one instanced roller floor');
const fb=new T.Box3().setFromObject(floor[0]);
const rollerTop=fb.max.y;
assert(rollerTop<CH.top-1.2&&rollerTop<CH.surface-1,'floor visibly below the surface');
assert(Math.abs(rollerTop-d.hillside.chuteBed.h)<1e-5,'roller crowns at the real dive floor');
assert(fb.min.x>=box.min.x&&fb.max.x<=box.max.x&&fb.min.z>=box.min.z&&fb.max.z<=box.max.z,'drums stay within water');
assert(floor[0].count===22,'rollers fill the crossing: '+floor[0].count);
// Raft hulls (underside about 1.4 below the deck, 0.33 bob) clear the rollers.
for(const r of CH.rafts)assert(CH.top-r.thickness-.4>rollerTop,'loaded raft clears the rollers');
// The floor adds no beds, supports or platforms.
assert.equal(snapshot(),before,'still unchanged after drawing');
const camera=new T.PerspectiveCamera(60,1.5,.1,500);camera.position.set(0,20,0);camera.updateMatrixWorld(true);
const before0=m.map.offset.x;
draw({time:3,elapsed:3,hideSlides:false,free:false},camera);
assert(m.map.offset.x>before0,'glints travel west along the chute');
assert.equal(snapshot(),before,'still unchanged after a draw');
console.log('chute-water passed: translucent sheet (opacity',m.opacity+'), ripple map drifting,',floor[0].count,'instanced rollers, roller top y',rollerTop.toFixed(2),'vs surface',CH.surface,'; chute beds, rafts and rails unchanged');
process.exit(0);
