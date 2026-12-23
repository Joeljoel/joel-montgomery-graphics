import * as T from './vendor/three.module.min.js';

// Preserve every original triangle and all its attributes, but stop treating
// a whole 100+ metre course as one frustum object. Chunks share the source
// vertex buffers: only small per-cell index buffers and tight bounds are new.
// Both the main camera and the actual sun cameras cull these independently.
export function spatialBatch(source,label,cell=32){
  const original=source?.geometry,parent=source?.parent;
  if(!original||!parent||original.index||original.groups.length||source.isInstancedMesh||
     Array.isArray(source.material)||source.material.transparent||original.morphAttributes.position?.length||
     original.drawRange.start!==0||original.drawRange.count!==Infinity)return null;
  const p=original.attributes.position;
  if(!p||p.count<9000||p.count%3)return null;
  original.computeBoundingSphere();
  const sourceRadius=original.boundingSphere.radius;
  const root=new T.Group();root.name=label;root.position.copy(source.position);
  root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
  root.updateMatrix();root.matrixAutoUpdate=false;
  const cells=new Map(),v=new T.Vector3();
  for(let i=0;i<p.count;i+=3){
    const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
    const key=Math.floor(x/cell)+','+Math.floor(z/cell);
    let b=cells.get(key);
    if(!b){b={indices:[],box:new T.Box3()};cells.set(key,b);}
    b.indices.push(i,i+1,i+2);
    for(let j=i;j<i+3;j++)b.box.expandByPoint(v.fromBufferAttribute(p,j));
  }
  if(cells.size<2)return null;
  for(const [key,b] of cells){
    const g=new T.BufferGeometry();
    for(const [name,a] of Object.entries(original.attributes))g.setAttribute(name,a);
    g.setIndex(new T.Uint32BufferAttribute(b.indices,1));
    g.boundingBox=b.box;g.boundingSphere=b.box.getBoundingSphere(new T.Sphere());
    const m=new T.Mesh(g,source.material);m.name=label+' '+key;
    m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;
    m.customDepthMaterial=source.customDepthMaterial;m.customDistanceMaterial=source.customDistanceMaterial;
    m.renderOrder=source.renderOrder;m.layers.mask=source.layers.mask;
    m.userData={...source.userData,shadowSourceRadius:sourceRadius,spatialCell:key};
    m.updateMatrix();m.matrixAutoUpdate=false;root.add(m);
  }
  root.userData={spatialTriangles:p.count/3,spatialCells:cells.size};
  root.spatialSource=source;parent.add(root);source.visible=false;
  return root;
}
export function retireSpatialBatch(root){
  if(!root)return;
  root.removeFromParent();for(const m of root.children)m.geometry.dispose();
}


// The expensive wide vistas can see most of a batch at once. In those
// cases an intact draw is cheaper than dozens of cells. Estimate both the
// main and active shadow-camera submissions, and use sections only when
// they remove enough triangles to justify their additional draw calls.
// Both choices display the same geometry/material, so no LOD or pop-in.
const projection=new T.Matrix4(),mainFrustum=new T.Frustum(),sphere=new T.Sphere();
export function chooseSpatialBatches(batches,camera,scene,renderer){
  camera.updateMatrixWorld();
  mainFrustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const frusta=[mainFrustum];
  if(renderer.shadowMap.enabled)for(const light of scene.children){
    const sh=light.isDirectionalLight&&light.castShadow&&light.shadow;
    if(sh&&(sh.autoUpdate||sh.needsUpdate||!sh.map))frusta.push(sh.getFrustum());
  }
  const intersects=(f,m)=>{
    sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
    return f.intersectsSphere(sphere);
  };
  for(const root of batches){
    if(!root?.parent)continue;
    const src=root.spatialSource;if(!src?.parent)continue;
    src.updateWorldMatrix(true,false);root.updateWorldMatrix(true,true);
    let whole=0,wholeDraws=0,cells=0,cellDraws=0;
    for(let j=0;j<frusta.length;j++){
      if(j&&!src.castShadow)continue;
      const f=frusta[j];
      if(intersects(f,src)){whole+=root.userData.spatialTriangles;wholeDraws++;}
      for(const m of root.children)if(intersects(f,m)){cells+=m.geometry.index.count/3;cellDraws++;}
    }
    const extra=Math.max(0,cellDraws-wholeDraws);
    // Hysteresis keeps the decision settled during small camera movements.
    const required=extra*(root.visible?2900:3900)+1800;
    const useCells=whole-cells>required;
    root.visible=useCells;src.visible=!useCells;
  }
}
