import * as T from './vendor/three.module.min.js';

// A repeating quarter-sawn cut, 2.8 x .86 m. Pack normal slopes in RG,
// linear pigment variation in B, and finish roughness in A. No colour
// space conversion on these data channels or on the baked linear colours.
let grain;
function oak(){
  if(grain)return grain;
  const w=128,h=64,field=new Float32Array(w*h),bytes=new Uint8Array(4*w*h);
  const wrap=(x,y)=>(x&(w-1))+w*(y&(h-1));
  let seed=311;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*2*Math.PI/w,v=y*2*Math.PI/h;
    const bow=.095*Math.sin(u+2*v)+.039*Math.sin(3*u-v)+.017*Math.sin(6*u+v);
    const t=v+bow;
    const ring=.5+.5*Math.cos(11*t+1.6*Math.sin(3*t)+.28*Math.cos(2*u));
    const pore=(seed=seed*16807%2147483647)/2147483647;
    field[wrap(x,y)]=.22*Math.cos(3*t)+.14*Math.sin(7*t)-.55*(ring**4-.27)
      +.09*Math.cos(23*t+u)+.24*(pore-.5);
  }
  const byte=x=>Math.min(255,Math.max(0,Math.round(x)));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=wrap(x,y),f=field[i];
    bytes[4*i]=byte(128+70*(field[wrap(x-1,y)]-field[wrap(x+1,y)]));
    bytes[4*i+1]=byte(128+105*(field[wrap(x,y-1)]-field[wrap(x,y+1)]));
    bytes[4*i+2]=byte(128+129*f);
    bytes[4*i+3]=byte(161-41*f);
  }
  grain=new T.DataTexture(bytes,w,h,T.RGBAFormat);
  grain.name='Basin oak · slope / grain / roughness';
  grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true;
  return grain;
}

// Palette keys are local to the named batches. One byte per vertex
// survives static indexing. 1 = upright, 2 = cross rail, 3 = floorboard,
// 4/5 = upright/rail on the curved garden screen. Zero leaves the
// original pigment and normal alone, including foliage and stock.
const key=(r,g,b)=>(Math.round(r*1023)<<20)|(Math.round(g*1023)<<10)|Math.round(b*1023);
function cuts(...axes){
  const table=new Map(),c=new T.Color();
  axes.forEach((colors,i)=>colors.forEach(hex=>{
    c.setHex(hex);table.set(key(c.r,c.g,c.b),i+1);
  }));
  return table;
}
const stock={
  swim:cuts([0x9f562e,0xd79046,0xde9d54],[],[0xf6ce8e,0xeabd7d]),
  resort:cuts([0xc58146,0x844628],[],[0xf6d6a5,0xe9c58c]),
  screen:cuts([],[],[],[0xa7582b,0xb36331,0xc5743b,0xad6031,0x743921],[0x6c3727,0xf3ab55]),
  shade:cuts([0x77391f],[0xe69947,0xb56830]),
  court:cuts([0x9e5126,0x572f25,0xd88741,0xc17636],[0xb46a33,0xa96032,0xdf9850,0xedaa54])
};

function finish(shader){
  const decl='varying float vOak;\n';
  shader.vertexShader=decl+'attribute float oakCut;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`#include <uv_vertex>
      vOak=step(.5,oakCut);
      vec3 q=position;
      float lateral=abs(normal.x)>.7?q.z:q.x;
      vec2 board=vec2(q.y,lateral);
      if(oakCut>1.5) board=vec2(q.x,abs(normal.y)>.7?q.z:q.y);
      if(oakCut>2.5) board=q.zx;
      if(oakCut>3.5){
        float run=.7071*(q.z-8.-q.x);
        board=oakCut>4.5?vec2(run,q.y):vec2(q.y,run);
      }
      vNormalMapUv=board/vec2(2.8,.86);`);
  shader.fragmentShader=decl+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`
      vec4 wood=texture2D(normalMap,vNormalMapUv);
      diffuseColor.rgb*=1.+vOak*(wood.b-.5)*.68;
      roughnessFactor=mix(roughnessFactor,wood.a,vOak);
      vec2 slope=(wood.rg*2.-1.)*normalScale;
      normal=normalize(normal+vOak*(tbn[0]*slope.x+tbn[1]*slope.y));`);
}

export function timberFinish(mesh,site){
  const {color,position}=mesh.geometry.attributes,table=stock[site],base=mesh.material;
  if(!color||!base.vertexColors)return;
  const axis=new Uint8Array(color.count);
  let tagged=0;
  for(let i=0;i<axis.length;i++){
    // Confine the food court finish to the lower millwork. Roof graphics
    // and all enamel sign batches keep their own materials.
    if(site==='court'&&position.getY(i)>3.8)continue;
    const a=table.get(key(color.getX(i),color.getY(i),color.getZ(i)));
    if(a){axis[i]=a;tagged++}
  }
  if(!tagged)return;
  mesh.geometry.setAttribute('oakCut',new T.BufferAttribute(axis,1));
  const m=base.isMeshStandardMaterial?base.clone():new T.MeshStandardMaterial({
    vertexColors:true,roughness:.64,side:base.side,shadowSide:base.shadowSide
  });
  m.normalMap=oak();m.normalScale.set(.24,.21);
  m.customProgramCacheKey=()=>'basin-oak-1';
  m.onBeforeCompile=finish;
  m.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
  mesh.material=m;
}

export function courtTimber(root){
  root.traverse(m=>{
    if(m.isMesh&&m.material.name==='Painted timber • baked corner colours')timberFinish(m,'court');
  });
}
