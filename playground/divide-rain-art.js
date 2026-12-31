import {compactSettledDivide,compactClippedStone} from './exact-static-index.js?v=0.1623.0-dev';
import {staticSpatialBatchSliced,retireSpatialBatch,measuredCell} from './spatial-batch.js?v=0.1623.0-dev';
import {formedDivide as proof} from './divide-rain-mask.js?v=0.491.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1623.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {rockShadows} from './terrain-shadow-art.js?v=0.1623.0-dev';

// The relocated tutorial arena now occupies the old rear crag. Clip the
// imported Divide and its foliage at the same north-side gate plane as the
// procedural fallback. Uncut faces retain the exact original vertex data.
export function trimDivideAtTutorialGate(mesh){
  const g=mesh?.geometry,P=g?.attributes?.position,ix=g?.index;
  if(!P||!ix||g.groups.length>1)return;
  const limit=90.8,n=P.count,edges=new Map(),cross=[],out=[];
  const directP=!P.isInterleavedBufferAttribute&&!P.normalized&&P.itemSize===3;
  const directI=!ix.isInterleavedBufferAttribute&&!ix.normalized&&ix.itemSize===1;
  const z=directP?i=>P.array[i*3+2]:i=>P.getZ(i);
  const index=directI?i=>ix.array[i]:i=>ix.getX(i);
  const edge=(a,b)=>{
    const lo=Math.min(a,b),hi=Math.max(a,b),key=lo*n+hi;
    let k=edges.get(key);if(k!==undefined)return k;
    const t=(limit-z(lo))/(z(hi)-z(lo));
    k=n+cross.length;cross.push([lo,hi,t]);edges.set(key,k);return k;
  };
  for(let i=0;i<ix.count;i+=3){
    const a=index(i),b=index(i+1),c=index(i+2),za=z(a)<=limit,zb=z(b)<=limit,zc=z(c)<=limit;
    if(za&&zb&&zc){out.push(a,b,c);continue}
    if(!za&&!zb&&!zc)continue;
    const tri=[a,b,c],poly=[];
    for(let k=0;k<3;k++){const u=tri[k],v=tri[(k+1)%3],inside=z(u)<=limit,next=z(v)<=limit;if(inside)poly.push(u);if(inside!==next)poly.push(edge(u,v));}
    for(let k=1;k+1<poly.length;k++)out.push(poly[0],poly[k],poly[k+1]);
  }
  if(!cross.length&&out.length===ix.count)return;
  const trimmed=new T.BufferGeometry();
  // Keep source values exactly, including the sandstone shader's integer
  // classification; interpolated edge classification needs float precision.
  for(const [name,a] of Object.entries(g.attributes)){
    const w=a.itemSize,v=new Float32Array((n+cross.length)*w);
    const get=(i,j)=>j===0?a.getX(i):j===1?a.getY(i):j===2?a.getZ(i):a.getW(i);
    // Ordinary Float32 attributes already hold the exact values returned
    // by the getters. Keep the original conversion for all other layouts.
    if(!a.isInterleavedBufferAttribute&&!a.normalized&&w<=4&&a.array instanceof Float32Array&&a.array.length===n*w&&!a.array.includes(NaN))v.set(a.array);
    else for(let i=0;i<n;i++)for(let j=0;j<w;j++)v[i*w+j]=get(i,j);
    cross.forEach(([l,r,t],k)=>{for(let j=0;j<w;j++)v[(n+k)*w+j]=name==='position'&&j===2?limit:get(l,j)+(get(r,j)-get(l,j))*t});
    trimmed.setAttribute(name,new T.BufferAttribute(v,w));
  }
  trimmed.setIndex(new T.BufferAttribute(new Uint32Array(out),1));
  if(g.groups.length)trimmed.addGroup(0,out.length,g.groups[0].materialIndex);
  trimmed.computeBoundingBox();trimmed.computeBoundingSphere();
  mesh.geometry=trimmed;mesh.userData.tutorialGateTrim={before:ix.count/3,after:out.length/3,crossings:cross.length,plane:limit};
}

// Archived v0.376 exact face map. Original dry/mixed face indices are
// retained in order, and original terrain coordinates do not move a bit.
export function replaceRainRock(ridge,splash,original,material,hold){
  if(!original?.index||original.attributes.position.count!==43036||splash?.length!==43036)return;
  const keep=[],ix=original.index,faceMask=atob(proof.mask);
  if(ix.count!==proof.n*3)return;
  for(let i=0;i<proof.n;i++){
    if(!((faceMask.charCodeAt(i>>3)>>(i&7))&1))
      keep.push(ix.getX(i*3),ix.getX(i*3+1),ix.getX(i*3+2));
  }
  if(ix.count-keep.length!==proof.remove*3||keep.length!==proof.keep*3)return;
  // Complete dry components in Divide v0.376. Keep these as a separate
  // fallback draw, independent of whether the rain-side kit loads first.
  if(hold){
    const retired=[],remaining=[],dry=[];
    for(let i=0;i<proof.n;i++){
      const old=i<156||i>=9820&&i<10032||i>=10408&&i<10840||i>=13884&&i<14298;
      const rain=(faceMask.charCodeAt(i>>3)>>(i&7))&1;
      if(old&&rain)return;
      for(let j=0;j<3;j++){
        const id=ix.getX(i*3+j);
        (old?retired:remaining).push(id);
        if(!old&&!rain)dry.push(id);
      }
    }
    const g=new T.BufferGeometry();
    for(const [k,a] of Object.entries(ridge.geometry.attributes))g.setAttribute(k,a);
    g.setIndex(retired);
    const backup=new T.Mesh(g,ridge.material);
    backup.castShadow=false;backup.receiveShadow=true;
    ridge.parent.add(backup);hold(backup);
    ridge.geometry.setIndex(remaining);
    keep.length=0;for(const id of dry)keep.push(id);
  }
  parkAsset('DivideRainSide',kit=>{
    const art=kit.getObjectByName('RainFace');
    if(!art?.isMesh||art.userData.source_faces!==proof.remove||art.userData.exact_boundary_edges!==proof.edges)return;
    kit.updateMatrixWorld(true);
    const sculpt=adapt(art.geometry,undefined,art.matrixWorld),protectedSide=adapt(original,keep);
    if(!sculpt.index||sculpt.index.count!==proof.new*3||!protectedSide.index)return;
    const merged=mergeGeometries([protectedSide,sculpt]);
    if(!merged)return;
    const mask=new Uint8Array(merged.attributes.position.count);
    mask.set(splash);mask.fill(ROCK.high,original.attributes.position.count);
    ridge.geometry=merged;
    ridge.material=material;
    // The merged batch stays in the same node/lighting/transform.
    stoneSkin(ridge,mask,'Splash Heights-facing Divide rock · fitted Blender surface',undefined,0,true);
    trimDivideAtTutorialGate(ridge);
    ridge.name='Divide · reshaped Splash rock';
    // Assign metadata before creating cells, as in the other exact static batches.
    const shape={unchangedFaces:keep.length/3,retiredFaces:proof.remove,newFaces:sculpt.index.count/3,boundaryEdges:proof.edges};
    return highDesert(ridge).catch(error=>console.warn('Keep original high mesa',error)).then(()=>{
      if(ridge.parent?.parent)rockShadows(ridge.parent,ridge.parent.parent,[ridge],'Divide lower rock');
      void staticSpatialBatchSliced(ridge,24,'DivideRainSide partition').then(async root=>{ridge.userData.divideShape=shape;await compactSettledDivide(ridge,root);if(root?.spatialSource===ridge)for(const cell of root.children)measuredCell(cell,true)});
    });
  },'0.491.0-dev');
}
function adapt(inGeo,index,matrix){
  const g=new T.BufferGeometry(),src=inGeo.attributes;
  for(const k of ['position','normal','color']){
    const a=src[k],v=new Float32Array(a.count*3);
    for(let i=0;i<a.count;i++){v[i*3]=a.getX(i);v[i*3+1]=a.getY(i);v[i*3+2]=a.getZ(i);}
    g.setAttribute(k,new T.BufferAttribute(v,3));
  }
  g.setIndex(index??Array.from(inGeo.index.array));
  if(matrix)g.applyMatrix4(matrix);
  return g;
}

// Dry replacement in trimmed v1549 triangle order. The fitted rain faces
// follow the entire retained Divide prefix. Do not classify by colour.
async function highDesert(ridge){
  const owner=ridge.parent,live=owner?.parent,original=ridge.geometry;
  if(!live||original.index?.count!==73056||original.attributes.position.count!==51798)return;
  const spurs=live.children.find(m=>m.name==='Sunset spurs');
  if(spurs?.geometry?.index?.count!==2880||spurs.geometry.attributes.position.count!==1881)return;
  await parkAsset('HighDesert',kit=>{
    const mesa=kit.getObjectByName('HighMesa'),saddle=kit.getObjectByName('WestSaddle');
    if(ridge.geometry!==original||kit.children.length!==2||spurs.parent!==live)return;
    for(const [mesh,n,t] of [[mesa,10456,13998],[saddle,4005,5308]]){
      if(!mesh?.isMesh||mesh.parent!==kit||mesh.geometry.index?.count!==3*t)return;
      const a=mesh.geometry.attributes;
      if(![a.position,a.color,a.normal,a.uv].every(b=>b?.count===n))return;
    }
    const bits=atob(mesa.userData.dryFaces);
    if(bits.length!==1842)return;
    let tag=2166136261;
    for(let i=0;i<bits.length;i++)tag=Math.imul(tag^bits.charCodeAt(i),16777619);
    if((tag>>>0)!==2500330034)return;
    const ix=original.index.array,rest=[],old=[];
    for(let f=0,i=0;i<ix.length;f++,i+=3){
      const out=f<bits.length*8&&(bits.charCodeAt(f>>3)>>(f&7)&1)?old:rest;
      out.push(ix[i],ix[i+1],ix[i+2]);
    }
    if(old.length!==10176)return;
    const subset=ids=>{
      const geo=new T.BufferGeometry();
      for(const [key,a] of Object.entries(original.attributes))geo.setAttribute(key,a);
      geo.setIndex(ids);
      return geo;
    };
    // Remove the dead vertices before cell partitioning. The old dry
    // triangles use the same unmodified attributes until the mine settles.
    const retained=subset(rest);
    if(!compactClippedStone({geometry:retained,userData:{}},51798))return;
    const backup=new T.Mesh(subset(old),ridge.material);
    backup.receiveShadow=ridge.receiveShadow;
    function commit(){
      live.removeEventListener('canyon-junction',commit);
      // The procedural cut still precedes Monument during canyon-junction.
      // WestRim retains the original Navajo Sand even when Adit has contact AO.
      const sand=live.getObjectByName('Monument asset')?.getObjectByName('West skyline')?.material;
      if(!sand?.isMeshStandardMaterial||!sand.map||!sand.normalMap||!sand.roughnessMap||
         spurs.parent!==live||ridge.parent!==owner||owner.parent!==live)return;
      for(const m of [mesa,saddle]){
        m.material=sand;m.receiveShadow=true;m.castShadow=false;
      }
      live.userData.fitWestSaddle?.(saddle);
      live.add(kit);
      spurs.removeFromParent();spurs.geometry.dispose();
      backup.removeFromParent();backup.geometry.dispose();
      rockShadows(kit,live,[mesa,saddle],'High Desert lower rock');
      void staticSpatialBatchSliced(saddle,32,'High Desert return');
    }
    ridge.geometry=retained;original.dispose();
    owner.add(backup);
    if(live.userData.canyonJunction)commit();
    else live.addEventListener('canyon-junction',commit);
  },'8334b88d9bf4');
}
