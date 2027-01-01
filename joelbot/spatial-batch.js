import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import * as T from './vendor/three.module.min.js';
import {tightStaticFrustum} from './works-occlusion.js?v=0.1731.0-dev';

// Measured sphere false positives on the actual six-stop current park scene.
// Exact named static cells only; shared index-subset box, no LOD or geometry change.
const tightParkCells=new Map([
  ['Wave Pool sandstone reveal cells 23,-2',23916],
  ['Divide · reshaped Splash rock cells 11,3',13197],
  ['Divide · reshaped Splash rock cells 12,3',13191],
  ['Divide · reshaped Splash rock cells 11,2',4308],
  ['Summit Saddle West cells 7,0',13035],
  ['Summit Saddle West cells 8,0',12201],
  ['Summit Saddle West cells 7,1',7209],
  ['Crest541 Lower cells 12,1',10125],
  ['Garden539 Staff meadow cells 6,0',8481],
  ['Summit Saddle Plaza cells 12,-2',25368]
]);
export function measuredCell(m,postCompaction=false){
  // Divide packing replaces immutable position/index attributes; register only after it settles.
  if(m.name.startsWith('Divide · reshaped Splash rock cells ')&&!postCompaction)return;
  if(m.geometry.index?.count===tightParkCells.get(m.name)&&m.geometry.index.count>0)
    tightStaticFrustum(m,true);
}

// Preserve every original triangle and all its attributes, but stop treating
// a whole 100+ metre course as one frustum object. Chunks share the source
// vertex buffers: only small per-cell index buffers and tight bounds are new.
// Both the main camera and the actual sun cameras cull these independently.
export function spatialBatch(source,label,cell=32,world=false){
  const build=spatialBatchSteps(source,label,cell,world);
  for(;;){const next=build.next();if(next.done)return next.value}
}
// Startup callers can yield through the exact same partition, preserving
// order, source buffers and fallback visibility until every cell is ready.
export function* spatialBatchSteps(source,label,cell=32,world=false){
  const original=source?.geometry,parent=source?.parent;
  if(!original||!parent||original.groups.length||source.isInstancedMesh||
     Array.isArray(source.material)||source.material.transparent||original.morphAttributes.position?.length||
     original.drawRange.start!==0||original.drawRange.count!==Infinity)return null;
  const p=original.attributes.position;
  const count=original.index?.count??p?.count??0;
  if(!p||count<9000||count%3)return null;
  original.computeBoundingSphere();
  yield;
  const sourceRadius=original.boundingSphere.radius;
  const root=new T.Group();root.name=label;root.position.copy(source.position);
  root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
  root.updateMatrix();root.matrixAutoUpdate=false;
  const cells=new Map(),mid=new T.Vector3();
  const at=i=>original.index?original.index.getX(i):i;
  source.updateWorldMatrix(true,false);
  // Reuse the same nine coordinates for centroid and bounds; no temporary
  // index array or Vector3 per vertex. Neighbouring triangles usually share
  // a cell, so avoid rebuilding its string key unless the cell changes.
  let lastX=NaN,lastZ=NaN,b=null;
  for(let i=0;i<count;i+=3){
    if(i%1536===0)yield;
    const ia=at(i),ib=at(i+1),ic=at(i+2);
    const ax=p.getX(ia),ay=p.getY(ia),az=p.getZ(ia),bx=p.getX(ib),by=p.getY(ib),bz=p.getZ(ib),cx=p.getX(ic),cy=p.getY(ic),cz=p.getZ(ic);
    mid.set((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3);
    if(world)mid.applyMatrix4(source.matrixWorld);
    const x=Math.floor(mid.x/cell),z=Math.floor(mid.z/cell);
    if(x!==lastX||z!==lastZ){
      const key=x+','+z;b=cells.get(key);
      if(!b){b={indices:[],box:new T.Box3()};cells.set(key,b)}
      lastX=x;lastZ=z;
    }
    b.indices.push(ia,ib,ic);
    const min=b.box.min,max=b.box.max;
    min.x=Math.min(min.x,ax,bx,cx);min.y=Math.min(min.y,ay,by,cy);min.z=Math.min(min.z,az,bz,cz);
    max.x=Math.max(max.x,ax,bx,cx);max.y=Math.max(max.y,ay,by,cy);max.z=Math.max(max.z,az,bz,cz);
  }
  if(cells.size<2)return null;
  for(const [key,b] of cells){
    yield;
    const g=new T.BufferGeometry();
    for(const [name,a] of Object.entries(original.attributes))g.setAttribute(name,a);
    g.setIndex(b.indices);
    g.boundingBox=b.box;g.boundingSphere=b.box.getBoundingSphere(new T.Sphere());
    const m=new T.Mesh(g,source.material);m.name=label+' '+key;
    m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;
    m.customDepthMaterial=source.customDepthMaterial;m.customDistanceMaterial=source.customDistanceMaterial;
    m.renderOrder=source.renderOrder;m.layers.mask=source.layers.mask;
    m.userData={...source.userData,shadowSourceRadius:sourceRadius,spatialCell:key};
    m.updateMatrix();m.matrixAutoUpdate=false;root.add(m);measuredCell(m);
  }
  root.userData={spatialTriangles:count/3,spatialCells:cells.size};
  root.spatialSource=source;parent.add(root);source.visible=false;
  return root;
}
async function spatialBatchDeferred(source,label,cell,world,yieldSlice,positionVersion=0){
  const original=source?.geometry,parent=source?.parent;
  if(!original||!parent||original.groups.length||source.isInstancedMesh||
     Array.isArray(source.material)||source.material.transparent||original.morphAttributes.position?.length||
     original.drawRange.start!==0||original.drawRange.count!==Infinity)return null;
  const p=original.attributes.position;
  const count=original.index?.count??p?.count??0;
  if(!p||p.version!==positionVersion||count<9000||count%3)return null;
  original.computeBoundingSphere();
  const sourceRadius=original.boundingSphere.radius;
  const root=new T.Group();root.name=label;root.position.copy(source.position);
  root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
  root.updateMatrix();root.matrixAutoUpdate=false;
  const cells=new Map(),v=new T.Vector3(),mid=new T.Vector3();
  const at=i=>original.index?original.index.getX(i):i;
  source.updateWorldMatrix(true,false);
  const worldMatrix=source.matrixWorld.clone();
  let lastX=NaN,lastZ=NaN,b=null;
  for(let i=0;i<count;i+=3){
    if(i%1536===0&&yieldSlice.needed())await yieldSlice();
    const ia=at(i),ib=at(i+1),ic=at(i+2);
    const ax=p.getX(ia),ay=p.getY(ia),az=p.getZ(ia),bx=p.getX(ib),by=p.getY(ib),bz=p.getZ(ib),cx=p.getX(ic),cy=p.getY(ic),cz=p.getZ(ic);
    mid.set((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3);
    if(world)mid.applyMatrix4(worldMatrix);
    const x=Math.floor(mid.x/cell),z=Math.floor(mid.z/cell);
    if(x!==lastX||z!==lastZ){
      const key=x+','+z;b=cells.get(key);
      if(!b){b={indices:[],box:new T.Box3()};cells.set(key,b)}
      lastX=x;lastZ=z;
    }
    b.indices.push(ia,ib,ic);
    const min=b.box.min,max=b.box.max;
    min.x=Math.min(min.x,ax,bx,cx);min.y=Math.min(min.y,ay,by,cy);min.z=Math.min(min.z,az,bz,cz);
    max.x=Math.max(max.x,ax,bx,cx);max.y=Math.max(max.y,ay,by,cy);max.z=Math.max(max.z,az,bz,cz);
  }
  if(cells.size<2)return null;
  // Three breaks equal-depth opaque ties by object id, assigned on construction.
  // An ordered caller must wait here, not merely before parent.add.
  if(yieldSlice.turn)await yieldSlice.turn();
  for(const [key,b] of cells){
    if(yieldSlice.needed())await yieldSlice();
    const g=new T.BufferGeometry();
    for(const [name,a] of Object.entries(original.attributes))g.setAttribute(name,a);
    g.setIndex(b.indices);
    g.boundingBox=b.box;g.boundingSphere=b.box.getBoundingSphere(new T.Sphere());
    const m=new T.Mesh(g,source.material);m.name=label+' '+key;
    m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;
    m.customDepthMaterial=source.customDepthMaterial;m.customDistanceMaterial=source.customDistanceMaterial;
    m.renderOrder=source.renderOrder;m.layers.mask=source.layers.mask;
    m.userData={...source.userData,shadowSourceRadius:sourceRadius,spatialCell:key};
    m.updateMatrix();m.matrixAutoUpdate=false;root.add(m);measuredCell(m);
  }
  source.updateWorldMatrix(true,false);
  if(source.parent!==parent||source.geometry!==original||original.attributes.position!==p||p.version!==positionVersion||!source.visible||!source.matrixWorld.equals(worldMatrix)){for(const m of root.children)m.geometry.dispose();return null}
  root.userData={spatialTriangles:count/3,spatialCells:cells.size};
  root.spatialSource=source;parent.add(root);source.visible=false;
  return root;
}
const staticRoots=new Set();
// Explicit registrations only, for authored stationary scenery. No dynamic LOD groups.
export function staticSpatialBatch(mesh,cell=32){
  const build=staticSpatialBatchSteps(mesh,cell);
  for(;;){const next=build.next();if(next.done)return next.value}
}
export function* staticSpatialBatchSteps(mesh,cell=32){
  if(!mesh?.isMesh||!mesh.visible||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.material.transparent||mesh.geometry.attributes.position.version)return null;
  const root=yield* spatialBatchSteps(mesh,(mesh.name||"Scenery")+" cells",cell,true);
  if(root)staticRoots.add(stationaryRoot(root));return root;
}
// Late-installed static assets remain visible as whole meshes until their
// exact shared-buffer cells are ready. No partial partitions or LOD changes.
// Optional turn: survey at once, but construct and attach the cells only after
// that promise settles, so ids and sibling order follow the caller.
export async function staticSpatialBatchSliced(mesh,cell=32,label='Scenery partition',positionVersion=0,turn=null){
  if(!mesh?.isMesh||!mesh.visible||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.material.transparent||mesh.geometry.attributes.position.version!==positionVersion)return null;
  const trace=globalThis.__assetTrace;
  if(trace)trace.pending++;
  let start=performance.now();
  const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:label,phase:'install',start,end,ms:end-start});if(trace.events.length>600)trace.events.shift()}};
  const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));start=performance.now()};
  yieldSlice.needed=()=>performance.now()-start>=5;
  if(turn)yieldSlice.turn=async()=>{mark();await turn;await new Promise(r=>setTimeout(r,0));start=performance.now()};
  try{
    await yieldSlice();
    const root=await spatialBatchDeferred(mesh,(mesh.name||"Scenery")+" cells",cell,true,yieldSlice,positionVersion);
    if(root)staticRoots.add(stationaryRoot(root));return root;
  }catch(error){if(trace)trace.failures.push({name:label,error:String(error).slice(0,120)});console.warn(label,error);return null}
  finally{mark();if(trace)trace.pending--}
}
// Only static authored instances registered by their producer. Copy the
// exact transform and per-instance tint; use one intact fallback draw if
// the whole batch is cheaper. No animated crowd/foliage/water changes.
export function staticInstanceBatch(source,cell=32){
  if(!source?.isInstancedMesh||!source.visible||!source.parent||source.material.transparent||
     Array.isArray(source.material)||source.morphTexture||source.count<4)return null;
  const tri=(source.geometry.index?.count??source.geometry.attributes.position.count)/3;
  if(tri*source.count<10000)return null;
  const parent=source.parent,root=new T.Group(),cells=new Map(),matrix=new T.Matrix4(),point=new T.Vector3(),color=new T.Color();
  root.name=source.name+' instances';root.position.copy(source.position);root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
  root.updateMatrix();root.matrixAutoUpdate=false;source.updateWorldMatrix(true,false);
  for(let i=0;i<source.count;i++){
    source.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(source.matrixWorld);
    const key=Math.floor(point.x/cell)+','+Math.floor(point.z/cell);
    if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);
  }
  if(cells.size<2)return null;
  if(!source.geometry.boundingSphere)source.geometry.computeBoundingSphere();
  source.computeBoundingSphere();
  for(const [key,list] of cells){
    const m=new T.InstancedMesh(source.geometry,source.material,list.length);
    m.name=source.name+' '+key;m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;
    m.customDepthMaterial=source.customDepthMaterial;m.customDistanceMaterial=source.customDistanceMaterial;
    m.layers.mask=source.layers.mask;m.renderOrder=source.renderOrder;m.frustumCulled=source.frustumCulled;
    for(let j=0;j<list.length;j++){
      source.getMatrixAt(list[j],matrix);m.setMatrixAt(j,matrix);
      if(source.instanceColor){source.getColorAt(list[j],color);m.setColorAt(j,color);}
    }
    m.computeBoundingSphere();m.updateMatrix();m.matrixAutoUpdate=false;
    m.userData={...source.userData,spatialInstances:list.length,spatialTriangles:tri*list.length,spatialCell:key};root.add(m);
  }
  root.userData={spatialTriangles:tri*source.count,spatialCells:cells.size,staticInstances:true};
  root.spatialSource=source;parent.add(root);source.visible=false;staticRoots.add(stationaryRoot(root));return root;
}
export function retireSpatialBatch(root){
  if(!root)return;
  staticRoots.delete(root);root.removeFromParent();for(const m of root.children){if(m.isInstancedMesh)m.dispose();else m.geometry.dispose();}
}


// The expensive wide vistas can see most of a batch at once. In those
// cases an intact draw is cheaper than dozens of cells. Estimate both the
// main and active shadow-camera submissions, and use sections only when
// they remove enough triangles to justify their additional draw calls.
// Both choices display the same geometry/material, so no LOD or pop-in.
const projection=new T.Matrix4(),mainFrustum=new T.Frustum(),sphere=new T.Sphere();
// Only explicitly registered static partition roots may reuse transformed
// bounds. The actual sphere values and matrix are the authoritative inputs;
// late geometry compaction, reparenting, and any mutation invalidate the entry.
// Keep the dynamic rails/shell path and every frustum/hysteresis test intact.
const worldSphereCache=new WeakMap();
function exactWorldSphere(m,root){
  const bound=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;
  if(!root)return sphere.copy(bound).applyMatrix4(m.matrixWorld);
  let c=worldSphereCache.get(m);
  const src=root.spatialSource,center=bound.center,x=center.x,y=center.y,z=center.z,r=bound.radius;
  if(c&&c.root===root&&c.src===src&&c.parent===m.parent&&c.geometry===m.geometry&&c.bound===bound&&
     Object.is(c.x,x)&&Object.is(c.y,y)&&Object.is(c.z,z)&&Object.is(c.r,r)&&c.matrix.equals(m.matrixWorld))return c.world;
  if(!c){c={matrix:new T.Matrix4(),world:new T.Sphere()};worldSphereCache.set(m,c)}
  c.root=root;c.src=src;c.parent=m.parent;c.geometry=m.geometry;c.bound=bound;c.x=x;c.y=y;c.z=z;c.r=r;
  c.matrix.copy(m.matrixWorld);return c.world.copy(bound).applyMatrix4(m.matrixWorld);
}

export function chooseSpatialBatches(batches,camera,scene,renderer){
  camera.updateMatrixWorld();
  mainFrustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const frusta=[mainFrustum];
  if(renderer.shadowMap.enabled)for(const light of scene.children){
    const sh=light.isDirectionalLight&&light.castShadow&&light.shadow;
    if(sh&&(sh.autoUpdate||sh.needsUpdate||!sh.map))frusta.push(sh.getFrustum());
  }
  // A world-space sphere is identical for the main and every shadow frustum.
  // Transform it once, keeping every submission test and the same hysteresis.
  const intersections=(m,count,root)=>{
    const world=exactWorldSphere(m,root);
    let n=0;for(let j=0;j<count;j++)if(frusta[j].intersectsSphere(world))n++;
    return n;
  };
  for(const root of [...batches,...staticRoots]){
    let parent=root?.parent,attached=false;
    while(parent){if(parent===scene){attached=true;break}if(!parent.visible)break;parent=parent.parent;}
    if(!attached)continue;
    if(!root?.parent)continue;
    const src=root.spatialSource;if(!src?.parent)continue;
    src.updateWorldMatrix(true,false);
    const count=src.castShadow?frusta.length:1;
    const registered=staticRoots.has(root)?root:null;
    const wholeDraws=intersections(src,count,registered),whole=wholeDraws*root.userData.spatialTriangles;
    // If the full mesh misses both frusta, cells cannot improve its cost.
    if(whole===0){root.visible=false;src.visible=true;continue}
    // No cell draw can beat a rejected whole mesh. Only resolve the
    // explicit cell transforms when their intersections will be tested.
    // These registered cell roots have only immutable, identity local
    // transforms. Revalidate the parent/root matrices once; ordinary
    // generated rails and the rebuilding shell retain the original path.
    if(staticRoots.has(root)){root.parent.updateWorldMatrix(true,false);root.updateMatrixWorld(true)}
    else root.updateWorldMatrix(true,true);
    const threshold=root.visible?2900:3900;
    let cells=0,cellDraws=0;
    for(const m of root.children){
      const n=intersections(m,count,registered);
      cellDraws+=n;if(n)cells+=n*(m.userData.spatialTriangles??m.geometry.index.count/3);
      // Remaining draw and triangle contributions are nonnegative. Once
      // the partial cell cost cannot beat the whole draw, the result is fixed.
      if(whole-cells<=Math.max(0,cellDraws-wholeDraws)*threshold+1800)break;
    }
    const extra=Math.max(0,cellDraws-wholeDraws);
    // Hysteresis keeps the decision settled during small camera movements.
    const required=extra*threshold+1800;
    const useCells=whole-cells>required;
    root.visible=useCells;src.visible=!useCells;
  }
}
