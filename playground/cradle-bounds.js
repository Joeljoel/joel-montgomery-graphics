// Bounds for consecutive source triangle blocks. The support solver still
// samples the original triangle order and transforms the exact original vertices.
const BLOCK=288;
// Keep the inner scan synchronous. Only enter the async path at a deadline.
function measureBlock(p,ix,first,end){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=first;i<end;i++){
    const k=ix?ix.getX(i):i,x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
  }
  return {first,end,x0,y0,z0,x1,y1,z1};
}
export async function cradleBounds(hulls,work){
  const byGeometry=new WeakMap();
  for(const o of hulls){
    const g=o?.geometry,p=g?.attributes.position,ix=g?.index,count=ix?.count??p?.count??0;
    if(!p||count<576||count%3||byGeometry.has(g))continue;
    const pv=p.version,iv=ix?.version,blocks=[];
    for(let first=0;first<count;first+=BLOCK){
      blocks.push(measureBlock(p,ix,first,Math.min(first+BLOCK,count)));
      if(work?.needed())await work();
    }
    if(g.attributes.position===p&&g.index===ix&&p.version===pv&&ix?.version===iv)byGeometry.set(g,{p,ix,pv,iv,count,blocks});
  }
  return g=>{const b=byGeometry.get(g);return b&&g.attributes.position===b.p&&g.index===b.ix&&b.p.version===b.pv&&b.ix?.version===b.iv?b.blocks:null};
}
// Exact vertical support-hit query. Three's local ray and triangle routines
// remain the authority. Block bounds merely skip provably disjoint triangles.
import * as T from './vendor/three.module.min.js';
export function makeBlockedRay(blockLookup){
  const inv=new T.Matrix4(),ray=new T.Ray(),box=new T.Box3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),pt=new T.Vector3(),world=new T.Vector3();
  return (raycaster,objects)=>{
    let best=null;
    for(const o of objects){
      if(!o.layers.test(raycaster.layers))continue;
      const g=o.geometry,p=g?.attributes.position,ix=g?.index,m=o.material,blocks=blockLookup(g);
      if(!o.isMesh||!p||!blocks||Array.isArray(m)||!m||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphAttributes.position?.length||o.isSkinnedMesh||o.isInstancedMesh)return undefined;
      inv.copy(o.matrixWorld).invert();ray.copy(raycaster.ray).applyMatrix4(inv);
      for(const block of blocks){
        box.min.set(block.x0,block.y0,block.z0).addScalar(-.0001);box.max.set(block.x1,block.y1,block.z1).addScalar(.0001);
        if(!ray.intersectsBox(box))continue;
        for(let i=block.first;i<block.end;i+=3){
          const ia=ix?ix.getX(i):i,ib=ix?ix.getX(i+1):i+1,ic=ix?ix.getX(i+2):i+2;
          a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);
          const hit=m.side===T.BackSide?ray.intersectTriangle(c,b,a,true,pt):ray.intersectTriangle(a,b,c,m.side===T.FrontSide,pt);
          if(!hit)continue;world.copy(pt).applyMatrix4(o.matrixWorld);const distance=raycaster.ray.origin.distanceTo(world);
          if(distance<raycaster.near||distance>raycaster.far||best&&distance>=best.distance)continue;
          best={object:o,distance,point:world.clone(),faceIndex:i/3,face:{normal:T.Triangle.getNormal(a,b,c,new T.Vector3())}};
        }
      }
    }
    return best;
  };
}
