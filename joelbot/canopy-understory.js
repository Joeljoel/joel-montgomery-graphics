import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {bake} from './models.js?v=0.10.0';
import {blendPair,canopyTiers,settling} from './canopy-lod.js?v=0.611.0-dev';

// v0.429 Canopy Court understory: ferns, broadleaf aroids, shrubs, sedge and ginger tufts, plus a buttressed shade
// tree, from the Blender kit Understory.glb (source ../Joelbot/canopy-foliage429/build.py, Understory.blend).
// Placement is computed once by greybox-view.js; this module only batches it. Every unit keeps the kit's own
// Principled material (one shared MeshStandardMaterial, vertex pigment, double-sided). Low planting is merged per
// 24 m cell so frustum culling stays local and never casts shadows. v0.611: each plant settles into the turf
// between 50 and 64 m, and a cell is only skipped once its nearest plant is fully down (it used to blink out as a
// block, with plants as near as 35 m). Hedge screens stand for solid colliders and stay up. Trees are instanced
// and cross-dissolve one at a time (canopy-lod.js). No colliders, no per-frame allocation.
const CELL=24,SETTLE=[50,64],DEPTH=2.8,BAND=[32,44],TREES={Shade:1,Broad:1,Tier:1};
export function canopyUnderstory(live){
  const items=[],fallback=new T.Group();fallback.name='Understory fallback';live.add(fallback);
  const cells=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3();
  let installed=false,tiers=null;const last=new T.Vector3(Infinity,0,0);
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
        for(const k of ['Fern','Aroid','Bush','Tuft','Bloom','Shade','ShadeFar','Broad','BroadFar','Tier','TierFar','Fanleaf','Firebird','Lily']){
          const o=lib.getObjectByName(k);
          if(!o?.isMesh||!o.geometry.attributes.color)return;   // keep the placeholders if the kit is incomplete
          src[k]=o;
        }
        const material=src.Fern.material,low=settling(material,SETTLE,DEPTH),groups=new Map(),trees=new Map();
        for(const it of items){
          q.setFromEuler(e.set(0,it.yaw,0));p.set(it.x,it.y,it.z);s.set(it.sx,it.sy,it.sz);m.compose(p,q,s);
          if(TREES[it.key]){
            if(!trees.has(it.key))trees.set(it.key,[]);
            trees.get(it.key).push({matrix:m.clone()});
            continue;
          }
          const tier=it.src==='hedge'?'hedge':'low',id=tier+':'+Math.floor(it.x/CELL)+','+Math.floor(it.z/CELL);
          if(!groups.has(id))groups.set(id,{tier,near:[]});
          groups.get(id).near.push(src[it.key].geometry.clone().applyMatrix4(m));
        }
        const kit=new T.Group();kit.name='Canopy understory';
        tiers=canopyTiers(kit,BAND);
        const blend=blendPair(material,BAND);
        for(const [key,items] of trees)
          tiers.add({name:'Understory '+key,near:src[key].geometry,far:src[key+'Far'].geometry,material,blend,items,casts:true});
        for(const [id,g] of groups){
          const geo=mergeGeometries(g.near);for(const x of g.near)x.dispose();
          geo.computeBoundingSphere();
          const mesh=new T.Mesh(geo,g.tier==='low'?low:material);mesh.name='Understory '+id;
          mesh.castShadow=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;kit.add(mesh);
          if(g.tier==='low')cells.push({mesh,radius:geo.boundingSphere.radius,
            centre:geo.boundingSphere.center.clone().add(live.position)});
        }
        // The tapered infill between the two plank fans shares the cedar deck height.
        const closing=lib.getObjectByName('Scribe');
        if(closing)kit.add(closing);
        live.add(kit);installed=true;last.set(Infinity,0,0);
        fallback.removeFromParent();
        fallback.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
      },'0.611.0-dev');
    },
    // Skip a low cell only when every plant in it has already settled. Trees keep their own tiers.
    update(eye){
      if(!installed)return;
      tiers.update(eye,live.position);
      if(last.distanceToSquared(eye)<.36)return;
      last.copy(eye);
      for(const c of cells)c.mesh.visible=Math.hypot(c.centre.x-eye.x,c.centre.z-eye.z)-c.radius<SETTLE[1]+1;
    },
    get stats(){const n={};for(const it of items)n[it.key]=(n[it.key]||0)+1;return {items:n,cells:cells.length,installed}}
  };
}
