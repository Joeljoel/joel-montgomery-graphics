import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {bake} from './models.js?v=0.10.0';

// v0.429 Canopy Court understory: ferns, broadleaf aroids, shrubs, sedge and ginger tufts, plus a buttressed shade
// tree, from the Blender kit Understory.glb (source ../Joelbot/canopy-foliage429/build.py, Understory.blend).
// Placement is computed once by greybox-view.js; this module only batches it. Every unit keeps the kit's own
// Principled material (one shared MeshStandardMaterial, vertex pigment, double-sided). Static geometry is merged
// per 36 m cell and tier so frustum culling stays local: low planting never casts shadows and is hidden beyond
// ~60 m; shade trees cast and swap to the reduced crown beyond ~46 m. No colliders, no per-frame allocation.
const CELL=36,LOW_FAR=60,TREE_NEAR=46;
export function canopyUnderstory(live){
  const items=[],fallback=new T.Group();fallback.name='Understory fallback';live.add(fallback);
  const cells=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3();
  let installed=false,far=null;const last=new T.Vector3(Infinity,0,0);
  return {
    items,
    // key: Fern Aroid Bush Tuft Bloom Shade. sy: vertical scale (defaults to s).
    // src: 'pocket' (new planting), 'hedge' (screen dressing) or 'lump' (an old procedural bed anchor).
    add(key,x,y,z,yaw,sc,sy=sc,sx=sc,src='pocket'){const it={key,x,y,z,yaw,sx,sy,sz:sc,src};items.push(it);return it},
    // Placeholder parts that stay on screen until the kit is in, then go away (same pattern as the Grove kit).
    hold(parent,start){if(parent.children.length>start)fallback.add(...parent.children.slice(start))},
    install(){
      if(fallback.children.length)bake(fallback);
      if(!items.length)return;
      parkAsset('Understory',lib=>{
        const src={};
        for(const k of ['Fern','Aroid','Bush','Tuft','Bloom','Shade','ShadeFar']){
          const o=lib.getObjectByName(k);
          if(!o?.isMesh||!o.geometry.attributes.color)return;   // keep the placeholders if the kit is incomplete
          src[k]=o;
        }
        const material=src.Fern.material,groups=new Map();
        for(const it of items){
          const tier=it.key==='Shade'?'tree':'low';
          const id=tier+':'+Math.floor(it.x/CELL)+','+Math.floor(it.z/CELL);
          if(!groups.has(id))groups.set(id,{tier,near:[],far:[]});
          q.setFromEuler(e.set(0,it.yaw,0));p.set(it.x,it.y,it.z);s.set(it.sx,it.sy,it.sz);m.compose(p,q,s);
          const g=groups.get(id);
          g.near.push(src[it.key].geometry.clone().applyMatrix4(m));
          if(tier==='tree')g.far.push(m.clone());
        }
        const kit=new T.Group();kit.name='Canopy understory';
        // Every distant crown is one instance of a single InstancedMesh (one draw, one shadow draw), refilled only
        // when a cell changes tier.
        const nTrees=items.filter(it=>it.key==='Shade').length;
        far=new T.InstancedMesh(src.ShadeFar.geometry,material,Math.max(1,nTrees));
        far.name='Understory trees far';far.castShadow=far.receiveShadow=true;far.count=0;kit.add(far);
        for(const [id,g] of groups){
          const make=(list,name,cast)=>{
            const geo=mergeGeometries(list);for(const x of list)x.dispose();
            geo.computeBoundingSphere();
            const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true;
            mesh.matrixAutoUpdate=false;kit.add(mesh);return mesh;
          };
          const cell={tier:g.tier,near:make(g.near,'Understory '+id,g.tier==='tree'),poses:g.far,state:null};
          cell.centre=cell.near.geometry.boundingSphere.center.clone().add(live.position);
          if(g.tier==='tree')cell.near.visible=false;
          cells.push(cell);
        }
        live.add(kit);installed=true;last.set(Infinity,0,0);
        fallback.removeFromParent();
        fallback.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
      },'0.429.0-dev');
    },
    // Distance tiers per cell, with hysteresis; only touches visibility flags when the eye has moved.
    update(eye){
      if(!installed||last.distanceToSquared(eye)<1)return;
      last.copy(eye);let refill=false;
      for(const c of cells){
        const d=c.centre.distanceTo(eye);
        if(c.tier==='low'){
          const show=d<(c.state?LOW_FAR+6:LOW_FAR);
          if(show!==c.state){c.state=show;c.near.visible=show}
        }else{
          const near=d<(c.state?TREE_NEAR+6:TREE_NEAR);
          if(near!==c.state){c.state=near;c.near.visible=near;refill=true}
        }
      }
      if(!refill)return;
      let n=0;
      for(const c of cells)if(c.tier==='tree'&&!c.state)for(const pose of c.poses)far.setMatrixAt(n++,pose);
      far.count=n;far.visible=n>0;far.instanceMatrix.needsUpdate=true;far.computeBoundingSphere();
    },
    get stats(){const n={};for(const it of items)n[it.key]=(n[it.key]||0)+1;return {items:n,cells:cells.length,installed}}
  };
}
