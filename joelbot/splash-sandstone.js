import {courtLoam,courtGrass} from './court-loam.js?v=0.1347.0-dev';
import {replaceStoneForm} from './weathered-stone.js?v=0.491.0-dev';
import * as T from './vendor/three.module.min.js';
import {bake as plainBake} from './models.js?v=0.1617.0-dev';

// Coverage is semantic, not a whole-scene material override. Four related
// treatments: weathered cliffs, laid/cut courses, damp toes, distant strata.
export const ROCK={natural:1,cut:2,wet:3,high:4};
const REV='splash-sandstone-2';
let tile;
function cachedPixels(){
  let seed=71451;
  const noise=Float32Array.from({length:128*128},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
  const hash=(x,y)=>noise[((x+197*y)&127)+128*((y+29*x)&127)];
  const size=256,data=new Uint8Array(size*size*4);
  // Cache horizontal blends for each column and each lattice. The
  // vertical drift still evaluates at the exact original pixel position.
  const layers=[[5,3],[29,42],[64,69],[103,97],[8,17],[5,33],[12,61],[7,6],[19,11]].map(([nx,ny])=>({nx,ny,values:new Float64Array(ny)}));
  function prepare(layer,u){
    const {nx,ny,values}=layer,x=u*nx,a=Math.floor(x),v=x-a,f=v*v*(3-2*v);
    const left=(a%nx+nx)%nx,right=((a+1)%nx+nx)%nx;
    for(let y=0;y<ny;y++)values[y]=(1-f)*hash(left,y)+f*hash(right,y);
  }
  function sample(layer,v){
    const {ny,values}=layer,y=v*ny,b=Math.floor(y),t=y-b,g=t*t*(3-2*t);
    return (1-g)*values[(b%ny+ny)%ny]+g*values[((b+1)%ny+ny)%ny];
  }
  for(let x=0;x<size;x++){
    const u=x/size;for(const layer of layers)prepare(layer,u);
    for(let y=0;y<size;y++){
      const v=y/size,drift=.022*sample(layers[0],v),i=x+y*size;
      data[4*i]=128+57*sample(layers[1],v)+44*sample(layers[2],v)+42*sample(layers[3],v);
      data[4*i+1]=128+94*sample(layers[4],v+drift)+77*sample(layers[5],v+.64*drift)+35*sample(layers[6],v);
      data[4*i+2]=128+134*sample(layers[7],v)+58*sample(layers[8],v);
      data[4*i+3]=255;
    }
  }
  return data;
}
function mineralTile(){
  if(tile)return tile;
  const size=256,data=cachedPixels();
  tile=new T.DataTexture(data,size,size,T.RGBAFormat);
  tile.name='Splash Heights • mineral grain / bedding / weathering';
  tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=2;tile.needsUpdate=true;
  return tile;
}
// ReedwaterPassage splits the spring island's top at the turf line and
// again at the cliff. Only the upward, warm sand inside this local footprint
// gets soil. Keep the ordinary wet stone on the face and the shore rocks.
function islandTops(g,mask,firstIsland){
  if(g.index?.count!==105402||!Number.isInteger(firstIsland))return false;
  const {position:p,normal:n,color:c}=g.attributes,soil=[],turf=[];
  for(let i=0;i<firstIsland;i++){
    const x=p.getX(i),z=p.getZ(i);
    if(x< -102||x> -92||z< -108||z> -96||p.getY(i)<22||n.getY(i)<.89)continue;
    if(!mask[i])turf.push(i);
    else if(c.getX(i)>.49)soil.push(i);
  }
  // Check the fitted vertex count. The 474 authored soil triangles
  // have no shared indices with any other surface.
  if(soil.length!==358)return false;
  for(const i of soil){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    let d2=.75*.75;
    for(const j of turf){
      const dx=p.getX(j)-x,dz=p.getZ(j)-z,dy=p.getY(j)-y;
      d2=Math.min(d2,dx*dx+dz*dz+dy*dy);
    }
    // Store a soft, broken moisture field in the existing byte. The
    // distance includes height so the lip can't wet the ground below.
    const edge=1-Math.sqrt(d2)/.75;
    const patch=.5+.28*Math.sin(2.7*x+1.3*z)+.22*Math.sin(3.6*z-1.9*x);
    mask[i]=16+Math.round(220*(.20*patch+edge*(.29+.51*patch)));
  }
  // The retained ridge is separate from bendIsles' fitted rings. Tag only
  // its original turf and the dry rings, including the trimmed first isle.
  // The first submerged bank ring is at 21.88. Never classify by hue here:
  // the sand and grass are deliberately tinted towards each other.
  for(const i of turf)mask[i]=254;
  for(let i=firstIsland;i<p.count;i++){
    if(p.getY(i)>=22)mask[i]=mask[i]?255:254;
  }
  return true;
}
// The last sand ring shares indices with the rock face. Restore the original
// wet rock / unmarked kinds BEFORE interpolation. Only zero off-top weight
// gets the new finish, so the bank retains its old shading and specularity.
const topVertex=`
      vOffTop=1.-step(253.5,ssKind);
      if(vOffTop<.5)vSKind=ssKind>254.5?3.:0.;`;
const soilFinish=`
      if(vOffTop==0. && sMask<.5){
        vec2 courtUV=vSWorld.xz*.128;
${courtGrass}
        diffuseColor.rgb=mix(base,ground,grassReady);
      }else if(vSKind>8. || vOffTop==0.){
        // Project onto the ground in metres. Use the mineral tile's fine
        // grain and mottling only, skipping the directional bedding.
        vec2 ground=vSWorld.xz;
        vec2 uvSoil=vec2(dot(ground,vec2(.34,.19)),dot(ground,vec2(-.19,.34)));
        vec2 earth=texture2D(ssMineral,uvSoil).rb-.5;
        if(vSKind>8.){
          float wet=smoothstep(.04,.86,(vSKind-16.)/220.+earth.y*.71);
          vec3 sand=mix(diffuseColor.rgb,vec3(.632,.356,.185),.56);
          diffuseColor.rgb=sand*mix(vec3(1.),vec3(.66,.69,.65),wet)
                           *(1.+earth.x*.72+earth.y*.23);
        }else{
          // Retain the fitted sand's tone. Its green admixture peaks at
          // the turf seam, where sheltered pockets hold a little moisture.
          float edge=smoothstep(.61,.74,diffuseColor.g/diffuseColor.r);
          float damp=edge*clamp(.12+.42*earth.y,0.,.23);
          diffuseColor.rgb*=vec3(1.)-vec3(1.,.90,1.)*damp;
          diffuseColor.rgb*=1.+earth.x*.72+earth.y*.23;
        }
      }else`;
const hooks=new WeakMap(),soilHooks=new WeakMap();
function finish(old,soil=false){
  const hooksForMesh=soil?soilHooks:hooks;
  if(hooksForMesh.has(old))return hooksForMesh.get(old);
  const m=old.clone(),previous=old.onBeforeCompile,key=old.customProgramCacheKey();
  const loam=soil&&courtLoam();
  m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer);
    shader.uniforms.ssMineral={value:mineralTile()};
    if(loam)Object.assign(shader.uniforms,loam);
    const top=soil?'varying float vOffTop;\n':'';
    shader.vertexShader=top+'attribute float ssKind;varying float vSKind;varying vec3 vSWorld;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSKind=ssKind;vSWorld=(modelMatrix*vec4(transformed,1.)).xyz;'+(soil?topVertex:''));
    shader.fragmentShader=top+(soil?'uniform sampler2D grassKit;uniform float grassReady;\n':'')+`uniform sampler2D ssMineral;varying float vSKind;varying vec3 vSWorld;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float sMask=step(.41,vSKind);
      ${soil?soilFinish+' ':''}if(sMask>.5){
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
  m.customProgramCacheKey=()=>key+'|'+REV+(soil?'|pond-tops-1':'');
  hooksForMesh.set(old,m);return m;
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
    // Pack integer lattice coordinates without string allocation when all
    // three fit exactly into a 53-bit integer. Outliers use the original
    // string key; number and string keys are distinct in the Map.
    const x=Math.round(p.getX(i)*512),y=Math.round(p.getY(i)*512),z=Math.round(p.getZ(i)*512);
    const k=x>=-131072&&x<131072&&y>=-65536&&y<65536&&z>=-131072&&z<131072?((x+131072)*131072+y+65536)*262144+z+131072:x+','+y+','+z;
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
  const soil=family==='Reedwater'&&mesh.name==='Shoals_route'&&kind===ROCK.wet&&islandTops(g,mask,mesh.userData.pondIsles?.firstIsland);
  mesh.geometry=g;mesh.material=finish(mesh.material,soil);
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
