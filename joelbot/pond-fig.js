import * as T from './vendor/three.module.min.js';
// Battery Pond north fig. Its authored crown is about 470 flat kites and hexagons, each a metre long.
// Each is redrawn where it grew as two smaller fig leaves on one twig line: rounded, folded along
// the rib and drooping at the tip. Same mesh and material, so no extra draw. The trunk, the vines
// on the cliffs and the other trees keep their authored triangles in their old order.
export const NORTH_FIG={x:-79.9,z:-107.9,reach:4.3,low:25.9,high:30.4,heart:27.6};
// The south fig, on the isle by the ridge landing. Its nearest cliff vine is 5.4 m from here.
export const SOUTH_FIG={x:-79.9,z:-74.1,reach:4.6,low:25.9,high:30.4,heart:27.6};
// Along the leaf, half width as a share of its length, how far the rib sits below the edges.
const LEAF=[[.3,.27,.07],[.7,.2,.05]];
const TRIS=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=t=>Math.max(0,Math.min(1,t));

export async function leafFig(mesh,tree=NORTH_FIG,slice){
  let budget=performance.now();const work=async phase=>{await slice("leafFig "+phase);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
  const g=mesh.geometry,{position:p,normal:n,color:c}=g.attributes,index=g.index,deep=c.itemSize;
  const V=i=>[p.getX(i),p.getY(i),p.getZ(i)],hue=i=>[c.getX(i),c.getY(i),c.getZ(i)];
  const up=new Int32Array(p.count).map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&needed())await work("connect");
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=a;
  }
  const parts=new Map(),gone=new Set(),old=[];
  for(let i=0;i<p.count;i++){
    if(i%2048===0&&needed())await work("components");
    const dx=p.getX(i)-tree.x,dz=p.getZ(i)-tree.z,limit=tree.reach+2;
    if(Math.abs(dx)>limit+1e-8||Math.abs(dz)>limit+1e-8||Math.hypot(dx,dz)>limit)continue;
    const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i);
  }
  let component=0;for(const [r,v] of parts){
    if(component++%128===0&&needed())await work("classify");
    // Flowers have five corners and stay.
    if(v.length!==4&&v.length!==6)continue;
    const q=v.map(V),m=q.reduce((s,e)=>add(s,e,1/q.length),[0,0,0]);
    if(Math.hypot(m[0]-tree.x,m[2]-tree.z)>tree.reach||m[1]<tree.low||m[1]>tree.high)continue;
    gone.add(r);old.push({foot:q[0],tip:q[v.length/2],side:add(q[1],q.at(-1),-1),dark:hue(v[0]),light:hue(v[v.length/2])});
  }
  const P=[],N=[],C=[],I=[],at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&needed())await work("copy vertices");
    if(gone.has(root(i)))continue;
    at[i]=P.length/3;P.push(...V(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...hue(i));if(deep===4)C.push(c.getW(i));
  }
  for(let t=0;t<index.count;t++){if(t%4096===0&&needed())await work("copy triangles");const i=at[index.getX(t)];if(i>=0)I.push(i)}
  const kept=I.length/3,heart=[tree.x,tree.heart,tree.z];
  // Repeatable variation from where a leaf grows.
  const chance=(q,k)=>{const v=Math.sin(q[0]*127.1+q[1]*53.3+q[2]*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
  let leaf=0;for(const o of old){
    if(leaf++%16===0&&needed())await work("new leaves");
    const run=add(o.tip,o.foot,-1),size=Math.hypot(...run),way=unit(run),r=k=>chance(o.foot,k);
    let face=unit(cross(way,unit(o.side)));
    const out=add(o.foot,heart,-1);if(dot(face,add(unit(out),[0,1,0]))<0)face=face.map(v=>-v);
    const across=cross(face,way),hand=r(1)<.5?-1:1;
    for(const [k,turn,from,share] of [[0,.42,0,.7],[1,-.38,.34,.64]]){
      const a=hand*turn+.3*(r(2+k)-.5),long=size*share*(.92+.18*r(4+k)),foot=add(o.foot,run,from);
      const along=unit(add(way.map(v=>v*Math.cos(a)),across,Math.sin(a)));
      // Each leaf rolls a little about its rib, so neighbours do not share one plane.
      const roll=.7*(r(6+k)-.5),flat=cross(face,along),side=unit(add(flat.map(v=>v*Math.cos(roll)),face,Math.sin(roll))),top=cross(along,side);
      const depth=clamp(Math.hypot(foot[0]-heart[0],(foot[1]-heart[1])*1.5,foot[2]-heart[2])/3.4);
      const shade=(.72+.36*depth)*(.9+.2*r(8+k)),base=mix(o.dark,o.light,.3),end=mix(o.dark,o.light,.88);
      const first=P.length/3;
      const put=(t,w,drop,gain,lean)=>{
        const q=add(add(add(foot,along,t*long),side,w*long),top,-drop*long);
        // The rib arches over; the drip tip hangs lowest.
        q[1]-=.17*long*t*t;
        const round=unit(add(unit(add(q,heart,-1)),[0,.55,0])),m=unit(add(add(top.map(v=>v*.45),round),side,.6*lean));
        P.push(...q);N.push(...m);C.push(...mix(base,end,t).map(v=>v*shade*gain));if(deep===4)C.push(1);
      };
      put(0,0,0,.95,0);
      for(const [t,w,fold] of LEAF){put(t,-w,0,.95,-.28);put(t,0,fold,1.14,0);put(t,w,0,.95,.28)}
      put(1,0,.02,1.02,0);
      for(const i of TRIS)I.push(first+i);
    }
  }
  if(needed())await work("assemble");
  for(const [k,data,w] of [['position',P,3],['normal',N,3],['color',C,deep]])g.setAttribute(k,new T.Float32BufferAttribute(data,w));
  const before=index.count/3;g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
  return mesh.userData.pondFig={leaves:old.length,redrawn:2*old.length,kept,before,after:I.length/3};
}
