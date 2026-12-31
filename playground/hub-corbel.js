import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1628.0-dev';

// Section through the market overhang in (plaza radius, elevation).
// The head bears against the underside at 19, behind the amber nosing.
// A flared heel seats into the wall at r=47.47 and into the two earlier
// doorway returns. The lift opening and the water span have no corbels.
function pattern(){
  const V=(x,y)=>new T.Vector2(x,y);
  const curve=new T.QuadraticBezierCurve(V(44.97,18.27),V(46.47,18.03),V(47.18,16.68));
  const outline=[V(44.59,19.02),V(44.59,18.46),V(44.72,18.31),
    ...curve.getPoints(7),V(47.31,16.53),V(48.03,16.53),V(48.03,19.02)];
  const count=outline.length;
  const left=outline.map((p,i)=>{
    const d=outline[(i+1)%count].clone().sub(p).normalize();
    return V(-d.y,d.x);
  });
  // Intersect the two offset edges at each corner. Only the swept arch
  // shares shading normals. Keep the cast rim, fillet and web distinct.
  const bisector=left.map((n,i)=>n.clone().add(left[(i+count-1)%count]));
  const inset=bisector.map((b,i)=>b.clone().divideScalar(b.dot(left[i])));
  const ring=(r,z)=>outline.map((p,i)=>new T.Vector3(p.x+r*inset[i].x,p.y+r*inset[i].y,z));
  const batches=[];
  function strip(a,b,tint){
    const p=[],n=[],ids=[];
    for(let i=0;i<count;i++){
      const j=(i+1)%count,k=p.length/3;
      for(const h of [i,j]){
        const d=h>=3&&h<=10?bisector[h].clone().normalize():left[i];
        const edge=new T.Vector3(d.y,-d.x,0);
        const normal=edge.cross(b[h].clone().sub(a[h])).normalize();
        p.push(...a[h],...b[h]);n.push(...normal,...normal);
      }
      ids.push(k,k+2,k+1,k+2,k+3,k+1);
    }
    add(p,n,ids,tint);
  }
  function add(p,n,ids,tint){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setIndex(ids);batches.push([g,tint]);
  }
  const body=0xd2c2a1;
  strip(ring(0,-.17),ring(0,.17),body);
  for(const side of [-1,1]){
    const a=ring(0,side*.17),b=ring(.04,side*.21),c=ring(.13,side*.21),d=ring(.17,side*.17);
    const band=(u,v,col)=>side>0?strip(u,v,col):strip(v,u,col);
    band(a,b,0xeece91);band(b,c,body);band(c,d,0x826346);
    const face=T.ShapeUtils.triangulateShape(d.map(v=>V(v.x,v.y)),[]).flat();
    add(d.flatMap(v=>v.toArray()),d.flatMap(()=>[0,0,side]),side>0?face:face.reverse(),0x226173);
  }
  return batches;
}

let kit;
export function marketCorbel(fit,cx,cz,angle){
  kit??=pattern();
  // These parts only exist until the original fit bake.
  for(const [geometry,tint] of kit)part(fit,geometry,tint,cx,0,cz).rotation.y=-angle;
}

export function terraceFinish(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
  // The radial paving seams also live in this batch. Keep them matte.
  m.customProgramCacheKey=()=>'market-support-1';
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      float enamel=step(vColor.r,vColor.b);
      roughnessFactor=mix(.81,.43,enamel);
      metalnessFactor=.025*enamel;`);
  };
  m.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
  return m;
}
