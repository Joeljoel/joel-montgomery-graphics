import {exactStaticTransform} from './exact-static-transform.js?v=0.1222.0-dev';
import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import {staticSpatialBatch,staticSpatialBatchSliced,retireSpatialBatch} from './spatial-batch.js?v=0.1626.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1087.0-gardenatlas';
import {group,bake} from './models.js?v=0.1626.0-dev';
import {terraceCrown,leafCrown} from './terrace-crown.js?v=0.926.0-dev';
import {orchardCrown} from './orchard-crown.js?v=0.1626.0-dev';

// Coordinates stay in park space. Each small set of repeated Blender modules
// is flattened once for culling. Only the old planting goes into backup.
export function plantedBanks(parent){
  const backup=group(parent),cells=new Map(),matrix=new T.Object3D();
  backup.name='Gardens · legacy foliage';
  function add(cell,key,x,y,z,a=0,w=1,h=w,b=w){
    matrix.position.set(x,y,z);matrix.rotation.y=a;matrix.scale.set(w,h,b);matrix.updateMatrix();
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell).push([key,matrix.matrix.clone()]);
  }
  function island(x,y,z,r){
    for(const side of [-1,1])add('Pond','Sedge',x+side*(r+.16),y,z,side*1.52,.95,1.02,.87);
  }
  function border(R,O){
    const water=R.water;
    for(const [i,w] of R.walls.entries()){
      const end=i===3,s=i===2?-1:1,n=[4,1,5,3][i];
      const length=end?w.w:w.d,a=end?0:s*Math.PI*.5;
      const at=t=>[end?w.x-O+t:w.x-O+s*w.w/2,end?w.z+w.d/2:w.z-t*s];
      const cell='Pond';
      for(let k=0;k<n;k++){
        const [x,z]=at(length*((k+.5)/n-.5));
        add(cell,'Bank'+((i+k)%2),x,w.h,z,a,length/n/8,w.thickness/36,1);
      }
      for(const side of [-1,1]){
        if(i===1&&side===1)continue;
        const [x,z]=at(side*length/2);
        add(cell,'Cheek',x,w.h,z,a,1,w.thickness/36,1);
      }
    }
    for(let j=0;j<water.d;j++)for(const side of [-1,1]){
      const v=j*7.31+side*1.7;
      add('Pond',j%3===0?'Rush':j%3===1?'Reed':'Sedge',
        water.x-O+side*(water.w/2-.35+.08*Math.sin(v)),water.surface,
        water.z+water.d/2-j-.5,1.57+.22*Math.cos(v),.91,.97+.27*Math.sin(v),.92);
    }
  }
  function grove(x,y,z){
    for(const [i,[u,v,h]] of [[-1.3,-.7,4.8],[1.5,.4,3.9],[-.1,1.9,5.4]].entries())
      add('Hub pocket',i===1?'ArcPalm':'SunPalm',x+u,y,z+v,[3.2,1.15,-1.5][i],.98,h/5,.98);
    for(let k=0;k<14;k++){
      const a=k*2.4,r=1+2.3*((k*5)%7)/6;
      add('Hub pocket',k%4===0?'Torch':'Flax',x+r*Math.cos(a),y+.027,z+r*Math.sin(a),a,.88+.18*Math.cos(a*3));
    }
  }
  // Only take the leaves from the local bake. The original planter shell,
  // bench, shop, collision and camera masks keep their existing owner.
  function planter(g,start,site,u,v,palm){
    g.updateMatrix();
    for(const obj of g.children.slice(start)){
      obj.applyMatrix4(g.matrix);backup.add(obj);
    }
    const p=new T.Vector3(u,1.1,v).applyMatrix4(g.matrix);
    const cell='Market',a=site.yaw+u;
    if(palm)add(cell,u<0?'ArcPalm':'SunPalm',p.x,p.y,p.z,a,1,site.kind==='shade'? .98:1.38,1);
    const s=palm?1.22:.79;
    add(cell,u<0?'Coral':'Honey',p.x,p.y,p.z,a,s,1.11,s);
  }
  function ridge(cell,k,x,z,h,north=false){
    const a=k*2.4,c=Math.cos(a),s=Math.sin(a);
    add(cell,'Distant',x-(north?6:35),h*(north ? .56:.36),z-(north?17:12),a,north?21:24,north?20:23+6*c,north?19:28);
    add(cell,'Shelf',x,h-.68,z+(north?1:0),a,north?9.3:6.9,1.96,north?9:6.9);
    for(const side of [0,1]){
      const X=x+(north?(side?-4:4):side?9.05:c*3),Y=north?h*(side ? .84:1):h*(side ? .69+.14*s:1),Z=z+(north?(side?9:2):side?4*c:s*3);
      const r=north?1.17:(side?2.6+.77*c:3.45+c)/3.16;
      add(cell,'Crown'+((k+side)%2),X,Y+(side ? .60:.36),Z,a+side*1.15,r);
      if(side&&k%3!==2)add(cell,'Drape',X+(north?0:2.35),Y+.6,Z+(north?2.18:0),north?0:1.45,1.16);
    }
    if(!north&&[2,4,5,7,10,11].includes(k)){
      add(cell,'SkyPalm',x+4,h-.84,z-2,a,1.19,(5.75+c*1.55)/5.7,1.19);
      if(k===4||k===7)add(cell,'SkyPalm',x+1,h-.55,z+2,a+1,1.08,.74,1.08);
    }
  }
  function orchard(parent,start,x,y,z,size,a){
    // This is the non-forest shoulder south of z=5. Keep seed consumption
    // and the original root list used to place the surrounding small beds.
    backup.add(...parent.children.slice(start));
    if(size)add('Market','Orchard',x,y,z,a,size);
    else add('Market','SkyPalm',x,y,z,a,.94,1.06,.94);
  }
  function shrub(parent,x,y,z,w,h,d){
    backup.add(parent.children[parent.children.length-1]);
    add('Market','Understory',x,y,z,x*.71+z,w,h,d);
  }
  function meadow(x,y,z,r,bloom){
    if(y>12&&y<12.2&&z>15&&x>-123&&x< -113)
      r=Math.min(r,.38+.57*Math.max(0,Math.abs(x+118)-3.3));
    add('Staff meadow',bloom?'Spice':'Spear',x,y-.09,z,x*.45+z*.93,r*.84,r*.71,r*.74);
  }
  function datePalm(){
    add('Staff meadow','ArcPalm',-120,12,-4.6,-2.94,1.13,1.01,1.13);
  }
  // Two shaded beds beside the Sun Wheel, one shared culling cell and draw.
  function wheelBed(key,x,y,z,a,w,h,b){add('Wheel beds',key,x,y,z,a,w,h,b)}
  const extra=[];
  function retire(m){extra.push(m)}
  function install(){
    const previous=bake(backup);
    previous.castShadow=false;
    const oldCells=staticSpatialBatch(previous,32);
    parkAsset('Gardens',kit=>{
      const units=new Map(),next=new T.Group();
      next.name='Garden539';
      for(const sites of cells.values())for(const [key] of sites){
        if(units.has(key))continue;
        const o=kit.getObjectByName(key);
        if(!o?.isMesh||!o.geometry.index||!o.geometry.attributes.color||!o.material.map||!o.material.isMeshStandardMaterial)return;
        units.set(key,o);
      }
      // Same diffuse path as the adjacent Forest kit. One texture and
      // shader for the entire nursery, including the two-sided leaf tips.
      // The current park may no longer place Sedge. Use a validated, actually
      // requested module; all modules share the same authored diffuse atlas.
      const first=units.values().next().value;
      if(!first)return;
      const atlas=first.material.map;
      if([...units.values()].some(o=>o.material.map!==atlas))return;
      const matte=new T.MeshLambertMaterial({name:'Gardens | matte',vertexColors:true,
        map:atlas,side:T.DoubleSide});
      // Keep the existing garden visible while flattening the same authored
      // modules and assembling their exact culling cells in short slices.
      const trace=globalThis.__assetTrace;
      if(trace)trace.pending++;
      void (async()=>{
        let started=performance.now(),committed=false;
        const spatial=[];
        let orchard;
        const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Gardens build',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
        const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now()};
        try{
          await yieldSlice();
          for(const [name,sites] of cells){
            const parts=[];
            for(const [key,pose] of sites){
              if(performance.now()-started>=5)await yieldSlice();
              const source=units.get(key).geometry;
              const unit=key==='Orchard'?(orchard??=orchardCrown(source)):source;
              parts.push(exactStaticTransform(key==='Crown1'&&terraceCrown(pose)?leafCrown(unit):unit.clone(),pose));
            }
            if(performance.now()-started>=5)await yieldSlice();
            const geo=mergeGeometries(parts);
            for(const part of parts)part.dispose();
            if(!geo)return;
            geo.computeBoundingSphere();
            const batch=new T.Mesh(geo,matte);
            batch.name='Garden539 '+name;batch.receiveShadow=true;batch.castShadow=name==='Wheel beds';
            next.add(batch);
          }
          next.visible=false;parent.add(next);
          for(const m of [...next.children]){
            if(performance.now()-started>=5)await yieldSlice();
            mark();
            const batch=await staticSpatialBatchSliced(m,32,'Garden foliage partition');
            started=performance.now();
            if(batch)spatial.push(batch);
          }
          // Commit all clusters together. There is never a bare intermediate
          // bank or duplicate foliage draw while assets are being installed.
          retireSpatialBatch(oldCells);backup.removeFromParent();previous.geometry.dispose();previous.material.dispose();
          for(const m of extra){m.removeFromParent();m.geometry.dispose()}
          stationaryRoot(next);next.visible=true;committed=true;
          // The retained nursery still owns the detached backup after disposal.
          previous.removeFromParent();
        }finally{
          mark();if(trace)trace.pending--;
          if(!committed){for(const root of spatial)retireSpatialBatch(root);next.removeFromParent();for(const m of next.children)if(m.isMesh)m.geometry.dispose();matte.dispose()}
        }
      })().catch(error=>{if(trace)trace.failures.push({name:'Gardens build',error:String(error).slice(0,120)});console.warn('Keeping garden placeholders',error)})
    },'0.539.0-dev');
  }
  return {backup,retire,wheelBed,orchard,shrub,meadow,datePalm,grove,planter,ridge,border,island,install};
}
