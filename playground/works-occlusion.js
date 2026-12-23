import * as T from './vendor/three.module.min.js';

// Authored solid gallery/arena walls and the certified three closed rock
// components of the Pond spine are occluders. A candidate must be wholly behind ONE rectangle and
// its full conservative world-space bounds must project inside the
// opaque rectangle. No previous-frame guesses, distance or LOD changes.
// The regular shadow passes, other cameras, and transparent/deformed
// geometry remain untouched.
const box=new T.Box3(), sphere=new T.Sphere(),cachedBounds=new WeakMap();
// Most eligible meshes are rigid static batches. Reuse their conservative
// world bounds; invalidate on any matrix, geometry or instance update.
function worldBounds(o,g){
  const m=o.matrixWorld.elements,version=o.instanceMatrix?.version??0,count=o.count??0;
  let c=cachedBounds.get(o),same=!!c&&c.g===g&&c.version===version&&c.count===count;
  if(same)for(let i=0;i<16;i++)if(c.matrix[i]!==m[i]){same=false;break}
  if(same)return c.box;
  if(o.isInstancedMesh){if(!o.boundingSphere)return null;sphere.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);sphere.getBoundingBox(box);}
  else if(g.boundingBox)box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  else if(g.boundingSphere){sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);sphere.getBoundingBox(box);}
  else return null;
  c??={box:new T.Box3(),matrix:new Float64Array(16)};c.g=g;c.version=version;c.count=count;c.matrix.set(m);c.box.copy(box);cachedBounds.set(o,c);return c.box;
}
const rigid=Symbol.for('joelbot.occlusionRigid');
function within(w,eye,b){
  if(w.x!==undefined){
    const west=eye.x>w.x;
    if((west?eye.x-w.x:w.x-eye.x)<=.75||(west?b.max.x>=w.x-.15:b.min.x<=w.x+.15))return false;
    for(let i=0;i<8;i++){
      const x=i&1?b.max.x:b.min.x,y=i&2?b.max.y:b.min.y,z=i&4?b.max.z:b.min.z;
      const t=(w.x-eye.x)/(x-eye.x),pz=eye.z+(z-eye.z)*t,py=eye.y+(y-eye.y)*t;
      if(!(t>0&&t<1&&pz>w.z0&&pz<w.z1&&py>w.y0&&py<w.y1))return false;
    }
    return true;
  }
  const north=w.z<eye.z;
  if(north?b.max.z>=w.z-.15:b.min.z<=w.z+.15)return false;
  for(let i=0;i<8;i++){
    const x=i&1?b.max.x:b.min.x,y=i&2?b.max.y:b.min.y,z=i&4?b.max.z:b.min.z;
    const t=(w.z-eye.z)/(z-eye.z);
    const px=eye.x+(x-eye.x)*t,py=eye.y+(y-eye.y)*t;
    if(!(t>0&&t<1&&px>w.x0&&px<w.x1&&py>w.y0&&py<w.y1))return false;
  }
  return true;
}
// Three section rectangles are wholly inside the three closed, outward-
// wound components of Scalloped_banks, at local x=-88.6. Certify exact
// authored vertex/index bytes once; a changed/replaced mesh fails closed.
function byteHash(a){
  let h=2166136261;
  for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;
  return h;
}
export function pondSpineOccluders(rock,origin){
  const g=rock?.geometry,p=g?.attributes.position,i=g?.index;
  if(!rock?.isMesh||!p||!i||p.count!==9577||i.count!==45060||
     !(p.array instanceof Float32Array)||!(i.array instanceof Uint16Array)||
     byteHash(p.array)!==3135355506||byteHash(i.array)!==128379890)return ()=>null;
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
export function worksOccludedRender(renderer,scene,camera,walls,arena,pond){
  const eye=camera.position,bounds=arena?.bounds;
  const insidePond=pond&&camera.near<=.1&&camera.fov<=100&&camera.aspect<=3&&eye.x>pond.x0&&eye.x<pond.x1&&
    eye.y>pond.y0&&eye.y<pond.y1&&eye.z>pond.z0&&eye.z<pond.z1;
  const insideArena=bounds&&eye.x>bounds.x0+.2&&eye.x<bounds.x1-.2&&
    eye.y>bounds.y0+.4&&eye.y<bounds.y1-.2&&eye.z>bounds.z0+.2&&eye.z<bounds.z1-.2;
  // The Crawler arena has separately-authored opaque walls. Do not use a
  // whole rectangle for the torn west gate or the glazed ceiling.
  if(insidePond)walls=pond.walls;
  else if(insideArena)walls=arena.walls.filter(w=>w.x!==undefined?Math.abs(eye.x-w.x)>.75:Math.abs(eye.z-w.z)>.75);
  else if(!walls?.length||eye.x<=walls[0].x0||eye.x>=walls[0].x1||
     eye.y<=walls[0].y0||eye.y>=walls[0].y1||
     eye.z<=walls[0].z+.75||eye.z>=walls[1].z-.75){
    renderer.render(scene,camera);return;
  }
  const renderDirect=renderer.renderBufferDirect;
  renderer.renderBufferDirect=function(cam,world,g,m,o,group){
    const p=g.attributes.position,verts=g.index?.count??p?.count??0;
    if(cam===camera&&verts>=4800&&p?.version===0&&(!o.isInstancedMesh||o.parent?.userData.staticInstances===true||o.parent?.name==='Summit descent hoops')&&!o.isSkinnedMesh&&!o.isBatchedMesh&&
       !m.transparent&&m.depthTest&&m.depthWrite&&m.colorWrite&&!m.displacementMap&&
       !g.morphAttributes.position?.length&&!m.clippingPlanes?.length&&
       (m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile[rigid]===true)&&
       (m.isMeshPhongMaterial||m.isMeshStandardMaterial||m.isMeshLambertMaterial)){
      // Renderer already has a bounding sphere for frustum-tested draws.
      // Never calculate a large buffer's bounds on the first indoor frame.
      const bounds=worldBounds(o,g);
      if(bounds&&walls.some(w=>within(w,eye,bounds)))return;
    }
    return renderDirect.call(this,cam,world,g,m,o,group);
  };
  try{renderer.render(scene,camera)}finally{renderer.renderBufferDirect=renderDirect;}
}
