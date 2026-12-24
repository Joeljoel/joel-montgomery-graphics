import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';

// Fitted sandstone for the tutorial entry corridor, from the spawn wall round to the dive screen, and down both
// sides of the lane to the arena arch.
// The authored walls were one 20 m sheet per side with a stretched photo and the same shallow waves end to end,
// and flat quads on the jambs. Those sheets are lifted out of TutorialEntry and laid again as separate ledges.
// Every stone stays inside the two metre wall, behind the plane the player and camera collide with. The painted
// plinth, boards, gate, seating, shadow silhouette and collision are the originals.
const FOOT=9.55,TOP=29.6,BACK=.52,SINK=.6,STEP=.6,LAP=.28,R=.9;
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

// Straight faces run with the rock on the left hand: outward = (-tz, tx). Ends tuck behind the next wall.
const straight=(x,z,tx,tz,length)=>({length,bends:[],at:(s,w)=>[x+tx*s-tz*w,z+tz*s+tx*w]});
// The dive leg and the north side are one run, so the beds carry round the outer corner at (116,124).
const LEG=124-R-101.4,ARC=R*Math.PI/2;
const north={length:LEG+ARC+194.6-116-R,bends:[LEG,LEG+ARC/2,LEG+ARC],at(s,w){
  if(s<=LEG)return [116-w,101.4+s];
  if(s>=LEG+ARC)return [116+R+s-LEG-ARC,124+w];
  const a=(s-LEG)/R;return [116+R-(R+w)*Math.cos(a),124-R+(R+w)*Math.sin(a)];
}};
// South side of the lane. It laps the last of the west wall, turns the jamb at (102,113) and dies behind the arch.
const TURN=.5,WRAP=1.5,BEND=TURN*Math.PI/2;
const lane={length:WRAP+BEND+102-TURN-73.4,bends:[WRAP,WRAP+BEND/2,WRAP+BEND],at(s,w){
  if(s<=WRAP)return [102+w,113+TURN+WRAP-s];
  if(s>=WRAP+BEND)return [102-TURN-s+WRAP+BEND,113-w];
  const a=(s-WRAP)/TURN;return [102-TURN+(TURN+w)*Math.cos(a),113+TURN-(TURN+w)*Math.sin(a)];
}};
export const RUNS=[
  {name:'north',seed:73121,...north},
  {name:'south',seed:20983,...straight(194.6,138,-1,0,93.2)},
  {name:'spawn',seed:5417,...straight(194,123.4,0,1,15.2)},
  // Open: held just short of the jamb, under the stones that turn the corner into the lane.
  {name:'west',seed:38861,open:true,stop:25.15,...straight(102,138.6,0,-1,25.6)},
  // The lane keeps its authored wall core just behind the joints, so only the turned jamb needs a backing.
  {name:'lane south',seed:61403,core:[WRAP-.3,WRAP,WRAP+BEND/2,WRAP+BEND,WRAP+BEND+1.8],wrap:WRAP,...lane},
  {name:'lane north',seed:15773,core:[],...straight(73.4,102,1,0,43.2)}
];
// Old sheets to lift: which axis faces the lane, its shallow relief band, and the stretch along the wall.
const OLD=[
  {face:2,lo:123.63,hi:124.03,from:116,to:197},{face:0,lo:115.97,hi:116.37,from:99,to:124},
  {face:2,lo:137.97,hi:138.38,from:99,to:197},{face:0,lo:193.97,hi:194.38,from:121,to:141},
  {face:0,lo:101.63,hi:102.03,from:113,to:141},
  {face:2,lo:101.63,hi:102.03,from:74,to:116},{face:2,lo:112.97,hi:113.37,from:74,to:102}
];

// Each ledge is set on the lowest open bed, so joints step and stop at their neighbours. Larger stones up high.
export function layout({length,seed}){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),cells=Math.round(length/STEP),rocks=[];
  const sky=Array.from({length:cells},(_,i)=>FOOT-.5+.3*Math.sin(i*.31+seed%7));
  let last=0;
  for(let guard=0;guard<900;guard++){
    let low=0;for(let i=1;i<cells;i++)if(sky[i]<sky[low])low=i;
    if(sky[low]>TOP-.3)break;
    let a=low,b=low;
    while(a>0&&Math.abs(sky[a-1]-sky[low])<.3)a--;
    while(b<cells-1&&Math.abs(sky[b+1]-sky[low])<.3)b++;
    const open=b-a+1,pick=rand(),big=1+.4*smooth((sky[low]-15)/7);let l,h;
    if(pick<.38){l=5.6+4.4*rand();h=1.9+1.2*rand()}
    else if(pick<.74){l=3.2+3.6*rand();h=1.2+.75*rand()}
    else{l=5+5*rand();h=.66+.32*rand()}
    let n=Math.round(l*big/STEP);h*=big;
    if(open-n<4)n=Math.min(open,n+4);
    n=Math.min(n,open);
    if(n<4)h=clamp(Math.min(a?sky[a-1]:99,b<cells-1?sky[b+1]:99)-sky[low],.6,2.2);
    const from=rand()<.5?a:b-n+1;
    let bed=-9,under=99;for(let i=from;i<from+n;i++){bed=Math.max(bed,sky[i]);under=Math.min(under,sky[i])}
    const beside=[sky[from-1],sky[from+n]].filter(t=>Math.abs(t-bed-h)<.55&&t-bed>.6);
    if(beside.length)h=beside[0]-bed;
    if(TOP-bed-h<.7)h=Math.max(.5,TOP+.1-bed);
    let d=rand();if(Math.abs(d-last)<.27)d=d>.5?d-.38:d+.38;last=d;
    rocks.push({from,n,bed,under,h,d,lean:[rand()-.5,rand()-.5],first:from===0,end:from+n===cells,tone:.96+.24*rand(),hue:Math.floor(rand()*6),phase:rand()*6.28,yaw:(rand()-.5)*.16});
    for(let i=from;i<from+n;i++)sky[i]=bed+h;
  }
  return rocks;
}

// One warp shared by the whole run bends the beds and leans the upright joints, and keeps neighbours fitted.
const warpY=(s,y)=>(.42*Math.sin(.19*s+.11*y+.6)+.2*Math.sin(.47*s-.23*y+2)+.08*Math.sin(1.1*s+.5*y))*smooth((TOP-y)/2.5);
const warpS=(s,y)=>.2*Math.sin(.9*y+.33*s)+.1*Math.sin(2.1*y+.7*s+1);

function* buildRockGeometry(){
  const P=[],C=[],I=[],tint=new T.Color();
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  const put=(run,s,y,w,shade)=>{const [x,z]=run.at(s,w);P.push(x,Math.min(y,TOP),z);C.push(tint.r*shade,tint.g*shade,tint.b*shade)};
  const grid=(base,cols,rows)=>{for(let i=1;i<cols;i++)for(let j=1;j<rows;j++){
    const d=base+i*rows+j,c=d-1,b=d-rows,a=b-1;I.push(a,c,b,b,c,d);
  }};
  for(const run of RUNS){
    let piece=0;for(const r of layout(run)){
      if((piece++&15)===0)yield "ledges";
      // Neighbours overlap and die into each other: a crease between two stones, not a band of mortar.
      const s0=r.from*STEP+(r.first?run.wrap?Math.min(1.1*r.phase/6.28,.35*r.n*STEP):0:-LAP),s1=(r.from+r.n)*STEP+(r.end?0:LAP),l=s1-s0,edge=Math.min(.62,l*.22);
      const foot=r.under-.1,h=r.bed+r.h+.14-foot,lip=Math.min(.24,h*.2),brow=Math.min(.5,h*.32);
      const inner=Math.max(1,Math.round((l-2*edge)/(run.core?2.8:2.1)));
      const us=[s0,s0+.07,s0+edge,...Array.from({length:inner-1},(_,i)=>s0+edge+(l-2*edge)*(i+1)/inner),s1-edge,s1-.07,s1];
      for(const b of run.bends)if(b>s0+edge&&b<s1-edge)us.push(b);
      us.sort((a,b)=>a-b);
      const rows=[[0,0,.36],[lip,.86,.8],...(h>1.3?[[h*.5,1,1]]:[]),[h-brow,.95,1.06],[h,0,.55]];
      const base=P.length/3;tint.setHex(pigments[r.hue]).multiplyScalar(r.tone);
      us.forEach((s,i)=>{
        const u=(s-s0)/l*2-1,flat=run.open&&r.end&&i===us.length-1;
        const rim=Math.min(i,us.length-1-i),f=flat||rim>1?1:rim?.52:0;
        for(const [v,g,shade] of rows){
          const y=foot+v,lap=run.wrap?.25+.75*smooth(s/run.wrap-.4):1,lean=rim<2&&!flat?.34*r.lean[i<2?0:1]*(v/h*2-1):0,S=Math.min(run.stop??run.length,flat?s:clamp(s+lean+warpS(s,y),0,run.length));
          const swell=.045*Math.sin(2.3*u+r.phase)+.035*Math.sin(3.7*u+1.7*v+r.phase)+r.yaw*u;
          const face=clamp((.05+.27*(1-r.d)+swell)*lap,.02,.36),k=f*g;
          put(run,S,y+warpY(s,y),k?-(face+(1-k)*.5):-SINK,rim>1||flat?shade:rim?shade*.8:.36);
        }
      });
      grid(base,us.length,rows.length);
    }
    // Dark back of the joints. The stones die into it, so no joint opens through the wall.
    tint.setHex(0x8a5f42).multiplyScalar(.1);
    const base=P.length/3,stops=run.core??[0,...run.bends,run.length];
    for(const s of stops)for(const y of [FOOT-.3,TOP])put(run,s,y,run.core?-.44:-BACK,1);
    grid(base,stops.length,2);
  }
  // Bedding ledge along the plinth, under the lowest joints.
  tint.setHex(0xa8754f).multiplyScalar(.7);
  for(const [x0,x1,z0,z1] of [[116,194.7,123.3,124],[116,116.7,101.4,123.3],[101.3,194.7,138,138.7],[194,194.7,124,138],[101.3,102,113,138],[73.4,101.3,113,113.7],[73.4,116,101.3,102]]){
    const a=P.length/3;for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]]){P.push(x,FOOT+.012,z);C.push(tint.r,tint.g,tint.b)}
    I.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}

// The jamb's bare core ended in a flat post, proud of the stones and straight through the plinth. Lift that end,
// draw the core back inside the turned corner and close the plinth's own end strips across the gap.
const near=(a,b,e=.008)=>Math.abs(a-b)<e;
function jambShift(W,n,i){
  const [x,y,z]=W[i];if(!near(z,113))return null;
  if(n.getX(i)>.9&&near(x,101.58))return [0,.5];
  return n.getZ(i)<-.9&&y>6&&y<9.6&&(near(x,100.165,.025)||near(x,101.835,.025))?[101-x,0]:null;
}

// Lifts the old corridor sheets out of the loaded asset. Leaves it untouched unless every one is found.
function* liftSheets(asset){
  asset.updateMatrixWorld(true);
  const hits=OLD.map(()=>0),next=[],shifts=[],v=new T.Vector3();
  let ends=0;
  const meshes=[];asset.traverse(o=>{if(o.isMesh&&o.geometry.index)meshes.push(o)});
  for(const o of meshes){
    const sheet=!!o.material.map; // the trim has none, and only gives up the post
    const p=o.geometry.attributes.position,ix=o.geometry.index,W=[],keep=[];
    for(let i=0;i<p.count;i++){if(i%1024===0)yield "vertex transform";v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);W.push([v.x,v.y,v.z])}
    for(let i=0;i<p.count;i++){if(i%1024===0)yield "jamb survey";const by=jambShift(W,o.geometry.attributes.normal,i);if(by)shifts.push([p,i,by])}
    for(let i=0;i<ix.count;i+=3){
      if(i%3072===0)yield "sheet triangles";
      const ia=ix.getX(i),ib=ix.getX(i+1),ic=ix.getX(i+2),a=W[ia],b=W[ib],c=W[ic];
      if(near(a[2],113)&&a[0]>100.4&&a[0]<101.6&&near(b[2],113)&&b[0]>100.4&&b[0]<101.6&&
         near(c[2],113)&&c[0]>100.4&&c[0]<101.6&&Math.max(a[1],b[1],c[1])>29){ends++;continue}
      let k=-1;
      if(sheet&&a[1]>FOOT-.1&&b[1]>FOOT-.1&&c[1]>FOOT-.1)for(let j=0;j<OLD.length;j++){
        const {face,lo,hi,from,to}=OLD[j];
        if(!(a[face]>lo&&a[face]<hi&&b[face]>lo&&b[face]<hi&&c[face]>lo&&c[face]<hi))continue;
        const mid=(a[2-face]+b[2-face]+c[2-face])/3;
        if(mid>from&&mid<to){k=j;break}
      }
      if(k<0)keep.push(ia,ib,ic);else hits[k]++;
    }
    if(keep.length<ix.count)next.push([o.geometry,keep]);
  }
  if(hits.some(n=>n<100)||ends!==2||shifts.length<18)return 0;
  for(const [p,i,[x,z]] of shifts){p.setX(i,p.getX(i)+x);p.setZ(i,p.getZ(i)+z)}
  for(const [g,keep] of next)g.setIndex(keep);
  return hits.reduce((a,b)=>a+b,ends);
}

function runSync(job){let it;do{it=job.next()}while(!it.done);return it.value}
export function tutorialRockGeometry(){return runSync(buildRockGeometry())}
function* buildRock(asset){
  const lifted=yield* liftSheets(asset);
  if(!lifted)return null;
  yield "sheet finish";
  const geometry=yield* buildRockGeometry();
  yield "ledge finish";
  const m=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
  m.name='Tutorial corridor · fitted ledges';m.castShadow=false;m.receiveShadow=true;
  m.userData.liftedTriangles=lifted;
  asset.add(m);
  return stoneSkin(m,ROCK.natural,'Tutorial corridor · fitted ledges',undefined,0,true);
}

export function tutorialRock(asset){return runSync(buildRock(asset))}
export async function tutorialRockSliced(asset,slice){
  const job=buildRock(asset);let budget=performance.now(),it;
  do{it=job.next();if(!it.done&&performance.now()-budget>=5){await slice(it.value);budget=performance.now()}}while(!it.done);
  return it.value;
}
