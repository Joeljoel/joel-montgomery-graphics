import * as T from './vendor/three.module.min.js';
// Battery Pond south wall: one strip of the ivy that hangs over the sandstone. Its authored leaves are
// flat four-cornered kites. Each is redrawn as one rounded leaf, folded along the rib and arched from
// the same root to the same tip, no wider than its kite. Same mesh and material, so no extra draw.
// Run it after pondSouth, which reads the authored kites to set the wall stone's clearance.
export const IVY={from:-72.6,to:-64.2,low:29,high:35,near:-72,far:-64.5};
// Along the leaf: half width as a share of the kite's, then how far edge and rib stand off the wall.
const LEAF=[[.17,.7,.03,.075],[.47,1,.05,.15],[.79,.64,.04,.105]];
const TRIS=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,8,4,8,5,5,8,9,5,9,6,7,10,8,8,10,9];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

export async function leafIvy(mesh,strip=IVY,slice){
  let budget=performance.now();const work=async phase=>{await slice("leafIvy "+phase);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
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
    const x=p.getX(i),z=p.getZ(i);
    if(x<strip.from-2||x>strip.to+2||z<strip.near-2||z>strip.far+2)continue;
    const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i);
  }
  let component=0;for(const [r,v] of parts){
    if(component++%128===0&&needed())await work("classify");
    if(v.length!==4)continue; // flowers and fig leaves stay
    const q=v.map(V),m=q.reduce((s,e)=>add(s,e,.25),[0,0,0]);
    if(m[0]<strip.from||m[0]>strip.to||m[1]<strip.low||m[1]>strip.high||m[2]<strip.near||m[2]>strip.far)continue;
    gone.add(r);old.push({foot:q[0],tip:q[2],side:add(q[1],q[3],-1),dark:hue(v[0]),light:hue(v[2])});
  }
  const P=[],N=[],C=[],I=[],at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&needed())await work("copy vertices");
    if(gone.has(root(i)))continue;
    at[i]=P.length/3;P.push(...V(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...hue(i));if(deep===4)C.push(c.getW(i));
  }
  for(let t=0;t<index.count;t++){if(t%4096===0&&needed())await work("copy triangles");const i=at[index.getX(t)];if(i>=0)I.push(i)}
  const kept=I.length/3;
  let leaf=0;for(const o of old){
    if(leaf++%16===0&&needed())await work("new leaves");
    const run=add(o.tip,o.foot,-1),long=Math.hypot(...run),along=unit(run);
    const flat=add(o.side,along,-dot(o.side,along)),half=Math.min(Math.hypot(...flat)/2,.38*long);
    let side=unit(flat),top=cross(along,side);
    // The rib stands towards the pond and the sky, never into the stone.
    if(dot(top,[0,.6,-1])<0){side=side.map(v=>-v);top=top.map(v=>-v)}
    const base=mix(o.dark,o.light,.25),end=mix(o.dark,o.light,.9),first=P.length/3;
    const put=(t,w,off,gain,lean)=>{
      const q=add(add(add(o.foot,run,t),side,w*half),top,off*long);
      const m=unit(add(add(top.map(v=>v*.75),[0,.4,-.3]),side,lean));
      P.push(...q);N.push(...m);C.push(...mix(base,end,t).map(v=>v*gain));if(deep===4)C.push(1);
    };
    put(0,0,0,.9,0);
    for(const [t,w,edge,rib] of LEAF){put(t,-w,edge,.94,-.4);put(t,0,rib,1.2,0);put(t,w,edge,.94,.4)}
    put(1,0,0,1.02,0);
    for(const i of TRIS)I.push(first+i);
  }
  if(needed())await work("assemble");
  for(const [k,data,w] of [['position',P,3],['normal',N,3],['color',C,deep]])g.setAttribute(k,new T.Float32BufferAttribute(data,w));
  const before=index.count/3;g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
  return mesh.userData.pondIvy={leaves:old.length,kept,before,after:I.length/3};
}
