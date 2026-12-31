// Local loading-only sliced variant of the exact solid bake. Keep existing
// synchronous helpers and shared materials untouched. Yield solely during
// the initial world builder; the final mesh/order/attributes are identical.
import * as T from './vendor/three.module.min.js';
import {part,bake as plainBake} from './models.js?v=0.1628.0-dev';
import {replaceStoneForm} from './weathered-stone.js?v=0.491.0-dev';
import {stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

function* plainBakeSteps(g){
  // Common solid geometry has only position/normal/UV (and optional
  // overwritten colour). Write exactly the same expanded/transformed vertices
  // directly into the final three buffers instead of expanding UVs then
  // cloning and merging every separate object. Keep the old path for all
  // uncommon attributes, morphs, normalized/interleaved storage.
  const sources=g.children.filter(m=>m.isMesh&&!m.material.map&&!m.material.isMeshBasicMaterial);
  const plain=a=>a&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize===3&&a.array instanceof Float32Array;
  if(sources.length&&sources.every(m=>{
    const geo=m.geometry,a=geo.attributes;
    return plain(a.position)&&plain(a.normal)&&a.position.count===a.normal.count&&
      !Object.keys(geo.morphAttributes).length&&Object.keys(a).every(k=>['position','normal','uv','color'].includes(k))&&
      (!geo.index||!geo.index.normalized&&!geo.index.isInterleavedBufferAttribute)&&m.material.color?.isColor;
  })){
    const count=sources.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.attributes.position.count),0);
    const position=new Float32Array(count*3),normal=new Float32Array(count*3),color=new Float32Array(count*3),v=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix3();
    let off=0;
    for(const m of sources){
      m.updateMatrix();
      const geo=m.geometry,p=geo.attributes.position,q=geo.attributes.normal,index=geo.index,limit=index?.count??p.count;
      // Three's original applyMatrix4/applyNormalMatrix operations are kept,
      // including normalization and Float32 rounding at the write.
      matrix.getNormalMatrix(m.matrix);
      const tint=m.material.color;
      for(let i=0;i<limit;i++){
        if(i%2048===0)yield;
        const at=index?index.getX(i):i;
        v.fromBufferAttribute(p,at).applyMatrix4(m.matrix);
        n.fromBufferAttribute(q,at).applyNormalMatrix(matrix);
        position[off]=v.x;normal[off]=n.x;color[off++]=tint.r;
        position[off]=v.y;normal[off]=n.y;color[off++]=tint.g;
        position[off]=v.z;normal[off]=n.z;color[off++]=tint.b;
      }
      g.remove(m);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(position,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('color',new T.BufferAttribute(color,3));
    return part(g,geo,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
  }
  return plainBake(g); // preserve uncommon-attribute fallback exactly.
}
export function* shellBakeSteps(group,family='Park rock and untouched furnishings',replacement=null){
  const pieces=[];
  let total=0,active=false,oldGeo=0,formed=0,parts=0;const variants={};
  for(const m of group.children){
    if(!m.isMesh||m.material.map||m.material.isMeshBasicMaterial)continue;
    const k=m.userData.splashRock||0;
    yield;const sculpt=replaceStoneForm(m,k,m.userData.splashRockSides,family);
    if(sculpt){formed+=sculpt.next;oldGeo+=sculpt.prior;parts++;variants[sculpt.role]=(variants[sculpt.role]||0)+1;}
    // plainBake only merges geometry with identical attributes. Keep the
    // authored tint as a sidecar and apply it to the merged vertex colours.
    if(sculpt)m.geometry.deleteAttribute('bedrock');
    const c=m.geometry.index?.count??m.geometry.attributes.position.count;
    pieces.push([c,k,m.userData.splashRockSides?m.geometry:null,sculpt]);total+=c;active||=k>0;
  }
  yield;const m=yield* plainBakeSteps(group);
  yield;
  if(m&&replacement)m.material=replacement;
  if(!active||!m||m.geometry.attributes.position.count!==total)return m;
  const mask=new Uint8Array(total);
  let off=0;
  const pigments=m.geometry.attributes.color;
  for(const [n,k,g,sculpt] of pieces){
    if(sculpt)for(let i=0;i<n;i++){
      if(i%2048===0)yield;
      const a=off+i,t=sculpt.bed.getX(sculpt.indices.getX(i));
      pigments.setXYZ(a,pigments.getX(a)*t,pigments.getY(a)*t,pigments.getZ(a)*t);
    }
    if(k&&!g)mask.fill(k,off,off+n);
    if(k&&g)for(let i=0;i<n;i++){
      if(i%2048===0)yield;
      if(Math.abs(g.attributes.normal.getY(g.index?.getX(i)??i))<.55)mask[off+i]=k;
    }
    off+=n;
  }
  if(parts)m.userData.formedStone={oldTriangles:oldGeo/3,newTriangles:formed/3,parts,variants};
  yield;return stoneSkin(m,mask,family,undefined,.64,true);
}
