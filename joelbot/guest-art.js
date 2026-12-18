import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// The first UV coordinate encodes the Blender material slot, not a colour match.
// Linear base, metallic, roughness, emission and amount of guest enamel.
const finishes=[
  [0xffffff,0,.27,0,1], [0xfff1d6,.06,.31,0,0], [0x223451,.15,.53,0,0],
  [0x061426,.14,.085,0,0], [0x5affff,0,.18,1,0], [0x566681,.68,.28,0,0],
  [0x142338,0,.76,0,0], [0xc3cadd,0,.34,0,1]
].map(([hex,...params])=>[new T.Color(hex),params]);
const templates=new Map(),materials=new Map();
let lightCards;
export function guestLighting(apply){lightCards=apply}
// The distant two-batch rig uses the same slot data, with enamel tint
// provided by instanceColor in Three's color_vertex instead of a rig uniform.
export function guestSlot(g,slot){
  const n=g.attributes.position.count,[c,t]=finishes[slot];
  const colors=new Float32Array(n*3),tags=new Float32Array(n*4);
  for(let j=0;j<n;j++){c.toArray(colors,j*3);tags.set(t,j*4)}
  return g.setAttribute('color',new T.BufferAttribute(colors,3))
    .setAttribute('finishSlot',new T.BufferAttribute(tags,4));
}
export function guestMaterial(accent=0xffffff){
  const m=new T.MeshStandardMaterial({vertexColors:true});
  lightCards?.(m);
  const tint=new T.Color(accent);
  m.onBeforeCompile=s=>{
    s.uniforms.guestTint={value:tint};
    s.vertexShader='attribute vec4 finishSlot; uniform vec3 guestTint; varying vec3 guestMRL;\n'+s.vertexShader
      .replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb*=mix(vec3(1.),guestTint,finishSlot.w); guestMRL=finishSlot.xyz;');
    s.fragmentShader='varying vec3 guestMRL;\n'+s.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=guestMRL.x; roughnessFactor=guestMRL.y;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.04,.58,.72)*guestMRL.z;');
  };
  m.customProgramCacheKey=()=>'guest-slots-1';
  return m;
}
function enamel(accent){
  if(!materials.has(accent))materials.set(accent,guestMaterial(accent));
  return materials.get(accent);
}
function decode(scene){
  const parts={};
  for(const o of scene.children){
    const g=o.geometry,{uv}=g.attributes;
    const color=new Float32Array(3*uv.count),tags=new Float32Array(4*uv.count);
    for(let i=0;i<uv.count;i++){
      const [c,t]=finishes[Math.floor(uv.getX(i)*8)];
      c.toArray(color,i*3);tags.set(t,i*4);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color',new T.BufferAttribute(color,3));
    g.setAttribute('finishSlot',new T.BufferAttribute(tags,4));
    parts[(o.userData.name||o.name).split('.')[0]]=o;
  }
  for(const k of ['Helmet','Hull','HipL','HipR','ShoulderL','ShoulderR']){
    if(!parts[k])throw Error('Missing guest socket '+k);
  }
  return {parts,batches:new Map()};
}
function costume(g){
  const tags=new Float32Array(4*g.attributes.position.count);
  for(let j=1;j<tags.length;j+=4)tags[j]=.48;
  return g.setAttribute('finishSlot',new T.BufferAttribute(tags,4));
}
function batch(parts){
  if(parts.length===1)return parts[0];
  return mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
}
// Merge only joints which do not move in this role. Static costumes share the
// head and hull submissions, while the queue and cutscene retain free hands.
function layout(template,config){
  const {parts:p,batches}=template,{seated,freeLegs,articulate,wardrobe,extras}=config;
  const key=[seated,freeLegs,articulate,wardrobe].join('/');
  if(batches.has(key))return batches.get(key);
  const head=[p.Helmet.geometry],body=[p.Hull.geometry.clone().translate(0,seated?-.25:0,0)];
  const result={};
  for(const s of ['L','R']){
    const a=p['Shoulder'+s],leg=p['Hip'+s];
    if(articulate)result['Shoulder'+s]=a.geometry;
    else body.push(a.geometry.clone().translate(a.position.x,a.position.y-(seated?.25:0),0));
    if(seated&&!freeLegs)body.push(leg.geometry.clone().rotateX(-Math.PI/2).translate(Math.sign(leg.position.x)*.116,.12,.075));
    else result['Hip'+s]=seated?leg.geometry.clone().rotateX(-Math.PI/2):leg.geometry;
  }
  if(extras){
    const outfit=extras();
    if(outfit.head)head.push(costume(outfit.head));
    if(outfit.body)body.push(costume(outfit.body));
  }
  result.Helmet=batch(head);result.Hull=batch(body);
  batches.set(key,result);
  return result;
}

// One latch per greybox scene. A late load waits until the edit is over,
// including for the shop and hall doubles created after the first cut.
export function openingCast(){
  let playing=false,waiting=null;
  return {
    sync(active){
      if(active===playing)return;
      playing=active;
      if(active){
        if(!templates.get('GuestAdult')?.model)waiting=[];
      }else if(waiting){
        const ready=waiting;waiting=null;
        for(const apply of ready)apply();
      }
    },
    defer(apply){
      if(!waiting)return false;
      waiting.push(apply);
      return true;
    }
  };
}

export function visitorArt(rig,accent,config){
  if(typeof document==='undefined')return false;
  const name=config.kid?'GuestKid':'GuestAdult';
  let entry=templates.get(name);
  if(!entry){
    entry={};templates.set(name,entry);
    entry.loading=parkAsset(name,scene=>{entry.model=decode(scene)},'0.346.0-dev');
  }
  function install(){
    if(!entry.model||config.cast?.defer(install))return false;
    const {parts}=entry.model,geo=layout(entry.model,config),mat=enamel(accent);
    const {head,body,legs,arms}=rig;
    const targets={Helmet:head,Hull:body,HipL:legs[0],HipR:legs[1],ShoulderL:arms[0],ShoulderR:arms[1]};
    head.position.y=parts.Helmet.position.y-(config.seated?.32:0);
    for(const arm of arms)arm.position.y=parts.ShoulderL.position.y-(config.seated?.25:0);
    for(const [key,g] of Object.entries(geo)){
      const target=targets[key];
      // The provisional meshes are personal bake() results, never shared.
      for(const o of [...target.children])if(o.isMesh){
        target.remove(o);o.geometry.dispose();o.material.dispose();
      }
      const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.castShadow=rig.casting;mesh.name=name+' '+key;target.add(mesh);
    }
    rig.root.userData.visitor=name;
    return true;
  }
  if(entry.model)return install();
  entry.loading.then(install);
  return false;
}
