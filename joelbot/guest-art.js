import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1598.0-dev';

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
// The junior GLB welds its aerial into the helmet mesh, but the antenna
// is one disconnected island. Tuck only that island beneath headwear:
// all original shell, visor, ear, LED and material vertices stay intact.
function helmetWithoutAntenna(g){
  const {position:p}=g.attributes,n=p.count,index=g.index;
  if(!index)return g;
  const parent=Array.from({length:n},(_,i)=>i),roots=new Map();
  const find=i=>{
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i;
  };
  const link=(a,b)=>{parent[find(a)]=find(b)};
  for(let i=0;i<n;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
    if(roots.has(key))link(i,roots.get(key));else roots.set(key,i);
  }
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i);link(a,index.getX(i+1));link(a,index.getX(i+2));
  }
  const islands=new Map();
  for(let i=0;i<n;i++){
    const key=find(i),y=p.getY(i),s=islands.get(key)??{min:Infinity,max:-Infinity,n:0};
    s.min=Math.min(s.min,y);s.max=Math.max(s.max,y);s.n++;islands.set(key,s);
  }
  const aerial=[...islands].filter(([,s])=>s.min>.29&&s.max>.40&&s.n<150);
  if(aerial.length!==1)return g;
  const [id]=aerial[0],retained=[];
  for(let i=0;i<index.count;i+=3)if(find(index.getX(i))!==id)
    retained.push(index.getX(i),index.getX(i+1),index.getX(i+2));
  const out=g.clone().setIndex(retained);
  out.userData.aerialTriangles=(index.count-retained.length)/3;
  return out;
}
function decode(scene,kid){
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
  return {parts,batches:new Map(),covered:kid?helmetWithoutAntenna(parts.Helmet.geometry):null};
}
function costume(g){
  const tags=new Float32Array(4*g.attributes.position.count);
  for(let j=1;j<tags.length;j+=4)tags[j]=.48;
  return g.setAttribute('finishSlot',new T.BufferAttribute(tags,4));
}
// Preserve existing GLB indexed pieces rather than exploding every
// triangle into a new vertex. A small non-indexed costume piece gets an
// exact index once, cached by source geometry. No welding across seams.
const indexedCostumes=new WeakMap();
function indexedPiece(g){
  if(g.index)return g;
  if(indexedCostumes.has(g))return indexedCostumes.get(g);
  const n=g.attributes.position.count,attrs=Object.entries(g.attributes);
  if(n>65535||n%3||g.groups.length||Object.keys(g.morphAttributes).length||
     attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.count!==n||a.array.BYTES_PER_ELEMENT!==4))return null;
  const words=attrs.map(([,a])=>({raw:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),size:a.itemSize}));
  let capacity=1;while(capacity<2*n)capacity*=2;
  const table=new Int32Array(capacity),idx=new Uint16Array(n),rep=[];
  for(let v=0;v<n;v++){
    let h=2166136261;
    for(const {raw,size} of words)for(let j=0;j<size;j++)h=Math.imul(h^raw[v*size+j],16777619);
    let slot=h&(capacity-1);
    for(;;){
      const hit=table[slot];
      if(!hit){idx[v]=rep.length;table[slot]=rep.length+1;rep.push(v);break}
      const u=rep[hit-1];let same=true;
      for(const {raw,size} of words){for(let j=0;j<size;j++)if(raw[u*size+j]!==raw[v*size+j]){same=false;break}if(!same)break}
      if(same){idx[v]=hit-1;break}slot=(slot+1)&(capacity-1);
    }
  }
  const out=new T.BufferGeometry();
  for(const [name,a] of attrs){
    const data=new a.array.constructor(rep.length*a.itemSize),dst=new Uint32Array(data.buffer),src=new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);
    for(let i=0;i<rep.length;i++)for(let j=0;j<a.itemSize;j++)dst[i*a.itemSize+j]=src[rep[i]*a.itemSize+j];
    const attr=new T.BufferAttribute(data,a.itemSize,a.normalized);attr.setUsage(a.usage);attr.name=a.name;out.setAttribute(name,attr);
  }
  out.setIndex(new T.BufferAttribute(idx,1));indexedCostumes.set(g,out);return out;
}
function batch(parts){
  if(parts.length===1)return parts[0];
  const indexed=parts.map(indexedPiece);
  return indexed.every(Boolean)?mergeGeometries(indexed):mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
}
// Merge only joints which do not move in this role. Static costumes share the
// head and hull submissions, while the queue and cutscene retain free hands.
const garmentMeshes=new WeakMap(),seatedLegs=new WeakMap();
function seatedLeg(g){if(!seatedLegs.has(g))seatedLegs.set(g,g.clone().rotateX(-Math.PI/2));return seatedLegs.get(g)}
function garmentBatch(base,piece){
  if(!piece)return base;
  let pieces=garmentMeshes.get(base);
  if(!pieces)garmentMeshes.set(base,pieces=new WeakMap());
  if(!pieces.has(piece))pieces.set(piece,batch([base,piece]));
  return pieces.get(piece);
}
function layout(template,config){
  const {parts:p,batches}=template,{seated,freeLegs,articulate,wardrobe,extras,clothes}=config;
  const key=[seated,freeLegs,articulate,wardrobe].join('/');
  if(batches.has(key))return batches.get(key);
  const head=[clothes?.head&&template.covered||p.Helmet.geometry];
  // The torso does not depend on a hat, free leg clothes or independently
  // moving sleeves. Key only the exact immutable geometry that is baked.
  const bodyKey=extras?null:[+!!seated,+!!articulate,+!!(seated&&!freeLegs),
    ...(!articulate?[clothes?.armL?.id??-1,clothes?.armR?.id??-1]:[]),
    ...(seated&&!freeLegs?[clothes?.legL?.id??-1,clothes?.legR?.id??-1]:[]),clothes?.body?.id??-1].join('/');
  const hulls=template.hulls??=new Map(),prior=bodyKey!==null?hulls.get(bodyKey):null;
  const body=prior?null:[p.Hull.geometry.clone().translate(0,seated?-.25:0,0)];
  const result={};
  for(const s of ['L','R']){
    const a=p['Shoulder'+s],leg=p['Hip'+s];
    const sleeve=garmentBatch(a.geometry,clothes?.['arm'+s]);
    const lower=garmentBatch(leg.geometry,clothes?.['leg'+s]);
    if(articulate)result['Shoulder'+s]=sleeve;
    else if(body)body.push(sleeve.clone().translate(a.position.x,a.position.y-(seated?.25:0),0));
    if(seated&&!freeLegs){if(body)body.push(lower.clone().rotateX(-Math.PI/2).translate(Math.sign(leg.position.x)*.116,.12,.075))}
    else result['Hip'+s]=seated?seatedLeg(lower):lower;
  }
  if(clothes?.head)head.push(clothes.head);
  if(body&&clothes?.body)body.push(clothes.body.clone().translate(0,seated?-.25:0,0));
  if(extras){
    const outfit=extras();
    if(outfit.head)head.push(costume(outfit.head));
    if(outfit.body)body.push(costume(outfit.body));
  }
  result.Helmet=head.length===2?garmentBatch(head[0],head[1]):batch(head);result.Hull=prior||batch(body);if(bodyKey!==null&&!prior)hulls.set(bodyKey,result.Hull);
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
    entry.loading=parkAsset(name,scene=>{entry.model=decode(scene,config.kid)},'0.346.0-dev');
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
    // A walking guest normally keeps both arms batched into the hull. Only
    // a visible, reacting near rig swaps to the shared split layout.
    if(!config.articulate&&!config.seated){
      const torso=body.children.find(o=>o.isMesh),solid=torso.geometry;
      let limbs=null,split=null;
      rig.contactArms=()=>{
        if(!limbs){
          split=layout(entry.model,{...config,articulate:true});
          limbs=['L','R'].map(side=>{
            const group=new T.Group(),joint=parts['Shoulder'+side],m=new T.Mesh(split['Shoulder'+side],mat);
            group.position.copy(joint.position);group.name='Contact shoulder '+side;
            m.receiveShadow=true;m.castShadow=rig.casting;
            group.add(m);body.add(group);return group;
          });
        }
        torso.geometry=split.Hull;
        for(const group of limbs){group.visible=true;group.children[0].castShadow=rig.casting}
        return limbs;
      };
      rig.restoreContactArms=()=>{
        if(!limbs)return;
        torso.geometry=solid;
        for(const group of limbs)group.visible=false;
      };
    }
    rig.root.userData.visitor=name;
    return true;
  }
  if(entry.model)return install();
  entry.loading.then(install);
  return false;
}
