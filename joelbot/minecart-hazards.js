// Physical obstructions and track failures for the West drift ride.
// Every shape is cut to the real banked or ducked cart envelope that
// minecart.js tests, in the rail frame: x across the gauge, y above the
// rail crown, z along the survey. Nothing here is lit paint or signage.
const {sin,cos,PI,abs,hypot,min,max}=Math;
const oak=0x835c41,wood=0xa7794f,dark=0x472d32,iron=0x344052,steel=0xb8c8d6;
// Heartwood exposed by a fresh break, and timber planed bare by passing carts.
const raw=0xe2bd84,rubbed=0xd3a56c,rust=0x9b5a3c,ochre=0xc9963f,tar=0x2c2628;
const WOOD=1,IRON=2,STEEL=3,GRAIN=4,RAIL=6,ROCK=0;
const flat={flat:true},lerp=(a,b,t)=>a+(b-a)*t;

// Inner face of a lean obstruction, bottom to top. +x is the side the
// rider must bank toward. A cart rolled onto that rail clears it, while
// the near rim and glove of a level cart overlap it by over 20 cm.
export const face=[[-1.06,-.62],[-.80,.1],[-.42,1.70],[-.02,1.94],[.24,2.12],[1.05,2.42]];

// kit: {slab, stud, hash, deep} from minecart-geometry.
function tools(b,p){
  const skin={[raw]:WOOD,[rubbed]:WOOD,[tar]:WOOD,[rust]:IRON};
  const bar=(c,x,y,z,X,Y,Z,w,h=w,o)=>b.beam(c,p(x,y,z),p(X,Y,Z),w,h,false,skin[c]===undefined?o:{kind:skin[c],...o});
  // Standing member with its section square to the rails. beam() turns a
  // near-vertical section by the track's own bank, which would swing the
  // wide side of a post into the lane.
  function post(c,x,y,X,Y,z,w,d=w,flat=false){
    if(b.dry)return;
    const e=!flat&&min(w,d)>=.24?.16*min(w,d):0,i=w/2,k=d/2;
    const S=e?[[e-i,-k],[i-e,-k],[i,e-k],[i,k-e],[i-e,k],[e-i,k],[-i,k-e],[-i,e-k]]:[[-i,-k],[i,-k],[i,k],[-i,k]];
    const at=(h,H)=>S.map(([u,v])=>p(h+u,H,z+v)),A=at(x,y),B=at(X,Y),n=S.length,L=hypot(X-x,Y-y);
    const kind=skin[c]??(c===iron?IRON:WOOD),seed=abs(sin(x*12.9+y*78.2+A[0].x*3.7))%1,o={kind,shade:.82+.3*seed};
    let v=seed*3;
    for(let j=0;j<n;j++){
      const m=(j+1)%n,t=v+hypot(S[m][0]-S[j][0],S[m][1]-S[j][1]);
      b.quad(c,A[j],B[j],B[m],A[m],false,{...o,uv:[0,v,L,v,L,t,0,t]});v=t;
    }
    const cap={kind:kind===WOOD?GRAIN:kind,shade:o.shade},uv=q=>q.flatMap(j=>S[j]);
    for(let j=1;j+1<n;j+=2){
      const q=[0,j,j+1,min(j+2,n-1)];
      b.quad(c,...q.map(j=>B[j]),false,{...cap,uv:uv(q)});
    }
  }
  // Long tapering shards around a broken end. a is the break, dir points
  // out of it, u and v span the section.
  function shards(a,dir,u,v,w,h,length,seed,hash,n=6){
    if(b.dry)return;
    const at=(d,i,j)=>p(a[0]+dir[0]*d+u[0]*i+v[0]*j,a[1]+dir[1]*d+u[1]*i+v[1]*j,a[2]+dir[2]*d+u[2]*i+v[2]*j);
    for(let k=0;k<n;k++){
      const i=((k%3)-1)*w*.32,j=(k<3?-.25:.25)*h,r=w*.17,q=h*.24;
      const L=length*(.3+.7*hash(seed,k,3)),ti=i+(hash(seed,k,5)-.5)*w*.4,tj=j+(hash(seed,k,6)-.5)*h*.5;
      const ring=[at(-.05,i-r,j-q),at(-.05,i+r,j-q),at(-.05,i+r,j+q),at(-.05,i-r,j+q)],tip=at(L,ti,tj);
      for(let m=0;m<4;m++)b.quad(k%2?raw:rubbed,ring[m],ring[(m+1)%4],tip,tip,false,
        {kind:WOOD,shade:.78+.36*hash(seed,k,m),uv:[0,m*.1,0,m*.1+.1,L,m*.1+.05,L,m*.1+.05]});
    }
  }
  // Convex or stepped section extruded along the track, ends chamfered in.
  function prism(points,z0,z1,color,kind,seed,hash,bevel=.07){
    if(b.dry)return;
    const cx=points.reduce((s,q)=>s+q[0],0)/points.length,cy=points.reduce((s,q)=>s+q[1],0)/points.length;
    const ring=(z,k)=>points.map(([x,y])=>{const l=hypot(cx-x,cy-y)||1;return p(x+(cx-x)/l*k,y+(cy-y)/l*k,z)});
    const rows=[ring(z0,bevel),ring(z0+bevel,0),ring(z1-bevel,0),ring(z1,bevel)],n=points.length;
    for(let j=1;j<4;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n,L=hypot(points[k][0]-points[i][0],points[k][1]-points[i][1]);
      b.quad(color,rows[j-1][i],rows[j-1][k],rows[j][k],rows[j][i],false,
        {kind,shade:(j===2?1:1.18)*(.82+.3*hash(seed,i,j)),uv:[0,0,L,0,L,z1-z0,0,z1-z0]});
    }
    const c0=p(cx,cy,z0),c1=p(cx,cy,z1);
    for(let i=0;i<n;i++){
      const k=(i+1)%n,uv=[points[i][0],points[i][1],points[k][0],points[k][1],cx,cy,cx,cy],s=.86+.24*hash(seed,i,9);
      b.quad(color,rows[0][i],rows[0][k],c0,c0,false,{kind,shade:s,uv});
      b.quad(color,rows[3][k],rows[3][i],c1,c1,false,{kind,shade:s*.8,uv});
    }
  }
  // Riveted strap round a member, bolts facing the approaching rider.
  function strap(x,y,w,h,z,stud){
    post(iron,x,y-h/2,x,y+h/2,0,w,z*2,true);
    if(!b.dry)for(const d of [-1,1])stud(b,p(x+d*w*.3,y,-z),p(x+d*w*.3,y,-z-.055),.055);
  }
  function lantern(x,y,z,X,k){
    bar(iron,X,y+.5*k+.05,z*.5,x,y+.5*k+.05,z,.06);
    b.lamp(p(x,y,z),k);
  }
  return {bar,post,shards,prism,strap,lantern};
}
// Common footing: a sill under the stringers, packed on both ends, with
// raking piles to bedrock wherever the track stands over a drop.
function footing(b,p,kit,deep,width,seed){
  const {bar}=tools(b,p);
  bar(oak,-width,-.86,0,width,-.86,0,.46,.42);
  for(const v of [-1,1]){
    bar(iron,v*(width-.24),-1.1,0,v*(width-.24),-.63,0,.52,.52,flat);
    if(deep){
      bar(oak,v*(width-.3),-1.05,0,v*(width+.35),-47,0,.44);
      bar(wood,v*(width-.3),-7,0,-v*(width-.5),-1.08,0,.25);
    }else{
      bar(oak,v*(width-.3),-1.05,0,v*(width-.2),-4.4,0,.44);
      kit.slab(b,p,v*(width+.1),-1.34,0,.62,.46,.8,seed+v);
    }
  }
}
// A crushed roadway. The set has racked toward the open side, so the hole
// left in it is a tilted slot. Three constructions of one envelope.
export function racked(b,p,kit,{seed,variant,deep,single}){
  const {bar,post,shards,prism,strap,lantern}=tools(b,p),{hash,stud,slab}=kit;
  lantern(-1.34,2.52,-.62,-1.5,.92);
  // Low lamp rakes light up the inner face, where the contact would be.
  b.lamp(p(-1.62,.62,-.72),.66);
  if(b.dry)return;
  bar(iron,-1.62,.98,-.72,-1.62,.98,0,.055);
  footing(b,p,kit,deep,single?2.1:2.3,seed);
  // Leaning prop: its inner face is the banked cart's own angle.
  const [f0,f1,f2,f3,f4,f5]=face,w=.4;
  const lean=(f2[0]-f1[0])/(f2[1]-f1[1]),off=w/2+.05;
  const X=y=>f2[0]+lean*(y-f2[1])-off;
  const prop=variant===2?iron:oak;
  post(prop,X(-.7),-.7,X(2.95),2.95,0,w,.46);
  // Rubbing strake, worn pale at rim height by every cart that didn't lean.
  post(rubbed,X(.28)+off-.031,.28,X(1.62)+off-.031,1.62,-.05,.062,.34,true);
  for(const y of [.34,1.5])if(!b.dry)stud(b,p(X(y)+off-.05,y,-.22),p(X(y)+off-.05,y,-.29),.045);
  bar(wood,-2.12,-.6,0,X(1.9)-.12,1.9,0,.32,.36);
  for(const y of [.05,2.2])strap(X(y),y,w+.09,.26,.27,stud);
  if(variant===0){
    // Broken cap: hinged down on the prop, still hung from the far post.
    bar(oak,-2.05,1.72,0,-.62,2.28,0,.44,.5);
    prism([[-1.02,1.56],[-.52,1.72],[-.08,1.98],[.2,2.16],[.16,2.66],[-.8,2.3]],-.24,.24,wood,WOOD,seed,hash);
    shards([.16,2.42,0],[.93,.37,0],[0,0,1],[-.37,.93,0],.42,.44,.62,seed,hash,6);
    if(!single){
      bar(oak,.95,2.98,0,2.52,3.06,0,.42,.46);
      shards([1,2.98,0],[-.97,-.22,0],[0,0,1],[-.2,.97,0],.4,.42,.5,seed+5,hash,6);
    }
    bar(iron,-.66,2.4,-.27,.0,2.74,-.27,.1,.05);
  }else if(variant===1){
    // Roof fall. One bedded slab jammed on the prop, lagging bowed under it.
    prism([[-2.3,1.0],[-1.34,1.12],[-.62,1.68],[-.06,1.98],[.28,2.24],[.05,2.78],[-1.1,3.05],[-2.35,2.7]],
      -.72,.78,0x9a5440,ROCK,seed,hash,.2);
    prism([[-2.45,.1],[-1.5,.26],[-1.36,1.02],[-2.4,1.14]],-.5,.62,0x80443a,ROCK,seed+3,hash,.16);
    for(const z of [-.5,.02,.54])bar(z?wood:rubbed,-1.32,1.05,z,-.2,1.9,z,.3,.1);
    if(!single)slab(b,p,2.2,-.42,.1,.4,.34,.6,seed+8);
  }else{
    // Ore chute torn off its hangers: riveted plate on two angle ribs.
    prism([[-2.2,1.3],[-1.1,1.34],[-.5,1.74],[-.04,1.98],[.22,2.2],[-.1,2.75],[-2.2,2.9]],-.6,.6,rust,IRON,seed,hash,.05);
    for(const z of [-.62,.62]){
      bar(iron,-2.2,1.32,z,-1.1,1.36,z,.12,.1);bar(iron,-1.1,1.36,z,.2,2.24,z,.12,.1);
      bar(iron,.2,2.24,z,-.1,2.74,z,.12,.1);
    }
    for(let i=0;i<5;i++){
      const t=i/4,x=lerp(-1.0,.0,t),y=lerp(1.6,2.22,t);
      stud(b,p(x,y,-.6),p(x,y,-.67),.05);
    }
    for(const z of [-.4,.4])bar(iron,-1.7,2.8,z,-2.1,3.1,z*.4,.05);
  }
  if(single)return;
  // Far post leans out with the rest of the set and leaves room to bank.
  post(oak,1.92,-.7,2.36,3.12,0,.38,.42);
  bar(wood,2.3,2.2,0,1.72,2.98,0,.24);
  strap(2.0,0,.48,.24,.25,stud);strap(2.27,2.3,.48,.24,.25,stud);
}

// Underside of every full-width beam, over the rail crown.
export const headroom=1.47;
export function crossbeam(b,p,kit,{seed,variant,deep}){
  const {bar,post,shards,strap,lantern}=tools(b,p),{hash,stud}=kit;
  // A lantern on each side at the height of the gap frames the low mouth.
  for(const v of [-1,1])lantern(v*1.66,1.06,-.56,v*2.02,.74);
  if(b.dry)return;
  footing(b,p,kit,deep,2.34,seed);
  for(const v of [-1,1]){
    post(oak,v*2.12,-.7,v*2.02,2.34,0,.4,.44);
    bar(wood,v*2.06,.62,.05,v*1.5,1.5,.05,.23);
    strap(v*2.1,-.1,.5,.26,.27,stud);
    bar(oak,v*2.02,2.2,.1,v*2.3,2.86,.62,.26);
  }
  const H=headroom;
  if(variant===0){
    // Roof cap split at midspan and sagging, propped back up with a splint.
    for(const v of [-1,1]){
      bar(oak,v*2.34,H+.49,0,v*.06,H+.29,0,.54,.56);
      shards([v*.1,H+.36,-.02],[-v,-.05,0],[0,0,1],[0,1,0],.46,.4,.42,seed+v,hash,6);
      strap(v*1.86,H+.45,.2,.66,.31,stud);
    }
    bar(rubbed,-.92,H+.085,-.28,.92,H+.085,-.28,.09,.17,flat);
    bar(iron,-.66,H+.4,-.3,.66,H+.4,-.3,.05,.2,flat);
    for(const x of [-.5,-.2,.2,.5])stud(b,p(x,H+.4,-.32),p(x,H+.4,-.38),.05);
  }else if(variant===1){
    // Fallen air main across both posts, riveted collars, timber cradle.
    const r=.27,at=(x,i,k=1)=>p(x,H+r+.02+k*r*sin(i*PI/6),k*r*cos(i*PI/6));
    for(let j=0;j<8;j++)for(let i=0;i<12;i++){
      const a=-2.5+j*.625,c=a+.625;
      b.quad(rust,at(a,i),at(c,i),at(c,i+1),at(a,i+1),false,{kind:IRON,shade:.86+.24*hash(seed,i,j)});
    }
    for(const x of [-1.55,0,1.55])for(let i=0;i<12;i++){
      const k=x?1.17:1.06;
      b.quad(iron,at(x-.09,i,k),at(x+.09,i,k),at(x+.09,i+1,k),at(x-.09,i+1,k),false,{kind:IRON});
      b.quad(iron,at(x-.09,i),at(x-.09,i+1),at(x-.09,i+1,k),at(x-.09,i,k),false,{kind:IRON});
      b.quad(iron,at(x+.09,i),at(x+.09,i+1),at(x+.09,i+1,k),at(x+.09,i,k),false,{kind:IRON});
    }
    bar(oak,-2.4,H+.72,.06,2.4,H+.72,.06,.4,.32);
    bar(rubbed,-.95,H+.06,-.3,.95,H+.06,-.3,.07,.12,flat);
  }else{
    // Twin baulks carrying a load of fallen roof.
    for(const z of [-.27,.27])bar(z<0?wood:oak,-2.42,H+.25,z,2.42,H+.25,z,.48,.5);
    for(const x of [-1.5,-.5,.55,1.45])bar(dark,x,H+.55,-.6,x,H+.55,.62,.3,.12);
    for(let i=0;i<5;i++)kit.slab(b,p,-1.6+i*.8,H+.8+.09*hash(seed,i,2),.06,.52,.26,.5,seed+i);
    for(const v of [-1,1])strap(v*1.2,H+.25,.16,.6,.56,stud);
    bar(rubbed,-.92,H+.08,-.53,.92,H+.08,-.53,.06,.16,flat);
  }
}
// Lit posts down each side of the approach, drawing in toward the beam.
export function approachPost(b,p,v,x){
  b.lamp(p(v*x,1.02,0),.56);
  if(b.dry)return;
  b.beam(wood,p(v*(x+.24),-.78,0),p(v*(x+.16),1.5,0),.22,.22,false,flat);
  b.beam(iron,p(v*(x+.17),1.36,0),p(v*x,1.36,0),.05);
}

// The end of a line. The running rails keep their section and tear free of
// the sleepers: curled up, dropped into the void or sprung one of each.
export function torn(b,p,{hash},{seed,style,dir,side=1}){
  if(b.dry)return;
  const {bar,shards}=tools(b,p);
  for(const v of [-1,1]){
    const up=style==='away'?-v*side:style==='curl'?1:style==='droop'?-1:(v===(hash(seed,1,1)<.5?-1:1)?1:-1);
    const L=(up>0?2.95:2.5)*(.86+.24*hash(seed,v,2)),out=.045*(1+.4*hash(seed,v,4)),rise=(up>0?.2:-.23)*(.85+.3*hash(seed,v,5));
    // t is plan distance from the last sound sleeper. An upturned rail
    // springs outside the car's width before it climbs above the axles, so
    // a leap from the very last tie still passes between the two horns.
    const at=t=>[v*(.61+(up>0?.62*(1-Math.exp(-t*t/.75)):out*t*t)),rise*t*t,t*(1-.035*t*t*(up>0?1:.4))];
    const N=8,ring=t=>{
      const q=at(t),e=at(t+.01),dy=e[1]-q[1],dz=e[2]-q[2],l=hypot(dy,dz),ny=dz/l,nz=-dy/l,roll=v*up*.09*t;
      return [[-.07,.004],[.07,.004],[.088,-.125],[-.088,-.125]].map(([x,h])=>
        p(q[0]+x,q[1]+ny*(h+x*roll),dir*(q[2]+nz*(h+x*roll))));
    };
    let last=ring(0);
    for(let i=1;i<=N;i++){
      const next=ring(L*i/N),a=L*(i-1)/N,c=L*i/N;
      b.quad(steel,last[0],last[1],next[1],next[0],false,{kind:RAIL,uv:[a,0,a,1,c,1,c,0]});
      b.quad(rust,last[1],last[2],next[2],next[1],false,{kind:IRON});
      b.quad(rust,last[3],last[0],next[0],next[3],false,{kind:IRON});
      b.quad(iron,last[2],last[3],next[3],next[2],false,{kind:IRON});
      last=next;
    }
    b.quad(raw,last[0],last[1],last[2],last[3],false,{kind:STEEL});
    // Sleeper halves still spiked to the rail, broken through the middle.
    for(const [i,t] of [.42,1.15,1.95].entries()){
      if(t>L-.3)continue;
      const q=at(t),tilt=.16*(hash(seed,i,v)-.5)+up*.05*t,inner=up>0?.1:.42+.2*hash(seed,i,7);
      const x0=q[0]-v*inner,x1=q[0]+v*(.4+.16*hash(seed,i,8)),y=q[1]-.21,z=dir*q[2];
      bar(i%2?wood:oak,x0,y-tilt*.4,z,x1,y+tilt*.6,z+.12*(hash(seed,i,9)-.5),.3,.17);
      shards([x0,y-tilt*.4,z],[-v,-.1*up,0],[0,0,1],[0,1,0],.28,.16,up>0?.09:.34,seed+i*3+v,hash,5);
    }
    // Snapped stringer under the lip.
    bar(dark,v*.61,-.44,0,v*.63,-.5,dir*.62,.32,.36,flat);
    shards([v*.63,-.5,dir*.62],[0,-.12,dir],[1,0,0],[0,1,0],.3,.34,.6,seed+v*7,hash,6);
  }
}
// Rail buffer at the end of a condemned road. Only the sill and lamps are
// fixed: posts, rakers and striped boards are loose in minecart-breakaway.js
// so a late leap goes through them. Low enough for a clean one to clear.
export function bufferFrame(b,p,{stud}){
  for(const v of [-1,1])b.lamp(p(v*1.92,.5,-.5),.72);
  if(b.dry)return;
  const {bar,post,strap}=tools(b,p);
  for(const v of [-1,1]){
    bar(iron,v*1.92,.02,-.5,v*1.3,-.44,0,.09);
    post(iron,v*1.92,.0,v*1.92,.18,-.5,.1);
    post(oak,v*1.24,-.62,v*1.24,-.02,0,.34,.36);
    strap(v*1.24,-.16,.42,.2,.23,stud);
  }
  bar(oak,-1.5,-.5,0,1.5,-.5,0,.34,.36);
  bar(wood,-1.3,-.4,1.02,1.3,-.4,1.02,.26);
}
export const bufferTop=.83,boards=[[.23,.31],[.62,.31]];
// Post head and raker, broken off just above the sill.
export function bufferPost(b,p,v,{stud,hash}){
  const {bar,post,strap,shards}=tools(b,p);
  post(oak,0,-.02,0,bufferTop,0,.34,.36);
  bar(wood,0,.6,.1,v*.06,-.24,1.0,.24);
  strap(0,.68,.42,.16,.23,stud);
  shards([0,0,0],[0,-1,0],[1,0,0],[0,0,1],.32,.34,.2,v+3,hash,5);
}
// One board fragment, from x0 to x1, painted in worn slanting bands.
export function boardPiece(b,p,y,h,x0,x1,seed,hash){
  const z=-.23,d=.075,skew=.2,band=.31;
  const box=(a,c,color,k)=>{
    const q=(x,Y,Z)=>p(min(x1,max(x0,x+(Y-y)/h*skew)),Y,Z);
    const lo=y-h/2,hi=y+h/2,shade=.72+.42*hash(seed,k,1),kind=WOOD;
    const F=[q(a,lo,z),q(c,lo,z),q(c,hi,z),q(a,hi,z)],B=[q(a,lo,z+d),q(c,lo,z+d),q(c,hi,z+d),q(a,hi,z+d)];
    b.quad(color,...F,false,{kind,shade,uv:[a,0,c,0,c,h,a,h]});
    b.quad(oak,B[1],B[0],B[3],B[2],false,{kind,shade:.8,uv:[a,0,c,0,c,h,a,h]});
    b.quad(raw,F[3],F[2],B[2],B[3],false,{kind,shade:.9,uv:[a,0,c,0,c,d,a,d]});
    b.quad(oak,B[0],B[1],F[1],F[0],false,{kind,shade:.6,uv:[a,0,c,0,c,d,a,d]});
  };
  let k=0;
  for(let x=x0-skew;x<x1+skew;x+=band)box(x,x+band,k++%2?tar:ochre,k);
  for(const [x,s] of [[x0,-1],[x1,1]])
    tools(b,p).shards([x,y,z+d/2],[s,0,0],[0,1,0],[0,0,1],h,d,.16,seed+s,hash,3);
}
// Where the old road went: a stopped-up heading in a freestanding stack.
export function blindHeading(b,p,kit,{seed,spire}){
  const {bar,post,strap}=tools(b,p),{slab,hash,stud}=kit;
  b.lamp(p(0,2.72,-.95),1.1);
  if(b.dry)return;
  spire(b,(x,y,z)=>p(x,y,z+1.9),0,-46,-1.1,1.75,seed);
  for(let i=0;i<5;i++)for(const v of [-1,1])
    slab(b,p,v*(1.62-.05*i),-.7+i*.94,.55,.46,.56,.8,seed+i*3+v);
  slab(b,p,0,4.2,.6,1.65,.62,.95,seed+31);
  // Dark recess, then boards nailed across it at uneven angles.
  post(tar,0,-.6,0,3.4,.75,2.5,.3,true);
  for(const v of [-1,1]){bar(oak,v*1.16,-.7,0,v*1.1,3.3,0,.4);strap(v*1.15,.1,.48,.26,.25,stud);strap(v*1.1,2.8,.48,.24,.25,stud)}
  bar(oak,-1.62,3.4,0,1.62,3.4,0,.5,.46);
  for(let i=0;i<6;i++)bar(i%3?wood:oak,-1.02,.05+i*.5+.13*(hash(seed,i,1)-.5),.16,1.02,.05+i*.5+.2*(hash(seed,i,2)-.5),.16,.1,.38,flat);
  bar(wood,-1.0,.2,.02,1.0,2.7,.02,.09,.24,flat);
  bar(iron,0,3.18,-.95,0,3.4,-.2,.06);
}
