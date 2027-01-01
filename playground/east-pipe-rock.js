// Gap east wall, the flat face just right of the elevated Canopy outlet pipe (z -50.9).
// WestOutcrop is a 122 x 99 vertex sheet whose relief dies to a few centimetres here, so its bedding read as
// painted stripes. One rectangle of that sheet is re-cut as fitted ledges, in the same mesh, material and draw.
// The rectangle's border keeps its original vertices. The stone stays in front of the structural core (x 33)
// and no further out than the ledges either side of it. Collision, camera and the pipe are not involved.
const ROWS=99,COLS=122,C0=31,C1=49,R0=30,R1=85,NX=64,NY=66;
const DEEP=32.965,PROUD=32.37;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const round=t=>{t=clamp(t);return Math.sqrt(1-(1-t)*(1-t))};

// s = metres south from the pipe-side border, y = park height. Each ledge is laid on the lowest open bed,
// so joints step and stop where rocks meet, as on the fitted walls around it.
export function layout(length,y0,y1,seed=48271){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),STEP=.4,FROM=-1.2;
  const cells=Math.ceil((length+2.4)/STEP),rocks=[],sky=Array.from({length:cells},(_,i)=>y0-1.1+.45*Math.sin(i*.55+1));
  let last=0;
  for(let guard=0;guard<200;guard++){
    let low=0;for(let i=1;i<cells;i++)if(sky[i]<sky[low])low=i;
    if(sky[low]>y1+.3)break;
    let a=low,b=low;
    while(a>0&&Math.abs(sky[a-1]-sky[low])<.22)a--;
    while(b<cells-1&&Math.abs(sky[b+1]-sky[low])<.22)b++;
    const open=b-a+1,pick=rand();let l,h;
    if(pick<.36){l=2.6+1.7*rand();h=1.35+.75*rand()}
    else if(pick<.72){l=1.7+1.6*rand();h=.85+.5*rand()}
    else{l=2.2+2.4*rand();h=.5+.22*rand()}
    let n=Math.round(l/STEP);
    if(open-n<3)n=Math.min(open,n+3);
    if(n<4)h=clamp(Math.min(a?sky[a-1]:99,b<cells-1?sky[b+1]:99)-sky[low],.45,1.5);
    n=Math.min(n,open);
    const from=rand()<.5?a:b-n+1;
    let bed=-9;for(let i=from;i<from+n;i++)bed=Math.max(bed,sky[i]);
    const beside=[sky[from-1],sky[from+n]].filter(t=>Math.abs(t-bed-h)<.42&&t-bed>.42);
    if(beside.length)h=beside[0]-bed;
    let d=rand();if(Math.abs(d-last)<.27)d=d>.5?d-.38:d+.38;last=d;
    rocks.push({s0:FROM+from*STEP,s1:FROM+(from+n)*STEP,bed,h,d,tone:.74+.26*rand(),skew:(rand()-.5)*.34,
      taper:rand()<.55?(.14+.24*rand())*(rand()<.5?-1:1):0,phase:rand()*6.28,yaw:(rand()-.5)*.2});
    for(let i=from;i<from+n;i++)sky[i]=bed+h;
  }
  return rocks;
}

// Depth in front of the joint line, and shade, of the outermost rock at (s,y).
export function carve(rocks,s,y){
  const Y=y-.13*Math.sin(.62*s+.35*y+.8)-.06*Math.sin(1.5*s-.5*y+2);
  let depth=0,shade=.2;
  for(const r of rocks){
    if(Y<r.bed-.1||Y>r.bed+r.h+.1)continue;
    const v=(Y-r.bed)/r.h,S=s-r.skew*(v-.5)*Math.min(1,r.h),mid=(r.s0+r.s1)/2,half=(r.s1-r.s0)/2,u=(S-mid)/half;
    if(Math.abs(u)>1.08)continue;
    // One end of many rocks thins out under its neighbour.
    const tall=r.h*(1-Math.abs(r.taper)*smooth((u*Math.sign(r.taper)-.05)/.95));
    const below=Y-r.bed+.05,above=r.bed+tall+.05-Y,end=half*(1-Math.abs(u))+.05;
    const f=round(below/.2)*round(above/Math.min(.5,tall*.45))*round(end/.36);
    const swell=.035*Math.sin(2.4*u+r.phase)+.025*Math.sin(4.3*u+3*v+r.phase)+r.yaw*u*.4;
    const D=f*clamp(.17+.4*r.d+swell,.1,.6);
    if(D<=depth)continue;
    depth=D;
    shade=r.tone*mix(.2,1,f**1.3)*mix(.66,1.06,smooth(v*1.3));
  }
  return [depth,Math.min(1,shade)];
}

export function carveEastPipe(g){
  const {position:p,normal:n,uv,color}=g.attributes,ix=g.index;
  const list=[p,n,uv,color];
  if(list.some(a=>!a||a.isInterleavedBufferAttribute)||p.count!==ROWS*COLS||ix?.count!==(ROWS-1)*(COLS-1)*6)return false;
  // Refuse any sheet that is not the surveyed one.
  for(let c=C0;c<C1;c++)for(let r=R0;r<R1;r++){
    const k=(c*(ROWS-1)+r)*6,a=c*ROWS+r,b=a+ROWS;
    if([a,b,b+1,a,b+1,a+1].some((v,i)=>ix.getX(k+i)!==v))return false;
  }
  const id=(c,r)=>c*ROWS+r,zA=p.getZ(id(C0,R0)),zB=p.getZ(id(C1,R0)),length=zB-zA;
  if(!(zA>-48&&zA<-47.7&&zB>-39&&zB<-38))return false;
  const rocks=layout(length,p.getY(id(C0,R0)),p.getY(id(C1,R1)));
  const size=NX*NY,total=p.count+size;
  const grown=list.map(a=>{const next=new a.array.constructor(total*a.itemSize);next.set(a.array);return next});
  // Read the old sheet at a height: the two columns either side, each interpolated up its own rows.
  const old=(c,y)=>{
    let r=R0;while(r<R1-1&&p.getY(id(c,r+1))<y)r++;
    const a=id(c,r),t=clamp((y-p.getY(a))/((p.getY(a+1)-p.getY(a))||1)),at=(q,k)=>mix(q.array[a*q.itemSize+k],q.array[(a+1)*q.itemSize+k],t);
    return [at(p,0),at(uv,0),at(uv,1),at(color,0),at(color,1),at(color,2)];
  };
  const full=color.normalized?(2**(8*color.array.BYTES_PER_ELEMENT)-1):1;
  for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){
    const U=(i+.7)/(NX+.4)*(C1-C0),c=Math.min(C1-C0-1,Math.floor(U)),t=U-c,V=(j+.7)/(NY+.4),q=C0+c;
    const lo=mix(p.getY(id(q,R0)),p.getY(id(q+1,R0)),t),hi=mix(p.getY(id(q,R1)),p.getY(id(q+1,R1)),t);
    const y=mix(lo,hi,V),z=mix(p.getZ(id(q,R0)),p.getZ(id(q+1,R0)),t),s=z-zA,A=old(q,y),B=old(q+1,y),was=A.map((v,k)=>mix(v,B[k],t));
    const [depth,shade]=carve(rocks,s,y);
    // Ragged fade into the untouched stone, and shallower under the hanging plants at the upper right.
    const wander=.3*Math.sin(1.3*y+.7)+.17*Math.sin(3.1*y),roll=.25*Math.sin(1.1*s+2)+.13*Math.sin(2.7*s);
    const m=smooth(Math.min((s-.1)/(1.05+wander),(length-s-.1)/(1.25-wander),(y-lo-.05)/(.95+roll),(hi-y-.05)/(1.1-roll)));
    const plants=smooth((s-4.9)/1.2)*smooth((y-13)/1.5);
    const x=mix(was[0],Math.max(PROUD,DEEP-depth*(1-.3*plants)),m),v=p.count+i*NY+j;
    grown[0].set([x,y,z],v*3);
    grown[2].set([was[1],was[2]],v*2);
    const k=color.itemSize;
    for(let h=0;h<3;h++){const tint=mix(was[3+h],shade*full,m);grown[3][v*k+h]=full===1?tint:Math.round(tint)}
    if(k===4)grown[3][v*k+3]=full;
  }
  // Index: the untouched quads in their old order, then the re-cut rectangle.
  const I=[];
  for(let c=0;c<COLS-1;c++)for(let r=0;r<ROWS-1;r++){
    if(c>=C0&&c<C1&&r>=R0&&r<R1)continue;
    const k=(c*(ROWS-1)+r)*6;for(let i=0;i<6;i++)I.push(ix.getX(k+i));
  }
  const first=I.length,P=grown[0],at=(i,j)=>p.count+i*NY+j;
  const tri=(a,b,c)=>{
    // Same winding as the sheet: the face looks west, out of the wall.
    const y1=P[b*3+1]-P[a*3+1],z1=P[b*3+2]-P[a*3+2],y2=P[c*3+1]-P[a*3+1],z2=P[c*3+2]-P[a*3+2];
    y1*z2-z1*y2<=0?I.push(a,b,c):I.push(a,c,b);
  };
  for(let i=1;i<NX;i++)for(let j=1;j<NY;j++){
    const a=at(i-1,j-1),b=at(i,j-1),c=at(i,j),d=at(i-1,j);
    // Cut each cell along its flatter diagonal, so joints do not saw-tooth.
    if(Math.abs(P[a*3]-P[c*3])<=Math.abs(P[b*3]-P[d*3])){tri(a,b,c);tri(a,c,d)}else{tri(a,b,d);tri(b,c,d)}
  }
  const run=(count,f)=>Array.from({length:count},(_,i)=>f(i));
  const sew=(outer,inner,axis)=>{
    let a=0,b=0;const w=v=>P[v*3+axis];
    while(a<outer.length-1||b<inner.length-1){
      if(b===inner.length-1||a<outer.length-1&&w(outer[a+1])<=w(inner[b+1]))tri(outer[a],outer[++a],inner[b]);
      else tri(inner[b],inner[++b],outer[a]);
    }
  };
  sew(run(C1-C0+1,i=>id(C0+i,R0)),run(NX,i=>at(i,0)),2);
  sew(run(C1-C0+1,i=>id(C0+i,R1)),run(NX,i=>at(i,NY-1)),2);
  sew(run(R1-R0+1,j=>id(C0,R0+j)),run(NY,j=>at(0,j)),1);
  sew(run(R1-R0+1,j=>id(C1,R0+j)),run(NY,j=>at(NX-1,j)),1);
  // Normals for the new vertices only; the border keeps the sheet's own.
  const N=grown[1];
  for(let k=first;k<I.length;k+=3){
    const [a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3],e=[0,1,2].map(h=>P[b+h]-P[a+h]),f=[0,1,2].map(h=>P[c+h]-P[a+h]);
    const q=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
    for(const v of [a,b,c])if(v>=p.count*3)for(let h=0;h<3;h++)N[v+h]+=q[h];
  }
  for(let v=p.count;v<total;v++){const l=Math.hypot(N[v*3],N[v*3+1],N[v*3+2])||1;for(let h=0;h<3;h++)N[v*3+h]/=l}
  ['position','normal','uv','color'].forEach((name,i)=>g.setAttribute(name,new list[i].constructor(grown[i],list[i].itemSize,list[i].normalized)));
  g.setIndex(new ix.constructor(new ix.array.constructor(I),1));
  return true;
}
