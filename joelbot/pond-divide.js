import {quarry,pondWork,quarryNormals} from './pond-entrance.js?v=0.1628.0-dev';
// Battery Pond divide: the long wall behind the raised terrace and its fig, then round the corner to
// the entrance buttress. The authored sheet had two full-width wavy shelves. Separate fitted sandstone
// goes in front of it. Scalloped_banks is only read: works-occlusion.js certifies its exact bytes.
// Art only, so the pond's collision, water and plants stay as they were.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const Y=20,H=57,STEP=.25,LOW=20.7;
// Guide line, west to east, with the open water on its right hand. Inner corners are cut wide.
let line=[[-111,-84.6],[-108,-84.1],[-105.6,-83.3],[-103.6,-82.2],[-102.5,-79.6],[-101.9,-76.6],[-100.4,-73.9],[-98,-72.4],
  [-95,-71.9],[-93.2,-71.8],[-92,-70.4],[-91.7,-68],[-91.7,-65.9]];
for(let k=0;k<3;k++)line=[line[0],...line.slice(1).flatMap((b,i)=>{const a=line[i];
  return [[mix(a[0],b[0],.25),mix(a[1],b[1],.25)],[mix(a[0],b[0],.75),mix(a[1],b[1],.75)]]}),line.at(-1)];
const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
const W=Math.floor(at.at(-1)/STEP)+1,LENGTH=(W-1)*STEP,PX=new Float64Array(W),PZ=new Float64Array(W),NX=new Float64Array(W),NZ=new Float64Array(W);
for(let i=0,k=1;i<W;i++){
  while(k<at.length-1&&at[k]<i*STEP)k++;
  const t=(i*STEP-at[k-1])/(at[k]-at[k-1]);PX[i]=mix(line[k-1][0],line[k][0],t);PZ[i]=mix(line[k-1][1],line[k][1],t);
}
for(let i=0;i<W;i++){
  const a=Math.max(0,i-5),b=Math.min(W-1,i+5),dx=PX[b]-PX[a],dz=PZ[b]-PZ[a],l=Math.hypot(dx,dz);NX[i]=-dz/l;NZ[i]=dx/l;
}
const grid=(a,s,y)=>{
  const c=Math.max(0,Math.min(W-1.001,s/STEP)),r=Math.max(0,Math.min(H-1.001,(y-Y)/STEP)),i=Math.floor(c),q=Math.floor(r)*W+i;
  return mix(mix(a[q],a[q+1],c-i),mix(a[q+W],a[q+W+1],c-i),r-Math.floor(r));
};
const row=(a,s)=>{const c=Math.max(0,Math.min(W-1.001,s/STEP)),i=Math.floor(c);return mix(a[i],a[i+1],c-i)};
// A point beside the wall as [metres along, metres out].
const spot=[0,0];
// Exact nearest sample: for each 2m cell, a chosen sample's farthest
// corner bounds the distance to the true nearest sample everywhere in
// the cell. Exclude only samples whose nearest possible point is farther.
// Preserve authored index order and the original squared distance math.
const CELL=2,X0=-120,Z0=-92,CW=19,CH=18,locateCells=[];
for(let row=0;row<CH;row++)for(let col=0;col<CW;col++){
  const x0=X0+col*CELL,z0=Z0+row*CELL,x1=x0+CELL,z1=z0+CELL;
  let k=0,best=Infinity;
  for(let i=0;i<W;i++){const d=(x0+1-PX[i])**2+(z0+1-PZ[i])**2;if(d<best){best=d;k=i}}
  const upper=Math.max((x0-PX[k])**2,(x1-PX[k])**2)+Math.max((z0-PZ[k])**2,(z1-PZ[k])**2)+1e-8;
  const ids=[];
  for(let i=0;i<W;i++){
    const dx=Math.max(0,x0-PX[i],PX[i]-x1),dz=Math.max(0,z0-PZ[i],PZ[i]-z1);
    if(dx**2+dz**2<=upper)ids.push(i);
  }
  locateCells.push(Uint16Array.from(ids));
}
function locate(x,z){
  let k=0,best=1e9;
  const col=Math.floor((x-X0)/CELL),row=Math.floor((z-Z0)/CELL),ids=col>=0&&col<CW&&row>=0&&row<CH?locateCells[row*CW+col]:null;
  if(ids){for(let j=0;j<ids.length;j++){const i=ids[j],d=(x-PX[i])**2+(z-PZ[i])**2;if(d<best){best=d;k=i}}}
  else for(let i=0;i<W;i++){const d=(x-PX[i])**2+(z-PZ[i])**2;if(d<best){best=d;k=i}}
  const dx=x-PX[k],dz=z-PZ[k];
  spot[0]=k*STEP+dx*NZ[k]-dz*NX[k];spot[1]=dx*NX[k]+dz*NZ[k];return spot;
}
const near=(x,z,pad)=>x>-112-pad&&x<-90+pad&&z>-86-pad&&z<-65+pad;

// How far out the sheet stands at every sample, and the furthest its shelves reach in each column.
async function survey(sheet,work){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,face=new Float32Array(W*H).fill(-9),reach=new Float32Array(W).fill(-9),crest=new Float32Array(W);
  // Read the original triangle once, then fit it against each cross
  // section without temporary arrays or repeated BufferAttribute reads.
  await work.scan(I.count,3,32,'pondDivide survey',t=>{
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);
    const ax=p.getX(a),az=p.getZ(a),bx=p.getX(b),bz=p.getZ(b),cx=p.getX(c),cz=p.getZ(c);
    if(!near(ax,az,1)&&!near(bx,bz,1)&&!near(cx,cz,1))return;
    const va=(p.getY(a)-Y)/STEP,vb=(p.getY(b)-Y)/STEP,vc=(p.getY(c)-Y)/STEP;
    const j0=Math.max(0,Math.ceil(Math.min(va,vb,vc))),j1=Math.min(H-1,Math.max(va,vb,vc));
    const dy=vb-va,ey=vc-va;
    for(let i=0;i<W;i++){
      const px=PX[i],pz=PZ[i],nx=NX[i],nz=NZ[i];
      const adx=ax-px,adz=az-pz,bdx=bx-px,bdz=bz-pz,cdx=cx-px,cdz=cz-pz;
      const ta=adx*nz-adz*nx,tb=bdx*nz-bdz*nx,tc=cdx*nz-cdz*nx;
      if(Math.min(ta,tb,tc)>0||Math.max(ta,tb,tc)<0)continue;
      const oa=adx*nx+adz*nz,ob=bdx*nx+bdz*nz,oc=cdx*nx+cdz*nz;
      if(Math.min(oa,ob,oc)>1.6||Math.max(oa,ob,oc)<-3)continue;
      const dx=tb-ta,ex=tc-ta,area=dx*ey-ex*dy;if(Math.abs(area)<1e-7)continue;
      for(let j=j0;j<=j1;j++){
        const u=(-ta*ey-ex*(j-va))/area,v=(dx*(j-va)+ta*dy)/area;
        if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
        const out=oa+u*(ob-oa)+v*(oc-oa);
        if(out<1.6&&out>-3)face[j*W+i]=Math.max(face[j*W+i],out);
      }
    }
  });
  for(let i=0;i<W;i++){
    if(i%16===0&&work.needed())await work('pondDivide survey');
    for(let j=1;j<H;j++)if(face[j*W+i]<-8)face[j*W+i]=face[(j-1)*W+i];
    for(let j=H-2;j>=0;j--)if(face[j*W+i]<-8)face[j*W+i]=face[(j+1)*W+i];
  }
  for(let i=0;i<W;i++)for(let j=13;j<44;j++)for(let k=-2;k<=2;k++)reach[i]=Math.max(reach[i],face[j*W+Math.max(0,Math.min(W-1,i+k))]);
  // Stone stops where the sheet starts to roll back over its crown.
  // Averaged along the wall, so the inner corner cannot pinch the courses into thin slips.
  const roll=new Float32Array(W);
  for(let i=0;i<W;i++){let j=49;while(j>44&&reach[i]-face[j*W+i]>.9)j--;roll[i]=Y+j*STEP}
  for(let i=0;i<W;i++){let sum=0;for(let k=-8;k<=8;k++)sum+=roll[Math.max(0,Math.min(W-1,i+k))];crest[i]=sum/17}
  return {face,reach,crest};
}
// The nearest any reed, vine or cable comes to the sheet; no stone passes it.
async function plantLine(live,face,work){
  const room=new Float32Array(W*H).fill(9);
  for(const name of ['Canopy_west','Planting_west','Canopy_feed_fig','Canopy_feed_rim','Fixed_line','Feed_line']){
    const p=live.getObjectByName(name)?.geometry?.attributes.position;
    if(p)await work.scan(p.count,1,256,'pondDivide planting',v=>{
      const x=p.getX(v),y=p.getY(v),z=p.getZ(v);if(y<Y||y>33.5||!near(x,z,1))return;
      const point=locate(x,z),s=point[0],out=point[1];if(s<-.6||s>LENGTH+.6)return;
      const clear=out-grid(face,s,y);if(clear<.03||clear>2.3)return;
      const c=s/STEP,r=(y-Y)/STEP;
      for(let j=Math.max(0,Math.ceil(r-2.6));j<=Math.min(H-1,r+2.6);j++)for(let i=Math.max(0,Math.ceil(c-2.6));i<=Math.min(W-1,c+2.6);i++)
        room[j*W+i]=Math.min(room[j*W+i],clear-.05);
    });
  }
  return room;
}

// Camera only: the stone's real front on the same grid, so the boom can stop short of it.
let front=null;
function frontAt(s,y,pad){
  let z=-9;const i1=Math.min(W-1,Math.ceil((s+pad)/STEP)),j1=Math.min(H-1,Math.ceil((y+pad-Y)/STEP));
  for(let j=Math.max(0,Math.floor((y-pad-Y)/STEP));j<=j1;j++)for(let i=Math.max(0,Math.floor((s-pad)/STEP));i<=i1;i++)z=Math.max(z,front[j*W+i]);
  return z+pad;
}
const inside=(x,y,z,pad)=>{
  if(!near(x,z,pad+1)||y<Y||y>Y+(H-1)*STEP)return false;
  const [s,out]=locate(x,z);return s>=0&&s<=LENGTH&&out<2.5&&out>-2.5&&out<frontAt(s,y,pad);
};
// Share of the boom from a to e that stays clear of the stone. Anywhere else this is a bounds test.
export function divideArm(a,e,pad,origin){
  const x=a.x-origin,dx=e.x-a.x,dy=e.y-a.y,dz=e.z-a.z;
  if(!front||Math.max(x,x+dx)<-113||Math.min(x,x+dx)>-89||Math.max(a.z,e.z)<-87||Math.min(a.z,e.z)>-64||
    Math.max(a.y,e.y)<Y||Math.min(a.y,e.y)>Y+(H-1)*STEP)return 1;
  const hit=t=>inside(x+dx*t,a.y+dy*t,a.z+dz*t,pad),n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.1));
  for(let i=0;i<=n;i++)if(hit(i/n)){
    if(!i)return 0;
    let lo=(i-1)/n,hi=i/n;for(let k=0;k<6;k++){const m=(lo+hi)/2;if(hit(m))hi=m;else lo=m}
    return lo;
  }
  return 1;
}
// Against the wall the player can be under the stone. Look from just in front of it; nobody moves.
export function dividePivot(a,pad,origin){
  if(!front||!inside(a.x-origin,a.y,a.z,pad))return;
  const [s,out]=locate(a.x-origin,a.z),k=Math.max(0,Math.min(W-1,Math.round(s/STEP))),d=frontAt(s,a.y,pad)+.01-out;
  a.x+=NX[k]*d;a.z+=NZ[k]*d;
}

export async function pondDivide(live,slice){
  const work=pondWork(slice);
  const sheet=live.getObjectByName('Scalloped_banks');if(!sheet)return null;
  const {stone,meshForFit,rand}=quarry();
  const {face,reach,crest}=await survey(sheet,work);await work("pondDivide survey");
  const plants=await plantLine(live,face,work);await work("pondDivide planting");
  for(let i=0;i<37;i++)rand(); // not the south wall's run of sizes
  const top=s=>row(crest,s)-.12+.12*Math.sin(.7*s);
  // Each block beds on the lowest open seat, so joints and beds step and no course runs through.
  const cell=.5,n=Math.floor(LENGTH/cell),seat=Array.from({length:n},(_,i)=>LOW-.5*(Math.floor(i/5)%2));
  let blocks=0;
  for(let guard=0;guard<260;guard++){
    if(work.needed())await work('pondDivide blocks');
    let i=-1;for(let k=0;k<n;k++)if(seat[k]<top((k+.5)*cell)-.4&&(i<0||seat[k]<seat[i]))i=k;
    if(i<0)break;
    const y=seat[i];let a=i,b=i+1;
    while(a>0&&Math.abs(seat[a-1]-y)<.42)a--;
    while(b<n&&Math.abs(seat[b]-y)<.42)b++;
    let size=Math.round((2+3.4*rand()**1.3)/cell);if(b-a-size<3)size=b-a>10?Math.ceil((b-a)/2):b-a;
    if(i-a<size&&(b-i>size||rand()<.5))b=a+size;else if(b-i<=size)a=b-size;else{a=Math.min(i,b-size);b=a+size}
    const open=a===0&&rand()<.6?Math.min(1.2+1.2*rand(),.5*(b-a)*cell):0;
    const s0=a*cell+open,s1=b*cell,mid=(s0+s1)/2,len=s1-s0,thin=rand()<.24;
    const rise=Math.min((thin?.55+.25*rand():1+1.05*rand())*(len<1.9?.85:1),Math.max(.4,top(mid)-y));
    for(let k=a;k<b;k++)seat[k]=y+rise;
    if(len<.7)continue;
    const out=.35+.85*rand(),back=-.8;
    stone(mid,y-.04,(out+back)/2,0,len*1.13+.1,rise*1.08+.06,out-back,true);blocks++;
  }
  if(work.needed())await work('pondDivide blocks');
  const o=await meshForFit('Battery Pond · divide sandstone',live,work,'pondDivide mesh'),g=o.geometry,p=g.attributes.position,buried=new Uint8Array(p.count),S=new Float32Array(p.count),D=new Float32Array(p.count);
  await work("pondDivide blocks");let low=0,most=0;
  // The sheet's shelf edges fall between samples. Seat the stone on the furthest neighbour, so none cuts through.
  const seatFace=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(i===0&&work.needed())await work('pondDivide fitting');
    let m=-9;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)
    m=Math.max(m,face[Math.max(0,Math.min(H-1,j+v))*W+Math.max(0,Math.min(W-1,i+u))]);seatFace[j*W+i]=Math.min(m,face[j*W+i]+.3)}
  for(let v=0;v<p.count;v++){
    if(v%256===0&&work.needed())await work('pondDivide fitting');
    const s=p.getX(v),y=p.getY(v),out=p.getZ(v),f=grid(face,s,y),high=smooth((y-23.9)/2.2)*smooth((s+.6)/2.6)*mix(.45,1,smooth((LENGTH-s)/2.2));
    // Almost flush where a swimmer can touch it; full relief only overhead, past the old shelves.
    const room=mix(.13,.95,high),base=Math.max(grid(seatFace,s,y)-f,high*(row(reach,s)-f)),cap=Math.max(.05,grid(plants,s,y));
    // The back always runs into the sheet, however far that has rolled away.
    let d=out>0?base+room*(1-Math.exp(-1.6*out/room)):base*Math.max(0,1+out/.7)+out;
    if(d>0)d=(d**-4+cap**-4)**-.25;
    if(y<23.9)low=Math.max(low,d);most=Math.max(most,d);
    buried[v]=d<-.1;S[v]=s;D[v]=f+d;
    const c=Math.max(0,Math.min(W-1.001,s/STEP)),i=Math.floor(c),t=c-i,over=s-c*STEP;
    const nx=mix(NX[i],NX[i+1],t),nz=mix(NZ[i],NZ[i+1],t);
    p.setXYZ(v,mix(PX[i],PX[i+1],t)+nx*(f+d)+nz*over,y,mix(PZ[i],PZ[i+1],t)+nz*(f+d)-nx*over);
  }
  await work("pondDivide fitting");const keep=[],frontGrid=Float32Array.from(face);
  // Every triangle of the same sample density uses exactly the same
  // barycentric weights in exactly the same order. Reuse them and load
  // triangle endpoints once, retaining the grid's Float32 max writes.
  const weights=[];
  for(let t=0;t<g.index.count;t+=3){
    if(t%192===0&&work.needed())await work("pondDivide raster");
    const a=g.index.getX(t),b=g.index.getX(t+1),c=g.index.getX(t+2);if(buried[a]&&buried[b]&&buried[c])continue;
    keep.push(a,b,c);
    const sa=S[a],sb=S[b],sc=S[c],ya=p.getY(a),yb=p.getY(b),yc=p.getY(c),da=D[a],db=D[b],dc=D[c];
    const m=Math.ceil(Math.max(Math.abs(sa-sb)+Math.abs(ya-yb),Math.abs(sa-sc)+Math.abs(ya-yc))/.2)||1;
    let ws=weights[m];
    if(!ws){
      ws=new Float64Array(3*(m+1)*(m+2)/2);let k=0;
      for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,w=j/m,q=1-u-w;ws[k++]=q;ws[k++]=u;ws[k++]=w}
      weights[m]=ws;
    }
    for(let k=0;k<ws.length;k+=3){
      const q=ws[k],u=ws[k+1],w=ws[k+2];
      const s=sa*q+sb*u+sc*w,y=ya*q+yb*u+yc*w,d=da*q+db*u+dc*w;
      const i=Math.round(s/STEP),j=Math.round((y-Y)/STEP);
      if(i>=0&&i<W&&j>=0&&j<H)frontGrid[j*W+i]=Math.max(frontGrid[j*W+i],d);
    }
  }
  await work("pondDivide raster final");g.setIndex(keep);await quarryNormals(g,work,'pondDivide normals');
  if(work.needed())await work('pondDivide normals');
  g.computeBoundingBox();g.computeBoundingSphere();
  o.castShadow=false;
  o.userData.pondDivide={blocks,triangles:keep.length/3,length:LENGTH,low,most,crest:[Math.min(...crest),Math.max(...crest)],reach:[Math.min(...reach),Math.max(...reach)]};
  front=frontGrid;return o;
}
