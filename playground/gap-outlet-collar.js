import * as T from './vendor/three.module.min.js';

// Gap west wall outlet: the wall plate behind the exported pipe flange.
// It replaces the flat 'Outlet seat' disc inside the same outer radius. The pipe leans about 8 degrees out
// of the wall, so a tapered collar carries the upright plate up to the leaning flange and closes the gap
// around it. The barrel, flange, lip, bore and their bolts stay exactly as exported.
const Y=13.2,Z=-57,PLATE=-19.33,LEAN=.14,FLANGE=-19.18;
const STEEL=[.105,.17,.225],EDGE=[.2,.298,.374],GASKET=[.012,.022,.032],BOLT=[.592,.652,.694];
const seat=(r,t)=>FLANGE+LEAN*r*Math.sin(t)-.1;

export function outletCollar(){
  const position=[],color=[],index=[];
  // One band of a turned profile, wound to face out of the wall. Bands share no vertices, so edges stay crisp.
  function band(n,a,b,tint,y=Y,z=Z,flat=false){
    const at=([r,x],i)=>{
      const t=(i%n)*2*Math.PI/n;
      position.push(typeof x==='function'?x(r,t):x,y+r*Math.sin(t),z+r*Math.cos(t));color.push(...tint);
      return position.length/3-1;
    };
    if(flat){
      for(let i=0;i<n;i++){
        const p=at(a,i),q=at(b,i),s=at(a,i+1);index.push(p,q,s);
        if(b[0]>0)index.push(q,at(b,i+1),s);
      }
      return;
    }
    const base=position.length/3;
    for(let i=0;i<n;i++){at(a,i);at(b,i)}
    for(let i=0;i<n;i++){
      const p=base+2*i,s=base+2*((i+1)%n);
      index.push(p,p+1,s,p+1,s+1,s);
    }
  }
  const plate=[[3.12,-19.62],[3.12,PLATE-.06],[3.06,PLATE],[2.66,PLATE],[2.45,seat],[2.34,seat]];
  [EDGE,EDGE,STEEL,EDGE,GASKET].forEach((tint,i)=>band(48,plate[i],plate[i+1],tint));
  // Twelve wall anchors, larger than the flange bolts so they still read from the plaza.
  for(let i=0;i<12;i++){
    const t=(i+.5)*Math.PI/6,y=Y+2.86*Math.sin(t),z=Z+2.86*Math.cos(t);
    const head=[[.115,PLATE-.01],[.115,PLATE+.055],[.085,PLATE+.08],[0,PLATE+.08]];
    for(let k=0;k<3;k++)band(6,head[k],head[k+1],BOLT,y,z,true);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
  return geo;
}

// Same mesh, same single draw. The material is cloned because the paired east outlet shares the original.
export function fitOutletCollar(mesh){
  if(!mesh?.isMesh)return;
  mesh.geometry.dispose();mesh.geometry=outletCollar();
  mesh.material=mesh.material.clone();mesh.material.name='Outlet | wall plate steel';
  mesh.material.vertexColors=true;mesh.material.metalness=.2;mesh.material.roughness=.46;
}
