import * as T from './vendor/three.module.min.js';

// The big shrub on the boulder west of the Battery Pond gondola terrace. The nursery Crown is a set of bare
// sixteen-corner lobes with a few loose leaves, which is fine on the far ridges but reads as cut green stone
// from the deck. Here the same lobes become a shaded heart under overlapping, folded leaves. One placement only:
// it merges into the existing 'Ridge 0' planting with the same material and atlas, so there is no extra draw.
export const TERRACE_CROWN={x:-147.176,y:21.36,z:-64.619};
export const terraceCrown=pose=>{
  const e=pose.elements;
  return Math.hypot(e[12]-TERRACE_CROWN.x,e[13]-TERRACE_CROWN.y,e[14]-TERRACE_CROWN.z)<.05;
};

// First corner, corner count and leaf count of each authored lobe.
const LOBES=[[0,20,92],[20,16,56],[66,16,64],[112,16,68],[158,16,64],[204,18,62]];
const HEART=.86,SKIRT=-.35;                      // core size; leaves stop where the boulder hides them
const ROWS=[[.3,.27,.075],[.68,.23,.055]];       // along the leaf, half width, how far the rib sits below the edges
const TRIS=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6];
const GREENS=[[.036,.2,.03],[.062,.29,.03],[.115,.4,.034],[.2,.53,.042]];   // linear, from the kit's own leaves
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;

const SCRUB_ROW=[[.46,.245,.095]];
const SCRUB_TRIS=[0,1,2,0,2,3,1,4,2,2,4,3];

export function leafCrown(source,scrub=false){
  const {position,uv,color}=source.attributes,index=source.index;
  if(position.count!==242||index.count!==876||color.itemSize!==4)return source.clone();
  const envelope=scrub?(source.boundingBox??new T.Box3().setFromBufferAttribute(position)):null;
  const P=[],N=[],U=[],C=[],I=[];
  const V=()=>new T.Vector3(),a=V(),b=V(),c=V(),hit=V(),n=V(),dir=V(),run=V(),side=V(),top=V(),at=V(),ray=new T.Ray();
  // Repeatable variation from the lobe and the leaf.
  const chance=(i,j,k)=>{const v=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
  const lobes=LOBES.map(([first,count,leaves])=>{
    const box=new T.Box3(),faces=[];
    for(let i=first;i<first+count;i++)box.expandByPoint(at.fromBufferAttribute(position,i));
    for(let t=0;t<index.count;t+=3){const i=index.getX(t);if(i>=first&&i<first+count)faces.push([i,index.getX(t+1),index.getX(t+2)])}
    return {first,count,leaves:scrub?Math.round(leaves*.425):leaves,faces,centre:box.getCenter(V()),r:box.getSize(V()).multiplyScalar(.5)};
  });
  // Rounded light: mostly the lobe's own dome, partly the whole plant.
  const dome=(out,p,l)=>out.copy(p).sub(l.centre).divide(l.r).normalize().addScaledVector(at.copy(p).setY(p.y+.6).normalize(),.4).normalize();
  // The authored skin of a lobe in one direction from its centre.
  const skin=(l,d)=>{
    ray.origin.copy(l.centre);ray.direction.copy(d);
    for(const [i,j,k] of l.faces)if(ray.intersectTriangle(a.fromBufferAttribute(position,i),b.fromBufferAttribute(position,j),c.fromBufferAttribute(position,k),false,hit))return hit.distanceTo(l.centre);
    return 0;
  };
  const buried=(p,l)=>lobes.some(o=>{
    if(o===l)return false;
    const d=p.distanceTo(o.centre);
    return d<.9*skin(o,dir.copy(p).sub(o.centre).normalize());
  });

  // Shaded hearts, a little inside the leaves. Low corners stay put so the foot meets the rock as before.
  const m=V(),q=V();
  for(const l of lobes){
    const base=P.length/3;
    for(let i=l.first;i<l.first+l.count;i++){
      m.fromBufferAttribute(position,i);
      if(scrub){
        // Inset the crest only. The lower lobes keep their rock contact.
        if(l===lobes[lobes.length-1]&&m.y<envelope.max.y)m.lerp(l.centre,.16);
      }else if(m.y>SKIRT)m.sub(l.centre).multiplyScalar(HEART).add(l.centre);
      dome(n,m,l);
      const shade=mix(.42,.8,clamp(m.y/3.4,0,1));
      P.push(m.x,m.y,m.z);N.push(n.x,n.y,n.z);U.push(uv.getX(i),uv.getY(i));C.push(.034*shade,.155*shade,.026*shade);
    }
    for(const f of l.faces)for(const i of f)I.push(base+i-l.first);
  }

  let grown=0;
  lobes.forEach((l,s)=>{
    for(let k=0;k<l.leaves;k++){
      // Even spiral from the crown of the lobe down to its skirt.
      const y=.96-1.5*(k+.5)/l.leaves,ring=Math.sqrt(Math.max(0,1-y*y)),turn=k*2.39996+s*1.7,r=j=>chance(s+1,k+1,j);
      const d=V().set(Math.cos(turn)*ring*l.r.x,y*l.r.y,Math.sin(turn)*ring*l.r.z).normalize();
      const root=V().copy(d).multiplyScalar(skin(l,d)*.9).add(l.centre);
      if(root.y<SKIRT||buried(root,l))continue;
      n.copy(root).sub(l.centre).divide(l.r).divide(l.r).normalize();
      // Leaves run outward and down from the crown, so each row laps the next.
      run.set(d.x,-.42-.5*ring,d.z);run.addScaledVector(n,-run.dot(n)).normalize();
      side.crossVectors(n,run);
      run.addScaledVector(side,1.1*(r(1)-.5)).normalize();
      // Tip lifted a little off the dome, each leaf rolled about its rib.
      run.addScaledVector(n,.16+.26*r(2)).normalize();
      side.crossVectors(n,run).normalize().addScaledVector(n,.55*(r(3)-.5)).normalize();
      top.crossVectors(run,side).normalize();
      const long=scrub?.84+.54*r(4):.98+.42*r(4);
      const wide=(scrub?1.4:1)*(.88+.24*r(5)),first=P.length/3;
      const height=clamp(root.y/3.6,0,1),sun=clamp(.18+.5*height+.34*n.y+.3*(r(6)-.5),0,1)*(GREENS.length-1.001);
      const g=Math.floor(sun),tone=GREENS[g].map((v,j)=>mix(v,GREENS[g+1][j],sun-g));
      const put=(t,w,drop,gain,lean)=>{
        q.copy(root).addScaledVector(run,t*long).addScaledVector(side,w*wide*long).addScaledVector(top,-drop*long);
        q.y-=.3*long*t*t;                        // the rib arches over and the tip hangs
        if(scrub){
          q.addScaledVector(top,.43*long*t);
          q.y=clamp(q.y,envelope.min.y,envelope.max.y);
        }
        dome(m,q,l).addScaledVector(top,.5).addScaledVector(side,lean).normalize();
        P.push(q.x,q.y,q.z);N.push(m.x,m.y,m.z);
        U.push(.25+.232*w/.27,.992-.484*t);
        const shade=gain*mix(.62,1.1,Math.min(1,t*1.5));
        C.push(tone[0]*shade,tone[1]*shade,tone[2]*shade);
      };
      put(0,0,0,1,0);
      for(const [t,w,fold] of scrub?SCRUB_ROW:ROWS){put(t,-w,0,.94,-.2);put(t,0,fold,1.08,0);put(t,w,0,.94,.2)}
      put(1,0,.02,1,0);
      // Outside is the front face.
      for(const i of scrub?SCRUB_TRIS:TRIS)I.push(first+i);
      grown++;
    }
  });

  // Same attribute types as the kit, so it merges with its neighbours.
  const out=new T.BufferGeometry(),count=P.length/3;
  for(const [name,data] of [['position',P],['normal',N],['uv',U]]){
    const old=source.attributes[name];
    const attr=new T.BufferAttribute(new old.array.constructor(count*old.itemSize),old.itemSize,old.normalized);
    for(let i=0;i<count;i++)for(let j=0;j<old.itemSize;j++)attr.setComponent(i,j,data[i*old.itemSize+j]);
    out.setAttribute(name,attr);
  }
  const tint=new T.BufferAttribute(new color.array.constructor(count*4),4,color.normalized);
  for(let i=0;i<count;i++)tint.setXYZW(i,C[i*3],C[i*3+1],C[i*3+2],1);
  out.setAttribute('color',tint);
  out.setIndex(I);
  out.userData={leaves:grown};
  return out;
}
