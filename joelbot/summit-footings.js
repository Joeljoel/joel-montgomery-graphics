import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// In the bracket frame Y points into the slide and Z follows the flume.
// Collect only triangles crossing the shoe footprint, once at load time.
// Reprofile the Blender shell at each vertex, leaving the pivot fixed.
function cradle(source,hull,pose,frame,dish){
  const toLocal=pose.clone().invert().multiply(frame.matrixWorld.clone().invert()).multiply(hull.matrixWorld);
  const {index,attributes:{position:vertices}}=hull.geometry;
  const points=[],faces=[];
  for(let i=0;i<vertices.count;i++)points.push(new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(toLocal));
  for(let i=0;i<(index?.count??vertices.count);i+=3){
    const a=points[index?index.getX(i):i],b=points[index?index.getX(i+1):i+1],c=points[index?index.getX(i+2):i+2];
    if(Math.max(a.x,b.x,c.x)<-1.8||Math.min(a.x,b.x,c.x)>1.8||
       Math.max(a.z,b.z,c.z)<-.5||Math.min(a.z,b.z,c.z)>.5)continue;
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
    if(Math.abs(det)>1e-9)faces.push({a,b,c,bx,bz,cx,cz,det});
  }
  function surface(x,z){
    let y=Infinity;
    for(const {a,b,c,bx,bz,cx,cz,det} of faces){
      const r=((x-a.x)*cz-(z-a.z)*cx)/det,t=((z-a.z)*bx-(x-a.x)*bz)/det;
      if(r<-.00001||t<-.00001||r+t>1.00001)continue;
      const h=a.y+r*(b.y-a.y)+t*(c.y-a.y);
      if(h>-.58)y=Math.min(y,h);
    }
    return y;
  }
  const geo=source.clone(),v=geo.attributes.position;
  let missed=0,min=Infinity,max=-Infinity;
  for(let i=0;i<v.count;i++){
    const u=v.getX(i),x=u*(dish ? .62 : .945),z=v.getZ(i);
    let y=surface(x,z);
    if(!Number.isFinite(y)){missed++;y=0}
    const skin=.94*Math.max(0,Math.abs(u)-.97)**2,depth=v.getY(i)-skin;
    const weight=Math.abs(u)>1?1:T.MathUtils.smoothstep(depth,-.39,-.15);
    const yy=depth+weight*(y-.014);
    v.setXYZ(i,x,yy,z);
    min=Math.min(min,y-yy);max=Math.max(max,y);
  }
  // Check the skin spans as well as vertices against the real underside.
  const ids=geo.index,center=new T.Vector3(),pt=new T.Vector3();
  for(let i=0;i<(ids?.count??v.count);i+=3){
    center.set(0,0,0);
    for(let j=0;j<3;j++)center.add(pt.fromBufferAttribute(v,ids?ids.getX(i+j):i+j));
    center.multiplyScalar(1/3);
    min=Math.min(min,surface(center.x,center.z)-center.y);
  }
  // Seat the closest part just outside the shell, including curved spans.
  const adjust=Math.min(.012,min-.003);
  geo.translate(0,-adjust,0);min-=adjust;
  geo.computeVertexNormals();geo.applyMatrix4(pose);
  return {geo,missed,min,max};
}

// Keep original columns until the kit has loaded and we have measured
// the underside of the real slide. In particular the bowl is not level.
export function dressSummit(live,frame,candidates,d){
  parkAsset('SummitKit',asset=>{
    const nodes=Object.fromEntries(asset.children.map(n=>[n.name,n]));
    const {Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth}=nodes;
    if(![Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth].every(o=>o?.isMesh))return;
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
    const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.38});
    for(const mesh of [Ledge,Cascades]){
      mesh.material=stone;stone.side=T.DoubleSide;mesh.receiveShadow=true;mesh.castShadow=false;
      live.add(mesh);
    }
    const root=frame.parent;
    root.updateWorldMatrix(true,true);
    const bowl=frame.getObjectByName('Summit bowl'),targets=[];
    root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return;
      if(o.geometry.type==='BufferGeometry'&&(o.material.color?.getHex()===0x174078||o.parent===frame&&o.material.vertexColors))targets.push(o);
    });
    bowl.traverse(o=>{if(o.isMesh)targets.push(o)});
    const ray=new T.Raycaster(),up=new T.Vector3(0,1,0);
    ray.far=1.65;
    const placements=[],shoes=[];
    for(const c of candidates){
      const {y,foot,face}=c;
      let {x,z}=c;
      // Pull only the outboard dish post off the curb onto the same slab.
      const radius=Math.hypot(x-d.origin,z-8);
      if(c.dish&&radius>47.4&&radius<48){
        x=d.origin+(x-d.origin)*47.03/radius;z=8+(z-8)*47.03/radius;
      }
      if(foot!==8||Math.hypot(x-d.origin,z-8)>47.414)continue;
      if(Array.from({length:16},(_,i)=>i*Math.PI/8).some(a=>d.wave.contains(x+.58*Math.cos(a),z+.58*Math.sin(a))))continue;
      const start=frame.localToWorld(new T.Vector3(x,y-1,z));
      ray.set(start,up);
      const hit=ray.intersectObjects(targets,false)[0];
      if(!hit||Math.abs(hit.distance-1)>.65)continue;
      const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if(normal.y<0)normal.negate();
      if(normal.y<.74)continue;
      const forward=new T.Vector3(Math.sin(face),0,Math.cos(face)).projectOnPlane(normal).normalize();
      const basis=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(normal,forward),normal,forward);
      const h=frame.worldToLocal(hit.point).y;
      const pivot=h-.327/normal.y;
      const mount=basis.setPosition(x,h,z);
      const fit=cradle(Saddle.geometry,hit.object,mount,frame,c.dish);
      if(fit.missed||fit.min<0){console.warn('Summit contact skipped',x,z,fit.missed,fit.min);continue}
      shoes.push(fit);
      // The last support beside the kerb has less space for a concrete pad.
      const size=Math.min(1,(47.99-Math.hypot(x-d.origin,z-8))/.724);
      placements.push({
        Plinth:new T.Matrix4().makeScale(size,1,size).setPosition(x,foot,z),
        Socket:new T.Matrix4().makeScale(size,1,size).setPosition(x,foot,z),
        Column:new T.Matrix4().makeScale(1,pivot-foot-.34,1).setPosition(x,foot+.34,z),
        Pivot:new T.Matrix4().makeTranslation(x,pivot,z),
        Saddle:mount
      });
      c.retire();
    }
    if(!placements.length)return;
    const shoe=new T.Mesh(mergeGeometries(shoes.map(s=>s.geo)),steel);
    shoe.name='Summit Saddle';shoe.receiveShadow=true;
    shoe.userData.contacts=placements.map((p,i)=>({pose:p.Saddle,min:shoes[i].min,max:shoes[i].max}));
    frame.add(shoe);
    for(const n of [Column,Socket,Pivot,Plinth]){
      const batch=new T.InstancedMesh(n.geometry,n===Plinth?stone:steel,placements.length);
      batch.name='Summit '+n.name;
      placements.forEach((p,i)=>batch.setMatrixAt(i,p[n.name]));
      batch.receiveShadow=true;frame.add(batch);
    }
  },'0.288.0-dev');
}
