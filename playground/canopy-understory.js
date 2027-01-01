import {exactStaticTransform} from './exact-static-transform.js?v=0.1222.0-dev';
import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {bake} from './models.js?v=0.1731.0-dev';
import {blendPair,canopyTiers,slidingBed,slidingTree} from './canopy-lod.js?v=0.1731.0-dev';
import {courtBed,courtStyle,entryBed,entryFern,entryTint} from './entry-fern.js?v=0.880.0-dev';
import {clumpShrub,courtShrub} from './canopy-shrub.js?v=east-canopy-1635';
import {broadLayout,broadleaf} from './canopy-broadleaf.js?v=0.989.0-dev';
import {shadeCrown,shadeRoots} from './shade-crown.js?v=east-canopy-1635';
import {boardwalkShade} from './canopy-boardwalk-shade.js';
import {restLayout,restTree} from './canopy-rest-tree.js?v=0.1048.0-dev';

// v0.429 Canopy Court understory: ferns, broadleaf aroids, shrubs, sedge and ginger tufts, plus a buttressed shade
// tree, from the Blender kit Understory.glb (source ../Joelbot/canopy-foliage429/build.py, Understory.blend).
// Placement is computed once by greybox-view.js; this module only batches it. Every unit keeps the kit's own
// Principled material (one shared MeshStandardMaterial, vertex pigment, double-sided). Low planting is merged per
// 24 m cell so frustum culling stays local and never casts shadows. Hedge screens stand for solid colliders and keep
// full detail. Trees are instanced and change tier one at a time (canopy-lod.js). No colliders, no per-frame allocation.
// v0.623 (source blender/build_canopy.py): Broad and Tier are leaf sprays on real boughs, and every bed plant has a
// distant silhouette (<Plant>Bed, 12 to 62 triangles). Beds never leave the bank: a cell draws either its close mesh,
// whose leaves slide onto the distant blades between 26 and 44 m, or the distant mesh.
const CELL=24,BED=[26,44],BAND=[32,44],TREES={Shade:1,Broad:1,Tier:1},SLIDES=['Broad','Tier'];
const LOW=['Fern','Aroid','Bush','Tuft','Bloom','Fanleaf','Firebird','Lily'];
// Intermediate merge inputs are never rendered. Share only immutable channels,
// cloning all those transformed in-place by Three and the plant-specific tint.
export function plantMergeInput(src,bend=false,tint=false){
  const a=src.attributes,keys=Object.keys(a),plain=x=>x&&!x.isInterleavedBufferAttribute&&!x.isInstancedBufferAttribute&&!x.isGLBufferAttribute;
  if(!plain(a.position)||!keys.every(k=>plain(a[k]))||src.index&&!plain(src.index)||Object.keys(src.morphAttributes).length||src.groups.length||src.drawRange.start!==0||src.drawRange.count!==Infinity)return src.clone();
  if(new Set(keys.map(k=>a[k].array?.buffer)).size!==keys.length)return src.clone();
  const g=new T.BufferGeometry();
  const mut=k=>k==='position'||k==='normal'||k==='tangent'||bend&&k==='_far'||tint&&k==='color';
  for(const k of keys)g.setAttribute(k,mut(k)?a[k].clone():a[k]);g.setIndex(src.index);return g;
}
// Every small understory cell fits the exact 16-bit index range. Build its
// rebased indices directly, rather than allocating a million boxed temporary
// indices across the park and converting them back to typed buffers.
function mergePlantCell(parts){
  let vertices=0,total=0;
  if(!parts.length||new Set(parts).size!==parts.length)return mergeGeometries(parts);
  const old=[];
  for(const g of parts){const a=g.index,p=g.attributes.position;if(!p||!a||a.normalized||a.isInterleavedBufferAttribute||a.itemSize!==1||!(a.array instanceof Uint16Array||a.array instanceof Uint32Array)||g.groups.length||Object.keys(g.morphAttributes).length)return mergeGeometries(parts);vertices+=p.count;total+=a.count;old.push(a)}
  // All referenced vertices then use the same index type as Three setIndex.
  if(vertices>=65535)return mergeGeometries(parts);
  const indices=new Uint16Array(total);let offset=0,k=0;
  for(let i=0;i<parts.length;i++){const n=parts[i].attributes.position.count,a=old[i].array;for(let j=0;j<a.length;j++){if(a[j]>=n)return mergeGeometries(parts);indices[k++]=a[j]+offset}offset+=n}
  // These are private, synchronous merge inputs only. Let the existing
  // utility merge every optical channel unchanged; always restore indices.
  let g=null;try{for(const p of parts)p.setIndex(null);g=mergeGeometries(parts)}finally{parts.forEach((p,i)=>p.setIndex(old[i]))}
  if(g)g.setIndex(new T.BufferAttribute(indices,1));return g;
}
// Far low foliage already has one static indexed silhouette per cell. Share
// one combined attribute buffer and draw only the exact original visible cell
// indices in one call; never alter the near LOD, material, or shadow reception.
function farLowBatch(cells,kit,material){
  if(cells.length<8||material.transparent||cells.some(c=>!c.far.geometry.index||c.far.castShadow||!c.far.receiveShadow||c.far.material!==material||c.far.position.lengthSq()||c.far.geometry.groups.length||!c.far.geometry.boundingSphere))return null;
  const g=mergeGeometries(cells.map(c=>c.far.geometry),false);if(!g?.index)return null;
  const source=g.index.array,draw=new source.constructor(source.length),attr=new T.BufferAttribute(draw,1).setUsage(T.DynamicDrawUsage);
  let offset=0;
  for(const c of cells){
    const old=c.far.geometry,n=old.index.count,geo=new T.BufferGeometry();
    for(const [name,a] of Object.entries(g.attributes))geo.setAttribute(name,a);
    geo.setIndex(new T.BufferAttribute(source.subarray(offset,offset+n),1));
    geo.boundingSphere=old.boundingSphere.clone();geo.boundingBox=old.boundingBox?.clone()??null;
    c.far.geometry=geo;c.start=offset;c.end=offset+n;c.wantFar=false;offset+=n;
    old.dispose();
  }
  if(offset!==source.length)throw Error('Understory far index length');
  g.setIndex(attr);g.setDrawRange(0,0);const mesh=new T.Mesh(g,material);mesh.name='Understory far low combined exact draw';mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;kit.add(mesh);
  const f=new T.Frustum(),mat=new T.Matrix4(),world=new T.Matrix4(),bounds=cells.map(()=>new T.Sphere()),prior=new Uint8Array(cells.length),next=new Uint8Array(cells.length);let valid=false,worldValid=false;
  return camera=>{
    if(globalThis.__underFarBatch===false||!camera){mesh.visible=false;for(const c of cells)c.far.visible=c.wantFar;valid=false;return}
    camera.updateMatrixWorld();kit.updateWorldMatrix(true,false);
    mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!mat.elements.every(Number.isFinite)||!kit.matrixWorld.elements.every(Number.isFinite)){mesh.visible=false;for(const c of cells)c.far.visible=c.wantFar;valid=worldValid=false;return}
    f.setFromProjectionMatrix(mat);
    if(!worldValid||!world.equals(kit.matrixWorld)){world.copy(kit.matrixWorld);for(let i=0;i<cells.length;i++)bounds[i].copy(cells[i].far.geometry.boundingSphere).applyMatrix4(world);worldValid=true;}
    let changed=!valid;
    for(let i=0;i<cells.length;i++){
      const c=cells[i];c.far.visible=false;
      next[i]=Number(c.wantFar&&f.intersectsSphere(bounds[i]));if(next[i]!==prior[i])changed=true;
    }
    if(changed){let n=0;for(let i=0;i<cells.length;i++)if(next[i]){const c=cells[i];draw.set(source.subarray(c.start,c.end),n);n+=c.end-c.start}
      prior.set(next);valid=true;g.setDrawRange(0,n);if(n){attr.clearUpdateRanges();attr.addUpdateRange(0,n);attr.needsUpdate=true}}
    mesh.visible=g.drawRange.count>0;
  };
}
export function canopyUnderstory(live){
  const items=[],fallback=new T.Group();fallback.name='Understory fallback';live.add(fallback);
  const cells=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3();
  let installed=false,tiers=null,chooseFar=null,low,foreground;const last=new T.Vector3(Infinity,0,0);
  return {
    items,
    // key: Fern Aroid Bush Tuft Bloom, trees Shade Broad Tier. sy: vertical scale (defaults to s).
    // src: 'pocket' (new planting), 'hedge' (screen dressing) or 'lump' (an old procedural bed anchor).
    add(key,x,y,z,yaw,sc,sy=sc,sx=sc,src='pocket'){const it={key,x,y,z,yaw,sx,sy,sz:sc,src};items.push(it);return it},
    // Placeholder parts that stay on screen until the kit is in, then go away (same pattern as the Grove kit).
    hold(parent,start){if(parent.children.length>start)fallback.add(...parent.children.slice(start))},
    install(){
      if(fallback.children.length)bake(fallback);
      if(!items.length)return;
      parkAsset('Understory',lib=>{
        const src={};
        for(const k of [...LOW,...LOW.map(k=>k+'Bed'),'Shade','ShadeFar','Broad','BroadFar','Tier','TierFar']){
          const o=lib.getObjectByName(k);
          if(!o?.isMesh||!o.geometry.attributes.color)return;   // keep the placeholders if the kit is incomplete
          src[k]=o;
        }
        if(![...LOW,...SLIDES].every(k=>src[k].geometry.attributes._far))return;
        // The iPhone measured 1.18 s in this synchronous installation.
        // Keep the complete fallback visible while building the exact same
        // foliage cells and LODs in small event-loop slices.
        const trace=globalThis.__assetTrace;
        if(trace)trace.pending++;
        void (async()=>{
        let started=performance.now();
        const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Understory build',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
        const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now()};
        await yieldSlice();
        const material=src.Fern.material,groups=new Map(),trees=new Map();
        low=slidingBed(material,BED);foreground=slidingBed(material,BED,true);
        const fernSource=src.Fern.geometry,fernAttrs=fernSource.attributes;
        // This resamples the exact authored 177-vertex frond layout only.
        const nestedLayout=fernAttrs.position?.count===177&&fernAttrs.color?.count===177&&fernAttrs._far?.count===177&&fernSource.index?.count===612;
        const nest=nestedLayout&&items.some(entryBed)?entryFern(fernSource):null;
        const court=nestedLayout&&items.some(courtBed)?entryFern(fernSource,courtStyle):null;
        // Likewise the exact authored 656-vertex, 352-triangle shrub only.
        const bushSource=src.Bush.geometry,bushAttrs=bushSource.attributes;
        const shrubLayout=bushAttrs.position?.count===656&&bushAttrs.color?.count===656&&bushAttrs._far?.count===656&&bushSource.index?.count===1056;
        const shrub=shrubLayout&&items.some(clumpShrub)?courtShrub(bushSource):null;
        let boardwalkItem;
        for(const it of items){
          if(performance.now()-started>=5)await yieldSlice();
          q.setFromEuler(e.set(0,it.yaw,0));p.set(it.x,it.y,it.z);s.set(it.sx,it.sy,it.sz);m.compose(p,q,s);
          if(TREES[it.key]){
            // The shade tree in the rest pavilion planter has its own trunk, so it is a row of its own.
            const kind=it.key==='Shade'&&it.src==='rest'&&restLayout(src.Shade.geometry)?'Rest':it.key;
            if(!trees.has(kind))trees.set(kind,[]);
            // A restrained hue and value shift, steady for each position.
            const hue=Math.sin(it.x*.71+it.z*1.37),tone=Math.cos(it.x*.43-it.z*.59);
            const instance={matrix:m.clone(),color:new T.Color(1+.13*hue,1+.07*tone,1-.09*hue)};
            trees.get(kind).push(instance);
            // Authored dry shoulder beside the pier boardwalk, in park-local metres.
            if(kind==='Shade'&&it.src==='bend'&&it.x===113.5&&it.z===-47.5)boardwalkItem=instance;
            continue;
          }
          const tier=it.src==='hedge'?'hedge':'low',id=tier+':'+Math.floor(it.x/CELL)+','+Math.floor(it.z/CELL);
          if(!groups.has(id))groups.set(id,{tier,near:[],far:[]});
          const entry=nest&&entryBed(it)?nest:court&&courtBed(it)?court:null,g=groups.get(id),close=plantMergeInput(entry??(shrub&&clumpShrub(it)?shrub:src[it.key].geometry),tier==='low',!!entry);
          if(entry)entryTint(close,it.x,it.z);
          if(tier==='low'){
            g.far.push(exactStaticTransform(plantMergeInput(src[it.key+'Bed'].geometry),m));
          }else close.deleteAttribute('_far');
          g.near.push(exactStaticTransform(close,m,tier==='low'));
        }
        const kit=new T.Group();kit.name='Canopy understory';
        tiers=canopyTiers(kit,BAND);
        const blend=blendPair(material,BAND),slide=slidingTree(material,BAND);
        let shade;
        for(const [kind,items] of trees){
          if(performance.now()-started>=5)await yieldSlice();
          const rest=kind==='Rest',key=rest?'Shade':kind;
          let near=src[key].geometry;
          if(key==='Shade'){
            // Same crown for both rows. The pavilion still replaces only its trunk.
            shade??=shadeCrown(near);
            if(performance.now()-started>=5)await yieldSlice();
            near=rest?restTree(shade):shadeRoots(shade);
          }else if(key==='Broad'&&broadLayout(near))near=broadleaf(near);
          let closeDetail;
          if(kind==='Shade'&&boardwalkItem){
            const geometry=boardwalkShade(src.Shade.geometry,near);
            if(geometry!==near)closeDetail={item:boardwalkItem,geometry};
          }
          tiers.add({name:'Understory '+(rest?'Rest Shade':key),near,far:src[key+'Far'].geometry,material,
            blend:SLIDES.includes(key)?slide:blend,items,casts:true,closeDetail});
        }
        const batch=(parts,mat,name)=>{
          const geo=mergePlantCell(parts);for(const x of parts)x.dispose();
          // 16-bit pigment pays for most of the landing points.
          const c=geo.attributes.color;
          if(c.array instanceof Float32Array)
            geo.setAttribute('color',new T.BufferAttribute(Uint16Array.from(c.array,v=>Math.round(Math.min(1,Math.max(0,v))*65535)),c.itemSize,true));
          geo.computeBoundingSphere();
          const mesh=new T.Mesh(geo,mat);mesh.name=name;
          mesh.castShadow=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;kit.add(mesh);
          return mesh;
        };
        for(const [id,g] of groups){
          if(performance.now()-started>=5)await yieldSlice();
          const mesh=batch(g.near,g.tier==='low'?low:material,'Understory '+id);
          if(g.tier!=='low')continue;
          if(performance.now()-started>=5)await yieldSlice();
          const far=batch(g.far,material,'Understory far '+id),{center,radius}=mesh.geometry.boundingSphere;
          far.visible=false;
          cells.push({mesh,far,radius,centre:center.clone().add(live.position)});
        }
        if(cells.length){await yieldSlice();chooseFar=farLowBatch(cells,kit,material);}
        // The tapered infill between the two plank fans shares the cedar deck height.
        const closing=lib.getObjectByName('Scribe');
        if(closing)kit.add(closing);
        stationaryRoot(kit);live.add(kit);installed=true;last.set(Infinity,0,0);
        fallback.removeFromParent();
        fallback.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
        fallback.clear(); // The live hold closure keeps this detached group reachable.
        mark();
        })().catch(error=>{if(trace)trace.failures.push({name:'Understory build',error:String(error).slice(0,120)});console.warn('Keeping understory placeholders',error)})
          .finally(()=>{if(trace)trace.pending--});
      },'0.623.0-dev');
    },
    // Exchange a cell only when every leaf in it has finished sliding. Exactly one of its two meshes is drawn.
    update(eye){
      if(!installed)return;
      tiers.update(eye,live.position);
      if(last.distanceToSquared(eye)<.36)return;
      last.copy(eye);
      for(const c of cells){
        const gap=Math.hypot(c.centre.x-eye.x,c.centre.z-eye.z)-c.radius;
        c.mesh.visible=gap<BED[1]+1;
        // Include the edge of the capsule and movement between cell updates.
        c.mesh.material=gap<18?foreground:low;
        c.wantFar=!c.mesh.visible;c.far.visible=chooseFar&&globalThis.__underFarBatch!==false?false:c.wantFar;
      }
    },
    chooseFar(camera){chooseFar?.(camera)},
    get stats(){const n={};for(const it of items)n[it.key]=(n[it.key]||0)+1;return {items:n,cells:cells.length,installed}}
  };
}
