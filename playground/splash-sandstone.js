import {replaceStoneForm} from './weathered-stone.js?v=0.491.0-dev';
import * as T from './vendor/three.module.min.js';
import {bake as plainBake} from './models.js?v=0.10.0';

// Coverage is semantic, not a whole-scene material override. Four related
// treatments: weathered cliffs, laid/cut courses, damp toes, distant strata.
export const ROCK={natural:1,cut:2,wet:3,high:4};
const REV='splash-sandstone-2';
let tile;
function mineralTile(){
  if(tile)return tile;
  let seed=71451;
  const noise=Float32Array.from({length:128*128},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
  const hash=(x,y)=>noise[((x+197*y)&127)+128*((y+29*x)&127)];
  function lattice(x,y,nx,ny){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const f=u*u*(3-2*u),g=v*v*(3-2*v);
    const lo=(1-f)*hash((a%nx+nx)%nx,(b%ny+ny)%ny)+f*hash(((a+1)%nx+nx)%nx,(b%ny+ny)%ny);
    const hi=(1-f)*hash((a%nx+nx)%nx,((b+1)%ny+ny)%ny)+f*hash(((a+1)%nx+nx)%nx,((b+1)%ny+ny)%ny);
    return (1-g)*lo+g*hi;
  }
  const size=256,data=new Uint8Array(size*size*4),blend=(u,v,a,b)=>lattice(u*a,v*b,a,b);
  for(let i=0;i<data.length/4;i++){
    const u=(i%size)/size,v=Math.floor(i/size)/size,drift=.022*blend(u,v,5,3);
    data[4*i]=128+57*blend(u,v,29,42)+44*blend(u,v,64,69)+42*blend(u,v,103,97);
    data[4*i+1]=128+94*blend(u,v+drift,8,17)+77*blend(u,v+.64*drift,5,33)+35*blend(u,v,12,61);
    data[4*i+2]=128+134*blend(u,v,7,6)+58*blend(u,v,19,11);
    data[4*i+3]=255;
  }
  tile=new T.DataTexture(data,size,size,T.RGBAFormat);
  tile.name='Splash Heights • mineral grain / bedding / weathering';
  tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=2;tile.needsUpdate=true;
  return tile;
}
const hooks=new WeakMap();
function finish(old){
  if(hooks.has(old))return hooks.get(old);
  const m=old.clone(),previous=old.onBeforeCompile,key=old.customProgramCacheKey();
  m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer);
    shader.uniforms.ssMineral={value:mineralTile()};
    shader.vertexShader='attribute float ssKind;varying float vSKind;varying vec3 vSWorld;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSKind=ssKind;vSWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`uniform sampler2D ssMineral;varying float vSKind;varying vec3 vSWorld;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float sMask=step(.41,vSKind);
      if(sMask>.5){
        vec3 p=vSWorld;
        float crest=step(3.5,vSKind),damp=step(2.5,vSKind)*(1.-crest);
        float dressed=step(1.5,vSKind)*(1.-step(2.5,vSKind));
        float u=p.x*.76+p.z*.64, seam=sin(u*.24)*.22+sin(u*.83+p.z*.12)*.065;
        float scale=mix(1.,.33,crest);
        vec2 sUV=vec2((u*.158 + p.z*.032)*scale,(p.y+seam)*(.23-.06*dressed)*scale);
        vec3 silt=texture2D(ssMineral,sUV).rgb-.5;
        float bedding=sin(p.y*(1.67-1.13*crest)+sin(u*.38)*.37+silt.b*1.82);
        float streak=sin(u*(.29+.08*dressed)+p.y*.18+silt.b*1.04);
        float grain=silt.r*.63+silt.g*(.58-.13*dressed)+silt.b*.39;
        grain+=bedding*(.039-.011*dressed)+streak*.022;
        vec3 raw=diffuseColor.rgb;
        float lum=dot(raw,vec3(.24,.64,.12));
        vec3 golden=vec3(.635,.374,.213);
        vec3 cool=vec3(.498,.352,.224);
        vec3 honey=mix(golden,cool,crest*.86+damp*.31);
        float pigment=clamp(pow(max(.012,lum)/.36,.63),.38,1.34);
        float natural=.79+damp*.035+crest*.15-dressed*.16;
        diffuseColor.rgb=mix(raw,honey*pigment,natural)*max(.58,1.+grain);
      }
      `).replace('#include <specularmap_fragment>',
        '#include <specularmap_fragment>\nspecularStrength*=mix(1.,.16,sMask);')
        .replace('#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.92,sMask);');
  };
  // This hook adds only varyings and fragment shading, never vertex displacement.
  if(previous===T.Material.prototype.onBeforeCompile||previous[Symbol.for('joelbot.occlusionRigid')]===true)m.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
  m.customProgramCacheKey=()=>key+'|'+REV;
  hooks.set(old,m);return m;
}
export function rockPart(mesh,kind,family,sidesOnly=false){
  mesh.userData.splashRock=kind;mesh.userData.splashRockSides=sidesOnly;
  if(family)mesh.userData.stoneFamily=family;
  return mesh;
}
// Soften lighting seams on worn strata, but not the silhouette or the marked
// non-rock vertices. Copied material batches otherwise keep their old normals.
function wornNormals(geo,kinds,amount,normalLimit){
  const p=geo.attributes.position,n=geo.attributes.normal;
  if(!n||!amount)return;
  if(n.array.constructor!==Float32Array){
    const flat=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++){flat[3*i]=n.getX(i);flat[3*i+1]=n.getY(i);flat[3*i+2]=n.getZ(i);}
    geo.setAttribute('normal',new T.BufferAttribute(flat,3));
    return wornNormals(geo,kinds,amount,normalLimit);
  }
  const buckets=new Map();
  for(let i=0;i<Math.min(p.count,normalLimit??p.count);i++)if(kinds[i]){
    const k=Math.round(p.getX(i)*512)+','+Math.round(p.getY(i)*512)+','+Math.round(p.getZ(i)*512);
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(i);
  }
  const orig=n.array.slice();
  for(const run of buckets.values())if(run.length>1)for(const i of run){
    const h=i*3,x=orig[h],y=orig[h+1],z=orig[h+2];
    let ax=x,ay=y,az=z,c=1;
    for(const j of run)if(i!==j&&kinds[i]===kinds[j]){
      const q=j*3,u=orig[q],v=orig[q+1],w=orig[q+2];
      if(x*u+y*v+z*w<.38)continue;
      ax+=u;ay+=v;az+=w;c++;
    }
    if(c===1)continue;
    const a=x+(ax/c-x)*amount,b=y+(ay/c-y)*amount,d=z+(az/c-z)*amount,l=Math.hypot(a,b,d)||1;
    n.setXYZ(i,a/l,b/l,d/l);
  }
  n.needsUpdate=true;
}
export function stoneSkin(mesh,kind,family,filter,soften=.52,own=false,normalLimit){
  if(!mesh?.isMesh||Array.isArray(mesh.material))return mesh;
  const g=own?mesh.geometry:mesh.geometry.clone(),n=g.attributes.position.count;
  const mask=new Uint8Array(n);
  let count=0;
  if(typeof kind==='number')for(let i=0;i<n;i++){
    if(filter&&!filter(g,i))continue;
    mask[i]=kind;count++;
  }else{
    mask.set(kind);
    for(let i=0;i<n;i++)if(mask[i])count++;
  }
  if(!count){if(!own)g.dispose();return mesh;}
  g.setAttribute('ssKind',new T.BufferAttribute(mask,1));
  wornNormals(g,mask,soften,normalLimit);
  mesh.geometry=g;mesh.material=finish(mesh.material);
  mesh.userData.stoneFamily=family;mesh.userData.stoneSamples=count;
  if(!mesh.name)mesh.name='Sandstone · '+family;
  return mesh;
}
// Perform the *existing* one-draw bake and retain one byte of semantic mask
// per vertex. Foliage and props get a zero mask, so remain optically unchanged.
export function bakeStone(group,family='Park rock and untouched furnishings',replacement=null){
  const pieces=[];
  let total=0,active=false,oldGeo=0,formed=0,parts=0;const variants={};
  for(const m of group.children){
    if(!m.isMesh||m.material.map||m.material.isMeshBasicMaterial)continue;
    const k=m.userData.splashRock||0;
    const sculpt=replaceStoneForm(m,k,m.userData.splashRockSides,family);
    if(sculpt){formed+=sculpt.next;oldGeo+=sculpt.prior;parts++;variants[sculpt.role]=(variants[sculpt.role]||0)+1;}
    // plainBake only merges geometry with identical attributes. Keep the
    // authored tint as a sidecar and apply it to the merged vertex colours.
    if(sculpt)m.geometry.deleteAttribute('bedrock');
    const c=m.geometry.index?.count??m.geometry.attributes.position.count;
    pieces.push([c,k,m.userData.splashRockSides?m.geometry:null,sculpt]);total+=c;active||=k>0;
  }
  const m=plainBake(group);
  if(m&&replacement)m.material=replacement;
  if(!active||!m||m.geometry.attributes.position.count!==total)return m;
  const mask=new Uint8Array(total);
  let off=0;
  const pigments=m.geometry.attributes.color;
  for(const [n,k,g,sculpt] of pieces){
    if(sculpt)for(let i=0;i<n;i++){
      const a=off+i,t=sculpt.bed.getX(sculpt.indices.getX(i));
      pigments.setXYZ(a,pigments.getX(a)*t,pigments.getY(a)*t,pigments.getZ(a)*t);
    }
    if(k&&!g)mask.fill(k,off,off+n);
    if(k&&g)for(let i=0;i<n;i++){
      if(Math.abs(g.attributes.normal.getY(g.index?.getX(i)??i))<.55)mask[off+i]=k;
    }
    off+=n;
  }
  if(parts)m.userData.formedStone={oldTriangles:oldGeo/3,newTriangles:formed/3,parts,variants};
  return stoneSkin(m,mask,family,undefined,.64,true);
}
// For imported assets the batch names come from the Blender source. No
// whole-scene colour test; these are two authored meshes that deliberately
// mix surfaces. Geometry masks respect the tested Canyon face boundary.
export function divideRainFace(g,i){
  const p=g.attributes.position,c=g.attributes.color;
  if(!c||p.getX(i)<-27.2)return false;
  const r=c.getX(i),green=c.getY(i),b=c.getZ(i);
  // Rust/copper mesa, adit, and tram-side outcrops are authored warm.
  // Moss shelf tops also remain the painted plant material.
  return green>=r*.985&&green<=r*1.62&&b>=r*.51;
}
