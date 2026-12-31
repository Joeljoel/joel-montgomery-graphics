import * as T from './vendor/three.module.min.js';

// ReedwaterPassage, terminal fig only. Fourteen meridians run clockwise from +Z.
// The ends are split from their caps in the asset. Leave the buried cap, last
// band, boughs and every other tree at their original indices.
const FOOT=[356,357,360,362,364,366,368,370,372,374,376,378,380,382];
const NECK=[427,426,428,429,430,431,432,433,434,435,436,437,438,439];
const START=1368,END=START+5*14*6,N=56,TAU=2*Math.PI;
const levels=[-.38,-.22,-.115,-.025,.085,.22,.39,.6,.85,1.13,1.44,1.78,2.12];
// Azimuth in XZ, extra reach, angular width, rise and sideways curl.
// Long toes follow the open turf between the existing clumps on isle 3.
const roots=[
  [.94,.59,.18,1.48,-.15],[1.49,.29,.16,.81,.14],[2.02,.62,.155,1.72,.18],
  [2.60,.50,.19,1.02,-.14],[3.29,.32,.21,1.37,.12],[4.04,.55,.18,1.64,-.14],
  [4.96,.42,.23,.96,.17],[5.93,.61,.19,1.42,-.2]
];
const smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
const clamp=x=>Math.max(0,Math.min(1,x));
const byte=x=>Math.round(clamp(x)*255);

// One unrolled skin, once around the bole. Draw interrupted clefts with a
// lifted lip, then bend the grain around a healed knot on the approach side.
// RG = tangent slopes, B = linear pigment, A = dry/damp roughness.
let skin;
async function relief(slice){
  if(skin)return skin;
  const W=256,H=128,field=new Float32Array(W*H),rgba=new Uint8Array(W*H*4);
  const at=(x,y)=>(x&255)+W*Math.max(0,Math.min(H-1,y));
  let seed=1947;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let j=0;j<185;j++){
    const fine=j>=54,x=rand()*W,y=rand()*(H+32)-16,len=fine?4+rand()*11:13+rand()*24;
    const width=fine ? .58+rand()*.47:1.1+rand()*1.4,depth=fine ? .15+rand()*.23:.46+rand()*.4;
    const lean=rand()*5-2.5,phase=rand()*TAU,hand=rand()<.5?1:-1;
    for(let r=Math.max(0,Math.ceil(y-len));r<Math.min(H,y+len);r++){
      const t=(r-y)/len,k=1-t*t,mid=x+lean*t+1.12*Math.sin(.14*r+phase)+.27*Math.sin(.46*r+phase);
      const span=width*(.38+.62*k);
      for(let i=Math.floor(mid)-5;i<=mid+5;i++){
        const d=hand*(i-mid)/span;
        field[at(i,r)]+=depth*Math.min(1,4*k)*(.42*Math.max(0,1-Math.abs(d-1.1))-
          Math.max(0,1-Math.abs(d))**1.4);
      }
    }
    if(j%16===0&&slice.needed())await slice('fig clefts');
  }
  const height=new Float32Array(W*H);
  for(let y=0;y<H;y++){
    const v=y/H;
    for(let x=0;x<W;x++){
      const u=x*TAU/W,dx=x-96-.12*(y-45),dy=(y-45)*.54,r=Math.sqrt(dx*dx+dy*dy);
      const bow=1.7*Math.sin(5*u+9*v)+.83*Math.sin(13*u-19*v)+.51*Math.sin(7*u+38*v);
      const s=x+bow-dx*.87*Math.exp(-r*r/88),i=Math.floor(s);
      const f=lerp(field[at(i,y)],field[at(i+1,y)],s-i);
      const knot=.41*Math.max(0,1-Math.abs(r-4.8)/1.8)-.82*Math.max(0,1-r/3.7);
      height[at(x,y)]=f*smooth(r,2,8)+knot+.085*Math.sin(TAU*s/8)+.11*(rand()-.5);
    }
    if(y%8===7&&slice.needed())await slice('fig grain');
  }
  for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
      const i=at(x,y),f=height[i];
      rgba[4*i]=byte(.5+.41*(height[at(x-1,y)]-height[at(x+1,y)]));
      rgba[4*i+1]=byte(.5+.35*(height[at(x,y-1)]-height[at(x,y+1)]));
      rgba[4*i+2]=byte(.5+.63*f);
      rgba[4*i+3]=byte(Math.min(.97,.72+.12*smooth(y,10,37)-.19*f));
    }
    if(y%8===7&&slice.needed())await slice('fig relief');
  }
  const map=new T.DataTexture(rgba,W,H);
  map.name='Terminal fig · bark';map.wrapS=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return skin=map;
}

// r160 derivative frame, as for the park's oak. UV zero on every retained
// triangle. Leave its material response untouched, including the base roughness.
function finish(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    vec4 fig = texture2D(normalMap, vNormalMapUv);
    if (vNormalMapUv.y > 0.) {
      float amount = smoothstep(0.,.085,vNormalMapUv.y)*(1.-smoothstep(.75,1.,vNormalMapUv.y));
      diffuseColor.rgb *= 1. + amount * (fig.b - .5) * .98;
      roughnessFactor = mix(roughnessFactor,fig.a,amount);
      vec2 slope = (fig.rg*2.-1.) * normalScale;
      normal = normalize(normal + amount * (tbn[0]*slope.x + tbn[1]*slope.y));
    }`);
}
finish[Symbol.for('joelbot.occlusionRigid')]=true;

function carve(p,plan,i,h){
  const a=1.5*Math.PI-i*TAU/N,c=Math.cos(a),s=Math.sin(a);
  const turf=plan.lift(-108.9+.95*c,-77.9+.95*s);
  const y=22+h+lerp(turf,.78,smooth(h,.12,1.18));
  // Interpolate the donor's leaning centre and cross section between courses.
  const k=((i+N/2)%N)/4,j=Math.floor(k),f=k-j;
  const sample=(row,col)=>{
    const q=(col+14)%14;
    return row+((q<2)?1-q:q);
  };
  const row=y<p.getY(399)?384:y<p.getY(413)?398:412;
  const t=clamp((y-p.getY(row+1))/(p.getY(row+15)-p.getY(row+1)));
  const axis=(attr,r)=>lerp(p.array[3*sample(r,j)+attr],p.array[3*sample(r,j+1)+attr],f);
  const along=attr=>lerp(axis(attr,row),axis(attr,row+14),t);
  // Spread close to the soil, then carry a smaller roll up the trunk.
  const toe=(1-clamp((h+.18)/.71))**2.65;
  let flare=0,crest=0;
  for(const [angle,reach,width,rise,turn] of roots){
    const u=clamp((h+.21)/(rise+.21)),d=a-angle-turn*u*(2-u);
    const w=(d-TAU*Math.round(d/TAU))/(width*(1+.65*u));
    const swell=Math.exp(-w*w);
    flare+=reach*swell*(.67*toe+.33*(1-u)**2.15);
    crest+=swell*(1-u);
  }
  const drift=a+.067*Math.sin(3*a+2.8*h)+.032*Math.sin(4*a-4*h);
  const ridge=.52*Math.sin(8*drift+.8*h)+.35*Math.cos(13*drift-1.7*h)+.23*Math.sin(19*a+3*h);
  const cut=Math.max(0,-ridge),fade=1-smooth(h,1.32,2.6);
  const offset=flare+fade*(.047*ridge-.022*cut*cut-.036*(1-smooth(h,0,.55)));
  const damp=smooth(h+.41*flare,-.055,.28);
  const tone=(.65+.35*damp)*(.97+.23*ridge-.16*cut+.24*crest);
  return {x:along(0)+c*offset,y,z:along(2)+s*offset,
    rgb:[.227*tone,(.092+.014*damp)*tone,(.044+.006*damp)*tone]};
}

// A 4:1 fan at each end lands exactly on the old edges. Weld normals
// before splitting the UV seam. No normal rebuild on the surrounding mesh.
async function bole({position:p,normal:n,color:c},plan,slice){
  const P=[],C=[],I=[],uv=[],stride=N+1;
  function join(ids,v){
    const start=P.length/3;
    for(let i=0;i<=14;i++){
      const j=ids[(i+7)%14];
      P.push(p.getX(j),p.getY(j),p.getZ(j));
      C.push(c.getX(j),c.getY(j),c.getZ(j));uv.push(i/14,v);
    }
    return start;
  }
  const base=join(FOOT,0);
  for(const h of levels){
    const row=P.length/3;
    for(let i=0;i<=N;i++){
      const {x,y,z,rgb}=carve(p,plan,i%N,h);
      P.push(x,y,z);C.push(...rgb);uv.push(i/N,(h+.46)/3.12);
      if(row>15&&i){
        const a=row-stride+i-1,b=row+i-1;
        I.push(a,a+1,b+1,a,b+1,b);
      }
    }
    if(slice.needed())await slice('fig buttresses');
  }
  // Roll just the five exposed ends into the mound. Each triple follows
  // the centre meridian and its two shoulders, in the existing UV grid.
  // Radius at the soil, in metres from the authored collision centre.
  for(const [tip,radius] of [[6,1.31],[19,1.24],[24,1.47],[34,1.405],[45,1.34]]){
    for(const row of [1,2]){
      const centre=3*(15+row*stride+tip);
      const mid=Math.atan2(P[centre+2]+77.9,P[centre]+108.9);
      for(const side of [-1,0,1]){
        const k=centre+3*side,edge=Math.abs(side);
        const bearing=Math.atan2(P[k+2]+77.9,P[k]+108.9);
        const a=lerp(mid,bearing,row===1 ? .73:.86);
        const r=radius-.05*edge-(row===1?0:.036+.019*edge);
        const x=-108.9+r*Math.cos(a),z=-77.9+r*Math.sin(a);
        P[k]=x;P[k+1]=22+plan.lift(x,z)+(row===1 ? -.016:.044-.016*edge);P[k+2]=z;
      }
    }
  }
  const neck=join(NECK,1);
  for(let i=0;i<14;i++){
    const a=base+i,b=15+4*i,d=neck-stride+4*i,e=neck+i;
    I.push(a,a+1,b+2,d+2,e+1,e);
    for(let k=0;k<4;k++){
      const j=k<2?0:1;
      I.push(a+j,b+k+1,b+k,d+k,d+k+1,e+j);
    }
  }
  const part=new T.BufferGeometry();
  part.setAttribute('position',new T.Float32BufferAttribute(P,3));part.setIndex(I);
  part.computeVertexNormals();
  const normal=part.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
  for(let i=15;i<neck;i+=stride){
    v.fromBufferAttribute(normal,i).add(w.fromBufferAttribute(normal,i+N)).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);normal.setXYZ(i+N,v.x,v.y,v.z);
  }
  for(const [at,ids] of [[base,FOOT],[neck,NECK]])for(let i=0;i<=14;i++){
    const j=ids[(i+7)%14];
    normal.setXYZ(at+i,n.getX(j),n.getY(j),n.getZ(j));
  }
  return {position:P,normal:normal.array,color:C,uv,I};
}

export async function terminalFig(mesh,plan,slice){
  const g=mesh.geometry,m=mesh.material,{position:p}=g.attributes;
  if(mesh.name!=='Banyan_bark'||plan?.seed!==3||plan.x!==-109.15||plan.z!==-77.75||
     p.count!==4919||g.index?.count!==25728||g.attributes.uv||Object.keys(g.attributes).length!==3||
     ![p,g.attributes.normal,g.attributes.color].every(a=>a?.array instanceof Float32Array&&a.itemSize===3&&a.count===p.count)||
     !(g.index.array instanceof Uint16Array)||g.groups.length||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
     !m.isMeshStandardMaterial||m.name!=='Fig bark'||m.normalMap||!m.vertexColors||
     Math.abs(p.getZ(356)+76.8803)>.001||g.index.getX(START)!==356||g.index.getX(END)!==427)return;
  const patch=await bole(g.attributes,plan,slice),map=await relief(slice);
  const count=p.count+patch.position.length/3;
  const result=new T.BufferGeometry();
  for(const key of ['position','normal','color']){
    const data=new Float32Array(3*count);
    data.set(g.attributes[key].array);data.set(patch[key],3*p.count);
    result.setAttribute(key,new T.BufferAttribute(data,3));
  }
  const uv=new Uint16Array(count*2);
  for(let i=0;i<patch.uv.length;i++)uv[2*p.count+i]=Math.round(patch.uv[i]*65535);
  result.setAttribute('uv',new T.BufferAttribute(uv,2,true));
  const index=new Uint16Array(g.index.count+patch.I.length-(END-START));
  index.set(g.index.array.subarray(0,START));
  index.set(patch.I.map(i=>p.count+i),START);
  index.set(g.index.array.subarray(END),START+patch.I.length);
  result.setIndex(new T.BufferAttribute(index,1));
  result.computeBoundingBox();result.computeBoundingSphere();
  const material=m.clone();
  material.normalMap=map;material.normalScale.set(.52,.39);
  material.onBeforeCompile=finish;
  material.customProgramCacheKey=()=>'pond-terminal-bark-1';
  mesh.geometry=result;mesh.material=material;
}
