import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// Food Court lower walls: the east return, from the corner behind Tropical Drinks to the
// south end, then the north wall behind the three shops, fitted onto the return's edge,
// then the west wall: round the corner beside the Grill and down behind the cafe table.
// The banded face becomes a recessed backing, and interlocking ledges are fitted over
// it. Each ledge sits on the lowest open bed, so joints step and end where rocks meet
// and no course can run the length of the wall. Collision stays the straight guard.
// Coordinates are the wall export's own: plaza y=0, s = metres along the face from
// behind the shop (negative along the north wall), w = metres out toward the court.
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
// North wall: [s, half width, lowest y, reach]. Ledges stay behind the two planters and
// behind the broken buttresses that carry the upper relief down (pond-entrance.js).
const WEST=-35,SHY=[[-28.2,1.3,-1,.3,3],[1.2,1.3,-1,.3,3],[-28.2,3.4,6.6,.44,99],[-16.4,4.3,8.8,.44,99],[-4.6,3.7,6,.44,99]];
function northReach(s0,s1,y0,y1){
  let d=mix(.42,.82,smooth((y0-1.4)/3));
  for(const [s,half,low,most,high] of SHY)if(s1>s-half&&s0<s+half&&y1>low&&y0<high)d=Math.min(d,most);
  return d;
}

// West wall: s carries on below the north wall's end, round the corner and south to z=-45,
// so the bedding drift runs through the seam. Each knot is the old face's mean line.
const TURN=-33.5,FACE=(()=>{
  const k=[[-91.5,-62.46],[-92.4,-62.08],[-93.35,-61.45],[-94.25,-60.62],[-94.98,-59.6],[-95.46,-58.4],[-95.66,-57.1],
    [-95.64,-55.9],[-95.46,-54.5],[-95.2,-53],[-94.88,-51],[-94.47,-49],[-93.98,-47],[-93.47,-45]];
  const c=new T.CatmullRomCurve3(k.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal').getSpacedPoints(90);
  let s=TURN;
  return c.map((p,i)=>{
    const a=c[Math.max(0,i-1)],b=c[Math.min(90,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);
    if(i)s-=Math.hypot(p.x-a.x,p.z-a.z);
    return {x:p.x,z:p.z,s,tx:(a.x-b.x)/l,tz:(a.z-b.z)/l};
  });
})(),SOUTH=FACE[90].s;
function placeWest(s,w){
  const f=clamp((TURN-s)/(TURN-SOUTH))*90,i=Math.min(89,Math.floor(f)),a=FACE[i],b=FACE[i+1],t=f-i;
  const tx=mix(a.tx,b.tx,t),tz=mix(a.tz,b.tz,t),past=s>TURN?s-TURN:s<SOUTH?s-SOUTH:0;
  return [mix(a.x,b.x,t)+tx*past-tz*w,mix(a.z,b.z,t)+tz*past+tx*w];
}
// Exact nearest knot: order the immutable samples by z and stop only when
// the z distance alone exceeds the best full squared distance. Original
// FACE order resolves exact ties.
const faceByZ=FACE.map((p,i)=>({p,i})).sort((a,b)=>a.p.z-b.p.z||a.i-b.i);
function locateWest(x,z){
  let lo=0,hi=faceByZ.length;
  while(lo<hi){const m=(lo+hi)>>1;if(faceByZ[m].p.z<z)lo=m+1;else hi=m;}
  let best=1e9,q,bestIndex=Infinity,left=lo-1,right=lo;
  while(left>=0||right<faceByZ.length){
    const a=left>=0?(z-faceByZ[left].p.z)**2:Infinity,b=right<faceByZ.length?(z-faceByZ[right].p.z)**2:Infinity;
    if(Math.min(a,b)>best)break;
    const {p,i}=a<=b?faceByZ[left--]:faceByZ[right++];
    const d=(x-p.x)**2+(z-p.z)**2;
    if(d<best||q&&d===best&&i<bestIndex){best=d;q=p;bestIndex=i}
  }
  const dx=x-q.x,dz=z-q.z;
  return [q.s+dx*q.tx+dz*q.tz,dz*q.tx-dx*q.tz];
}

// Everything on this wall is cut back into it. LID is the old face's furthest reach below 2.4 m, one
// knot per metre from s=-33 south, less 2 cm; PEAK is the proudest a ledge can stand, and lands on LID.
// Collision is unchanged, so no stone may come nearer the court than the old face did.
const PEAK=.93,LID=[.11,.1,.09,.09,.01,.01,.02,.1,.21,.25,.17,.11,-.02,-.02,-.01,-.01,.02,.1,.15,.16,.13,.13];
function seat(s,w){
  const f=clamp(-33-s,0,20.999),i=Math.floor(f);
  return mix(LID[i],LID[i+1],f-i)+mix(.8,.5,smooth((s+37)/3.2))*(w-PEAK);
}
const layWest=(s,w)=>placeWest(s,seat(s,w));

async function ledges(yieldSlice){
  const P=[],C=[],I=[],tint=new T.Color();
  let seed=77141;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  function rock(s,y,l,h,D,top,dip=.05,lay=place){
    const big=h>1.55,ends=[-1,-.965,-.86,-.66],n=Math.max(2,Math.round(l*.66/.8));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.045,.52,.56],[.14,.88,.74],[.31,1,.95],
      ...(big?[[.43,1,.98],[.5,.99,.9],[.57,.99,1],[.7,.96,1.03]]:[[.6,.97,1.02]]),[.83,.83,1.07],[.945,.55,1.1],[1,0,1.08]];
    const base=P.length/3,m=us.length,back=-.3,phase=rand()*6.28,tilt=(rand()-.5)*dip,turn=(rand()-.5)*.24;
    const taper=rand()<.55?(.12+.26*rand())*(rand()<.5?-1:1):0,part=rand()<.5?-1:1,skew=(rand()-.5)*.3;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    const columns=us.map(u=>({u,end:(1-Math.abs(u)**6)**(1/2.6),tall:h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95)),wave:1+.07*Math.sin(2.6*u+phase),edge:mix(.7,1,smooth((1-Math.abs(u))/.13))}));
    for(const [v,f,light] of rows)for(const {u,end,tall,wave,edge} of columns){
      // The terms depending only on the column are evaluated once.
      const groove=big&&v===.5?.15*smooth((u*part+.25)/.5):0;
      const out=D*(wave+.05*Math.sin(4.7*u+3*v+phase))+turn*u*D-groove;
      const w=v===1&&top?-.95:back+(out-back)*f*end;
      const at=s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5),Y=y+v*tall+tilt*u*l/2;
      const [x,z]=lay(at,w);
      P.push(x,Y+drift(at,Y),z);
      const shade=light*edge*(groove>.05?.86:1);
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,b,c,b,d,c);
    }
  }
  const step=.5,N=Math.round(LEN/step),crest=s=>13.55+.3*Math.sin(.37*s)+.2*Math.sin(1.1*s+2);
  const crests=Float64Array.from({length:N},(_,i)=>crest(i*step));
  const sky=Array.from({length:N},(_,i)=>-.75+.3*Math.sin(i*.21)*Math.sin(i*.047+1));
  // Ragged north edge: ledges die out at different places behind the shop.
  const ragged=y=>2.1+1.7*Math.sin(1.35*y+.6)+.6*Math.sin(3.1*y);
  let last=0;
  const fitted=[];
  let toeStart=0,toeEnd=0;
  for(let guard=0;guard<400;guard++){
    if(yieldSlice.needed())await yieldSlice();
    let low=-1;
    for(let i=0;i<N;i++)if(sky[i]<crests[i]-.35&&(low<0||sky[i]<sky[low]))low=i;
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
    if(mid>ragged(bed)){
      const start=P.length/3;
      rock(mid,bed-.13,cells*step+.62,h+.3,D,top);
      if(from+cells===N&&bed<0){toeStart=start;toeEnd=P.length/3}
      if(from*step<9)fitted.push([from*step,(from+cells)*step,bed,bed+h]);
    }
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  const returnIndices=I.length;
  await north(fitted);
  const northIndices=I.length;
  await west();

  // The same lowest-bed fitting, run up against the return's ragged edge. Heights range
  // from thin partings to boulders through three beds, and no top lines up with its neighbour.
  async function north(edge){
    seed=52967;last=0;
    const n=Math.round((9-WEST)/step),at=i=>WEST+(i+.5)*step;
    const crests=Float64Array.from({length:n},(_,i)=>crest(at(i)));
    const bedAt=Array.from({length:n},(_,i)=>-.8+.35*Math.sin(i*.33)*Math.sin(i*.071+2));
    const taken=(i,y)=>edge.find(e=>at(i)>e[0]&&at(i)<e[1]&&y>e[2]&&y<e[3]);
    for(let guard=0;guard<1200;guard++){
      if(yieldSlice.needed())await yieldSlice();
      let low=-1;
      for(let i=0;i<n;i++)if(bedAt[i]<crests[i]-.35&&(low<0||bedAt[i]<bedAt[low]))low=i;
      if(low<0)break;
      const hit=taken(low,bedAt[low]+.05);
      if(hit){bedAt[low]=hit[3];continue}
      let a=low,b=low;
      const open=i=>i>=0&&i<n&&bedAt[i]-bedAt[low]<.3&&!taken(i,bedAt[i]+.05);
      while(open(a-1))a--;
      while(open(b+1))b++;
      const room=b-a+1,pick=rand();
      let l,h;
      if(pick<.24){l=5+3.4*rand();h=2.1+1.1*rand()}
      else if(pick<.52){l=6.2+4*rand();h=1.25+.7*rand()}
      else if(pick<.74){l=3+2.6*rand();h=.85+.7*rand()}
      else{l=4.2+4.6*rand();h=.45+.3*rand()}
      let cells=Math.round(l/step);
      if(room-cells<6)cells=Math.min(room,cells+5);
      const beside=[a?bedAt[a-1]:99,b<n-1?bedAt[b+1]:99];
      if(cells<4)h=clamp(Math.min(...beside)-bedAt[low],.45,1.9);
      const from=rand()<.5?a:b-cells+1,s0=WEST+from*step,s1=s0+cells*step,mid=(s0+s1)/2;
      let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,bedAt[i]);
      // Step the top away from a neighbour's so the joint doesn't run on as one line.
      if(cells>=4)for(const y of beside)if(Math.abs(bed+h-y)<.2)h+=bed+h>=y||h<.8?.3:-.3;
      // Stop under any return ledge that already hangs over this bed.
      for(const e of edge)if(e[1]>s0&&e[0]<s1&&e[2]>bed+.05&&e[2]<bed+h)h=Math.max(.4,e[2]-bed);
      const space=crest(mid)-bed,top=h>space-.5;
      if(top)h=Math.max(.45,space+.12);
      const most=northReach(s0-1.5,s1+1.5,bed,bed+h);
      let D=mix(.12,most,rand());
      if(Math.abs(D-last)<.14)D=D>most*.6?D-.17:D+.17;
      D=clamp(D,.08,most);last=D;
      // Lap one end over the neighbour so joints in successive beds don't stack into a seam.
      const lap=1.5*rand(),side=rand()<.5&&s1+lap<-1?1:-1;
      rock(mid+side*lap/2,bed-.13,cells*step+.62+lap,h+.3,D,top,.075);
      for(let i=from;i<from+cells;i++)bedAt[i]=bed+h;
    }
  }

  // Shorter, blockier stones than the north wall: this face is mostly in shade, so its joints
  // have to read from depth and broken beds. Tops step wherever two neighbours would line up.
  async function west(){
    seed=90437;last=0;
    const s0=SOUTH+.35,n=Math.round((TURN+.4-s0)/step),at=i=>s0+(i+.5)*step;
    const crests=Float64Array.from({length:n},(_,i)=>crest(at(i)));
    const bedAt=Array.from({length:n},(_,i)=>-.8+.4*Math.sin(i*.41+.7)*Math.sin(i*.13+2));
    for(let guard=0;guard<500;guard++){
      if(yieldSlice.needed())await yieldSlice();
      let low=-1;
      for(let i=0;i<n;i++)if(bedAt[i]<crests[i]-.35&&(low<0||bedAt[i]<bedAt[low]))low=i;
      if(low<0)break;
      let a=low,b=low;
      const open=i=>i>=0&&i<n&&bedAt[i]-bedAt[low]<.28;
      while(open(a-1))a--;
      while(open(b+1))b++;
      const room=b-a+1,pick=rand();
      let l,h;
      if(pick<.36){l=3.4+2.4*rand();h=1.9+1.2*rand()}
      else if(pick<.74){l=2.3+2.3*rand();h=1+.75*rand()}
      else{l=2.8+2.8*rand();h=.5+.3*rand()}
      let cells=Math.round(l/step);
      if(room-cells<4)cells=Math.min(room,cells+3);
      const beside=[a?bedAt[a-1]:99,b<n-1?bedAt[b+1]:99];
      if(cells<4)h=clamp(Math.min(...beside)-bedAt[low],.45,1.9);
      const from=rand()<.5?a:b-cells+1,lo=s0+from*step,hi=lo+cells*step,mid=(lo+hi)/2;
      let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,bedAt[i]);
      if(cells>=4)for(const y of beside)if(Math.abs(bed+h-y)<.24)h+=bed+h>=y||h<.85?.34:-.34;
      const space=crest(mid)-bed,top=h>space-.5;
      if(top)h=Math.max(.45,space+.12);
      let D=mix(.12,.74,rand());
      if(Math.abs(D-last)<.2)D=D>.45?D-.24:D+.24;
      D=clamp(D,.1,.74);last=D;
      // The seam: ends reach past the corner by different amounts and bed among the north
      // ledges. The south ends stay inside the wall.
      const lap=from+cells===n?1.7*rand():from?.9*rand():0,side=from+cells===n||rand()<.5?1:-1;
      rock(mid+side*lap/2,bed-.13,cells*step+(from?.62:.2)+lap,h+.3,D,top,.09,layWest);
      for(let i=from;i<from+cells;i++)bedAt[i]=bed+h;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  // The last bed meets the planted wall beside the picnic table. Its lower
  // roll is buried, so ease the exposed face into the adjacent toe's
  // downturned normals and contact shade at paving level (palm-garden.js).
  const {normal,color}=g.attributes;
  for(let i=toeStart;i<toeEnd;i++){
    const x=P[3*i],y=P[3*i+1],z=P[3*i+2];
    if(x> -49.6||y>=1.4||z<=-32.5)continue;
    // The neighbouring roll turns upright 65 cm above the plaza and
    // recedes toward -Z. Fade back to the cut stone before its upper lip.
    const lap=smooth((z+32.5)/2.1),rise=y-.65;
    const weight=lap*smooth((1.4-y)/.35);
    const slope=rise*(rise<0?1.55:.68);
    const turn=mix(-.72,-.35,clamp((z+30.6)/.8));
    const nx=mix(normal.getX(i),-1,weight),ny=mix(normal.getY(i),slope,weight),nz=mix(normal.getZ(i),turn,weight);
    const length=Math.hypot(nx,ny,nz);
    normal.setXYZ(i,nx/length,ny/length,nz/length);
    const shade=1-.6*lap*clamp(-rise/.65);
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
  }
  g.userData.returnTriangles=returnIndices/3;g.userData.northTriangles=(northIndices-returnIndices)/3;
  g.userData.westTriangles=(I.length-northIndices)/3;
  return g;
}

// Returns the wall geometry with the three walls remodelled, or the original if the export differs.
export async function foodCourtReturn(wall,yieldSlice){
  const p=wall.attributes.position,n=wall.attributes.normal,rock=wall.attributes._rock;
  if(!p||!n||!rock||wall.attributes.color?.itemSize!==3||!wall.index)return wall;
  const g=wall.clone(),q=g.attributes.position,m=g.attributes.normal;
  for(let i=0;i<q.count;i++){
    if(i%1024===0&&yieldSlice.needed())await yieldSlice();
    const x=q.getX(i),z=q.getZ(i);
    if(x<A[0]+WEST||z<-63.6||x<A[0]&&(z>-61.6||rock.getX(i)<.5))continue;
    // The west end keeps its curved corner; ledges run into it.
    const [s,w]=locate(x,z),t=smooth((s-WEST-.6)/1.8);
    if(w<-.65||t<=0)continue;
    const [X,Z]=place(s,mix(w,Math.min(w,-.14),t)),[ux,uz]=place(s,0),[vx,vz]=place(s,1);
    q.setX(i,X);q.setZ(i,Z);
    const nx=mix(m.getX(i),vx-ux,t),ny=m.getY(i)*(1-t),nz=mix(m.getZ(i),vz-uz,t),l=Math.hypot(nx,ny,nz)||1;
    m.setXYZ(i,nx/l,ny/l,nz/l);
  }
  // Same recessed backing for the west face, blended into the north wall's over the seam. It stays recessed
  // to its south end, where the ledges behind the restaurant (palm-shoulder.js) lap over it.
  for(let i=0;i<q.count;i++){
    if(i%256===0&&yieldSlice.needed())await yieldSlice();
    const x=q.getX(i),z=q.getZ(i),y=q.getY(i);
    if(x>-90.4||z<-63.6||z>-44.4||rock.getX(i)<.5)continue;
    const [s,w]=locateWest(x,z),t=smooth((TURN+1.2-s)/1.6);
    if(w<-1.3||t<=0)continue;
    const [X,Z]=placeWest(s,mix(w,y>12.9?Math.min(w,seat(s,-.14)):clamp(w,seat(s,-.3),seat(s,-.14)),t)),[ux,uz]=placeWest(s,0),[vx,vz]=placeWest(s,1);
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
  out.userData={...wall.userData,returnTriangles:add.userData.returnTriangles,northTriangles:add.userData.northTriangles,westTriangles:add.userData.westTriangles};
  g.dispose();add.dispose();
  out.computeBoundingBox();out.computeBoundingSphere();
  await yieldSlice();
  return out;
}
