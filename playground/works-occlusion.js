import {behindCorner,galleryExtra} from './gallery-corner.js?v=0.1372.0-dev';
import * as T from './vendor/three.module.min.js';

// Authored solid gallery/arena walls and the certified three closed rock
// components of the Pond spine are occluders. The entire conservative
// box must be covered by one rectangle or the certified gallery corner.
// No previous-frame guesses, distance or LOD changes.
// The regular shadow passes, other cameras, and transparent/deformed
// geometry remain untouched.
const box=new T.Box3(), sphere=new T.Sphere(),cachedBounds=new WeakMap();
const rejectUploadKey=Symbol.for('joelbot.occludedUploadTrace');
// Most eligible meshes are rigid static batches. Reuse their conservative
// world bounds; invalidate on any matrix, geometry or instance update.
function worldBounds(o,g){
  const m=o.matrixWorld.elements,version=o.instanceMatrix?.version??0,count=o.count??0;
  let c=cachedBounds.get(o),same=!!c&&c.g===g&&c.version===version&&c.count===count&&
    c.p===g.attributes.position&&c.index===g.index&&c.instances===o.instanceMatrix;
  if(same)for(let i=0;i<16;i++)if(c.matrix[i]!==m[i]){same=false;break}
  if(same)return c.box;
  if(o.isInstancedMesh){if(!o.boundingSphere)return null;sphere.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);sphere.getBoundingBox(box);}
  else if(g.boundingBox)box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  else if(g.boundingSphere){sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);sphere.getBoundingBox(box);}
  else return null;
  c??={box:new T.Box3(),matrix:new Float64Array(16)};c.g=g;c.version=version;c.count=count;
  c.p=g.attributes.position;c.index=g.index;c.instances=o.instanceMatrix;
  c.matrix.set(m);c.box.copy(box);cachedBounds.set(o,c);return c.box;
}
const rigid=Symbol.for('joelbot.occlusionRigid');
// Explicitly certified rigid room/art meshes only. Keep Three's original
// sphere test, then reject the entire conservative world box if it misses
// the same camera (including shadow cameras). No visibility/LOD changes.
// Explicitly registered dynamic instances only: use an independent bound,
// never overwrite the renderer-owned sorting sphere (transparent depth order).
const exactInstances=new WeakMap();let exactInstancesInstalled=false;
export function registerExactInstanceFrustum(o){
  const g=o.geometry,p=g.attributes.position,m=o.material,mat=o.instanceMatrix;
  const c={g,p,m,mat,count:o.count,pv:p.version,version:-1,box:new T.Box3()};
  exactInstances.set(o,c);
  if(!exactInstancesInstalled){
    exactInstancesInstalled=true;const prior=T.Frustum.prototype.intersectsObject;
    const world=new T.Box3();
    T.Frustum.prototype.intersectsObject=function(mesh){
      const b=exactInstances.get(mesh);if(!b)return prior.call(this,mesh);
      // Original frustumCulled=false, so every uncertainty fails open.
      // Let Three seed its original lazy sort sphere before any rejection.
      if(globalThis.__wardenExactInstanceBounds===false||!mesh.boundingSphere||
         mesh.geometry!==b.g||b.g.attributes.position!==b.p||b.p.version!==b.pv||
         mesh.material!==b.m||mesh.instanceMatrix!==b.mat||b.mat.version!==b.version||mesh.count!==b.count||
         Object.keys(b.g.morphAttributes).length||Array.isArray(b.m)||b.m.displacementMap||
         b.m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||mesh.customDepthMaterial||mesh.customDistanceMaterial||
         mesh.castShadow||b.box.isEmpty())return true;
      world.copy(b.box).applyMatrix4(mesh.matrixWorld).expandByScalar(.02);
      if(!Number.isFinite(world.min.x+world.min.y+world.min.z+world.max.x+world.max.y+world.max.z))return true;
      return this.intersectsBox(world);
    };
  }
  return local=>{
    c.box.copy(local);c.version=mat.version;
    o.frustumCulled=true;
  };
}
const tightBoxes=new WeakMap();
let tightInstalled=false;
export function tightStaticFrustum(mesh,cellBounds=false){
  if(!mesh?.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh)return;
  const g=mesh.geometry,p=g?.attributes.position,ix=g?.index;
  // Spatial cells share the entire source attribute array. Their authored
  // index-subset bounds are tighter than computeBoundingBox() on that array.
  if(cellBounds&&(!g?.boundingBox||!p||!ix))return;
  const cell=cellBounds?{g,p,ix,pv:p.version,iv:ix.version,box:g.boundingBox.clone()}:null;
  tightBoxes.set(mesh,{geometry:null,position:null,version:-1,matrix:new Float64Array(16).fill(NaN),box:new T.Box3(),cell});
  if(tightInstalled)return;tightInstalled=true;
  const prior=T.Frustum.prototype.intersectsObject;
  T.Frustum.prototype.intersectsObject=function(o){
    if(!prior.call(this,o))return false;
    const c=tightBoxes.get(o);if(!c||globalThis.__tightRigidFrustum===false)return true;
    const g=o.geometry,p=g?.attributes.position,m=o.material;
    if(!p||Object.keys(g.morphAttributes).length||!m||Array.isArray(m)||m.transparent||m.displacementMap||
       (m.onBeforeCompile!==T.Material.prototype.onBeforeCompile&&m.onBeforeCompile[rigid]!==true)||o.customDepthMaterial||o.customDistanceMaterial)return true;
    const a=o.matrixWorld.elements;
    let dirty=c.geometry!==g||c.position!==p||c.version!==p.version;
    if(c.cell&&(g!==c.cell.g||p!==c.cell.p||p.version!==c.cell.pv||g.index!==c.cell.ix||g.index.version!==c.cell.iv))return true;
    if(dirty){if(!c.cell)g.computeBoundingBox();c.geometry=g;c.position=p;c.version=p.version;}
    if(!dirty)for(let i=0;i<16;i++)if(c.matrix[i]!==a[i]){dirty=true;break}
    if(dirty){c.matrix.set(a);c.box.copy(c.cell?.box??g.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(.08);}
    return this.intersectsBox(c.box);
  };
}

// Projection is monotone in each coordinate for positive ray t. The
// extreme projections are themselves original AABB corners: test those
// coordinates directly rather than repeating 8 divisions and 16 projects.
function within(w,eye,b){
  if(w.y!==undefined){
    if(eye.y<=w.y+.75||b.max.y>=w.y-.15)return false;
    const t0=(w.y-eye.y)/(b.min.y-eye.y),t1=(w.y-eye.y)/(b.max.y-eye.y);
    if(!(t0>0&&t0<1&&t1>0&&t1<1))return false;
    const tn=Math.min(t0,t1),tf=Math.max(t0,t1);
    const xmin=eye.x+(b.min.x-eye.x)*(b.min.x>=eye.x?tn:tf),xmax=eye.x+(b.max.x-eye.x)*(b.max.x>=eye.x?tf:tn);
    const zmin=eye.z+(b.min.z-eye.z)*(b.min.z>=eye.z?tn:tf),zmax=eye.z+(b.max.z-eye.z)*(b.max.z>=eye.z?tf:tn);
    return xmin>w.x0&&xmax<w.x1&&zmin>w.z0&&zmax<w.z1;
  }
  let t0,t1,lo,hi,origin,min,max;
  if(w.x!==undefined){
    const west=eye.x>w.x;
    if((west?eye.x-w.x:w.x-eye.x)<=.75||(west?b.max.x>=w.x-.15:b.min.x<=w.x+.15))return false;
    t0=(w.x-eye.x)/(b.min.x-eye.x);t1=(w.x-eye.x)/(b.max.x-eye.x);
    lo=w.z0;hi=w.z1;origin=eye.z;min=b.min.z;max=b.max.z;
  }else{
    const north=w.z<eye.z;
    if(north?b.max.z>=w.z-.15:b.min.z<=w.z+.15)return false;
    t0=(w.z-eye.z)/(b.min.z-eye.z);t1=(w.z-eye.z)/(b.max.z-eye.z);
    lo=w.x0;hi=w.x1;origin=eye.x;min=b.min.x;max=b.max.x;
  }
  if(!(t0>0&&t0<1&&t1>0&&t1<1))return false;
  const tn=Math.min(t0,t1),tf=Math.max(t0,t1);
  const amin=origin+(min-origin)*(min>=origin?tn:tf);
  const amax=origin+(max-origin)*(max>=origin?tf:tn);
  if(!(amin>lo&&amax<hi))return false;
  const ymin=eye.y+(b.min.y-eye.y)*(b.min.y>=eye.y?tn:tf);
  const ymax=eye.y+(b.max.y-eye.y)*(b.max.y>=eye.y?tf:tn);
  return ymin>w.y0&&ymax<w.y1;
}
// Three section rectangles are wholly inside the three closed, outward-
// wound components of Scalloped_banks, at local x=-88.6. Certify exact
// vertex/index bytes once; a changed/replaced mesh fails closed. The bytes
// include pond-bank.js recess(), which moves nothing west of x=-84.3
// (qa/certify.mjs recomputes the hash and checks this section).
function byteHash(a){
  // Keep the same low 32 bits throughout. Only the final comparison
  // needs unsigned conversion, and the byte view may have a nonzero offset.
  const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
  let h=2166136261;
  for(let i=0;i<bytes.length;i++)h=Math.imul(h^bytes[i],16777619);
  return h>>>0;
}
export function pondSpineOccluders(rock,origin){
  const g=rock?.geometry,p=g?.attributes.position,i=g?.index;
  if(!rock?.isMesh||!p||!i||p.count!==9577||i.count!==45060||
     !(p.array instanceof Float32Array)||!(i.array instanceof Uint16Array)||
     byteHash(p.array)!==2942128120||byteHash(i.array)!==128379890)return ()=>null;
  const pv=p.version,iv=i.version,material=rock.material;
  const walls=[
    {x:origin-88.6,y0:18.5,y1:33.5,z0:-115.2,z1:-102.8},
    {x:origin-88.6,y0:18.5,y1:33.5,z0:-95.6,z1:-65.8},
    {x:origin-88.6,y0:26.6,y1:33.5,z0:-102.3,z1:-96.1},
    // The three independently certified upper sections overlap at both
    // seams; their union covers this whole rectangle above the opening.
    {x:origin-88.6,y0:26.6,y1:33.5,z0:-115.2,z1:-65.8}
  ];
  // The west camera must remain outside the actual closed rocks and its
  // near plane well clear of the westernmost surface. Other views use
  // ordinary rendering. The netted opening is not an occluder.
  const proof={walls,x0:origin-129,x1:origin-94,y0:18,y1:35,z0:-116,z1:-65};
  return ()=>{
    if(rock.geometry!==g||g.attributes.position!==p||g.index!==i||p.version!==pv||i.version!==iv||
       g.drawRange.start!==0||g.drawRange.count!==Infinity)return null;
    const m=rock.material;
    if(!m||m!==material||Array.isArray(m)||m.transparent||m.opacity!==1||m.alphaTest||m.alphaHash||m.wireframe||!m.depthTest||!m.depthWrite||!m.colorWrite||
       (m.side!==T.FrontSide&&m.side!==T.DoubleSide)||m.displacementMap||m.clippingPlanes?.length||
       (m.onBeforeCompile!==T.Material.prototype.onBeforeCompile&&m.onBeforeCompile[rigid]!==true))return null;
    let node=rock,top;while(node){if(!node.visible)return null;top=node;node=node.parent}
    if(!top?.isScene)return null;
    rock.updateWorldMatrix(true,false);
    const e=rock.matrixWorld.elements;
    for(let n=0;n<16;n++)if(e[n]!== (n===12?origin:n%5===0?1:0))return null;
    return proof;
  };
}
// Verified full backing rectangles in the fitted tutorial corridor. The two
// triangles for each planar quad are front-facing from the corridor. The
// certificate uses the exact position/index bytes, not collision volumes.
export function tutorialRockOccluders(rock,origin){
  const g=rock?.geometry,p=g?.attributes.position,i=g?.index;
  if(!rock?.isMesh||!p||!i||p.count!==16156||i.count!==66924||
     !(p.array instanceof Float32Array)||!(i.array instanceof Uint16Array)||
     byteHash(p.array)!==3171228360||byteHash(i.array)!==779272769)return ()=>null;
  const pv=p.version,iv=i.version,material=rock.material;
  const walls=[
    {z:Math.fround(151.48),x0:origin+8.2,x1:origin+85.3,y0:9.4,y1:29.4},
    {z:Math.fround(166.52),x0:origin-7.3,x1:origin+85.3,y0:9.4,y1:29.4},
    {x:origin+Math.fround(85.52),z0:151.7,z1:166.3,y0:9.4,y1:29.4},
    {x:origin+Math.fround(-7.52),z0:141.3,z1:166.3,y0:9.4,y1:29.4},
    {x:origin+Math.fround(7.52),z0:125.7,z1:150.8,y0:9.4,y1:29.4}
  ];
  return ()=>{
    if(rock.geometry!==g||g.attributes.position!==p||g.index!==i||p.version!==pv||i.version!==iv||
       g.drawRange.start!==0||g.drawRange.count!==Infinity)return null;
    const m=rock.material;
    if(!m||m!==material||Array.isArray(m)||m.transparent||m.opacity!==1||m.alphaTest||m.alphaHash||m.wireframe||!m.depthTest||!m.depthWrite||!m.colorWrite||
       (m.side!==T.FrontSide&&m.side!==T.DoubleSide)||m.displacementMap||m.clippingPlanes?.length||
       (m.onBeforeCompile!==T.Material.prototype.onBeforeCompile&&m.onBeforeCompile[rigid]!==true))return null;
    let node=rock,top;while(node){if(!node.visible)return null;top=node;node=node.parent}
    if(!top?.isScene)return null;
    rock.updateWorldMatrix(true,false);
    const e=rock.matrixWorld.elements;
    for(let n=0;n<16;n++)if(e[n]!== (n===12?origin:n%5===0?1:0))return null;
    return {walls,origin,rock};
  };
}
// T2 is an open-topped ring. These exact
// non-indexed triangles wrap [-38.4,18.5] x [-134,-111] from -8 to 36.5.
// Only use its depth after this camera actually submits the opaque ridge.
const raceWalls=new WeakMap(),outlets=new WeakMap(),streamBox=new T.Box3();
export function registerRaceWall(scene,o,x){
  const g=o.geometry,p=g.attributes.position,m=o.material;
  if(!(p.array instanceof Float32Array)||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
     byteHash(p.array.subarray(22032,75384))!==233424580)return;
  const inside=new T.Box3(new T.Vector3(x-21,33,-133.5),new T.Vector3(x+6,36.2,-130));
  raceWalls.set(scene,{o,g,p,m,x,inside,compile:m.onBeforeCompile});
}
export function registerRaceStream(o){
  const g=o.geometry,p=g.attributes.position;
  outlets.set(o,{g,p,m:o.material,local:new T.Box3().setFromBufferAttribute(p)});
}
function raceCover(scene,camera,renderer){
  const r=raceWalls.get(scene),eye=camera.position;
  if(!r||!(eye.y>0&&eye.y<35))return;
  const x=eye.x-r.x;
  // Eye outside the climb. Every ray into 'inside' crosses a side
  // before 89% of its length, well clear of both open ends and depth ties.
  if(!(x>40&&x-18.5<.89*(x-6)||x< -64&&-38.4-x<.89*(-21-x)||
       eye.z> -60&&eye.z+111<.89*(eye.z+130)))return;
  const a=camera.projectionMatrix.elements;
  if(scene.overrideMaterial||camera.parent||!camera.isPerspectiveCamera||camera.isArrayCamera||
     camera.scale.x!==1||camera.scale.y!==1||camera.scale.z!==1||
     a[2]||a[6]||a[3]||a[7]||a[11]!==-1||a[15]||a[10]!==-(235+.06)/(235-.06)||a[14]!==-2*235*.06/(235-.06)||
     camera.near!==.06||camera.far!==235||camera.fov>100||camera.aspect>3||camera.zoom!==1||
     renderer.xr.isPresenting||renderer.getRenderTarget()||renderer.clippingPlanes.length||
     renderer.capabilities.precision!=='highp'||renderer.capabilities.logarithmicDepthBuffer)return;
  // A stale camera here can only forgo a saving. Never infer cover from it.
  const v=camera.matrixWorldInverse.elements;
  if(v[2]*(r.x-8)+v[6]*35-v[10]*132+v[14]>15)return;
  return r;
}
function raceDepth(r,o,g,m){
  if(o.constructor!==T.Mesh||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
     m.onBeforeRender!==T.Material.prototype.onBeforeRender||m.precision||g.isInstancedBufferGeometry||
     g!==r.g||m!==r.m||g.attributes.position!==r.p||r.p.version||g.index||g.groups.length||
     g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphAttributes.position||
     !m.isMeshLambertMaterial||m.onBeforeCompile!==r.compile||!r.compile[rigid]||
     m.transparent||m.opacity!==1||m.alphaTest||m.alphaHash||m.alphaToCoverage||m.side!==T.FrontSide||
     !m.depthTest||!m.depthWrite||m.depthFunc!==T.LessEqualDepth||m.stencilWrite||m.wireframe||
     m.polygonOffset||m.displacementMap||m.clippingPlanes?.length)return false;
  const a=o.matrixWorld.elements;
  for(let i=0;i<16;i++)if(a[i]!== (i===12?r.x:i%5===0?1:0))return false;
  return true;
}
function coveredStream(r,o,g,m){
  const s=outlets.get(o);
  return s&&g===s.g&&m===s.m&&g.attributes.position===s.p&&!s.p.version&&!g.morphAttributes.position&&
    o.constructor===T.Mesh&&!o.castShadow&&!o.receiveShadow&&m.isMeshBasicMaterial&&!m.precision&&
    o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&
    m.depthTest&&!m.depthWrite&&m.depthFunc===T.LessEqualDepth&&!m.polygonOffset&&!m.stencilWrite&&
    m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
    r.inside.containsBox(streamBox.copy(s.local).applyMatrix4(o.matrixWorld));
}
// Pump Hall. Each quad is two front-facing triangles in the opaque shell.
// Whole index offset, then cell name and index offset for each half. The
// west return and the plinth both straddle cell boundaries.
// The offsets are local to the v1666 shell. Wall bounds include the
// +320 park translation. Keep 10 cm inside every verified edge.
const hallFaces=[
  [15864,'1,1',18,'1,0',162, {x:374,z0:30.5,z1:48.5,y0:-8,y1:20}],
  [19512,'1,0',270,'1,0',273,{x:389,z0:12,z1:38,y0:0,y1:20}],
  [19656,'1,1',120,'1,1',123,{x:399,z0:48,z1:64,y0:0,y1:29}],
  [19752,'2,0',33,'3,0',51,  {z:28,x0:389,x1:477,y0:0,y1:20}]
].map(([at,a,i,b,j,f])=>{
  const {x,z,x0,x1,z0,z1,y0,y1}=f;
  const left=x===undefined?[x0-320,z]:[x-320,z1],right=x===undefined?[x1-320,z]:[x-320,z0];
  const A=[left[0],y1,left[1]],B=[left[0],y0,left[1]],C=[right[0],y1,right[1]],D=[right[0],y0,right[1]];
  const wall=x===undefined?{z,x0:x0+.1,x1:x1-.1}:{x,z0:z0+.1,z1:z1-.1};
  return {at,a,i,b,j,first:[...A,...B,...C],second:[...B,...D,...C],wall:{...wall,y0:y0+.1,y1:y1-.1}};
});
function hallTriangle(g,start,xyz){
  if(!g)return false;
  const p=g.attributes.position.array,ix=g.index.array;
  for(let k=0;k<9;k++)if(p[ix[start+Math.floor(k/3)]*3+k%3]!==xyz[k])return false;
  return true;
}
// Read r160's completed list on the first eligible draw, after any chase
// near-plane edit. Never infer a solid from a collision box or a missing cell.
function hallCover(r,s,c){
  const e=c.projectionMatrix.elements,eye=c.position;
  if(T.REVISION!=='160'||!c.isPerspectiveCamera||c.isArrayCamera||c.parent||c.scale.x!==1||c.scale.y!==1||c.scale.z!==1||
     c.near!==.06||c.far!==235||c.aspect>3||c.fov>100||c.zoom!==1||
     e[2]||e[3]||e[6]||e[7]||e[11]!==-1||e[15]||Math.abs(e[8])>1||Math.abs(e[9])>1||
     e[10]!==-(235+.06)/(235-.06)||e[14]!==-2*235*.06/(235-.06)||s.overrideMaterial||
     r.xr.isPresenting||r.getRenderTarget()||r.clippingPlanes.length||
     r.capabilities.precision!=='highp'||r.capabilities.logarithmicDepthBuffer)return null;
  const list=r.renderLists?.get(s,0);
  if(!list||list.transmissive.length)return null;
  let whole;
  const cells=Object.create(null);
  for(let k=0;k<list.opaque.length;k++){
    const {object:o,geometry:g,material:m,group}=list.opaque[k];
    if(!m.isMeshPhongMaterial||!o.userData.fixedSun)continue;
    const full=o.name==='Sandstone · Basin Plaza rock banking and wave toes';
    if(!full&&o.parent?.name!=='Basin sandstone cell')continue;
    const p=g.attributes.position;
    // This Phong variant only cuts the Summit bore and the west mine
    // socket, both outside the four rectangles. Other finishes fall back.
    if(group||o.constructor!==T.Mesh||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
       m.onBeforeRender!==T.Material.prototype.onBeforeRender||o.geometry!==g||o.material!==m||
       !m.customProgramCacheKey().endsWith('|splash-sandstone-2|gap-silt-1-summit-crossing|west-socket|meadow-10272890')||
       !m.visible||m.transparent||m.opacity!==1||m.side!==T.FrontSide||m.wireframe||m.precision||
       m.alphaTest||m.alphaHash||m.alphaToCoverage||m.displacementMap||m.clippingPlanes?.length||
       !m.depthTest||!m.depthWrite||!m.colorWrite||m.depthFunc!==T.LessEqualDepth||
       m.stencilWrite||m.polygonOffset||m.blending!==T.NormalBlending||
       !g.index||g.index.itemSize!==1||g.index.normalized||g.groups.length||g.isInstancedBufferGeometry||
       g.drawRange.start||g.drawRange.count!==Infinity||g.morphAttributes.position||
       !p||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array))continue;
    const a=o.matrixWorld.elements;
    let i=0;
    while(i<16&&a[i]===(i===12?320:i%5===0?1:0))i++;
    if(i!==16)continue;
    if(full){whole=g;break}
    cells[o.userData.spatialCell]=g;
  }
  const active=[];
  for(const {at,a,i,b,j,first,second,wall:w} of hallFaces){
    if(!(w.x!==undefined?eye.x>w.x+.75:eye.z>w.z+.75))continue;
    if(hallTriangle(whole||cells[a],whole?at:i,first)&&hallTriangle(whole||cells[b],whole?at+3:j,second))active.push(w);
  }
  return active.length?active:null;
}
// The nearest point on the box must still leave the same 10% depth
// margin as behindCorner. Only test the front of each shell face.
function behindHall(walls,eye,b){
  for(const w of walls){
    const axis=w.x===undefined?'z':'x';
    if(eye[axis]-w[axis]<.9*(eye[axis]-b.max[axis])&&within(w,eye,b))return true;
  }
  return false;
}
export function worksOccludedRender(renderer,scene,camera,walls,arena,pond,tutorial,pressure){
  globalThis.__tutorialOcclusionActive=0;
  const eye=camera.position,bounds=arena?.bounds;
  const insidePond=pond&&camera.near<=.1&&camera.fov<=100&&camera.aspect<=3&&eye.x>pond.x0&&eye.x<pond.x1&&
    eye.y>pond.y0&&eye.y<pond.y1&&eye.z>pond.z0&&eye.z<pond.z1;
  const insideArena=bounds&&eye.x>bounds.x0+.2&&eye.x<bounds.x1-.2&&
    eye.y>bounds.y0+.4&&eye.y<bounds.y1-.2&&eye.z>bounds.z0+.2&&eye.z<bounds.z1-.2;
  // The Crawler arena has separately-authored opaque walls. Do not use a
  // whole rectangle for the torn west gate or the glazed ceiling.
  const tx=eye.x-(tutorial?.origin??0);
  const insideTutorial=tutorial&&tutorial.rock.layers.test(camera.layers)&&!scene.overrideMaterial&&camera.near<=.1&&camera.fov<=100&&camera.aspect<=3&&eye.y>8&&eye.y<29&&
    ((tx>-6.2&&tx<84.2&&eye.z>152.8&&eye.z<165.2)||(tx>-6.2&&tx<6.2&&eye.z>141.8&&eye.z<165.2)||(tx>-3.2&&tx<6.2&&eye.z>126.8&&eye.z<143));
  // The Pump Hall west approach is adjacent to the previously certified
  // solid gallery shell. Extend the eye guard only toward that approach;
  // every candidate still has to project wholly behind an opaque rectangle.
  // A west-facing eye already west of the west cheek cannot benefit.
  const pumpWest=globalThis.__pumpOcclusionPilot!==false&&walls?.length&&camera.near<=.1&&camera.fov<=100&&camera.aspect<=3&&
    !(eye.x<walls[0].x0-8.2&&camera.matrixWorld.elements[8]>.1)?17:0;
  // Benefit only on the north-facing leg of the jump-room camera; the
  // opaque certified wall blocks outside scenery without changing shadows.
  const insidePressure=globalThis.__pressureOcclusionPilot!==false&&pressure&&camera.near<=.1&&camera.fov<=100&&camera.aspect<=3&&!scene.overrideMaterial&&
    camera.matrixWorld.elements[10]>.38&&eye.x>pressure.x0+.8&&eye.x<pressure.x1-.8&&eye.z>pressure.z0+.8&&eye.z<pressure.z1-.8&&eye.y>.8&&eye.y<39.2;
  const race=raceCover(scene,camera,renderer);
  if(insidePressure)walls=pressure.walls;
  else if(insideTutorial)walls=tutorial.walls.filter((w,k)=>k===0?eye.z>w.z+.75:k===1?eye.z<w.z-.75:k===2?eye.x<w.x-.75:k===3?eye.x>w.x+.75:eye.x<w.x-.75);
  else if(insidePond)walls=pond.walls;
  else if(insideArena)walls=arena.walls.filter(w=>w.x!==undefined?Math.abs(eye.x-w.x)>.75:Math.abs(eye.z-w.z)>.75);
  else if(!walls?.length||eye.x<=walls[0].x0-pumpWest||eye.x>=walls[0].x1||
     eye.y<=walls[0].y0||eye.y>=walls[0].y1||
     eye.z<=walls[0].z+.75||eye.z>=walls[1].z-.75){
    if(!race){renderer.render(scene,camera);return}
    walls=null;
  }
  // Small rigid draws hidden behind the existing certified gallery or Pond walls
  // also waste CPU/GPU submission. Preserve the former threshold in the Crawler arena.
  const minVerts=insideArena?4800:24;if(insideTutorial)globalThis.__tutorialOcclusionActive=walls.length;else globalThis.__tutorialOcclusionActive=0;
  const corner=walls?.[0]?.corner?.(scene,camera,renderer);
  // Lower hall only. undefined requests one lazy lookup after projection.
  let hall=walls?.[0]?.corner&&eye.x>389&&eye.x<477&&eye.z>29&&eye.z<64&&eye.y>8&&eye.y<29?undefined:null;
  let covered=race&&corner&&behindCorner(corner,eye,race.inside);
  const renderDirect=renderer.renderBufferDirect;
  const hook=Object.getOwnPropertyDescriptor(renderer,rejectUploadKey)?.value;
  const rejectUpload=typeof hook==='function'&&Object.getOwnPropertyDescriptor(hook,rejectUploadKey)?.value===true?hook:null;
  renderer.renderBufferDirect=function(cam,world,g,m,o,group){
    if(covered&&cam===camera&&world===scene&&m.transparent&&coveredStream(race,o,g,m))return;
    const p=g.attributes.position,verts=g.index?.count??p?.count??0;
    if(walls&&cam===camera&&verts>=minVerts&&p?.version===0&&!o.isSkinnedMesh&&!o.isBatchedMesh&&
       !m.transparent&&m.depthTest&&m.depthWrite&&m.colorWrite&&!m.displacementMap&&
       !g.morphAttributes.position?.length&&!m.clippingPlanes?.length&&
       (m.isMeshPhongMaterial||m.isMeshStandardMaterial||m.isMeshLambertMaterial)){
      // Renderer already has a bounding sphere for frustum-tested draws.
      // Never calculate a large buffer's bounds on the first indoor frame.
      const ordinary=(!o.isInstancedMesh||o.parent?.userData.staticInstances===true||o.parent?.name==='Summit descent hoops')&&
        (m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile[rigid]===true);
      if(ordinary||corner&&galleryExtra(o,m,corner)){
        const bounds=worldBounds(o,g);
        if(bounds&&ordinary&&walls.some(w=>within(w,eye,bounds))){rejectUpload?.(g,o);return;}
        if(hall===undefined&&world===scene)hall=hallCover(renderer,scene,camera);
        // Keep the ridge draw that authorizes the existing transparent stream skip.
        if(hall&&bounds&&ordinary&&o!==race?.o&&world===scene&&o.constructor===T.Mesh&&!g.isInstancedBufferGeometry&&
           !group&&!g.index?.version&&!p.isInterleavedBufferAttribute&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&
           m.onBeforeRender===T.Material.prototype.onBeforeRender&&!m.precision&&!m.polygonOffset&&
           !m.stencilWrite&&!m.wireframe&&!m.transmission&&m.depthFunc===T.LessEqualDepth&&
           behindHall(hall,eye,bounds)){rejectUpload?.(g,o);return;}
        if(bounds&&corner&&o.isMesh&&!g.isInstancedBufferGeometry&&!g.index?.version&&
           !m.polygonOffset&&!m.stencilWrite&&!m.wireframe&&!m.transmission&&
           m.depthFunc===T.LessEqualDepth&&behindCorner(corner,eye,bounds)){rejectUpload?.(g,o);return;}
      }
    }
    if(race&&o===race.o&&cam===camera&&world===scene&&raceDepth(race,o,g,m)){
      const before=renderer.info.render.calls;
      const value=renderDirect.call(this,cam,world,g,m,o,group);
      if(renderer.info.render.calls>before)covered=true;
      return value;
    }
    return renderDirect.call(this,cam,world,g,m,o,group);
  };
  try{renderer.render(scene,camera)}finally{renderer.renderBufferDirect=renderDirect;}
}
