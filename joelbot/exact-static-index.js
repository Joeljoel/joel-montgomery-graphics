import * as T from './vendor/three.module.min.js';

// Only explicitly registered, freshly baked, unshared static meshes enter here.
// Keep all original triangles in order and every attribute bit unchanged. The
// original mesh remains complete until a replacement is ready; one bounded job
// at a time so the preparation never blocks a whole frame or builds all scratch
// buffers at once.
let tail=Promise.resolve();
const pause=()=>new Promise(r=>setTimeout(r,0));
export function indexStaticStone(mesh,maxVertices=100000){
  const g=mesh?.geometry,p=g?.attributes.position;
  if(!g||!p||g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||p.count<10000||p.count>maxVertices||p.count%3)return;
  const owner=mesh.parent;if(!owner)return;
  tail=tail.then(()=>pack(mesh,g,owner)).catch(error=>console.warn('Keep original static stone',error));
}
async function pack(mesh,g,owner){
  const N=g.attributes.position.count,attrs=Object.entries(g.attributes),versions=attrs.map(([,a])=>a.version);
  const valid=()=>mesh.parent===owner&&mesh.geometry===g&&!g.index&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
    !g.groups.length&&attrs.every(([key,a],i)=>g.attributes[key]===a&&a.version===versions[i]);
  if(!valid())return;
  if(attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.count!==N||![1,4].includes(a.array.BYTES_PER_ELEMENT)))return;
  const A=attrs.map(([key,a])=>({key,a,raw:a.array.BYTES_PER_ELEMENT===4?new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length):new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),stride:a.itemSize}));
  let clock=performance.now();
  async function slice(){await pause();clock=performance.now();return valid()}
  if(!await slice())return;
  let size=1;while(size<N*1.5)size<<=1;
  const table=new Int32Array(size),rep=new Uint32Array(N),ix=new Uint32Array(N);let n=0;
  for(let v=0;v<N;v++){
    if(v%512===0&&performance.now()-clock>=4&&!await slice())return;
    let hash=2166136261;
    for(const {raw,stride} of A){const j=v*stride;for(let k=0;k<stride;k++)hash=Math.imul(hash^raw[j+k],16777619)}
    let slot=hash&(size-1),id;
    for(;;){
      const hit=table[slot];if(!hit){table[slot]=n+1;rep[n]=v;id=n++;break}
      const u=rep[hit-1];let match=true;
      for(const {raw,stride} of A){const x=v*stride,y=u*stride;for(let j=0;j<stride;j++)if(raw[x+j]!==raw[y+j]){match=false;break}if(!match)break}
      if(match){id=hit-1;break}slot=(slot+1)&(size-1);
    }
    ix[v]=id;
  }
  const before=A.reduce((s,{a})=>s+a.array.byteLength,0),after=A.reduce((s,{a})=>s+n*a.itemSize*a.array.BYTES_PER_ELEMENT,0)+N*(n<=65536?2:4);
  if(before-after<256000||!valid())return;
  if(!await slice())return;
  const next=new T.BufferGeometry();next.name=g.name;next.userData={...g.userData};
  for(const {key,a,raw,stride} of A){
    const copy=new a.array.constructor(n*a.itemSize),dst=copy.BYTES_PER_ELEMENT===4?new Uint32Array(copy.buffer):new Uint8Array(copy.buffer);
    for(let i=0;i<n;i++){
      if(i%512===0&&performance.now()-clock>=4&&!await slice())return;
      const j=rep[i]*stride;for(let k=0;k<stride;k++)dst[i*stride+k]=raw[j+k];
    }
    const attr=new T.BufferAttribute(copy,a.itemSize,a.normalized);attr.name=a.name;attr.usage=a.usage;attr.gpuType=a.gpuType;next.setAttribute(key,attr);
  }
  next.setIndex(new T.BufferAttribute(n<=65536?new Uint16Array(ix):ix,1));
  if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();
  next.boundingSphere=g.boundingSphere.clone();next.boundingBox=g.boundingBox.clone();
  if(!valid())return;
  mesh.geometry=next;g.dispose();
}
