import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1568.0-dev';

// Basin Plaza fountain: clear water and the optional Blender kit (Fountain.glb).
// Visual only. The 3.5 round collider, walkable top, guest routes and the Summit
// runoff (which lands at f.h+.05, 2.36 out from the centre) are untouched. The
// water fits both the procedural tiers and the kit: their bowls share the same radii.
const clamp=x=>Math.min(1,Math.max(0,x));
// The two original impact batches deliberately ignored frustum culling.
// Keep their original lazy sorting sphere (including the first draw).
// A separate conservative bound covers every pressure/phase transform.
const impactBounds=new WeakMap();
let impactFrustum=false;
function boundImpacts(mesh,spots){
  const g=mesh.geometry;g.computeBoundingBox();
  const {min,max}=g.boundingBox,extent=Math.max(Math.abs(min.x),Math.abs(min.y),Math.abs(min.z),Math.abs(max.x),Math.abs(max.y),Math.abs(max.z))*3+.02;
  const local=new T.Box3(),point=new T.Vector3();
  for(const p of spots)local.expandByPoint(point.set(p.x,p.y,p.z));
  local.expandByScalar(extent);
  impactBounds.set(mesh,{geometry:g,material:mesh.material,maxCount:spots.length,local,world:new T.Box3(),matrix:new Float64Array(16).fill(NaN)});
  mesh.frustumCulled=true;
  if(impactFrustum)return;impactFrustum=true;
  const prior=T.Frustum.prototype.intersectsObject;
  T.Frustum.prototype.intersectsObject=function(o){
    const c=impactBounds.get(o);if(!c)return prior.call(this,o);
    if(globalThis.__fountainImpactFrustum===false||!o.boundingSphere||o.geometry!==c.geometry||o.material!==c.material||o.castShadow||o.count>c.maxCount)return true;
    const a=o.matrixWorld.elements;
    let dirty=false;for(let i=0;i<16;i++)if(c.matrix[i]!==a[i]){dirty=true;break}
    if(dirty){c.matrix.set(a);c.world.copy(c.local).applyMatrix4(o.matrixWorld).expandByScalar(.002)}
    return this.intersectsBox(c.world);
  };
}

function canvasTexture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');paint(g,w,h);
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
  return map;
}
// Long falling threads, transparent between them. Shared by sheets and jets.
function streakImage(g,w,h){
  g.clearRect(0,0,w,h);
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<46;i++){
    const x=rnd()*w,len=h*(.35+.6*rnd()),y=rnd()*h,a=.35+.55*rnd(),lw=.8+2.4*rnd();
    for(const dy of [0,-h]){
      const grad=g.createLinearGradient(0,y+dy,0,y+dy+len);
      grad.addColorStop(0,'rgba(255,255,255,0)');grad.addColorStop(.5,`rgba(255,255,255,${a})`);grad.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=grad;g.fillRect(x-lw/2,y+dy,lw,len);
    }
  }
  g.globalCompositeOperation='destination-over';g.fillStyle='rgba(225,248,255,.19)';g.fillRect(0,0,w,h);
}
// Tileable caustic net for the standing water.
function causticImage(g,w,h){
  g.fillStyle='rgba(196,238,240,.5)';g.fillRect(0,0,w,h);
  g.lineCap='round';
  for(let k=0;k<2;k++)for(let i=0;i<7;i++){
    g.beginPath();
    for(let s=0;s<=64;s++){
      const u=s/64*w,v=(i+.5)/7*h+5*Math.sin(u/w*Math.PI*2*(2+k)+i*1.7)+3*Math.sin(u/w*Math.PI*6+i);
      k?g.lineTo(v,u):g.lineTo(u,v);
    }
    g.strokeStyle='rgba(255,255,255,.78)';g.lineWidth=1.4+i%3;g.stroke();
  }
}
// Open tube with u around and v along the path, like CylinderGeometry.
function stream(points,r0,r1,sides=7){
  const pos=[],uv=[],index=[],n=points.length,a=new T.Vector3(),side=new T.Vector3(),nor=new T.Vector3(),up=new T.Vector3(0,1,0);
  points.forEach((p,i)=>{
    a.subVectors(points[Math.min(n-1,i+1)],points[Math.max(0,i-1)]).normalize();
    side.crossVectors(a,up).normalize();nor.crossVectors(side,a).normalize();
    const v=i/(n-1),r=r0+(r1-r0)*v;
    for(let k=0;k<=sides;k++){
      const t=k/sides*Math.PI*2;
      pos.push(p.x+r*(Math.cos(t)*side.x+Math.sin(t)*nor.x),p.y+r*(Math.cos(t)*side.y+Math.sin(t)*nor.y),p.z+r*(Math.cos(t)*side.z+Math.sin(t)*nor.z));
      uv.push(k/sides,1-v);
    }
  });
  for(let i=0;i<n-1;i++)for(let k=0;k<sides;k++){
    const q=i*(sides+1)+k;index.push(q,q+sides+1,q+1,q+1,q+sides+1,q+sides+2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  return geo;
}
function merge(list){
  let count=0,icount=0;for(const g of list){count+=g.attributes.position.count;icount+=g.index.count}
  const pos=new Float32Array(count*3),nrm=new Float32Array(count*3),uv=new Float32Array(count*2),idx=[];let o=0;
  for(const g of list){
    pos.set(g.attributes.position.array,o*3);
    if(g.attributes.normal)nrm.set(g.attributes.normal.array,o*3);
    uv.set(g.attributes.uv.array,o*2);
    for(const i of g.index.array)idx.push(i+o);
    o+=g.attributes.position.count;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nrm,3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(idx);
  return geo;
}

// Water anchors, relative to the walkable top f.h (FY).
export const fountainWater={pool:.05,lower:{y:2.42,r:1.37,inner:.26},upper:{y:3.265,r:.71,inner:.1},
  basin:{r:3.105,inner:.3},nozzle:{r:2.96,y:.12},landing:{r:1.72,y:.05},spout:3.38};

export function fountainView(live,FX,FY,FZ,finish){
  const W=fountainWater,root=new T.Group();root.name='Fountain water';root.position.set(FX,FY,FZ);live.add(root);
  const fall=canvasTexture(32,256,streakImage),jetMap=fall.clone(),crownMap=fall.clone(),caustic=canvasTexture(256,256,causticImage);
  jetMap.repeat.set(1,2.5);crownMap.repeat.set(2,1);fall.repeat.set(5,1.4);
  for(const map of [jetMap,crownMap])map.needsUpdate=true;
  const sheetMat=new T.MeshPhongMaterial({color:0xe9fcff,map:fall,transparent:true,opacity:.49,shininess:100,specular:0x9ab8c0,side:T.DoubleSide,depthWrite:false});
  const jetMat=sheetMat.clone();jetMat.map=jetMap;jetMat.opacity=.96;
  const crownMat=sheetMat.clone();crownMat.map=crownMap;crownMat.opacity=.73;
  // Standing water: clear, tinted, with a drifting caustic net and the park reflection cards.
  const poolMat=new T.MeshStandardMaterial({color:0xbff0f2,map:caustic,transparent:true,opacity:.62,roughness:.08,metalness:0,side:T.DoubleSide,depthWrite:false});
  finish?.visor?.(poolMat);poolMat.envMapIntensity=.55;
  for(const material of [sheetMat,jetMat,crownMat,poolMat])material.forceSinglePass=true;
  const flatRing=(r0,r1,y,n)=>{const g=new T.RingGeometry(r0,r1,n,1);g.rotateX(-Math.PI/2);g.translate(0,y,0);return g};
  const surfaces=merge([flatRing(W.basin.inner,W.basin.r,W.pool,72),flatRing(W.lower.inner,W.lower.r,W.lower.y,48),flatRing(W.upper.inner,W.upper.r,W.upper.y,32)]);
  {const p=surfaces.attributes.position,uv=surfaces.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.42,p.getZ(i)*.42)}
  const pool=new T.Mesh(surfaces,poolMat);pool.name='Fountain pool';pool.renderOrder=1;root.add(pool);
  const add=(geo,mat,y,name)=>{const m=new T.Mesh(geo,mat);m.position.y=y;m.castShadow=false;m.renderOrder=2;if(name)m.name=name;root.add(m);return m};
  const F={root,pool,jets:[],ripples:[]};
  // Short rounded roll over the coping, then falling strands. Let the
  // bottom of the sheet wander while the wet edge stays on the bowl.
  const curtain=(profile,segments,petals,base)=>{
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++){
      const a=uv.getX(i)*Math.PI*2,u=uv.getY(i);
      const spread=(1-u)*(.035*Math.sin(13*a)+.026*Math.cos(7*a));
      const lip=u*u*.026*(1-Math.abs(Math.cos(petals*a)));
      const r=profile[i%profile.length][0]+spread-lip;
      p.setXYZ(i,r*Math.sin(a),p.getY(i),r*Math.cos(a));
      uv.setY(i,p.getY(i)/profile.at(-1)[1]);
    }
    g.computeVertexNormals();
    return add(g,sheetMat,base);
  };
  F.sheets=[curtain([[1.61,0],[1.51,1.78],[1.49,2.30],[1.465,2.398],[1.428,2.42],[1.33,2.37]],96,6,W.pool),
            curtain([[.84,0],[.82,.58],[.814,.79],[.78,.865],[.737,.878],[.69,.845]],60,5,W.lower.y)];
  // Central spout and a peony crown falling back into the upper shell.
  F.spout=add(new T.CylinderGeometry(.035,.07,1,10,1,true),jetMat,3.88,'Fountain spout');
  {
    const pts=[];for(let i=0;i<=10;i++){const u=i/10;pts.push(new T.Vector2(.02+.6*Math.sin(u*Math.PI/2)**.8,-u*u))}
    F.crown=add(new T.LatheGeometry(pts,24),crownMat,4.38,'Fountain crown');
  }
  // Eight coherent ballistic jets from the bronze nozzles to just outside the curtain.
  const angles=[...Array(8)].map((_,i)=>i*Math.PI/4);
  for(let set=0;set<2;set++){
    const list=[];
    for(let i=set;i<8;i+=2){
      const c=Math.cos(angles[i]),s=Math.sin(angles[i]),pts=[];
      for(let k=0;k<=18;k++){
        const u=k/18,r=W.nozzle.r+(W.landing.r-W.nozzle.r)*u,y=W.nozzle.y+(W.landing.y-W.nozzle.y)*u+4*1.5*u*(1-u);
        pts.push(new T.Vector3(r*c,y,r*s));
      }
      list.push(stream(pts,.032,.05));
    }
    const arcs=add(merge(list),jetMat,0);arcs.name='Fountain jets '+set;F.jets.push(arcs);
  }
  for(let i=0;i<2;i++){
    const m=add(new T.RingGeometry(.9,1.05,40),new T.MeshPhongMaterial({color:0xe6fbff,transparent:true,depthWrite:false}),W.pool+.012);
    m.rotation.x=-Math.PI/2;F.ripples.push(m);
  }
  // Impacts: splash crowns and additive foam rings where the water lands.
  const spots=[];
  angles.forEach((a,i)=>spots.push({x:W.landing.r*Math.cos(a),y:W.pool,z:W.landing.r*Math.sin(a),kind:i%2,size:1}));
  for(let i=0;i<12;i++){const a=(i+.5)*Math.PI/6;spots.push({x:1.6*Math.cos(a),y:W.pool,z:1.6*Math.sin(a),kind:2,size:.8})}
  for(let i=0;i<8;i++){const a=(i+.25)*Math.PI/4;spots.push({x:.84*Math.cos(a),y:W.lower.y,z:.84*Math.sin(a),kind:3,size:.6})}
  for(let i=0;i<6;i++){const a=i*Math.PI/3;spots.push({x:.58*Math.cos(a),y:W.upper.y,z:.58*Math.sin(a),kind:4,size:.45})}
  const crownGeo=new T.CylinderGeometry(.13,.05,.16,10,1,true);
  {const p=crownGeo.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,p.getY(i)+(i%2?.05:-.03));crownGeo.translate(0,.06,0)}
  const crowns=new T.InstancedMesh(crownGeo,crownMat,spots.length);crowns.name='Fountain splashes';
  const foamMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.21,blending:T.AdditiveBlending,depthWrite:false});
  const foamGeo=new T.RingGeometry(.129,.17,20);foamGeo.rotateX(-Math.PI/2);
  const foam=new T.InstancedMesh(foamGeo,foamMat,spots.length);foam.name='Fountain foam';
  for(const m of [crowns,foam]){m.frustumCulled=false;m.castShadow=false;m.renderOrder=3;root.add(m);boundImpacts(m,spots)}
  foam.instanceColor=new T.InstancedBufferAttribute(new Float32Array(spots.length*3),3);
  const M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),V=new T.Vector3(),C=new T.Color();

  F.update=(t,age)=>{
    // Identical pressure curve to v0.391: running (age 0), cut stop (0..4+) and offline (4).
    const pressure=start=>{const u=clamp((age-start)/.84);return 1-u*u*(3-2*u)};
    const flows=[0,1].map(i=>pressure(.24+i*.12));
    F.jets.forEach((j,i)=>{const flow=flows[i];j.visible=flow>0;j.scale.y=flow*(.84+.16*Math.abs(Math.sin(t*1.6+i*Math.PI/2)))});
    F.ripples.forEach((m,i)=>{const u=(t*.45+i*.5)%1;m.scale.setScalar(.7+2.1*u);m.material.opacity=.4*(1-u)*pressure(1.32);m.visible=m.material.opacity>.003});
    const sheetFlow=[0,1].map(i=>pressure(.72-i*.25));
    F.sheets.forEach((m,i)=>{
      const flow=sheetFlow[i];
      m.visible=flow>0;m.scale.y=flow;
    });
    const top=pressure(.1),h=(.8+.35*Math.abs(Math.sin(t*2.2)))*top;
    F.spout.visible=F.crown.visible=h>0;
    F.spout.scale.y=h;F.spout.position.y=W.spout+h/2;
    F.crown.position.y=W.spout+h;F.crown.scale.set(.75+.25*top,h+W.spout-W.upper.y,.75+.25*top);
    // Threads run with the water; standing water keeps a slow drift when the fountain is off.
    fall.offset.y=t*1.9%1;jetMap.offset.y=t*2.6%1;crownMap.offset.y=t*1.4%1;
    // Keep phase continuous through the cut, including when the park
    // clock has been running for several minutes before the intro.
    const stir=.5;
    caustic.offset.set(t*.021*stir%1,t*.013*stir%1);caustic.rotation=.04*Math.sin(t*.11);
    // All impacts are invisible once the last pressure curve reaches zero.
    // Keep the water clocks above live; rebuild exact phase-derived buffers on restart.
    if(top===0&&flows.every(f=>f===0)&&sheetFlow.every(f=>f===0)){crowns.visible=foam.visible=false;return}
    let n=0;
    spots.forEach((p,i)=>{
      const flow=p.kind<2?flows[p.kind]:p.kind===2?sheetFlow[0]:p.kind===3?sheetFlow[1]:top;
      const beat=.75+.25*Math.sin(t*11+i*2.3),k=flow*p.size;
      S.set(k*(.9+.2*beat),k*beat*(1.1+.3*Math.sin(t*7+i)),k*(.9+.2*beat));
      crowns.setMatrixAt(i,M.compose(V.set(p.x,p.y,p.z),Q.identity(),S));
      const u=(t*1.15+i*.37)%1,ring=p.size*(.7+2.2*u)*(flow>0?1:0);
      foam.setMatrixAt(i,M.compose(V.set(p.x,p.y+.004,p.z),Q.identity(),S.set(ring,1,ring)));
      C.setScalar(flow*(1-u));foam.instanceColor.setXYZ(i,C.r,C.g,C.b);
      if(flow>0)n++;
    });
    crowns.visible=foam.visible=n>0;
    crowns.instanceMatrix.needsUpdate=foam.instanceMatrix.needsUpdate=foam.instanceColor.needsUpdate=true;
  };
  return F;
}

// Replace the procedural basin, tiers, glazed trim and diagonal bed planting
// only once the complete kit validates. Missing or delayed files keep them.
export const fountainKitNames=['Sandstone','Glaze','Drains','Foliage','Blooms'];
export function fountainArt(parent,FX,P,FZ,fallbacks,finish){
  return parkAsset('Fountain',asset=>{
    for(const name of fountainKitNames){
      const m=asset.getObjectByName(name);
      if(!m?.isMesh||!m.geometry.attributes.color)throw Error('Incomplete fountain kit: '+name);
      m.castShadow=false;  // Basin silhouette is submitted by greybox-view, not both detail meshes.
      m.receiveShadow=true;
      if(name==='Foliage'||name==='Blooms')m.material.side=T.DoubleSide;
      if(name==='Drains'||name==='Glaze'){
        finish?.visor?.(m.material);
        m.material.envMapIntensity=name==='Drains'?.9:.35;
      }
      if(name==='Drains'){m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;m.material.polygonOffsetUnits=-2}
    }
    asset.position.set(FX,P,FZ);
    parent.add(asset);
    // The caller supplies only three independently baked procedural meshes.
    for(const f of fallbacks)if(f){
      f.visible=false;f.removeFromParent();
      f.traverse(o=>{if(o.isMesh)o.geometry.dispose()});f.clear();
    }
  },'0.392.0-dev');
}
