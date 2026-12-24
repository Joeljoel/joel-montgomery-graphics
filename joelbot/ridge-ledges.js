import * as T from './vendor/three.module.min.js';

// West ridge, the two stacks across the river from the gondola terrace and raft landing: fitted ledges
// laid over the two smooth lumps of each. The lumps stay as the dark backing in the joints, so the crown, its planting and
// the skyline do not move. Each ledge is laid on the lowest open bed, so no joint runs the full width.
// Outer radius of the old lumps in decimetres, by angle from +x toward +z (rows) and height (columns).
// Sampled by authoring/build.mjs.
const DA=5,NY=14;
const HULL=[
  101,102,103,96,96,100,103,104,106,94,79,76,77,54,100,100,101,94,94,98,101,102,103,92,78,76,78,54,
  100,98,101,93,92,97,100,101,102,91,77,77,79,54,101,97,100,93,91,96,99,101,102,90,76,78,81,55,
  102,97,101,94,91,96,99,101,102,91,77,79,84,57,104,99,103,95,92,96,100,102,103,92,77,81,83,57,
  108,102,105,96,91,96,100,103,105,93,79,78,80,55,112,106,100,94,88,92,95,98,100,89,75,76,78,54,
  117,111,105,99,93,89,92,94,97,85,72,75,77,53,116,110,104,98,92,87,90,91,94,82,70,74,77,52,
  111,105,99,94,88,85,88,89,92,80,68,74,77,52,108,102,96,90,85,85,87,88,90,79,67,75,78,53,
  105,100,94,88,83,85,87,88,89,78,66,71,75,51,103,98,93,87,81,85,87,88,89,77,66,68,71,49,
  103,98,92,86,81,86,88,89,89,78,66,65,68,47,102,98,92,86,83,88,90,91,90,79,67,64,66,45,
  103,99,93,87,85,91,93,93,92,80,69,63,64,44,105,100,94,89,89,95,96,97,95,83,71,62,63,43,
  105,101,95,89,88,93,95,96,94,82,70,62,62,43,103,99,94,88,87,93,94,95,93,82,70,62,62,43,
  102,97,93,87,87,93,94,95,93,82,70,63,63,43,101,97,93,87,88,93,95,96,94,82,71,64,63,44,
  101,96,95,87,90,95,96,97,95,84,72,66,65,45,102,99,97,89,93,97,98,99,97,86,74,68,67,46,
  104,101,99,91,97,100,101,102,101,88,76,71,69,48,106,101,96,91,92,98,99,101,99,86,73,71,69,49,
  109,104,99,93,88,93,94,96,95,82,70,71,69,49,114,108,103,97,92,89,91,92,92,79,67,72,70,50,
  111,105,99,94,88,87,88,89,90,77,67,73,71,51,106,101,96,90,85,85,86,87,88,77,70,75,73,52,
  103,98,93,88,82,83,85,86,87,80,73,78,76,55,101,96,91,86,81,83,85,85,87,83,77,82,80,57,
  99,94,89,85,80,83,85,85,87,80,74,81,80,57,99,94,89,84,80,84,86,86,87,78,72,78,77,55,
  99,94,89,84,82,85,88,88,89,78,70,76,76,54,100,95,90,85,84,88,90,90,91,80,68,74,74,53,
  100,95,94,87,87,91,92,92,92,81,68,74,74,52,97,92,93,87,87,90,93,92,92,81,68,73,74,52,
  95,91,93,87,86,89,92,93,93,82,69,74,74,52,94,91,95,87,86,89,92,95,95,83,70,75,76,53,
  94,92,97,88,86,90,93,97,97,86,72,76,77,54,94,95,100,91,87,91,95,99,101,89,74,78,79,56,
  95,99,104,94,88,93,98,102,105,93,78,80,80,57,97,99,103,92,86,91,95,100,105,93,78,80,80,57,
  100,96,99,90,85,89,92,97,102,89,75,80,81,57,98,93,96,88,84,89,91,95,100,87,73,80,82,58
];
// The lower stack south of it, above the intake pipe beside the service lift.
const LIFT_HULL=[
  97,97,97,101,107,102,95,101,105,109,104,88,86,82,97,97,96,104,109,105,96,102,106,111,107,91,83,81,
  97,97,97,106,111,105,94,99,105,111,109,91,81,80,97,98,98,101,105,101,91,97,100,106,104,87,80,80,
  98,99,100,97,101,97,88,95,97,103,100,83,80,81,97,98,100,97,98,95,87,93,96,100,97,81,80,83,
  94,96,97,94,96,93,86,93,95,99,95,79,78,82,92,94,95,92,94,92,86,93,95,98,94,78,75,80,
  91,92,94,91,94,91,86,94,96,98,93,77,73,78,91,92,93,91,94,91,88,95,97,99,93,77,72,77,
  91,92,93,91,95,92,89,98,100,100,94,78,71,76,92,93,94,93,96,93,92,101,103,103,95,79,71,75,
  94,95,96,94,98,95,96,106,107,107,98,81,71,76,96,97,98,97,101,97,98,108,110,110,99,82,72,77,
  100,101,102,101,100,95,94,104,106,106,97,79,74,78,103,104,105,104,99,93,91,101,102,103,94,78,75,80,
  100,101,102,101,100,92,90,99,100,100,92,77,73,78,99,100,101,99,101,91,90,97,98,99,90,76,72,76,
  98,99,100,98,103,92,91,97,97,98,89,76,72,74,98,99,100,98,105,93,93,97,97,98,89,76,72,73,
  99,100,101,98,106,94,95,97,98,98,90,76,72,72,101,102,103,99,100,89,90,94,96,97,88,73,73,72,
  104,104,106,101,96,90,86,90,92,92,84,71,75,73,109,108,109,104,98,93,87,86,88,89,81,74,77,74,
  115,114,114,108,102,96,90,84,86,87,79,78,80,76,115,115,114,108,102,96,90,84,84,85,78,78,83,78,
  110,110,110,104,98,93,87,81,83,85,78,73,78,75,107,107,106,101,95,90,84,80,83,84,78,68,74,72,
  105,105,104,99,93,88,83,80,83,85,79,65,71,70,104,104,102,97,92,87,81,80,83,86,80,64,69,68,
  103,103,102,97,91,86,81,82,85,87,83,66,68,66,103,104,102,97,91,86,81,83,87,89,85,68,67,66,
  103,105,103,97,92,87,82,86,90,92,89,71,66,66,105,106,104,99,93,88,83,88,91,93,89,72,66,66,
  104,104,103,97,92,87,82,87,90,91,88,71,67,67,103,104,103,98,92,87,81,86,89,91,87,70,67,66,
  104,104,105,99,93,87,82,85,89,90,87,70,66,65
];
const DEG=180/Math.PI;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export function hull(a,y,{hull:H,A0,Y0}=TALL){
  const u=clamp((a*DEG-A0)/DA,0,H.length/NY-1.001),v=clamp(y-Y0,0,NY-1.001),i=Math.floor(u),j=Math.floor(v),q=i*NY+j;
  return mix(mix(H[q],H[q+1],v-j),mix(H[q+NY],H[q+NY+1],v-j),u-i)/10;
}
const R=9.2,STEP=.5;
// Arc (radians), foot and rim of the laid face; seeds for the bedding and for the ledge shapes.
export const TALL={hull:HULL,A0:-100,Y0:16,FROM:-1.6,TO:2,FOOT:17.7,TOP:28.25,seed:56501,roll:73019};
// Its north end runs into the tall stack and its south end turns behind the next shoulder.
export const LIFT={hull:LIFT_HULL,A0:-40,Y0:11,FROM:-.35,TO:2.2,FOOT:12.9,TOP:24.25,seed:41077,roll:28657};

export function layout({FROM,TO,FOOT,TOP,seed}=TALL){
  const CELLS=Math.floor((TO-FROM)*R/STEP);
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),rocks=[];
  const sky=Array.from({length:CELLS},(_,i)=>FOOT+.5*Math.sin(i*.21+1)+.3*Math.sin(i*.57));
  let last=0;
  for(let guard=0;guard<200;guard++){
    let low=0;
    for(let i=1;i<CELLS;i++)if(sky[i]<sky[low])low=i;
    if(sky[low]>TOP-.45)break;
    let a=low,b=low;
    while(a>0&&sky[a-1]-sky[low]<.3)a--;
    while(b<CELLS-1&&sky[b+1]-sky[low]<.3)b++;
    const open=b-a+1,pick=rand();
    let l,h;
    if(pick<.42){l=7+4*rand();h=1.8+.9*rand()}
    else if(pick<.72){l=5+3*rand();h=1.25+.5*rand()}
    else{l=6+4.5*rand();h=.75+.25*rand()}
    let cells=Math.round(l/STEP);
    if(open-cells<8)cells=Math.min(open,cells+8);
    const from=rand()<.5?a:b-cells+1;
    let bed=0;for(let i=from;i<from+cells;i++)bed=Math.max(bed,sky[i]);
    // A narrow slot closes level with its lower neighbour so the next ledge bridges it.
    if(cells<5)h=clamp(Math.min(sky[a-1]??99,sky[b+1]??99)-bed,.6,2.2);
    if(bed+h>TOP-.6)h=TOP-bed;
    let out=.15+.75*rand();
    if(Math.abs(out-last)<.2)out=out>.5?out-.3:out+.3;
    last=out;
    // The rim keeps close to the old crown so the skyline and its planting stay put.
    if(bed+h>TOP-.1)out*=.45;
    if(cells>2)rocks.push({s:(from+cells/2)*STEP,l:cells*STEP+.36,y:bed-.12,h:h+.2,out});
    for(let i=from;i<from+cells;i++)sky[i]=bed+h;
  }
  return rocks;
}

// One geometry per ledge, in ridge space. `shade` is a per-vertex tint for the baked colours.
export function ridgeLedges(stack=TALL){
  let {roll}=stack;const {FROM}=stack;
  const rand=()=>((roll=roll*16807%2147483647)/2147483647);
  return layout(stack).map(({s,l,y,h,out})=>{
    const P=[],S=[],I=[],mid=l>6?[-.4,.03,.42]:[-.25,.28];
    const us=[-1,-.94,-.74,...mid,.74,.94,1];
    const big=h>1.7,rows=[[0,0,.5],[.1,.8,.62],[.27,1,.9],...(big?[[.55,.95,.96]]:[]),[.8,.93,1.05],[.94,.7,1.12],[1,0,1.1]];
    const phase=rand()*6.28,yaw=(rand()-.5)*.5,tilt=(rand()-.5)*.05,thin=(.2+.35*rand())*(rand()<.5?-1:1),skew=(rand()-.5)*1.1;
    const a0=FROM+s/R,tone=Math.floor(rand()*4),value=.88+.2*rand();
    const reach=a=>{let r=0;for(let k=0;k<=4;k++)r=Math.max(r,hull(a,y+h*(.14+.17*k),stack));return r};
    let mean=0;for(let k=-2;k<=2;k++)mean+=reach(a0+k*l/(5*R))/5;
    for(const [j,[v,f,light]] of rows.entries())for(const [i,u] of us.entries()){
      const end=Math.max(0,1-Math.abs(u)**5)**.4,tall=h*(1-Math.abs(thin)*smooth(u*Math.sign(thin)));
      const a=a0+(u*l/2+skew*(v-.5))/R;
      const Y=y+v*tall+tilt*u*l/2+.16*Math.sin(3.1*a+.35*y);
      const local=reach(a),back=hull(a,Y,stack)-.55;
      // Flatter than the hull it covers, so each ledge reads as one block.
      const face=Math.max(local+.1,mix(local,mean,.6)+out+yaw*u*.5+.07*Math.sin(3*u+phase+v));
      const r=back+(face-back)*f*end;
      P.push(r*Math.cos(a),Y,r*Math.sin(a));
      S.push(light*mix(.68,1,smooth((1-Math.abs(u))/.16)));
      if(!i||!j)continue;
      const m=us.length,d=j*m+i,c=d-1,b=d-m,q=b-1;
      I.push(q,c,b,b,c,d);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));
    geometry.setIndex(I);geometry.computeVertexNormals();
    return {geometry,tone,shade:I.map(i=>S[i]*value)};
  });
}
// The ledges are the last pieces in the row's existing one-draw bake.
export function tintLedges(mesh,ledges){
  const c=mesh.geometry.attributes.color,all=ledges.flatMap(l=>l.shade);
  for(let i=0,o=c.count-all.length;i<all.length;i++)
    c.setXYZ(o+i,Math.min(1,c.getX(o+i)*all[i]),Math.min(1,c.getY(o+i)*all[i]),Math.min(1,c.getZ(o+i)*all[i]));
  c.needsUpdate=true;
}
