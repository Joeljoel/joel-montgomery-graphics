import {layout,carve} from './east-pipe-rock.js?v=0.919.0-dev';

// Gap east wall, from the end of the pipe re-cut (z -38.5) south to the turn beside the Hub deck.
// The sheet's shallow bands ran unbroken along this stretch. One rectangle of it is re-cut as fitted ledges,
// in the same mesh, material and draw, continuing the rock around the outlet pipe.
// The border keeps its original vertices, and the stone stays inside the depth of the ledges beside it,
// in front of the structural core (x 33). Collision, camera and planting are not involved.
// Under the water line the same cut runs on down to the seabed: older, more worn ledges fitted beneath the
// dry ones, ending in a broken toe that slopes under the sand. The dry ledges keep their exact shape.
const ROWS=99,COLS=122,C0=49,RB=1,R0=22,R1=88,NX=72,NL=42,NY=66,SOUTH=-26.4;
const DEEP=32.965,PROUD=32.37;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

// The drowned face. gap = metres to the underside of the dry ledges, so the lower stone rounds in beneath them.
function drowned(length,y0,y1,dry){
  const rocks=layout(length,y0,y1,61927);
  let seed=7043;const rand=()=>((seed=seed*16807%2147483647)/2147483647),fallen=[];
  for(let s=.7;s<length-.8;s+=.75+1.25*rand()){
    const r=.32+.42*rand();fallen.push({s,y:.22+.3*rand(),r,h:r*(.55+.3*rand()),out:.5+.45*rand(),tone:.7+.25*rand()});
  }
  const foot=s=>{let low=99;for(const r of dry)if(s>=r.s0&&s<r.s1)low=Math.min(low,r.bed);return low};
  return s=>{
    const near=[-.32,-.2,-.1,0,.1,.2,.32].map(o=>[o,foot(s+o)]);
    return y=>{
      const Y=y-.13*Math.sin(.62*s+.35*y+.8)-.06*Math.sin(1.5*s-.5*y+2); // as carve()
      const gap=Math.min(...near.map(([o,f])=>Math.hypot(Math.max(0,f-Y),o)));
      if(Y>=near[3][1]||gap<=0)return [0,.2];
      const tuck=smooth(gap/.3);
      let [depth,shade]=carve(rocks,s+.2*Math.sin(1.3*y+.4*s)+.09*Math.sin(3.1*y+1.1*s),y+.27*Math.sin(.6*s+1)+.09*Math.sin(1.9*s+.6*y)+.05*s);
      // Patches where the current has worn the joints nearly away, and slow hollows across the beds.
      const melt=.72*smooth(.5+.55*Math.sin(.8*s+.9*y+.6)+.35*Math.sin(1.7*s-1.3*y+2));
      const broad=.25+.1*Math.sin(.9*s-.6*y)+.05*Math.sin(2.3*s+1.9*y);
      depth=mix(depth,Math.max(broad,depth*.75),melt);shade=mix(shade,Math.max(shade,.72),melt);
      depth-=.12*Math.exp(-(((y-1.9-.35*Math.sin(.7*s))/.5)**2));
      depth=Math.max(0,depth)*tuck;shade*=mix(.45,1,tuck);
      // Toe: a sloping skirt, higher in places, with fallen pieces bedded in it.
      const high=1.3+.4*Math.sin(.75*s+.4)+.2*Math.sin(1.9*s+2),skirt=1-clamp(y/high);
      depth+=.95*skirt**1.25;shade=mix(shade,.95,.6*smooth(skirt*1.6));
      for(const b of fallen){
        const u=(s-b.s)/b.r,v=(y-b.y)/b.h,q=u*u+v*v+.25*u*v;
        if(q>=1)continue;
        const D=b.out*Math.sqrt(1-q)+.35*skirt;
        if(D>depth){depth=D;shade=b.tone*mix(.55,1.05,smooth((v+1)/1.5))*mix(.6,1,smooth((1-q)/.35))}
      }
      return [depth,Math.min(1,shade)];
    };
  };
}

export function carveEastWall(g){
  const {position:p,normal:n,uv,color}=g.attributes,ix=g.index,list=[p,n,uv,color];
  if(list.some(a=>!a||a.isInterleavedBufferAttribute)||p.count<ROWS*COLS||!ix)return false;
  const id=(c,r)=>c*ROWS+r,zA=p.getZ(id(C0,R0));
  let C1=C0;while(C1<COLS-1&&p.getZ(id(C1+1,R0))<SOUTH&&p.getZ(id(C1+1,R0))>p.getZ(id(C1,R0)))C1++;
  const length=p.getZ(id(C1,R0))-zA;
  // Refuse any sheet that is not the surveyed one.
  if(!(zA>-39&&zA<-38&&length>10&&length<13))return false;
  const inside=v=>{const c=Math.floor(v/ROWS),r=v%ROWS;return v<ROWS*COLS&&c>=C0&&c<=C1&&r>=RB&&r<=R1};
  const I=[];let cut=0;
  for(let i=0;i<ix.count;i+=3){
    const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];
    if(t.every(inside))cut++;else I.push(...t);
  }
  if(cut!==(C1-C0)*(R1-RB)*2)return false;

  const rocks=layout(length,p.getY(id(C0,R0)),p.getY(id(C1,R1)),90533);
  const under=drowned(length,p.getY(id(C0,RB)),p.getY(id(C0,R0)),rocks),NJ=NL+NY;
  const total=p.count+NX*NJ,grown=list.map(a=>{const next=new a.array.constructor(total*a.itemSize);next.set(a.array);return next});
  // Read the old sheet at a height, on the columns either side.
  const old=(c,y,from)=>{
    let r=from;while(r<R1-1&&p.getY(id(c,r+1))<y)r++;
    const a=id(c,r),t=clamp((y-p.getY(a))/((p.getY(a+1)-p.getY(a))||1)),at=(q,k)=>mix(q.array[a*q.itemSize+k],q.array[(a+1)*q.itemSize+k],t);
    return [at(p,0),at(uv,0),at(uv,1),at(color,0),at(color,1),at(color,2),at(p,2)];
  };
  const full=color.normalized?(2**(8*color.array.BYTES_PER_ELEMENT)-1):1;
  for(let i=0,below;i<NX;i++)for(let J=0;J<NJ;J++){
    const wet=J<NL,j=wet?J:J-NL,ra=wet?RB:R0,rb=wet?R0:R1;
    const U=(i+.7)/(NX+.4)*(C1-C0),c=Math.min(C1-C0-1,Math.floor(U)),t=U-c,V=wet?(j+.7)/(NL+.2):(j+.7)/(NY+.4),q=C0+c;
    const lo=mix(p.getY(id(q,ra)),p.getY(id(q+1,ra)),t),hi=mix(p.getY(id(q,rb)),p.getY(id(q+1,rb)),t);
    const y=mix(lo,hi,V),z=mix(p.getZ(id(q,R0)),p.getZ(id(q+1,R0)),t),s=z-zA,A=old(q,y,ra),B=old(q+1,y,ra),was=A.map((v,k)=>mix(v,B[k],t));
    if(!J)below=under(s);
    let [depth,shade]=carve(rocks,s,y);
    if(y<8){const [d,l]=below(y);if(d>depth){depth=d;shade=l}}
    // Quick ragged fade beside the pipe rock, longer into the rounded turn, longest under water. The bottom edge is buried.
    const wander=.22*Math.sin(1.4*y+2)+.12*Math.sin(3.3*y),roll=.2*Math.sin(1.2*s+1)+.1*Math.sin(2.9*s);
    const deep=1-smooth((y-5.2)/2.4),reach=deep*(.75+.35*Math.sin(2.1*y+.5));
    const m=smooth(Math.min((s-.05)/(.55+wander+reach),(length-s-.1)/(1.15-wander+.4*deep),wet?(y-lo)/.25:1,wet?1:(hi-y-.05)/(1-roll)));
    const proud=mix(PROUD,31.85,1-smooth((y-.7)/1.2)),silt=.24*(1-smooth((y-.3)/1.5));
    let x=mix(was[0],Math.max(proud,DEEP-depth),m);
    // The Hub bank's dark backing ends just behind the turn. Wet stone never sits deeper than the old face there.
    x=mix(x,Math.min(x,was[0]-.02),smooth((z+28.8)/.8)*(1-smooth((y-6.8)/.9)));
    const v=p.count+i*NJ+J,k=color.itemSize;
    grown[0].set([x,y,wet?was[6]:z],v*3); // the wet columns lean with the sheet at the turn
    grown[2].set([was[1],was[2]],v*2);
    for(let h=0;h<3;h++){const tint=mix(was[3+h],shade*full*(1-silt*[.7,.55,.9][h]),m);grown[3][v*k+h]=full===1?tint:Math.round(tint)}
    if(k===4)grown[3][v*k+3]=full;
  }
  const first=I.length,P=grown[0],at=(i,j)=>p.count+i*NJ+j;
  const tri=(a,b,c)=>{ // the face looks west, out of the wall
    const y1=P[b*3+1]-P[a*3+1],z1=P[b*3+2]-P[a*3+2],y2=P[c*3+1]-P[a*3+1],z2=P[c*3+2]-P[a*3+2];
    y1*z2-z1*y2<=0?I.push(a,b,c):I.push(a,c,b);
  };
  for(let i=1;i<NX;i++)for(let j=1;j<NJ;j++){
    const a=at(i-1,j-1),b=at(i,j-1),c=at(i,j),d=at(i-1,j);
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
  sew(run(C1-C0+1,i=>id(C0+i,RB)),run(NX,i=>at(i,0)),2);
  sew(run(C1-C0+1,i=>id(C0+i,R1)),run(NX,i=>at(i,NJ-1)),2);
  sew(run(R1-RB+1,j=>id(C0,RB+j)),run(NJ,j=>at(0,j)),1);
  sew(run(R1-RB+1,j=>id(C1,RB+j)),run(NJ,j=>at(NX-1,j)),1);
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
