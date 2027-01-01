import * as T from './vendor/three.module.min.js';

// Two small repeating finishes. The original GLB tint / baked vertex
// colours carry the palette. The second UV selects a finish independently
// of the texture repeat, so even the mixed stair assembly stays one draw.
const stone=0,grip=1,paint=2,amber=3,bronze=4,alloy=5,turf=6,seal=7;
const finishes=[[.87,0],[.77,0],[.47,.07],[.36,.035],[.53,.46],[.38,.56],[.96,0],[.69,.02]];
let packed;
function finishTable(){
  const data=new Uint8Array(finishes.length*4);
  finishes.forEach(([r,m],i)=>data.set([255,Math.round(255*r),Math.round(255*m),255],4*i));
  const t=new T.DataTexture(data,finishes.length,1);
  t.name='Park approach · surface finishes';t.channel=1;t.needsUpdate=true;
  return t;
}

let mineral,coating;
function grain(rock){
  const size=64,count=size*size;
  const height=new Float32Array(count),rgb=new Uint8Array(count*4),normal=new Uint8Array(count*4);
  let seed=417;
  const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  for(let y=0;y<size;y++){
    const line=rand()-.5;
    for(let x=0;x<size;x++){
      const i=x+y*size,k=i*4;
      const grit=rand()-.5,chip=rand()<.044?rand():0;
      const bed=Math.sin((y*4+1.3*Math.sin(x*Math.PI/16)+Math.sin(x*Math.PI/32))*Math.PI/32);
      const v=rock?245+grit*11+3*bed+3*line-26*chip:251+grit*4+4*line-6*chip;
      rgb[k]=Math.min(255,v+(rock?2:0));rgb[k+1]=v;rgb[k+2]=v-(rock?3:0);rgb[k+3]=255;
      height[i]=rock?grit*14-24*chip+line*5+bed*6:grit*5+line*6-6*chip;
    }
  }
  for(let i=0;i<count;i++){
    const k=i*4,x=i%size;
    const dx=height[x?i-1:i+63]-height[x<63?i+1:i-63];
    const dy=height[(i+count-size)%count]-height[(i+size)%count];
    normal[k]=128+dx;normal[k+1]=128+dy;
    normal[k+2]=128+Math.sqrt(127*127-dx*dx-dy*dy);normal[k+3]=255;
  }
  function tile(bytes,label){
    const t=new T.DataTexture(bytes,size,size);
    t.name=(rock?'Honed sand':'Satin coat')+' · '+label;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;return t;
  }
  const map=tile(rgb,'colour');map.colorSpace=T.SRGBColorSpace;
  return {map,normalMap:tile(normal,'grain')};
}

function surface(g,material,rock,kind){
  const {position:p,normal:n,color:c}=g.attributes;
  const uv=new Float32Array(p.count*2),mr=new Uint8Array(p.count*2);
  const tone=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));
    const id=typeof kind==='number'?kind:kind(tone.fromBufferAttribute(c,i));
    // Broad, cut stone. Keep a finer tooth in the non-slip tread.
    const rate=id===stone ? .66 : id===grip ? 1.5 : 2;
    uv[2*i]=(a>b&&a>d?z:x)*rate;
    uv[2*i+1]=(b>=a&&b>d?-z:y)*rate;
    mr[2*i]=16+32*id;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('uv1',new T.BufferAttribute(mr,2,true));
  packed??=finishTable();
  const maps=rock?(mineral??=grain(true)):(coating??=grain(false));
  material.setValues({...maps,roughnessMap:packed,metalnessMap:packed,roughness:1,metalness:1});
  material.normalScale.setScalar(rock ? .83 : .66);
  material.needsUpdate=true;
  return material;
}

// Each tube has split vertices along the exported octagonal faces.
// Average matching ends, leaving plates, square posts and cap rims hard.
function rollRail({position:p,normal:n}){
  const links=new Int32Array(p.count),heads=new Int32Array(16384);
  const bits=new Uint32Array(p.array.buffer,p.array.byteOffset,3*p.count);
  const src=n.array.slice(),v=new T.Vector3(),sum=new T.Vector3(),q=new T.Vector3();
  const bucket=i=>(Math.imul(bits[3*i],31)^Math.imul(bits[3*i+1],277)^bits[3*i+2])&16383;
  for(let i=0;i<p.count;i++){
    const h=bucket(i);links[i]=heads[h];heads[h]=i+1;
  }
  for(let i=0;i<p.count;i++){
    v.fromArray(src,3*i);sum.copy(v);
    for(let j=heads[bucket(i)]-1;j>=0;j=links[j]-1){
      if(i===j||p.getX(i)!==p.getX(j)||p.getY(i)!==p.getY(j)||p.getZ(i)!==p.getZ(j))continue;
      q.fromArray(src,3*j);
      if(v.dot(q)>.48)sum.add(q);
    }
    sum.normalize().toArray(n.array,3*i);
  }
}

export function waveGuards(root){
  root.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
    const isRail=o.material.name==='03 | Muted amber enamel';
    if(!isRail&&o.material.name!=='06 | Oxidized bronze plates')return;
    const g=o.geometry,{position:p,normal:n,uv}=g.attributes;
    if(uv||!n||!(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
       p.isInterleavedBufferAttribute||n.isInterleavedBufferAttribute)return;
    surface(g,o.material,false,isRail?amber:bronze);
    if(isRail)rollRail(g.attributes);
  });
}

// The plate rims and the hex nuts share vertices with their caps. Split
// only the machined flats, leaving the rounded casting's fillets intact.
function cutFlats(source){
  const {position:p,normal:n,color:c}=source.attributes;
  const P=[],N=[],C=[],ids=[],slots=Array.from({length:p.count},()=>[]);
  const a=new T.Vector3(),b=a.clone(),d=a.clone(),face=a.clone();
  for(let i=0;i<source.index.count;i+=3){
    const ia=source.index.getX(i),ib=source.index.getX(i+1),ic=source.index.getX(i+2);
    T.Triangle.getNormal(a.fromBufferAttribute(p,ia),b.fromBufferAttribute(p,ib),d.fromBufferAttribute(p,ic),face);
    const flat=Math.abs(face.y)>.9999||c.getX(ia)>.5||c.getX(ia)<.015;
    for(const j of [ia,ib,ic]){
      const v=flat?face:a.fromBufferAttribute(n,j);
      let k=slots[j].find(k=>N[3*k]*v.x+N[3*k+1]*v.y+N[3*k+2]*v.z>.99999);
      if(k===undefined){
        k=P.length/3;slots[j].push(k);
        P.push(p.getX(j),p.getY(j),p.getZ(j));
        N.push(v.x,v.y,v.z);
        C.push(c.getX(j),c.getY(j),c.getZ(j));
      }
      ids.push(k);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(ids);return g;
}

// Plinth, flange and bolts are already fitted. Vary their finish in
// prototype space only. The shared stone and steel also serve unrelated
// meshes, so never change either original material.
export async function summitBases({Column,Socket,Plinth},stoneMat,steel,work){
  const bases=new Map();
  const plinth=Plinth.geometry.clone(),socket=Socket.geometry,column=Column.geometry;
  if(plinth.index?.count===324&&plinth.attributes.color&&!plinth.attributes.uv){
    const {position:p,color:c}=plinth.attributes;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),k=y<.04 ? .65 : y<.26 ? .88 : y<.30 ? .96 : 1;
      c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);
    }
    bases.set(Plinth,{geometry:plinth,material:surface(plinth,stoneMat.clone(),true,stone)});
  }
  if(socket.index?.count===2184&&socket.attributes.color&&!socket.attributes.uv){
    if(work.needed())await work();
    const g=cutFlats(socket);
    if(work.needed())await work();
    bases.set(Socket,{geometry:g,material:surface(g,steel.clone(),false,c=>
      c.r<.015?seal:c.r>.5?bronze:c.r>.22?alloy:paint)});
  }
  // The GLB shares the barrel rings with both end caps. Separate the
  // cap normals without moving a single triangle or changing the bounds.
  if(column.index?.count===180&&column.attributes.position.count===32&&!column.attributes.uv){
    if(work.needed())await work();
    const g=column.toNonIndexed(),{position:p,normal:n}=g.attributes;
    const v=new T.Vector3();
    for(let i=0;i<p.count;i+=3){
      const y=p.getY(i),cap=p.getY(i+1)===y&&p.getY(i+2)===y;
      for(let j=i;j<i+3;j++){
        if(cap)v.set(0,y?1:-1,0);
        else v.set(p.getX(j),0,p.getZ(j)).normalize();
        n.setXYZ(j,v.x,v.y,v.z);
      }
    }
    const material=surface(g,steel.clone(),false,paint),uv=g.attributes.uv;
    // Unwrap the barrel through the seam. The separate cap islands
    // retain their planar projection regardless of the instance height.
    const turn=i=>Math.atan2(p.getZ(i),p.getX(i))/(2*Math.PI);
    for(let i=0;i<p.count;i+=3){
      if(n.getY(i))continue;
      const u=turn(i);
      for(let j=i;j<i+3;j++){
        const t=turn(j);
        uv.setXY(j,3*(t+Math.round(u-t)),p.getY(j)*12);
      }
    }
    bases.set(Column,{geometry:g,material});
  }
  return bases;
}

export function finishApproach(mesh){
  const mat=new T.MeshStandardMaterial({vertexColors:true});
  mesh.material=surface(mesh.geometry,mat,true,c=>{
    if(c.b>c.r)return paint;
    if(c.g>c.r)return turf;
    if(c.r>.97&&c.b<.1)return amber;
    return c.r>.8&&c.g>.55&&c.g<.67?grip:stone;
  });
}
