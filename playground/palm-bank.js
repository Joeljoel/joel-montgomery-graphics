import * as T from './vendor/three.module.min.js';

// Fitted sandstone at the foot of the Palm stair lawn. Six faceted lumps used to push through the
// layered cliff here. Each is now a small stack of worn ledges inside the same envelope, with joints
// that step and rocks of unequal size, set back into the wall behind.
// Local frame per bank: u along the wall, v up, w out of the wall line.
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

// [u0,u1,v0,v1,depth] with u in -1..1 and v in 0..1 of the old lump. Drawn by hand so no joint
// runs the height of a bank and no bed runs its length.
const STACKS=[
  [[-1,-.3,0,.42,.9],[-.34,.5,0,.3,1],[.46,1,0,.4,.9],
    [-.92,-.34,.4,.64,.82],[-.38,.17,.28,.77,.95],[.13,.51,.28,.64,.88],[.47,.94,.38,.62,.8],
    [-.72,.06,.61,.93,.78],[.02,.8,.6,.98,.76]],
  [[-1,-.52,0,.24,.88],[-.56,.14,0,.36,.96],[.1,.68,0,.54,1],[.64,1,0,.33,.84],
    [-.93,-.3,.23,.61,.84],[-.34,.13,.35,.55,.88],[.65,.92,.32,.65,.74],
    [-.68,-.16,.59,.87,.7],[-.2,.42,.53,.98,.8],[.38,.8,.53,.79,.7]],
  [[-1,-.1,0,.3,.92],[-.14,.5,0,.4,1],[.46,1,0,.52,.86],
    [-.88,-.42,.29,.66,.78],[-.46,.1,.29,.56,.88],[.06,.49,.39,.76,.82],
    [-.62,.09,.55,.88,.72],[.05,.78,.74,.96,.66]]
];
// The divider wall above the stair lawn banks, x/y in metres from its centre line. Long beds, short
// chocks and tall blocks lock past each other, so no bedding joint carries across the run.
const WALL={x:-139.7,y:15.85,z:-21,rx:7.5,ry:2.45,rz:1.6};
STACKS.push([
  [-7.5,-4.6,13.9,14.9,.8],[-4.7,-2.6,13.6,15.3,.92],[-2.7,1.2,13.4,14.5,1],[1.1,2.9,13.5,15.1,.6],
  [2.8,5.6,13.7,14.6,.95],[5.5,7.4,13.8,15.4,.82],
  [-6.3,-5.5,14.85,16.4,.9],[-5.6,-4.5,14.85,15.75,.74],[-4.6,-1.5,15.25,16.1,.98],[-2.7,.3,14.45,15.3,.84],
  [-1.6,1.3,15.25,16.7,.9],[.2,1.25,14.45,15.3,.76],[1.2,4.1,15.05,15.8,1],[2.8,5.6,14.55,15.1,.8],
  [4,5.7,15.05,16.5,.88],[5.6,7.5,15.35,16.2,.95],
  [-5.6,-4.5,15.7,16.45,.66],[-7.4,-4.4,16.4,17.3,.84],[-4.5,-2.9,16.05,17.6,.78],[-3,-1.5,16.05,16.8,.9],
  [1.2,2.7,15.75,17.2,.8],[2.6,4.1,15.75,16.5,.9],[-3,.5,16.75,17.55,.86],[.4,1.3,16.65,17.5,.7],
  [2.6,5.9,16.45,17.3,.84],[5.8,7.3,16.15,17.7,.76],
  [-7,-5.2,17.25,18.3,.74],[-5.3,-4.4,17.25,18.05,.66],[-4.5,-1.9,17.5,18.35,.8],[-2,1,17.5,18.15,.7],
  [.9,3.2,17.15,18.4,.8],[3.1,5.9,17.25,18.1,.72],[5.8,7,17.65,18.3,.68]
].map(([a,b,lo,hi,d])=>[a/WALL.rx,b/WALL.rx,(lo-WALL.y+WALL.ry)/(2*WALL.ry),(hi-WALL.y+WALL.ry)/(2*WALL.ry),d]));
// Keyed by the old lump: stack, mirror, unit vector out of the wall, distance back to the wall line.
// span narrows the corner bank to its old reach. Values match the spur list in palm-garden.js. Lumps not listed keep their old form.
const BANKS=new Map([
  ['-126,-13.04',{stack:0,flip:1,out:[0,1],line:.3}],
  ['-114,-13.28',{stack:2,flip:-1,out:[0,1],line:.08}],
  ['-145,-20.95',{stack:1,flip:1,out:[0,1],line:.05}],
  ['-134.6,-20.94',{stack:2,flip:1,out:[0,1],line:.06}],
  ['-149.89,-20.8',{stack:0,flip:-1,out:[Math.SQRT1_2,Math.SQRT1_2],line:.2,span:.74}],
  ['-149.9,-9.31',{stack:1,flip:-1,out:[1,0],line:.1}],
  [WALL.x+','+WALL.z,{stack:3,flip:1,out:[0,1],line:.1}]
]);
const PIGMENT=[0xb9835c,0xb0794f,0xc08a62,0xb47f59,0xbc8660];

// Draw the old swept beds back behind the wall ledges, easing out at both ends and at the lawn bank.
export function wallRecess(p){
  const k=smooth((WALL.rx-Math.abs(p.x-WALL.x))/1.3)*smooth((p.y-13.5)/.7),d=p.z-WALL.z;
  if(d>0)p.z=WALL.z+d*(1-k*mix(.55,.3,smooth((p.y-17.4)/.4)));
  return p;
}
export const wallLedges=()=>palmBank(WALL.x,WALL.y,WALL.z,WALL.rx,WALL.ry,WALL.rz);

export function palmBank(x,y,z,rx,ry,rz){
  const bank=BANKS.get(x+','+z);
  if(!bank)return null;
  const [ox,oz]=bank.out,ax=oz,az=-ox;
  // Old ellipsoid half-widths along and out of the wall.
  const L=Math.hypot(rx*ax,rz*az)*(bank.span??1),W=Math.hypot(rx*ox,rz*oz);
  let seed=Math.round(Math.abs(x*131+z*977))+17;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<4;i++)rand();
  const triangles=[],tint=new T.Color(),phase0=rand()*6;
  for(const [a,b,v0,v1,depth] of STACKS[bank.stack]){
    const lo=(bank.flip>0?a:-b)*L-.07,hi=(bank.flip>0?b:-a)*L+.07,l=hi-lo,mid=(lo+hi)/2;
    const base=y+(2*v0-1)*ry-.07,h=(v1-v0)*2*ry+.12;
    const n=Math.max(2,Math.round(l/.62)),ends=[-1,-.95,-.82];
    const us=[...ends,...Array.from({length:n},(_,i)=>-.6+1.2*i/(n-1)),...ends.map(u=>-u).reverse()];
    // height, reach, light: undercut foot, full belly, rolled lip, flat bedding plane.
    const rows=[[0,0,.52],[.06,.72,.6],[.2,.94,.8],[.45,1,.95],[.72,.975,1],[.88,.89,1.04],[.97,.7,1.07],[1,0,1.05]];
    const phase=rand()*6.28,tilt=(rand()-.5)*.09,skew=(rand()-.5)*.2,turn=(rand()-.5)*.14;
    const taper=(rand()<.6?.1+.2*rand():0)*(rand()<.5?-1:1);
    tint.setHex(PIGMENT[Math.floor(rand()*PIGMENT.length)]).multiplyScalar(.93+.12*rand());
    const P=[],C=[],I=[],m=us.length;
    for(const [v,f,light] of rows)for(const u of us){
      const end=(1-Math.abs(u)**5)**(1/2.4);
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const s=mid+u*l/2+skew*(v-.5)*Math.min(1,h);
      // Neighbours share the slow wander, so their joints stay fitted.
      const Y=base+v*tall+tilt*u*l/2+.07*Math.sin(s*.9+phase0)*smooth((base-y+ry)/.6);
      const crown=1-.16*Math.abs(s/L)**3;
      const swell=1+turn*u*.5+.035*Math.sin(2.7*u+phase)+.02*Math.sin(5*u+3*v+phase);
      const front=Math.min(W*.99,W*depth*crown*swell);
      const w=mix(-bank.line,front,f*end);
      P.push(x+ax*s+ox*w,Y,z+az*s+oz*w);
      const shade=light*mix(.74,1,smooth((1-Math.abs(u))/.14));
      C.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=j*m+i,c=d-1,q=d-m,p=q-1;
      I.push(p,q,c,q,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setIndex(I);g.computeVertexNormals();
    const N=g.attributes.normal.array;
    for(let i=0;i<I.length;i+=3){
      const [p,q,r]=[I[i]*3,I[i+1]*3,I[i+2]*3];
      // The two ends pinch shut against the wall. Skip the slivers.
      const e=[P[q]-P[p],P[q+1]-P[p+1],P[q+2]-P[p+2]],k=[P[r]-P[p],P[r+1]-P[p+1],P[r+2]-P[p+2]];
      if(Math.hypot(e[1]*k[2]-e[2]*k[1],e[2]*k[0]-e[0]*k[2],e[0]*k[1]-e[1]*k[0])<1e-6)continue;
      for(const o of [p,q,r])triangles.push([P[o],P[o+1],P[o+2],C[o],C[o+1],C[o+2],N[o],N[o+1],N[o+2]]);
    }
    g.dispose();
  }
  // Highest ledge under a plant root, so the planting sits on the new stone.
  function top(px,pz){
    let best=-Infinity;
    for(let i=0;i<triangles.length;i+=3){
      const [a,b,c]=[triangles[i],triangles[i+1],triangles[i+2]];
      const D=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
      if(Math.abs(D)<1e-9)continue;
      const s=((b[2]-c[2])*(px-c[0])+(c[0]-b[0])*(pz-c[2]))/D,t=((c[2]-a[2])*(px-c[0])+(a[0]-c[0])*(pz-c[2]))/D;
      if(s>=0&&t>=0&&s+t<=1)best=Math.max(best,s*a[1]+t*b[1]+(1-s-t)*c[1]);
    }
    return best;
  }
  return {triangles,seat(p){const h=top(p.x,p.z);if(h>-Infinity)p.y=h-.05;return p}};
}
