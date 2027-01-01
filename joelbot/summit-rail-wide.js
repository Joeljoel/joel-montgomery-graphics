import * as T from './vendor/three.module.min.js';
// Exact rigid Leg A frame only. The observed r160 wide plane is the left
// clip plane; bounding sphere/AABB overlap does not imply triangles reach it.
const AX=.5144957554275266, AY=0, AZ=.8574929257125442;
const BOUNDS=[158.8725128173828,12.30324935913086,-155.9095458984375,308.5235595703125,50.62956619262695,25.615034103393555];
const registry=new WeakMap();
const plain=a=>!!a&&!a.isInterleavedBufferAttribute&&!a.isInstancedBufferAttribute;
const snap=a=>({ref:a,array:a.array,version:a.version,count:a.count,itemSize:a.itemSize,normalized:a.normalized});
const current=(a,s)=>plain(a)&&a===s.ref&&a.array===s.array&&a.version===s.version&&a.count===s.count&&a.itemSize===s.itemSize&&a.normalized===s.normalized;
const rigid=o=>o?.constructor===T.Mesh&&!o.customDepthMaterial&&!o.customDistanceMaterial&&o.onBeforeShadow===T.Object3D.prototype.onBeforeShadow&&o.onAfterShadow===T.Object3D.prototype.onAfterShadow;
function full(g){if(!g?.index||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.groups.length)return false;for(const k in g.morphAttributes)return false;return true;}
const solid=m=>m?.constructor===T.MeshPhongMaterial&&m.visible&&!m.transparent&&m.opacity===1&&m.side===T.FrontSide&&m.shadowSide==null&&!m.map&&!m.alphaMap&&!m.alphaTest&&!m.alphaHash&&!m.displacementMap&&!m.wireframe&&!m.clippingPlanes?.length&&!m.clipShadows&&m.depthTest&&m.depthWrite&&m.depthFunc===T.LessEqualDepth;
const identity=new T.Matrix4();
export function registerSummitRail(o){
 const g=o?.geometry,a=g?.attributes.position,i=g?.index;
 if(!rigid(o)||!o.parent||!o.castShadow||!full(g)||!solid(o.material)||!plain(a)||!plain(i)||!(a.array instanceof Float32Array)||a.normalized||a.itemSize!==3||a.count!==66961||i.count!==359940||i.itemSize!==1||i.normalized)return;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let max=-Infinity;
 for(let j=0;j<a.array.length;j+=3){
  const x=a.array[j],y=a.array[j+1],z=a.array[j+2];if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return;
  lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);lo[2]=Math.min(lo[2],z);
  hi[0]=Math.max(hi[0],x);hi[1]=Math.max(hi[1],y);hi[2]=Math.max(hi[2],z);
  max=Math.max(max,AX*x+AY*y+AZ*z);
 }
 if(![...lo,...hi].every((x,j)=>x===BOUNDS[j])||!Number.isFinite(max))return;
 registry.set(o,{g,p:snap(a),i:snap(i),m:o.material,version:o.material.version,parent:o.parent,max,abs:lo.map((x,j)=>Math.max(Math.abs(x),Math.abs(hi[j])))});
}
const prevR=new Array(8),prevS=new Array(8),prevC=new Array(8);
let scopeR=null,scopeS=null,scopeC=null,scopeDepth=0;
export function beginSummitRailWide(r,s,c,enabled){
 const level=scopeDepth++,active=level<prevR.length&&enabled&&globalThis.__summitRailWide!==false&&c?.isPerspectiveCamera&&!c.isArrayCamera&&!c.parent&&!r.xr?.isPresenting&&!r.getRenderTarget()&&!s.overrideMaterial&&!r.clippingPlanes?.length&&!r.localClippingEnabled;
 if(level<prevR.length){prevR[level]=scopeR;prevS[level]=scopeS;prevC[level]=scopeC}
 scopeR=active?r:null;scopeS=active?s:null;scopeC=active?c:null;
 return level;
}
export function endSummitRailWide(level){
 if(level!==scopeDepth-1){scopeDepth=0;scopeR=scopeS=scopeC=null;prevR.fill(null);prevS.fill(null);prevC.fill(null);return}
 scopeDepth=level;
 if(level<prevR.length){scopeR=prevR[level];scopeS=prevS[level];scopeC=prevC[level];prevR[level]=prevS[level]=prevC[level]=null}
 else scopeR=scopeS=scopeC=null;
}
export function summitRailOutside(o,r,s,view,wide){
 const q=registry.get(o);if(!q||scopeR!==r||scopeS!==s||scopeC!==view||globalThis.__summitRailWide===false||!o.visible||!o.castShadow||o.geometry!==q.g||o.material!==q.m||q.m.version!==q.version||o.parent!==q.parent||!rigid(o)||!full(q.g)||!solid(q.m)||!current(q.g.attributes.position,q.p)||!current(q.g.index,q.i)||!o.matrixWorld.equals(identity)||r.getRenderTarget()!==wide.shadow.map)return false;
 const sh=wide.shadow,c=sh.camera,p=sh.getFrustum().planes[1],n=p?.normal;
 if(!c.isOrthographicCamera||c.left!==-54||c.right!==54||c.top!==54||c.bottom!==-54||c.near!==.5||c.far!==162||!n||!Number.isFinite(p.constant)||Math.abs(p.constant)>1000||!Number.isFinite(c.matrixWorld.elements[12])||Math.abs(c.matrixWorld.elements[12])>1000||!Number.isFinite(c.matrixWorld.elements[13])||Math.abs(c.matrixWorld.elements[13])>1000||!Number.isFinite(c.matrixWorld.elements[14])||Math.abs(c.matrixWorld.elements[14])>1000||Math.abs(n.x-AX)>1e-6||Math.abs(n.y-AY)>1e-6||Math.abs(n.z-AZ)>1e-6)return false;
 // Projection normal may differ in its last floating-point bits. Bound the
 // residual by the largest absolute coordinate of ALL source vertices.
 // 5cm is comfortably above float32 transform/clip rounding at park scale.
 const max=q.max+p.constant+Math.abs(n.x-AX)*q.abs[0]+Math.abs(n.y-AY)*q.abs[1]+Math.abs(n.z-AZ)*q.abs[2];
 return Number.isFinite(max)&&max<-.05;
}
