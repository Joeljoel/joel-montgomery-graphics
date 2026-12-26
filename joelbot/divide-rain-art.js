import {compactSettledDivide} from './exact-static-index.js?v=0.1295.0-dev-public';
import {staticSpatialBatchSliced,retireSpatialBatch} from './spatial-batch.js?v=0.1199.0-dev';
import {formedDivide as proof} from './divide-rain-mask.js?v=0.491.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';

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
export function replaceRainRock(ridge,splash,original,material){
  if(!original?.index||original.attributes.position.count!==43036||splash?.length!==43036)return;
  const keep=[],ix=original.index,faceMask=atob(proof.mask);
  if(ix.count!==proof.n*3)return;
  for(let i=0;i<proof.n;i++){
    if(!((faceMask.charCodeAt(i>>3)>>(i&7))&1))
      keep.push(ix.getX(i*3),ix.getX(i*3+1),ix.getX(i*3+2));
  }
  if(ix.count-keep.length!==proof.remove*3||keep.length!==proof.keep*3)return;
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
    void staticSpatialBatchSliced(ridge,24,'DivideRainSide partition').then(root=>{ridge.userData.divideShape=shape;return compactSettledDivide(ridge,root)});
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
