import * as T from './vendor/three.module.min.js';

// v1718 PressureJet only. Check decoded attribute bytes in GLB accessor
// order, including the index/winding, split normals and normalized RGBA16.
// This is an asset revision check, never a general mesh simplifier.
const assets=new WeakMap();
function stock(g){
 const {position:p,normal:n,color:c}=g.attributes,i=g.index;
 if(g.constructor!==T.BufferGeometry||!p||!n||!c||!i||Object.keys(g.attributes).length!==3||
    !(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
    !(c.array instanceof Uint16Array)||!(i.array instanceof Uint16Array)||
    p.itemSize!==3||n.itemSize!==3||c.itemSize!==4||i.itemSize!==1||
    p.normalized||n.normalized||!c.normalized||i.normalized||
    p.count!==816||n.count!==816||c.count!==816||i.count!==1440)return false;
 let hash=2166136261;
 for(const a of [p,n,c,i]){
  if(!a.isBufferAttribute||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||
     a.gpuType!==T.FloatType||a.array.length!==a.count*a.itemSize)return false;
  const bytes=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
  for(const b of bytes)hash=Math.imul(hash^b,16777619);
 }
 return (hash>>>0)===0xea805b98;
}

const highCount=1440,lowCount=720;
function combine(g){
 const {position:p,normal:n,color:c}=g.attributes,src=g.index.array;
 const pos=new Float32Array((816+480)*3),norm=new Float32Array(pos.length);
 const rgba=new Uint16Array((816+480)*4),ix=new Uint16Array(highCount+lowCount);
 pos.set(p.array);norm.set(n.array);rgba.set(c.array);ix.set(src);
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
 // Each pair of adjacent authored quads is ABC ACD, BEF BFC.
 // Keep AEFD. Isolate every facet, including both coincident center
 // vertices on the cap. Its second (degenerate) triangle has no normal
 // of its own, so use the first triangle's normal on all four corners.
 for(let q=0;q<120;q++){
  const j=q*12,v=816+q*4;
  const corners=[src[j],src[j+7],src[j+8],src[j+5]];
  a.fromBufferAttribute(p,corners[0]);
  b.fromBufferAttribute(p,corners[1]).sub(a);
  d.fromBufferAttribute(p,corners[2]).sub(a);
  b.cross(d).normalize();
  for(let k=0;k<4;k++){
   const u=corners[k];
   pos.set(p.array.subarray(3*u,3*u+3),3*(v+k));
   rgba.set(c.array.subarray(4*u,4*u+4),4*(v+k));
   b.toArray(norm,3*(v+k));
  }
  ix.set([v,v+1,v+2,v,v+2,v+3],highCount+q*6);
 }
 const combined=new T.BufferGeometry();
 combined.setAttribute('position',new T.BufferAttribute(pos,3));
 combined.setAttribute('normal',new T.BufferAttribute(norm,3));
 combined.setAttribute('color',new T.BufferAttribute(rgba,4,true));
 combined.setIndex(new T.BufferAttribute(ix,1));
 combined.setDrawRange(0,highCount);
 // Preserve GLTFLoader's bounds (including a loose sphere) or Three's
 // lazy computation. Every added vertex already occurs in the prefix.
 combined.boundingBox=g.boundingBox?.clone()??null;
 combined.boundingSphere=g.boundingSphere?.clone()??null;
 return combined;
}
function stamp(a){
 return {a,array:a.array,version:a.version,count:a.count,size:a.itemSize,normalized:a.normalized};
}
function stamps(g){
 const {position,normal,color}=g.attributes;
 return [stamp(position),stamp(normal),stamp(color),stamp(g.index)];
}
function current(a,s){
 return a===s.a&&a.array===s.array&&a.version===s.version&&a.count===s.count&&
  a.itemSize===s.size&&a.normalized===s.normalized&&a.gpuType===T.FloatType;
}
function unchanged(g,s){
 const a=g.attributes;
 return current(a.position,s[0])&&current(a.normal,s[1])&&current(a.color,s[2])&&current(g.index,s[3]);
}

// Per source, shared across only its registered batches. Never write to g.
function intact(l){
 return l.live&&unchanged(l.source,l.original)&&unchanged(l.geometry,l.joined)&&
  l.geometry.drawRange===l.range&&l.range.start===0&&l.range.count===highCount;
}
function compatible(o,m){
 return o.constructor===T.InstancedMesh&&o.name==='Pressure ports'&&o.frustumCulled&&
  o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&m.constructor===T.MeshStandardMaterial&&
  m.vertexColors&&m.side===T.DoubleSide&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&
  m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!m.flatShading&&!m.map&&!m.normalMap&&!m.alphaMap&&
  o.instanceMatrix.itemSize===16&&!o.instanceMatrix.normalized&&o.instanceMatrix.meshPerAttribute===1&&
  o.instanceMatrix.array instanceof Float32Array&&o.instanceMatrix.array.length===16*o.count;
}
export function registerPortLOD(o,s){
 const g=s.g;
 if(T.REVISION!=='160'||!compatible(o,s.m)||!stock(g))return;
 const radii=new Float64Array(s.count);
 for(let i=0;i<s.count;i++){
  const e=instance.fromArray(s.matrices,16*i).elements;
  if(!affine(e))return;
  radii[i]=.084001*stretch(e);
  if(!(radii[i]>0&&Number.isFinite(radii[i])))return;
 }
 let l=assets.get(g);
 if(!l){
  const geometry=combine(g);
  l={source:g,geometry,range:geometry.drawRange,original:stamps(g),joined:stamps(geometry),live:true};
  assets.set(g,l);
  geometry.addEventListener('dispose',function release(){
   geometry.removeEventListener('dispose',release);
   l.live=false;
   assets.delete(g);
  });
 }
 if(!intact(l))return;
 s.lod=l;
 s.radii=radii;
 o.geometry=l.geometry;
}
export function matchesPortLOD(s,g){
 const l=s.lod;
 return l&&l.source===s.g&&l.geometry===g&&intact(l)&&!g.groups.length;
}

// Local sphere about the authored origin encloses every vertex, including
// the back and cap. For each affine factor A, use the largest
// absolute row sum of A^T A to bound ||A||², even with shear.
const viewObject=new T.Matrix4(),instance=new T.Matrix4();
function affine(e){
 return e[3]===0&&e[7]===0&&e[11]===0&&e[15]===1&&e.every(Number.isFinite);
}
function stretch(e){
 const a=e[0],b=e[1],c=e[2],d=e[4],f=e[5],g=e[6],h=e[8],i=e[9],j=e[10];
 const xy=Math.abs(a*d+b*f+c*g),xz=Math.abs(a*h+b*i+c*j),yz=Math.abs(d*h+f*i+g*j);
 return Math.sqrt(Math.max(a*a+b*b+c*c+xy+xz,d*d+f*f+g*g+xy+yz,h*h+i*i+j*j+xz+yz));
}
function tiny(o,s,cam,focal){
 if(!affine(o.matrixWorld.elements))return false;
 viewObject.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
 // r160 populates modelViewMatrix before calling renderBufferDirect.
 if(!viewObject.equals(o.modelViewMatrix))return false;
 const e=viewObject.elements,scale=stretch(e),a=s.matrices;
 for(let k=0;k<s.count;k++){
  const j=16*k+12,x=a[j],y=a[j+1],z=a[j+2];
  const u=e[0]*x+e[4]*y+e[8]*z+e[12],v=e[1]*x+e[5]*y+e[9]*z+e[13];
  const depth=-(e[2]*x+e[6]*y+e[10]*z+e[14]),r=scale*s.radii[k],front=depth-r;
  if(!(r>0&&front>cam.near&&depth+r<cam.far))return false;
  // Bound the perspective Jacobian over the entire sphere. Its maximum
  // stretch times r bounds the projected radius even off axis. The 12-gon
  // sagitta is <= 2.9*(1-cos(pi/12)) < .099 px (also checked on the GLB).
  const slope=(Math.sqrt(u*u+v*v)+r)/front;
  if(!(focal*r/front*Math.sqrt(1+slope*slope)<=2.9))return false;
 }
 return true;
}

const sizes=new WeakMap();
const viewport=new T.Vector4(),logical=new T.Vector4(),size=new T.Vector2();
function focalLength(r,scene,camera){
 if(!r.isWebGLRenderer||!scene.isScene||typeof r.getContext!=='function'||typeof r.getScissorTest!=='function'||
    typeof r.getDrawingBufferSize!=='function'||typeof r.getCurrentViewport!=='function'||
    typeof r.getViewport!=='function'||typeof r.getPixelRatio!=='function')return 0;
 const frame=r.info?.render?.frame;
 if(!Number.isSafeInteger(frame))return 0;
 const p=camera.projectionMatrix.elements,near=camera.near,far=camera.far;
 if(r.getRenderTarget()!==null||r.xr?.isPresenting||r.xr?.enabled||r.getScissorTest()||r.clippingPlanes?.length||
    r.capabilities?.logarithmicDepthBuffer||scene.overrideMaterial||camera.parent||
    camera.constructor!==T.PerspectiveCamera||camera.isArrayCamera||camera.view?.enabled||camera.filmOffset!==0||
    camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1||camera.coordinateSystem!==T.WebGLCoordinateSystem||
    !affine(camera.matrixWorldInverse.elements)||!p.every(Number.isFinite)||
    !(near>0&&far>near&&Number.isFinite(far)&&p[0]>0&&p[5]>0)||
    p[10]!==-(far+near)/(far-near)||p[14]!==-2*far*near/(far-near)||
    p[1]||p[2]||p[3]||p[4]||p[6]||p[7]||p[8]||p[9]||p[11]!==-1||p[12]||p[13]||p[15])return 0;
 r.getDrawingBufferSize(size);
 r.getCurrentViewport(viewport);
 r.getViewport(logical);
 const w=size.x,h=size.y,dpr=r.getPixelRatio(),gl=r.getContext(),canvas=r.domElement;
 let last=sizes.get(r);
 if(!(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&dpr>0&&Number.isFinite(dpr))||
    viewport.x!==0||viewport.y!==0||viewport.z!==w||viewport.w!==h||
    logical.x!==0||logical.y!==0||Math.floor(logical.z*dpr)!==w||Math.floor(logical.w*dpr)!==h||
    canvas?.width!==w||canvas.height!==h||gl?.drawingBufferWidth!==w||gl.drawingBufferHeight!==h){
  if(last)last.w=0;
  return 0;
 }
 // Hold the whole first frame at a new size on the prefix, even with
 // multiple batches. Recheck the actual viewport and projection each draw.
 if(!last){last={};sizes.set(r,last)}
 if(last.w!==w||last.h!==h||last.dpr!==dpr||last.width!==logical.z||last.height!==logical.w){
  last.w=w;last.h=h;last.dpr=dpr;last.width=logical.z;last.height=logical.w;last.frame=frame;
 }
 if(frame===last.frame)return 0;
 return .5*Math.max(Math.max(w,logical.z)*p[0],Math.max(h,logical.w)*p[5]);
}
export function useLowPorts(r,scene,camera,o,s){
 if(globalThis.__summitPressurePortLOD===false||o.material!==s.m||!compatible(o,s.m))return false;
 const focal=focalLength(r,scene,camera);
 return focal>0&&tiny(o,s,camera,focal);
}

// The shared geometry normally exposes only the prefix. During recursion
// mask the outer selection for *every* nested direct, including targets,
// different cameras, groups and other batches sharing this same geometry.
let active=null;
export function drawingLowPorts(){return active!==null}
export function drawPortRange(direct,receiver,cam,world,g,m,o,group){
 const nested=active!==null,range=active??g.drawRange;
 const start=range.start,count=range.count;
 if(!nested)active=range;
 range.start=nested?0:highCount;
 range.count=nested?highCount:lowCount;
 try{return direct.call(receiver,cam,world,g,m,o,group)}
 finally{
  range.start=start;range.count=count;
  if(!nested)active=null;
 }
}
