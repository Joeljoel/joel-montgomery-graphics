import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1598.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// Sun Wheel east wall, turbine house to the Gap end, plaza floor to the planted rim.
// Replaces six level courses. Each ledge is laid on the lowest open bed, so joints step
// and end where rocks meet and no layer can run the length of the wall.
// s = metres south of the turbine house, y = metres above the plaza, w = metres out of
// the straight collision face (x 33). The retaining core sits behind at w -.73.
const FACE=33,FLOOR=9.5,CORE=-.95,SEAM=40.4,LEN=44,STEP=.5,LEVEL=.6,CELLS=LEN/STEP;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
// Bedding wanders along the wall. Neighbours share it, so fitted joints stay fitted.
const drift=(s,y)=>(.2*Math.sin(.27*s+.3*y+.6)+.11*Math.sin(.71*s-.45*y+2)+.05*Math.sin(1.6*s+y))*smooth(y/2)*smooth((13.5-y)/3);
// Ledges run unequal distances over the smoother rock at the Gap end, closing the old straight seam.
const edge=y=>SEAM+1.55+1.05*Math.sin(1.9*y+.4)+.35*Math.sin(4.3*y);
// They swell just proud of that rock as they cross onto it, clear of the last planted pocket.
const over=s=>smooth((s-38.7)/1.5);
const crest=s=>11.72+.16*Math.sin(.41*s)+.08*Math.sin(1.3*s+2);

// Seed picked from 6000 for broken joints: the longest upright joint is 4.8 m of the 12 m face.
export function layout(pockets,seed=6477755){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),rocks=[];
  // At player height nothing leaves the collision face (5 cm at the Gap seam). Only high ledges lean out a little,
  // and those stay back from the turbine house and the four planted pockets (given in s).
  function reach(s,y,l,h){
    if(s-l/2<1.2)return -.06;
    if(y+h>4&&y<9)for(const p of pockets)if(Math.abs(p-s)<l/2+2.3)return -.02;
    return mix(-.02,.26,smooth((y-3.6)/2));
  }
  const sky=Array.from({length:CELLS},(_,i)=>-.62+.24*Math.sin(i*.19+2)*Math.sin(i*.053+1));
  let last=0;
  for(let guard=0;guard<300;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(sky[i]<crest(i*STEP)-.35&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&sky[a-1]-sky[low]<.26)a--;
    while(b<CELLS-1&&sky[b+1]-sky[low]<.26)b++;
    const open=b-a+1,pick=rand();
    let l,h;
    if(pick<.32){l=4.4+3.2*rand();h=1.8+1.1*rand()}
    else if(pick<.7){l=2.6+2.4*rand();h=1+.7*rand()}
    else{l=3+3.8*rand();h=.5+.3*rand()}
    let cells=Math.round(l/STEP);
    if(open-cells<4)cells=Math.min(open,cells+4);
    if(cells<4)h=clamp(Math.min(a?sky[a-1]:99,b<CELLS-1?sky[b+1]:99)-sky[low],.45,1.9);
    const from=rand()<.5?a:b-cells+1;
    let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,sky[i]);
    // Finish level with a near neighbour, so the next ledge can bridge the joint between them.
    const beside=[sky[from-1],sky[from+cells]].filter(t=>Math.abs(t-bed-h)<LEVEL&&t-bed>.42);
    if(beside.length)h=beside[beside.length>1&&rand()<.5?1:0]-bed;
    const room=crest((from+cells/2)*STEP)-bed,top=h>room-.5;
    if(top)h=Math.max(.45,room+.12);
    // Tuck the first rock behind the house, and stop the last ones at the ragged end.
    const s0=from*STEP-(from?.31:.7),s1=Math.min((from+cells)*STEP+.31,edge(bed+h/2));
    if(s0<SEAM&&s1-s0>1){
      const s=(s0+s1)/2,length=s1-s0,limit=reach(s,bed,length,h);
      // Neighbouring rocks never share a face plane.
      let D=limit-.42*rand();
      if(Math.abs(D-last)<.12)D=D>limit-.2?D-.17:D+.15;
      last=D;
      rocks.push({from,cells,bed,h,args:[s,bed-.13,length,h+.3,D,top]});
    }
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  return rocks;
}

export function wheelEastRock(parent,house,pockets){
  const z0=house.z1+.05,P=[],C=[],I=[],tint=new T.Color();
  let seed=90121;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  function rock(s,y,l,h,D,top){
    const big=h>1.55,ends=[-1,-.965,-.86,-.66],n=Math.max(2,Math.round(l*.66/.8));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.045,.6,.56],[.14,.9,.74],[.31,1,.95],
      ...(big?[[.43,1,.98],[.5,.99,.9],[.57,.99,1],[.7,.97,1.03]]:[[.6,.98,1.02]]),[.83,.88,1.07],[.945,.64,1.1],[1,0,1.08]];
    const base=P.length/3,m=us.length,phase=rand()*6.28,tilt=(rand()-.5)*.06,turn=(rand()-.5)*.2;
    const taper=rand()<.55?(.14+.28*rand())*(rand()<.5?-1:1):0,part=rand()<.5?-1:1,skew=(rand()-.5)*.36;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    for(const [v,f,light] of rows)for(const u of us){
      const end=(1-Math.abs(u)**6)**(1/2.6);
      // One end of many rocks thins out and runs under its neighbour.
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const groove=big&&v===.5?.15*smooth((u*part+.25)/.5):0;
      const swell=.045*Math.sin(2.6*u+phase)+.03*Math.sin(4.7*u+3*v+phase)-.075+turn*u*.5;
      const at=s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5),Y=y+v*tall+tilt*u*l/2,Yd=Y+drift(at,Y);
      const out=mix(D,mix(.05,.24,smooth((Y-3.6)/2)),over(at));
      const w=v===1&&top?CORE:CORE+(out+swell*(1-.7*over(at))-groove-CORE)*f*end;
      P.push(FACE-Math.min(w,out),FLOOR+Yd,z0+at);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.13))*(groove>.05?.86:1)*mix(.8,1,smooth(Yd/.9));
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,b,c,b,d,c);
    }
  }
  for(const r of layout(pockets.map(z=>z-z0)))rock(...r.args);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  const m=part(parent,g,new T.MeshLambertMaterial({vertexColors:true,shadowSide:T.BackSide}));
  m.name='Sun Wheel · fitted east wall sandstone';
  m.castShadow=m.receiveShadow=true;
  return stoneSkin(m,ROCK.natural,'Sun Wheel east wall · fitted ledges',undefined,.24,true);
}

// The carved Gap rock ended in a straight upright cut standing .6 m proud of this wall.
// Lean its last few metres back behind the ledges, bed by bed, so the two dive under each
// other on a ragged line. Its foot below the plaza and everything from z -60.4 on is unchanged.
export function tuckGapEnd(g){
  const {position:p,normal:n}=g.attributes;
  const inset=(y,z)=>1.5*smooth((y-8.9)/.9)*smooth((-61.55+.75*Math.sin(1.45*y+1)+.35*Math.sin(3.7*y)-z)/1.5);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=inset(y,z);
    if(!t||x>34)continue;
    const nx=n.getX(i),ny=n.getY(i)-nx*(inset(y+.05,z)-inset(y-.05,z))*10,nz=n.getZ(i)-nx*(inset(y,z+.05)-inset(y,z-.05))*10;
    const l=Math.hypot(nx,ny,nz)||1;
    p.setX(i,x+t);n.setXYZ(i,nx/l,ny/l,nz/l);
  }
  p.needsUpdate=n.needsUpdate=true;
}
