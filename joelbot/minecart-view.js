import * as T from './vendor/three.module.min.js';
import {endingView} from './canyon-crash-view.js?v=0.1731.0-dev';
import {railRaider} from './minecart-raider.js';
import {sector,sectorSize,entrance,wagon,atmosphere,batch,boardPiece,boards,bufferPost,bufferTop,hash,stud} from './minecart-geometry.js?v=0.1731.0-dev&crash=1&art=2&works=1&wheelSparks=1&hazards=1';
import {rideWheelSparks} from './minecart-wheel-sparks.js?hazards=1&boarding=1&embers=3';
import {breakaway} from './minecart-breakaway.js?hazards=1';
import {shift} from './minecart-shift.js?works=1';

// Shared surfaces for every mine batch. Rock detail comes from the approved
// GapSandstone atlas (mirror-tiled, so no seams), timber from the Canyon
// boardwalk's own Cedar PBR maps when that GLB is in the park. Either may
// be missing: each has a procedural fallback selected by mineReady.
// Set false if a native frame shows the Cedar grain running across beams.
const CEDAR_ALONG_U=true;
const surface={sand:{value:null},cedar:{value:null},cedarN:{value:null},cedarR:{value:null},
  ready:{value:new T.Vector2(0,0)},glow:{value:1.05},fade:{value:new T.Vector2(39,126)}};
let sandRequested=false;
const waterClock={value:0};
function pixel(rgb){
  const t=new T.DataTexture(new Uint8Array([...rgb,255]),1,1);
  t.needsUpdate=true;
  return t;
}
let cedarPark;
function bindCedar(park,m){
  if(park.id!==cedarPark||surface.ready.value.y||m?.name!=='Cedar'||
     !m.map||!m.normalMap||!m.roughnessMap)return;
  park.removeEventListener('canyon-cedar',onCedar);
  // Release only our fallback pixels. White may still be in use by sand.
  surface.cedarN.value.dispose();
  if(surface.ready.value.x)surface.cedar.value.dispose();
  // Update the shared uniforms in place. The park owns all three maps.
  surface.cedar.value=m.map;surface.cedarN.value=m.normalMap;surface.cedarR.value=m.roughnessMap;
  surface.ready.value.y=1;
}
function onCedar({target,material}){bindCedar(target,material)}
function prepareSurfaces(park){
  if(!surface.cedar.value||(cedarPark!==park.id&&surface.ready.value.y)){
    const white=sandRequested&&!surface.ready.value.x?surface.sand.value:pixel([255,255,255]);
    surface.sand.value??=white;
    surface.cedar.value=surface.cedarR.value=white;
    surface.cedarN.value=pixel([128,128,255]);
    surface.ready.value.y=0;
  }
  cedarPark=park.id;
  if(!sandRequested){
    sandRequested=true;
    new T.TextureLoader().load(new URL('./assets/GapSandstone.webp',import.meta.url).href,t=>{
      t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
      if(surface.ready.value.y)surface.sand.value.dispose();
      surface.sand.value=t;surface.ready.value.x=1;
    },undefined,()=>{});
  }
  if(!surface.ready.value.y)park.traverse(o=>{
    if(surface.ready.value.y||!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material])bindCedar(park,m);
  });
  if(!surface.ready.value.y)park.addEventListener('canyon-cedar',onCedar);
}
const PRELUDE=`
uniform sampler2D mineSand,mineCedar,mineCedarN,mineCedarR;
uniform vec2 mineReady;uniform float mineGlow,mineClock;
varying vec3 vMineGlow;varying vec3 vMineWorld;varying vec3 vMineNormal;varying vec2 vMineUv;varying float vMineKind;
float mineHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mineNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mineHash(i),mineHash(i+vec2(1.,0.)),f.x),mix(mineHash(i+vec2(0.,1.)),mineHash(i+vec2(1.,1.)),f.x),f.y);}
float mineLum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float mineTri(float x){return abs(fract(x*.5)*2.-1.);}
// Mirror-tiled half of the atlas (0 mottle, 1 strata): continuous everywhere.
float mineSandAt(vec2 p,float atlasHalf){
  return mineLum(texture2D(mineSand,vec2(.02+.46*mineTri(p.x)+.5*atlasHalf,mineTri(p.y))).rgb);
}
`;
const SURFACE=`#include <color_fragment>
float mineK=floor(vMineKind+.5),mineRough=.86,mineMetal=0.,mineH=0.,mineBumpK=0.;
bool mineMapped=false;vec2 mineCuv=vec2(0.);
vec3 mineN=normalize(vMineNormal),mineW=vMineWorld;
if(mineK<.5){
  // Rock: triplanar sandstone detail on the baked mineral tint, plus
  // continuous bedding partings that never repeat.
  vec3 aw=abs(mineN);
  float wall=smoothstep(.45,.75,1.-aw.y),bx=aw.x/(aw.x+aw.z+1e-4);
  float wob=mineNoise(mineW.xz*.045);
  vec2 sc=vec2(.22,.31);
  float sx=mineSandAt(vec2(mineW.z,mineW.y+2.*wob)*sc,1.);
  float sz=mineSandAt(vec2(mineW.x,mineW.y+2.*wob)*sc,1.);
  float st=mineSandAt(mineW.xz*.21+wob,0.);
  float lum=mix(st,mix(sz,sx,smoothstep(.3,.7,bx)),wall);
  float detail=mix(1.,clamp(lum/.52,.62,1.38),mineReady.x);
  float bedY=mineW.y+1.3*mineNoise(mineW.xz*.06)+.45*mineNoise(mineW.xz*.23+7.);
  // Broad, irregular layers and mottle. The earlier periodic micro-lines
  // aliased on the distant cavern walls; surface relief comes from the
  // continuous sandstone texture rather than a stippled stripe grid.
  float seam=wall*smoothstep(.67,.92,mineNoise(vec2(bedY*.42,mineW.x*.045+mineW.z*.039)));
  float speck=mineNoise(mineW.xz*.53+mineW.y*.42);
  float fleck=mineNoise(vec2(1.3*mineW.x+1.7*mineW.z,bedY*8.+speck));
  float crack=1.-smoothstep(.012,.08,abs(fleck-.39));
  crack*=smoothstep(.47,.8,speck)*(1.-smoothstep(.03,.26,fwidth(fleck)));
  diffuseColor.rgb*=detail*(1.-.29*seam)*(.64+.42*speck+.26*fleck-.45*crack);
  mineRough=clamp(.95-.1*detail,.78,.97);
  mineH=.74*lum*mineReady.x-.28*seam+.31*fleck-.36*crack;mineBumpK=.66;
}else if(mineK<1.5){
  // Timber: u runs along the member in metres, v around its section.
  vec2 uv=vMineUv;
  float fib=.55*mineNoise(vec2(uv.x*.8,uv.y*30.))+.3*mineNoise(vec2(uv.x*2.7,uv.y*85.));
  float late=.5+.5*sin(uv.y*24.+3.2*mineNoise(vec2(uv.x*.3,uv.y*3.)));
  float knot=smoothstep(.8,.95,mineNoise(uv*vec2(1.1,7.)));
  float split=(1.-smoothstep(.14,.24,fib))*(1.-smoothstep(.06,.24,fwidth(fib)));
  float grain=.74+.26*late+.61*(fib-.42)-.36*knot-.32*split;
  mineCuv=${CEDAR_ALONG_U?'vec2(uv.x*.5,uv.y*1.6)':'vec2(uv.y*1.6,uv.x*.5)'};
  vec3 ced=texture2D(mineCedar,mineCuv).rgb,avg=texture2D(mineCedar,mineCuv,12.).rgb;
  float cd=clamp(mineLum(ced)/max(.03,mineLum(avg)),.55,1.45);
  diffuseColor.rgb*=mix(grain,.76*grain+.24*cd,mineReady.y);
  mineRough=mix(.8+.1*fib,texture2D(mineCedarR,mineCuv).g,.75*mineReady.y);
  mineMapped=mineReady.y>.5;
  mineH=.5*late+.3*fib-.6*knot;mineBumpK=mineMapped?0.:.6;
}else if(mineK>5.5){
  // Centred wheel polish, oxidised shoulders. Keep a broad readable
  // stripe where the 14 cm crown falls below one pixel.
  float v=abs(vMineUv.y-.5);
  float worn=mix(1.-smoothstep(.20,.47,v),.8,smoothstep(.12,.65,fwidth(vMineUv.y)));
  float score=mineNoise(vMineUv*vec2(.66,14.));
  diffuseColor.rgb*=mix(vec3(.41,.29,.24),vec3(1.),worn)*(.91+.18*score);
  mineRough=mix(.64,.26,worn);mineMetal=.62;
  mineH=.17*score;mineBumpK=.32;
}else if(mineK>4.5){
  if(vMineUv.y>1.9){
    // Aeration travels down the entire fall in stretched turbulent eddies.
    // Broadband moving foam, rather than painted solid blue ribbons.
    vec2 uv=vec2(vMineUv.x,vMineUv.y-2.);
    float speed=mineClock*.52,edge=1.-smoothstep(.01,.115,min(uv.x,1.-uv.x));
    float bend=mineNoise(vec2(uv.x*9.,uv.y*5.-speed*1.4));
    float flow=mineNoise(vec2(uv.x*37.+bend*4.,uv.y*9.-speed*3.));
    float silk=mineNoise(vec2(uv.x*91.+bend*5.,uv.y*19.-speed*6.));
    float plume=mineNoise(vec2(uv.x*18.,uv.y*46.-speed*11.));
    float foam=smoothstep(.43,.79,.56*flow+.29*silk+.23*plume+edge*.18+.24*smoothstep(.74,1.,uv.y));
    float clear=mix(.48,.82,flow);
    vec3 stream=mix(vec3(.16,.30,.34),vec3(.53,.66,.68),clear);
    diffuseColor.rgb=mix(stream,vec3(.83,.90,.91),foam*.92);
    diffuseColor.rgb*=.82+.18*bend;
    mineRough=mix(.22,.64,foam);mineMetal=0.;
    mineH=(flow+.22*silk)*.13;mineBumpK=.14;
  }else{
    vec2 q=mineW.xz;
    float ripple=mineNoise(q*.63+vec2(mineClock*.22,-mineClock*.33));
    float cap=mineNoise(q*2.1+vec2(-mineClock*.4,mineClock*.25));
    diffuseColor.rgb*=.72+.3*ripple;
    diffuseColor.rgb+=vec3(.018,.038,.041)*smoothstep(.55,.93,cap);
    mineRough=.23+.12*ripple;mineMetal=0.;mineH=.13*ripple+.05*cap;mineBumpK=.22;
  }
}else if(mineK>3.5){
  // End grain: growth rings and drying checks about the pith.
  vec2 c=vMineUv;
  float r=length(c)*58.+2.2*mineNoise(c*24.);
  float rings=smoothstep(.5,.95,.5+.5*sin(r));
  float chk=smoothstep(.9,.99,mineNoise(vec2(atan(c.y,c.x)*2.6,length(c)*5.)));
  diffuseColor.rgb*=(.7-.15*rings)*(1.-.5*chk);
  mineRough=.92;mineH=-.35*rings-.7*chk;mineBumpK=.8;
}else{
  // Wrought iron (2) and worn steel (3): hammer marks and rust bloom.
  float hm=.6*mineNoise(mineW.xz*7.3+mineW.y*5.1)+.4*mineNoise(mineW.zy*19.+mineW.x*3.);
  float rust=smoothstep(.62,.82,mineNoise(mineW.xz*1.9+mineW.y*1.3))*(mineK<2.5?1.:.35);
  diffuseColor.rgb*=(.8+.32*hm)*mix(vec3(1.),vec3(1.55,.92,.62),.55*rust);
  mineRough=mineK<2.5?.5+.22*hm+.2*rust:.32+.12*hm;
  mineMetal=(mineK<2.5?.42:.68)*(1.-.7*rust);
  mineH=.35*hm;mineBumpK=.5;
}`;
const NORMALS=`#include <normal_fragment_maps>
{
  vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);
  if(mineMapped){
    vec2 du=dFdx(mineCuv),dv=dFdy(mineCuv);
    vec3 q1=cross(dpy,normal),q0=cross(normal,dpx);
    vec3 Tt=q1*du.x+q0*dv.x,Bt=q1*du.y+q0*dv.y;
    float s=inversesqrt(max(max(dot(Tt,Tt),dot(Bt,Bt)),1e-12));
    vec3 mapN=texture2D(mineCedarN,mineCuv).xyz*2.-1.;mapN.xy*=.88;
    normal=normalize(mat3(Tt*s,Bt*s,normal)*mapN);
  }else if(mineBumpK>0.){
    vec3 sx=normalize(dpx),sy=normalize(dpy),r1=cross(sy,normal),r2=cross(normal,sx);
    float det=dot(sx,r1)*faceDirection;
    vec2 dh=vec2(dFdx(mineH),dFdy(mineH))*mineBumpK*.9;
    normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2));
  }
}`;
// Shared matte PBR program. Baked lantern/skylight bounce is reflected by
// the surface albedo, so it reveals grain rather than flattening it.
function pbr(shader){
  Object.assign(shader.uniforms,{mineSand:surface.sand,mineCedar:surface.cedar,mineCedarN:surface.cedarN,
    mineCedarR:surface.cedarR,mineReady:surface.ready,mineGlow:surface.glow,mineClock:waterClock});
  shader.vertexShader=`attribute vec3 glow;attribute vec2 mineUv;attribute float kind;
varying vec3 vMineGlow;varying vec3 vMineWorld;varying vec3 vMineNormal;varying vec2 vMineUv;varying float vMineKind;
`+shader.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  vMineGlow=glow;vMineUv=mineUv;vMineKind=kind;
  vMineWorld=(modelMatrix*vec4(transformed,1.)).xyz;
  vMineNormal=normalize(mat3(modelMatrix)*objectNormal);`);
  shader.fragmentShader=PRELUDE+shader.fragmentShader
    .replace('#include <color_fragment>',SURFACE)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  roughnessFactor=mineRough;metalnessFactor=mineMetal;`)
    .replace('#include <normal_fragment_maps>',NORMALS)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=vMineGlow*mineGlow*diffuseColor.rgb;
  // Cold sky reflection on the rail crown, visible through lights-out.
  if(mineK==6.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.54,.62,.76);
  if(mineK==3.)totalEmissiveRadiance+=diffuseColor.rgb*.12;
  if(mineK==5.&&vMineUv.y>1.9)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.06,.09,.10);`);
}
// The only additive surfaces are fixed curtains of shaft light. Modulate
// alpha after colour conversion so the feather stays soft on sRGB output.
function glow(shader){
  shader.uniforms.haloFade=surface.fade;
  shader.vertexShader='attribute vec3 corner;varying vec3 vHalo;varying float vHaloDepth;\n'+
    shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vHalo=corner;vHaloDepth=-mvPosition.z;`);
  shader.fragmentShader='uniform vec2 haloFade;varying vec3 vHalo;varying float vHaloDepth;\n'+
    shader.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
    float edgeX=abs(vHalo.x);
    float streak=.8+.12*sin(vHalo.x*14.)+.08*sin(29.*vHalo.x+.8*vHalo.y);
    gl_FragColor.a*=.25*streak*pow(max(0.,1.-edgeX*edgeX),3.)*smoothstep(0.,.68,vHalo.y)
      *(1.-smoothstep(haloFade.x,haloFade.y,vHaloDepth))*smoothstep(1.2,5.,vHaloDepth);`);
}
// [matte PBR, unlit paint, additive glow]. The optional hook (portal
// lining or fall sightline) runs first; each variant has its own key.
function finish(variant='',hook){
  const matte=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.86,metalness:0});
  const lit=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const halo=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,fog:false});
  matte.onBeforeCompile=shader=>{hook?.(shader);pbr(shader)};
  halo.onBeforeCompile=shader=>{hook?.(shader);glow(shader)};
  if(hook)lit.onBeforeCompile=hook;
  for(const [mat,name] of [[matte,'matte'],[lit,'lit'],[halo,'halo']])
    mat.customProgramCacheKey=()=>'west-drift-'+name+'-3|'+variant;
  return [matte,lit,halo];
}
const colors=new Map(),mineCrews=new WeakMap();
function linear(hex){
  if(!colors.has(hex)){
    const t=new T.Color(hex);
    colors.set(hex,[t.r,t.g,t.b].map(x=>255*x));
  }
  return colors.get(hex);
}
function mount(parent,materials,batch){
  const group=new T.Group();parent.add(group);
  batch.layers.forEach((L,layer)=>{
    const {p,c,i}=L;
    if(!i.length)return;
    const g=new T.BufferGeometry(),n=c.length,rgb=new Uint8Array(n*3);
    for(let j=0;j<n;j++){
      const [r,gg,b]=linear(c[j]),k=layer?1:(L.s?.[j]??1);
      rgb[3*j]=Math.min(255,Math.round(r*k));rgb[3*j+1]=Math.min(255,Math.round(gg*k));rgb[3*j+2]=Math.min(255,Math.round(b*k));
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    g.setIndex(i);
    if(!layer){
      if(L.n?.length===p.length)g.setAttribute('normal',new T.Float32BufferAttribute(L.n,3));
      else g.computeVertexNormals();
      g.setAttribute('glow',new T.Float32BufferAttribute(L.g??new Float32Array(n*3),3));
      g.setAttribute('mineUv',new T.Float32BufferAttribute(L.t??new Float32Array(n*2),2));
      g.setAttribute('kind',new T.Uint8BufferAttribute(new Uint8Array(L.k??n),1));
    }
    const mesh=new T.Mesh(g,materials[layer]);
    mesh.userData.layer=layer;group.add(mesh);
  });
  const H=batch.halo;
  if(H?.i.length&&materials[2]){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(H.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(H.c,3));
    g.setAttribute('corner',new T.Float32BufferAttribute(H.q,3));
    g.setIndex(H.i);
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,materials[2]);
    mesh.userData.layer=2;group.add(mesh);
  }
  return group;
}
function retire(group){
  group.removeFromParent();
  group.traverse(o=>{if(o.geometry)o.geometry.dispose()});
}
// Through the open timber frame only. The first 20 m have a real
// socket in the fan and cliffs. Keep the distant interior behind the
// wagon but in front of unrelated buried turf beyond that socket.
// Clip depth only, never world positions, lighting, UVs or screen XY.
function lining(m){
  return shader=>{
    shader.uniforms.mouth=m.socket;
    shader.vertexShader='varying vec3 driftPoint; uniform vec4 mouth;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      driftPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      float depth=mouth.x-driftPoint.x;
      if(depth>19.4){
        float u=(cameraPosition.x-mouth.x+19.4+.55*(1.-19.4/depth))/(cameraPosition.x-driftPoint.x);
        vec4 nearPoint=projectionMatrix*vec4(mvPosition.xyz*u,1.);
        gl_Position.z=nearPoint.z/nearPoint.w*gl_Position.w;
      }`);
    shader.fragmentShader='varying vec3 driftPoint; uniform vec4 mouth;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(mouth.w<.5 && cameraPosition.x<=mouth.x-4. && driftPoint.x<mouth.x-4.) discard;
      if(cameraPosition.x>mouth.x-4. && driftPoint.x<mouth.x-4.){
        float k=(cameraPosition.x-mouth.x+4.)/(cameraPosition.x-driftPoint.x);
        vec3 p=mix(cameraPosition,driftPoint,k)-mouth.xyz;
        if(abs(p.z)>2.22 || p.y<-.02 || p.y>4.58) discard;
      }`);
  };
}
function raiderRig(parent,crew,index){
  const actor=crew[index]??=railRaider();
  parent.add(actor.root);
  return actor;
}
// A frozen rail or a shallow tunnel floor can mask the entire fall.
// Open a feathered sightline through streamed scenery only. Keep the
// same program warm during play and clear the radius on every retry.
function fallSight(sight){
  return shader=>{
    shader.uniforms.fallSight=sight;
    shader.vertexShader='varying vec3 railPoint;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      railPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader='varying vec3 railPoint; uniform vec4 fallSight;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(fallSight.w>0.){
        vec3 ray=fallSight.xyz-cameraPosition, p=railPoint-cameraPosition;
        float u=clamp(dot(p,ray)/dot(ray,ray),0.,1.);
        float edge=length(p-u*ray)-fallSight.w*mix(.24,1.,u);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(edge<.42*(grain-1.))discard;
      }`);
  };
}
// Mine light rig by zone. PARK is the exact v1573 rig: it holds through
// the portal handoff and returns before the platform, crash and station.
// Timbered bores run warm and close, caverns cool and deep.
function rig(fog,near,far,sky,ground,skyI,sun,sunI){
  return {fog:new T.Color(fog),near,far,sky:new T.Color(sky),ground:new T.Color(ground),skyI,sun:new T.Color(sun),sunI};
}
const PARK=rig(0x24374e,39,126,0xffe0c6,0x9dafff,1.66,0xffdcac,2.1);
const BORE=rig(0x201c2b,16,86,0xcad7fd,0x685268,1.17,0xffd8b4,1.33);
const CAVE=rig(0x214b76,19,121,0x92bfff,0x784d55,1.74,0xffe1cb,2.14);
const DARK=rig(0x121420,17,86,0xa596b8,0x2b2232,1.08,0x9aa0c8,1);
const zone=rig(0,0,0,0,0,0,0,0),graded=rig(0,0,0,0,0,0,0,0);
// out must not alias b (colours are copied from a before the lerp).
function blend(out,a,b,t){
  for(const k of ['fog','sky','ground','sun'])out[k].copy(a[k]).lerp(b[k],t);
  for(const k of ['near','far','skyI','sunI'])out[k]=a[k]+(b[k]-a[k])*t;
  return out;
}
function grade(c,d,weight=1){
  const {R,scene,sky,light}=c,f=scene.fog;
  const w=d==null?0:weight*R.ease((d-22)/20)*(1-R.ease((d-R.station+80)/100));
  let g=PARK;
  if(w>0){
    const {open,dark}=atmosphere(R,d);
    blend(zone,BORE,CAVE,open);
    if(dark)blend(zone,zone,DARK,dark);
    g=blend(graded,PARK,zone,w);
  }
  f.color.copy(g.fog);f.near=g.near;f.far=g.far;scene.background.copy(g.fog);
  sky.color.copy(g.sky);sky.groundColor.copy(g.ground);sky.intensity=g.skyI;
  light.color.copy(g.sun);light.intensity=g.sunI;
  surface.fade.value.set(g.near,g.far);
}
function compartment(m,park){
  const R=globalThis.CanyonRail,line=m.line;
  prepareSurfaces(park);
  const scene=new T.Scene(),materials=finish(),chunks=new Map();
  scene.background=new T.Color(0x24374e);
  scene.fog=new T.Fog(0x24374e,39,126);
  const sky=new T.HemisphereLight(0xffe0c6,0x9dafff,1.66);
  scene.add(sky);
  const light=new T.DirectionalLight(0xffdcac,2.1);
  light.position.set(8,13,6);scene.add(light);
  const sight={value:new T.Vector4(0,0,0,0)},scenery=finish('sight',fallSight(sight));
  const train=new T.Group(),throat=finish('throat',lining(m));
  train.name='West drift • rail stream';
  scene.add(train);
  const works=shift(R,line,train,scenery,mount);
  // The mine controller outlives the stream when the view returns to the park.
  const crew=mineCrews.get(m)??[];
  mineCrews.set(m,crew);
  const wagonRoot=mount(train,materials,wagon()),enemy=raiderRig(train,crew,0);
  wagonRoot.name='West drift • wagon';
  const sparks=rideWheelSparks(train,R);
  const buffers=breakaway(R,line,train,scenery,mount,{batch,boardPiece,boards,bufferPost,bufferTop,hash,stud});
  const gate=mount(train,materials,entrance());
  gate.position.set(m.cart.x-2.2,m.cart.y,m.cart.z);
  gate.rotation.y=Math.PI/2;
  const rim=new T.PointLight(0xffab57,24,8);
  scene.add(rim);
  const disc=new T.Mesh(new T.CircleGeometry(.43,16),
    new T.MeshBasicMaterial({color:0x2a1520,transparent:true,opacity:.45,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;scene.add(disc);
  const sweep=new T.Mesh(new T.TorusGeometry(1.09,.04,5,32,4.9),
    new T.MeshBasicMaterial({color:0xffe9a1}));
  wagonRoot.add(sweep);sweep.position.y=1.42;
  const ending=endingView(m,wagonRoot,scene);
  let gang;
  function raiders(r){
    const at=r&&R.pursuit(r.s);
    if(at==null){if(gang)gang.root.visible=false;return}
    if(!gang){
      const root=mount(train,materials,wagon(true));
      root.name='Raider cart';
      const riders=R.boarders.filter(e=>e.seat!=null).map(e=>{
        const rider=raiderRig(root,crew,e.seat+1);
        return {e,rider};
      });
      gang={root,riders};
    }
    const {root,riders}=gang,end=R.convoy.to;
    const q=line.frame(Math.min(at,end),2);
    if(at>end){
      // Carry the last tangent across the break. The front axle loses
      // support first, then the empty tub pitches and rolls out of sight.
      // Use survey travel, so a pause, rewind or a lost frame is harmless.
      const run=at-end,t=run/43,reach=run*1.01;
      q.x-=reach*Math.sin(q.yaw);
      q.z-=reach*Math.cos(q.yaw);
      q.y+=reach*Math.tan(q.pitch)-15*t*t;
      const tip=R.ease(t/.19);
      q.pitch-=.18*tip+1.96*t*tip;
      q.bank+=(.32+2.9*t)*t;
      q.yaw+=.43*t*tip;
    }
    root.visible=true;root.position.copy(q);
    root.rotation.set(q.pitch,q.yaw,q.bank,'YXZ');
    for(const {e,rider} of riders){
      rider.root.visible=r.s<e.at&&r.enemy?.event!==e;
      if(!rider.root.visible)continue;
      rider.reset(r.elapsed,r);
      rider.root.position.set(0,.91,seatZ(e));
      rider.root.rotation.y=-e.side*1.25;
      rider.hull.rotation.x=.13+.055*Math.sin(r.elapsed*7+e.seat*1.7);
    }
  }
  function stream(s,approach=false){
    const c=Math.floor(s/sectorSize)*sectorSize;
    const first=Math.max(-sectorSize,c-3*sectorSize),last=approach?
      sectorSize*(1+(s>=6)+(s>=11)+(s>=15)):Math.min(R.end+sectorSize,c+4*sectorSize);
    for(const [i,group] of chunks)if(i<first||i>last){retire(group);chunks.delete(i)}
    for(let i=first;i<=last;i+=sectorSize)if(!chunks.has(i)){
      const part=mount(train,materials,sector(R,line,i));
      part.name='West drift • '+i;
      chunks.set(i,part);
    }
    ending.prepare(s);
  }
  function dispose(){
    park.removeEventListener('canyon-cedar',onCedar);
    works.dispose();
    for(const actor of crew)actor.root.removeFromParent();
    ending.dispose();
    sparks.dispose();
    buffers.dispose();
    scene.add(train);retire(scene);
    for(const mat of [...materials,...scenery,...throat,disc.material,sweep.material])mat.dispose();
  }
  function place(parent){
    if(train.parent!==parent)parent.add(train);
    gate.visible=parent!==scene;
    for(const [i,part] of chunks){
      part.visible=!gate.visible||i<=sectorSize;
      const set=gate.visible&&i>=0?throat:scenery;
      part.children.forEach(mesh=>mesh.material=set[mesh.userData.layer]);
    }
  }
  return {grade,R,line,scene,works,sight,train,ending,sparks,buffers,place,sky,light,stream,raiders,wagonRoot,enemy,disc,rim,sweep,dispose};
}
const seatZ=e=>1.74-e.seat*1.16;
const vec=q=>new T.Vector3(q.x,q.y,q.z);
// Wind up over the ledge, snap straight, then tuck for the catch.
// The grip deadline has its own short wind-up and strike.
function raiderPose(R,r,m){
  const e=m.event,t=R.clamp((m.air+(m.out||0))/R.flight),h=m.held;
  const eta=(e.at-r.s)*Math.hypot(1,R.gauge(r.s).grade)/r.speed-R.flight;
  const brace=(t?1:R.ease((.34-eta)/.26))*(1-R.ease(t/.14));
  const extend=R.ease(t/.13)*(1-R.ease((t-.18)/.36));
  const tuck=R.ease((t-.2)/.32)*(1-R.ease((t-.73)/.27));
  const squash=R.ease(h/.05)*(1-R.ease((h-.05)/.085));
  const rebound=R.ease((h-.08)/.07)*(1-R.ease((h-.15)/.105));
  // Let the winner carry through the blow, then square up on the rim.
  const recover=r.phase==='knockout'&&r.hitKind==='raider'?R.ease((r.age-.11)/.28):0;
  const wind=R.ease((h-e.hold+.55)/.33)*(1-recover),strike=R.ease((h-e.hold+.1)/.1)*(1-recover);
  const kick=R.ease(m.out/.065);
  const compression=brace*.32+squash*.38-rebound*.09-extend*.14;
  const power=m.spun?1:.63;
  return {t,brace,tuck,extend,compression,kick,
    arc:6.8*t*(1-t),reach:.09*wind-.38*strike,
    pitch:.15+.59*brace-.47*extend+.26*tuck+.65*squash-.13*rebound-.42*wind+.97*strike-.58*kick,
    throwX:power*(16*m.out-10*m.out*m.out),throwY:power*9*m.out-31*m.out*m.out,
    tumble:power*8.8*(1-(1-m.out/.48)**2)};
}
function boarder(c,r,axle){
  const {enemy,line,wagonRoot:w,R}=c,{root,hull,treads}=enemy;
  const m=r.enemy;
  root.visible=!!m;
  if(!m)return;
  enemy.reset(r.elapsed,m);
  const e=m.event,v=e.side,lane=R.boardingLane(e),base=e.at-R.ledge;
  const a=raiderPose(R,r,m),{t,brace,tuck,extend,compression,kick}=a;
  const truck=e.seat!=null?line.frame(m.launch??R.pursuit(r.s),2):null;
  const from=truck?new T.Vector3(0,.91,seatZ(e))
    .applyEuler(new T.Euler(truck.pitch,truck.yaw,truck.bank,'YXZ')).add(vec(truck)):
    vec(line.track(base,lane,v*3.39,.525));
  const rim=w.localToWorld(new T.Vector3(v*.71,1.25,-.34));
  if(t<1){
    // Ballistic flight to the predicted intercept. Only tow the feet
    // with the moving rim after contact.
    if(t){
      const at=line.frame(m.landing,lane);
      const target=new T.Vector3(v*.71,1.25,-.34)
        .applyEuler(new T.Euler(at.pitch,at.yaw,at.bank,'YXZ')).add(vec(at));
      // Feet commit to the unloaded rail height on a dodge.
      if(r.lift>.42)rim.y-=r.lift;
      rim.sub(vec(axle)).add(vec(at));
      rim.lerp(target,1-R.ease((t-.52)/.48));
    }
    root.position.copy(from).addScaledVector(rim.sub(from),t);
    root.position.y+=a.arc;
  }else root.position.copy(rim);
  if(m.evaded&&!m.held){
    // Carry on through the missed catch, below the jumping wagon.
    root.position.y-=r.lift+13*m.out;
  }
  const yaw=truck?truck.yaw-v*.72:line.frame(base,lane).yaw;
  const facing=R.mix(yaw-v*.53,w.rotation.y-v*1.42,R.ease(t));
  const seated=truck?1-R.ease(t/.24):0;
  root.rotation.set(seated*(.13-v*(truck?.bank||0)),facing,
    seated*(truck?.pitch||0)*v+v*(.12*brace+.21*tuck+a.tumble),'YXZ');
  root.position.add(new T.Vector3(v*a.throwX,a.throwY,m.out*6).applyAxisAngle(new T.Vector3(0,1,0),w.rotation.y));
  if(t===1&&!m.out){
    // The treads follow the rolled rim. The hull pitches into the lunge
    // independently, with the same wind-up and strike as the old reach.
    root.quaternion.copy(w.quaternion);root.rotateY(-v*1.42);
  }
  hull.position.set(0,-.12*compression,-.14*brace-a.reach);
  hull.rotation.set(.6*a.pitch-.22*extend+.24*kick,v*.24*kick,v*.24*tuck);
  hull.scale.y=1-compression*.82;
  for(let i=0;i<treads.length;i++){
    const lead=(i*2-1)*v,tread=treads[i];
    tread.position.y+=.13*tuck+.1*kick;
    tread.position.z+=lead*(.09*extend+.08*kick);
    tread.rotation.x=lead*(.66*extend+.81*tuck+.74*kick);
  }
}
function follow(c,r,camera,s,fov,m,dying,hitAge,seatKick){
  const {R,line,wagonRoot:w,disc,enemy,sweep,rim}=c;
  const d=r?.s??R.end;
  grade(c,r?d:null);
  c.stream(d,d<handoff);
  c.works.update(r);
  const {body,q,lane,jump,motion,seat,release,travel,boarding}=R.carriage(line,r);
  const fall=r?.phase==='fault'?r.age:0;
  c.buffers.update(r);
  c.sight.value.w=0;
  w.position.copy(body);
  w.rotation.set(body.pitch,body.yaw,body.bank,'YXZ');

  sweep.visible=!!(r&&s.attack);
  sweep.rotation.set(Math.PI/2,0,Math.PI*2*(s.attack/s.spinDuration-s.extraTurns));
  enemy.root.visible=false;disc.visible=!r;
  c.raiders(r);
  const exit=r?.phase==='eject'?R.clamp(r.age/.89):+!r;
  const blend=R.ease(exit),stride=R.ease(exit/.88);
  const eye=new T.Vector3(),aim=new T.Vector3(),rush=R.ease(((r?.speed||0)-21)/26);
  if(r){
    // Follow the surveyed tangent, never the wagon roll or jump pitch.
    // Let the cart lead the eye across a gap by a small fraction of the arc.
    const camLane=r.target?R.ease((jump-.09)/.91):lane;
    const space=R.aperture(d-5),back=5.15+1.13*space+.38*rush;
    // Open the shot to include the whole loaded car as it pulls ahead.
    const chase=R.ease((d-R.convoy.panIn)/38)*(1-R.ease((d-R.convoy.panOut)/32));
    const pan=R.convoy.side*1.49*chase;
    eye.copy(vec(line.track(d-back-1.3*chase,camLane,pan,3.86+.56*space+.21*r.lift-.28*R.ease(r.duck)-.72*(1-R.ease((d-10)/9)))));
    aim.copy(vec(line.track(d+8,lane,pan,.83+.25*r.lift)));
    // Buy a little lower-frame margin before tipping on convex grades.
    if(motion.bank)aim.y-=20*Math.abs(motion.bank);
    if(r.phase==='knockout'){
      // Stay on the rail tangent. Let the wagon pull away within the shot,
      // without chasing the player into the floor or rolling with the hit.
      const space=R.ease(r.age/.85);
      eye.addScaledVector(new T.Vector3(Math.sin(q.yaw),0,Math.cos(q.yaw)),2.35*space);
      eye.y-=2.35*space*Math.tan(q.pitch);
      const center=vec(body).lerp(vec(s.thrownRider),.44*(1-R.ease((r.age-.53)/.51)));
      center.y=Math.max(body.y+.35,center.y+.92);
      aim.sub(eye).normalize().lerp(center.sub(eye).normalize(),R.ease(r.age/.32)).add(eye);
      // Reuse the derail sightline when the struck timber crosses the lens.
      c.sight.value.set(s.thrownRider.x,s.thrownRider.y+.72,s.thrownRider.z,
        1.42*R.ease(r.age/.14)*(1-R.ease((r.age-.65)/.26)));
    }
    if(fall){
      // Ride the initial tangent, coast to rest, then look down between
      // the separating subjects. Blend directions, not unequal aim distances.
      const center=vec(body).lerp(vec(seat),.5);
      center.y+=.53;
      aim.sub(eye).normalize();
      const lead=travel*.82;
      eye.x-=lead*Math.sin(q.yaw)*Math.cos(q.pitch);
      eye.z-=lead*Math.cos(q.yaw)*Math.cos(q.pitch);
      eye.y+=lead*Math.sin(q.pitch)-.74*R.ease(fall/.55);
      aim.lerp(center.clone().sub(eye).normalize(),R.ease(fall/.27));
      aim.add(eye);
      c.sight.value.set(center.x,center.y,center.z,2.42*R.ease(fall/.24));
    }
    rim.position.copy(w.position).add(new T.Vector3(1.32,2.65,0));
  }
  if(exit){
    const {x,y,z}=m.spawn,center=r?new T.Vector3(x,y+.85,z):new T.Vector3(s.cx,s.cy,s.cz);
    const a=r?Math.PI/2:s.angle,p=r ? .34 : s.pitch,cp=Math.cos(p);
    const off=new T.Vector3(cp*Math.sin(a),Math.sin(p),cp*Math.cos(a));
    // Keep the orbit inside the clear span, including the lintel at
    // the end of the platform. No park boom or terrain queries here.
    let length=Math.min(s.cameraDistance,9);
    for(const [k,lo,hi] of [['z',m.stop.z-25.4,m.stop.z+5],['y',y+.42,y+7],['x',x-18.25,x+18.25]]){
      if(Math.abs(off[k])>.001)length=Math.min(length,((off[k]>0?hi:lo)-center[k])/off[k]);
    }
    const target=center.clone().addScaledVector(off,Math.max(1.6,length));
    eye.lerp(target,blend);aim.lerp(center,blend);
    rim.position.lerp(addHeight(center,2),blend);
    disc.position.set(s.cx,y+.035,s.cz);
  }
  camera.position.copy(eye);camera.lookAt(aim);
  // The lens takes a sixth of the bank, enough to feel the car go over.
  const list=(motion.bank||0)+.16*(r?.tip||0)*(1-blend);
  if(list)camera.rotateZ(-list*(1-R.ease(fall/.42)));
  camera.fov=R.mix(Math.max(62,fov)+7*rush,fov,blend);
  camera.far=150;
  if(camera.view?.enabled)camera.clearViewOffset();
  camera.updateProjectionMatrix();
  seatKick.setScalar(0);
  if(hitAge>=0&&hitAge<.57){
    // The camera has already read the rail pose. Keep the kick on the
    // rail tangent, then pass the displayed wheel transform to the sparks.
    const kick=R.ease(hitAge/.038)*(1-R.ease((hitAge-.047)/.19));
    const rattle=Math.sin(hitAge*61)*Math.exp(-10*hitAge)*(1-R.ease((hitAge-.34)/.23));
    const rear=.093*kick+.012*rattle;
    const dx=rear*Math.sin(q.yaw)*Math.cos(q.pitch);
    const dy=-rear*Math.sin(q.pitch);
    const dz=rear*Math.cos(q.yaw)*Math.cos(q.pitch);
    seatKick.set(0,.46,.13).applyQuaternion(w.quaternion);
    const x=seatKick.x,y=seatKick.y,z=seatKick.z;
    w.position.x+=dx;w.position.y+=dy;w.position.z+=dz;
    w.rotation.x+=.027*kick+.018*rattle;
    w.rotation.z+=(r.hitSide||1)*(.018*kick-.028*rattle);
    seatKick.set(0,.46,.13).applyQuaternion(w.quaternion);
    seatKick.x+=dx-x;seatKick.y+=dy-y;seatKick.z+=dz-z;
  }
  w.updateMatrixWorld(true);
  c.sparks.update(dying?null:r,w.matrix,q,body.bank-q.bank,motion.slam);
  if(r)boarder(c,r,q);
  return {stride,exit,motion,release,fall,aim,boarding,q};
}
function addHeight(p,h){return p.clone().add(new T.Vector3(0,h,0))}

// Revolve about the boarding point instead of cutting a chord through
// the rider on a rear approach. Keep the actual last park lens and crop.
function launchCamera(c,camera,r,m){
  const a=c.home,R=c.R,t=R.ease((r.elapsed-a.time)/(r.board.duration+.54));
  if(t>=1)return;
  const center=vec(m.cart),v=a.eye.clone().sub(center);
  const yaw=Math.atan2(v.z,v.x),radius=Math.hypot(v.x,v.z);
  const angle=R.mix(yaw,Math.atan2(camera.position.z-center.z,camera.position.x-center.x),t);
  const dist=R.mix(radius,Math.hypot(camera.position.x-center.x,camera.position.z-center.z),t);
  const y=R.mix(a.eye.y,camera.position.y,t);
  camera.position.set(center.x+Math.max(Math.min(-1.62,v.x),dist*Math.cos(angle)),y,
    center.z+dist*Math.sin(angle));
  const chase=camera.quaternion.clone();
  camera.lookAt(center.x-R.ease(t)*r.s,center.y+1.58,center.z);
  camera.quaternion.slerp(a.rot,1-R.ease(t/.3)).slerp(chase,R.ease((t-.32)/.68));
  camera.fov=R.mix(a.fov,camera.fov,t);
  const crop=a.crop;
  if(crop)camera.setViewOffset(crop.fullWidth,crop.fullHeight,crop.offsetX*(1-t),crop.offsetY*(1-t),
    R.mix(crop.width,crop.fullWidth,t),R.mix(crop.height,crop.fullHeight,t));
  camera.updateProjectionMatrix();
}
// Keep park lighting at the mouth. Ease its sun and sky into the mine
// rig only as the eye passes under the lintel. Restore even on reset.
function daylight(park,c,k){
  const saved=[],fog=park.fog;
  if(!k)return;
  for(const l of park.children){
    if(!l.isLight)continue;
    const color=l.color.clone(),power=l.intensity,ground=l.groundColor?.clone(),pos=l.position.clone();
    saved.push(()=>{
      l.color.copy(color);l.intensity=power;l.position.copy(pos);
      if(ground)l.groundColor.copy(ground);
    });
    if(ground){
      l.color.lerp(c.sky.color,k);l.groundColor.lerp(c.sky.groundColor,k);
      l.intensity=c.R.mix(power,c.sky.intensity,k);
    }else if(l.isDirectionalLight&&power>2){
      l.color.lerp(c.light.color,k);l.intensity=c.R.mix(power,c.light.intensity,k);
      l.position.lerp(c.light.position.clone().add(l.target.position),k);
    }else l.intensity*=1-k;
  }
  if(fog)park.fog=new T.Fog(fog.color.clone().lerp(c.scene.fog.color,k),
    c.R.mix(fog.near,39,k),c.R.mix(fog.far,126,k));
  return ()=>{park.fog=fog;for(const restore of saved)restore()};
}
const handoff=18;
export function mineView(park,renderer,camera,model,pose,smooth,preparePark){
  let c,active;
  let windRun,windTime,windLift;
  const up=new T.Vector3(0,1,0),seatKick=new T.Vector3(),wagonInverse=new T.Quaternion();
  const drapeWind={travel:new T.Vector3(),toPose:new T.Quaternion(),run:null,faults:0,reset:false};
  const fade=document.querySelector('#basin-fade');
  return (d,player,s,fov,dial)=>{
    waterClock.value=s.time||0;
    const m=d?.active&&d.mine,r=m?.run;
    if(!r)windRun=drapeWind.run=null;
    const distance=m&&!m.station&&!r?Math.hypot(player.x-m.cart.x,player.z-m.cart.z):Infinity;
    const approach=distance<76&&!m.bin.broken&&!s.canyonCut&&!s.finale;
    const surface=approach||r&&r.s<handoff;
    if(m){m.socket.value.x=surface?m.cart.x:-1e5;m.socket.value.w=r?1:0}
    if(!r&&!m?.station&&!approach){
      if(c){c.dispose();c=null;active=null;fade.style.opacity='0'}
      return false;
    }
    c??=compartment(m,park);
    const {R,wagonRoot:w}=c,scene=surface?park:c.scene;
    if(approach){
      if(active||c.train.parent!==park){
        grade(c,null);
        c.works.update(null);
        c.stream(0,true);c.place(park);
        const {body}=R.carriage(m.line,R.start());
        w.position.copy(body);w.rotation.set(body.pitch,body.yaw,body.bank,'YXZ');
        c.sweep.visible=c.enemy.root.visible=false;c.raiders(null);
        c.sparks.reset();c.buffers.update(null);
        active=null;fade.style.opacity='0';
      }
      // Pre-link the two mine-light variants at different approach
      // distances. No render, synchronous wait for readiness or asset load.
      if(distance<35&&!c.warmCart){
        c.warmCart=true;
        renderer.compile?.(w,camera,c.scene);
      }else if(distance<18&&!c.warmRider){
        c.warmRider=true;
        renderer.compile?.(model,camera,c.scene);
      }
      return false;
    }
    if(active!==r&&r?.board)c.home={time:r.elapsed,eye:camera.position.clone(),rot:camera.quaternion.clone(),
      fov:camera.fov,far:camera.far,crop:camera.view?.enabled?{...camera.view}:null};
    active=r;
    if(r?.crash||m.station){
      c.sparks.reset();
      fade.style.opacity='0';
      dial?.prepare(s,player,true,false,false,!!r,true,scene);
      try{return c.ending.draw(c,renderer,camera,model,pose,smooth,player,{...s,club:d.club},fov)}
      finally{dial?.finish()}
    }
    // Keep the normal collapse solver off the moving wagon.
    const dying=!!s.death;
    const thrown=r?.phase==='knockout',t=thrown?r.age:0;
    const letGo=thrown?R.ease((t-.045)/.14):0;
    if(dying)s={...s,death:null,attack:0};
    if(thrown){
      const side=r.launch.side,beam=r.hitKind==='beam';
      const brace=R.ease(t/.055)*(1-R.ease((t-.055)/.1));
      const kick=R.ease((t-.09)/.14)*(1-R.ease((t-.26)/.32));
      s={...s,thrownRider:player,minePose({body,head,limbs}){
        body.position.y-=.14*brace;
        body.rotation.x+=(beam?.62:.28)*brace-.37*kick;
        body.rotation.z+=side*(.32*brace-.23*kick);
        head.rotation.x+=.41*brace-.48*kick+.32*R.ease((t-.35)/.24);
        for(const limb of limbs){
          const lead=limb.side===side;
          limb.leg.rotation.x+=(lead?-.82:.56)*kick;
          limb.knee.rotation.x+=(lead?.56:-.31)*kick;
          limb.arm.rotation.x-=(lead?.75:.32)*kick;
        }
      }};
    }
    if(r?.phase==='fault')s={...s,attack:0};
    // Read the accepted collision's countdown. A paused/repeated draw
    // samples the same pose, and a fatal hit belongs to the ejection solver.
    const hitAge=!dying&&s.health!==0&&r?.phase==='run'&&r.hitKind&&r.bump>0 ? .72-r.bump : -1;
    const {stride,exit,motion,release,fall,aim,boarding,q}=follow(c,r,camera,s,fov,m,dying,hitAge,seatKick);
    c.place(scene);
    if(surface&&c.home){
      camera.far=R.mix(c.home.far,150,R.ease((r.s-10)/7));
      camera.updateProjectionMatrix();
    }
    if(r?.board&&r.s<8)launchCamera(c,camera,r,m);
    c.rim.intensity=r?24*R.ease((r.s-handoff)/12):24;
    // Only a hard failure can use the checkpoint veil, in either direction.
    fade.style.opacity=String(r?.phase==='fault'?R.ease((r.age-.65)/.25):
      r?.phase==='run'&&r.faults ? 1-R.ease(r.age/.28) : 0);
    const p={...player,x:player.x+seatKick.x,y:player.y+seatKick.y,z:player.z+seatKick.z};
    if(r){
      const seated=boarding?R.ease((boarding.t+.126)/.16):1;
      s.mineControl=true;s.approach=null;s.rareAllowed=null;s.rideLean=R.riderLean*r.lean*(1-.8*r.duck);s.npcLean=0;s.crouch=false;
      s.mineGrip=seated*(1-stride)*(s.attack?0:1);
      s.mineMotion=null;
      if(s.mineGrip&&(boarding||r.phase==='run'||r.phase==='fault'||thrown)){
        const weight=boarding?1-R.ease((boarding.t-.4)/.32):R.ease((r.s-10)/8)*R.ease((R.station+28-r.s)/22);
        if(weight)s.mineMotion={...R.effort(r),weight,motion,release:thrown?letGo:release,fall:thrown?t:fall};
      }
      s.airborne=boarding?boarding.t<0&&(r.board.landed||r.age>.08):exit>0&&stride<1;
      if(boarding&&!s.attack){
        const {t,press,spring,after}=boarding;
        const coil=r.board.landed?0:R.ease(r.age/.065)*(1-R.ease((r.age-.065)/.095));
        if(s.mineMotion){
          s.mineMotion.catch+=1.36*press+.42*after;
          s.mineMotion.rebound+=spring;
        }
        // Arms reach for the bars, knees take the floor, then the helmet
        // lags the axle reversing under the rider's weight.
        s.minePose=({body,head,limbs})=>{
          const catchUp=R.ease((t-.024)/.08)*(1-R.ease((t-.104)/.14));
          const reach=R.ease((t+.35)/.16)*(1-seated);
          body.position.y-=.119*coil+.063*press;
          body.rotation.x+=.46*coil+.17*catchUp-.17*spring;
          head.rotation.x+=.25*catchUp-.19*spring+.1*after;
          for(const {leg,knee,arm,side} of limbs){
            leg.rotation.x-=.72*coil+.31*reach;
            knee.rotation.x+=1.12*coil+.43*reach;
            arm.rotation.x+=.74*coil-.61*reach;
            arm.rotation.z+=side*.49*reach;
          }
        };
      }
      if(exit)p.vy=6-12*stride;
    }
    s.club=d.club;s.overheadWater='';
    if(r?.phase==='run'&&!s.death&&!r.enemy&&r.s>R.approach-65)
      s={...s,minePose:c.ending.approach(c,camera,aim,r)};
    if(hitAge>=0&&hitAge<.61){
      const drawBack=R.ease(hitAge/.068)*(1-R.ease((hitAge-.115)/.295));
      const catchUp=R.ease((hitAge-.2)/.10)*(1-R.ease((hitAge-.33)/.28));
      const delayed=R.ease((hitAge-.018)/.075)*(1-R.ease((hitAge-.15)/.25));
      const shove=r.hitKind==='beam'?0:-(r.hitSide||0);
      const support=1-.38*R.ease(r.lift/.45);
      const grip=s.attack?.32:1;
      const settle=s.minePose;
      s={...s,minePose(rig){
        const {body,head,limbs}=rig;
        // Bring the hips back over bent legs, let go of the rail at peak
        // recoil, then reach back into the live grip as the load returns.
        body.position.z-=.205*drawBack;
        body.position.y-=support*(.09*drawBack+.045*catchUp);
        body.rotation.x-=.49*drawBack-.16*catchUp;
        body.rotation.z+=.17*shove*drawBack;
        head.rotation.x+=.24*delayed-.12*catchUp;
        head.rotation.z-=.12*shove*delayed;
        for(const {leg,knee,ankle,arm,elbow,side} of limbs){
          const stagger=1+.23*side*shove;
          leg.rotation.x-=.28*drawBack*support*stagger;
          knee.rotation.x+=support*(.51*drawBack+.18*catchUp);
          ankle.rotation.x-=support*(.23*drawBack+.18*catchUp);
          const free=grip*delayed*stagger*.78;
          arm.rotation.x+=(-1.23-arm.rotation.x)*free;
          arm.rotation.z+=(side*.58-arm.rotation.z)*free;
          elbow.rotation.x+=(-.74-elbow.rotation.x)*free;
        }
        settle?.(rig);
      }};
    }
    if(r&&s.outfit?.head===4){
      drapeWind.run=r;
      drapeWind.faults=r.faults;
      drapeWind.reset=dying||thrown||r.phase==='fault';
      const speed=r.phase==='run'&&!drapeWind.reset?r.speed:0;
      const horizontal=speed*Math.cos(q.pitch);
      const step=r.elapsed-windTime;
      const hopSpeed=speed&&windRun===r&&step>0&&step<.1
        ?R.clamp((r.lift-windLift)/step,-10,10):0;
      windRun=r;windTime=r.elapsed;windLift=r.lift;
      drapeWind.travel.set(-horizontal*Math.sin(q.yaw),speed*Math.sin(q.pitch)+hopSpeed,-horizontal*Math.cos(q.yaw));
      // The displayed root is premultiplied by wagon rotation * inverse yaw
      // after pose. Undo that same change on the world-space wind before fit.
      drapeWind.toPose.setFromAxisAngle(up,w.rotation.y).multiply(wagonInverse.copy(w.quaternion).invert());
      s.mineDrapeWind=drapeWind;
    }
    try{pose(p,s,smooth)}
    finally{if(s.mineDrapeWind===drapeWind)delete s.mineDrapeWind}
    const parent=model.parent,index=parent.children.indexOf(model),visibleBefore=model.visible;
    // Preserve the solver's Euler representation, including yaw beyond 90 degrees.
    // Restoring through a quaternion re-decomposes XYZ at the yaw singularity and
    // can leave a hidden half-turn in X on the next seated frame.
    const pos=model.position.clone(),rot=model.rotation.clone();
    if(surface)preparePark?.(s);
    const restore=surface?daylight(park,c,R.ease((r.s-7)/10)):null;
    try{
      scene.add(model);model.visible=true;
      if(r){
        // The solver already owns world translation and yaw. Apply
        // only the remaining pitch and roll about the planted feet.
        model.rotateOnWorldAxis(up,-w.rotation.y);
        const seatRotation=w.quaternion;
        if(thrown){
          // Rotate about the hips, with the helmet trailing the loose feet.
          const beam=r.hitKind==='beam',side=r.launch.side;
          const turn=1-Math.exp(-2.7*Math.max(0,t-.065));
          const flight=new T.Quaternion().setFromEuler(new T.Euler(
            (beam?3.9:1.32)*turn,w.rotation.y+side*.84*turn,
            -side*(beam?.8:r.hitKind==='raider'?3.72:2.86)*turn,'YXZ'));
          const rotation=seatRotation.clone().slerp(flight,letGo);
          model.position.y+=.68*letGo;
          model.position.sub(new T.Vector3(0,.68*letGo,0).applyQuaternion(rotation));
          model.quaternion.premultiply(rotation);
        }else if(release){
          const loose=new T.Quaternion().setFromEuler(new T.Euler(
            -.27+.93*R.ease((fall-.24)/.55),w.rotation.y,
            (r.reason==='derail'?r.steer:-1)*.38,'YXZ'));
          model.quaternion.premultiply(seatRotation.clone().slerp(loose,release));
        }else model.quaternion.premultiply(seatRotation);
      }
      dial?.prepare(s,player,!surface,false,false,false,true,scene);
      renderer.render(scene,camera);
    }finally{
      dial?.finish();
      restore?.();
      model.visible=visibleBefore;model.position.copy(pos);model.rotation.copy(rot);
      parent.add(model);
      parent.children.splice(index,0,parent.children.pop());
    }
    return true;
  };
}

// Solve before the skin copies the joints. Work in the rider's local
// frame (+Z forward), where the two grab bars run alongside the hips.
export function haul(rig,s){
  const {body,head,pivot,limbs}=rig,k=s.mineGrip*s.mineMotion.weight;
  const {coil,yank,tuck,catch:land,rebound}=s.mineMotion;
  const {motion:{look,counter,slip,slam},release,fall}=s.mineMotion;
  const brace=k*(1-release),duck=(s.mineMotion.duck||0)*(1-release);
  const squat=coil+.79*land+.44*tuck+.88*slam+.38*Math.abs(counter)+.9*duck;
  // Local +X is rider left. Look down at the light wheels, drive the
  // shoulders uphill and let the helmet trail the change of direction.
  body.rotation.z-=brace*(.62*counter+.11*look);
  body.position.x+=brace*.09*counter;
  head.rotation.y+=brace*.72*look;
  head.rotation.x+=brace*(.43*look+.31*slam)-k*.33*release;
  head.rotation.z+=brace*(.19*counter-.22*slip);
  body.position.y-=brace*.04*slam;
  const pitch=.17+.51*coil-.43*yank+.14*tuck+.34*land-.13*rebound+.53*slam-.42*release+.92*duck;
  // Folded flat below the rim, chin up, both gloves still on the bars.
  body.position.y+=k*(-.122*squat+.126*yank+.036*rebound-.16*duck);
  body.position.z+=k*(.046*coil-.043*yank-.2*duck);
  body.rotation.x+=(pitch-body.rotation.x)*k;
  head.rotation.x+=k*(-.61*pitch+.18*coil-.14*yank);
  head.rotation.z-=body.rotation.z*k*.41;
  const inverse=body.quaternion.clone().invert();
  for(const {arm,elbow,side,leg,knee,ankle} of limbs){
    leg.rotation.x+=k*(-.27-.85*squat+.31*yank-leg.rotation.x);
    knee.rotation.x+=k*(.48+1.05*squat-.43*yank-knee.rotation.x);
    ankle.rotation.x+=k*(-.21-.2*squat-ankle.rotation.x);
    leg.rotation.x+=k*release*side*.54;
    knee.rotation.x+=k*release*(side>0?.87:.28);
    // GLB shoulder, elbow and palm centres. Fold the elbow first, then
    // orient the resulting vector so the glove stays on the steel.
    const goal=new T.Vector3(side*.55,.76,.13)
      .sub(pivot.position).sub(body.position).applyQuaternion(inverse);
    goal.x-=side*.293;goal.y-=.213;
    const bend=.91-.49*coil+.19*yank+.19*tuck;
    const z=.21*Math.sin(bend),length=goal.length();
    const y=-Math.sqrt(Math.max(.012,length*length-z*z));
    const stretch=Math.min(1.6,-y/(.133+.21*Math.cos(bend)));
    arm.scale.y+=k*(1.2*stretch-arm.scale.y);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,y,z).normalize(),goal.normalize());
    arm.quaternion.slerp(q,k);
    elbow.quaternion.slerp(q.setFromAxisAngle(new T.Vector3(1,0,0),-bend),k);
    const free=k*Math.max(release,side*slip);
    if(free){
      arm.scale.y+=(1-arm.scale.y)*free;
      const reach=1.91+.36*Math.sin(14*fall+side)*release;
      arm.quaternion.slerp(q.setFromEuler(new T.Euler(-.48,0,side*reach)),free);
      elbow.quaternion.slerp(q.setFromEuler(new T.Euler(-.32,0,side*.28)),free);
    }
  }
}
