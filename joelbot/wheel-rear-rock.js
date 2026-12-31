import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1617.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {geometry,planting,relief} from './wheel-west-rock.js?v=0.1513.0-dev';

// Sun Wheel rear wall: the tall face behind the wheel, from the striped terrace to the turbine turn.
// Laid like the fitted walls either side: each ledge sits on the lowest open bed, so joints step and
// end where rocks meet. The face is taller, so its rocks are larger.
// s = metres east of x -34.2, y = metres above the plaza, w = metres out of the collision face (z -119).
const WEST=-34.2,BACK=-119,FLOOR=9.5,CORE=-.95,STEP=.5,LEVEL=.9,LEN=63.5,CELLS=LEN/STEP;
// The striped terrace meets this wall at s 17.5. Everything under it is closed ground.
const CORNER=17.5,TERRACE=16.4,HIDDEN=16.2;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const crest=s=>22.1+.26*Math.sin(.23*s+1)+.15*Math.sin(.61*s+2);
const drift=(s,y)=>(.27*Math.sin(.21*s+.27*y+2.4)+.14*Math.sin(.58*s-.4*y+1)+.05*Math.sin(1.5*s+y))*smooth(y/2)*smooth((21.6-y)/3);
// Ragged east end, lapped over the first metres of the turbine turn.
const edge=y=>61.4+1.1*Math.sin(1.15*y+.7)+.45*Math.sin(2.9*y);
// The first ledges swell into the corner and close against the west wall's own rocks.
const corner=(s,y)=>.72*smooth((CORNER+2.9-s)/2.4)*smooth((TERRACE-.3-y)/1.2);
const place=(s,w)=>[WEST+s,BACK+w];

// Seed picked offline for broken joints.
export function layout(seed=1900408233){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),rocks=[];
  // Within Joelbot's reach nothing leaves the collision face. Higher ledges lean out into shelves.
  const reach=(s,y)=>mix(-.02,.85,smooth((y-(s<CORNER+.5?TERRACE:0)-3.8)/4)*smooth((62.5-s)/5+.25));
  const sky=Array.from({length:CELLS},(_,i)=>i*STEP<HIDDEN?TERRACE-.5:-.62+.24*Math.sin(i*.19+2)*Math.sin(i*.053+1));
  let last=0;
  for(let guard=0;guard<500;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(sky[i]<crest(i*STEP)-.4&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&sky[a-1]-sky[low]<.26)a--;
    while(b<CELLS-1&&sky[b+1]-sky[low]<.26)b++;
    const open=b-a+1,pick=rand();
    let l,h;
    if(pick<.38){l=5.2+4.2*rand();h=2.2+1.4*rand()}
    else if(pick<.76){l=3.2+2.8*rand();h=1.25+.9*rand()}
    else{l=3.2+4.2*rand();h=.6+.35*rand()}
    let cells=Math.round(l/STEP);
    if(open-cells<5)cells=Math.min(open,cells+5);
    if(cells<5)h=clamp(Math.min(a?sky[a-1]:99,b<CELLS-1?sky[b+1]:99)-sky[low],.5,2.2);
    const from=rand()<.5?a:b-cells+1;
    let bed=-9;for(let i=from;i<from+cells;i++)bed=Math.max(bed,sky[i]);
    // Finish level with a near neighbour, so the next ledge can bridge the joint between them.
    const beside=[sky[from-1],sky[from+cells]].filter(t=>Math.abs(t-bed-h)<LEVEL&&t-bed>.45);
    if(beside.length)h=beside[beside.length>1&&rand()<.5?1:0]-bed;
    const room=crest((from+cells/2)*STEP)-bed,top=h>room-.65;
    if(top)h=Math.max(.5,room);
    const s0=from*STEP-.31,s1=Math.min((from+cells)*STEP+.31,edge(bed+h/2));
    if(s1-s0>1){
      const limit=reach((s0+s1)/2,bed);
      // Neighbouring rocks never share a face plane.
      let D=limit-(.4+.25*smooth((bed-4)/4))*rand();
      if(Math.abs(D-last)<.14)D=D>limit-.2?D-.19:D+.16;
      last=D;
      rocks.push({from,cells,bed,h,s:(s0+s1)/2,l:s1-s0,y:bed-.13,rise:h+(top?.13:.3),D,top});
    }
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  return rocks;
}

function stone(){
  const P=[],F=[],C=[],I=[],tint=new T.Color();
  let roll=40127;
  const rand=()=>((roll=roll*16807%2147483647)/2147483647);
  // The same six pigments as the fitted walls either side.
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  function grid(m,rows,at){
    const base=P.length/3;
    for(let j=0;j<rows;j++)for(let i=0;i<m;i++){
      const [s,y,w,shade]=at(i,j),[x,z]=place(s,w);
      P.push(x,FLOOR+y,z);F.push(s,y,w);C.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(!i||!j)continue;
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,b,c,b,d,c);
    }
  }
  // Dark backing behind the joints, then the weathered top rising under the skyline shrubs.
  tint.setHex(0x7d5238);
  grid(2,2,(i,j)=>[i?60:HIDDEN-.6,j?TERRACE:-.06,-.8,1]);
  grid(32,2,(i,j)=>[i*60/31,j?crest(i*60/31)-.2:TERRACE-.6,-.8,1]);
  tint.setHex(0xc08a65);
  grid(32,3,(i,j)=>[i*60.5/31,crest(i*60.5/31)+[-.18,.45,-3][j],[-.8,-2.1,-2.82][j],[1,.95,.7][j]]);
  for(const {s,l,y,rise:h,D,top} of layout()){
    const big=h>1.9,ends=[-1,-.965,-.86,-.66],n=Math.max(2,Math.round(l*.66/1.05));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.045,.6,.56],[.14,.9,.74],[.31,1,.95],
      ...(big?[[.43,1,.98],[.5,.99,.9],[.57,.99,1],[.7,.97,1.03]]:[[.6,.98,1.02]]),[.83,.88,1.07],[.945,.64,1.1],[1,0,1.08]];
    const phase=rand()*6.28,tilt=top?0:(rand()-.5)*.07,yaw=(rand()-.5)*.26;
    const taper=!top&&rand()<.6?(.16+.3*rand())*(rand()<.5?-1:1):0,side=rand()<.5?-1:1,skew=(rand()-.5)*.44;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    grid(us.length,rows.length,(i,j)=>{
      const u=us[i],[v,f,light]=rows[j],end=Math.max(0,1-Math.abs(u)**6)**(1/2.6);
      // One end of many rocks thins out and runs under its neighbour.
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const groove=big&&v===.5?.17*smooth((u*side+.25)/.5):0;
      const swell=.06*Math.sin(2.6*u+phase)+.035*Math.sin(4.7*u+3*v+phase)-.095+yaw*u*.5;
      const S=s+u*l/2+skew*(v-.5)*Math.min(1,h/1.6),Y=y+v*tall+tilt*u*l/2,Yd=Y+drift(S,Y);
      const out=D+corner(S,Y),w=Math.min(out,CORE+(out+swell-groove-CORE)*f*end);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.13))*(groove>.05?.86:1);
      return [S,Yd,w,shade*mix(.8,1,smooth(Yd/.9))];
    });
  }
  return {P,F,C,I};
}

// [s, height sought, size, longest strand, strands, blossoms], as on the west wall.
const RIM=30;
const PLANTS=[
  [4.2,RIM,1.15,2.6,4,2],[11.6,RIM,1.3,3.2,5,0],[20.6,RIM,1.5,5.6,6,3],[23.4,RIM,1,2.6,4,0],
  [31.8,RIM,1.35,4.2,5,2],[40.7,RIM,1.6,6.2,7,3],[43.4,RIM,1.05,3,4,0],[52.3,RIM,1.4,4.6,6,2],[58.2,RIM,1.2,3.1,5,0],
  [26.2,14.6,1.2,3.2,4,2],[21.8,7.2,1,2.3,3,0],[34.9,10.4,1.25,3.4,5,3],[37.4,16.8,.95,2.2,3,0],
  [45.9,13.1,1.15,3,4,0],[48.3,6.1,1.05,2.2,4,2],[55.6,15.6,1.2,3.6,5,3],[57.1,8.8,.95,2.1,3,0]
];
export function wheelRearShape(){
  const rock=stone(),surface=relief(rock,LEN,23);
  return {rock,leaves:planting(surface,PLANTS,{place,rim:s=>crest(s)-.05,top:21.5,above:RIM-1})};
}
export function wheelRearRock(parent){
  const {rock,leaves}=wheelRearShape();
  const m=part(parent,geometry(rock),new T.MeshLambertMaterial({vertexColors:true,shadowSide:T.BackSide}));
  m.name='Sun Wheel · fitted rear wall sandstone';
  m.castShadow=m.receiveShadow=true;
  stoneSkin(m,ROCK.natural,'Sun Wheel rear wall · fitted ledges',undefined,.24,true);
  const p=part(parent,geometry(leaves),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  p.name='Sun Wheel · rear wall planting';
  p.castShadow=p.receiveShadow=true;
}
