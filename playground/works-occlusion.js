import * as T from './vendor/three.module.min.js';

// The two continuous, solid Filter Works gallery walls are the only
// occluders. A candidate must be wholly behind ONE of those walls and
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
export function worksOccludedRender(renderer,scene,camera,walls,arena){
  const eye=camera.position,bounds=arena?.bounds;
  const insideArena=bounds&&eye.x>bounds.x0+.2&&eye.x<bounds.x1-.2&&
    eye.y>bounds.y0+.4&&eye.y<bounds.y1-.2&&eye.z>bounds.z0+.2&&eye.z<bounds.z1-.2;
  // The Crawler arena has separately-authored opaque walls. Do not use a
  // whole rectangle for the torn west gate or the glazed ceiling.
  if(insideArena)walls=arena.walls.filter(w=>w.x!==undefined?Math.abs(eye.x-w.x)>.75:Math.abs(eye.z-w.z)>.75);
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
