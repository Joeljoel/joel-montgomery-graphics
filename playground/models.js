import {coat,finishBatch} from './enemy-finishes.js?v=0.386.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {animateRobot} from './animation.js?v=0.1731.0-dev';
import {finish} from './lighting.js';
import {glbFace,proceduralVisor} from './enemy-face.js?v=0.323.0-dev';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const sphere=new T.SphereGeometry(1,24,16);
const cube=new T.BoxGeometry();
const materials=new Map();
export function paint(color){
  if(color.isMaterial)return color;
  if(!materials.has(color))materials.set(color,new T.MeshPhongMaterial({color,shininess:48,specular:0x474747}));
  return materials.get(color);
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  parent.add(g);g.position.set(x,y,z);
  return g;
}
export function part(parent,geometry,color,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,paint(color));
  m.position.set(x,y,z);parent.add(m);
  m.castShadow=m.receiveShadow=true;
  return m;
}
export function ball(g,c,x,y,z,w,h=w,d=w){
  const m=part(g,sphere,c,x,y,z);
  m.scale.set(w,h,d);return m;
}
export function box(g,c,x,y,z,w,h,d,r=0){
  const m=part(g,r?new RoundedBoxGeometry(w,h,d,2,r):cube,c,x,y,z);
  if(!r)m.scale.set(w,h,d);
  return m;
}
export function rod(g,c,x,y,z,r,h,r2=r){
  return part(g,new T.CylinderGeometry(r,r2,h,20),c,x,y,z);
}
export function ring(g,c,x,y,z,r,t){
  return part(g,new T.TorusGeometry(r,t,10,36),c,x,y,z);
}
export function tube(g,c,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return part(g,new T.TubeGeometry(path,points.length*5,r,10,false),c);
}
// Compact only the known rigid, freshly baked prototypes before any clones
// or GPU upload. Compare all vertex bits, not rounded coordinates, and retain
// the original ordered index stream and broad-phase bounds.
export function indexRigidModel(g,expected){
  const N=g?.attributes.position?.count,attrs=Object.entries(g?.attributes??{});
  if(N!==expected||g.index||N%3||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.count!==N||a.array.BYTES_PER_ELEMENT!==4))return g;
  const A=attrs.map(([key,a])=>({key,a,raw:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),stride:a.itemSize}));
  let size=1;while(size<N*1.5)size<<=1;
  const table=new Int32Array(size),rep=new Uint32Array(N),ids=new Uint16Array(N);let n=0;
  for(let v=0;v<N;v++){
    let h=2166136261;
    for(const {raw,stride} of A)for(let k=0;k<stride;k++)h=Math.imul(h^raw[v*stride+k],16777619);
    let slot=h&(size-1);
    for(;;){
      const hit=table[slot];
      if(!hit){table[slot]=n+1;rep[n]=v;ids[v]=n++;break}
      const u=rep[hit-1];let same=true;
      for(const {raw,stride} of A){for(let k=0;k<stride;k++)if(raw[v*stride+k]!==raw[u*stride+k]){same=false;break}if(!same)break}
      if(same){ids[v]=hit-1;break}slot=(slot+1)&(size-1);
    }
  }
  if((N-n)*A.reduce((sum,{stride})=>sum+stride*4,0)<=ids.byteLength)return g;
  if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere)g.computeBoundingSphere();
  for(const {key,a,raw,stride} of A){
    const copy=new a.array.constructor(n*stride),dst=new Uint32Array(copy.buffer);
    for(let i=0;i<n;i++)for(let k=0;k<stride;k++)dst[i*stride+k]=raw[rep[i]*stride+k];
    const next=new T.BufferAttribute(copy,stride,a.normalized);next.name=a.name;next.usage=a.usage;next.gpuType=a.gpuType;g.setAttribute(key,next);
  }
  g.setIndex(new T.BufferAttribute(ids,1));return g;
}

function plainBakeVector(a){
  const proto=T.BufferAttribute.prototype;
  return !a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize===3&&
    a.array instanceof Float32Array&&a.array.length===a.count*3&&
    a.getX===proto.getX&&a.getY===proto.getY&&a.getZ===proto.getZ;
}

// Keep source indices on explicitly selected rigid bakes. Each child has
// its own transform and tint, so never share vertices across children.
// Visit referenced vertices in first-use order, including only the used
// pole vertices of spheres. This keeps the original lazy bounds exact.
function rigidBakePlan(sources,count){
  const index=new Uint16Array(count),seen=new Uint16Array(1024);
  // order maps each output vertex to its child-local input. ends marks
  // the slice for each child. Only index survives construction.
  const order=new Uint16Array(Math.min(count,65535)),ends=[];
  let size=0,at=0;
  for(const {geometry:g} of sources){
    const n=g.attributes.position.count,i=g.index;
    if(n>seen.length||size+n>65535||!plainBakeVector(g.attributes.position)||!plainBakeVector(g.attributes.normal))return null;
    if(!i){
      for(let j=0;j<n;j++){order[size]=j;index[at++]=size++}
      ends.push(size);
      continue;
    }
    if(i.itemSize!==1||i.getX!==T.BufferAttribute.prototype.getX||!(i.array instanceof Uint16Array))return null;
    seen.fill(0,0,n);
    for(let j=0;j<i.count;j++){
      const v=i.array[j];
      if(v>=n)return null;
      // One-based so zero means unseen. Never emit restart index 65535.
      if(!seen[v]){order[size]=v;seen[v]=++size}
      index[at++]=seen[v]-1;
    }
    ends.push(size);
  }
  return at===count&&size*36+index.byteLength<count*36?{size,index,order,ends}:null;
}

// Bake fixed parts in local space, preserving movable joints as separate groups.
export function bake(g,expectedCorners=0){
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
    const plan=expectedCorners===count&&count>0?rigidBakePlan(sources,count):null;
    const size=plan?.size??count;
    const position=new Float32Array(size*3),normal=new Float32Array(size*3),color=new Float32Array(size*3),v=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix3();
    let off=0,piece=0;
    for(const m of sources){
      m.updateMatrix();
      const geo=m.geometry,p=geo.attributes.position,q=geo.attributes.normal,index=geo.index,limit=index?.count??p.count;
      // Three's original applyMatrix4/applyNormalMatrix operations are kept,
      // including normalization and Float32 rounding at the write.
      matrix.getNormalMatrix(m.matrix);
      const tint=m.material.color;
      const rawIndex=plan?plan.order:
        index&&!index.normalized&&!index.isInterleavedBufferAttribute&&index.itemSize===1&&index.getX===T.BufferAttribute.prototype.getX&&(index.array instanceof Uint16Array||index.array instanceof Uint32Array)?index.array:null;
      if(plainBakeVector(p)&&plainBakeVector(q)&&(!index||rawIndex)){
        const E=m.matrix.elements,F=matrix.elements,P=p.array,Q=q.array;
        const cached=!plan&&!!index&&p.count>=48&&limit>=p.count*2;
        const pv=cached?new Float32Array(p.count*3):position,nv=cached?new Float32Array(p.count*3):normal;
        const vertices=plan?plan.ends[piece++]:cached?p.count:limit;
        for(let j=plan?off/3:0;j<vertices;j++){
          const a=(cached||!rawIndex?j:rawIndex[j])*3,b=cached?j*3:off;
          const x=P[a],y=P[a+1],z=P[a+2],w=1/(E[3]*x+E[7]*y+E[11]*z+E[15]);
          pv[b]=(E[0]*x+E[4]*y+E[8]*z+E[12])*w;
          pv[b+1]=(E[1]*x+E[5]*y+E[9]*z+E[13])*w;
          pv[b+2]=(E[2]*x+E[6]*y+E[10]*z+E[14])*w;
          const nx=Q[a],ny=Q[a+1],nz=Q[a+2],u=F[0]*nx+F[3]*ny+F[6]*nz,vv=F[1]*nx+F[4]*ny+F[7]*nz,qq=F[2]*nx+F[5]*ny+F[8]*nz;
          const k=1/(Math.sqrt(u*u+vv*vv+qq*qq)||1);
          nv[b]=u*k;nv[b+1]=vv*k;nv[b+2]=qq*k;
          if(!cached){color[off++]=tint.r;color[off++]=tint.g;color[off++]=tint.b}
        }
        if(cached)for(let i=0;i<limit;i++){
          let k=rawIndex[i]*3;
          position[off]=pv[k];normal[off]=nv[k++];color[off++]=tint.r;
          position[off]=pv[k];normal[off]=nv[k++];color[off++]=tint.g;
          position[off]=pv[k];normal[off]=nv[k];color[off++]=tint.b;
        }
        g.remove(m);continue;
      }

      // Transform repeated indexed vertices once before expansion. The Float32
      // write is exactly the same as the final buffer write on the old path.
      if(index&&p.count>=48&&limit>=p.count*2){
        const pv=new Float32Array(p.count*3),nv=new Float32Array(p.count*3);
        for(let j=0,k=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(m.matrix);
          n.fromBufferAttribute(q,j).applyNormalMatrix(matrix);
          pv[k]=v.x;nv[k++]=n.x;pv[k]=v.y;nv[k++]=n.y;pv[k]=v.z;nv[k++]=n.z;
        }
        for(let i=0;i<limit;i++){
          let k=index.getX(i)*3;
          position[off]=pv[k];normal[off]=nv[k++];color[off++]=tint.r;
          position[off]=pv[k];normal[off]=nv[k++];color[off++]=tint.g;
          position[off]=pv[k];normal[off]=nv[k];color[off++]=tint.b;
        }
        g.remove(m);continue;
      }
      for(let i=0;i<limit;i++){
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
    if(plan)geo.setIndex(new T.BufferAttribute(plan.index,1));
    return part(g,geo,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
  }
  const pieces=[];
  for(const m of [...g.children]){
    if(!m.isMesh||m.material.map||m.material.isMeshBasicMaterial)continue;
    m.updateMatrix();
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    geo.deleteAttribute("uv"); // Solid parts only need positions, normals and vertex colours.
    geo.applyMatrix4(m.matrix);
    const colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    pieces.push(geo);g.remove(m);
  }
  if(!pieces.length)return;
  const result=part(g,mergeGeometries(pieces),new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
  return result;
}

const orange=0xff700b, gold=0xffb526, shell=0xfff2d1, boot=0x172a49, rubber=0x283754;
// Only allocate the two-sided pixel display once an idle game starts.
export function hatArcade(screen){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=144;
  const c=canvas.getContext('2d',{alpha:false});
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const display=part(screen,new T.PlaneGeometry(1.34,.69),
    new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,opacity:.93,depthWrite:false}));
  display.material.forceSinglePass=true;
  display.name='Hat arcade';
  display.castShadow=display.receiveShadow=false;
  const ink='#102344',gold='#ffdf44',aqua='#81ffff',suit='#ff8721',red='#ff525f';
  function rect(color,x,y,w,h){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function disc(color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function helmet(x,y){
    rect(suit,x-19,y-12,38,24);rect('#fff3ce',x-15,y-10,34,21);
    rect(ink,x-12,y-8,30,17);
    for(let i=0;i<2;i++)rect(aqua,x-5+12*i,y-5,5,11);
  }
  function reef(t){
    rect('#087baa',0,0,256,144);rect('#13abc3',0,0,256,14);
    rect('#095386',0,107,256,37);
    // Alternate overhead and seabed obstacles with the swimmer's path.
    const phase=t*.47;
    for(let i=0;i<4;i++){
      const x=67+((i+5-phase%4)%4-1)*130;
      if(x< -30||x>286)continue;
      const top=i%2,y=top?0:144,d=top?1:-1;
      rect('#16375f',x-18,y,36,d*32);rect('#28537a',x-13,y,24,d*39);
      rect('#ff7775',x-4,y+d*31,8,d*28);
      rect('#ff7775',x-17,y+d*45,34,d*6);
      for(let j=-1;j<=1;j+=2)rect('#ffa074',x+14*j-3,y+d*48,6,d*(9+j*4));
    }
    const y=72-28*Math.cos(Math.PI*phase);
    for(let i=0;i<5;i++){
      const f=(t*1.24+i/5)%1,x=85+21*f+4*Math.sin(i+t*8),v=y-4-68*f;
      disc(aqua,x,v,3+2*f);disc('#148db8',x,v,1+2*f);
    }
    for(let i=-1;i<=1;i+=2)rect(gold,11,y-4+i*(6+6*Math.sin(t*15)),26,9);
    rect(suit,31,y-9,29,20);rect('#fff9db',34,y-4+8*Math.sin(t*10),18,8);
    helmet(67,y);
    rect(gold,44,y-24,5,26);rect(red,43,y-27,8,8);
  }
  function canyon(t){
    rect('#704481',0,0,256,144);disc('#ffbd68',194,34,22);
    for(let i=0;i<5;i++){
      const x=i*72-t*16%72;
      rect('#ae5261',x,85,58,44);rect('#ae5261',x+8,52+(i+Math.floor(t*16/72))%3*12,32,52);
    }
    rect('#ffa446',0,118,256,26);
    for(let i=0;i<7;i++)rect('#be5327',i*48-t*84%48,126+(i+Math.floor(t*84/48))%2*8,25,5);
    const cycle=t*.83,f=cycle%1,x=263-84*f,y=65+13*Math.sin(cycle*Math.PI);
    if(f<.8){
      disc(ink,x,y,23);disc(red,x,y,20);disc('#fff6bd',x,y,14);disc(red,x,y,7);
      if(f>.19)rect(gold,83+(x-83)*(f-.19)/.61,y-3,16,6);
    }else{
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,r=17+140*(f-.8);
        rect(gold,x+r*Math.cos(a)-4,y+r*Math.sin(a)-4,8,8);
      }
    }
    const step=Math.sin(t*13);
    for(let i=-1;i<=1;i+=2)rect(ink,44+i*step*12,108-Math.max(0,i*step*7),16,10);
    rect(suit,41,76,24,33);rect(red,36,77,33,8);
    rect('#fff3ce',67,y-4,14,10);
    helmet(53,65+2*step);
    rect('#723115',35,31,34,23);rect(gold,35,44,34,5);
    rect('#ec9237',21,49,65,7);
  }
  // v0.391 headwear vignettes. Every scene is a pure function of the idle
  // age, drawn into the same canvas, so a restart replays the same frames.
  function poly(color,...p){
    c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  function line(color,w,x1,y1,x2,y2){
    c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  function oval(color,x,y,rx,ry,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();
  }
  function scan(){
    c.fillStyle='rgba(0,8,32,.18)';
    for(let y=1;y<144;y+=3)c.fillRect(0,y,256,1);
  }
  function burst(color,x,y,f,n=8,r=30){
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+.3,d=6+r*f,s=Math.max(2,7-6*f);
      rect(color,x+d*Math.cos(a)-s/2,y+d*Math.sin(a)-s/2,s,s);
    }
  }
  const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
  // Head 3, Roningasa: still, still, strike. A 1.6 s draw-and-cut beat.
  function samurai(t){
    rect('#2a1747',0,0,256,144);rect('#4c2160',0,52,256,40);
    disc('#ff5d55',188,62,32);
    for(let i=0;i<4;i++)rect('#4c2160',150,66+i*7,80,2+i);
    for(let i=0;i<4;i++){
      const x=i*96-t*9%96;
      rect('#1d0f34',x+18,74,24,44);poly('#1d0f34',x+6,78,x+54,78,x+30,64);
      rect('#1d0f34',x+22,58,16,8);poly('#1d0f34',x+10,62,x+50,62,x+30,49);
    }
    rect('#3c2038',0,116,256,28);rect('#ffb2c6',0,116,256,2);
    for(let i=0;i<9;i++)rect('#2a1530',i*32-t*48%32,126,18,3);
    for(let i=0;i<9;i++){
      const f=(t*.21+i*.137)%1,x=256-f*290+14*Math.sin(t*2+i);
      rect(i%2?'#ffc4d8':'#ff8fb3',x,(i*37+f*150)%118,4,3);
    }
    const u=t/1.6,k=Math.floor(u),f=u-k,high=k%2;
    const strike=smooth((f-.52)/.06),cut=f>.58;
    // The rival runs in, freezes in the cut, then falls apart in halves.
    const m=Math.min(1,f/.58),ey=96-(high?36*Math.sin(Math.PI/2*m):0);
    const ex=270-150*m;
    if(!cut){
      const step=Math.sin(t*16);
      rect('#0c0716',ex-8,ey-14,17,26);rect('#0c0716',ex-6,ey-24,13,11);
      rect('#ff3e57',ex-6,ey-20,9,3);
      for(let i=-1;i<=1;i+=2)rect('#0c0716',ex-5+i*step*5,ey+11,6,9);
    }else{
      const g=(f-.58)/.42,dx=26*g,dy=60*g*g;
      c.globalAlpha=Math.max(0,1-g*1.3);
      rect('#0c0716',ex-8+dx,ey-14-18*g+dy,17,12);rect('#0c0716',ex-6+dx,ey-24-18*g+dy,13,11);
      rect('#0c0716',ex-8+dx*.4,ey-2+dy*.6,17,14);
      c.globalAlpha=1;
      burst('#ffe9a8',ex,ey-8,g,6,24);
    }
    // Hero: lean in and dash during the cut, then settle back.
    const x=64+30*strike*(1-smooth((f-.8)/.2)),y=86-3*strike;
    rect('#0c0716',x-12,y+12,9,17);rect('#0c0716',x+4-6*strike,y+12,9,17);
    rect('#c8263f',x-15,y-4,30,20);rect('#f4e7c4',x-15,y+9,30,5);
    rect('#801932',x-19,y-4,6,14);rect('#801932',x+13,y-4,6,14);
    helmet(x,y-22);
    poly('#f0c66b',x-34,y-30,x+34,y-30,x,y-50);
    poly('#9a6a2e',x-34,y-30,x+34,y-30,x+28,y-27,x-28,y-27);
    if(strike<.5)line('#e8f6ff',3,x-4,y+8,x+20,y-6);
    else{
      line('#e8f6ff',3,x+14,y,x+48,y-14-12*high);
      c.globalAlpha=Math.max(0,1-(f-.55)/.18);
      c.strokeStyle='#bffcff';c.lineWidth=5;c.beginPath();
      c.arc(x+18,y-8,44,high?-1.5:-1.1,high?.2:.6);c.stroke();
      c.globalAlpha=1;
      // A soft two-frame flash, not a full white strobe.
      if(f>=.56&&f<.6){c.globalAlpha=.28;rect('#fff4e0',0,0,256,144);c.globalAlpha=1}
    }
    scan();
  }
  // Head 4, ivory head drape: a loping two-beat camel ride, paired shots.
  function camel(t){
    rect('#ffd98a',0,0,256,144);rect('#ffc36b',0,40,256,30);disc('#fff3c4',204,30,17);
    for(const [speed,base,amp,color] of [[11,86,9,'#f0ad5a'],[38,104,7,'#de8a3e']]){
      c.fillStyle=color;c.beginPath();c.moveTo(0,144);
      for(let x=0;x<=256;x+=16)c.lineTo(x,base-amp*Math.sin((x+t*speed)*.035));
      c.lineTo(256,144);c.closePath();c.fill();
    }
    rect('#c86a30',0,120,256,24);
    for(let i=0;i<6;i++)rect('#a9551f',i*52-t*78%52,128+(i%2)*6,20,3);
    const palm=280-(t*24)%420;
    rect('#7a4a22',palm,84,4,36);
    for(let i=-2;i<=2;i++)line('#2f8a4f',3,palm+2,84,palm+2+i*9,88-Math.abs(i)*3+ (i?4:-8));
    const gait=t*7,bob=3*Math.abs(Math.sin(gait));
    const bx=78,by=92-bob;
    // Camel: body, single hump, curved neck, four swinging legs.
    for(let i=0;i<4;i++){
      const hx=bx-18+i*12,swing=8*Math.sin(gait+(i%2?Math.PI:0)+(i>1?.6:0));
      line(i%2?'#8d4d22':'#a45d2a',4,hx,by+6,hx+swing,121);
    }
    oval('#c27a3e',bx,by,28,12);oval('#c27a3e',bx-2,by-12,14,10);
    line('#c27a3e',8,bx+22,by-2,bx+34,by-22);
    oval('#c27a3e',bx+38,by-24,9,5);rect('#3a1d10',bx+40,by-27,2,2);
    rect('#ff5a4f',bx-14,by-8,30,6);rect('#ffdf44',bx-14,by-3,30,2);
    for(let i=0;i<3;i++)disc('rgba(255,230,180,.7)',bx-30-i*9-(t*40)%9,118-i*2,3+i);
    // Rider on the hump with a drape blowing back and a toy blaster.
    const rx=bx-2,ry=by-34;
    rect(suit,rx-9,ry+6,18,14);
    helmet(rx,ry);
    poly('#fff6e2',rx-20,ry-13,rx+20,ry-13,rx+21,ry-4,rx-21,ry-4);
    const wave=4*Math.sin(t*9);
    poly('#fff6e2',rx-20,ry-10,rx-21,ry+8,rx-40,ry+4+wave,rx-34,ry-4+wave*.5);
    rect('#d9a640',rx-20,ry-9,41,2);
    const gx=rx+22,gy=ry+10;
    rect('#3a3f6a',rx+6,gy-2,18,5);rect('#7bffef',gx-2,gy-3,4,4);
    // Balloon targets drift in; each one is met by a pair of shots.
    const period=1.2,cross=1.67,fly=.3,heights=[40,62,30,54];
    let flash=0;
    for(let k=Math.floor((t-cross-.4)/period);k<=Math.floor(t/period);k++){
      if(k<0)continue;
      const s=t-k*period,h=heights[k%4],hit=cross;
      if(s<0)continue;
      const tx=270-60*Math.min(s,hit),ty=h+3*Math.sin(s*5+k);
      if(s<hit){
        line('#fff',1,tx,ty+9,tx-2,ty+20);
        oval(k%2?'#ff5aa5':'#36d2ff',tx,ty,8,10);rect('#ffffff',tx-4,ty-5,3,4);
      }else if(s<hit+.4)burst(k%2?'#ff5aa5':'#36d2ff',tx,ty,(s-hit)/.4,8,22);
      for(const lead of [fly+.12,fly]){
        const a=s-(hit-lead);
        if(a<0||a>lead)continue;
        if(a<.05)flash=1;
        const p=a/lead,x=gx+(tx-gx)*p,y=gy+(ty-gy)*p;
        const ux=(tx-gx)/Math.hypot(tx-gx,ty-gy),uy=(ty-gy)/Math.hypot(tx-gx,ty-gy);
        line('#ffdf44',3,x-8*ux,y-8*uy,x,y);
      }
    }
    if(flash)disc('#fff7b0',gx+4,gy,6);
    scan();
  }
  // Head 5, clip shades: a fast side-on run, overcoat flaring, triple bursts.
  function nightshift(t){
    rect('#0a0d26',0,0,256,144);
    for(const [speed,base,color,lit] of [[14,46,'#171c4a','#3fd8ff'],[40,62,'#10133a','#ff4fd8']]){
      for(let i=0;i<7;i++){
        const w=40,x=i*w-t*speed%w,n=Math.floor(t*speed/w)+i,h=(n*29)%34;
        rect(color,x,base-h,w-4,120);
        for(let j=0;j<3;j++)if((n+j)%3)rect(lit,x+6+j*10,base-h+8+(n+j)%4*6,4,3);
      }
    }
    rect('#ff4fd8',0,114,256,2);rect('#181634',0,116,256,28);
    for(let i=0;i<8;i++)rect('#3fd8ff',i*40-t*150%40,128,18,2);
    for(let i=0;i<14;i++){
      const f=(t*1.9+i*.271)%1,x=(i*53+f*30)%256;
      line('rgba(140,220,255,.55)',1,x,f*150-10,x-3,f*150-2);
    }
    // Low barrier every third beat; the runner hops it mid-stride.
    const beat=.75,k=Math.floor(t/beat),f=t/beat-k,x0=60;
    const hop=k%3===2?Math.sin(Math.PI*smooth((f-.15)/.6)):0;
    const bar=x0+150*(1.8375-t%2.25);
    rect('#ffb526',bar-14,104,28,12);rect('#10133a',bar-8,104,6,12);rect('#10133a',bar+4,104,6,12);
    const x=60,y=84-22*hop,stride=Math.sin(t*16);
    // Big dark overcoat over whatever the player wears.
    const flap=7*Math.sin(t*12),tail=10+8*Math.abs(stride);
    rect('#0d0e1c',x-8+stride*6,y+16,6,15-6*hop);rect('#0d0e1c',x+2-stride*6,y+16,6,15-6*hop);
    rect('#ff4fd8',x-9+stride*6,y+29-6*hop,8,3);rect('#ff4fd8',x+1-stride*6,y+29-6*hop,8,3);
    poly('#6a70c8',x-13,y-11,x+11,y-11,x+13,y+23,x-tail-17,y+26+flap,x-tail-8,y+11+flap*.5);
    poly('#05060f',x-11,y-9,x+9,y-9,x+11,y+21,x-tail-14,y+24+flap,x-tail-6,y+12+flap*.5);
    poly('#2a2c58',x-11,y-9,x-9,y-9,x-tail-12,y+22+flap,x-tail-14,y+24+flap);
    rect('#2a2c58',x-11,y-11,22,4);
    helmet(x,y-22);
    rect('#05060f',x-14,y-28,34,8);rect('#ff4fd8',x+8,y-27,7,2);
    // Bolts: three per beat, the third lands as the drone arrives.
    const gx=x+26,gy=y+2;
    rect('#05060f',x+6,y-3,16,5);rect('#3a3f6a',x+18,y-5,8,6);
    let flash=0;
    for(let n=Math.max(0,k-2);n<=k;n++){
      const s=t-n*beat,dy=[58,72,48][n%3],hit=1.05,dx=268-80*Math.min(s,hit);
      if(s<hit){
        oval('#c9ccff',dx,dy,11,6);oval('#5a5fa8',dx,dy+2,9,3);rect('#ff3e57',dx-7,dy-2,5,4);
        line('#7bffef',2,dx-12,dy-6+2*Math.sin(t*40),dx+12,dy-6-2*Math.sin(t*40));
      }else if(s<hit+.45)burst(n%2?'#ff4fd8':'#7bffef',dx,dy,(s-hit)/.45,10,30);
      for(let b=0;b<3;b++){
        const fire=hit-.2-(2-b)*.09,a=s-fire;
        if(a<0||a>.2)continue;
        if(a<.04)flash=1;
        const p=a/.2,bx=gx+(dx-gx)*p,by=gy+(dy-gy)*p;
        line(b===2?'#ffffff':'#ff4fd8',3,bx-10,by-(dy-gy)*.05,bx,by);
      }
    }
    if(flash)disc('#ffd1f5',gx+2,gy-2,5);
    scan();
  }
  // No headwear, the park run: hop a splash gap for three coins, then bounce a crab.
  function coin(x,y){
    disc(ink,x,y,8);disc(gold,x,y,6);rect('#fff8c8',x-2,y-4,3,7);
  }
  function parkRun(t){
    const h=t*100,X=78,floor=120,g=h-110,near=Math.round(g/150);
    rect('#2fb4ee',0,0,256,144);rect('#7fdcf3',0,58,256,62);
    disc('#fff0a6',206,44,21);disc('#ffd84a',206,44,16);
    for(let i=0;i<3;i++){
      const x=300-(t*9+i*118)%354,y=30+i%2*15;
      rect('#e9fbff',x,y,38,7);rect('#e9fbff',x+8,y-6,20,7);
    }
    // Far mesas, then a tube slide and palms at a nearer pace.
    for(let i=0;i<4;i++){
      const x=300-(t*17+i*92)%368;
      rect('#e79a6b',x,78-i%2*12,54,50);rect('#f3b583',x+4,78-i%2*12,46,6);
    }
    for(let i=0;i<2;i++){
      const x=310-(t*38+i*220)%440,p=x+128;
      rect('#c9ecec',x+8,66,5,54);rect('#c9ecec',x+62,84,5,36);
      line('#66b3cf',15,x+4,62,x+72,88);line('#a5dfe6',9,x+4,61,x+72,87);
      rect('#a98a6b',p,74,5,46);
      for(let j=-2;j<=2;j++)line('#4fae8c',4,p+2,74,p+2+j*9,79-Math.abs(j)*3+(j?4:-8));
    }
    rect('#ffc874',0,floor,256,32);rect('#fff3ce',0,floor,256,5);rect('#d98a45',0,floor+5,256,3);
    for(let i=0;i<7;i++)rect('#e9a558',i*48-h%48,125+(i+Math.floor(h/48))%2*8,22,4);
    for(let k=Math.max(0,near-1);k<=near+2;k++){
      const x=X+110+k*150-h;
      if(x< -60||x>316)continue;
      if(k%2){
        const s=g-k*150,cx=x+(s<0?-s*.12:0);
        if(s<0){
          for(let i=-1;i<=1;i+=2){
            line(ink,3,cx+i*7,floor-4,cx+i*12,floor-1);
            disc('#d92f4a',cx+i*14,floor-13+i*2*Math.sin(t*14),4);
          }
          oval(ink,cx,floor-8,13,9);oval(red,cx,floor-8,11,7);
          for(let i=-1;i<=1;i+=2){rect('#ffffff',cx+i*5-2,floor-17,5,6);rect(ink,cx+i*5-2,floor-15,2,3)}
        }else if(s<46){
          if(s<16)oval(red,cx,floor-3,15,3);
          burst('#fff3ce',cx,floor-10,s/46,8,26);
          coin(cx,floor-26-s*.75);
        }
      }else{
        rect('#0f8fc4',x-23,floor,46,32);rect('#d98a45',x-26,floor+5,3,27);rect('#d98a45',x+23,floor+5,3,27);
        for(let i=0;i<4;i++)rect('#c8fbff',x-22+i*12,floor+9+2*Math.sin(t*8+i*1.7),8,3);
        for(let i=-1;i<=1;i++){
          const s=g-k*150-i*20,y=floor-(i?58:69);
          if(s<0)coin(x+i*20,y);
          else if(s<24)burst(gold,X-s*.4,y,s/24,6,14);
        }
      }
    }
    // Height is keyed to the same course marks, so every landing meets its prop.
    const s=g-near*150;
    let lift=0;
    if(near>=0&&near%2===0&&Math.abs(s)<42)lift=28*(1-(s/42)**2);
    if(near>0&&near%2&&s>-58&&s<44){
      const p=s<0?(s+58)/58:s/44;
      lift=s<0?14*p+80*p*(1-p):14*(1-p)+60*p*(1-p);
    }
    const y=floor-lift,run=Math.sin(t*17),air=lift>1;
    if(!air)for(let i=0;i<3;i++)disc('#fff6dc',X-25-i*8-(t*40)%8,floor-3-i,3-i*.7);
    c.save();c.translate(X,y);c.scale(1.28,1.28);c.translate(-X,-y);
    for(let i=-1;i<=1;i+=2){
      const dx=air?i*8+1:i*run*9,up=air?(i>0?5:1):Math.max(0,i*run*6);
      rect(ink,X-6+dx,y-10-up,14,10);rect('#fff3ce',X-4+dx,y-4-up,11,2);
    }
    rect(ink,X-13,y-31,25,23);rect(suit,X-11,y-29,21,19);
    rect('#fff3ce',X-11,y-15,21,3);rect(aqua,X+2,y-26,6,6);
    const arm=air?-9:3*run;
    rect(ink,X-9,y-28+arm,11,12);rect('#fff3ce',X-7,y-26+arm,7,8);
    rect(ink,X-21,y-57,42,28);helmet(X,y-43);
    c.restore();
    // Symbols only: the display is two-sided, so lettering could read backwards.
    const r=(g+20)%300,got=g<-20?0:Math.floor((g+20)/300)*4+1+(r>=20)+(r>=40)+(r>=170);
    const full=got?(got-1)%8+1:0;
    rect(ink,9,4,89,14);
    for(let i=0;i<8;i++)rect(i<full?gold:'#31507d',13+i*10.4,8,8,6);
    for(let i=0;i<3;i++){
      const x=207+i*17;
      disc(ink,x-3,13,6);disc(ink,x+4,13,6);poly(ink,x-9,15,x+10,15,x+.5,26);
      disc(red,x-3,13,4);disc(red,x+4,13,4);poly(red,x-7,14.5,x+8,14.5,x+.5,23);
    }
    scan();
  }
  const scenes={0:['parkRun',parkRun],1:['reef',reef],2:['canyon',canyon],3:['samurai',samurai],4:['camel',camel],5:['nightshift',nightshift]};
  let last=-1,mode=-1;
  const update=(hat,age)=>{
    const scene=scenes[hat];
    display.visible=!!scene;
    const frame=Math.floor(age*30);
    if(!scene||(mode===hat&&frame===last))return;
    last=frame;mode=hat;
    c.globalAlpha=1;
    display.userData.scene=scene[0];
    scene[1](age);
    map.needsUpdate=true;
  };
  update.display=display;
  return update;
}
export const hatScenes=[1,2,3,4,5];

// Pocket arcade. A mirrored shoulder flows into each swept palm rest.
// Profiles run in X/Z from the player-facing edge to the projector lip.
let pocketKit;
function pocketShell(){
  const edge=[[0,-110],[110,-110],[145,-113],[164,-120],[185,-138],[201,-151],
    [219,-157],[236,-157],[250,-152],[263,-143],[274,-129],[280,-113],
    [282,-92],[278,-52],[270,-7],[259,39],[250,65],[238,83],[221,96],
    [202,103],[180,106],[153,106],[111,103],[0,103]];
  const outline=edge.concat(edge.slice(1,-1).reverse().map(([x,z])=>[-x,z]));
  const navy=0x10213d,ivory=0xffebc3,amber=0xff7315,N=outline.length;
  // Height, inset and bevel normal angle. The narrow waist is a rubber seam.
  const rows=[[-59,34,-90],[-55,18,-58],[-45,7,-33],[-31,1,-12],
    [-13,0,0],[-8,3,0],[1,3,0],[6,0,0],[23,1,9],[37,6,32],[47,15,56],[51,28,90]];
  const positions=[],normals=[],colors=[],tint=new T.Color();
  const points=outline.map(([x,z],i)=>{
    const a=outline[(i+N-1)%N],b=outline[(i+1)%N];
    const n=new T.Vector2(b[1]-a[1],a[0]-b[0]).normalize();
    return rows.map(([h,r,angle])=>{
      const t=angle*Math.PI/180;
      return [(x-n.x*r)/1000,h/1000,(z-n.y*r)/1000,n.x*Math.cos(t),Math.sin(t),n.y*Math.cos(t)];
    });
  });
  function tri(c,a,b,d){
    tint.setHex(c);
    for(const v of [a,b,d]){
      positions.push(v[0],v[1],v[2]);normals.push(v[3],v[4],v[5]);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  for(let i=0;i<N;i++){
    const a=points[i],b=points[(i+1)%N],wing=Math.abs(outline[i][0]+outline[(i+1)%N][0])>346;
    for(let j=1;j<rows.length;j++){
      const color=j<=4?boot:j<=6?navy:wing?amber:ivory;
      tri(color,a[j-1],a[j],b[j]);tri(color,a[j-1],b[j],b[j-1]);
    }
  }
  // Triangulate the concave grip cut-ins rather than capping with a fan.
  for(const j of [0,rows.length-1]){
    const cap=points.map(row=>row[j]);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(cap.map(v=>new T.Vector2(v[0],v[2])),[])){
      tri(j?ivory:boot,cap[a],cap[j?c:b],cap[j?b:c]);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors}))
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  return geo;
}
const projectorX=.043,projectorY=.070,projectorZ=.053;
function buildPocketKit(){
  const keys=new T.Group(),lights=new T.Group(),ink=0x0c1d36,slate=0x395270;
  const key=(g,c,x,y,z,w,h,d,r)=>part(g,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z);
  function disc(c,x,z,y,r,h,base=r){
    part(keys,new T.CylinderGeometry(r,base,h,16),c,x,y,z);
  }
  for(const s of [-1,1]){
    // Raised control beds and a grippy orange shoulder over each glove.
    disc(boot,s*.162,-.004,.052,.069,.009,.075);
    key(keys,orange,s*.221,.042,-.067,.073,.043,.147,.021).rotation.y=-s*.17;
    key(keys,ink,s*.204,.002,.097,.076,.039,.026,.012).rotation.y=s*.25;
    disc(ink,s*projectorX,projectorZ,.058,.032,.016,.037);
    disc(slate,s*projectorX,projectorZ,.067,.026,.006);
    disc(ink,s*projectorX,projectorZ,.070,.021,.003);
    part(lights,new T.CylinderGeometry(.016,.016,.002,16),0xffffff,s*projectorX,projectorY+.002,projectorZ);
  }
  // Recessed four-way rocker under the left thumb, stepped analogue stick below.
  key(keys,shell,.162,.068,-.004,.102,.023,.035,.007);
  key(keys,shell,.162,.069,-.004,.035,.023,.102,.007);
  disc(slate,.162,-.004,.081,.012,.003);
  disc(ink,.084,-.053,.056,.037,.011,.042);
  disc(slate,.084,-.053,.070,.018,.021);
  disc(boot,.084,-.053,.086,.032,.015,.026);
  disc(orange,.084,-.053,.094,.024,.004);
  for(const [x,z,c] of [[0,.034,gold],[-.034,0,orange],[0,-.034,0x13deeb],[.034,0,shell]]){
    disc(ink,x-.162,z-.004,.058,.022,.006);
    disc(c,x-.162,z-.004,.069,.016,.018,.019);
  }
  key(keys,boot,0,.054,.051,.159,.014,.085,.007);
  key(keys,ink,0,.054,-.044,.058,.012,.032,.006);
  key(keys,orange,0,.062,-.044,.041,.008,.018,.004);
  key(keys,ink,0,.015,.104,.176,.045,.013,.006);
  box(lights,0xffffff,0,.015,.111,.119,.012,.002);
  const controls=bake(keys),glow=bake(lights);
  const geo=indexRigidModel(mergeGeometries([pocketShell(),controls.geometry]),10572);
  const body=new T.Mesh(geo,controls.material);
  body.material.shininess=32;body.material.specular.setHex(0x292b33);
  return [body,new T.Mesh(glow.geometry,new T.MeshBasicMaterial({color:0x63ffff}))];
}

// A flat arcade scene projected above the controller, chosen by headwear.
function pocketGame(root){
  const pad=group(root),screen=group(root);
  pad.name='Controller';screen.name='Hologram';
  pocketKit??=buildPocketKit();
  for(const mesh of pocketKit)pad.add(mesh.clone());
  const origin=new T.Vector3(),ray=new T.Vector3(),up=new T.Vector3(0,1,0);
  const neon=new T.MeshBasicMaterial({color:0x74ffff});
  const sky=new T.MeshBasicMaterial({color:0x21caff});
  for(const side of [-1,1]){
    box(screen,neon,0,side*.409,0,1.4,.021,.025);
    box(screen,neon,side*.691,0,0,.021,.82,.025);
    box(screen,sky,0,side*.355,0,1.34,.008,.03);
  }
  for(const obj of [screen,pad])obj.traverse(m=>{m.castShadow=false;m.receiveShadow=false});
  const beams=[];
  for(const side of [-1,1]){
    const beam=rod(root,sky,0,0,0,.004,1,.009);
    beam.castShadow=false;beams.push(beam);
  }
  let arcade;
  const palms=[new T.Vector3(),new T.Vector3()],wrists=[new T.Vector3(),new T.Vector3()];
  const xAxis=new T.Vector3(),yAxis=new T.Vector3(),zAxis=new T.Vector3(),centre=new T.Vector3();
  const target=new T.Quaternion(),basis=new T.Matrix4();
  function beamPose(){
    for(let i=0;i<2;i++){
      const beam=beams[i],dx=(i?1:-1)*.4;
      beam.visible=screen.visible;
      if(!beam.visible)continue;
      origin.set(i?projectorX:-projectorX,projectorY+.003,projectorZ)
        .multiply(pad.scale).applyQuaternion(pad.quaternion).add(pad.position);
      ray.set(dx,screen.position.y-.41,1.13).sub(origin);
      beam.position.copy(origin).addScaledVector(ray,.5);
      beam.scale.y=ray.length();
      beam.quaternion.setFromUnitVectors(up,ray.normalize());
    }
  }
  const update=(sit,age,time,head)=>{
    const show=Math.min(1,Math.max(0,(age-8.5)*3));
    pad.visible=sit>.25;screen.visible=show>0;
    pad.position.set(0,.37+.018*Math.sin(time*15),.39);
    pad.rotation.set(.28,.065*Math.sin(time*7),.07*Math.cos(time*8));
    pad.scale.setScalar(sit);
    screen.position.set(0,1.14+.025*Math.sin(time*4),1.18);
    screen.rotation.x=.12;
    screen.scale.set(show,show*show,show);
    beamPose();
    if(!screen.visible)return;
    if(!arcade&&typeof document!=='undefined')arcade=hatArcade(screen);
    arcade?.(hatScenes.includes(head)?head:0,age-8.5);
  };
  // Fit the rigid device to the imported avatar's actual two palms after
  // its pose is copied. Both the midpoint and the basis track the hands.
  // Use a fixed width, not a continuously stretching mesh.
  update.fitHands=(right,left)=>{
    if(!pad.visible||!right||!left)return;
    const sit=pad.scale.y,w=Math.min(1,Math.max(0,(sit-.25)/.5));
    for(let i=0;i<2;i++){
      const hand=i?left:right;
      root.worldToLocal(hand.localToWorld(palms[i].set(0,-.134,0)));
      root.worldToLocal(hand.localToWorld(wrists[i].set(0,0,0)));
    }
    xAxis.subVectors(palms[1],palms[0]).normalize();
    zAxis.copy(palms[0]).add(palms[1]).sub(wrists[0]).sub(wrists[1]);
    zAxis.addScaledVector(xAxis,-zAxis.dot(xAxis));
    if(zAxis.lengthSq()<1e-5)return;
    zAxis.normalize();yAxis.crossVectors(zAxis,xAxis).normalize();
    if(yAxis.y<0){yAxis.negate();zAxis.negate()}
    target.setFromRotationMatrix(basis.makeBasis(xAxis,yAxis,zAxis));
    centre.copy(palms[0]).lerp(palms[1],.5).addScaledVector(zAxis,.075*sit);
    pad.position.lerp(centre,w);
    pad.quaternion.slerp(target,w);
    pad.scale.x=sit*(1+.10*w);
    beamPose();
  };
  return update;
}

export function robot(scene,skin){
  const root=group(scene),pivot=group(root,0,.65,0),body=group(pivot,0,-.65,0);
  const head=group(body,0,1.025,0);
  // A smaller helmet, a tapered waist, longer articulated legs.
  body.scale.set(.735,.9,.75);
  head.scale.set(1,.83,.95);
  pivot.name="Flip";body.name="Chassis";
  root.name='Joelbot';head.name='Helmet';
  // The helmet, face seal, and wraparound glass are nested rounded solids.
  box(head,orange,0,0,0,.91,.793,.795,.335);
  box(head,shell,0,.003,.247,.833,.58,.422,.176);
  const glass=new T.MeshPhongMaterial({color:0x06182d,specular:0x6194af,shininess:24});
  const visor=box(head,glass,0,0,.292,.77,.514,.393,.169);
  finish(glass,'glass');
  const eyes=[];
  const led=new T.MeshBasicMaterial({color:0x67fff0});
  for(const side of [-1,1]){
    eyes.push(box(head,led,side*.148,.012,.491,.078,.218,.041,.02));
    for(const [x,r,c] of [[.438,.157,0xdb4805],[.47,.132,shell],[.496,.084,orange]]){
      rod(head,c,side*x,-.018,0,r,.047).rotation.z=Math.PI/2;
    }
    rod(head,boot,side*.52,-.018,0,.044,.009).rotation.z=Math.PI/2;
    rod(head,0x5affef,side*.526,-.018,0,.025,.008).rotation.z=Math.PI/2;
    // Following the moulded back corners keeps the panel seam flush.
    tube(head,0xc8410a,[[side*.451,-.038,-.07],[side*.407,-.038,-.238],
      [side*.27,-.038,-.365],[side*.135,-.038,-.397]],.009);
    ball(head,gold,side*.205,-.122,-.383,.022);
    ball(head,shell,side*.201,-.118,-.398,.01);

  }
  for(const y of [.016,.094]){
    tube(head,shell,[[-.144,y,-.399],[-.07,y+.025,-.4],[.068,y-.022,-.4],[.144,y,-.399]],.015);
  }
  for(const x of [-.07,0,.07])box(head,0xa23810,x,-.154,-.388,.029,.077,.03,.014);
  head.remove(visor);const helmet=bake(head);indexRigidModel(helmet?.geometry,20340);head.add(visor);
  const torso=new T.LatheGeometry([
    [.12,-.23],[.215,-.19],[.25,-.12],[.31,.025],[.324,.112],[.29,.174],[.17,.224]
  ].map(([x,y])=>new T.Vector2(x,y)),32);
  part(body,torso,orange,0,.486,0).scale.z=.875;
  rod(body,boot,0,.704,0,.223,.095);
  rod(body,shell,0,.345,0,.255,.046);
  ring(body,shell,0,.49,-.272,.121,.032);
  rod(body,boot,0,.49,-.274,.117,.044).rotation.x=Math.PI/2;
  // Recess the middle of the illuminated lens as thrust is spent.
  const lamp=ball(body,led.clone(),0,.49,-.303,.094,.094,.012);
  const iris=part(body,new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:boot}),0,.49,-.316);
  iris.rotation.y=Math.PI;iris.name='Thrust inset';
  const limbs=[],fixedShells=new Map();
  // The three bilateral rigid shells have matching local-space meshes.
  // Keep all materials and joint transforms independent; verify exact buffers
  // before reusing, so future asymmetric designs still work.
  function shareFixedShell(key,mesh){
    const g=mesh?.geometry,prior=fixedShells.get(key);
    if(!g)return;
    if(!prior){fixedShells.set(key,g);return}
    if(g.index||prior.index||g.groups.length||prior.groups.length||Object.keys(g.morphAttributes).length||Object.keys(prior.morphAttributes).length)return;
    const a=g.attributes,b=prior.attributes,keys=Object.keys(a);
    if(keys.length!==Object.keys(b).length||!keys.every(k=>{
      const x=a[k],y=b[k];
      if(!y||x.itemSize!==y.itemSize||x.normalized!==y.normalized||x.array.constructor!==y.array.constructor||x.array.byteLength!==y.array.byteLength)return false;
      const u=new Uint8Array(x.array.buffer,x.array.byteOffset,x.array.byteLength),v=new Uint8Array(y.array.buffer,y.array.byteOffset,y.array.byteLength);
      return u.every((n,i)=>n===v[i]);
    }))return;
    mesh.geometry=prior;g.dispose();
  }
  for(const side of [-1,1]){
    const arm=group(body,.308*side,.567,0),leg=group(body,.127*side,.443,0);
    const elbow=group(arm,0,-.123,0),knee=group(leg,0,-.153,0),ankle=group(knee,0,-.153,0);
    knee.name=side>0?'LeftKnee':'RightKnee';
    arm.scale.set(.8,1.2,.82);
    ankle.scale.set(.735,.85,.81);
    elbow.name=side>0?'LeftElbow':'RightElbow';
    ankle.name=side>0?'LeftBoot':'RightBoot';
    arm.name=side>0?'LeftArm':'RightArm';
    leg.name=side>0?'LeftLeg':'RightLeg';
    ball(arm,orange,0,0,0,.115);
    rod(arm,boot,0,-.079,0,.078,.133);
    ball(arm,boot,0,-.123,0,.082);
    rod(arm,orange,0,-.183,0,.113,.076);
    rod(arm,0x10bfc3,0,-.211,0,.115,.027);
    ball(arm,shell,0,-.266,.027,.137,.144,.146);
    ball(arm,shell,-side*.083,-.238,.119,.066);
    rod(leg,rubber,0,-.075,0,.063,.158);
    ball(knee,boot,0,0,0,.079);
    rod(knee,rubber,0,-.077,0,.059,.156);
    rod(knee,orange,0,-.113,0,.083,.053);
    shareFixedShell("knee",bake(knee));
    box(leg,boot,0,-.19,.048,.29,.24,.418,.111);
    box(leg,0x405372,0,-.264,.044,.283,.101,.41,.049);
    rod(leg,orange,0,-.104,0,.136,.086);
    box(leg,shell,0,-.219,-.15,.177,.025,.02,.009);
    box(leg,0x12bfcb,0,-.164,-.15,.075,.04,.022,.01);
    for(const z of [-.055,.045,.145])box(leg,boot,0,-.313,z,.19,.022,.039,.008);
    // Move geometry into its joint's local frame while retaining the rest pose.
    for(const joint of [arm,leg]){
      const end=joint===arm?elbow:ankle;
      for(const m of [...joint.children]){
        if(!m.isMesh||m.position.y>=(joint===arm?-.13:-.09))continue;
        m.position.y+=joint===arm?.123:.12;end.add(m);
      }
      const fixed=bake(joint),tip=bake(end);
      if(joint===arm)shareFixedShell("arm",fixed);
      else shareFixedShell("boot",tip);
    }
    pivot.add(leg);
    limbs.push({side,arm,leg,elbow,knee,ankle});
  }
  const chassis=bake(body);
  for(const o of body.children)o.position.y-=.33;
  root.traverse(o=>{
    if(o.isMesh&&o.material.vertexColors)finish(o.material,'lacquer');
  });
  visor.name='Glass';lamp.name='Charge';
  const rig={pocket:pocketGame(root),root,pivot,body,head,eyes,limbs,lamp,iris,chassis};
  const animate=animateRobot(rig);
  return skin?skin(rig,animate):animate;
}
// Neutral patrol kit. Bake once per silhouette, then share the buffers across
// gameplay and cinematic actors. The head and tracks follow the existing pose.
const chassisCache=new Map();
function patrolChassis(kind){
  if(chassisCache.has(kind))return chassisCache.get(kind);
  const combined=kind==='bulwark',flyer=kind==='flyer';
  const bounce=kind==='spring',spike=kind==='helmet'||combined,guard=kind==='armour'||combined;
  const body=new T.Group(),track=new T.Group();
  const plum=0x642d52,lid=0x453354,cream=0xffe6bc,ink=0x211d32,teal=0x16c6c4;
  const top=flyer?.68:bounce?.59:spike?.735:.78;
  const block=(g,c,x,y,z,w,h,d,r)=>part(g,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z);
  const bottom=guard?.235:.105,slope=spike?.72:.37;
  const eye=top-.152,tilt=-Math.atan(.355*slope);
  if(flyer){
    // Round pressure shell and a stepped underside without ground-contact feet.
    const shell=part(body,new T.SphereGeometry(.397,20,12),plum,0,.438,0);
    shell.scale.y=.86;
    rod(body,cream,0,.283,0,.409,.19,.306);
    rod(body,teal,0,.37,0,.399,.055);
    rod(body,lid,0,.168,0,.275,.095,.209);
    rod(body,gold,0,.104,0,.142,.045,.107);
    rod(body,ink,0,.795,0,.075,.16);
    rod(body,cream,0,.713,0,.203,.068,.255);
  }else{
    const hull=block(body,plum,0,(top+bottom)/2,0,.79,top-bottom,.71,.085);
    const geo=hull.geometry,pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const f=1-slope*pos.getY(i);
      pos.setXYZ(i,pos.getX(i)*f,pos.getY(i),pos.getZ(i)*f);
    }
    // Sloped inspection plate and diagonal safety bars, tucked below the visor.
    const front=(y)=>.355*(1-slope*(y-hull.position.y));
    const low=guard?.26:.16,panelY=(eye-.12+low)/2;
    block(body,cream,0,panelY,front(panelY),.49,eye-.10-low,.047,.02).rotation.x=tilt;
    for(const x of [-.125,0,.125]){
      const bar=box(body,gold,x,panelY,front(panelY)+.025,.065,bounce?.095:.137,.012);
      bar.rotation.set(tilt,0,-.54);
    }
    block(body,gold,0,eye,0,.77,.087,.706,.04);
  }
  // Compress the visor in depth after rounding so its ends stay pill-shaped.
  const lens=(c,x,z,w,h,d,g=body)=>{
    const m=part(g,new RoundedBoxGeometry(w,h,h,2,Math.min(w,h)*.49),c,x,eye,z);
    m.scale.z=d/h;
    return m;
  };
  lens(teal,0,.36,.573,.255,.142);
  // The ink lens stays out of the bake: it carries the shared fixed-pixel eyes.
  const visor=lens(ink,0,.408,.515,.2,.097,new T.Group());
  visor.updateMatrix();
  const face=visor.geometry.clone().applyMatrix4(visor.matrix);
  for(const side of [-1,1]){
    if(flyer){
      rod(body,gold,side*.385,.5,0,.088,.055).rotation.z=Math.PI/2;
      continue;
    }
    block(body,cream,side*.389,eye-.089,0,.056,.202,.385,.027).rotation.z=side*.145;
    rod(body,gold,side*.425,eye-.089,0,.056,.034).rotation.z=Math.PI/2;
    for(const end of [-1,1])rod(body,0xb6a9ad,side*.243,top+.052,end*.207,.024,.014);
  }
  if(!flyer)block(body,guard?cream:lid,0,top,0,spike?.79:.65,.101,.59,.048);
  if(spike){
    for(const i of [-1,0,1]){
      const height=i?.325:.46,x=i*.259;
      rod(body,ink,x,top+.058,0,.119,.024);
      rod(body,0xff6814,x,top+.066+height/2,0,.012,height,.115);
    }
  }
  if(spike&&!guard){
    // Flared plough lip below the sloping service panel.
    block(body,cream,0,.177,.423,.76,.098,.072,.028).rotation.x=tilt;
    for(let i=-4;i<=4;i++)box(body,gold,i*.077,.106,.447,.064,.102,.075).rotation.x=-.31;
  }
  if(bounce){
    rod(body,ink,0,.773,0,.081,.273);
    const helix=Array.from({length:37},(_,i)=>{
      const a=i*Math.PI/8;
      return new T.Vector3(.158*Math.cos(a),.655+i*.0068,.158*Math.sin(a));
    });
    part(body,new T.TubeGeometry(new T.CatmullRomCurve3(helix),48,.034,7,false),gold);
    rod(body,lid,0,.906,0,.299,.044);
    rod(body,teal,0,.951,0,.38,.082);
    for(const side of [-1,1])for(const z of [-.08,.079]){
      box(body,cream,side*.087,.995,z,.223,.009,.058).rotation.y=-side*.57;
    }
  }
  const kit=[];
  kit.face={geometry:face,y:eye};
  if(guard){
    const boot=new T.Group(),leaf=new T.Group();
    block(body,lid,0,.236,0,.658,.108,.549,.042);
    for(const side of [-1,1]){
      block(body,lid,side*.415,.46,.304,.175,.148,.445,.041);
      block(body,gold,side*.416,.46,.39,.181,.15,.05,.018);
    }
    block(boot,lid,0,.116,-.038,.19,.23,.195,.042);
    block(boot,gold,0,-.035,.035,.249,.146,.329,.042);
    // One hinged leaf, mirrored about the centre line when mounted.
    block(leaf,ink,0,0,.23,.116,.654,.46,.05);
    for(const face of [-1,1]){
      block(leaf,0x217896,face*.059,0,.23,.044,.597,.414,.022);
      for(const y of [-.237,.237]){
        box(leaf,0xe4b857,face*.083,y,.23,.012,.032,.34);
        for(const z of [.074,.386])rod(leaf,cream,face*.093,y,z,.018,.018).rotation.z=Math.PI/2;
      }
    }
    rod(leaf,lid,0,0,0,.055,.535);
    for(const y of [-.18,.18])rod(leaf,gold,0,y,0,.059,.079);
    kit.push(bake(boot),bake(leaf));
  }else if(flyer){
    const rotor=new T.Group();
    rod(rotor,lid,0,0,0,.131,.092);
    rod(rotor,gold,0,.058,0,.091,.047);
    for(const side of [-1,1]){
      block(rotor,ink,side*.174,0,0,.235,.052,.07,.019);
      block(rotor,gold,side*.464,0,0,.46,.072,.181,.035).rotation.x=side*.17;
      block(rotor,cream,side*.59,0,0,.054,.076,.186,.01).rotation.x=side*.17;
    }
    kit.push(bake(rotor));
  }else{
    // Ribbed crawler shoes with inset hubs.
    block(track,ink,0,0,0,.206,.236,.728,.097);
    for(const z of [-.223,.223]){
      rod(track,0x493c50,0,0,z,.135,.214).rotation.z=Math.PI/2;
      rod(track,gold,0,0,z,.078,.223).rotation.z=Math.PI/2;
      rod(track,ink,0,0,z,.033,.231).rotation.z=Math.PI/2;
    }
    for(const end of [-1,1])for(let i=-2;i<=2;i++){
      const a=i*.66;
      box(track,0x3c3244,0,.119*Math.sin(a),end*(.223+.13*Math.cos(a)),.211,.061,.03).rotation.x=-end*a;
    }
    kit.push(bake(track));
  }
  kit.unshift(bake(body)); // Include the fallback guard's shoulder yoke before merging.
  const coating=finishBatch();
  for(const m of kit)coat(m,coating,'Backup');
  chassisCache.set(kind,kit);
  return kit;
}

const splashTrim=new Map();
function splashSpecialistCostume(kind){
  if(splashTrim.has(kind))return splashTrim.get(kind).clone();
  const kit=new T.Group(),red=0xd92d38;
  const bounce=kind==='spring';
  for(const side of [-1,1]){
    const patch=group(kit,side*.324,bounce?.349:.452,.39);
    patch.rotation.set(-.20,side*.48,side*.19);
    box(patch,shell,0,0,0,.174,.248,.044,.022);
    box(patch,red,0,0,.024,.146,.218,.029,.014);
    if(bounce){
      for(const x of [-.039,.039])box(patch,shell,x,0,.04,.024,.192,.008,.003);
    }else{
      box(patch,shell,0,0,.041,.096,.031,.008,.003);
      box(patch,shell,0,0,.041,.031,.096,.008,.003);
    }
  }
  if(bounce){
    box(kit,red,0,.169,.4,.466,.122,.105,.03);
    box(kit,shell,0,.213,.453,.425,.027,.014,.007);
    for(const side of [-1,1]){
      box(kit,shell,side*.171,.162,.455,.028,.082,.016,.005);
      tube(kit,shell,[[0,.205,.463],[side*.047,.208,.467],
        [side*.046,.18,.467],[0,.205,.463],[side*.021,.156,.469]],.009);
    }
  }
  // Flatten the angled patch groups before baking the costume as one mesh.
  kit.updateMatrixWorld(true);
  for(const patch of [...kit.children])if(patch.isGroup){
    for(const piece of [...patch.children])kit.attach(piece);
    kit.remove(patch);
  }
  const mesh=bake(kit);indexRigidModel(mesh.geometry,13800);
  finish(mesh.material,'lacquer');
  splashTrim.set(kind,mesh);
  return mesh.clone();
}

let splashBasic;
function splashPatrolCostume(){
  if(splashBasic)return splashBasic.clone();
  const kit=new T.Group();
  const float=ring(kit,0x11bbb7,0,.302,0,.467,.088);
  float.rotation.x=-Math.PI/2;
  for(const angle of [.64,2.5,3.79,5.65]){
    const strap=part(kit,new T.TorusGeometry(.469,.093,8,4,.162),0xffcd35,0,.302,0);
    strap.rotation.set(-Math.PI/2,0,angle);
  }
  tube(kit,orange,[[.295,.603,.387],[.401,.603,.377],[.452,.652,.349],
    [.467,.787,.331],[.492,.868,.319]],.043);
  const clip=rod(kit,gold,.461,.714,.34,.051,.049);
  clip.rotation.z=-.16;
  const tip=rod(kit,0xff8e24,.492,.868,.319,.055,.045);
  tip.rotation.z=-.32;
  const opening=rod(kit,0x422c3f,.5,.89,.319,.033,.007);
  opening.rotation.z=-.32;
  tube(kit,shell,[[-.094,.319,.548],[-.044,.335,.551],[0,.311,.558],
    [.046,.324,.553],[.092,.319,.548]],.012);
  splashBasic=bake(kit);
  finish(splashBasic.material,'lacquer');
  return splashBasic.clone();
}

let splashShield,splashFlyer;
function waveShieldTrim(){
  if(!splashShield){
    const kit=new T.Group();
    for(const face of [-1,1]){
      for(const y of [-.12,.015,.15]){
        const wave=[.067,.13,.195,.266,.332,.393].map((z,i)=>
          [face*.085,y+[0,.023,0,-.021,0,.018][i],z]);
        tube(kit,shell,wave,y===.15?.021:.013);
      }
    }
    splashShield=bake(kit);indexRigidModel(splashShield.geometry,10800);
    finish(splashShield.material,'lacquer');
  }
  return splashShield.clone();
}
function flyerFloatTrim(){
  if(!splashFlyer){
    const kit=new T.Group();
    for(let i=0;i<8;i++){
      const band=part(kit,new T.TorusGeometry(.375,.067,9,8,Math.PI/4+.006),
        i%2?shell:orange,0,.335,0);
      band.rotation.set(-Math.PI/2,0,(i+.5)*Math.PI/4);
    }
    splashFlyer=bake(kit);
    finish(splashFlyer.material,'lacquer');
  }
  return splashFlyer.clone();
}

let canyonBasic;
function canyonPatrolCostume(){
  if(canyonBasic)return canyonBasic.clone();
  const kit=new T.Group(),red=0xad3129,leather=0x79452f;
  const scarf=new T.Shape();
  scarf.moveTo(-.36,.49);
  scarf.quadraticCurveTo(0,.41,.36,.49);
  scarf.quadraticCurveTo(.23,.36,0,.222);
  scarf.quadraticCurveTo(-.23,.35,-.36,.49);
  part(kit,new T.ExtrudeGeometry(scarf,{depth:.022,bevelEnabled:true,
    bevelSegments:1,steps:1,bevelSize:.012,bevelThickness:.01}),red,0,0,.388);
  tube(kit,shell,[[-.22,.408,.423],[0,.259,.423],[.22,.408,.423]],.008);
  box(kit,red,.37,.467,.37,.112,.081,.084,.027);
  for(const side of [-1,1]){
    box(kit,red,.423,.469+side*.026,.353,.15,.052,.058,.023).rotation.z=side*.46;
    const x=side*.245;
    box(kit,leather,x,.245,.373,.173,.214,.082,.025);
    box(kit,0xa66543,x,.287,.422,.155,.075,.026,.014);
    rod(kit,gold,x,.278,.445,.018,.017).rotation.x=Math.PI/2;
  }
  canyonBasic=bake(kit);
  finish(canyonBasic.material,'lacquer');
  return canyonBasic.clone();
}

// Share geometry and in-flight loads, but never actor transforms or materials.
const patrolTemplates=new Map(),readyPatrols=new Map();
function patrolTemplate(name){
  if(!patrolTemplates.has(name)){
    let parts;
    const task=parkAsset(name,model=>{
      const names=name==='Flyer'?['Hull','Rotor']:['Hull','Port','Starboard'];
      if(name==='GuardKit')names.push('Crown','Plough','SafeTop','Carriers','Boot','ShieldLeaf');
      const nodes=Object.fromEntries(names.map(n=>[n,model.getObjectByName(n)]));
      if(names.every(n=>nodes[n])){parts=nodes;readyPatrols.set(name,nodes)}
    },name==='Flyer'?'0.321.0-dev':name==='GuardKit'?'0.386.0-dev':name==='Bounce'?'0.274.0-dev':'0.269.0-dev');
    patrolTemplates.set(name,task.then(()=>parts));
  }
  return patrolTemplates.get(name);
}
// A second enamel palette, not a new chassis. These are exact linear-RGB
// slots from the authored Basic/Bounce/GuardKit/Flyer assets and baked fallback.
// Keep every other attribute/index, finish, warning and optic slot shared.
const forestGeometry=new WeakMap();
const forestSlots=new Map([[0x2d0819,new T.Color(0x315b40)],[0x200716,new T.Color(0x315b40)],
  [0x15081b,new T.Color(0x23372d)],[0x0f0817,new T.Color(0x334b39)]]);
export function patrolForestGeometry(g){
  if(forestGeometry.has(g))return forestGeometry.get(g);
  const c=g.attributes.color;if(!c){forestGeometry.set(g,g);return g}
  let recolored;
  for(let i=0;i<c.count;i++){
    const key=(Math.round(255*c.getX(i))<<16)|(Math.round(255*c.getY(i))<<8)|Math.round(255*c.getZ(i));
    const next=forestSlots.get(key);if(!next)continue;
    // Keep normalized storage/interleaved stride and alpha exactly as supplied.
    recolored??=c.clone();recolored.setXYZ(i,next.r,next.g,next.b);
  }
  if(!recolored){forestGeometry.set(g,g);return g}
  const v=new T.BufferGeometry();v.name=g.name;v.setIndex(g.index);
  for(const [name,attr] of Object.entries(g.attributes))v.setAttribute(name,name==='color'?recolored:attr);
  v.morphAttributes=g.morphAttributes;v.morphTargetsRelative=g.morphTargetsRelative;
  for(const x of g.groups)v.addGroup(x.start,x.count,x.materialIndex);
  v.setDrawRange(g.drawRange.start,g.drawRange.count);v.boundingBox=g.boundingBox;v.boundingSphere=g.boundingSphere;
  v.userData=g.userData;forestGeometry.set(g,v);return v;
}
function forestPaint(o){o.traverse(m=>{if(m.isMesh&&m.material.vertexColors&&!m.material.transparent)m.geometry=patrolForestGeometry(m.geometry)})}
function patrolShell(source,paint){
  const materials=new Map();
  return source.map(node=>{
    const part=node.clone();
    part.position.set(0,0,0);
    part.traverse(m=>{
      if(!m.isMesh)return;
      const original=m.material;
      if(!materials.has(original)){
        if(original.name==='Enamel'){
          materials.set(original,finishBatch());
        }else materials.set(original,original.clone());
      }
      if(original.name==='Enamel'){coat(m,materials.get(original));if(paint==='forest')m.geometry=patrolForestGeometry(m.geometry)}
      else m.material=materials.get(original);
      m.castShadow=true;
    });
    // Shared fixed-pixel eyes on the glTF visor; no-op for parts without one.
    try{glbFace(part,'patrol')}catch(error){console.warn('Keeping glTF eyes',error)}
    return part;
  });
}

// Immutable starter warning geometry; retain independent materials and poses.
let patrolStarterRing,patrolStarterPoint;
export function patrol(scene,kind,starter=false,costume,authored=true,paint='purple',immutableLeaves=false){
  const root=group(scene);root.name="Patrol";
  const torso=group(root);
  const guard=kind==='armour'||kind==='bulwark',flyer=kind==='flyer';
  const feet=[],plates=[];
  const spike=kind==='helmet'||kind==='bulwark';
  const kit=flyer?'Flyer':guard||spike?'GuardKit':kind==='spring'?'Bounce':'Basic';
  const useKit=authored&&(flyer||guard||spike||!kind||kind==='basic'||kind==='spring');
  let rotor=null,temporary=null,drawn=false,mounted=false;
  if(costume==='canyon'&&(!kind||kind==='basic'))torso.add(canyonPatrolCostume());
  if(costume==='splash'){
    if(!kind||kind==='basic')torso.add(splashPatrolCostume());
    else if(kind==='spring'||kind==='helmet')torso.add(splashSpecialistCostume(kind));
    else if(flyer)torso.add(flyerFloatTrim());
  }
  if(!flyer)for(const side of [-1,1]){
    if(guard){
      const shield=group(torso,side*.473,.513,.517);
      shield.scale.x=side;
      if(costume==='splash')shield.add(waveShieldTrim());
      plates.push({shield,side});
    }
    feet.push(group(root,side*.368,.14,0));
  }
  function install(source){
    // A ready template can be mounted by the animation before the promise
    // continuation runs. Never append the same authored chassis twice.
    if(mounted)return;
    if(temporary){
      for(const m of temporary)m.removeFromParent();
      temporary[1].material.dispose(); // Private visor only. Chassis geometry is pooled.
      temporary=null;
    }
    const parts=flyer?[source.Hull,source.Rotor]:guard
      ?[source.Hull,source.Boot,source.Boot,source.ShieldLeaf,source.ShieldLeaf,
        source.Carriers,spike?source.Crown:source.SafeTop]
      :[source.Hull,source.Port,source.Starboard];
    if(spike&&!guard)parts.push(source.Crown,source.Plough);
    const pivots=[torso,...feet,...plates.map(p=>p.shield)];
    patrolShell(parts,paint).forEach((part,i)=>{
      (pivots[i]??torso).add(part);
      if(flyer&&i===1){rotor=part;rotor.position.y=.872}
      // Standard gameplay never rewrites these locals after mount. The
      // cinematic Patrol callers can scatter their own chassis parts.
      if(immutableLeaves)part.traverse(mesh=>{
        if(mesh===rotor||!mesh.isMesh||mesh.isSkinnedMesh||mesh.isInstancedMesh||mesh.children.length)return;
        mesh.updateMatrix();
        mesh.matrixAutoUpdate=false;
      });
    });
    mounted=true;
  }
  function standby(){
    const chassis=patrolChassis(kind||'basic'),[body,joint,leaf]=chassis;
    const face=proceduralVisor(chassis.face.geometry,'patrol',{y:chassis.face.y,eyeX:.103,color:0xffedbb});
    temporary=[body.clone(),face];torso.add(...temporary);
    function attach(parent,m){parent.add(m);temporary.push(m)}
    if(flyer){rotor=joint.clone();rotor.position.y=.872;attach(torso,rotor)}
    for(const foot of feet)attach(foot,joint.clone());
    for(const p of plates)attach(p.shield,leaf.clone());
    if(paint==='forest')for(const o of temporary)forestPaint(o);
    for(const o of temporary)o.traverse(m=>{if(m.isMesh)m.onBeforeRender=()=>{drawn=true}});
  }
  // Warm once per kit. A late network response cannot change a silhouette
  // in shot. Wait until its first undrawn frame or next deployment.
  if(useKit){
    const source=readyPatrols.get(kit);
    if(source)install(source);
    else patrolTemplate(kit).then(source=>{if(source&&!temporary)install(source)});
  }
  const warning=starter?group(root):null;
  if(warning){
    const gold=new T.MeshBasicMaterial({color:0xffba16});
    part(warning,patrolStarterRing??=new T.TorusGeometry(.72,.044,10,36),gold,0,.045,0).rotation.x=Math.PI/2;
    const hot=new T.MeshBasicMaterial({color:0xff4319});
    part(warning,patrolStarterPoint??=new T.CylinderGeometry(.109,.065,.44,8),hot,0,1.77,0);
    ball(warning,gold,0,1.36,0,.096);
    warning.traverse(m=>{m.castShadow=false});
  }
  let recovery=-1,stunned=false,generation=null;
  const anchors=feet.map(()=>new T.Vector3());
  const recoveryPose=new T.Vector3();
  const planted=[false,false];
  return (e,t)=>{
    const death=e.dead?Math.min(1,(t-e.defeatedAt)/.4):0;
    root.visible=death<1;
    if(!root.visible)return;
    if(!mounted){
      const source=useKit&&readyPatrols.get(kit);
      if(source&&(!drawn||generation!==e.generation)&&!e.dead)install(source);
      else if(!temporary)standby();
      drawn=false;
    }
    const reset=generation!==e.generation;
    if(reset){
      generation=e.generation;planted.fill(false);recovery=-1;stunned=false;
    }
    // A Warden safety pause has no compression or rebound of its own.
    const stun=e.raidVisualStun??e.stun;
    if(stunned&&!stun)recovery=t;
    stunned=stun>0;
    const spring=Math.max(0,1-(t-recovery)/.34)*Math.sin((t-recovery)*22);
    const flat=Math.min(1,stun*8);
    const phase=e.travel/.94*2*Math.PI;
    const step=Math.sin(phase)*(1-flat);
    const fling=death&&(e.launchX||e.launchZ)?1:0;
    const travel=fling*3.6*death*(2-death);
    root.position.set(e.x+(e.launchX||0)*travel,e.y+Math.sin(death*Math.PI)*(.82+fling),
      e.z+(e.launchZ||0)*travel);
    root.scale.setScalar(1-death*death);
    if(rotor)rotor.rotation.y=t*14;
    root.rotation.set(fling*death*10,e.heading+death*8,fling*death*4);
    if(e.entering){
      const u=e.entrance.progress(e);
      root.rotation.x=-Math.PI*2*u;
    }
    torso.rotation.set(.085*(1-flat),.14*step,.105*step);
    torso.position.y=kind==='flyer'?0:.062*step*step;
    const stretch=1-.72*flat-.06*Math.cos(phase*2)*(1-flat)+.18*spring;
    torso.scale.set(1+.21*flat-.08*spring,stretch,1+.19*flat-.08*spring);
    // Push the articulated guard out of the way, then lift it just
    // before the patrol regains control. The boots stay on their marks.
    const broken=guard&&e.pulseFall?.guard?e.pulseFall:null;
    const timer=broken?broken.brace:e.brace||0;
    const brace=Math.min(1,timer*5,(.84-timer)*10);
    const age=broken?.age||0,remaining=broken?broken.duration-age:0;
    const drop=broken?Math.min(1,age/.14,remaining/.26):0;
    const hit=broken?Math.sin(Math.PI*Math.min(1,age/.31)):0;
    if(broken){
      torso.rotation.x-=.025*drop+.45*hit;
      torso.rotation.z+=drop*(.09*Math.sin(10*age)+.1*Math.sin(33*age)*hit);
      torso.rotation.y+=.19*hit;
    }
    for(const {shield,side} of plates){
      // Leave the crown exposed as the two leaves close across the visor.
      const closed=broken?brace*Math.max(0,1-age/.1):brace;
      const sag=drop*(.97+.09*Math.sin(19*age+side));
      shield.rotation.set(.38*drop+.12*hit,side*(.81-2.36*closed+.61*drop),-side*sag,'YZX');
      shield.scale.y=1+.14*closed;
    }
    if(kind==='bulwark'||kind==='helmet'){
      const ha=e.laugh?Math.sin(e.laugh*26):0;
      torso.rotation.x-=e.laugh?.26+.18*ha:0;
      torso.rotation.z+=ha*.15;torso.position.y+=Math.abs(ha)*.1;
    }
    if(e.brace)torso.scale.y*=1-.24*brace;
    if(warning){
      warning.visible=e.alert>0&&!e.dead;
      if(warning.visible){
        const charge=Math.sin(Math.PI*(1-e.alert/.76));
        warning.scale.setScalar(1+.14*charge);
        torso.position.y+=.15*Math.sin(Math.min(1,(.76-e.alert)/.28)*Math.PI);
        torso.rotation.x-=.38*charge;
        torso.scale.y*=1-.23*charge;
      }
    }else if(e.alert)torso.position.y+=.19*Math.sin(e.alert*Math.PI/.32);
    if(flyer)return;
    if(!guard){
      for(let i=0;i<2;i++){
        const side=i*2-1;
        feet[i].position.z=side*.034*step;
        feet[i].rotation.x=side*.04*step;
        feet[i].position.y=.14+.014*Math.abs(step)-.036*flat;
      }
      return;
    }
    const c=Math.cos(e.heading),s=Math.sin(e.heading);
    for(let i=0;i<2;i++){
      const side=i*2-1,foot=feet[i],a=anchors[i];
      const f=(e.travel/.94+.5*i)%1;
      const swing=Math.max(0,(f-.5)*2);
      const lift=Math.sin(swing*Math.PI);
      if(f<.5){
        if(!planted[i]){
          const z=.235-.94*f;
          a.set(e.x+c*side*.204+s*z,0,e.z-s*side*.204+c*z);
        }
        planted[i]=true;
        foot.position.set((a.x-e.x)*c-(a.z-e.z)*s,.11,(a.x-e.x)*s+(a.z-e.z)*c);
      }else{
        // Keep the toe on the last foothold as it lifts around a bend.
        if(reset){
          a.set(e.x+c*side*.204-s*.235,0,e.z-s*side*.204-c*.235);
        }
        planted[i]=false;
        const u=swing*swing*(3-2*swing);
        const dx=a.x-e.x,dz=a.z-e.z;
        const localX=dx*c-dz*s,localZ=dx*s+dz*c;
        foot.position.set(localX+(side*.204-localX)*u,.11+.136*lift,
          localZ+(.235+.47*(1-swing)-localZ)*u);
      }
      if(e.entering)foot.position.set(side*.19,.1,-.1);
      foot.position.lerp(recoveryPose.set(side*.22,.081,.04),Math.max(flat,drop));
      foot.rotation.x=.42*lift*(1-flat)*(1-drop);
    }
  };
}
