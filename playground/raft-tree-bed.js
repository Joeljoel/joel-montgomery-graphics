import * as T from './vendor/three.module.min.js';
import {box,part} from './models.js?v=0.1621.0-dev';

// The tree pit in the far bank of the Palm River raft crossing. The hole is really cut: the bank core
// and the paving slab over it are both drawn as four pieces round it, so nothing lies under the soil to
// flicker through. It sits inside one paving panel, clear of every joint, the raft railing and the walk
// from the crossing to the lift. Scenery only: the soil stays within the walking plane at y=12.
// Park-local x/z, world y.
export const RAFT_TREE={x:-104.5,z:-43.05,root:11.95};
const HOLE=1.25,KERB=1.225,BED=1.05,DEPTH=.5;

const covers=(x,z,w,d)=>Math.abs(x-RAFT_TREE.x)<w/2-HOLE&&Math.abs(z-RAFT_TREE.z)<d/2-HOLE;
// A flat box with the pit left open.
export function pavedBox(g,color,x,y,z,w,h,d){
  if(!covers(x,z,w,d)){box(g,color,x,y,z,w,h,d);return}
  const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
  const l=RAFT_TREE.x-HOLE,r=RAFT_TREE.x+HOLE,n=RAFT_TREE.z-HOLE,s=RAFT_TREE.z+HOLE;
  for(const [a,b,p,q] of [[x0,l,z0,z1],[r,x1,z0,z1],[l,r,z0,n],[l,r,s,z1]])
    box(g,color,(a+b)/2,y,(p+q)/2,b-a,h,q-p);
}
// The bank under the paving: solid below the pit, open above.
export function bankCore(g,color,x,top,z,w,h,d){
  box(g,color,x,top-DEPTH-(h-DEPTH)/2,z,w,h-DEPTH,d);
  pavedBox(g,color,x,top-DEPTH/2,z,w,DEPTH,d);
}

function soil(){
  const N=22,P=[],I=[];
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const u=(i/N*2-1)*BED,v=(j/N*2-1)*BED,r=Math.hypot(u,v);
    const rise=Math.max(0,1-r/.98),edge=Math.min(1,(BED-Math.max(Math.abs(u),Math.abs(v)))/.12);
    const crumb=.011*Math.sin(i*2.7+j*1.9)+.009*Math.sin(i*5.3-j*2.6);
    P.push(u,11.885+.095*rise*rise*(3-2*rise)+crumb*edge,v);
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;
    I.push(a,c,b,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setIndex(I);g.computeVertexNormals();return g;
}

export function raftTreeBed(g){
  const {x,z}=RAFT_TREE,concrete=0xe4d5bd,mid=(KERB+BED)/2,wide=KERB-BED;
  // Shadow gap between the cut slab and the kerb.
  box(g,0x6d5b4a,x,11.73,z,2*HOLE,.46,2*HOLE).name='Raft tree pit base';
  // Precast kerb, two long and two short lengths, a finger proud of the slab.
  for(const s of [-1,1]){
    box(g,concrete,x+s*mid,11.8,z,wide,.47,2*KERB,.018);
    box(g,concrete,x,11.8,z+s*mid,2*BED-.014,.47,wide,.018);
  }
  part(g,soil(),0x5a3923,x,.08,z);
  const clod=new T.IcosahedronGeometry(1,0);
  clod.setAttribute('normal',clod.attributes.position.clone());
  for(let i=0;i<30;i++){
    const a=i*2.399,r=.4+.56*((i*.618)%1),s=.026+.016*Math.sin(i*2.9);
    const m=part(g,clod,[0x6f482d,0x4a2d1b,0x7d5638][i%3],x+r*Math.cos(a),11.975+.03*(1-r),z+r*Math.sin(a));
    m.scale.set(s*1.4,s*.8,s);m.rotation.y=i;
  }
}
