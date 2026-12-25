import {staticSpatialBatchSliced,retireSpatialBatch} from './spatial-batch.js?v=0.1095.0-dev';
import {formedDivide as proof} from './divide-rain-mask.js?v=0.491.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';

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
    ridge.name='Divide · reshaped Splash rock';
    // Assign metadata before creating cells, as in the other exact static batches.
    const shape={unchangedFaces:keep.length/3,retiredFaces:proof.remove,newFaces:sculpt.index.count/3,boundaryEdges:proof.edges};
    void staticSpatialBatchSliced(ridge,24,'DivideRainSide partition').then(()=>{ridge.userData.divideShape=shape});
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
