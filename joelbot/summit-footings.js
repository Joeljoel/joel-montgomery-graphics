import {tightStaticFrustum} from './works-occlusion.js?v=0.1630.0-dev';
import {compactSettledTerrain} from './exact-static-index.js?v=0.1630.0-dev';
import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import {summitBases} from './park-approach-finishes.js?v=0.1630.0-dev';
import {cradleBounds,makeBlockedRay} from './cradle-bounds.js?v=0.1630.0-dev';
import {tuckGapEnd} from './wheel-east-rock.js?v=0.1513.0-dev';
import {carveEastPipe} from './east-pipe-rock.js?v=0.919.0-dev';
import {carveEastWall} from './east-wall-rock.js?v=0.924.0-dev';
import {openOutletRock,outletFaces} from './gap-outlet-collar.js?v=0.1517.0-dev';
import {staticSpatialBatchSliced,retireSpatialBatch,staticInstanceBatch} from './spatial-batch.js?v=0.1630.0-dev';
import {sceneryShadows} from './scenery-shadows.js?v=0.1630.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1630.0-dev';

import {pondWork,quarryNormals} from './pond-entrance.js?v=0.1630.0-dev';
import {mergeGeometries,mergeAttributes} from './vendor/BufferGeometryUtils.js';

// In the bracket frame Y points into the slide and Z follows the flume.
// Collect only triangles crossing the shoe footprint, once at load time.
// Reprofile the Blender shell at each vertex, leaving the pivot fixed.
async function cradle(source,hull,pose,frame,width,points,blocks,work,standard){
  const toLocal=pose.clone().invert().multiply(frame.matrixWorld.clone().invert()).multiply(hull.matrixWorld);
  const {index,attributes:{position:vertices}}=hull.geometry;
  const faces=[];
  // The same certified source triangle blocks that serve the vertical
  // support ray also bound the shoe footprint in its local frame.
  // Keep original face order and exact Three vertex transformation.
  const count=index?.count??vertices.count,mt=toLocal.elements;
  const affine=blocks?.length&&mt.every(v=>Number.isFinite(v)&&Math.abs(v)<10000)&&mt[3]===0&&mt[7]===0&&mt[11]===0&&mt[15]===1&&
    blocks.every(q=>[q.x0,q.y0,q.z0,q.x1,q.y1,q.z1].every(v=>Number.isFinite(v)&&Math.abs(v)<10000));
  const touched=affine?new Uint8Array(vertices.count):null;
  const transform=k=>{
    if(touched&&!touched[k]){touched[k]=1;(points[k]??=new T.Vector3()).fromBufferAttribute(vertices,k).applyMatrix4(toLocal)}
    return points[k];
  };
  if(!affine)for(let i=0;i<vertices.count;i++){
    if(i%512===0&&work.needed())await work();
    (points[i]??=new T.Vector3()).fromBufferAttribute(vertices,i).applyMatrix4(toLocal);
  }
  const scan=(first,end)=>{
    for(let i=first;i<end;i+=3){
      const a=transform(index?index.getX(i):i),b=transform(index?index.getX(i+1):i+1),c=transform(index?index.getX(i+2):i+2);
      if(Math.max(a.x,b.x,c.x)<-1.8||Math.min(a.x,b.x,c.x)>1.8||
         Math.max(a.z,b.z,c.z)<-.5||Math.min(a.z,b.z,c.z)>.5)continue;
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
      if(Math.abs(det)>1e-9)faces.push({a,b,c,bx,bz,cx,cz,det});
    }
  };
  if(affine){
    const bound=new T.Box3();
    let checked=0;
    for(const block of blocks){
      if(checked++%8===0&&work.needed())await work();
      bound.min.set(block.x0,block.y0,block.z0);bound.max.set(block.x1,block.y1,block.z1);
      bound.applyMatrix4(toLocal).expandByScalar(.0001);
      if(bound.max.x< -1.8||bound.min.x>1.8||bound.max.z< -.5||bound.min.z>.5)continue;
      scan(block.first,block.end);
    }
  }else for(let i=0;i<count;i+=768){
    if(work.needed())await work();
    scan(i,Math.min(i+768,count));
  }
  // All samples are evaluated against the exact original triangles. Bin the
  // footprint first, in original face order, to avoid re-testing unrelated
  // triangles at every saddle vertex and triangle centre.
  const tile=.25,faceTiles=new Map(),key=(x,z)=>x*65536+z;
  for(let i=0;i<faces.length;i++){
    if(i%128===0&&work.needed())await work();
    const f=faces[i];
    const {a,b,c}=f,minX=Math.min(a.x,b.x,c.x),maxX=Math.max(a.x,b.x,c.x),minZ=Math.min(a.z,b.z,c.z),maxZ=Math.max(a.z,b.z,c.z);
    // The solver accepts slightly negative barycentric weights. Expand the
    // AABB beyond that exact tolerance before any bin rejection.
    const pad=.0001*(1+maxX-minX+maxZ-minZ);
    for(let x=Math.floor((minX-pad)/tile);x<=Math.floor((maxX+pad)/tile);x++)
      for(let z=Math.floor((minZ-pad)/tile);z<=Math.floor((maxZ+pad)/tile);z++){
        const id=key(x,z);let bin=faceTiles.get(id);if(!bin){bin=[];faceTiles.set(id,bin)}bin.push(f);
      }
  }
  function surface(x,z){
    let y=Infinity;
    const nearby=faceTiles.get(key(Math.floor(x/tile),Math.floor(z/tile)));
    if(!nearby)return y;
    for(const {a,b,c,bx,bz,cx,cz,det} of nearby){
      const r=((x-a.x)*cz-(z-a.z)*cx)/det,t=((z-a.z)*bx-(x-a.x)*bz)/det;
      if(r<-.00001||t<-.00001||r+t>1.00001)continue;
      const h=a.y+r*(b.y-a.y)+t*(c.y-a.y);
      if(h>-.58)y=Math.min(y,h);
    }
    return y;
  }
  // Private position/normal only. The final sector merge copies the
  // immutable index and colour streams in the original attribute order.
  const geo=standard?new T.BufferGeometry():source.clone();
  if(standard){
    geo.setIndex(source.index);
    geo.setAttribute('position',source.attributes.position.clone());
    geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(3*1176),3));
    geo.setAttribute('color',source.attributes.color);
  }
  const v=geo.attributes.position;
  let missed=0,min=Infinity,max=-Infinity;
  for(let i=0;i<v.count;i++){
    if(i%128===0&&work.needed())await work();
    const u=v.getX(i),x=u*width,z=v.getZ(i);
    let y=surface(x,z);
    if(!Number.isFinite(y)){missed++;y=0}
    const skin=.94*Math.max(0,Math.abs(u)-.97)**2,depth=v.getY(i)-skin;
    const weight=Math.abs(u)>1?1:T.MathUtils.smoothstep(depth,-.39,-.15);
    const yy=depth+weight*(y-.014);
    v.setXYZ(i,x,yy,z);
    min=Math.min(min,y-yy);max=Math.max(max,y);
  }
  // Check the skin spans as well as vertices against the real underside.
  const ids=geo.index,center=new T.Vector3(),pt=new T.Vector3();
  for(let i=0;i<(ids?.count??v.count);i+=3){
    if(i%384===0&&work.needed())await work();
    center.set(0,0,0);
    for(let j=0;j<3;j++)center.add(pt.fromBufferAttribute(v,ids?ids.getX(i+j):i+j));
    center.multiplyScalar(1/3);
    min=Math.min(min,surface(center.x,center.z)-center.y);
  }
  // Seat the closest part just outside the shell, including curved spans.
  const adjust=Math.min(.012,min-.003);
  if(work.needed())await work();
  // Only the merged sector uses bounds. Translate positions exactly as
  // r160 does, skipping normals that are about to be overwritten.
  if(standard){
    v.applyMatrix4(new T.Matrix4().makeTranslation(0,-adjust,0));
    await quarryNormals(geo,work);
  }else{
    geo.translate(0,-adjust,0);
    geo.computeVertexNormals();
  }
  min-=adjust;
  if(work.needed())await work();
  geo.applyMatrix4(pose);
  return {geo,missed,min,max};
}

// Each fitted clone has the same GLB topology. Write the same offset
// indices directly, without growing a JS array and scanning it for width.
// Keep the general merge for any future nonstandard or larger kit.
async function mergeSaddles(group,work,standard){
  const geos=group.map(s=>s.fit.geo),first=geos[0];
  const stride=first.attributes.position.count,ix=first.index;
  if(!standard||stride*geos.length>65535)return mergeGeometries(geos);
  const merged=new T.BufferGeometry(),indices=new T.Uint16BufferAttribute(ix.count*geos.length,1);
  let at=0,offset=0;
  for(const g of geos){
    if(work.needed())await work();
    for(let i=0;i<ix.count;i++)indices.array[at++]=g.index.getX(i)+offset;
    offset+=stride;
  }
  merged.setIndex(indices);
  for(const name of Object.keys(first.attributes)){
    if(work.needed())await work();
    merged.setAttribute(name,mergeAttributes(geos.map(g=>g.attributes[name])));
  }
  return merged;
}

// Keep original columns until the kit has loaded and we have measured
// the underside of the real slide. In particular the bowl is not level.
export function dressSummit(live,frame,runs,d,targets,seatWest,bankPanel){
  parkAsset('SummitKit',asset=>{
    const nodes=Object.fromEntries(asset.children.map(n=>[n.name,n]));
    const {Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth}=nodes;
    if(![Ledge,Cascades,Column,Socket,Pivot,Saddle,Plinth].every(o=>o?.isMesh))return;
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
    const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.38});
    for(const mesh of [Ledge,Cascades]){
      mesh.material=stone;stone.side=T.DoubleSide;mesh.receiveShadow=true;mesh.castShadow=false;
      if(mesh===Ledge)stoneSkin(mesh,ROCK.natural,'Wave Pool west abutment and submerged SummitKit ledges',undefined,.91);
      live.add(mesh);
    }
    // Whole visible Ledge replacement only. Hardware, plants, ancient
    // fallback and the photographed under-bridge anchor aren't owned here.
    parkAsset('WavePoolStrata',kit=>{
      const names=['Wave_Wall','Gap_Bank'];
      const shapes=names.map(n=>kit.getObjectByName(n));
      if(shapes.some(o=>!o?.isMesh||!o.geometry.attributes.color))return;
      if(shapes[1].userData.returnCut!=='palm-585'||shapes[1].geometry.index?.count!==35130)return;
      kit.updateMatrixWorld(true);
      const geo=mergeGeometries(shapes.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld)));
      if(!geo||geo.attributes.position.count<1800)return;
      // gap-banks.js now owns the whole far bank. Fold the old short bank panel away inside the
      // bank, keeping its index span for the WestOutcrop checks below.
      const p=geo.attributes.position;
      for(let i=shapes[0].geometry.attributes.position.count;i<p.count;i++)p.setXYZ(i,-11,4,-68);
      const m=new T.Mesh(geo,stone);
      m.name='Wave Pool and gap · remodelled bedrock';m.receiveShadow=true;m.castShadow=false;
      // The retired bank is a zero-area span. Its thousands of coincident
      // vertices made the wear-normal bucket quadratic. Exclude only if
      // every triangle of the two original spans is isolated and no visible
      // wave-wall vertex shares that quantized point. Otherwise use full smoothing.
      const firstBank=shapes[0].geometry.attributes.position.count,ix=geo.index?.array;
      const waveCount=shapes[0].geometry.index?.count,bankCount=shapes[1].geometry.index?.count;
      let isolated=!!ix&&ix.length===waveCount+bankCount&&firstBank>0&&firstBank<p.count;
      if(isolated)for(let i=0;i<ix.length;i++)if(i<waveCount?(ix[i]>=firstBank):(ix[i]<firstBank)){isolated=false;break}
      if(isolated)for(let i=0;i<firstBank;i++)if(Math.round(p.getX(i)*512)===-5632&&Math.round(p.getY(i)*512)===2048&&Math.round(p.getZ(i)*512)===-34816){isolated=false;break}
      stoneSkin(m,ROCK.natural,'Wave Pool and sunken bank · Blender bedrock remodel',undefined,.32,true,isolated?firstBank:undefined);
      live.add(m);
      // Ledge was given its own geometry in stoneSkin. The old bank
      // panel is a dedicated plane. Neither is ever restored after this swap.
      Ledge.visible=false;Ledge.removeFromParent();Ledge.geometry.dispose();
      bankPanel.visible=false;bankPanel.removeFromParent();
      bankPanel.traverse(o=>{if(o.isMesh)o.geometry.dispose()});bankPanel.clear();
      // Re-seat just the two trailing plant clusters on the cut bank.
      // Remove the old height-dependent overhang, retaining leaf shapes.
      const leaves=Cascades.geometry.attributes.position;
      for(let i=0;i<leaves.count;i++){
        const x=leaves.getX(i),y=leaves.getY(i);
        if(x< -6&&leaves.getZ(i)< -61){
          // Leave the camera channel around the outlet clear.
          leaves.setX(i,x+(x< -11?2.36:-.54));
          const jut=.25+3.44*T.MathUtils.clamp((9.48-y)/9.4,0,1);
          leaves.setZ(i,leaves.getZ(i)-jut+.014);
        }
      }
      // SummitKit Cascades: four complete, disconnected fronds around
      // the Canopy flange. Re-seat the two lower sprays beside the post
      // and keep the two crowns trailing above the ironwork.
      if(leaves.count===29052){
        for(const [lo,hi,dx,dy,dz,trim=0] of [[2196,2772,.77,0,-2.35],[10388,11196,2.4,-2,-3.05],
            [2772,3624,0,0,1.85,.68],[12812,13620,.84,0,-1.55,.68]]){
          for(let i=lo;i<hi;i++){
            const y=leaves.getY(i);
            leaves.setXYZ(i,leaves.getX(i)+dx,y+dy+Math.max(0,21.4-y)*trim,leaves.getZ(i)+dz);
          }
        }
      }
      leaves.needsUpdate=true;
      Cascades.geometry.computeBoundingSphere();
      // Exact settled foliage after the final authored in-place seating.
      if(leaves.count===29052&&Cascades.geometry.index?.count===106212&&leaves.version===1)
        void staticSpatialBatchSliced(Cascades,24,"Summit cascade cells",1);
      // Stage only. The original merged draw is the fallback. Its second index
      // span is Gap_Bank, with its existing transform, normals and material.
      const west=shapes[0].geometry.index?.count,bank=shapes[1].geometry.index?.count;
      if(west!==56700||bank!==35130||geo.index?.count!==west+bank)return;
      parkAsset('WestOutcrop',art=>{
        const outcrop=art.getObjectByName('WestOutcrop');
        if(!outcrop?.isMesh||outcrop.parent!==art)return;
        const final=outcrop.userData.revision==='west-501-cut-final';
        const baked=final||outcrop.userData.revision==='west-501-cut-baked';
        if(!baked&&outcrop.userData.revision!=='west-501-cut')return;
        const g=outcrop.geometry,{position,normal,uv,color}=g.attributes,map=outcrop.material.map;
        if(position?.count!==(final?24078:baked?16302:12078)||normal?.count!==position.count||uv?.count!==position.count||
           color?.count!==position.count||g.index?.count!==(final?119064:baked?90984:71148)||!map?.image?.width)return;
        g.computeBoundingBox();
        const {min,max}=g.boundingBox;
        if(!(min.x>30&&min.x<33&&max.x>35&&max.x<37&&min.y<0&&min.y> -1.2&&
             max.y>21&&max.y<22.1&&min.z> -64.5&&min.z< -64&&max.z> -22.3&&max.z< -21.0))return;
        outcrop.material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
        outcrop.receiveShadow=true;outcrop.castShadow=false;
        if(!seatWest())return;
        if(!baked){tuckGapEnd(g);carveEastPipe(g)}
        if(!final)carveEastWall(g);
        // Real openings for the Canopy and Filter Works pipes, with the stone dressed flat behind their wall rings.
        {const {canopy,works}=outletFaces(d.feed);openOutletRock(g,[canopy,works],32.04)}
        live.add(outcrop);
        if(final&&position.count===24078&&g.index?.count===119064&&!position.version)
          void staticSpatialBatchSliced(outcrop,32,"WestOutcrop cells").then(root=>compactSettledTerrain(outcrop,root));
        // The old gap bank was intentionally folded to a single point
        // when gap-banks.js replaced it. After the validated WestOutcrop
        // takes over the Wave_Wall span, every remaining triangle is
        // degenerate. Retire that draw and its exclusively owned buffers.
        let collapsed=isolated&&m.parent===live&&m.geometry===geo&&geo.index?.count===west+bank;
        const retired=geo.attributes.position;
        for(let i=firstBank;collapsed&&i<retired.count;i++)
          if(retired.getX(i)!==-11||retired.getY(i)!==4||retired.getZ(i)!==-68)collapsed=false;
        if(collapsed){
          m.removeFromParent();geo.dispose();d.enableWaveWestFit();return;
        }
        // Unexpected future geometry retains the previous guarded fallback.
        geo.setDrawRange(west,bank);
        // mergeGeometries appends Gap_Bank after Wave_Wall. After the
        // permanent WestOutcrop replacement, retain only the exact bank
        // vertices and index span. Preserve the original culling bounds.
        const first=shapes[0].geometry.attributes.position.count,last=geo.attributes.position.count;
        const ix=geo.index.array.slice(west,west+bank);
        if(ix.every(i=>i>=first&&i<last)&&Object.values(geo.attributes).every(a=>!a.isInterleavedBufferAttribute&&a.count===last)){
          const compact=new T.BufferGeometry();
          for(const [key,a] of Object.entries(geo.attributes))
            compact.setAttribute(key,new T.BufferAttribute(a.array.slice(first*a.itemSize),a.itemSize,a.normalized));
          for(let i=0;i<ix.length;i++)ix[i]-=first;
          compact.setIndex(new T.BufferAttribute(ix,1));
          if(!geo.boundingBox)geo.computeBoundingBox();if(!geo.boundingSphere)geo.computeBoundingSphere();
          compact.boundingBox=geo.boundingBox.clone();compact.boundingSphere=geo.boundingSphere.clone();
          m.geometry=compact;geo.dispose();
        }
        d.enableWaveWestFit();
      },'west-501-cut-final');
    },'0.585.0-dev');
    // Use the exact swept underside, even when the opaque GLB replaces its
    // draw. Never discover supports by scanning the other rides at crossings.
    const trace=globalThis.__assetTrace;
    if(trace)trace.pending++;
    let channel;
    void (async()=>{
    let sliceStart=performance.now();
    const record=()=>{
      const end=performance.now();
      if(trace){trace.events.push({name:'SummitKit supports',phase:'install',start:sliceStart,end,ms:end-sliceStart});if(trace.events.length>600)trace.events.shift()}
    };
    // Same posted task and watchdog as Reedwater. Share its 2 ms budget
    // across setup, bounds, fitting and assembly, including skipped posts.
    // Reuse one channel as in greyboxViewAsync. A late message after a
    // watchdog expiry must never resume the next slice.
    let waiting=null,sequence=0;
    if(typeof MessageChannel==='function'){
      channel=new MessageChannel();
      channel.port1.onmessage=e=>{if(waiting?.id===e.data)waiting.done()};
    }
    const yieldSlice=async()=>{
      record();
      await new Promise(resolve=>{
        if(!channel){setTimeout(resolve,0);return}
        const id=++sequence;
        const done=()=>{
          if(waiting?.id!==id)return;
          waiting=null;clearTimeout(timer);resolve();
        };
        const timer=setTimeout(done,60);
        waiting={id,done};channel.port2.postMessage(id);
      });
      sliceStart=performance.now();
    };
    let work=pondWork(yieldSlice);
    await work();
    frame.updateWorldMatrix(true,true);
    // Only the first run belongs to Summit. Palm keeps the original kit.
    const summitKit=await summitBases(nodes,stone,steel,work);
    const blockLookup=await cradleBounds(new Set([...targets,...runs.flatMap(([,cs])=>cs.map(c=>c.hull).filter(Boolean))]),work);
    const blockedRay=makeBlockedRay(blockLookup);
    // The Reedwater r160 normal pass expects packed, indexed float triples
    // and a zeroed normal buffer. Keep the original path for other art.
    const g=Saddle.geometry;
    const standard=g.index?.count===6624&&g.index.array instanceof Uint16Array&&
      Object.keys(g.attributes).join(',')==='position,normal,color'&&!Object.keys(g.morphAttributes).length&&
      [g.attributes.position,g.attributes.normal].every(a=>a.count===1176&&a.itemSize===3&&
        a.array instanceof Float32Array&&!a.normalized&&!a.isInterleavedBufferAttribute)&&
      g.attributes.color.count===1176&&!g.attributes.color.isInterleavedBufferAttribute;
    const on=(b,x,z)=>b.contains?b.contains(x,z):Math.abs(b.x-x)<b.w/2&&Math.abs(b.z-z)<b.d/2;
    function baseSize(x,z,foot){
      // No invented concrete on the open scenery boundary, roof or service trail.
      if(foot<=0)return 0;
      const ground=d.platforms.find(b=>['canopyFloor','hub','meadow','hill','palm','channel'].includes(b.kind)&&on(b,x,z)&&
        Math.abs((b.topAt?b.topAt(x,z):b.h)-foot)<.04);
      if(!ground)return 0;
      for(const size of [1,.82,.66]){
        let fits=true;
        for(let i=0;i<24;i++){
          const a=i*Math.PI/12,X=x+.724*size*Math.cos(a),Z=z+.724*size*Math.sin(a);
          if(!on(ground,X,Z)||Math.abs((ground.topAt?ground.topAt(X,Z):ground.h)-foot)>.04||
             d.wave.contains(X,Z)||d.runout.contains(X,Z)||d.canopy.river.contains(X,Z)||
             (X-d.origin>-112&&X-d.origin< -50&&Z<5.32&&Z> -10.5)){fits=false;break}
        }
        if(fits)return size;
      }
      return 0;
    }
    const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),scratch=[];
    ray.far=1.65;
    for(const [parent,candidates] of runs){
      const placements=[],shoes=new Map(),ready=new T.Group();
      for(const c of candidates){
        if(work.needed())await work();
        const {y,foot,face}=c;
        let {x,z}=c;
        // Pull only the outboard dish post off the curb onto the same slab.
        const radius=Math.hypot(x-d.origin,z-8);
        if(c.dish&&radius>47.4&&radius<48){
          x=d.origin+(x-d.origin)*47.03/radius;z=8+(z-8)*47.03/radius;
        }
  
        if(Array.from({length:16},(_,i)=>i*Math.PI/8).some(a=>d.wave.contains(x+.58*Math.cos(a),z+.58*Math.sin(a))))continue;
        const start=frame.localToWorld(new T.Vector3(x,y-1,z));
        ray.set(start,up);
        let hit=blockedRay(ray,c.hull?[c.hull]:targets);
        if(hit===undefined)hit=(c.hull?ray.intersectObject(c.hull,false):ray.intersectObjects(targets,false))[0];
        if(!hit||Math.abs(hit.distance-1)>.65){console.warn('Unmatched support',x,z);continue;}
        const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if(normal.y<0)normal.negate();
        if(normal.y<.55){console.warn('Angled support',x,z);continue;}
        const forward=new T.Vector3(Math.sin(face),0,Math.cos(face)).projectOnPlane(normal).normalize();
        const basis=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(normal,forward),normal,forward);
        const h=frame.worldToLocal(hit.point).y;
        const pivot=h-.327/normal.y;
        const mount=basis.setPosition(x,h,z);
        if(work.needed())await work();
        const fit=await cradle(Saddle.geometry,hit.object,mount,frame,c.dish ? .62 : .945*(c.width||1),scratch,blockLookup(hit.object.geometry),work,standard);
        if(fit.missed||fit.min<0){console.warn('Summit contact skipped',x,z,fit.missed,fit.min);continue}
        // Cluster the individually bent steel by area for frustum culling.
        const sector=z< -65?'Summit':x-d.origin< -110?'West':x-d.origin< -45?'River':x-d.origin>39?'Court':'Plaza';
        if(!shoes.has(sector))shoes.set(sector,[]);
        shoes.get(sector).push({fit,pose:mount});
        if(c.anchor){
          const span=new T.Vector3(x,pivot,z).sub(c.anchor);
          const rotation=new T.Quaternion().setFromUnitVectors(up,span.clone().normalize());
          placements.push({support:c,Plinth:null,Socket:null,
            Column:new T.Matrix4().compose(c.anchor,rotation,new T.Vector3(.91,span.length(),.91)),
            Pivot:new T.Matrix4().makeTranslation(x,pivot,z)});
          continue;
        }
        const size=baseSize(x,z,foot),base=foot+(size ? .34 : 0);
        placements.push({
          support:c,
          Plinth:size?new T.Matrix4().makeScale(size,1,size).setPosition(x,foot,z):null,
          Socket:foot>0?new T.Matrix4().makeScale(size||.62,1,size||.62).setPosition(x,size?foot:foot-.31,z):null,
          Column:new T.Matrix4().makeScale(1,pivot-base,1).setPosition(x,base,z),
          Pivot:new T.Matrix4().makeTranslation(x,pivot,z)
        });
      }
      if(work.needed())await work();
      for(const [sector,group] of shoes){
        if(work.needed())await work();
        const shoe=new T.Mesh(await mergeSaddles(group,work,standard),steel);
        shoe.name='Summit Saddle '+sector;shoe.receiveShadow=true;
        shoe.userData.contacts=group.map(({fit,pose})=>({pose,min:fit.min,max:fit.max}));
        ready.add(shoe);
      }
      for(const n of [Column,Socket,Pivot,Plinth]){
        if(work.needed())await work();
        const matrices=placements.map(p=>p[n.name]).filter(Boolean);
        if(!matrices.length)continue;
        const kit=parent===runs[0][0]?summitKit.get(n):null;
        const batch=new T.InstancedMesh(kit?.geometry??n.geometry,kit?.material??(n===Plinth?stone:steel),matrices.length);
        batch.name='Summit '+n.name;
        matrices.forEach((m,i)=>batch.setMatrixAt(i,m));
        batch.receiveShadow=true;ready.add(batch);
      }
      // Use the solved mount lines: no fictitious cast for skipped shoes.
      const shade=sceneryShadows(ready);
      Column.geometry.computeBoundingBox();
      for(const p of placements){
        if(work.needed())await work();
        const column=p.Column,src=Column.geometry;
        const low=new T.Vector3(0,src.boundingBox.min.y,0).applyMatrix4(column);
        const high=new T.Vector3(0,src.boundingBox.max.y,0).applyMatrix4(column);
        const r=Math.max(Math.abs(src.boundingBox.min.x),Math.abs(src.boundingBox.max.x))*.87;
        shade.rod(low.toArray(),high.toArray(),r,'Slide support beams',6);
      }
      if(work.needed())await work();
      shade.build();
      // Stage the exact support replacement offscreen while partitioning it.
      // Reveal the complete run atomically, retaining originals until ready.
      ready.visible=false;parent.add(ready);
      for(const m of [...ready.children]){
        if(work.needed())await work();
        if(m.name.startsWith("Summit Saddle")){
          // The run stays hidden until every exact saddle cell is ready.
          // Keep its expensive static partition in bounded separate slices.
          record();
          const cells=await staticSpatialBatchSliced(m,24,'Summit saddle partition');
          for(const cell of cells?.children??[])if(cell.name==='Summit Saddle Plaza cells 13,-2'&&cell.geometry.index?.count===19872){cell.userData.exactTight1216=cell.name;tightStaticFrustum(cell,true);}
          sliceStart=performance.now();work=pondWork(yieldSlice);
        }else if(m.isInstancedMesh)staticInstanceBatch(m,32);
      }
      ready.visible=true;
      for(const p of placements)p.support.retire();
      // Every fitted support and partition is fully installed and fixed.
      ready.name='Summit fitted static supports';stationaryRoot(ready);
    }
    record();
    })().catch(error=>{if(trace)trace.failures.push({name:'SummitKit supports',error:String(error).slice(0,120)});console.warn('Keeping original Summit supports',error)})
      .finally(()=>{channel?.port1.close();channel?.port2.close();if(trace)trace.pending--});
  },'0.288.0-dev');
}
