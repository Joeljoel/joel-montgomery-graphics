import * as T from './vendor/three.module.min.js';

// The Canopy Court broadleaf tree. The kit draws each leaf as one flat four-triangle kite well over a metre long, so a
// crown beside the walk reads as a fan of plastic blades. Each kite is redrawn where it grew as two smaller leaves on
// one twig line, the approach pond-fig.js uses: ovate, folded along the rib and arched to a drooping tip.
// Boughs, twigs, crown size and the distant tree are the kit's own. Same mesh, material and instances: no extra draw.
const KITE=5,KITE_INDEX=[0,1,3,0,3,2,1,4,3,3,4,2],HEART=new T.Vector3(.2,4.3,0);
// Seven points: foot, left/rib/right at the full part, left/right where it narrows, tip.
const FULL={t:.36,w:.25,fold:.065},NARROW={t:.74,w:.165};
const TRIS=[0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,4,6,5];
// turn off the old rib, start along it, share of its length
const PAIR=[[.4,0,.71],[-.44,.31,.61]];

export const broadLayout=g=>g.attributes.position?.count===2850&&g.attributes.color?.itemSize===4&&
  g.attributes._far?.count===2850&&g.index?.count===7626;

export function broadleaf(source){
  const {position,normal,color,_far:landing}=source.attributes,index=source.index;
  const up=Int32Array.from({length:position.count},(_,i)=>i);
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=a;
  }
  const parts=new Map(),faces=new Map();
  for(let i=0;i<position.count;i++){const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
  for(let t=0;t<index.count;t++){const r=root(index.getX(t));if(!faces.has(r))faces.set(r,[]);faces.get(r).push(index.getX(t))}
  const P=[],N=[],C=[],F=[],I=[],kites=[];
  for(const [r,v] of parts){
    const f=faces.get(r);
    if(v.length===KITE&&f?.length===12&&f.every((i,k)=>i===v[0]+KITE_INDEX[k])){kites.push(v[0]);continue}
    if(!f)continue;
    const first=P.length/3;
    for(const i of v){
      P.push(position.getX(i),position.getY(i),position.getZ(i));N.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      C.push(color.getX(i),color.getY(i),color.getZ(i),color.getW(i));F.push(landing.getX(i),landing.getY(i),landing.getZ(i));
    }
    const at=new Map(v.map((i,k)=>[i,first+k]));
    for(const i of f)I.push(at.get(i));
  }
  const point=(a,i)=>new T.Vector3().fromBufferAttribute(a,i),hue=i=>new T.Color(color.getX(i),color.getY(i),color.getZ(i));
  for(const k of kites){
    // Steady variation from the leaf's own place in the kit.
    const chance=q=>{const v=Math.sin(k*12.9898+q*78.233)*43758.5453;return v-Math.floor(v)};
    const foot=point(position,k),run=point(position,k+4).sub(foot),size=run.length(),way=run.clone().normalize();
    const face=point(normal,k+3);face.addScaledVector(way,-face.dot(way)).normalize();
    const across=face.clone().cross(way),left=point(position,k+1).sub(point(position,k+2)).dot(across)<0;
    const far=[0,1,2,3,4].map(i=>point(landing,k+i)),[fa,fb]=left?[far[1],far[2]]:[far[2],far[1]];
    const blade=[far[0],fa,far[3],fb,fa.clone().lerp(far[4],.5),fb.clone().lerp(far[4],.5),far[4]];
    const spine=[far[0],far[3],far[3],far[3],far[3].clone().lerp(far[4],.5),far[3].clone().lerp(far[4],.5),far[4]];
    const dark=hue(k),light=hue(k+4),hand=chance(1)<.5?-1:1;
    PAIR.forEach(([turn,from,share],n)=>{
      const a=hand*turn+.26*(chance(2+n)-.5),long=size*share*(.93+.14*chance(4+n)),start=foot.clone().addScaledVector(run,from);
      const along=way.clone().multiplyScalar(Math.cos(a)).addScaledVector(across,Math.sin(a));
      // A slight roll about the rib keeps neighbours out of one shared plane.
      const top=face.clone().applyAxisAngle(along,.8*(chance(6+n)-.5)),side=top.clone().cross(along);
      const depth=T.MathUtils.smoothstep(start.distanceTo(HEART),1.1,3.4);
      const shade=(.7+.5*depth)*(.84+.36*chance(8+n)),first=P.length/3,land=n?spine:blade;
      const put=(i,t,w,sink,gain,lean)=>{
        const q=start.clone().addScaledVector(along,t*long).addScaledVector(side,w*long).addScaledVector(top,-sink*long);
        q.y-=.16*long*t*t;
        const m=q.clone().sub(HEART).normalize().multiplyScalar(.45).addScaledVector(top,.9).addScaledVector(side,lean).normalize();
        const c=dark.clone().lerp(light,.3+.75*t).multiplyScalar(shade*gain);
        P.push(q.x,q.y,q.z);N.push(m.x,m.y,m.z);C.push(c.r,c.g,c.b,1);F.push(land[i].x,land[i].y,land[i].z);
      };
      put(0,0,0,0,.9,0);
      put(1,FULL.t,-FULL.w,0,.94,-.22);put(2,FULL.t,0,FULL.fold,1.36,0);put(3,FULL.t,FULL.w,0,.94,.22);
      put(4,NARROW.t,-NARROW.w,.01,.98,-.2);put(5,NARROW.t,NARROW.w,.01,.98,.2);
      put(6,1,0,.02,1.04,0);
      for(const i of TRIS)I.push(first+i);
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('color',new T.BufferAttribute(Uint16Array.from(C,v=>Math.round(Math.min(1,Math.max(0,v))*65535)),4,true));
  g.setAttribute('_far',new T.Float32BufferAttribute(F,3));
  g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
  g.userData.broadleaf={kites:kites.length,leaves:kites.length*PAIR.length,before:index.count/3,after:I.length/3};
  return g;
}
