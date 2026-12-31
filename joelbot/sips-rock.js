import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1589.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// One fitted sandstone face behind Splash Sips and the Restoration Status board. It runs from the
// shop shoulder, round the end of the berm and back along the channel, in place of the smooth crag,
// the bare berm slabs and the drum columns that used to meet here.
// s = metres along the wall, y = metres above the plaza, w = metres out of the berm face (r 48).
// Laid like the Sun Wheel east wall: each ledge sits on the lowest open bed, so joints step.
const STEP=.5,mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)},ramp=(x,a,b)=>smooth((x-a)/(b-a));
const START=238.9,PER=48*Math.PI/180,at=deg=>(deg-START)*PER;

// Plan line: berm arc, rounded end, then the channel return.
const LINE=(()=>{
  const ctl=[];
  for(let a=START-2;a<252.05;a+=.25){const t=a*Math.PI/180;ctl.push([48*Math.cos(t),8+48*Math.sin(t)])}
  // The return turns into the Gap recess and dives under the fitted west wall (GapWestStrata), bed by bed.
  ctl.push([-14.32,-37.95],[-15.78,-39.75],[-16.08,-40.95],[-16.6,-41.85],[-17.6,-42.4],[-18.55,-43.05],[-19.2,-44.1],[-19.6,-46.05]);
  const run=[0];
  for(let i=1;i<ctl.length;i++)run.push(run[i-1]+Math.hypot(ctl[i][0]-ctl[i-1][0],ctl[i][1]-ctl[i-1][1]));
  const point=t=>{
    let i=1;while(i<ctl.length-1&&run[i]<t)i++;
    const f=(t-run[i-1])/(run[i]-run[i-1]);
    return [0,1].map(k=>mix(ctl[i-1][k],ctl[i][k],f));
  };
  // Even samples, weathered over about half a metre so ledges bend round the corner.
  const D=.1,first=2*PER,n=Math.floor((run.at(-1)-1.3-first)/D),pts=[];
  for(let i=0;i<=n;i++){
    const q=[0,0];let sum=0;
    for(let k=-12;k<=12;k++){const g=Math.exp(-((k/5)**2)),p=point(first+i*D+k*D);sum+=g;q[0]+=g*p[0];q[1]+=g*p[1]}
    pts.push([q[0]/sum,q[1]/sum]);
  }
  return {pts,D,length:n*D};
})();
export const LEN=Math.floor((LINE.length-.4)/STEP)*STEP,CELLS=LEN/STEP;
export function place(s,w){
  const f=clamp(s/LINE.D,0,LINE.pts.length-1.001),i=Math.floor(f),t=f-i,P=LINE.pts;
  const tangent=j=>{const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
  const a=tangent(i),b=tangent(i+1),x=mix(a[0],b[0],t),z=mix(a[1],b[1],t),l=Math.hypot(x,z);
  return [mix(P[i][0],P[i+1][0],t)-z/l*w,mix(P[i][1],P[i+1][1],t)+x/l*w];
}
// Bed: just proud of the retained berm, so no bare slab shows in a joint.
const bed=s=>.05+.36*(1-ramp(s,at(242.1),at(242.8)))+.15*ramp(s,at(249),at(249.7))-.12*ramp(s,at(253.8),at(256));
// Reach: never past the old rock, tight behind the kiosk and beside the status board.
function reach(s,y){
  const kiosk=(1-ramp(y,4,4.9))*(1-ramp(s,at(246.4),at(247.4))),board=ramp(s,at(249.6),at(250.7)),b=bed(s);
  const lo=mix(mix(.46,.05,kiosk),.13,board),hi=mix(mix(1.0,.15,kiosk),.46,board);
  const left=1-ramp(s,at(241.4),at(243)),back=1-.8*left*kiosk;
  return [b+mix(lo,Math.min(lo,.2),left)*back,b+mix(hi,Math.min(hi,.6),left)*back];
}
const crest=s=>13.15+.14*Math.sin(.9*s)+.08*Math.sin(2.1*s+2)-.95*(1-ramp(s,1.1,3.2))-.3*ramp(s,at(249),at(251))-2.75*ramp(s,at(253.6),at(261.5));
const drift=(s,y)=>(.16*Math.sin(.43*s+.3*y+.6)+.09*Math.sin(1.05*s-.45*y+2))*smooth(y/2)*smooth((13.6-y)/3);

export function layout(seed=1){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),rocks=[];
  const sky=Array.from({length:CELLS},(_,i)=>-.7+.2*Math.sin(i*.37+1));
  let last=0;
  for(let guard=0;guard<200;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(sky[i]<crest((i+.5)*STEP)-.35&&(low<0||sky[i]<sky[low]))low=i;
    if(low<0)break;
    let a=low,b=low;
    while(a>0&&Math.abs(sky[a-1]-sky[low])<.24)a--;
    while(b<CELLS-1&&Math.abs(sky[b+1]-sky[low])<.24)b++;
    const open=b-a+1,pick=rand();let l,h;
    if(pick<.34){l=3+2.4*rand();h=1.6+.9*rand()}
    else if(pick<.7){l=1.9+2*rand();h=.95+.6*rand()}
    else{l=2.4+3.2*rand();h=.46+.3*rand()}
    let cells=Math.round(l/STEP);
    if(open-cells<3)cells=Math.min(open,cells+3);
    if(cells<3)h=clamp(Math.min(a?sky[a-1]:99,b<CELLS-1?sky[b+1]:99)-sky[low],.42,1.6);
    const from=rand()<.5?a:b-cells+1;
    let base=-9;for(let i=from;i<from+cells;i++)base=Math.max(base,sky[i]);
    const beside=[sky[from-1],sky[from+cells]].filter(t=>Math.abs(t-base-h)<.5&&t-base>.4);
    if(beside.length)h=beside[beside.length>1&&rand()<.5?1:0]-base;
    const room=crest((from+cells/2)*STEP)-base,top=h>room-.5;
    if(top)h=Math.max(.42,room+.1);
    let d=rand();if(Math.abs(d-last)<.24)d=d>.5?d-.36:d+.36;last=d;
    rocks.push({from,cells,base,h,d,top});
    for(let i=from;i<from+cells;i++)sky[i]=base+h;
  }
  return rocks;
}

export function sipsGeometry(floor,layoutSeed=SEED){
  const P=[],C=[],I=[],tint=new T.Color();let seed=60413;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  for(const r of layout(layoutSeed)){
    const s0=r.from*STEP-(r.from?.24:0),s1=(r.from+r.cells)*STEP+(r.from+r.cells<CELLS?.24:0);
    const s=(s0+s1)/2,l=s1-s0,y=r.base-.12,h=r.h+.27,big=h>1.5;
    const ends=[-1,-.955,-.84,-.66],n=Math.max(2,Math.round(l*.66/.46));
    const us=[...ends,...Array.from({length:n-1},(_,i)=>-.66+1.32*(i+1)/n),...ends.map(u=>-u).reverse()];
    const rows=[[0,0,.5],[.05,.6,.56],[.15,.9,.74],[.32,1,.95],...(big?[[.44,1,.98],[.51,.99,.9],[.58,.99,1]]:[]),
      [.7,.97,1.03],[.85,.87,1.07],[.95,.62,1.1],[1,0,1.08]];
    if(r.top)rows.push([1.001,-1,1]);
    const base=P.length/3,m=us.length,phase=rand()*6.28,tilt=(rand()-.5)*.08;
    const taper=rand()<.6?(.14+.3*rand())*(rand()<.5?-1:1):0,side=rand()<.5?-1:1,skew=(rand()-.5)*.36;
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(.94+.12*rand());
    for(const [v,f,light] of rows)for(const u of us){
      const end=(1-Math.abs(u)**6)**(1/2.6),tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const along=clamp(s+u*l/2+skew*(v-.5)*Math.min(1,h/1.5),0,LEN);
      const Y=y+Math.min(v,1)*tall+tilt*u*l/2,Yd=Y+drift(along,Y),[lo,hi]=reach(along,Y),b=bed(along);
      const groove=big&&v===.51?.3*smooth((u*side+.25)/.5):0;
      const swell=.09*Math.sin(2.6*u+phase)+.06*Math.sin(4.7*u+3*v+phase)-.08;
      const out=mix(lo,hi,clamp(r.d+swell));
      let w=b+(out-b)*f*end*(1-groove),Z=Yd;
      if(f<0){w=-.75;Z=Math.min(Yd-.2,11.6)} // turn the crest down into the berm
      else if(r.top&&f===0&&v===1)w=-.3;
      const [px,pz]=place(along,w);
      P.push(px,floor+Z,pz);
      const shade=light*mix(.72,1,smooth((1-Math.abs(u))/.13))*(groove>.1?.86:1)*mix(.8,1,smooth(Yd/.9));
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,b=d-m,a=b-1;
      I.push(a,b,c,b,d,c);
    }
  }
  // Dark back of the joints, a finger behind the ledges. Closes any gap where a rock thins out.
  const back=P.length/3,rise=[-.75,2,5,8,10.5,1];tint.setHex(0x8a5f42).multiplyScalar(.5);
  for(let i=0;i<=CELLS;i++)rise.forEach((v,j)=>{
    const s=i*STEP,[px,pz]=place(s,bed(s)-.015);
    P.push(px,floor+Math.min(j===5?99:v,crest(s)-.4),pz);C.push(tint.r,tint.g,tint.b);
    if(i&&j){const d=back+i*6+j,c=d-1,b=d-6,a=b-1;I.push(a,c,b,b,c,d)}
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}
// Seed picked for broken joints and a mix of ledge sizes.
const SEED=24097517;

export function sipsRock(parent,floor){
  // Its own group keeps the face out of the berm batch around it.
  const root=group(parent);root.name='Splash Sips fitted sandstone';
  const m=part(root,sipsGeometry(floor),new T.MeshLambertMaterial({vertexColors:true}));
  m.name='Splash Sips · fitted ledges';m.castShadow=false;m.receiveShadow=true;
  return stoneSkin(m,ROCK.natural,'Splash Sips · fitted ledges',undefined,.24,true);
}
