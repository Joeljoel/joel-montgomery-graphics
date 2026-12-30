import * as T from './vendor/three.module.min.js';

// A few continuous sedimentary beds (not a pile of independent boulders).
// All passage-side vertices stay inside C.walls collision footprint, and the
// decorative plaza return stays outside the width of the walking ramp.
// No changes to the gate frame, playable path, foliage or collision.
const pigments=[0xb8764f,0xa4603e,0xc99061,0xb67c53,0xd6a06c,0xa86b48,0xc4895c];
const mix=(a,b,t)=>a+(b-a)*t;
const wave=(x,k)=>.09*Math.sin(x*.61+k*.77)+.055*Math.sin(x*1.43+k*.52);
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});
function builder(){
  const P=[],K=[],I=[],colour=new T.Color();
  const put=(v,tint,shade)=>{
    colour.setHex(tint).multiplyScalar(shade);const i=P.length/3;
    P.push(...v);K.push(colour.r,colour.g,colour.b);return i;
  };
  const q=(a,b,c,d)=>I.push(a,b,c,b,d,c);
  const surface=(rows,cols,fn,rev=false)=>{
    const o=P.length/3;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const [v,tint,light]=fn(i,j);put(v,tint,light);}
    for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){
      const d=o+j*cols+i,c=d-1,b=d-cols,a=b-1;
      if(rev)q(c,d,a,b);else q(a,b,c,d);
    }
  };
  return {P,K,I,surface,finish(parent,name,sand=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
    const m=new T.Mesh(g,sand?new T.MeshPhongMaterial({vertexColors:true,shininess:5,specular:0x101010}):mat);m.name=name;m.castShadow=!sand;m.receiveShadow=true;parent.add(m);
    return m;
  }};
}
// Each row describes an eroded bedding break: recess, sloping foot, convex
// weathered face, straighter bedding, rounded shoulder, return to seam.
// Vary thickness and direction at the metre scale, not repeated equal blocks.
const row=[[0,.02,.68],[.07,.45,.74],[.23,.94,.92],[.65,1,1],[.88,.81,1.045],[.96,.47,1.01],[1,.02,.79]];
function bank(b,{side,start,end,v},base,roof){
  const breaks=[-2,4.1,7.25,9.12,11.34,12.2,14.74,16.54,18.12,roof];
  const n=9,perimeter=2*n+7,edge=.025;
  const fac=(u,k)=>.5+.28*Math.sin(u*.47+k*.9+side)+.18*Math.sin(u*1.17+k*.57);
  // n points on each straight long face; 2 points on each end, ordered
  // around a single sealed footprint. Duplicate corners only once at closure.
  const ring=(i,j,k)=>{
    let t,across;
    if(i<n){t=i/(n-1);across=0;}
    else if(i<n+4){t=1;across=(i-n+1)/4;}
    else if(i<n+4+n-1){t=1-(i-(n+4)+1)/(n-1);across=1;}
    else{t=0;across=1-(i-(2*n+3)+1)/4;}
    const [f,reach,light]=row[j],y=mix(breaks[k],breaks[k+1],f);
    const nominal=mix(start,end,t);
    const dy=(k===0&&j===0||k===breaks.length-2&&j===row.length-1)?0:wave(nominal,k+f);
    const shape=(reach-.02)*fac(nominal,k);
    const inner=7.03-.24*shape; // >=6.79: keep wood post visible
    const outerEdge=8.72+.36*shape;
    const x=side*mix(inner,outerEdge,across);
    // Break the end into broad irregular naturally eroded bedding; the
    // rearward-most rock remains inside the shortened jamb footprint.
    const endWeight=Math.sin(Math.PI*across);
    const z=nominal+(t===0?.13:t===1?-.13:0)*endWeight*(reach-.02)*(.72+.28*Math.sin(k*.83+x));
    return [[x,y+dy,z],pigments[(k+3*Number(side>0))%pigments.length],light*(.94+.08*fac(z,k))];
  };
  for(let k=0;k<breaks.length-1;k++)b.surface(row.length,perimeter,(i,j)=>ring(i,j,k),side<0);
  // The cap bridges both faces at the same high contour. Its slightly uneven
  // bed texture closes the rock instead of exposing an original orange box.
  b.surface(3,n,(i,j)=>{
    const z=mix(start,end,i/(n-1)),x=side*mix(7.03,8.72,j/2);
    return [[x,roof+(j===1?-.045:0),z],0xc99b76,1.025];
  },side<0);
  b.surface(3,n,(i,j)=>{
    const z=mix(start,end,i/(n-1)),x=side*mix(7.03,8.72,j/2);
    return [[x,-2,z],0xae7c5a,.66];
  },side>0);
}
function plazaReturn(b,base,hinge){
  // One outcropping, tapered naturally into the existing mountain. The
  // horizontal bedding continues from the gate wall into the plaza flank.
  const x0=6.78,x1=16.25,cols=23,breaks=[7.65,9.15,11.34,12.2,14.74,16.54,18.12,20.05];
  const crest=x=>19.85-7.33*((x-x0)/(x1-x0))**1.05+.31*Math.sin(x*1.38);
  const front=(x,y,k,reach)=>hinge-2.6-.38*(1-(x-x0)/(x1-x0))-.42*reach*(.63+.22*Math.sin(x*.8+k*.44)+.15*Math.cos(x*1.37+k*.7))+.15*Math.sin(y*.71+x*.53);
  for(let k=0;k<breaks.length-1;k++){
    // Fade bedding naturally to the descending crest; connected strips meet
    // at exact shared row boundaries, avoiding gaps and artificial seams.
    const y0=breaks[k],y1=breaks[k+1];
    b.surface(row.length,cols,(i,j)=>{
      const u=i/(cols-1),x=mix(x0,x1,u),[f,reach,light]=row[j];
      const zTop=crest(x),min=Math.min(y0,zTop),max=Math.min(y1,zTop);
      const y=mix(min,max,f)+wave(x,k+f)*Math.min(1,(max-min)/.35,Math.max(0,zTop-mix(min,max,f))/.15);
      const r=(reach-.02)*Math.min(1,(max-min)/.6)*Math.sin(Math.PI*mix(.15,.95,u))**.35;
      return [[x,y,front(x,y,k,r)],pigments[(k+2)%pigments.length],light*(.96+.07*Math.sin(x*.8+k))];
    },true);
  }
  // Continuous weathered upper back and end return; closes front to the
  // actual stone wing even from the canyon-side camera.
  b.surface(4,cols,(i,j)=>{
    const x=mix(x0,x1,i/(cols-1)),y=crest(x);
    return [[x,y+.02*Math.sin(j*Math.PI/3),mix(front(x,y,0,0),hinge+.1,j/3)],0xb98d6b,.94+.07*Math.sin(x*.60)];
  },false);
  for(let k=0;k<breaks.length-1;k++){
    b.surface(row.length,cols,(i,j)=>{
      const x=mix(x0,x1,i/(cols-1)),[f,reach,light]=row[j],top=crest(x),a=Math.min(top,breaks[k]),z=Math.min(top,breaks[k+1]);
      const y=mix(a,z,f)+wave(x,k+f)*Math.min(1,(z-a)/.35,Math.max(0,top-mix(a,z,f))/.15);
      const depth=(reach-.02)*Math.min(1,(z-a)/.6)*(.18+.14*Math.sin(x*.61+k*.83));
      return [[x,y,hinge+.1+depth],pigments[(k+1)%pigments.length],light*.94];
    },false);
  }
  b.surface(18,3,(i,j)=>{
    const x=x1,y=mix(7.65,crest(x1),j/17),z=mix(front(x,y,0,0),hinge+.1,i/2);
    return [[x,y,z],0xb98b66,.84+.12*j/17];
  },true);
}
export function canyonGateShoulders(root,C){
  const b=builder();
  for(const side of [-1,1]){
    const {start,end,inner}=C.shoulders,outer=C.apronWidth(side);
    // 0.08 m overlap under the legacy ramp and fan eliminates a hairline
    // crack while preserving exactly the existing ramp grade.
    const zs=[start,51,52,53,54,55,56,57,58,59,60,61,end],xs=[inner,6,6.4];
    for(let x=7;x<outer;x+=.65)xs.push(x);xs.push(outer);
    b.surface(zs.length,xs.length,(i,j)=>{
      const z=zs[j],x=side*xs[i],[X,Z]=C.point(z,x),wash=Math.sin(.51*X+.24*Z+.8*Math.sin(Z*.71)),ripple=Math.sin(1.41*Z+.4*X+wash);
      const shade=1+.078*wash+.04*ripple+.034*Math.sin(X*3.7+Z*2.9);
      return [[x,C.floorAt(z,x)-.045,z],0xe1ad6a,shade];
    },side>0);
    // Close the outer shoulder edge all the way to the bed, not a floating plane.
    b.surface(2,zs.length,(i,j)=>{
      const z=zs[i],x=side*outer;
      return [[x,j?C.floorAt(z,x)-.045:-1,z],0xba7546,j?.91:.72];
    },side>0);
  }
  return b.finish(root,'Canyon passage · continuous sand shoulders',true);
}
export function canyonGateRock(root,C){
  const b=builder();for(const w of C.walls)bank(b,w,C.base,C.roof);
  plazaReturn(b,C.base,C.hinge);
  return b.finish(root,'Canyon gate · continuous bedrock and plaza wing');
}

export function fitCanyonBerm(mesh,C){
  mesh.updateMatrix();const forward=mesh.matrix,back=forward.clone().invert(),v=new T.Vector3();
  // Replace only the previously raw local brim with a closed, rounded
  // stratified form in its EXACT original local bounding box.
  const source=mesh.geometry;source.computeBoundingBox();const {min,max}=source.boundingBox;
  const P=[],I=[],ring=[[-.5,-.38],[-.38,-.5],[.38,-.5],[.5,-.38],[.5,.38],[.38,.5],[-.38,.5],[-.5,.38]];
  const beds=[0,.22,.38,.57,.76,1],profile=[[0,.86],[.14,.97],[.68,1],[.90,.94],[1,.86]];
  for(let k=0;k<beds.length-1;k++)for(let j=0;j<profile.length;j++){
    const [f,r]=profile[j],h=mix(beds[k],beds[k+1],f);
    for(let n=0;n<ring.length;n++){
      const [x,z]=ring[n],y=h+.006*Math.sin(n*1.25+(k+f)*.65)*Math.sin(Math.PI*h);
      P.push(mix(min.x,max.x,.5+x*r),mix(min.y,max.y,y),mix(min.z,max.z,.5+z*r));
      const i=P.length/3-1;
      if(i>=8){const prev=i-n+(n+1)%8,I0=i-8,J0=prev-8;I.push(I0,i,J0,J0,i,prev);}
    }
  }
  for(let i=1;i<7;i++){I.push(0,i,i+1);const q=P.length/3-8;I.push(q,q+i+1,q+i);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const p=g.attributes.position;
  let moved=false,all=true;for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(forward);
    const u=C.along(v.x,v.z),w=C.across(v.x,v.z);
    const cut=u>49.8&&Math.abs(w)<=9.56;
    all&&=cut;
    if(cut){v.x-=C.nx*(u-49.8);v.z-=C.nz*(u-49.8);moved=true;
      v.applyMatrix4(back);p.setXYZ(i,v.x,v.y,v.z);}
  }
  if(all){mesh.removeFromParent();g.dispose();return;}
  // No source geometry disposal: the old cube may be shared.
  g.computeVertexNormals();mesh.geometry=g;
  mesh.material=mesh.material.clone();mesh.material.color.setHex(0xa96e48);
}

// The Wings north cliff has a 315-vertex old throat spur over the removed
// walls. Move just intersecting triangle vertices back to the original
// side-of-apron plane; no hole is cut through its closed bedrock surface.
export function fitCanyonWings(mesh,C){
  if(!mesh?.geometry?.index)return 0;
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index;
  if(!n||!p)return 0;
  const U=new Float32Array(p.count),V=new Float32Array(p.count),changed=new Set(),dirty=new Set();
  for(let i=0;i<p.count;i++){U[i]=C.along(p.getX(i),p.getZ(i));V[i]=C.across(p.getX(i),p.getZ(i));}
  for(let k=0;k<ix.count;k+=3){
    const ids=[ix.getX(k),ix.getX(k+1),ix.getX(k+2)];
    const u=ids.map(i=>U[i]),v=ids.map(i=>V[i]);
    if(Math.max(...u)<=49.8||Math.min(...u)>=61.15||Math.max(...v)<=-9.35||Math.min(...v)>=-5.2)continue;
    for(const i of ids)if(V[i]>-9.35&&V[i]<0)changed.add(i);
  }
  if(!changed.size)return 0;
  for(const i of changed){
    const delta=-9.35-V[i],x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x+C.nz*delta,y,z-C.nx*delta);
    if(p.getX(i)===x&&p.getY(i)===y&&p.getZ(i)===z)changed.delete(i);
  }
  for(let k=0;k<ix.count;k+=3){
    const ids=[ix.getX(k),ix.getX(k+1),ix.getX(k+2)];
    if(ids.some(i=>changed.has(i)))for(const i of ids)dirty.add(i);
  }
  // Wings stores normals as normalized signed bytes (not float vectors).
  // Never run computeVertexNormals on that packed buffer: its intermediate
  // sums would be quantized, and setXYZ(rawByte) silently saturates. Compute
  // area-weighted normals in float for the affected vertices only. Every
  // other packed normal remains byte-identical, with ZERO writes.
  const sums=new Map();for(const i of dirty)sums.set(i,new T.Vector3());
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cross=new T.Vector3();
  for(let k=0;k<ix.count;k+=3){
    const i=ix.getX(k),j=ix.getX(k+1),l=ix.getX(k+2);
    if(!dirty.has(i)&&!dirty.has(j)&&!dirty.has(l))continue;
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j).sub(a);c.fromBufferAttribute(p,l).sub(a);
    cross.crossVectors(b,c);
    if(dirty.has(i))sums.get(i).add(cross);
    if(dirty.has(j))sums.get(j).add(cross);
    if(dirty.has(l))sums.get(l).add(cross);
  }
  for(const [i,v] of sums)if(v.lengthSq()>1e-14){v.normalize();n.setXYZ(i,v.x,v.y,v.z);}
  // The pulled-back face exposes a narrow formerly north-facing green seam.
  // Recolour only moved green rock below the crest, not original cliff faces
  // or the separate foliage, and retain the original local pigment luminance.
  const colors=g.attributes.color,stone=new T.Color(0xb5744a),lum=.24*stone.r+.64*stone.g+.12*stone.b;
  let tinted=0;
  if(colors)for(const i of changed){
    const r=colors.getX(i),gg=colors.getY(i),bb=colors.getZ(i),y=p.getY(i);
    if(y>19.6||gg<r*.98||gg<bb*.95)continue;
    const light=Math.max(.62,Math.min(1.10,(.24*r+.64*gg+.12*bb)/lum));
    colors.setXYZ(i,stone.r*light,stone.g*light,stone.b*light);tinted++;
  }
  if(tinted)colors.needsUpdate=true;
  p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  return changed.size;
}
