import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1087.0-gardenatlas';
import {bake} from './models.js?v=0.1731.0-dev';
import {blendPair,canopyTiers} from './canopy-lod.js?v=0.1731.0-dev';
import {entryLip,lipLeaves} from './entry-crest.js?v=0.929.0-dev';
import {forestCrown} from './forest-crown.js?v=0.1731.0-dev';

// These anchors belong to the existing seeded planting. Keep its spacing and
// random consumption even when a site gets a more detailed mesh.
const sites=[
  [57.47,-120.63,'Palm'],[60.07,-123.11,'Palm'],[55.96,-125.92,'Flame'],
  [131.60,-127.61,'Palm'],[87,-34,'Flame'],[99.93,-41.45,'Flame'],[72.47,-116.83,'Flame'],
  [98.03,-27.4,'Rain'],[64.33,-110.46,'Rain'],
  [75,-36,'Palm'],[77.32,-40.73,'Palm'],[78.37,-46.84,'Palm'],
  [94.25,-24.56,'Palm'],[91,-23,'Palm']
];

export function canopyGrove(live,dec,shade){
  const forest=forestSites(live,shade);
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
    forest,
    tree(start,x,y,z,palm,s,a){
      const site=sites.find(([u,v])=>Math.hypot(x-u,z-v)<.04);
      if(!site)return forest.tree(dec,start,x,y,z,palm,s,a);
      if(!!palm!==(site[2]==='Palm'))return;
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
      forest.install();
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

// Matte folded foliage. Only the leaf quarter of the shared atlas transmits
// sunlight. The trunk, petioles and wood grain stay opaque.
function leafLight(material){
  material.customProgramCacheKey=()=>'canopy-forest-406';
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        float through=max(0.,-dot(normal,directionalLights[0].direction));
        outgoingLight+=diffuseColor.rgb*vec3(.45,.32,.085)*through*(1.-step(.5,vMapUv.x));
      #endif
      #include <opaque_fragment>`);
  };
}

// Keep the existing procedural objects at their exact anchors until the
// entire kit validates. This also keeps the original planting RNG intact.
function forestSites(live,shade){
  const backups=new Map(),sets=new Map(),pose=new T.Object3D(),lips=[];
  function stage(parent,start,key,x,y,z,yaw,s,h,d,district,casts){
    const bucket=district+(casts?' trees':' crowns');
    if(!backups.has(bucket)){
      const g=new T.Group();g.name='Forest fallback '+bucket;
      backups.set(bucket,g);live.add(g);
    }
    backups.get(bucket).add(...parent.children.slice(start));
    // Separate the distant Palm River sites from the Canopy Court bounds. The far tier splits itself east and west.
    const id=district==='Palm'?key+' Palm':key+(casts?'':' rim');
    if(!sets.has(id))sets.set(id,{key,casts,items:[]});
    pose.position.set(x,y,z);pose.rotation.y=yaw;pose.scale.set(s,h,d);pose.updateMatrix();
    const hue=Math.sin(x*.58+z*1.79),tone=Math.cos(z*.35-x*.71);
    const color=new T.Color(1+.16*hue,.98+.09*tone,.96-.115*hue);
    sets.get(id).items.push({matrix:pose.matrix.clone(),color});
  }
  function tree(parent,start,x,y,z,palm,s,a,shelf=false){
    // Keep the separate pier pilot and the unrelated Works/market backdrop.
    if(z>5||(x===90.5&&z===-30.5))return;
    const zone=shelf?'shelf':x>=180?'lagoon':z< -110?'north':x<80?'west':z> -48?'south':'island';
    const f=Math.sin(x*4.12+z*1.17);
    const key=palm?(f>.06?'Fan':'Plume'):(f>-.16?'Fig':'Spire');
    const w=s*(.94+.065*Math.cos(z*.63-x));
    stage(parent,start,key,x,y,z,-a,w,s*(.97+.028*f),w*(.98-.09*f),zone,true);
  }
  function crest(parent,start,zone,x,y,z,yaw,w,h,d){
    // These crowns formerly cast nothing. Model the broad silhouette, not
    // every skirt or leaf. Main park forest and shade trees keep their LOD.
    if(shade&&h>=.85&&w>=.95&&zone!=='bluffs'){
      shade.lobe(x,y+1.05*h,z,1.13*w,1.04*h,1.05*d,'Canopy rim trees',yaw);
      shade.lobe(x+.5*w*Math.cos(yaw),y+1.62*h,z+.5*d*Math.sin(yaw),.69*w,.61*h,.64*d,'Canopy rim trees',yaw);
    }
    // Open up the lip at irregular intervals with a visible forked trunk.
    // These lower, wind-pruned crowns stay on the old skyline anchors.
    if(zone!=='bluffs'&&h>1&&Math.sin(x*.62+z*.41)>.48){
      stage(parent,start,'Fig',x,y+.37,z,yaw,w*.85,h*.51,d*.85,zone,false);
    }else stage(parent,start,'Crest',x,y,z,yaw,w,h,d,zone,false);
  }
  // Leaves over the bare planted slabs beside the entry. The slab itself stays in the bluff.
  function lip(slab){
    const {x,y,z}=slab.position;
    if(!entryLip(x,z))return;
    const hue=Math.sin(x*.58+z*1.79),tone=Math.cos(z*.35-x*.71);
    lips.push({matrix:new T.Matrix4().makeRotationFromQuaternion(slab.quaternion).setPosition(x,y,z),color:new T.Color(1+.12*hue,1+.06*tone,1-.08*hue)});
  }
  // Each tree cross-dissolves on its own distance (canopy-lod.js). The shadow
  // caster stays outside the view cone, and stable sets upload nothing.
  const BAND=[30,40];
  let tiers=null;
  function update(eye){tiers?.update(eye,live.position)}
  function install(){
    for(const [id,root] of backups){
      const old=bake(root);old.castShadow=id.endsWith(' trees');
    }
    parkAsset('Forest',library=>{
      const kit=new T.Group();kit.name='Canopy forest';
      let matte;
      const ready=[];
      for(const [id,row] of sets){
        const pair={};
        for(const tier of ['close','far']){
          const src=library.getObjectByName(row.key+(tier==='far'?'Far':''));
          if(!src?.isMesh||!src.material.map||!src.geometry.attributes.color||!src.geometry.attributes.uv)return;
          if(!matte){
            matte=new T.MeshLambertMaterial({name:'Forest foliage',vertexColors:true,map:src.material.map,side:T.DoubleSide});
            leafLight(matte);
          }
          pair[tier]=tier==='close'?forestCrown(src.geometry,row.key):src.geometry;
        }
        ready.push({name:'Forest '+id,near:pair.close,far:pair.far,items:row.items,casts:row.casts});
      }
      const next=canopyTiers(kit,BAND),blend=blendPair(matte,BAND);
      for(const row of ready)next.add({...row,material:matte,blend});
      if(lips.length)next.add({name:'Forest entry lip',near:lipLeaves(),far:lipLeaves(true),items:lips,casts:false,material:matte,blend});
      stationaryRoot(kit);live.add(kit);tiers=next;
      for(const root of backups.values()){
        root.removeFromParent();
        for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose()}
      }
      backups.clear();
    },'0.406.0-dev');
  }
  function palmSite(backup,key,x,y,z,yaw,w,h){
    stage(backup,0,key,x,y,z,yaw,w,h,w,'Palm',true);
  }
  return {tree,crest,lip,install,update,palmSite};
}
