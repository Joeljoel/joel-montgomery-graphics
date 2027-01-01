import * as T from './vendor/three.module.min.js';
import {registerPortLOD,matchesPortLOD,useLowPorts,drawingLowPorts,drawPortRange} from './pressure-port-lod.js?v=0.1731.0-dev';

// Main-pass rejection always uses the original certified boxes.
const sources=new WeakMap(),margin=.08,rigid=Symbol.for('joelbot.occlusionRigid');
const returnCounts=new Set(['1872/8940','15848/84156','624/1788']);
function noMorph(attributes){
 for(const key in attributes)if(Object.hasOwn(attributes,key))return false;
 return true;
}
function eligible(o,g,m){
 const p=g?.attributes.position,ix=g?.index;
 return !!p&&!!ix&&p.itemSize===3&&!p.normalized&&p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&
  !g.groups.length&&noMorph(g.morphAttributes)&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  !Array.isArray(m)&&!!m&&!m.transparent&&m.opacity===1&&m.depthTest&&m.depthWrite&&m.colorWrite&&
  !m.wireframe&&!m.displacementMap&&!m.polygonOffset&&!m.stencilWrite&&!m.clippingPlanes?.length&&
  (m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile[rigid]===true)&&
  !o.customDepthMaterial&&!o.customDistanceMaterial&&!o.isSkinnedMesh;
}
function snapshot(o,kind,boxes){
 const g=o.geometry,p=g.attributes.position,ix=g.index,m=o.material,whole=new T.Box3();
 for(const box of boxes)whole.union(box);
 if(whole.isEmpty()||boxes.some(b=>b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)))return;
 const s={kind,g,p,ix,m,compile:m.onBeforeCompile,cacheKey:m.customProgramCacheKey,materialVersion:m.version,side:m.side,
  pv:p.version,iv:ix.version,pc:p.count,ic:ix.count,pa:p.array,ia:ix.array,
  im:o.instanceMatrix,imv:o.instanceMatrix?.version,ima:o.instanceMatrix?.array,count:o.count,icColor:o.instanceColor,
  matrices:kind==='ports'?new Float32Array(o.instanceMatrix.array):null,whole,boxes};
 if(kind==='ports')registerPortLOD(o,s);
 sources.set(o,s);
}
// The loaded 480-triangle authored metal port, not a moving spray or shadow
// caster. Preserve its original batches and exact immutable instance order.
export function registerPressurePortBounds(o){
 const g=o?.geometry,m=o?.material;if(!o?.isInstancedMesh||o.name!=='Pressure ports'||o.castShadow||o.receiveShadow||
  !eligible(o,g,m)||!m.isMeshStandardMaterial||o.instanceColor||o.morphTexture||g.attributes.position.count!==816||g.index.count!==1440||!Number.isInteger(o.count)||o.count<1||o.count>16)return;
 const local=new T.Box3().setFromBufferAttribute(g.attributes.position),matrix=new T.Matrix4(),boxes=[];
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,matrix);if(!matrix.elements.every(Number.isFinite))return;
  boxes.push(local.clone().applyMatrix4(matrix));
 }
 snapshot(o,'ports',boxes);
}
// Only the current wide-layout return skins, not rails, wet film, moving
// props, or authored replacements. Generate exact indexed bounds in bounded
// startup slices; no geometry uploads or allocations on the draw path.
export function* registerSummitReturnBounds(o){
 const g=o?.geometry,m=o?.material;if(!o?.isMesh||o.isInstancedMesh||!eligible(o,g,m))return;
 const p=g.attributes.position,ix=g.index;
 if(!returnCounts.has(p.count+'/'+ix.count)||!m.isMeshPhongMaterial)return;
 const boxes=[],part=512*3,point=new T.Vector3();
 for(let start=0;start<ix.count;start+=part){
  const box=new T.Box3();
  for(let j=start;j<Math.min(ix.count,start+part);j++){
   const k=ix.getX(j);if(k<0||k>=p.count)return;
   point.fromBufferAttribute(p,k);if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.z))return;
   box.expandByPoint(point);
  }
  boxes.push(box);yield;
 }
 snapshot(o,'return',boxes);
}
function valid(o,g,m,s){
 // Only the exact registered pair can present a finite prefix. Continue
 // validating the original source, including its stock infinite range.
 if(s.lod){
  if(g!==o.geometry||!matchesPortLOD(s,g)||!noMorph(g.morphAttributes))return false;
  g=s.g;
 }
 return s.g===g&&s.p===g.attributes.position&&s.ix===g.index&&s.m===m&&s.compile===m.onBeforeCompile&&
  s.cacheKey===m.customProgramCacheKey&&s.materialVersion===m.version&&s.side===m.side&&s.pa===s.p.array&&s.ia===s.ix.array&&
  s.pv===s.p.version&&s.iv===s.ix.version&&s.pc===s.p.count&&s.ic===s.ix.count&&eligible(o,g,m)&&
  (s.kind==='ports'?o.isInstancedMesh&&!o.castShadow&&!o.receiveShadow&&o.instanceMatrix===s.im&&o.instanceMatrix.version===s.imv&&o.instanceMatrix.array===s.ima&&o.count===s.count&&o.instanceColor===s.icColor&&!o.morphTexture:
    !o.isInstancedMesh&&o.constructor===T.Mesh);
}
const proj=new T.Matrix4(),frustum=new T.Frustum(),worldBox=new T.Box3();
function misses(f,local,matrix){worldBox.copy(local).applyMatrix4(matrix).expandByScalar(margin);return !f.intersectsBox(worldBox)}
function originalMatrices(s){
 for(let i=0;i<s.matrices.length;i++)if(s.matrices[i]!==s.ima[i])return false;
 return true;
}
function outside(o,s,f){
 if(misses(f,s.whole,o.matrixWorld))return true;
 for(let i=0;i<s.boxes.length;i++)if(!misses(f,s.boxes[i],o.matrixWorld))return false;
 return true;
}
function certified(o,g,m,s){
 return valid(o,g,m,s)&&o.matrixWorld.elements.every(Number.isFinite);
}
// Require the exact original matrix words before rejecting or reducing.
export function summitMainMiss(o,g,m,f){
 const s=sources.get(o);
 return !!s&&certified(o,g,m,s)&&outside(o,s,f)&&(!s.matrices||originalMatrices(s));
}
export function withSummitMainFrustum(renderer,scene,camera,draw){
 if(globalThis.__summitMainFrustum===false||!camera.isPerspectiveCamera||camera.isArrayCamera||camera.parent||
    renderer.xr?.isPresenting||renderer.getRenderTarget()||scene.overrideMaterial||renderer.capabilities?.logarithmicDepthBuffer||
    renderer.clippingPlanes?.length||camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1)return draw();
 const direct=renderer.renderBufferDirect;
 let ready=false;
 renderer.renderBufferDirect=function(cam,world,g,m,o,group){
  if(drawingLowPorts())return drawPortRange(direct,this,cam,world,g,m,o,group);
  if(cam===camera&&world===scene&&!group&&!renderer.getRenderTarget()&&sources.has(o)){
   if(!ready){
    if(!camera.projectionMatrix.elements.every(Number.isFinite)||!camera.matrixWorldInverse.elements.every(Number.isFinite))return direct.call(this,cam,world,g,m,o,group);
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));ready=true
   }
   const s=sources.get(o);
   if(certified(o,g,m,s)){
    if(outside(o,s,frustum)){
     if(!s.matrices||originalMatrices(s))return;
    }else if(s.lod&&group===null&&this===renderer&&useLowPorts(renderer,scene,camera,o,s)&&originalMatrices(s)){
     return drawPortRange(direct,this,cam,world,g,m,o,group);
    }
   }
  }
  return direct.call(this,cam,world,g,m,o,group);
 };
 try{return draw()}finally{renderer.renderBufferDirect=direct}
}
