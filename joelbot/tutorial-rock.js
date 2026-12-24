import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';

// Fitted sandstone for the tutorial entry corridor, from the spawn wall round to the dive screen.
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
export const RUNS=[
  {name:'north',seed:73121,...north},
  {name:'south',seed:20983,...straight(194.6,138,-1,0,93.2)},
  {name:'spawn',seed:5417,...straight(194,123.4,0,1,15.2)},
  // Open: ends flush with the retained jamb at z 113.
  {name:'west',seed:38861,open:true,...straight(102,138.6,0,-1,25.6)}
];
// Old sheets to lift: which axis faces the lane, its shallow relief band, and the stretch along the wall.
const OLD=[
  {face:2,lo:123.63,hi:124.03,from:116,to:197},{face:0,lo:115.97,hi:116.37,from:99,to:124},
  {face:2,lo:137.97,hi:138.38,from:99,to:197},{face:0,lo:193.97,hi:194.38,from:121,to:141},
  {face:0,lo:101.63,hi:102.03,from:113,to:141}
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

export function tutorialRockGeometry(){
  const P=[],C=[],I=[],tint=new T.Color();
  const pigments=[0xc48d66,0xbd865f,0xcb956d,0xc08a65,0xc79069,0xb98260];
  const put=(run,s,y,w,shade)=>{const [x,z]=run.at(s,w);P.push(x,Math.min(y,TOP),z);C.push(tint.r*shade,tint.g*shade,tint.b*shade)};
  const grid=(base,cols,rows)=>{for(let i=1;i<cols;i++)for(let j=1;j<rows;j++){
    const d=base+i*rows+j,c=d-1,b=d-rows,a=b-1;I.push(a,c,b,b,c,d);
  }};
  for(const run of RUNS){
    for(const r of layout(run)){
      // Neighbours overlap and die into each other: a crease between two stones, not a band of mortar.
      const s0=r.from*STEP-(r.first?0:LAP),s1=(r.from+r.n)*STEP+(r.end?0:LAP),l=s1-s0,edge=Math.min(.62,l*.22);
      const foot=r.under-.1,h=r.bed+r.h+.14-foot,lip=Math.min(.24,h*.2),brow=Math.min(.5,h*.32);
      const inner=Math.max(1,Math.round((l-2*edge)/2.1));
      const us=[s0,s0+.07,s0+edge,...Array.from({length:inner-1},(_,i)=>s0+edge+(l-2*edge)*(i+1)/inner),s1-edge,s1-.07,s1];
      for(const b of run.bends)if(b>s0+edge&&b<s1-edge)us.push(b);
      us.sort((a,b)=>a-b);
      const rows=[[0,0,.36],[lip,.86,.8],...(h>1.3?[[h*.5,1,1]]:[]),[h-brow,.95,1.06],[h,0,.55]];
      const base=P.length/3;tint.setHex(pigments[r.hue]).multiplyScalar(r.tone);
      us.forEach((s,i)=>{
        const u=(s-s0)/l*2-1,flat=run.open&&r.end&&i===us.length-1;
        const rim=Math.min(i,us.length-1-i),f=flat||rim>1?1:rim?.52:0;
        for(const [v,g,shade] of rows){
          const y=foot+v,lean=rim<2&&!flat?.34*r.lean[i<2?0:1]*(v/h*2-1):0,S=flat?s:clamp(s+lean+warpS(s,y),0,run.length);
          const swell=.045*Math.sin(2.3*u+r.phase)+.035*Math.sin(3.7*u+1.7*v+r.phase)+r.yaw*u;
          const face=clamp(.05+.27*(1-r.d)+swell,.02,.36),k=f*g;
          put(run,S,y+warpY(s,y),k?-(face+(1-k)*.5):-SINK,rim>1||flat?shade:rim?shade*.8:.36);
        }
      });
      grid(base,us.length,rows.length);
    }
    // Dark back of the joints. The stones die into it, so no joint opens through the wall.
    tint.setHex(0x8a5f42).multiplyScalar(.1);
    const base=P.length/3,stops=[0,...run.bends,run.length];
    for(const s of stops)for(const y of [FOOT-.3,TOP])put(run,s,y,-BACK,1);
    grid(base,stops.length,2);
  }
  // Bedding ledge along the plinth, under the lowest joints.
  tint.setHex(0xa8754f).multiplyScalar(.7);
  for(const [x0,x1,z0,z1] of [[116,194.7,123.3,124],[116,116.7,101.4,123.3],[101.3,194.7,138,138.7],[194,194.7,124,138],[101.3,102,113,138]]){
    const a=P.length/3;for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]]){P.push(x,FOOT+.012,z);C.push(tint.r,tint.g,tint.b)}
    I.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}

// Lifts the old corridor sheets out of the loaded asset. Leaves it untouched unless all five are found.
function liftSheets(asset){
  asset.updateMatrixWorld(true);
  const hits=OLD.map(()=>0),next=[],v=new T.Vector3();
  asset.traverse(o=>{
    if(!o.isMesh||!o.material.map||!o.geometry.index)return;
    const p=o.geometry.attributes.position,ix=o.geometry.index,W=[],keep=[];
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);W.push([v.x,v.y,v.z])}
    for(let i=0;i<ix.count;i+=3){
      const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],q=t.map(k=>W[k]);
      const k=OLD.findIndex(({face,lo,hi,from,to})=>{
        const mid=(q[0][2-face]+q[1][2-face]+q[2][2-face])/3;
        return mid>from&&mid<to&&q.every(a=>a[face]>lo&&a[face]<hi&&a[1]>FOOT-.1);
      });
      if(k<0)keep.push(...t);else hits[k]++;
    }
    if(keep.length<ix.count)next.push([o.geometry,keep]);
  });
  if(hits.some(n=>n<100))return 0;
  for(const [g,keep] of next)g.setIndex(keep);
  return hits.reduce((a,b)=>a+b);
}

export function tutorialRock(asset){
  const lifted=liftSheets(asset);
  if(!lifted)return null;
  const m=new T.Mesh(tutorialRockGeometry(),new T.MeshLambertMaterial({vertexColors:true}));
  m.name='Tutorial corridor · fitted ledges';m.castShadow=false;m.receiveShadow=true;
  m.userData.liftedTriangles=lifted;
  asset.add(m);
  return stoneSkin(m,ROCK.natural,'Tutorial corridor · fitted ledges',undefined,0,true);
}
