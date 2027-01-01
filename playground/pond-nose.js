import * as T from './vendor/three.module.min.js';
import {quarry,pondWork,quarryNormals} from './pond-entrance.js?v=0.1731.0-dev';
// Battery Pond ridge nose: the broad wall behind the fig island, round to the feed cable's gate. The authored
// sheet had full-width wavy shelves here and nothing else. Separate fitted sandstone beds on it, as on its neighbours.
// Scalloped_banks is only read: works-occlusion.js certifies its exact bytes. Art only: collision, water,
// cable, gate and plants are unchanged. The stone joins the divide's mesh, so it is not another draw.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const Y=20,H=105,STEP=.125,LOW=20.7;
// The game's own solid stands a little off the sheet. No stone passes its footprint, so neither a swimmer nor the
// camera, which both stop at that solid, can enter the stone. How far out it reaches in each column:
async function solidEdge(d,work){
  const O=d.origin,solids=d.platforms.filter(b=>b.contains&&b.h>=31&&Math.abs(b.x-O+104)<=b.w/2+6&&Math.abs(b.z+91)<=b.d/2+7);
  const raw=new Float32Array(W).fill(-9),edge=new Float32Array(W);
  for(let i=0;i<W;i++){
    if(work.needed())await work('pondNose solid edge');
    for(let r=.9;r>-.6;r-=.01)if(solids.some(b=>b.contains(O+PX[i]+NX[i]*r,PZ[i]+NZ[i]*r))){raw[i]=r;break}
  }
  for(let i=0;i<W;i++){let m=9;for(let k=-3;k<=3;k++)m=Math.min(m,raw[Math.max(0,Math.min(W-1,i+k))]);edge[i]=m-.01}
  return edge;
}
// Guide line along the wall with the open water on its right hand: from behind the fig, round the nose, to short of the gate.
let line=[[-100.2,-83.2],[-100.2,-86.4],[-100.35,-88.6],[-100.65,-90.6],[-100.75,-92.4],[-101.2,-94],[-102.4,-95.4],[-103.9,-96.4],
  [-105.2,-96.8],[-106.4,-96.4],[-108.1,-95.75]];
for(let k=0;k<3;k++)line=[line[0],...line.slice(1).flatMap((b,i)=>{const a=line[i];
  return [[mix(a[0],b[0],.25),mix(a[1],b[1],.25)],[mix(a[0],b[0],.75),mix(a[1],b[1],.75)]]}),line.at(-1)];
const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
const W=Math.floor(at.at(-1)/STEP)+1,LENGTH=(W-1)*STEP,PX=new Float64Array(W),PZ=new Float64Array(W),NX=new Float64Array(W),NZ=new Float64Array(W);
for(let i=0,k=1;i<W;i++){
  while(k<at.length-1&&at[k]<i*STEP)k++;
  const t=(i*STEP-at[k-1])/(at[k]-at[k-1]);PX[i]=mix(line[k-1][0],line[k][0],t);PZ[i]=mix(line[k-1][1],line[k][1],t);
}
for(let i=0;i<W;i++){
  const a=Math.max(0,i-8),b=Math.min(W-1,i+8),dx=PX[b]-PX[a],dz=PZ[b]-PZ[a],l=Math.hypot(dx,dz);NX[i]=-dz/l;NZ[i]=dx/l;
}
const col=s=>Math.max(0,Math.min(W-1.001,s/STEP));
const row=(a,s)=>{const c=col(s),i=Math.floor(c);return mix(a[i],a[i+1],c-i)};
const grid=(a,s,y)=>{
  const c=col(s),r=Math.max(0,Math.min(H-1.001,(y-Y)/STEP)),i=Math.floor(c),q=Math.floor(r)*W+i;
  return mix(mix(a[q],a[q+1],c-i),mix(a[q+W],a[q+W+1],c-i),r-Math.floor(r));
};

// How far out the sheet stands at every sample, the furthest its shelves reach, and where its crown rolls back.
async function survey(sheet,work){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,face=new Float32Array(W*H).fill(-9);
  await work.scan(I.count,3,32,'pondNose survey',t=>{
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2),ax=p.getX(a),bx=p.getX(b),cx=p.getX(c),az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
    if(Math.max(ax,bx,cx)<-110||Math.min(ax,bx,cx)>-98.5||Math.max(az,bz,cz)<-98.5||Math.min(az,bz,cz)>-82)return;
    const va=(p.getY(a)-Y)/STEP,vb=(p.getY(b)-Y)/STEP,vc=(p.getY(c)-Y)/STEP,dy=vb-va,ey=vc-va;
    const j0=Math.max(0,Math.ceil(Math.min(va,vb,vc))),j1=Math.min(H-1,Math.max(va,vb,vc));if(j0>j1)return;
    for(let i=0;i<W;i++){
      const nx=NX[i],nz=NZ[i],ta=(ax-PX[i])*nz-(az-PZ[i])*nx,tb=(bx-PX[i])*nz-(bz-PZ[i])*nx,tc=(cx-PX[i])*nz-(cz-PZ[i])*nx;
      if(Math.min(ta,tb,tc)>0||Math.max(ta,tb,tc)<0)continue;
      const oa=(ax-PX[i])*nx+(az-PZ[i])*nz,ob=(bx-PX[i])*nx+(bz-PZ[i])*nz,oc=(cx-PX[i])*nx+(cz-PZ[i])*nz;
      if(Math.min(oa,ob,oc)>.9||Math.max(oa,ob,oc)<-3)continue;
      const dx=tb-ta,ex=tc-ta,area=dx*ey-ex*dy;if(Math.abs(area)<1e-7)continue;
      for(let j=j0;j<=j1;j++){
        const u=(-ta*ey-ex*(j-va))/area,v=(dx*(j-va)+ta*dy)/area;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
        const out=oa+u*(ob-oa)+v*(oc-oa);if(out<.9&&out>-3)face[j*W+i]=Math.max(face[j*W+i],out);
      }
    }
  });
  for(let i=0;i<W;i++){
    if(i%16===0&&work.needed())await work('pondNose survey');
    for(let j=1;j<H;j++)if(face[j*W+i]<-8)face[j*W+i]=face[(j-1)*W+i];
    for(let j=H-2;j>=0;j--)if(face[j*W+i]<-8)face[j*W+i]=face[(j+1)*W+i];
  }
  // The shelf edges fall between samples: seat the stone on the furthest neighbour.
  const seat=new Float32Array(W*H),reach=new Float32Array(W).fill(-9),roll=new Float32Array(W),crest=new Float32Array(W);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(i===0&&work.needed())await work('pondNose survey');
    let m=-9;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)m=Math.max(m,face[Math.max(0,Math.min(H-1,j+v))*W+Math.max(0,Math.min(W-1,i+u))]);
    seat[j*W+i]=Math.min(m,face[j*W+i]+.3);
  }
  for(let i=0;i<W;i++){
    if(i%8===0&&work.needed())await work('pondNose survey');
    for(let j=28;j<84;j++)for(let k=-4;k<=4;k++)reach[i]=Math.max(reach[i],face[j*W+Math.max(0,Math.min(W-1,i+k))]);
  }
  for(let i=0;i<W;i++){let j=H-4;while(j>80&&reach[i]-face[j*W+i]>.9)j--;roll[i]=Y+j*STEP}
  for(let i=0;i<W;i++){let sum=0;for(let k=-14;k<=14;k++)sum+=roll[Math.max(0,Math.min(W-1,i+k))];crest[i]=sum/29}
  return {face,seat,reach,crest};
}
// The nearest any reed, vine, cable or gate steel comes to the sheet; no stone passes it.
async function plantLine(live,face,work){
  const room=new Float32Array(W*H).fill(9);
  for(const name of ['Canopy_west','Planting_west','Canopy_feed_fig','Canopy_feed_rim','Gate_steel','Fixed_line','Feed_line']){
    const p=live.getObjectByName(name)?.geometry?.attributes.position;
    if(p)await work.scan(p.count,1,256,'pondNose planting',v=>{
      const x=p.getX(v),y=p.getY(v),z=p.getZ(v);if(y<Y||y>33||x<-110.5||x>-98||z<-99||z>-82)return;
      let k=0,best=1e9;for(let i=0;i<W;i+=2){const d=(x-PX[i])**2+(z-PZ[i])**2;if(d<best){best=d;k=i}}
      const clear=(x-PX[k])*NX[k]+(z-PZ[k])*NZ[k]-grid(face,k*STEP,y);if(best>4||clear<.03||clear>1.6)return;
      const r=(y-Y)/STEP,m=3;
      for(let j=Math.max(0,Math.ceil(r-m));j<=Math.min(H-1,r+m);j++)for(let i=Math.max(0,k-m);i<=Math.min(W-1,k+m);i++)room[j*W+i]=Math.min(room[j*W+i],clear-.04);
    });
  }
  return room;
}

export async function pondNose(live,host,d,slice){
  const work=pondWork(slice);
  const sheet=live.getObjectByName('Scalloped_banks');if(!sheet||!host)return null;
  const {face,seat,reach,crest}=await survey(sheet,work);await work('pondNose survey');
  const plants=await plantLine(live,face,work),solid=await solidEdge(d,work);await work('pondNose planting');
  const {stone,meshForFit,rand}=quarry();for(let i=0;i<307;i++)rand(); // its own run of sizes
  const top=s=>row(crest,s)-.12+.12*Math.sin(.7*s);
  // Each block beds on the lowest open seat, so joints and beds step and no course runs through.
  const cell=.5,n=Math.floor(LENGTH/cell),bed=Array.from({length:n},(_,i)=>LOW-.5*(Math.floor(i/5)%2));
  let blocks=0;
  for(let guard=0;guard<200;guard++){
    if(work.needed())await work('pondNose blocks');
    let i=-1;for(let k=0;k<n;k++)if(bed[k]<top((k+.5)*cell)-.4&&(i<0||bed[k]<bed[i]))i=k;
    if(i<0)break;
    const y=bed[i];let a=i,b=i+1;
    while(a>0&&Math.abs(bed[a-1]-y)<.42)a--;
    while(b<n&&Math.abs(bed[b]-y)<.42)b++;
    let size=Math.round((2.1+3.4*rand()**1.3)/cell);if(b-a-size<3)size=b-a>10?Math.ceil((b-a)/2):b-a;
    if(i-a<size&&(b-i>size||rand()<.5))b=a+size;else if(b-i<=size)a=b-size;else{a=Math.min(i,b-size);b=a+size}
    // Both open ends are toothed, not cut straight.
    const inset=()=>rand()<.65?Math.min(1.5*rand(),.4*(b-a)*cell):0,s0=a*cell+(a?0:inset()),s1=b*cell-(b<n?0:inset());
    const mid=(s0+s1)/2,len=s1-s0,rise=Math.min((rand()<.24?.55+.25*rand():1+1.05*rand())*(len<1.9?.85:1),Math.max(.4,top(mid)-y));
    for(let k=a;k<b;k++)bed[k]=y+rise;
    if(len<.8)continue;
    const out=.35+.85*rand(),back=-.8;
    stone(mid,y-.04,(out+back)/2,0,len*1.13+.1,rise*1.08+.06,out-back,true);blocks++;
  }
  await work('pondNose blocks');
  const bench=new T.Group(),o=await meshForFit('Battery Pond · ridge nose sandstone',bench,work,'pondNose mesh'),g=o.geometry,p=g.attributes.position,buried=new Uint8Array(p.count);let low=0,most=0;
  for(let v=0;v<p.count;v++){
    if(v%256===0&&work.needed())await work('pondNose fitting');
    const s=p.getX(v),y=p.getY(v),out=p.getZ(v),f=grid(face,s,y),e=smooth((s+.3)/2.4)*smooth((LENGTH+.3-s)/2),high=smooth((y-23.7)/2.1)*e;
    // Almost flush where a swimmer can touch it; more relief only overhead, about where the old shelves reached.
    const room=mix(.12,.62,high),base=Math.max(grid(seat,s,y)-f,.7*high*(row(reach,s)-f)),cap=Math.max(.01,Math.min(grid(plants,s,y),row(solid,s)-f));
    let rise=out>0?base+room*(1-Math.exp(-1.6*out/room)):base*Math.max(0,1+out/.7)+out;
    rise-=.3*(1-e); // the ends sink into the plain sheet
    if(rise>0)rise=(rise**-4+cap**-4)**-.25;
    if(y<23.7)low=Math.max(low,rise);most=Math.max(most,rise);buried[v]=rise<-.1;
    const c=col(s),i=Math.floor(c),t=c-i,over=s-c*STEP,nx=mix(NX[i],NX[i+1],t),nz=mix(NZ[i],NZ[i+1],t);
    p.setXYZ(v,mix(PX[i],PX[i+1],t)+nx*(f+rise)+nz*over,y,mix(PZ[i],PZ[i+1],t)+nz*(f+rise)-nx*over);
  }
  await quarryNormals(g,work,'pondNose normals');await work('pondNose fitting');

  // Append only the vertices still in use to the divide's own buffers. Same quarry, same finish.
  const h=host.geometry,base=h.attributes.position.count,map=new Int32Array(p.count).fill(-1),used=[],ids=[],ix=g.index;
  for(let t=0;t<ix.count;t+=3){
    if(t%768===0&&work.needed())await work('pondNose merge');
    const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);if(buried[a]&&buried[b]&&buried[c])continue;
    for(let j=t;j<t+3;j++){const i=ix.getX(j);if(map[i]<0){map[i]=base+used.length;used.push(i)}ids.push(map[i])}
  }
  const total=base+used.length,next={};
  for(const [key,a] of Object.entries(h.attributes)){
    const b=g.attributes[key];if(!b||b.itemSize!==a.itemSize||b.array.constructor!==a.array.constructor||b.normalized!==a.normalized)throw Error('Pond nose attribute '+key);
    const m=a.itemSize,array=new a.array.constructor(total*m);array.set(a.array);
    for(let k=0;k<used.length;k++){
      if(k%512===0&&work.needed())await work('pondNose merge');
      const i=used[k];for(let j=0;j<m;j++)array[(base+k)*m+j]=b.array[i*m+j];
    }
    next[key]=new T.BufferAttribute(array,m,a.normalized);
  }
  const stones=ids.length/3,Index=total<65536?Uint16Array:Uint32Array;
  if(work.needed())await work('pondNose merge');
  const combined=new Index(h.index.count+ids.length);
  combined.set(h.index.array);combined.set(ids,h.index.count);
  for(const key in next)h.setAttribute(key,next[key]);
  h.setIndex(new T.BufferAttribute(combined,1));h.computeBoundingBox();h.computeBoundingSphere();
  g.dispose();o.material.dispose();
  host.userData.pondNose={blocks,triangles:stones,vertices:used.length,low,most,length:LENGTH,first:base};
  return host;
}
