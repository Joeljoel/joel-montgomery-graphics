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
  const trace=globalThis.__assetTrace;
  if(trace)trace.pending++;
  let started=performance.now(),root=null,finished=false;
  const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Basin shell cells',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
  const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now();return current()};
  try{
    if(!await yieldSlice())return null;
    const sourceRadius=original.boundingSphere?.radius??0;
    root=new T.Group();root.name=label;root.position.copy(source.position);root.quaternion.copy(source.quaternion);root.scale.copy(source.scale);
    root.updateMatrix();root.matrixAutoUpdate=false;
    const cells=new Map(),at=i=>original.index?original.index.getX(i):i;
    let lastX=NaN,lastZ=NaN,b=null;
    for(let i=0;i<count;i+=3){
      if(i%768===0&&performance.now()-started>=5&&!await yieldSlice())return null;
      const ia=at(i),ib=at(i+1),ic=at(i+2);
      const ax=p.getX(ia),ay=p.getY(ia),az=p.getZ(ia),bx=p.getX(ib),by=p.getY(ib),bz=p.getZ(ib),cx=p.getX(ic),cy=p.getY(ic),cz=p.getZ(ic);
      const x=Math.floor(((ax+bx+cx)/3)/cell),z=Math.floor(((az+bz+cz)/3)/cell);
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
    if(cells.size<2||!current())return null;
    for(const [key,b] of cells){
      if(performance.now()-started>=5&&!await yieldSlice())return null;
      const g=new T.BufferGeometry();for(const [name,a] of Object.entries(original.attributes))g.setAttribute(name,a);
      g.setIndex(b.indices);g.boundingBox=b.box;g.boundingSphere=b.box.getBoundingSphere(new T.Sphere());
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
