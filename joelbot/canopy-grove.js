import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {bake} from './models.js?v=0.10.0';

// These anchors belong to the existing seeded planting. Keep its spacing and
// random consumption even when a site gets a more detailed mesh.
const sites=[
  [57.47,-120.63,'Palm'],[60.07,-123.11,'Palm'],[55.96,-125.92,'Flame'],
  [131.60,-127.61,'Palm'],[87,-34,'Flame'],[99.93,-41.45,'Flame'],[72.47,-116.83,'Flame'],
  [98.03,-27.4,'Rain'],[64.33,-110.46,'Rain'],
  [75,-36,'Palm'],[77.32,-40.73,'Palm'],[78.37,-46.84,'Palm'],
  [94.25,-24.56,'Palm'],[91,-23,'Palm']
];

export function canopyGrove(live,dec){
  const batches=new Map(),rain=[],cells=new Map(),matrix=new T.Object3D();
  function replace(start,key,x,y,z,a,s,h=s,d=s){
    if(start===dec.children.length)return;
    const district=z>-70?'pier':x<100?'walk':'ridge';
    const cell=(key==='Rain'?'Rain':'Grove')+district;
    if(!cells.has(cell)){
      const fallback=new T.Group();fallback.name=cell+' fallback';
      cells.set(cell,fallback);live.add(fallback);
    }
    cells.get(cell).add(...dec.children.slice(start));
    matrix.position.set(x,y,z);matrix.rotation.y=a;matrix.scale.set(s,h,d);matrix.updateMatrix();
    if(key==='Rain'){rain.push(matrix.matrix.clone());return}
    const id=key+' '+district;
    if(!batches.has(id))batches.set(id,{key,poses:[]});
    batches.get(id).poses.push(matrix.matrix.clone());
  }
  function remove(prefix){
    for(const [id,root] of cells){
      if(!id.startsWith(prefix))continue;
      root.removeFromParent();
      for(const o of root.children){o.geometry.dispose();o.material.dispose()}
      cells.delete(id);
    }
  }
  return {
    tree(start,x,y,z,palm,s,a){
      const site=sites.find(([u,v])=>Math.hypot(x-u,z-v)<.04);
      if(!site||!!palm!==(site[2]==='Palm'))return;
      replace(start,site[2],x,y,z,-a,s*(palm?.94:.97),s*(palm?.98:1));
    },
    bed(start,x,y,z,s){
      if(z< -119&&((x>=53&&x<=61)||(x>130&&x<132))){
        replace(start,x<56?'Brake':'Ginger',x,y,z,x-z,s);
        return;
      }
      if(!((x>=74&&x<80&&z>=-51&&z<=-36)||(x>=86&&x<=96&&z>=-34&&z<=-21)))return;
      const flower=(x===87||x===90&&z>-25||x===75||z< -42&&z> -45);
      replace(start,flower?'Ginger':'Brake',x,y,z,x*.73+z,s*1.16);
    },
    rock(start,h,x){
      // Keep the screens' long axes and actual ground contact. Opposite
      // sides of the same outcrop deliberately have different cut faces.
      replace(start,'Shelf',x,h.ground-.18,h.z,h.d>h.w?Math.PI/2:x>120?Math.PI:0,
        Math.max(h.w,h.d)/8,h.h-h.ground>2.5?1.04:.97,1.06);
    },
    extendRain(tree){
      // Share the original tree's geometry, bark, and transmitted leaf shader.
      // Individual roots allow separate frustum culling across the river.
      for(const pose of rain){
        const copy=tree.clone();
        copy.name='Grove Rain';
        pose.decompose(copy.position,copy.quaternion,copy.scale);
        live.add(copy);
      }
      remove('Rain');
    },
    install(){
      for(const root of cells.values())bake(root);
      parkAsset('Grove',library=>{
        const units=new T.Group();units.name='Grove kit';
        for(const [name,{key,poses}] of batches){
          const src=library.getObjectByName(key);
          if(!src?.isMesh||!src.material.map||!src.geometry.attributes.color)return;
          const set=new T.InstancedMesh(src.geometry,src.material,poses.length);
          set.name='Grove '+name;
          set.castShadow=set.receiveShadow=true;
          poses.forEach((m,i)=>set.setMatrixAt(i,m));
          set.computeBoundingSphere();units.add(set);
        }
        live.add(units);remove('Grove');
      },'0.387.0-dev');
    }
  };
}
