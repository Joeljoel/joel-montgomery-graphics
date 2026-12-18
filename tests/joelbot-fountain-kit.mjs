// v0.392 draft Basin Plaza fountain: the real greybox view builds clear water driven by the
// unchanged state curve, keeps the procedural basin when Fountain.glb is missing, swaps to the
// kit when it loads, and changes no collision, guest route or Summit runoff landing.
import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const root=process.cwd();
for(const ev of ['uncaughtException','unhandledRejection'])process.on(ev,e=>{console.error(ev,String(e?.message||e).slice(0,300),String(e?.stack||'').split('\n').slice(1,6).map(l=>l.slice(-140)).join('\n'));process.exit(1)});
const T=await import(root+'/joelbot/vendor/three.module.min.js');
const canvas={clientWidth:1000,clientHeight:700,width:1,height:1,style:{},getContext:()=>new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?()=>({data:new Uint8ClampedArray(4*1024*1024),width:1024,height:1024}):()=>{}, set:()=>true})};
const doc={createElement:()=>({...canvas}),querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){},blur(){},showModal(){},close(){}},querySelectorAll:()=>[],addEventListener(){}};
globalThis.document=doc;globalThis.ProgressEvent??=class extends Event{constructor(t,o={}){super(t);Object.assign(this,o)}};globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:()=>{}})}};
// Serve only Fountain.glb, and only when allowed. Every other optional asset stays procedural.
let serve=false;const warned=[];console.warn=(...x)=>warned.push(x.map(String).join(' '));
globalThis.fetch=async req=>{
  const url=new URL(req.url||req);
  if(serve&&url.pathname.endsWith('/assets/Fountain.glb'))return new Response(fs.readFileSync(url.pathname),{status:200});
  return new Response('',{status:404,statusText:'Not Found'});
};
const sandbox={box:{},console,assert,navigator:{getGamepads:()=>[]},isSecureContext:true,
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:doc,
  URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},performance,onkeydown:null,onkeyup:null,onblur:null,
  start:({player})=>({resize(){},draw(){}})};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
startGame(start,()=>{});
function tick(n){for(let i=0;i<n;i++){step(1/120);if(i%2===0)render(1/60)}}
box.api={tick,reset:id=>reset(id),get demo(){return demo},player};`,sandbox);
const G=sandbox.box.api;G.reset('greybox');G.tick(6);
const d=G.demo,f=d.fountain,O=d.origin;
const route=a=>a.route?[0,.13,.29,.41,.58,.77,.9].map(u=>{const p=a.route.at?.(u*(a.route.length||1));return p?[+p.x.toFixed(4),+p.z.toFixed(4)]:null}):null;
const snapshot=()=>JSON.stringify([f.x,f.z,f.w,f.d,f.h,f.radius,f.thickness,d.platforms.slice(0,12).map(b=>[b.kind,b.x,b.z,b.w,b.d,b.h]),
  d.platforms.length,d.kids.pad,d.npcLoop,d.crowd.agents.length,d.orange.next.track.at(-1)]);
const before=snapshot();
const {greyboxView}=await import(root+'/joelbot/greybox-view.js');
const {fountainWater,fountainKitNames}=await import(root+'/joelbot/fountain-kit.js');
const camera=new T.PerspectiveCamera(60,1.5,.1,500);camera.position.set(O,20,30);camera.updateMatrixWorld(true);
const noWater=()=>Object.assign(()=>{},{height:()=>0,lanes:new Map()});
const settle=()=>new Promise(r=>setTimeout(r,400));
const find=(scene,name)=>{let hit=null;scene.traverse(o=>{if(!hit&&o.name===name)hit=o});return hit};

// 1. Missing kit: procedural basin and beds stay, water is built and animated.
const missing=new T.Scene();
const draw=greyboxView(missing,d,G.player,()=>noWater(),()=>null);
await settle();
assert.equal(snapshot(),before,'collision, routes and runoff course unchanged by the view');
assert(warned.some(w=>w.includes('Keeping procedural Fountain')),'missing GLB reported and kept procedural');
assert(!find(missing,'Fountain asset'),'no kit when the file is missing');
const water=find(missing,'Fountain water'),pool=find(missing,'Fountain pool');
assert(water&&pool,'clear water built');
assert(pool.material.transparent&&pool.material.opacity<.75&&pool.material.map,'pool is translucent and rippled');
missing.updateMatrixWorld(true);
const pb=new T.Box3().setFromObject(pool);
assert(Math.abs(pb.min.y-(f.h+fountainWater.pool))<1e-5,'basin water sits '+fountainWater.pool+' above the walkable top');
assert(Math.hypot(pb.max.x-f.x,0)<=3.11&&pb.max.x-f.x>3.0,'pool stays inside the coping');
// 2. States. Running (no opening save): full flow.
const S=(time,cut)=>({time,elapsed:time,hideSlides:false,free:false,cut});
d.evac.restore(null);draw(S(5),camera);
const parts=()=>({jets:find(missing,'Fountain jets 0').visible&&find(missing,'Fountain jets 1').visible,
  spout:find(missing,'Fountain spout').visible,crown:find(missing,'Fountain crown').visible,
  splash:find(missing,'Fountain splashes').visible,pool:pool.visible});
assert.deepEqual(parts(),{jets:true,spout:true,crown:true,splash:true,pool:true},'running fountain fully on');
const offset0=pool.material.map.offset.x;draw(S(7),camera);assert(pool.material.map.offset.x!==offset0,'caustics drift');
// Offline after the opening (any saved plaza mask): fountain stopped, standing water stays.
d.evac.restore(63);draw(S(9),camera);
assert.deepEqual(parts(),{jets:false,spout:false,crown:false,splash:false,pool:true},'offline fountain stopped with standing water');
d.evac.restore(0);draw(S(9.5),camera);assert.equal(parts().spout,false,'interrupted opening also stopped');
// Intro cut: the same curve from fully on to fully off, with shutdown drips.
d.evac.restore(null);
const seq=[0,.2,.5,.9,1,1.4,2.2,3.5].map(a=>{draw(S(11+a,{fountain:a,drain:1}),camera);return [a,parts().spout,parts().jets,find(missing,'Fountain splashes').visible]});
assert.deepEqual(seq[0].slice(1),[true,true,true],'cut starts running');
assert.deepEqual(seq.at(-1).slice(1),[false,false,false],'cut ends stopped');
assert(seq.some(([a,sp,j])=>!sp&&j),'spout stops before the rim jets, as in v0.391');
// Resume: clearing the save restores full flow in the same session.
d.evac.restore(null);draw(S(20),camera);assert.deepEqual(parts(),{jets:true,spout:true,crown:true,splash:true,pool:true},'resumes');
// 3. Summit runoff still lands in the basin water, clear of the tiers.
const runoff=find(missing,'Summit runoff');assert(runoff,'runoff present');
runoff.updateMatrixWorld(true);
let low=1e9,reach=0;const v=new T.Vector3();
runoff.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
  if(v.y<low){low=v.y;reach=Math.hypot(v.x-f.x,v.z-f.z)}}});
assert(Math.abs(low-(f.h+.05))<.02,'runoff lands on the basin water: '+low);
assert(reach>1.62&&reach<fountainWater.basin.r,'runoff landing inside the basin, beyond the curtain: '+reach.toFixed(2));
assert.equal(snapshot(),before,'unchanged after state changes');

const stage=s=>process.env.FK_DEBUG&&process.stderr.write(s+'\n');
stage('states ok');
// 4. Kit geometry: walk lanes clear, beds inside the existing sectors, grates flush.
const {GLTFLoader}=await import(root+'/joelbot/vendor/GLTFLoader.js');
const glb=fs.readFileSync(root+'/joelbot/assets/Fountain.glb');
const gltf=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
let tris=0,draws=0,worst={lane:0,bed:0,basin:0,top:0};
for(const name of fountainKitNames){
  const m=gltf.scene.getObjectByName(name);
  assert(m?.isMesh&&m.geometry.attributes.color,'kit mesh '+name);draws++;
  m.updateMatrixWorld(true);
  const p=m.geometry.attributes.position;tris+=m.geometry.index?m.geometry.index.count/3:p.count/3;
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    // Angular distance from the nearest diagonal (bed centre lines).
    const r=Math.hypot(v.x,v.z),a=Math.atan2(-v.z,v.x),q=Math.PI/2,fold=((a-Math.PI/4)%q+q)%q,diag=Math.min(fold,q-fold);
    worst.top=Math.max(worst.top,v.y);
    if(r<=3.62){worst.basin=Math.max(worst.basin,r);continue}
    if(v.y>.035){
      // Above flush height only inside the four diagonal beds.
      assert(diag<=.47&&r>=4.3&&r<=6.1,`${name} rises ${v.y.toFixed(3)} at r ${r.toFixed(2)} off the beds`);
      worst.bed=Math.max(worst.bed,v.y);
    }else worst.lane=Math.max(worst.lane,v.y);
    assert(r<=6.1,'nothing beyond the bed kerbs: '+r);
  }
}
assert(worst.top<=4.2,'kit below the spout start: '+worst.top);
// v0.391 hub-garden fan blooms topped out near 1.07 above the paving.
assert(worst.bed<=1.08,'planting no taller than before: '+worst.bed);
assert(worst.lane<=.035,'grates flush: '+worst.lane);
assert(tris<60000,'triangle budget '+tris);
// Sculpture envelope: nothing beyond the old bowls above the basin, so the runoff ring stays open.
for(const name of ['Sandstone','Glaze']){
  const m=gltf.scene.getObjectByName(name),p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.y>1.0)assert(Math.hypot(v.x,v.z)<=1.48,name+' tier beyond 1.48 at y '+v.y)}
}

// 5. Loaded kit: replaces the procedural basin, trim and beds; water unchanged.
stage('geometry ok');
serve=true;
// The same install path greybox-view.js calls, with the view's three fallback groups.
const {fountainArt}=await import(root+'/joelbot/fountain-kit.js');
const holder=new T.Group(),fallbacks=['stone','beds','trim'].map(n=>{const o=new T.Group();o.name=n;holder.add(o);return o});
await fountainArt(holder,f.x,d.heights.plaza,f.z,fallbacks,null);
const asset=find(holder,'Fountain asset');
assert(asset,'kit installed when the file is served');
holder.updateMatrixWorld(true);
const ab=new T.Box3().setFromObject(asset);
assert(Math.abs((ab.min.x+ab.max.x)/2-f.x)<.05&&Math.abs((ab.min.z+ab.max.z)/2-f.z)<.05,'kit centred on the collider');
assert(Math.abs(ab.max.y-(d.heights.plaza+worst.top))<.01,'kit sits on the plaza');
assert.deepEqual(fallbacks.map(o=>o.visible),[false,false,false],'basin, beds and glazed trim fallbacks retired');
// A failed load leaves every fallback visible.
serve=false;const keep=[new T.Group(),new T.Group()];await fountainArt(new T.Group(),0,0,0,keep,null);
assert.deepEqual(keep.map(o=>o.visible),[true,true],'missing file keeps fallbacks');
// Delayed: the water runs before the kit arrives and continues afterwards in the live view.
d.evac.restore(null);draw(S(30),camera);assert(find(missing,'Fountain spout').visible,'water runs without the kit');
assert.equal(snapshot(),before,'unchanged after the kit loads');
console.log('fountain-kit passed:',JSON.stringify({draws,tris,worst,runoffReach:+reach.toFixed(2),cut:seq.map(s=>s.slice(0,3))}));
process.exit(0);
