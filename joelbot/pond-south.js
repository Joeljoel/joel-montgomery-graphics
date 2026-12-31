import {quarry,pondWork,quarryNormals} from './pond-entrance.js?v=0.1622.0-dev';
// Battery Pond south wall, behind the south fig. One stretch of the smooth authored sheet gets separate
// fitted sandstone in front of it. Scalloped_banks is only read here: works-occlusion.js certifies its
// exact bytes. Art only, so the pond's collision, water and plants stay as they were.
export const SOUTH={from:-86.75,to:-64,low:20.7,high:32};
// Past the open east end: odd stones [from, to, foot, rise, relief] that sink into the plain sheet, bare wall between.
const JOIN=[[-65.1,-63.4,20.6,1.05,.6],[-65,-64,21.75,.8,.75],[-66.3,-64.7,22.5,1.25,.9],[-64.45,-63.5,22.75,.65,.4],
  [-67.7,-65.9,23.7,.8,.95],[-64.8,-63,24.5,1.3,.55],[-65.7,-64.3,25.95,1,.8],[-64.1,-63.3,26.2,.6,.35],
  [-65.1,-62.8,27.1,.75,.45],[-65.3,-63.9,28.05,1.35,.7],[-63.65,-62.8,28.9,.65,.3],[-65.7,-64.5,29.55,.9,.8]];
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const X=-87,Y=20,W=101,H=55,STEP=.25; // sample grid over the wall
const grid=(a,x,y)=>{
  const c=Math.max(0,Math.min(W-1.001,(x-X)/STEP)),r=Math.max(0,Math.min(H-1.001,(y-Y)/STEP)),i=Math.floor(c),q=Math.floor(r)*W+i;
  return mix(mix(a[q],a[q+1],c-i),mix(a[q+W],a[q+W+1],c-i),r-Math.floor(r));
};

// The sheet's own face, and for each metre along it the furthest its old wavy shelf reaches.
async function survey(sheet,work){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,face=new Float32Array(W*H).fill(9);
  for(let t=0;t<I.count;t+=3){
    if(t%3072===0&&work.needed())await work("south survey");
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);
    const ax=(p.getX(a)-X)/STEP,ay=(p.getY(a)-Y)/STEP,az=p.getZ(a);
    const bx=(p.getX(b)-X)/STEP,by=(p.getY(b)-Y)/STEP,bz=p.getZ(b);
    const cx=(p.getX(c)-X)/STEP,cy=(p.getY(c)-Y)/STEP,cz=p.getZ(c);
    const xmax=Math.max(ax,bx,cx),xmin=Math.min(ax,bx,cx);
    if(Math.min(az,bz,cz)<-69.2||xmax<0||xmin>W)continue;
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-ex*dy;if(Math.abs(area)<1e-6)continue;
    const j1=Math.min(H-1,Math.max(ay,by,cy)),i1=Math.min(W-1,xmax);
    for(let j=Math.max(0,Math.ceil(Math.min(ay,by,cy)));j<=j1;j++)
      for(let i=Math.max(0,Math.ceil(xmin));i<=i1;i++){
        const u=((i-ax)*ey-ex*(j-ay))/area,v=(dx*(j-ay)-(i-ax)*dy)/area;
        if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)face[j*W+i]=Math.min(face[j*W+i],az+u*(bz-az)+v*(cz-az));
      }
  }
  // West of x=-85 the ridge takes over; carry the wall on straight into it. Above the crown, likewise.
  const corner=(-85-X)/STEP,reach=new Float32Array(W);
  for(let j=0;j<H;j++)for(let i=W-1;i>=0;i--){
    const q=j*W+i;
    if(i<corner)face[q]=face[q+corner-i];else if(face[q]>0)face[q]=j?face[q-W]:-66.8;
  }
  for(let i=0;i<W;i++)for(let j=12;j<44;j++)for(let k=-2;k<=2;k++)
    reach[i]=Math.min(reach[i],face[j*W+Math.max(0,Math.min(W-1,i+k))]);
  return {face:(x,y)=>grid(face,x,y),reach:x=>{const c=Math.max(0,Math.min(W-1.001,(x-X)/STEP)),i=Math.floor(c);return mix(reach[i],reach[i+1],c-i)}};
}
// The nearest line to the sheet that a reed or hanging vine keeps for itself; no stone passes it.
async function plantLine(live,face,to,work){
  const line=new Float32Array(W*H).fill(-72);
  for(const name of ['Canopy_east','Planting_east']){
    const p=live.getObjectByName(name)?.geometry.attributes.position;
    if(p)for(let v=0;v<p.count;v++){
      if(v%2048===0&&work.needed())await work("south plants");
      const x=p.getX(v),y=p.getY(v),z=p.getZ(v);
      if(z<-71||z>-65||x<X||x>to||y<Y||y>33)continue;
      const clear=face(x,y)-z;if(clear<.03||clear>2.3)continue;
      const c=(x-X)/STEP,r=(y-Y)/STEP;
      for(let j=Math.max(0,Math.ceil(r-2.6));j<=Math.min(H-1,r+2.6);j++)for(let i=Math.max(0,Math.ceil(c-2.6));i<=Math.min(W-1,c+2.6);i++)
        line[j*W+i]=Math.max(line[j*W+i],z+.05);
    }
  }
  return (x,y)=>grid(line,x,y);
}

// Camera only. The stone's real front on the same grid, kept so the boom can stop short of it.
let front=null,nearest=0;
async function keepFront(g,work){
  const p=g.attributes.position,I=g.index;const nextFront=new Float32Array(W*H).fill(9),nextNearest=g.boundingBox.min.z;
  const set=(i,j,z)=>{if(i>=0&&i<W&&j>=0&&j<H)nextFront[j*W+i]=Math.min(nextFront[j*W+i],z)};
  for(let t=0;t<I.count;t+=3){
    if(t%3072===0&&work.needed())await work("south camera grid");
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2);
    const ax=(p.getX(a)-X)/STEP,ay=(p.getY(a)-Y)/STEP,az=p.getZ(a);
    const bx=(p.getX(b)-X)/STEP,by=(p.getY(b)-Y)/STEP,bz=p.getZ(b);
    const cx=(p.getX(c)-X)/STEP,cy=(p.getY(c)-Y)/STEP,cz=p.getZ(c);
    // Preserve the three corner writes and sample order.
    set(Math.round(ax),Math.round(ay),az);set(Math.round(bx),Math.round(by),bz);set(Math.round(cx),Math.round(cy),cz);
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-ex*dy;if(Math.abs(area)<1e-6)continue;
    const j1=Math.min(H-1,Math.max(ay,by,cy)),i1=Math.min(W-1,Math.max(ax,bx,cx));
    for(let j=Math.max(0,Math.ceil(Math.min(ay,by,cy)));j<=j1;j++)
      for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));i<=i1;i++){
        const u=((i-ax)*ey-ex*(j-ay))/area,v=(dx*(j-ay)-(i-ax)*dy)/area;
        if(u>=0&&v>=0&&u+v<=1)set(i,j,az+u*(bz-az)+v*(cz-az));
      }
  }
  front=nextFront;nearest=nextNearest;
}
function frontAt(x,y,pad){
  let z=9;const i1=Math.min(W-1,Math.ceil((x+pad-X)/STEP)),j1=Math.min(H-1,Math.ceil((y+pad-Y)/STEP));
  for(let j=Math.max(0,Math.floor((y-pad-Y)/STEP));j<=j1;j++)for(let i=Math.max(0,Math.floor((x-pad-X)/STEP));i<=i1;i++)z=Math.min(z,front[j*W+i]);
  return z-pad;
}
// Share of the boom from a to e that stays clear of the stone. Anywhere else this is a bounds test.
export function southArm(a,e,pad,origin){
  if(!front||!(Math.max(a.z,e.z)>nearest-pad&&Math.min(a.z,e.z)<-65))return 1;
  const x=a.x-origin,dx=e.x-a.x,dy=e.y-a.y,dz=e.z-a.z,x1=X+(W-1)*STEP,y1=Y+(H-1)*STEP;
  if(!(Math.max(x,x+dx)>X-pad&&Math.min(x,x+dx)<x1+pad&&Math.max(a.y,e.y)>Y-pad&&Math.min(a.y,e.y)<y1+pad))return 1;
  const hit=t=>{const z=a.z+dz*t;return z>nearest-pad&&z<-65&&z>frontAt(x+dx*t,a.y+dy*t,pad)};
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.07));
  for(let i=0;i<=n;i++)if(hit(i/n)){
    if(!i)return 0;
    let lo=(i-1)/n,hi=i/n;for(let k=0;k<6;k++){const m=(lo+hi)/2;if(hit(m))hi=m;else lo=m}
    return lo;
  }
  return 1;
}
// Touching the wall, the player can stand under the stone. Look from just in front of it; nobody moves.
export function southPivot(a,pad,origin){
  const x=a.x-origin;
  if(front&&a.z>nearest-pad&&a.z<-65&&x>X&&x<X+(W-1)*STEP&&a.y>Y&&a.y<Y+(H-1)*STEP)a.z=Math.min(a.z,frontAt(x,a.y,pad)-.01);
}

export async function pondSouth(live,slice){
  const work=pondWork(slice);
  const sheet=live.getObjectByName('Scalloped_banks');if(!sheet)return null;
  const {stone,meshForFit,rand}=quarry(),{face,reach}=await survey(sheet,work),plants=await plantLine(live,face,SOUTH.to+1,work),joinPlants=await plantLine(live,face,X+(W-1)*STEP,work);
  // Each block beds on the lowest open seat, so joints and beds step and no course runs through.
  const cell=.5,n=Math.round((SOUTH.to-SOUTH.from)/cell),top=Array.from({length:n},(_,i)=>SOUTH.low-.5*(Math.floor(i/6)%2));
  const crest=x=>SOUTH.high-.25+.25*Math.sin(.6*x);
  const threshold=top.map((_,k)=>crest(SOUTH.from+(k+.5)*cell)-.4);
  let blocks=0;
  for(;;){
    if(work.needed())await work("south blocks");
    let i=-1;for(let k=0;k<n;k++)if(top[k]<threshold[k]&&(i<0||top[k]<top[i]))i=k;
    if(i<0||blocks>160)break;
    const y=top[i];let a=i,b=i+1;
    while(a>0&&Math.abs(top[a-1]-y)<.42)a--;
    while(b<n&&Math.abs(top[b]-y)<.42)b++;
    let size=Math.round((2+3.6*rand()**1.3)/cell);if(b-a-size<3)size=b-a>10?Math.ceil((b-a)/2):b-a;
    if(i-a<size&&(b-i>size||rand()<.5))b=a+size;else if(b-i<=size)a=b-size;else{a=Math.min(i,b-size);b=a+size}
    const x0=SOUTH.from+a*cell,x1=SOUTH.from+b*cell-(b===n&&rand()<.6?Math.min(1.2+1.6*rand(),.5*(b-a)*cell):0),mid=(x0+x1)/2,len=x1-x0;
    const thin=rand()<.24,rise=Math.min((thin?.55+.25*rand():1+1.05*rand())*(len<1.9?.85:1),crest(mid)-y);
    for(let k=a;k<b;k++)top[k]=y+rise;
    if(len<.7||b===n&&rand()<.5)continue; // the open end is toothed, not cut straight
    const front=.35+.85*rand(),back=-.8;
    stone(mid,y-.04,-(front+back)/2,Math.PI,len*1.13+.1,rise*1.08+.06,front-back,true);blocks++;
  }
  const tail=[];
  for(const [x0,x1,y,rise,relief] of JOIN){
    const l=(x1-x0)*1.08+.05,h=rise*1.06+.04,front=.45+.5*rand(),d=front+.8;
    stone((x0+x1)/2,y,(.8-front)/2,Math.PI,l,h,d,true);
    for(let k=8*Math.max(16,Math.min(34,2*Math.round((l+d)/.56)))+2;k--;)tail.push(relief); // quarry's vertex count
  }
  if(work.needed())await work("south blocks");
  const o=await meshForFit('Battery Pond · south wall sandstone',live,work,'south mesh'),g=o.geometry,p=g.attributes.position,buried=new Uint8Array(p.count),fitted=p.count-tail.length;
  for(let v=0;v<p.count;v++){
    if(v%1024===0&&work.needed())await work("south fitting");
    const x=p.getX(v),y=p.getY(v),out=-p.getZ(v),f=face(x,y),high=smooth((y-23.8)/2.2),relief=v<fitted?1:tail[v-fitted];
    // Almost flush where a swimmer can touch it; full relief only overhead, past the old shelf.
    const room=relief*mix(.13,.95,high),base=relief*high*(f-reach(x)),cap=Math.max(.02,f-(v<fitted?plants:joinPlants)(x,y));
    let d=out>0?base+room*(1-Math.exp(-1.6*out/room)):base+out;
    if(d>0)d=(d**-4+cap**-4)**-.25;
    buried[v]=d<-.1;p.setZ(v,f-d);
  }
  if(work.needed())await work("south fitting");
  const keep=[];
  await work.scan(g.index.count,3,512,"south clipping",t=>{
    const a=g.index.getX(t),b=g.index.getX(t+1),c=g.index.getX(t+2);
    if(!(buried[a]&&buried[b]&&buried[c]))keep.push(a,b,c);
  });
  g.setIndex(keep);
  await quarryNormals(g,work,"south normals");
  if(work.needed())await work("south normals");
  g.computeBoundingBox();g.computeBoundingSphere();
  if(work.needed())await work("south bounds");
  await keepFront(g,work);
  o.castShadow=false;o.userData.pondSouth={blocks,join:JOIN.length,triangles:keep.length/3};
  return o;
}
