import {tightStaticFrustum} from './works-occlusion.js?v=0.1731.0-dev';
import {createPalmWallPrefix} from './palm-wall-prefix.js?v=0.1731.0-dev';
import {staticSpatialBatchSliced} from './spatial-batch.js?v=0.1731.0-dev';
import {indexStaticStone,indexStaticStoneBatch} from './exact-static-index.js?v=0.1731.0-dev';
import {loadCliffGarden} from './shared-cliff-garden.js?v=0.1513.0-dev';
import {staffCorner,staffCornerBloom} from './staff-corner-bloom.js?v=0.907.0-staffcorner1';
import {cornerTrail,cornerTrailGeometry} from './palm-corner-trails.js?v=0.917.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// Collect the exact seeded root sites as the cliff is built. Render the old
// planting until all seven modules are ready; keep the original rock buffers,
// including relief cuts, normals, stone mask, transforms and draw ownership.
export function cliffGarden(root,ordinaryPrefix=null){
  const cells=new Map(), batches=[], ranges=[], matrix=new T.Object3D();
  let kit,arch;
  function add(region,name,p,angle,w,h,d){
    if(!cells.has(region))cells.set(region,[]);
    matrix.position.copy(p);matrix.rotation.y=angle;
    matrix.scale.set(w,h,d);matrix.updateMatrix();
    cells.get(region).push([name,matrix.matrix.clone()]);
  }
  function bed(p,r,bloom,region='Spurs',a=p.x*.57+p.z*1.72){
    // The small spur just below the covered teal elbow has less headroom
    // than the other shelves. Root its rosettes on the back of the ledge.
    if(region==='Spurs'&&p.x> -86&&p.x< -83&&p.y>12){
      p=p.clone();p.z-=.24;p.y-=.09;r*=.69;
    }
    const z=Math.sin(p.x*7.74+p.z*4.25);
    const key=bloom?region==='Spurs'&&staffCorner(p)?'StaffBloom':'Bloom':z>.48?'Brake':'Clump';
    add(region,key,p,a,r*(.89+.13*z),r*(.94-.16*z),r*.85);
  }
  function bank(p,normal,r,depth,bloom,h,ledge){
    const region=p.x> -100?'Court':p.y<13?'Lower':'Upper';
    const q=Math.sin(p.x*2.51+p.z*3.2);
    const nook=p.x> -89&&p.x< -82&&p.z> -13;
    const size=Math.min(r*(ledge?1.04:.91),nook ? .54:1.38);
    bed(p,size,bloom,region,normal+.63*q);
    if(h>0){
      const sign=p.z< -12&&p.z> -14&&p.x> -129&&p.x< -121;
      const drop=Math.min(h*(.74+.22*q),p.y-8.45,nook ? .66:sign?1.63:3.65);
      const long=drop>1.68;
      if(drop>.36)add(region,long?'Trail1':'Trail0',p,normal,
        Math.min(size*1.05,1.22),drop/(long?1.7:1.13),Math.min(nook ? .48:1.64,depth+.39));
    }
  }
  function hide(start,end){ranges.push([start/3,end/3])}
  // The nook is cut after authoring, including any triangles that span a
  // step in the relief profile. Record the corresponding new vertex ranges.
  function cut(from){
    const edges=new Map();
    for(const pair of ranges)for(let i=0;i<2;i++)if(pair[i]>=from/3)edges.set(pair[i],n=>pair[i]=n);
    return (before,after)=>edges.get(before/3)?.(after/3);
  }
  function finish(mesh){
    if(ranges.length){batches.push([mesh,ranges.splice(0)]);return true}
    return false;
  }
  function build(name,sites){
    const parts=sites.map(([key,pose])=>kit.getObjectByName(key).geometry.clone().applyMatrix4(pose));
    const geo=mergeGeometries(parts);
    if(!geo)throw Error('Incompatible cliff foliage');
    geo.computeBoundingSphere();
    const m=new T.Mesh(geo,kit.getObjectByName(sites[0][0]).material);
    m.receiveShadow=true;m.name='Crest541 '+name;
    m.userData.plantCount=sites.length;
    return m;
  }
  function pots(){
    if(!kit||!arch)return;
    const leaves=[];
    arch.traverse(m=>{
      if(m.isMesh&&['Garden leaf pigment','Ginger flower pigment'].includes(m.material.name))leaves.push(m);
    });
    if(leaves.length!==2)return;
    // Authored gate-local pot centres. Both inherit the gateway span and
    // orientation; hinges, soil, ceramic rims and lanterns remain original.
    const sites=[-1,1].map((side,i)=>['Vase'+i,new T.Matrix4().makeTranslation(side*5.16,.565,1.48)]);
    const pair=build('Gateway',sites);
    arch.add(pair);
    for(const m of leaves){m.removeFromParent();m.geometry.dispose()}
  }
  function install(){
    loadCliffGarden(model=>{
      for(const name of ['Clump','Brake','Bloom','Trail0','Trail1','Vase0','Vase1']){
        const m=model.getObjectByName(name);
        if(!m?.isMesh||!m.geometry.index||!m.geometry.attributes.color||!m.material.map)return;
      }
      // Build the same plants and rock index masks in bounded event-loop slices.
      // Do not publish any part of the replacement until all regions are ready.
      const trace=globalThis.__assetTrace;
      if(trace)trace.pending++;
      void (async()=>{
        let started=performance.now(),committed=false;
        const foliage=[],indices=[];
        const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'CliffGarden build',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
        const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now()};
        try{
          await yieldSlice();
          for(const [name,sites] of cells){
            const parts=[];
            for(const [key,pose] of sites){
              if(performance.now()-started>=5)await yieldSlice();
              const part=key==='StaffBloom'?staffCornerBloom(model.getObjectByName('Bloom').geometry,pose.elements[12]):
                key.startsWith('Trail')&&cornerTrail(...pose.elements.slice(12,15))?cornerTrailGeometry(model.getObjectByName(key).geometry,pose):
                model.getObjectByName(key).geometry.clone();
              parts.push(part.applyMatrix4(pose));
            }
            if(performance.now()-started>=5)await yieldSlice();
            const geo=mergeGeometries(parts);
            for(const part of parts)part.dispose();
            if(!geo)throw Error('Incompatible cliff foliage');
            geo.computeBoundingSphere();
            const m=new T.Mesh(geo,model.getObjectByName(sites[0][0]).material);
            m.receiveShadow=true;m.name='Crest541 '+name;m.userData.plantCount=sites.length;
            foliage.push(m);
          }
          for(const [mesh,skip] of batches){
            const g=mesh.geometry,segments=[];let from=0,total=0;
            for(const [a,b] of skip){
              if(a<from||a%3||b%3||b>g.attributes.position.count)throw Error('Invalid cliff planting interval');
              if(a>from){segments.push([from,a]);total+=a-from}
              from=b;
            }
            const count=g.attributes.position.count;
            if(count>from){segments.push([from,count]);total+=count-from}
            // Those hidden plants are permanently replaced by the authored
            // models below. Retain their original rock triangles and all
            // attributes in order, without keeping unreachable vertex data.
            const attrs=Object.entries(g.attributes);
            const compact=!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
              !Object.keys(g.morphAttributes).length&&attrs.every(([k,a])=>!a.isInterleavedBufferAttribute&&a.count===count);
            if(compact){
              const replacement=new T.BufferGeometry();
              for(const [name,attr] of attrs){
                const stride=attr.itemSize,out=new attr.array.constructor(total*stride);
                let to=0;
                for(const [a,b] of segments)for(let cursor=a;cursor<b;){
                  if(performance.now()-started>=5)await yieldSlice();
                  const end=Math.min(b,cursor+8192);
                  out.set(attr.array.subarray(cursor*stride,end*stride),to*stride);to+=end-cursor;cursor=end;
                }
                replacement.setAttribute(name,new T.BufferAttribute(out,stride,attr.normalized).setUsage(attr.usage));
              }
              // Preserve original conservative bounds (which also included
              // the retired foliage), rather than changing culling behaviour.
              if(!g.boundingSphere)g.computeBoundingSphere();
              replacement.boundingSphere=g.boundingSphere.clone();
              replacement.boundingBox=g.boundingBox?.clone()??null;
              replacement.name=g.name;replacement.userData={...g.userData};
              indices.push({mesh,g,replacement});
            }else{
              const ids=[];
              for(const [a,b] of segments)for(let cursor=a;cursor<b;){
                if(performance.now()-started>=5)await yieldSlice();
                const end=Math.min(b,cursor+8192);
                while(cursor<end)ids.push(cursor++);
              }
              indices.push({mesh,g,ids});
            }
          }
          // All legacy rock and foliage remain intact until this atomic swap.
          for(const entry of indices){
            const {mesh,g,replacement,ids}=entry;
            const palmWall=mesh.name==='Sandstone · Palm planted cliffs and garden retaining ledges';
            if(replacement){
              mesh.geometry=replacement;g.dispose();
              const count=replacement.attributes.position.count;
              if(palmWall&&count===68442&&typeof ordinaryPrefix==='function')void createPalmWallPrefix(T,ordinaryPrefix).admit(mesh);
              if(palmWall&&count===65892){
                // Palm Court wall behind the raft intake. With no cells this queues
                // the same pack and lets us reuse its box after the geometry swap.
                indexStaticStoneBatch(mesh,null)?.then(()=>{
                  const packed=mesh.geometry;
                  if(mesh.parent===root&&!mesh.castShadow&&packed?.index?.count===65892&&[25518,23503].includes(packed.attributes.position.count))
                    tightStaticFrustum(mesh,true);
                });
              }else if([65892,44982,14988].includes(count))indexStaticStone(mesh);
            }else g.setIndex(ids);
            if(palmWall&&(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)===44982)tightStaticFrustum(mesh);
          }
          root.add(...foliage);
          // The settled opaque cliff plants are stationary. Keep complete
          // source draws as fallbacks, partition only the three measured
          // regions that cross the frustum during ordinary park traversal.
          for(const m of foliage){
            const cell=m.name==="Crest541 Court"&&m.geometry.index?.count===116550?24:
              m.name==="Crest541 Upper"&&m.geometry.index?.count===53520?16:
              m.name==="Crest541 Lower"&&m.geometry.index?.count===25866?16:0;
            if((m.name==='Crest541 Spurs'&&m.geometry.index?.count===24168)||
               (m.name==='Crest541 Lower'&&m.geometry.index?.count===25866))tightStaticFrustum(m);
            if(cell&&!m.castShadow)void staticSpatialBatchSliced(m,cell,"Cliff foliage cells").then(batch=>{
              if(!batch)return;
              for(const o of batch.children)if(o.name==='Crest541 Court cells 11,-1'&&o.geometry.index?.count===26754)tightStaticFrustum(o,true);
            });
          }

          cells.clear();batches.length=0;
          kit=model;committed=true;pots();
        }finally{
          mark();if(trace)trace.pending--;
          if(!committed){for(const m of foliage)m.geometry.dispose();for(const entry of indices)entry.replacement?.dispose()}
        }
      })().catch(error=>{if(trace)trace.failures.push({name:'CliffGarden build',error:String(error).slice(0,120)});console.warn('Keeping cliff placeholders',error)})
    });
    return model=>{arch=model;pots()};
  }
  return {bank,bed,hide,cut,finish,install};
}
