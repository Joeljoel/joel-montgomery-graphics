// Main opaque Warden machinery behind the actual continuous Summit front
// sandstone faces. No wall collision proxy, shadow culling or distance LOD.
import * as T from './vendor/three.module.min.js';
const ridges=new WeakMap(),bounds=new WeakMap(),box=new T.Box3();
const expected=[[-33.2,20,-111,-91.3,31],[-38.4,18.5,-134,-111,36.5],[-38.4,14.8,-155,-134,42.4]];
const chance=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
// Certify every interior front quad from the actual nonindexed triangles.
// Fixed interior x columns, strictly ordered y rows, shared exact edges and
// positive projected winding imply a continuous x/y graph; the slab encloses
// every point of that graph. Skip both corner columns entirely.
export function certifySummitRidge(g,decks){
 const p=g?.attributes.position;if(g.index||g.groups.length||!p||p.count!==83052||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array))return null;
 const data=p.array,walls=[];let offset=0;
 for(let k=0;k<3;k++){
  const r=decks['t'+(k+1)];if(!r||r.length!==5||r.some((v,i)=>v!==expected[k][i]))return null;
  const [x0,x1,z0,z1,top]=r,base=k?-8:9.3,id=k?k+1:0;
  const nx=Math.max(2,Math.round((x1-x0)/2.1)),nz=Math.max(2,Math.round((z1-z0)/2.1)),loop=2*(nx+nz),ys=[top];
  while(ys.at(-1)>base+.9)ys.push(Math.max(base,ys.at(-1)-(.55+1.5*chance(ys.length,id+3))));if(ys.at(-1)>base)ys.push(base);
  const point=i=>[data[i],data[i+1],data[i+2]],at=(row,col)=>{const i=offset+(row*loop+col)*18;return [point(i),point(i+3),point(i+6),point(i+9),point(i+12),point(i+15)]};
  let left,right,zmin=Infinity,zmax=-Infinity,lo=-Infinity,hi=Infinity;
  for(let row=0;row<ys.length-1;row++)for(let col=1;col<nx-1;col++){
   const [A,D,B,B2,D2,C]=at(row,col);
   if(!same(B,B2)||!same(D,D2)||A[0]!==D[0]||B[0]!==C[0]||!(B[0]>A[0]&&A[1]>D[1]&&B[1]>C[1]))return null;
   if(A[0]!==Math.fround(x0+(x1-x0)*col/nx)||B[0]!==Math.fround(x0+(x1-x0)*(col+1)/nx))return null;
   if(col>1){const [, ,priorB,,,priorC]=at(row,col-1);if(!same(A,priorB)||!same(D,priorC))return null;}
   if(row>0){const [,prevD,,, ,prevC]=at(row-1,col);if(!same(A,prevD)||!same(B,prevC))return null;}
   if(col===1){if(left!==undefined&&left!==A[0])return null;left=A[0]}
   if(col===nx-2){if(right!==undefined&&right!==B[0])return null;right=B[0]}
   for(const q of [A,D,B,C]){if(!q.every(Number.isFinite)||q[2]<z1-.001||q[2]>z1+.225)return null;zmin=Math.min(zmin,q[2]);zmax=Math.max(zmax,q[2]);}
   if(row===0)hi=Math.min(hi,A[1],B[1]);if(row===ys.length-2)lo=Math.max(lo,D[1],C[1]);
  }
  if(!(left<right&&lo<hi&&Math.abs(hi-top)<.001&&Math.abs(lo-base)<.001))return null;
  walls.push(Object.freeze({x0:left+.1,x1:right-.1,y0:lo+.35,y1:hi-.35,z0:zmin-.015,z1:zmax+.025}));
  offset+=(ys.length-1)*loop*18;
 }
 return walls;
}
const plain=(o,g,m)=>o?.constructor===T.Mesh&&o.geometry===g&&o.material===m&&!Array.isArray(m)&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&m.visible&&m.depthTest&&m.depthWrite&&m.colorWrite&&m.depthFunc===T.LessEqualDepth&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.alphaMap&&!m.displacementMap&&!m.polygonOffset&&!m.stencilWrite&&!m.clippingPlanes?.length&&!(m.transmission>0)&&!Object.keys(g.morphAttributes).length&&!g.isInstancedBufferGeometry;
export function registerSummitRidgeOcclusion(scene,o,O,decks){
 const g=o.geometry,p=g.attributes.position,m=o.material;if(!plain(o,g,m)||m.side!==T.FrontSide||!m.isMeshLambertMaterial||m.customProgramCacheKey()!=='onBeforeCompile(){}|splash-sandstone-2')return;
 const walls=certifySummitRidge(g,decks);if(!walls)return;
 ridges.set(scene,{o,g,p,array:p.array,pv:p.version,m,mv:m.version,compile:m.onBeforeCompile,key:m.customProgramCacheKey,O,walls:walls.map(w=>({...w,x0:w.x0+O,x1:w.x1+O}))});
}
function ridgeValid(r){const {o,g,p,m,O}=r,a=o.matrixWorld.elements;return plain(o,g,m)&&o.name==='Summit climb · ridge sandstone'&&o.visible&&g.attributes.position===p&&p.array===r.array&&p.version===r.pv&&m.version===r.mv&&m.onBeforeCompile===r.compile&&m.customProgramCacheKey===r.key&&m.customProgramCacheKey()==='onBeforeCompile(){}|splash-sandstone-2'&&m.side===T.FrontSide&&!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&a[0]===1&&a[5]===1&&a[10]===1&&a[15]===1&&a[12]===O&&a[13]===0&&a[14]===0&&[1,2,3,4,6,7,8,9,11].every(i=>a[i]===0)}
export function ridgeRayCovered(w,eye,b){
 if(!(eye.z>w.z1+.75&&b.max.z<w.z0-.15))return false;
 // Each x/y ray coordinate has extrema at original box corners. Require
 // interior at BOTH slab planes, so the ray crosses the continuous graph.
 for(const z of [w.z0,w.z1])for(const q of [b.min.z,b.max.z]){
  const t=(z-eye.z)/(q-eye.z);if(!(t>0&&t<1))return false;
  if(!(eye.x+t*(b.min.x-eye.x)>w.x0&&eye.x+t*(b.max.x-eye.x)<w.x1&&eye.y+t*(b.min.y-eye.y)>w.y0&&eye.y+t*(b.max.y-eye.y)<w.y1))return false;
 }
 return true;
}
function targetBox(o,g,m){
 if(!plain(o,g,m)||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||!(m.isMeshBasicMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial))return null;
 const p=g.attributes.position,a=o.matrixWorld.elements;if(!p||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||p.usage!==T.StaticDrawUsage||p.version!==0||!a.every(Number.isFinite)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1)return null;
 let c=bounds.get(g);if(!c||c.p!==p||c.array!==p.array){c={p,array:p.array,b:new T.Box3().setFromBufferAttribute(p)};bounds.set(g,c)}
 if(c.b.isEmpty())return null;
 const {min,max}=c.b,ax=Math.max(Math.abs(min.x),Math.abs(max.x)),ay=Math.max(Math.abs(min.y),Math.abs(max.y)),az=Math.max(Math.abs(min.z),Math.abs(max.z));
 const term=i=>Math.abs(a[i])*ax+Math.abs(a[i+4])*ay+Math.abs(a[i+8])*az+Math.abs(a[i+12]),scale=Math.max(term(0),term(1),term(2));
 if(!Number.isFinite(scale)||scale>10000)return null;
 box.copy(c.b).applyMatrix4(o.matrixWorld).expandByScalar(.075+scale*2e-6);return box;
}
function cameraEligible(renderer,scene,camera){
 const eye=camera.position,e=camera.projectionMatrix.elements;
 return !(T.REVISION!=='160'||!camera.isPerspectiveCamera||camera.isArrayCamera||camera.parent||camera.view?.enabled||camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1||camera.near!==.06||camera.far!==235||camera.fov>100||camera.aspect>3||camera.zoom!==1||e[2]||e[3]||e[6]||e[7]||e[11]!==-1||e[15]||e[10]!==-(235+.06)/(235-.06)||e[14]!==-2*235*.06/(235-.06)||Math.abs(e[8])>1||Math.abs(e[9])>1||scene.overrideMaterial||renderer.xr?.isPresenting||renderer.getRenderTarget()||renderer.clippingPlanes.length||renderer.capabilities.precision!=='highp'||renderer.capabilities.logarithmicDepthBuffer||!Number.isFinite(eye.x+eye.y+eye.z)||eye.y<=0||eye.y>=50||eye.z<=-136||eye.z>=180||eye.x<=150||eye.x>=500);
}
export function withSummitRidgeOcclusion(renderer,scene,camera,enabled,draw){
 const r=ridges.get(scene),eye=camera.position;
 if(!r||!enabled||globalThis.__summitRidgeOcclusion===false||!cameraEligible(renderer,scene,camera))return draw();
 const root=scene.children.find(o=>o.name==='Summit Warden ascent pilot');if(!root)return draw();
 const direct=renderer.renderBufferDirect,clear=renderer.clear,clearDepth=renderer.clearDepth,setTarget=renderer.setRenderTarget;let covered=false;
 renderer.clear=function(){if(!renderer.getRenderTarget()&&arguments[1]!==false)covered=false;return clear.apply(this,arguments)};
 renderer.clearDepth=function(){if(!renderer.getRenderTarget())covered=false;return clearDepth.apply(this,arguments)};
 renderer.setRenderTarget=function(target){if(target!==renderer.getRenderTarget())covered=false;return setTarget.apply(this,arguments)};
 renderer.renderBufferDirect=function(cam,world,g,m,o,group){
  if(cam!==camera||world!==scene||renderer.getRenderTarget()||group||globalThis.__summitRidgeOcclusion===false)return direct.apply(this,arguments);
  if(o===r.o){const list=renderer.renderLists.get(scene,0),valid=cameraEligible(renderer,scene,camera)&&ridgeValid(r)&&!!list&&!list.transmissive.length&&list.opaque.some(x=>x.object===o&&x.geometry===g&&x.material===m&&!x.group),info=renderer.info.render,a=info.calls,b=info.triangles;const out=direct.apply(this,arguments);covered=valid&&info.calls-a===1&&info.triangles-b===r.p.count/3;return out;}
  if(covered){let p=o.parent;while(p&&p!==root&&p!==scene)p=p.parent;if(p===root){const b=targetBox(o,g,m);if(b&&r.walls.some(w=>ridgeRayCovered(w,eye,b)))return;}}
  return direct.apply(this,arguments);
 };
 try{return draw()}finally{renderer.renderBufferDirect=direct;renderer.clear=clear;renderer.clearDepth=clearDepth;renderer.setRenderTarget=setTarget}
}
