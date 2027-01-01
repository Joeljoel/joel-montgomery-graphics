import * as T from './vendor/three.module.min.js';

// The forest kit's Fig and Spire trees, close tier only. Each crown is a handful of smooth closed hulls with about
// seven leaves apiece, so beside the staff dock or the pond deck the bare hull shows as a faceted plastic lump.
// Here each hull draws in and darkens to become the shade inside the crown, and a shingle of folded, drooping leaves
// grows from it in the hull's own green. Trunk, boughs, flowers and authored leaves are untouched, and so are the
// distant trees. Same mesh, material and instances: no extra draw.
const HULL=30,HULL_TRIS=56,EXPECT={Fig:10,Spire:8};
const CORE=.8,SHADE=.42,FOOT=.76,LEAVES=22,TURN=Math.PI*(3-Math.sqrt(5));
// Same six rim samples, including the two taper points. Share the entire
// midrib (0 -> 5) between the two wings, on the atlas vein at u=.25.
const TRIS=[0,1,5,1,3,5,0,5,2,2,5,4];
const cache=new WeakMap();

export function forestCrown(source,key){
  if(!Object.hasOwn(EXPECT,key))return source;
  const [vertices,indices]=key==='Fig'?[2242,7266]:[2174,6738];
  const {position,normal,uv,color}=source.attributes;
  if(position?.count!==vertices||source.index?.count!==indices||
     normal?.count!==vertices||uv?.count!==vertices||color?.count!==vertices||
     position.itemSize!==3||normal.itemSize!==3||uv.itemSize!==2||
     ![3,4].includes(color.itemSize)||source.groups.length)return source;
  if(cache.has(source))return cache.get(source);
  if(color.itemSize===4)for(let i=0;i<vertices;i++)if(color.getW(i)!==1)return source;
  cache.set(source,build(source,key));
  return cache.get(source);
}

function build(source,key){
  const {position,normal,uv,color}=source.attributes,index=source.index;
  if(!index||!normal)return source;
  const up=Int32Array.from({length:position.count},(_,i)=>i);
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=a;
  }
  const parts=new Map(),faces=new Map();
  for(let i=0;i<position.count;i++){const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
  for(let t=0;t<index.count;t++){const r=root(index.getX(t));if(!faces.has(r))faces.set(r,[]);faces.get(r).push(index.getX(t))}
  const hulls=[...parts].filter(([r,v])=>v.length===HULL&&faces.get(r)?.length===3*HULL_TRIS);
  // A revised kit keeps its own art.
  if(hulls.length!==EXPECT[key])return source;

  const P=[],N=[],U=[],C=[],I=[];
  for(let i=0;i<position.count;i++){
    P.push(position.getX(i),position.getY(i),position.getZ(i));N.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    U.push(uv.getX(i),uv.getY(i));C.push(color.getX(i),color.getY(i),color.getZ(i));
  }
  for(let i=0;i<index.count;i++)I.push(index.getX(i));

  const at=i=>new T.Vector3().fromBufferAttribute(position,i),ray=new T.Ray(),hit=new T.Vector3();
  hulls.forEach(([r,verts],n)=>{
    const box=new T.Box3().setFromPoints(verts.map(at)),mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    const f=faces.get(r),reach=(size.x+size.z)/4,green=new T.Color(0,0,0);
    for(const i of verts){
      green.r+=color.getX(i)/HULL;green.g+=color.getY(i)/HULL;green.b+=color.getZ(i)/HULL;
      const q=at(i).sub(mid).multiplyScalar(CORE).add(mid);
      P[3*i]=q.x;P[3*i+1]=q.y;P[3*i+2]=q.z;
      for(let k=0;k<3;k++)C[3*i+k]*=SHADE;
    }
    const chance=(k,q)=>{const v=Math.sin((n*31+k)*12.9898+q*78.233)*43758.5453;return v-Math.floor(v)};
    for(let k=0;k<LEAVES;k++){
      // Crown down to just under the shoulder. The droop covers the rim, and the underside stays in shade.
      const y=.96-1.32*(k+.5)/LEAVES,flat=Math.sqrt(1-y*y),a=k*TURN+n+.5*(chance(k,1)-.5);
      const d=new T.Vector3(flat*Math.cos(a),y,flat*Math.sin(a)),out=new T.Vector3(Math.cos(a),0,Math.sin(a));
      ray.set(mid,d);
      let far=0;
      for(let t=0;t<f.length;t+=3)if(ray.intersectTriangle(at(f[t]),at(f[t+1]),at(f[t+2]),false,hit))far=Math.max(far,hit.distanceTo(mid));
      if(!far)continue;
      const foot=mid.clone().addScaledVector(d,far*FOOT),high=Math.max(0,y);
      const along=d.clone().multiplyScalar(.15).addScaledVector(out,.42+.45*high);
      along.y-=.74-.42*high;
      along.addScaledVector(new T.Vector3(-out.z,0,out.x),.7*(chance(k,2)-.5)).normalize();
      const top=d.clone();top.y+=.35;top.addScaledVector(along,-top.dot(along)).normalize();
      const roll=.7*(chance(k,3)-.5);
      top.applyAxisAngle(along,roll);
      const side=top.clone().cross(along),long=reach*(.62+.2*chance(k,4)),wide=.29+.05*chance(k,5);
      // Sunlit at the top of each clump, deeper at the shoulder; steady variation between neighbours.
      // Group neighbouring tips in broad warm/cool sprays. Keep some individual
      // variation, and shade the lower wing according to the blade's roll.
      const spray=Math.cos(2*a+n*.73),wing=.085*Math.sin(roll)/Math.sin(.35);
      const lit=(.78+.42*(y+.36)/1.32)*(1+.095*spray+.13*(chance(k,6)-.5));
      const warm=.025+.015*spray+.02*(chance(k,7)-.5),first=P.length/3;
      const put=(t,w,sink,gain,lean,u,v)=>{
        const q=foot.clone().addScaledVector(along,t*long).addScaledVector(side,w*long).addScaledVector(top,-sink*long);
        q.y-=.15*long*t*t;
        const m=q.clone().sub(mid).normalize().multiplyScalar(.55).addScaledVector(top,.8).addScaledVector(side,lean).normalize();
        const g=lit*gain*(.62+.85*t);
        P.push(q.x,q.y,q.z);N.push(m.x,m.y,m.z);U.push(u,v);
        C.push(Math.min(1,(green.r+warm*t)*g),Math.min(1,(green.g+warm*t)*g),Math.min(1,green.b*g));
      };
      put(0,0,0,1.08,0,.25,.992);
      put(.38,-wide,0,.93-wing,-.32,.018,.8);
      put(.38,wide,0,.93+wing,.32,.482,.8);
      put(.74,-.62*wide,.01,.98-wing,-.25,.105,.64);
      put(.74,.62*wide,.01,.98+wing,.25,.395,.64);
      put(1,0,.03,1.05,0,.25,.508);
      for(const i of TRIS)I.push(first+i);
    }
  });
  if(I.length-index.count!==hulls.length*LEAVES*TRIS.length)return source;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
  g.userData.forestCrown={key,hulls:hulls.length,leaves:(I.length-index.count)/TRIS.length,before:index.count/3,after:I.length/3};
  return g;
}
