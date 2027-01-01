import * as T from './vendor/three.module.min.js';

// Only explicitly registered, freshly baked, unshared static meshes enter here.
// Keep all original triangles in order and every attribute bit unchanged. The
// original mesh remains complete until a replacement is ready; one bounded job
// at a time so the preparation never blocks a whole frame or builds all scratch
// buffers at once.
let tail=Promise.resolve();
const pause=()=>new Promise(r=>setTimeout(r,0));
export function indexStaticStone(mesh,maxVertices=100000,minSaved=256000,{keepLazyBox=false}={}){
  const g=mesh?.geometry,p=g?.attributes.position;
  if(!g||!p||g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||p.count<10000||p.count>maxVertices||p.count%3)return;
  const owner=mesh.parent;if(!owner)return;
  tail=tail.then(()=>pack(mesh,g,owner,null,minSaved,null,false,false,keepLazyBox)).catch(error=>console.warn('Keep original static stone',error));
  return tail;
}
// Explicitly fitted, completed scenery fixtures which are too small for the
// general stone index threshold. Each has a private immutable vertex buffer.
export function indexSmallFixed(mesh,source){
  const g=mesh?.geometry,p=g?.attributes.position,owner=mesh?.parent;
  if(!owner||!g||!p||g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||p.count%3)return;
  const allowed=(mesh.name==='Sandstone · Canopy spill backing and lagoon shelves'&&p.count===20148)||
    (mesh.name==='Sandstone · Canopy linked arch · rock shelves only'&&p.count===8928)||
    (owner.name==='Palm tower frame'&&p.count===9744)||
    (owner.name==='Palm station rail and roof'&&p.count===14184)||
    (mesh.name==='Sandstone · Canopy Court rocky outcrops, bluffs and seams'&&p.count===8460)||
    (mesh.name==='Tutorial gate · stone surround'&&p.count===9180)||
    (mesh.userData.outletMasonry===true&&[11964,15420,15348].includes(p.count))||
    (mesh.userData.fixedDetailIndex===true&&[14328,11628,22716,11124,10116].includes(p.count));
  // Direct bake results only. The hatch animates its parent, never its vertices.
  const fixture=(source==='Pond hatch door'&&p.count===6300)||
    (source==='West terrace ironwork'&&p.count===7920)||
    (source==='Canyon gate frame'&&[7056,11700].includes(p.count))||
    (source==='Pump cabin frame'&&p.count===8064)||
    (source==='Pump hall roof'&&p.count===5868);
  if(fixture){
    if(owner.children.length!==1||owner.children[0]!==mesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||
       Object.keys(g.attributes).length!==3||['position','normal','color'].some(key=>{
         const a=g.attributes[key];
         return !a||a.version||a.usage!==T.StaticDrawUsage||a.itemSize!==3||!(a.array instanceof Float32Array)||a.normalized||a.isInstancedBufferAttribute;
       }))return;
    // At most 11,700 corners, inside the sliced builder. Finish before
    // first upload, keeping the geometry identity and its lazy bounds.
    return pack(mesh,g,owner,null,50000,null,false,true).catch(error=>console.warn('Keep original fixture bake',error));
  }
  // The Canopy builder registers this single finished sandstone cell by key.
  // Its bake owns all four streams and has no split draw or secondary mesh.
  const canopyCell=source==='Canopy Court cell 4,-3';
  const admitsCanopyCell=()=>{
    if(mesh.constructor!==T.Mesh||owner.children.length!==1||owner.children[0]!==mesh||
       mesh.name!=='Sandstone · Canopy Court rocky outcrops, bluffs and seams'||
       mesh.userData.stoneFamily!=='Canopy Court rocky outcrops, bluffs and seams'||
       mesh.userData.stoneSamples!==2700||!mesh.material?.isMeshPhongMaterial||
       !mesh.castShadow||!mesh.receiveShadow||
       mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
       mesh.onAfterRender!==T.Object3D.prototype.onAfterRender||
       Object.keys(g.attributes).length!==4||Object.keys(g.morphAttributes).length||g.morphTargetsRelative)return false;
    return ['position','normal','color','ssKind'].every(key=>{
      const mask=key==='ssKind',width=mask?1:3,a=g.attributes[key];
      return a?.constructor===T.BufferAttribute&&a.count===6102&&a.itemSize===width&&
        a.array instanceof (mask?Uint8Array:Float32Array)&&a.array.length===6102*width&&
        !a.normalized&&a.usage===T.StaticDrawUsage&&a.version===(key==='normal'?1:0);
    });
  };
  if(canopyCell?!admitsCanopyCell():!allowed)return;
  const trace=globalThis.__assetTrace;if(trace)trace.pending++;
  tail=tail.then(()=>canopyCell
    ?pack(mesh,g,owner,null,100000,null,false,false,true,{admitted:admitsCanopyCell,keepLazySphere:true})
    :pack(mesh,g,owner,null,100000)).catch(error=>console.warn('Keep original fixed fixture',error)).finally(()=>{if(trace)trace.pending--});
  return tail;
}
// Whole source and exact spatial cells share one immutable vertex buffer.
// Prepare a replacement without changing live draws; remap each cell's
// existing index sequence, then commit all geometries together.
export function indexStaticStoneBatch(mesh,root,maxVertices=200000){
  const g=mesh?.geometry,p=g?.attributes.position;
  if(!mesh?.parent||!g||!p||p.count>maxVertices||p.count<9000||p.count%3||g.index||g.groups.length||
     g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return;
  if(root&&(root.spatialSource!==mesh||root.parent!==mesh.parent))return;
  const owner=mesh.parent;
  tail=tail.then(()=>pack(mesh,g,owner,root)).catch(error=>console.warn('Keep original static batch',error));
  return tail;
}
// Only the complete, already-fitted Basin shell is allowed to compact an
// indexed source with shared exact spatial cells. Earlier art callbacks
// still depend on original source vertex offsets and never enter here.
export function indexSettledShell(mesh,root){
  const g=mesh?.geometry,p=g?.attributes.position,i=g?.index;
  // Lift planters and service conduits now live in the crossing wall batches.
  if(!mesh?.parent||mesh.name!=='Sandstone · Basin Plaza rock banking and wave toes'||!((p?.count===334395&&i?.count===334215)||(p?.count===309315&&i?.count===309135))||
     root?.spatialSource!==mesh||root.parent!==mesh.parent||root.userData.spatialTriangles*3!==i.count||g.groups.length||
     g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return;
  const owner=mesh.parent,trace=globalThis.__assetTrace;if(trace)trace.pending++;
  tail=tail.then(()=>pack(mesh,g,owner,root,2000000,i)).catch(error=>console.warn('Keep original settled shell',error)).finally(()=>{if(trace)trace.pending--});
  return tail;
}
// Only these two permanently trimmed Divide pieces: partition first, then
// compact referenced vertices and swap all exact shared cell buffers at once.
// Their original source sphere must survive the partitioner's bound rebuild.
export function compactSettledDivide(mesh,root){
  const g=mesh?.geometry,p=g?.attributes.position,i=g?.index;
  if(!mesh?.parent||!((mesh.name==='Divide · reshaped Splash rock'&&p?.count===51798&&i?.count===76698)||
     (mesh.name==='Foliage'&&mesh.parent.name==='Divide asset'&&p?.count===55194&&i?.count===58662))||
     root?.spatialSource!==mesh||root.parent!==mesh.parent||root.userData.spatialTriangles*3!==i.count||
     g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return;
  const owner=mesh.parent,trace=globalThis.__assetTrace;if(trace)trace.pending++;
  tail=tail.then(()=>pack(mesh,g,owner,root,200000,i,true)).catch(error=>console.warn('Keep original settled Divide',error)).finally(()=>{if(trace)trace.pending--});
  return tail;
}
// The source and spatial cells of these two entirely installed fixed
// terrain sheets share all original attributes. Retire unused vertices
// only after the exact partition was completed.
export function compactSettledTerrain(mesh,root){
  const g=mesh?.geometry,p=g?.attributes.position,i=g?.index;
  if(!mesh?.parent||!((mesh.name==='Canopy Court terrain'&&p?.count===27400&&i?.count===127584)||
     (mesh.name==='WestOutcrop'&&p?.count===24078&&i?.count===119064))||
     root?.spatialSource!==mesh||root.parent!==mesh.parent||root.userData.spatialTriangles*3!==i.count||
     g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return Promise.resolve(false);
  const owner=mesh.parent,trace=globalThis.__assetTrace;if(trace)trace.pending++;
  tail=tail.then(()=>pack(mesh,g,owner,root,120000,i,true)).catch(error=>console.warn('Keep original terrain',error)).finally(()=>{if(trace)trace.pending--});
  return tail.then(()=>mesh.geometry!==g);
}
async function pack(mesh,g,owner,root=null,minSaved=256000,sourceIndex=null,referencedOnly=false,freshBake=false,keepLazyBox=false,{admitted,keepLazySphere=false}={}){
  const N=g.attributes.position.count,attrs=Object.entries(g.attributes),versions=attrs.map(([,a])=>a.version);
  const sourceVersion=sourceIndex?.version;
  const cells=root?root.children.map(cell=>({cell,geo:cell.geometry,index:cell.geometry.index,version:cell.geometry.index?.version})):null;
  const validCells=()=>!root||root.parent===owner&&root.spatialSource===mesh&&root.children.length===cells.length&&
    cells.every(({cell,geo,index,version},i)=>root.children[i]===cell&&cell.geometry===geo&&geo.index===index&&index&&index.version===version&&
      geo.drawRange.start===0&&geo.drawRange.count===Infinity&&!geo.groups.length&&
      attrs.every(([key,a])=>geo.attributes[key]===a));
  const valid=()=>(!admitted||admitted())&&validCells()&&mesh.parent===owner&&mesh.geometry===g&&g.index===sourceIndex&&sourceIndex?.version===sourceVersion&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
    !g.groups.length&&attrs.every(([key,a],i)=>g.attributes[key]===a&&a.version===versions[i]);
  if(!valid())return;
  const widths=mesh.name==='WestOutcrop'&&referencedOnly?[1,2,4]:[1,4];
  if(attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.count!==N||!widths.includes(a.array.BYTES_PER_ELEMENT)))return;
  const rawType=a=>a.BYTES_PER_ELEMENT===4?Uint32Array:a.BYTES_PER_ELEMENT===2?Uint16Array:Uint8Array;
  const A=attrs.map(([key,a])=>({key,a,raw:new (rawType(a.array))(a.array.buffer,a.array.byteOffset,a.array.length),stride:a.itemSize}));
  let clock=performance.now();
  async function slice(){await pause();clock=performance.now();return valid()}
  if(!freshBake&&!await slice())return;
  // Direct index reads only when the standard non-normalized accessor
  // is exactly the underlying unsigned integer element.
  const rawIndex=i=>i&&!i.isInterleavedBufferAttribute&&!i.normalized&&i.itemSize===1&&
    i.getX===T.BufferAttribute.prototype.getX&&(i.array instanceof Uint16Array||i.array instanceof Uint32Array)?i.array:null;
  const sourceRaw=rawIndex(sourceIndex);
  let used=null;
  if(referencedOnly){
    if(!sourceIndex)return;
    used=new Uint8Array(N);
    for(let i=0;i<sourceIndex.count;i++){
      if(i%2048===0&&performance.now()-clock>=4&&!await slice())return;
      const v=sourceRaw?sourceRaw[i]:sourceIndex.getX(i);if(v>=N)return;used[v]=1;
    }
  }
  let size=1;while(size<N*1.5)size<<=1;
  const table=new Int32Array(size),rep=new Uint32Array(N),ix=freshBake?new Uint16Array(N):new Uint32Array(N);let n=0;
  // Most fixed mesh bakes are three Float32 vec3 streams. Preserve the
  // existing attribute order, raw words, FNV operations and collision checks,
  // but avoid generic attribute/stride iteration for this exact layout.
  // The same format may append a one-byte semantic stone mask.
  const masked=A.length===4&&A[3].raw instanceof Uint8Array&&A[3].stride===1;
  const triple=(A.length===3||masked)&&A.slice(0,3).every(({raw,stride})=>raw instanceof Uint32Array&&stride===3);
  const P=triple?A[0].raw:null,Q=triple?A[1].raw:null,U=triple?A[2].raw:null,M=masked?A[3].raw:null;
  for(let v=0;v<N;v++){
    if(v%512===0&&!freshBake&&performance.now()-clock>=4&&!await slice())return;
    if(used&&!used[v])continue;
    let hash=2166136261;
    if(triple){
      const j=v*3;
      hash=Math.imul(hash^P[j],16777619);hash=Math.imul(hash^P[j+1],16777619);hash=Math.imul(hash^P[j+2],16777619);
      hash=Math.imul(hash^Q[j],16777619);hash=Math.imul(hash^Q[j+1],16777619);hash=Math.imul(hash^Q[j+2],16777619);
      hash=Math.imul(hash^U[j],16777619);hash=Math.imul(hash^U[j+1],16777619);hash=Math.imul(hash^U[j+2],16777619);
      if(masked)hash=Math.imul(hash^M[v],16777619);
    }else for(const {raw,stride} of A){const j=v*stride;for(let k=0;k<stride;k++)hash=Math.imul(hash^raw[j+k],16777619)}
    let slot=hash&(size-1),id;
    for(;;){
      const hit=table[slot];if(!hit){table[slot]=n+1;rep[n]=v;id=n++;break}
      const u=rep[hit-1];let match=true;
      if(triple){
        const x=v*3,y=u*3;
        match=P[x]===P[y]&&P[x+1]===P[y+1]&&P[x+2]===P[y+2]&&
          Q[x]===Q[y]&&Q[x+1]===Q[y+1]&&Q[x+2]===Q[y+2]&&
          U[x]===U[y]&&U[x+1]===U[y+1]&&U[x+2]===U[y+2]&&(!masked||M[v]===M[u]);
      }else for(const {raw,stride} of A){const x=v*stride,y=u*stride;for(let j=0;j<stride;j++)if(raw[x+j]!==raw[y+j]){match=false;break}if(!match)break}
      if(match){id=hit-1;break}slot=(slot+1)&(size-1);
    }
    ix[v]=id;
  }
  const before=A.reduce((s,{a})=>s+a.array.byteLength,0)+(sourceIndex?.array.byteLength??0),after=A.reduce((s,{a})=>s+n*a.itemSize*a.array.BYTES_PER_ELEMENT,0)+(sourceIndex?.count??N)*(n<=65536?2:4);
  if(before-after<minSaved||!valid())return;
  if(!freshBake&&!await slice())return;
  const next=freshBake?null:new T.BufferGeometry(),prepared=freshBake?{}:null;
  if(next){next.name=g.name;next.userData={...g.userData}}
  for(const {key,a,raw,stride} of A){
    const copy=new a.array.constructor(n*a.itemSize),dst=new (rawType(copy))(copy.buffer);
    for(let i=0;i<n;i++){
      if(i%512===0&&!freshBake&&performance.now()-clock>=4&&!await slice())return;
      const j=rep[i]*stride,k=i*stride;
      if(stride===3){dst[k]=raw[j];dst[k+1]=raw[j+1];dst[k+2]=raw[j+2]}
      else if(stride===1)dst[i]=raw[j];
      else for(let a=0;a<stride;a++)dst[k+a]=raw[j+a];
    }
    // This authored Divide vegetation was loaded from normalized byte
    // vertex colors and normals. After its final exact remap, restore that
    // original representation only when every Float32 value round-trips.
    // Source and cells retain a single shared immutable attribute each.
    let data=copy,normalized=a.normalized;
    if(mesh.name==='Foliage'&&owner.name==='Divide asset'&&mesh.material.name==='Plant colour'&&N===55194&&n===46704&&referencedOnly&&sourceIndex?.count===58662&&copy instanceof Float32Array&&!a.normalized&&
       (key==='color'&&stride===4||key==='normal'&&stride===3)){
      const signed=key==='normal',den=signed?127:255,bytes=new (signed?Int8Array:Uint8Array)(copy.length);
      let exact=true;
      for(let i=0;i<copy.length;i++){
        if(i%8192===0&&performance.now()-clock>=4&&!await slice())return;
        const v=copy[i],q=Math.round(v*den);
        if(q<(signed?-den:0)||q>den||!Object.is(Math.fround(q/den),v)){exact=false;break}
        bytes[i]=q;
      }
      if(exact){data=bytes;normalized=true;}
    }
    const attr=new T.BufferAttribute(data,a.itemSize,normalized);attr.name=a.name;attr.usage=a.usage;attr.gpuType=a.gpuType;
    if(freshBake)prepared[key]=attr;else next.setAttribute(key,attr);
  }
  if(freshBake){
    const index=new T.BufferAttribute(ix,1);
    if(!valid())return;
    g.attributes=prepared;g.setIndex(index);
    return;
  }
  if(sourceIndex){
    const ids=new (n<=65536?Uint16Array:Uint32Array)(sourceIndex.count);
    for(let i=0;i<ids.length;i++){
      if(i%2048===0&&performance.now()-clock>=4&&!await slice())return;
      const orig=sourceRaw?sourceRaw[i]:sourceIndex.getX(i);if(orig>=N)return;ids[i]=ix[orig];
    }
    next.setIndex(new T.BufferAttribute(ids,1));
  }else next.setIndex(new T.BufferAttribute(n<=65536?new Uint16Array(ix):ix,1));
  if(!g.boundingSphere&&!keepLazySphere)g.computeBoundingSphere();
  // A new box would change works-occlusion's choice of world bounds.
  if(!g.boundingBox&&!sourceIndex&&!keepLazyBox)g.computeBoundingBox();
  next.boundingSphere=g.boundingSphere?.clone()??null;next.boundingBox=g.boundingBox?.clone()??null;
  if(!valid())return;
  const replacements=[];
  if(cells)for(const {cell,geo,index} of cells){
    if(performance.now()-clock>=4&&!await slice())return;
    const ids=new (n<=65536?Uint16Array:Uint32Array)(index.count);
    let max=0;const cellRaw=rawIndex(index);
    for(let i=0;i<ids.length;i++){
      if(i%2048===0&&performance.now()-clock>=4&&!await slice())return;
      const orig=cellRaw?cellRaw[i]:index.getX(i);if(orig>=N||used&&!used[orig])return;const q=ix[orig];ids[i]=q;max=Math.max(max,q);
    }
    const child=new T.BufferGeometry();child.name=geo.name;child.userData={...geo.userData};
    for(const [key,a] of Object.entries(next.attributes))child.setAttribute(key,a);
    child.setIndex(new T.BufferAttribute(max<=65535&&ids.BYTES_PER_ELEMENT===4?new Uint16Array(ids):ids,1));
    child.boundingBox=geo.boundingBox?.clone()??null;child.boundingSphere=geo.boundingSphere?.clone()??null;
    replacements.push({cell,old:geo,child});
  }
  if(!valid())return;
  // All old source/cell attributes remain untouched until this synchronous commit.
  mesh.geometry=next;
  for(const {cell,child} of replacements)cell.geometry=child;
  for(const {old} of replacements)old.dispose();
  g.dispose();
}

// Two already-trimmed, privately owned sandstone meshes retain vertices
// abandoned by their clipped triangles. Remap referenced vertices in
// original ascending order; keep index order, stored attributes and bounds.
// Run before either mesh is published/rendered or its planting survey begins.
export function compactClippedStone(mesh,expected,minRemoved=5000){
  const steps=compactClippedStoneSteps(mesh,expected,minRemoved);
  let step;do{step=steps.next()}while(!step.done);
  return step.value;
}

// Only privately staged meshes may pause. Publish the new buffers together.
export function* compactClippedStoneSteps(mesh,expected,minRemoved=5000){
  const g=mesh?.geometry,p=g?.attributes.position,ix=g?.index,attrs=g&&Object.entries(g.attributes);
  if(!g||!p||p.count!==expected||!ix||ix.count%3||ix.isInterleavedBufferAttribute||
     g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length||
     attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.count!==p.count||![1,4].includes(a.array.BYTES_PER_ELEMENT)))return false;
  const N=p.count,used=new Uint8Array(N),map=new Int32Array(N);map.fill(-1);
  for(let start=0;start<ix.count;start+=2048){
    yield;
    for(let i=start,end=Math.min(start+2048,ix.count);i<end;i++){
      const v=ix.array[i];if(v>=N)return false;used[v]=1;
    }
  }
  let count=0,spine=0;const first=mesh.userData.spineFirst;
  for(let start=0;start<N;start+=1024){
    yield;
    for(let i=start,end=Math.min(start+1024,N);i<end;i++)if(used[i]){
      map[i]=count++;if(Number.isInteger(first)&&i<first)spine++;
    }
  }
  if(count===N||count===0||count>65536||N-count<minRemoved)return false;
  // Keep the prior broad-phase envelopes even when unused extremes disappear.
  if(!g.boundingBox){yield;g.computeBoundingBox()}
  if(!g.boundingSphere){yield;g.computeBoundingSphere()}
  const next=[];
  for(const [key,a] of attrs){
    const copy=new a.array.constructor(count*a.itemSize),Raw=a.array.BYTES_PER_ELEMENT===4?Uint32Array:Uint8Array;
    const src=new Raw(a.array.buffer,a.array.byteOffset,a.array.length),dst=new Raw(copy.buffer),stride=a.itemSize;
    for(let start=0;start<N;start+=1024){
      yield;
      for(let i=start,end=Math.min(start+1024,N);i<end;i++)if(used[i]){
        const from=i*stride,to=map[i]*stride;for(let j=0;j<stride;j++)dst[to+j]=src[from+j];
      }
    }
    const attr=new T.BufferAttribute(copy,stride,a.normalized);attr.name=a.name;attr.usage=a.usage;attr.gpuType=a.gpuType;next.push([key,attr]);
  }
  const ids=new Uint16Array(ix.count);
  for(let start=0;start<ids.length;start+=2048){
    yield;
    for(let i=start,end=Math.min(start+2048,ids.length);i<end;i++)ids[i]=map[ix.array[i]];
  }
  for(const [key,a] of next)g.setAttribute(key,a);
  g.setIndex(new T.BufferAttribute(ids,1));if(Number.isInteger(first))mesh.userData.spineFirst=spine;
  return true;
}


// The fitted turbine back wall permanently replaces the old terrace tail.
// Copy only the already-drawn vertex prefix, once that replacement is in.
// Preserve the original broad-phase sphere and every surviving attribute.
export function trimSettledTerrace(mesh,cutoff){
  const g=mesh?.geometry,p=g?.attributes.position,owner=mesh?.parent;
  if(!owner||mesh.name!=="West terrace · planted sandstone"||p?.count!==134028||cutoff!==117072||
     g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==cutoff||Object.keys(g.morphAttributes).length)return;
  const attrs=Object.entries(g.attributes),versions=attrs.map(([,a])=>a.version),trace=globalThis.__assetTrace;
  if(attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.count!==p.count))return;
  const valid=()=>mesh.parent===owner&&mesh.geometry===g&&!g.index&&!g.groups.length&&g.drawRange.start===0&&
    g.drawRange.count===cutoff&&attrs.every(([k,a],i)=>g.attributes[k]===a&&a.version===versions[i]);
  if(trace)trace.pending++;
  tail=tail.then(async()=>{
    await pause();if(!valid())return;
    const next=new T.BufferGeometry();next.name=g.name;next.userData={...g.userData};
    for(const [name,a] of attrs){
      const c=a.array.slice(0,cutoff*a.itemSize),b=new T.BufferAttribute(c,a.itemSize,a.normalized);
      b.name=a.name;b.usage=a.usage;b.gpuType=a.gpuType;next.setAttribute(name,b);
      await pause();if(!valid())return;
    }
    if(!g.boundingSphere)g.computeBoundingSphere();
    next.boundingSphere=g.boundingSphere.clone();next.boundingBox=g.boundingBox?.clone()??null;next.setDrawRange(0,cutoff);
    if(valid()){mesh.geometry=next;g.dispose()}
  }).catch(error=>console.warn("Keep original terrace prefix",error)).finally(()=>{if(trace)trace.pending--});
  return tail;
}
