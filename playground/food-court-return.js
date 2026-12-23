import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// Food Court east return, from the corner behind Tropical Drinks to the south end.
// The banded face becomes a recessed backing, and interlocking ledges are fitted over
// it. Each ledge sits on the lowest open bed, so joints step and end where rocks meet
// and no course can run the length of the wall. Collision stays the straight guard.
// Coordinates are the wall export's own: plaza y=0, s = metres along the face from
// behind the shop, w = metres out of the face toward the court.
const A=[-58,-62.6],R=2.8,RUN=5.8,ARC=R*Math.PI/2,LEN=RUN+ARC+30.25;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function place(s,w){
  if(s<RUN)return [A[0]+s,A[1]+w];
  const a=Math.min(1,(s-RUN)/ARC)*Math.PI/2,past=Math.max(0,s-RUN-ARC);
  return [A[0]+RUN+(R-w)*Math.sin(a),A[1]+R-(R-w)*Math.cos(a)+past];
}
function locate(x,z){
  const cx=A[0]+RUN,cz=A[1]+R;
  if(x<cx)return [x-A[0],z-A[1]];
  if(z>cz)return [RUN+ARC+z-cz,cx+R-x];
  return [RUN+Math.atan2(x-cx,cz-z)*R,R-Math.hypot(x-cx,z-cz)];
}
// Bedding drifts slowly along the wall; neighbours share it, so fitted joints stay fitted.
const drift=(s,y)=>(.2*Math.sin(.29*s+.24*y)+.11*Math.sin(.77*s-.41*y+1.3)+.05*Math.sin(1.7*s+y))*smooth(y/2);
const reach=y=>mix(.5,.95,smooth((y-1.6)/3.2));

async function ledges(yieldSlice){
  const P=[],C=[],I=[],tint=new T.Color();
  let seed=77141;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  function rock(s,y,l,h,D,top){
    const big=h>1.55,ends=[-1,-.965,-.86,-.66],n=Math.max(2,Math.round(l*.66/.8));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.045,.52,.56],[.14,.88,.74],[.31,1,.95],
      ...(big?[[.43,1,.98],[.5,.99,.9],[.57,.99,1],[.7,.96,1.03]]:[[.6,.97,1.02]]),[.83,.83,1.07],[.945,.55,1.1],[1,0,1.08]];
    const base=P.length/3,m=us.length,back=-.3,phase=rand()*6.28,tilt=(rand()-.5)*.05,turn=(rand()-.5)*.24;
    const taper=rand()<.55?(.12+.26*rand())*(rand()<.5?-1:1):0,part=rand()<.5?-1:1,skew=(rand()-.5)*.3;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    for(const [v,f,light] of rows)for(const u of us){
      const end=(1-Math.abs(u)**6)**(1/2.6);
      // One end of many rocks thins out and runs under its neighbour.
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const groove=big&&v===.5?.15*smooth((u*part+.25)/.5):0;
      const out=D*(1+.07*Math.sin(2.6*u+phase)+.05*Math.sin(4.7*u+3*v+phase))+turn*u*D-groove;
      const w=v===1&&top?-.95:back+(out-back)*f*end;
      const at=s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5),Y=y+v*tall+tilt*u*l/2;
      const [x,z]=place(at,w);
      P.push(x,Y+drift(at,Y),z);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.13))*(groove>.05?.86:1);
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,b,c,b,d,c);
    }
  }
  const step=.5,N=Math.round(LEN/step),crest=s=>13.55+.3*Math.sin(.37*s)+.2*Math.sin(1.1*s+2);
  const sky=Array.from({length:N},(_,i)=>-.75+.3*Math.sin(i*.21)*Math.sin(i*.047+1));
  // Ragged north edge: ledges die out at different places behind the shop.
  const ragged=y=>2.1+1.7*Math.sin(1.35*y+.6)+.6*Math.sin(3.1*y);
  let last=0;
  for(let guard=0;guard<400;guard++){
    if(yieldSlice.needed())await yieldSlice();
    let low=-1;
    for(let i=0;i<N;i++)if(sky[i]<crest(i*step)-.35&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&sky[a-1]-sky[low]<.26)a--;
    while(b<N-1&&sky[b+1]-sky[low]<.26)b++;
    const open=b-a+1,pick=rand();
    let l,h;
    if(pick<.3){l=4.6+3.2*rand();h=1.8+1*rand()}
    else if(pick<.72){l=2.8+2.4*rand();h=1+.7*rand()}
    else{l=3.2+3.8*rand();h=.52+.3*rand()}
    let cells=Math.round(l/step);
    if(open-cells<4)cells=Math.min(open,cells+4);
    if(cells<4){
      const walls=[a?sky[a-1]:99,b<N-1?sky[b+1]:99];
      h=clamp(Math.min(...walls)-sky[low],.45,1.9);
    }
    const from=rand()<.5?a:b-cells+1;
    let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,sky[i]);
    const mid=(from+cells/2)*step,room=crest(mid)-bed,top=h>room-.5;
    if(top)h=Math.max(.45,room+.12);
    // Neighbouring rocks never share a face plane.
    let D=mix(.3,reach(bed),rand());
    if(Math.abs(D-last)<.14)D=D>.55?D-.2:D+.16;
    D=Math.min(D,reach(bed));last=D;
    if(mid>ragged(bed))rock(mid,bed-.13,cells*step+.62,h+.3,D,top);
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}

// Returns the wall geometry with the return remodelled, or the original if the export differs.
export async function foodCourtReturn(wall,yieldSlice){
  const p=wall.attributes.position,n=wall.attributes.normal,rock=wall.attributes._rock;
  if(!p||!n||!rock||wall.attributes.color?.itemSize!==3||!wall.index)return wall;
  const g=wall.clone(),q=g.attributes.position,m=g.attributes.normal;
  for(let i=0;i<q.count;i++){
    if(i%1024===0&&yieldSlice.needed())await yieldSlice();
    const x=q.getX(i),z=q.getZ(i);
    if(x<A[0]||z<-63.6)continue;
    const [s,w]=locate(x,z),t=smooth((s-3.6)/2.6);
    if(w<-.65||t<=0)continue;
    const [X,Z]=place(s,mix(w,Math.min(w,-.14),t)),[ux,uz]=place(s,0),[vx,vz]=place(s,1);
    q.setX(i,X);q.setZ(i,Z);
    const nx=mix(m.getX(i),vx-ux,t),ny=m.getY(i)*(1-t),nz=mix(m.getZ(i),vz-uz,t),l=Math.hypot(nx,ny,nz)||1;
    m.setXYZ(i,nx/l,ny/l,nz/l);
  }
  await yieldSlice();
  const add=await ledges(yieldSlice);
  await yieldSlice();
  add.setAttribute('_rock',new T.Float32BufferAttribute(new Float32Array(add.attributes.position.count).fill(1),1));
  for(const k of Object.keys(g.attributes))if(!add.attributes[k])g.deleteAttribute(k);
  const out=mergeGeometries([g,add]);
  if(!out)return wall;
  out.userData={...wall.userData,returnTriangles:add.index.count/3};
  g.dispose();add.dispose();
  out.computeBoundingBox();out.computeBoundingSphere();
  await yieldSlice();
  return out;
}
