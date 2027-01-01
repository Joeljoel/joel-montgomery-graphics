import * as T from './vendor/three.module.min.js';
import {supportIndices} from './hub-salvage-support.js?v=0.905.0-dev';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {dressers} from './staff-crew.js?v=0.1517.0-dev&npc=1';

// The two picnic tables ship as one vertex-coloured mesh. Keep the original
// positions and pigments, but give each table its own visibility and shadow.
export function picnicPair(source){
  const g=source.geometry,idx=g.index,pos=g.attributes.position,halves=[[],[]];
  for(let i=0;i<(idx?.count??pos.count);i+=3){
    const tri=halves[Number(pos.getX(idx?idx.getX(i):i)>0)];
    for(let k=i;k<i+3;k++)tri.push(idx?idx.getX(k):k);
  }
  return halves.map((ids,i)=>{
    const m=source.clone(),geo=new T.BufferGeometry();
    Object.assign(geo.attributes,g.attributes);geo.setIndex(ids);
    m.geometry=geo;m.name='Concession table '+i;return m;
  });
}

const pigments=[0x008986,0xf16d45,0x169ad1,0xf16d45,0x3fa9f5,0xf16d45,0xff7aa8,0x008986,0x008986];
const names=['Fan0','Fan1','Spindle','Slats','Trough','Top','Stool','Counter','Valance','Scoop','Float','Mallet','Cone','Trestle','Frame','Ribs','Bin','Mat','Glaze0','Glaze1','Glaze2','Sprig','Loam'];
const rimSamples=Array.from({length:12},(_,j)=>[Math.sin(j*Math.PI/6),Math.cos(j*Math.PI/6)]);
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide});
function node(parent,name,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);o.name=name;parent.add(o);return o;
}
export function hubSalvage(parent,d){
  const state=d.salvage;
  const slots=state.sites.map((q,i)=>({q,i,whole:[],damage:null}));
  let kit=null,requested=false,trim,trimMask=-1;
  const cache=new Map(),supports=new Map();
  // One immutable centered template per fragment name, independent of site,
  // heading and tint. Keep geometry/mesh construction (including UUID draws)
  // at its original point. Only the final per-wreck clones go to the GPU.
  const templates=new Map(),ready=new WeakSet();
  let preparation=null;
  function* prepare(){
    const v=new T.Vector3(),move=new T.Matrix4(),normal=new T.Matrix3();
    let left=512;
    for(const name of new Set(slots.flatMap(o=>fragments(o.i).map(f=>f[0])))){
      const g=kit.getObjectByName(name).geometry,a=g.attributes;
      if(Object.keys(a).join()!=='position,normal,color'||Object.keys(g.morphAttributes).length||
         !g.index||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity||
         !Object.values(a).every(b=>b.isBufferAttribute&&!b.normalized&&b.itemSize===3&&
           b.count===a.position.count&&b.count>0&&b.count<=4096&&b.array instanceof Float32Array))continue;
      const p=a.position.clone(),n=a.normal.clone(),tints=[];
      const box=new T.Box3(),sphere=new T.Sphere();
      for(let j=0;j<p.count;j++){
        box.expandByPoint(v.fromBufferAttribute(p,j));
        const c=a.color;
        if(c.getX(j)>.95&&c.getZ(j)>.95&&c.getY(j)<.02)tints.push(j);
        if(!--left){yield;left=512}
      }
      // Preserve both Float32 round trips, r160 normalizations and exact
      // bounds. Do not publish an incomplete pass, even on a late install.
      for(let pass=0;pass<2;pass++){
        if(pass)move.setPosition(box.getCenter(v).negate());
        else move.makeTranslation(0,-box.min.y,0);
        normal.getNormalMatrix(move);
        box.makeEmpty();
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(move).toArray(p.array,j*3);
          box.expandByPoint(v.fromBufferAttribute(p,j));
          v.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(n.array,j*3);
          if(!--left){yield;left=512}
        }
      }
      box.getCenter(sphere.center);
      let radius2=0;
      for(let j=0;j<p.count;j++){
        radius2=Math.max(radius2,sphere.center.distanceToSquared(v.fromBufferAttribute(p,j)));
        if(!--left){yield;left=512}
      }
      sphere.radius=Math.sqrt(radius2);
      templates.set(name,{p,n,box,sphere,tints});
    }
  }
  function component(name,i){
    const key=name+':'+i;
    if(cache.has(key))return cache.get(key);
    let g;
    const t=templates.get(name);
    if(t){
      const src=kit.getObjectByName(name).geometry,c=src.attributes.color.clone(),tint=new T.Color(pigments[i]);
      for(const j of t.tints)c.setXYZ(j,tint.r,tint.g,tint.b);
      g=new T.BufferGeometry();
      g.setIndex(src.index).setAttribute('position',t.p).setAttribute('normal',t.n).setAttribute('color',c);
      g.boundingBox=t.box;g.boundingSphere=t.sphere;
      ready.add(g);cache.set(key,g);return g;
    }else if(kit){
      g=kit.getObjectByName(name).geometry.clone();
      const c=g.attributes.color,tint=new T.Color(pigments[i]);
      for(let j=0;j<c.count;j++)if(c.getX(j)>.95&&c.getZ(j)>.95&&c.getY(j)<.02)
        c.setXYZ(j,tint.r,tint.g,tint.b);
    }else{
      // In-flight / missing optional model. Never re-show an intact prop
      // behind the wreckage. All pieces still settle in the same places.
      const fan=name.startsWith('Fan'),board=['Slats','Counter','Valance','Trestle'].includes(name);
      g=fan?new T.ConeGeometry(.7,.23,9):board?new T.BoxGeometry(1.42,.13,.52):
        name==='Spindle'?new T.BoxGeometry(1.38,.084,.08):new T.CylinderGeometry(.25,.29,.23,9);
      g.deleteAttribute('uv');
      const n=g.attributes.position.count,c=new Float32Array(3*n);
      const tint=new T.Color(fan||name==='Valance'?pigments[i]:board?0xd68442:0xf6cf89);
      for(let j=0;j<n;j++)tint.toArray(c,j*3);
      g.setAttribute('color',new T.BufferAttribute(c,3));
    }
    g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0);
    cache.set(key,g);return g;
  }
  function piece(parent,name,i,x,y,z){
    const m=new T.Mesh(component(name,i),material);
    m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);m.name=name;parent.add(m);return m;
  }
  // Release coordinates and initial orientation only. Flight, impacts and
  // support underneath a resting fragment determine its final transform.
  function fragments(i){
    if(i>=7)return [
      ['Glaze0',-.16,.27,.08,1,-1.12],['Glaze1',.18,.28,.12,1,1.08],
      ['Glaze2',.02,.23,-.22,1,3.14],['Glaze2',-.19,.34,-.12,.67,-2.2],
      ['Loam',.07,.33,-.08],['Loam',-.17,.24,.11,.62],['Loam',.14,.39,.09,.51],
      ['Sprig',.11,.72,.04,1,.54,-1.19],['Sprig',-.13,.68,-.06,.78,-1.26,-.85]];
    if(i>=5)return [
      ['Bin',-.62,.53,.15],['Bin',.55,.66,-.12,1,Math.PI],
      ['Counter',0,.69,.78,1,0,1.57],['Counter',0,.67,-.67,.92,0,-1.57],
      ['Spindle',1.09,1.63,0,1.32,0,0,1.57],['Spindle',-1.09,1.63,0,1.32,0,0,1.57],
      ['Mat',.42,1.17,.38],['Slats',-.47,1.12,.38,.8],['Valance',0,2.52,.58],
      ['Valance',0,2.58,-.4,.94,Math.PI],[i===5?'Float':'Scoop',0,3.28,0,1,0,.94]];
    const big=i<3,z=big?-.59:0,k=big?1.52:1.05,y=big?2.47:1.92;
    const chunks=big?[
      ['Frame',-.94,.33,0,1,1.57],['Frame',.94,.33,0,1,1.57],
      ['Slats',-.55,.53,0],['Slats',.55,.53,0,1,Math.PI],['Slats',0,.94,-.24,.84,0,1.38],
      ['Trough',-1.62,.22,.14],['Trough',1.62,.22,.14,1,Math.PI]]:
      [['Top',0,.71,0],['Stool',.68,.27,.38],['Stool',-.66,.27,.4],['Stool',0,.27,-.78]];
    chunks.push(['Spindle',0,.71,z,1,0,0,1.57],['Spindle',0,y-.57,z,.84,0,0,1.57],
      ['Ribs',-.33,y-.18,z,k,-1.47],['Fan0',0,y,z+.44*k,k],
      ['Fan1',-.05,y,z-.41*k,k,Math.PI]);
    return chunks;
  }
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  function pose(p,t){
    const {mesh,flight,bounce,from,velocity,turn,rest,origin,axis,scale}=p;
    const air=Math.min(flight,t),land=Math.max(0,t-flight);
    const skid=Math.min(1,land/.46),skip=Math.max(0,Math.min(bounce,land));
    const travel=air+.13*(1-(1-skid)**3);
    // Blend from a fixed impact quaternion only after contact. The
    // shortest arc then cannot switch sides during a tumbling half-turn.
    const blend=smooth(land/.31);
    const spin=turn*air*(1-.34*air/flight);
    mesh.quaternion.setFromAxisAngle(axis,spin).multiply(origin).slerp(rest,blend);
    mesh.updateMatrix();
    // Support the lowest actual vertex on the paving, including the long
    // spoke ends and feet. A centre-height approximation buries their tips.
    const m=mesh.matrix.elements,a=mesh.geometry.attributes.position;
    let low=Infinity;const support=p.support;
    for(let k=0;k<(support?.length??a.count);k++){const j=support?support[k]:k;low=Math.min(low,m[1]*a.getX(j)+m[5]*a.getY(j)+m[9]*a.getZ(j))}
    const bottom=-low+p.lift*smooth((t-flight+.12)/.4);
    const py=from.y+velocity.y*air-9*air*air;
    const height=Math.max(bottom,py)+9*skip*(bounce-skip);
    mesh.position.set(from.x+velocity.x*travel,height,from.z+velocity.z*travel);
    mesh.updateMatrix();
  }

  // Merge untransformed data once, then transform the appropriate contiguous
  // spans in place, with the same Three.js math and Float32 writes. The
  // original clone/transform/merge path remains for unrecognized geometry.
  function mergeWreck(parts){
    const gs=parts.map(p=>p.mesh.geometry);
    const simple=gs.every(g=>!Object.keys(g.morphAttributes).length&&!g.attributes.tangent&&
      ['position','normal'].every(k=>{const a=g.attributes[k];return a?.isBufferAttribute&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array&&a.itemSize===3&&!a.normalized}));
    if(simple){
      const merged=mergeGeometries(gs);
      if(merged){
        let offset=0;const normalMatrix=new T.Matrix3();
        for(const p of parts){
          const count=p.mesh.geometry.attributes.position.count,end=offset+count;
          const m=p.mesh.matrix;
          new T.BufferAttribute(merged.attributes.position.array.subarray(offset*3,end*3),3).applyMatrix4(m);
          new T.BufferAttribute(merged.attributes.normal.array.subarray(offset*3,end*3),3).applyNormalMatrix(normalMatrix.getNormalMatrix(m));
          offset=end;
        }
        return merged;
      }
    }
    const chunks=parts.map(p=>p.mesh.geometry.clone().applyMatrix4(p.mesh.matrix));
    const merged=mergeGeometries(chunks);
    for(const g of chunks)g.dispose();
    return merged;
  }
  function wreck({i,q}){
    const root=node(parent,'Bruiser debris '+i,q.x,d.heights.plaza+.039,q.z);
    root.rotation.y=q.yaw;
    const u=Math.sin(q.hit),v=Math.cos(q.hit),heading=q.hit+q.yaw;
    const parts=[],peaks=new Map(),points=new T.Vector3(),centered=new Map();
    const cell=(x,z)=>Math.round(x*5)+128*Math.round(z*5);
    // Check the full throw against the plaza boundary and permanent solids
    // once, in world space. Do not turn these visual pieces into colliders.
    const ca=Math.cos(q.yaw),sa=Math.sin(q.yaw);
    function room(x,z,r,nearby){
      const X=q.x+x*ca+z*sa,Z=q.z+z*ca-x*sa;
      for(const [u,v] of rimSamples)if(!d.bruiser.fragmentRoom(X+r*u,Z+r*v,nearby))return false;
      return true;
    }
    for(const [name,x,y,z,scale=1,ry=0,rx=0,rz=0] of fragments(i)){
      const j=parts.length;
      let seed=(i+1)*5827+(j+1)*2441+Math.round(heading*917);
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const mesh=piece(root,name,i,0,0,0);
      const src=mesh.geometry;let g=centered.get(src);
      if(!g){
        g=src.clone();
        if(ready.has(src))g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
        else {g.center();g.computeBoundingSphere()}
        centered.set(src,g);
      }
      mesh.geometry=g;
      mesh.scale.setScalar(scale);
      const from=new T.Vector3(x,y,z),origin=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      const fan=name.startsWith('Fan'),high=y>1.5,thin=/Spindle|Ribs|Frame/.test(name);
      const axis=new T.Vector3(v*(.6+rand()),rand()*1.4-.7,-u*(.6+rand())).normalize();
      const speed=(high?2.25:2.91)+rand()*(thin?2.7:1.96);
      const side=(rand()-.5)*3.18+(x*v-z*u)*.61;
      const velocity=new T.Vector3(u*speed+v*side,1.86+rand()*2.58,v*speed-u*side);
      if(q.kind==='pot'){
        // Glaze chips fan out beyond the width of the brushes.
        // Heavier soil falls short of the leaves and lip fragments.
        const soil=name==='Loam',sprig=name==='Sprig';
        const across=(j%2?-1:1)*(soil?.65:1.9+rand()*1.62);
        velocity.multiplyScalar(soil?.64:.84);
        velocity.x+=v*across;velocity.z-=u*across;
        velocity.y+=soil?.22:sprig?2.16:1.61;
      }
      const rest=new T.Quaternion().setFromEuler(new T.Euler(
        (rand()<.33?Math.PI:0)+(rand()-.5)*(fan?1.3:1.68),
        q.hit+rand()*5.6-2.8,
        (rand()-.5)*(fan?1.04:1.4)+(thin&&rand()<.35?1.26:0),'YXZ'));
      const row=supports.get(name),supportIds=row&&row.count===g.attributes.position.count?row.ids:null;
      const p={mesh,from,velocity,origin,axis,rest,scale,support:supportIds,lift:0,turn:(rand()<.5?-1:1)*(5+rand()*6),
        flight:1,bounce:.15+rand()*.16};
      // Solve first ground contact against the final support plane.
      pose(p,2);
      p.flight=(velocity.y+Math.sqrt(velocity.y**2+36*Math.max(.04,y-mesh.position.y)))/18;
      const time=p.flight+.13,r=g.boundingSphere.radius*scale;
      const endX=x+velocity.x*time,endZ=z+velocity.z*time;
      const nearby=d.bruiser.fragmentColliders(q.x+x*ca+z*sa,q.z+z*ca-x*sa,
        q.x+endX*ca+endZ*sa,q.z+endZ*ca-endX*sa,r);
      for(let k=1;k<=14;k++){
        const t=time*k/14;
        if(room(x+velocity.x*t,z+velocity.z*t,r,nearby))continue;
        velocity.x*=(k-1)/14;velocity.z*=(k-1)/14;break;
      }
      pose(p,2);
      // A piece straddling an earlier chunk can rest on it. Fit to the
      // occupied footprint, never an arbitrary height assigned by site.
      const pos=g.attributes.position;
      let support=0;
      for(let n=0;n<(supportIds?.length??pos.count);n++){const k=supportIds?supportIds[n]:n;
        points.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrix);
        const top=peaks.get(cell(points.x,points.z));
        if(top) support=Math.max(support,top-points.y);
      }
      p.lift=Math.min(support,thin?.39:.54);
      pose(p,2);
      for(let n=0;n<(supportIds?.length??pos.count);n++){const k=supportIds?supportIds[n]:n;
        points.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrix);
        const key=cell(points.x,points.z);peaks.set(key,Math.max(peaks.get(key)||0,points.y));
      }
      parts.push(p);
    }
    const settled=new T.Mesh(mergeWreck(parts),material);
    settled.name='Salvage '+i;settled.castShadow=settled.receiveShadow=true;
    root.add(settled);
    return {root,parts,settled,heading:q.hit,until:Math.max(...parts.map(p=>p.flight+.46))};
  }
  function animate(w,q){
    const resting=q.age>=w.until;
    if(resting&&w.still)return;
    w.still=resting;w.settled.visible=resting;
    for(const p of w.parts){
      p.mesh.visible=!resting;
      if(!resting)pose(p,q.age);
    }
  }
  function crew(w,i){
    const zone=node(w.root,'Rebuild '+i);
    // One small work area beside the intact or broken counter. Keep
    // the larger kiosk team if they already cover this site.
    const pot=i>=7;
    if(pot)zone.rotation.y=i===7?-1.2:1.2;
    if(!pot)piece(zone,'Trestle',i,0,0,.43);
    for(const s of pot?[1]:[-1,1])piece(zone,'Cone',i,s*(pot?.63:1.15),0,1.15);
    const workers=(pot?[-1]:[-1,1]).map((sign,k)=>{
      const b=guest(zone,k?0x009fab:0xdbe929,false,dressers.engineer,true);
      b.root.position.set(sign*.61,0,.99);b.root.rotation.y=Math.PI+sign*.24;
      const hand=node(b.arms[k],'Mallet socket',sign*.04,-.255,.073);
      const hammer=piece(hand,'Mallet',i,0,-.056,0);
      // The art can be rebuilt after a late kit install or a restore.
      // Keep one contact per work station, independent of those meshes.
      const slot=slots[i],posts=slot.posts??=[];
      if(!posts[k]){
        const {x,z,yaw}=slot.q,h=yaw+zone.rotation.y,c=Math.cos(h),s=Math.sin(h);
        const q={x:x+c*sign*.61+s*.99,z:z-s*sign*.61+c*.99,y:w.root.position.y,h:h+b.root.rotation.y,v:0,s:0};
        const entry=posts[k]={zone:'hub',role:'engineer',anchored:true,pose:()=>q,shown:()=>{
          const team=slot.damage?.crew;
          return !!(state.crew&&(state.mask&slot.q.bit)&&team?.zone.visible&&team.workers[k].b.root.visible);
        }};
        d.crowd.contact.register(entry);
      }
      return {b,sign,hammer,k,entry:posts[k]};
    });
    return {zone,workers};
  }
  function work(w,i,s,range){
    const show=state.crew&&range<43&&!(i>=7&&(state.mask&slots[i-2].q.bit));
    if(!show){if(w.crew)w.crew.zone.visible=false;return}
    w.crew??=crew(w,i);w.crew.zone.visible=true;
    for(const {b,sign,hammer,k,entry} of w.crew.workers){
      b.root.visible=!k||range<29;
      if(!b.root.visible)continue;
      const t=s.time*(k?4.8:3.65)+i*2.3+k*2.91;
      const hit=Math.pow(.5+.5*Math.sin(t),2);
      b.body.rotation.x=.12+.06*hit;b.head.rotation.x=.20+hit*.11;
      b.arms[k].rotation.x=-2.14+hit*.47;
      b.arms[1-k].rotation.x=-1.03+hit*.16;
      hammer.rotation.x=2.68+.40*hit;
      const r=entry.contact.react&&entry.pose(s.time).react;
      if(r){
        const weight=Math.min(1,r.stagger);
        b.body.rotation.x=b.body.rotation.x*(1-weight)+.64*r.tilt;
        b.head.rotation.x+=.19*weight;
        b.arms[k].rotation.x+=(-1.06-b.arms[k].rotation.x)*weight;
        b.arms[1-k].rotation.x-=.58*weight;
        hammer.rotation.x+=(2.68-hammer.rotation.x)*weight;
      }
      b.cast(range<18);
    }
  }
  function remove(o){
    const w=o.damage;if(!w)return;
    w.root.removeFromParent();for(const g of new Set(w.parts.map(p=>p.mesh.geometry)))g.dispose();w.settled.geometry.dispose();o.damage=null;
  }
  function update(s,camera){
    if(!requested&&(state.mask||d.bruiser.pending||d.evac.mask>0&&d.evac.mask<63)){
      requested=true;
      parkAsset('HubSalvage',model=>{
        if(!names.every(n=>model.getObjectByName(n)?.geometry?.attributes.color))return;
        for(const o of slots)remove(o);
        for(const g of cache.values())g.dispose();
        cache.clear();kit=model;supports.clear();for(const name of names){const row=supportIndices(name,model.getObjectByName(name).geometry.attributes.position);if(row)supports.set(name,row)}
        preparation=prepare();
      },'0.545.0-dev');
    }
    // At most one bounded slice on a quiet update. No catch-up loop, timers,
    // extra requests or waits. An early hit uses the original synchronous path.
    if(preparation&&!state.mask&&preparation.next().done)preparation=null;
    const mask=(state.mask>>5)&3;
    if(trim&&mask!==trimMask){
      trimMask=mask;
      // Reuse the original index buffer on restoration. Only the isolated
      // counter inserts in this otherwise permanent store batch may retire.
      trim.g.setIndex(mask?trim.indices[mask]:trim.full);
    }
    for(const o of slots){
      const {q,i}=o,broken=!!(state.mask&q.bit);
      if(o.broken!==broken){
        o.broken=broken;
        for(const obj of o.whole)obj.visible=!broken;
        if(!broken)remove(o);
      }
      if(!broken)continue;
      const eye=s.free||camera.position;
      const range=Math.hypot(eye.x-d.origin-q.x,eye.z-q.z);
      if(o.damage&&o.damage.heading!==q.hit)remove(o);
      const w=o.damage??=wreck(o);animate(w,q);work(w,i,s,range);
    }
  }
  // The slats, bottles and rolled towels are in Promenade, separate
  // from HubConcessions. Keep the original store material and draw count.
  update.bindTrim=m=>{
    const g=m.geometry,full=g.index,p=g.attributes.position;
    const ids=[[],[],[]];
    for(let i=0;i<(full?.count??p.count);i+=3){
      const j=full?full.getX(i):i;
      const id=p.getY(j)<2.75&&p.getY(j)>0?
        state.sites.findIndex((q,n)=>n>=5&&n<=6&&Math.abs(p.getX(j)-q.x)<1.78&&Math.abs(p.getZ(j)-q.z)<1.58):-1;
      for(let k=i;k<i+3;k++)ids[id<0?0:id-4].push(full?full.getX(k):k);
    }
    const indices=[full,...[1,2,3].map(mask=>new T.Uint32BufferAttribute(
      ids[0].concat(mask&1?[]:ids[1],mask&2?[]:ids[2]),1))];
    trim={g,full,indices};
  };
  update.bindSite=(i,...objects)=>{
    for(const obj of objects){slots[i].whole.push(obj);obj.visible=!(state.mask&slots[i].q.bit)}
  };
  return update;
}
