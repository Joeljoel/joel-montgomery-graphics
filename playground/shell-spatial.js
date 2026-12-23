import * as T from './vendor/three.module.min.js';

// Asynchronous counterpart to spatialBatch for the park's two late
// shell edits. The intact, updated mesh remains visible until the exact
// new cell indices and bounds are ready. No LOD or change to triangles.
export async function shellSpatialBatch(source,label,cell,current){
  const original=source?.geometry,parent=source?.parent;
  if(!original||!parent||original.groups.length||source.isInstancedMesh||Array.isArray(source.material)||
     source.material.transparent||original.morphAttributes.position?.length||original.drawRange.start!==0||
     original.drawRange.count!==Infinity)return null;
  const p=original.attributes.position,count=original.index?.count??p?.count??0;
  if(!p||count<9000||count%3||!current())return null;
  const trace=null;
  if(trace)trace.pending++;
  let started=performance.now(),root=null,finished=false;
  const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Basin shell cells',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
  const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now();return current()};
  try{
    if(!await yieldSlice())return null;
    const sourceRadius=original.boundingSphere?.radius??0;
    root=new T.Group();root.name=label;root.position.copy(source.position);root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
    root.updateMatrix();root.matrixAutoUpdate=false;
    const cells=new Map(),v=new T.Vector3(),mid=new T.Vector3(),at=i=>original.index?original.index.getX(i):i;
    for(let i=0;i<count;i+=3){
      if(i%768===0&&performance.now()-started>=5&&!await yieldSlice())return null;
      const ia=at(i),ib=at(i+1),ic=at(i+2);
      mid.set((p.getX(ia)+p.getX(ib)+p.getX(ic))/3,(p.getY(ia)+p.getY(ib)+p.getY(ic))/3,(p.getZ(ia)+p.getZ(ib)+p.getZ(ic))/3);
      const key=Math.floor(mid.x/cell)+','+Math.floor(mid.z/cell);
      let b=cells.get(key);
      if(!b){b={indices:[],box:new T.Box3()};cells.set(key,b)}
      b.indices.push(ia,ib,ic);
      b.box.expandByPoint(v.fromBufferAttribute(p,ia));b.box.expandByPoint(v.fromBufferAttribute(p,ib));b.box.expandByPoint(v.fromBufferAttribute(p,ic));
    }
    if(cells.size<2||!current())return null;
    for(const [key,b] of cells){
      if(performance.now()-started>=5&&!await yieldSlice())return null;
      const g=new T.BufferGeometry();for(const [name,a] of Object.entries(original.attributes))g.setAttribute(name,a);
      g.setIndex(new T.Uint32BufferAttribute(b.indices,1));g.boundingBox=b.box;g.boundingSphere=b.box.getBoundingSphere(new T.Sphere());
      const m=new T.Mesh(g,source.material);m.name=label+' '+key;
      m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;
      m.customDepthMaterial=source.customDepthMaterial;m.customDistanceMaterial=source.customDistanceMaterial;
      m.renderOrder=source.renderOrder;m.layers.mask=source.layers.mask;
      m.userData={...source.userData,shadowSourceRadius:sourceRadius,spatialCell:key};
      m.updateMatrix();m.matrixAutoUpdate=false;root.add(m);
    }
    if(!current())return null;
    root.userData={spatialTriangles:count/3,spatialCells:cells.size};root.spatialSource=source;
    finished=true;return root;
  }finally{
    mark();if(trace)trace.pending--;
    if(!finished&&root)for(const m of root.children)m.geometry.dispose();
  }
}
