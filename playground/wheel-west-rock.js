import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1573.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// Sun Wheel west wall: the tall face under the striped terrace, from the rear rock round to the Gap wall.
// One course of fitted ledges and its planting. Each ledge is laid on the lowest open bed, so joints
// step and end where rocks meet and no layer can run the length of the wall.
// s = metres along the face from z -119, y = metres above the plaza, w = metres out of the collision face.
const FACE=-16.7,BACK=-119,END=-68,FLOOR=9.5,TOP=16.4,CORE=-.95;
const R=.3,BEND=END-BACK-R,ARC=R*Math.PI/2,LAST=BEND+ARC+16.02;
// Above the closed Gap strip the ledges turn the corner. Below it they run on and die against the Gap wall.
const TURN=11.25,LAP=52.2;
const FIRST=1,STEP=.5,LEVEL=.95,CELLS=Math.floor((LAST-FIRST)/STEP);
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const drift=(s,y)=>(.21*Math.sin(.25*s+.3*y+1.9)+.12*Math.sin(.67*s-.45*y+.4)+.05*Math.sin(1.6*s+y))*smooth(y/2)*smooth((TOP-.25-y)/3);
const lapEnd=y=>51.75+.75*Math.sin(1.7*y+.8)+.3*Math.sin(4.1*y);

export function place(s,w,turn){
  if(!turn||s<=BEND)return [FACE+w,BACK+s];
  const a=Math.min(1,(s-BEND)/ARC)*Math.PI/2,on=Math.max(0,s-BEND-ARC);
  return [FACE-R+(R+w)*Math.cos(a)-on,END-R+(R+w)*Math.sin(a)];
}

// Seed picked offline for broken joints (authoring/pick-seed.mjs).
export function layout(dock,seed=142605365){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),rocks=[];
  // The wheel cars sweep close to the face at the striped terrace: nothing there leaves the collision face.
  const clear=(a,b)=>smooth((Math.max(dock[0]-b,a-dock[1])-.2)/2.5);
  const crest=(a,b)=>TOP-.02+clear(a,b)*(.07+.05*Math.sin((a+b)*.31));
  // At player height every ledge stays behind the collision face. Higher ones lean out into proper shelves.
  const reach=(a,b,y)=>mix(-.02,.62,smooth((y-3.4)/2.6)*clear(a,b));
  const sky=Array.from({length:CELLS},(_,i)=>FIRST+i*STEP>=LAP?TURN+.1:-.62+.24*Math.sin(i*.19+2)*Math.sin(i*.053+1));
  let last=0;
  for(let guard=0;guard<400;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(sky[i]<TOP-.35&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&sky[a-1]-sky[low]<.26)a--;
    while(b<CELLS-1&&sky[b+1]-sky[low]<.26)b++;
    const open=b-a+1,pick=rand();
    let l,h;
    if(pick<.36){l=4.6+3.6*rand();h=1.9+1.2*rand()}
    else if(pick<.74){l=2.8+2.6*rand();h=1.1+.8*rand()}
    else{l=3+3.8*rand();h=.55+.3*rand()}
    let cells=Math.round(l/STEP);
    if(open-cells<4)cells=Math.min(open,cells+4);
    if(cells<4)h=clamp(Math.min(a?sky[a-1]:99,b<CELLS-1?sky[b+1]:99)-sky[low],.45,1.9);
    const from=rand()<.5?a:b-cells+1;
    let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,sky[i]);
    // Finish level with a near neighbour, so the next ledge can bridge the joint between them.
    const beside=[sky[from-1],sky[from+cells]].filter(t=>Math.abs(t-bed-h)<LEVEL&&t-bed>.42);
    if(beside.length)h=beside[beside.length>1&&rand()<.5?1:0]-bed;
    const top=h>TOP-bed-.55;
    if(top)h=TOP-bed;
    const turn=bed>=TURN,s0=FIRST+from*STEP-.31;
    let s1=FIRST+(from+cells)*STEP+.31;
    if(!turn)s1=Math.min(s1,lapEnd(bed+h/2)+.4);
    if(s1-s0>.9){
      const limit=reach(s0,s1,bed);
      // Neighbouring rocks never share a face plane.
      let D=limit-(.42+.2*smooth((bed-4)/3))*rand();
      if(Math.abs(D-last)<.12)D=D>limit-.2?D-.17:D+.15;
      last=D;
      const y=bed-.13;
      rocks.push({from,cells,bed,h,s:(s0+s1)/2,l:s1-s0,y,rise:top?crest(s0,s1)-y:h+.3,D,top,turn,lip:top&&clear(s0,s1)>.5});
    }
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  return rocks;
}

function stone(dock,seed){
  const P=[],F=[],C=[],I=[],tint=new T.Color();
  let roll=90121;
  const rand=()=>((roll=roll*16807%2147483647)/2147483647);
  // The same six pigments as the fitted walls either side.
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  function grid(m,rows,at){
    const base=P.length/3;
    for(let j=0;j<rows;j++)for(let i=0;i<m;i++){
      const [s,y,w,turn,shade]=at(i,j),[x,z]=place(s,w,turn);
      P.push(x,FLOOR+y,z);F.push(s,y,w);C.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(!i||!j)continue;
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,c,b,b,c,d);
    }
  }
  // Dark backing behind the joints, from the paving up to the terrace.
  tint.setHex(0x7d5238);
  grid(2,2,(i,j)=>[i*BEND,j?TOP-.12:-.06,-.8,false,1]);
  grid(2,2,(i,j)=>[i?LAST:BEND+ARC,j?TOP-.12:TURN-1,-.8,true,1]);
  for(const {s,l,y,rise:h,D,top,turn,lip} of layout(dock,seed)){
    const big=h>1.6,ends=[-1,-.965,-.86,-.66],n=Math.max(2,Math.round(l*.66/.85));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    // A ledge that wraps the corner needs its bend sampled.
    if(turn)for(const t of [0,.33,.67,1]){const u=(BEND+t*ARC-s)*2/l;if(Math.abs(u)<.99)us.push(u)}
    us.sort((a,b)=>a-b);
    const rows=[[0,0,.5],[.045,.6,.56],[.14,.9,.74],[.31,1,.95],
      ...(big?[[.43,1,.98],[.5,.99,.9],[.57,.99,1],[.7,.97,1.03]]:[[.6,.98,1.02]]),[.83,.88,1.07],[.945,.64,1.1],[1,0,1.08]];
    if(lip)rows.push([1,-1,.9]);
    const phase=rand()*6.28,tilt=top?0:(rand()-.5)*.07,yaw=(rand()-.5)*.22;
    const taper=!top&&rand()<.6?(.16+.3*rand())*(rand()<.5?-1:1):0,side=rand()<.5?-1:1,skew=(rand()-.5)*.4;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    grid(us.length,rows.length,(i,j)=>{
      const u=us[i],[v,f,light]=rows[j],end=Math.max(0,1-Math.abs(u)**6)**(1/2.6);
      // One end of many rocks thins out and runs under its neighbour.
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const groove=big&&v===.5?.15*smooth((u*side+.25)/.5):0;
      const swell=.05*Math.sin(2.6*u+phase)+.03*Math.sin(4.7*u+3*v+phase)-.08+yaw*u*.5;
      const S=s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5)*(turn&&Math.abs(s-BEND)<l?0:1),Y=y+v*tall+tilt*u*l/2,Yd=Y+drift(S,Y);
      let w=Math.min(D,CORE+(D+swell-groove-CORE)*f*end);
      // Rim stones close under the terrace paving, just outside its rail.
      if(lip&&v===1)w=Math.min(-.14,CORE+(D+swell-CORE)*end);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.13))*(groove>.05?.86:1)*mix(.8,1,smooth(Yd/.9));
      return f<0?[S,Yd-.4,Math.min(w,-.2),turn,shade]:[S,Yd,w,turn,shade];
    });
  }
  return {P,F,C,I};
}

// Outermost stone at each (s,y), so roots sit in real joints and strands lie on the rock below them.
const CELL=.1;
export function relief({F,I},long=LAST,high=17){
  const W=Math.ceil(long/CELL)+2,H=Math.ceil(high/CELL)+2,field=new Float32Array(W*H).fill(-.8);
  for(let k=0;k<I.length;k+=3){
    const [a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3],ax=F[a]/CELL,ay=F[a+1]/CELL,bx=F[b]/CELL-ax,by=F[b+1]/CELL-ay,cx=F[c]/CELL-ax,cy=F[c+1]/CELL-ay;
    const area=bx*cy-cx*by;if(Math.abs(area)<1e-6)continue;
    for(let j=Math.max(0,Math.ceil(ay+Math.min(0,by,cy)));j<=Math.min(H-1,ay+Math.max(0,by,cy));j++)
      for(let i=Math.max(0,Math.ceil(ax+Math.min(0,bx,cx)));i<=Math.min(W-1,ax+Math.max(0,bx,cx));i++){
        const x=i-ax,y=j-ay,u=(x*cy-cx*y)/area,v=(bx*y-x*by)/area;
        if(u<0||v<0||u+v>1)continue;
        const w=F[a+2]+u*(F[b+2]-F[a+2])+v*(F[c+2]-F[a+2]),q=j*W+i;
        if(w>field[q])field[q]=w;
      }
  }
  return (s,y)=>{
    const x=clamp(s/CELL,0,W-1.01),v=clamp(y/CELL,0,H-1.01),i=Math.floor(x),j=Math.floor(v),q=j*W+i;
    return mix(mix(field[q],field[q+1],x-i),mix(field[q+W],field[q+W+1],x-i),v-j);
  };
}

// [s, height sought, size, longest strand, strands, blossoms]. Uneven on purpose: a few full plants, a few small
// ones, long bare stretches. The two in the wheel's sweep stay low, where the cars are well clear of the wall.
const PLANTS=[
  [6.5,16.4,1.05,3.6,5,2],[12.6,9.3,.8,1.9,3,0],[17.8,16.4,1.15,4.7,6,3],[20.4,16.4,.75,2.1,3,0],
  [25.6,6.4,.8,2,3,2],[36.8,5.2,.7,1.5,3,0],
  [42.9,16.4,1.1,4.1,5,0],[44.9,10.2,.85,2.5,4,3],[47.6,16.4,.8,2.6,4,2],[49,6.3,.75,1.8,3,0],
  [54.6,16.4,1,2.9,5,2],[61.2,16.4,.85,2.2,4,0]
];
const HERE={place:(s,w,y)=>place(s,w,y>TURN),rim:()=>16.36,top:16.2,above:16};
export function planting(surface,plants=PLANTS,wall=HERE){
  const P=[],C=[],I=[],tint=new T.Color();
  let roll=51713;
  const rand=()=>((roll=roll*16807%2147483647)/2147483647);
  const greens=[0x4b9142,0x5fa53f,0x7bb743,0x3f8246,0x93c04b];
  const add=(p,shade)=>{const [x,z]=wall.place(p[0],p[2],p[1]);P.push(x,FLOOR+p[1],z);C.push(tint.r*shade,tint.g*shade,tint.b*shade);return P.length/3-1};
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(t=>t/l)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  // A leaf arcs along dir and falls by sag. Its halves fold softly up from the midrib; normals are shared across it.
  function leaf(p,dir,len,wide,sag,fold,color,rows){
    tint.setHex(color);
    const d=unit(dir),side=unit(cross(d,Math.abs(d[2])>.92?[0,1,0]:[0,0,1])),up=cross(side,d);
    if(up[2]<0)for(let k=0;k<3;k++)up[k]=-up[k];
    const at=(t,k,lift)=>[0,1,2].map(q=>p[q]+d[q]*len*t+side[q]*k+up[q]*lift-(q===1?sag*len*t*t:0));
    const root=add(at(0,0,0),.62);
    let prev=null;
    for(const [t,b] of rows){
      const k=wide*b,row=[add(at(t,-k,k*fold),.98),add(at(t,0,0),.8),add(at(t,k,k*fold),1.08)];
      if(prev)I.push(prev[0],row[0],prev[1],prev[1],row[0],row[1],prev[1],row[1],prev[2],prev[2],row[1],row[2]);
      else I.push(root,row[0],row[1],root,row[1],row[2]);
      prev=row;
    }
    const tip=add(at(1,0,0),1.12);
    I.push(prev[0],tip,prev[1],prev[1],tip,prev[2]);
  }
  const small=[[.45,1]],round=[[.2,.8],[.58,.92]],broad=[[.24,.72],[.62,1]];
  // A three-sided stem tapering through a run of points.
  function stem(points,r,color,shade=1){
    tint.setHex(color);
    let prev=null;
    points.forEach((p,i)=>{
      const q=r*(1-.65*i/(points.length-1)),row=[[-1,-.4],[0,1],[1,-.4]].map(([a,b])=>add([p[0]+a*q,p[1],p[2]+b*q],shade*(b>0?1:.7)));
      if(prev)for(let k=0;k<3;k++){const n=(k+1)%3;I.push(prev[k],row[k],prev[n],prev[n],row[k],row[n])}
      prev=row;
    });
  }
  // Settle into the deepest step near the height asked for: rock below standing out, a joint behind.
  function crevice(s,want){
    let best=want,score=-9;
    for(let y=want-.9;y<=Math.min(want+.9,wall.top);y+=.1){
      const step=surface(s,y-.2)-surface(s,y+.15)-.05*Math.abs(y-want);
      if(step>score){score=step;best=y}
    }
    return best;
  }
  for(const [s,want,size,trail,strands,blossoms] of plants){
    const rim=want>wall.above,y=rim?wall.rim(s):crevice(s,want),lip=Math.max(surface(s,y-.25),surface(s,y-.12));
    const w=rim?Math.max(.02,lip-.16):lip-.1,base=[s,y,w];
    // Woody roots hold the joint and feel their way down the stone.
    for(let k=0;k<3;k++){
      const lean=(k-1)*.34+(rand()-.5)*.2,long=size*(.45+.4*rand()),pts=[[s+lean*.25,y+.05,w-.06]];
      for(let i=1;i<=4;i++){const S=s+lean*(.25+i*.24)+.04*Math.sin(i*2.1+k),Y=y-long*i/4;pts.push([S,Y,surface(S,Y)+.022])}
      stem(pts,.04*size,0x76543a);
    }
    // Trailing strands leave from under the crown, clear the lip, then settle against the face.
    for(let k=0;k<strands;k++){
      const spread=strands>1?k/(strands-1)*2-1:0,S0=s+spread*.42*size+(rand()-.5)*.16;
      const long=trail*(1-.5*Math.abs(spread)**1.4)*(.62+.38*rand()),n=Math.max(4,Math.round(long/.24)),bend=rand()*6.28,pts=[base];
      let out=w+.1;
      for(let i=1;i<=n;i++){
        const t=i/n,Y=y+.06-long*t,S=mix(s,S0,smooth(i/3))+spread*.12*t+.075*Math.sin(t*long*1.5+bend)*smooth(t*3);
        const rock=Math.max(surface(S,Y),surface(S,Y+.12),surface(S,Y-.12))+.05;
        out=i===1?Math.max(rock,out+.05):Math.max(rock,mix(out,rock,.3));
        pts.push([S,Y,out]);
      }
      stem(pts,.021,0x4a6b35);
      const count=Math.round(long/.2);
      for(let j=1;j<=count;j++){
        const t=(j-.35*rand())/count,q=t*n,i=Math.min(n-1,Math.floor(q)),p=pts[i].map((v,m)=>mix(v,pts[i+1][m],q-i));
        const hand=j%2?1:-1,r=mix(.43,.21,t)*(.8+.4*rand())*mix(.85,1,size);
        p[2]+=.02;
        leaf(p,[hand*(.55+.4*rand())*(1-.45*t),-.5-.45*rand(),.32+.3*rand()],r,r*(.31+.07*rand()),.2,.38,greens[Math.floor(rand()*5)],round);
      }
    }
    // An uneven crown over the root: long outer leaves droop, short inner ones stand.
    const crown=Math.round(7+4*size);
    for(let k=0;k<crown;k++){
      const a=(k+.5+.5*(rand()-.5))/crown*Math.PI,inner=k%3===1,r=size*(inner?.48+.14*rand():.66+.28*rand());
      leaf([s+Math.cos(a)*.1*size,y+.04,w+.03],[Math.cos(a)*1.05,inner?.95:.42+.25*rand(),.22+.62*Math.sin(a)],r,r*(.23+.05*rand()),inner?.25:.75,.4,greens[(k*2+Math.floor(rand()*2))%5],broad);
    }
    for(let k=0;k<blossoms;k++){
      const S=s+(k-(blossoms-1)/2)*.3*size+(rand()-.5)*.1,Y=y+(.2+.14*rand())*size,O=w+(.3+.12*rand())*size,color=k%2?0xe98a35:0xd9552f;
      stem([[s,y+.05,w+.04],[mix(s,S,.6),mix(y,Y,.75),mix(w,O,.6)],[S,Y,O]],.014,0x4a6b35);
      for(let j=0;j<5;j++){const a=j*1.257+k;leaf([S,Y,O],[Math.cos(a),Math.sin(a),.45],.13,.05,.1,.3,color,small)}
    }
  }
  return {P,C,I};
}

export function geometry({P,C,I}){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}
export function wheelWestShape(landZ,seed){
  const dock=[landZ-8.8-BACK,landZ+8.8-BACK],rock=stone(dock,seed);
  return {rock,leaves:planting(relief(rock))};
}
export function wheelWestRock(parent,landZ){
  const {rock,leaves}=wheelWestShape(landZ);
  const m=part(parent,geometry(rock),new T.MeshLambertMaterial({vertexColors:true,shadowSide:T.BackSide}));
  m.name='Sun Wheel · fitted west wall sandstone';
  m.castShadow=m.receiveShadow=true;
  stoneSkin(m,ROCK.natural,'Sun Wheel west wall · fitted ledges',undefined,.24,true);
  const p=part(parent,geometry(leaves),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  p.name='Sun Wheel · west wall planting';
  p.castShadow=p.receiveShadow=true;
}
