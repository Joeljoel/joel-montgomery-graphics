import * as T from './vendor/three.module.min.js';

// The hanging run on the crest over the inside corner of the Palm court shoulder,
// beside the cafe sign. The shared kit trails are stretched up to twice their height
// here, which pulls their flat four-triangle leaves into paper strips. These keep the
// same roots, both stems, drop, pigments and wax-leaf texture, but grow each leaf at
// its true size. The attribute layout matches the kit, so it merges into the same draw.
export const cornerTrail=(x,y,z)=>y>22.3&&(
  Math.abs(z+20)<.2&&x<-90&&x>-93.6||Math.abs(x+93.9)<.15&&z<-20.3&&z>-24.9);

const mix=T.MathUtils.lerp,STEPS=5,LANES=[-1,0,1];
// Kit vertex layout: seven-point leaves around a side stem and a main stem of paired points.
const KIT={
  98:{stems:[[28,40],[82,98]],leaves:[0,7,14,21,40,47,54,61,68,75]},
  125:{stems:[[35,49],[105,125]],leaves:[0,7,14,21,28,49,56,63,70,77,84,91,98]}
};
// A narrow stalk, broadest before the middle, then a long point.
const blade=s=>s>=1?0:.07*(1-s)+s**.85*(1-s)**.9/.42;

export function cornerTrailGeometry(source,pose){
  const {position,uv,color}=source.attributes,kit=KIT[position.count];
  if(!kit)return source.clone(); // an unfamiliar kit keeps its own model
  const e=pose.elements,scale=new T.Vector3().setFromMatrixScale(pose);
  let seed=1+Math.floor(Math.abs(Math.sin(e[12]*12.9+e[14]*78.2))*2e9);
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],U=[],C=[],I=[];
  const v=new T.Vector3(),tan=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
  const rgb=i=>[0,1,2].map(k=>color.getComponent(i,k));
  const put=(p,n,u,w,c)=>{P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(u,w);C.push(...c)};

  function leaf(root,hand,length,hang,palette,tone){
    const spread=(.62-.3*hang)*(.8+.4*rand()),out=.2+.16*rand();
    const curve=new T.QuadraticBezierCurve3(root,
      root.clone().add(v.set(hand*spread*.8,.2-.2*hang,out).multiplyScalar(length)),
      root.clone().add(v.set(hand*spread,-.62-.22*hang,out*.75).multiplyScalar(length)));
    // Blades face out from the rock and a little to the sky, each rolled its own way.
    const face=new T.Vector3(hand*.3+(rand()-.5)*.7,.4,1).normalize(),wide=length*(.27+.06*rand());
    const bow=hand*length*.07*(rand()-.3),base=P.length/3,m=LANES.length;
    for(let i=0;i<=STEPS;i++){
      const s=i/STEPS,w=wide*blade(s);
      curve.getPoint(s,v);curve.getTangent(s,tan).normalize();
      side.crossVectors(tan,face).normalize();up.crossVectors(side,tan);
      v.addScaledVector(side,bow*Math.sin(Math.PI*s));
      for(const a of i===STEPS?[0]:LANES){
        const q=s*2,k=q<1?0:1,shade=palette[k].map((c,j)=>mix(c,palette[k+1][j],q-k)*(a?.86:1.06)*tone);
        put(v.clone().addScaledVector(side,a*w).addScaledVector(up,a?.3*w:0),
          up.clone().addScaledVector(side,-.32*a).normalize(),.25+.223*a,mix(.992,.508,s),shade);
      }
    }
    for(let i=0;i<STEPS;i++)for(let j=0;j<m-1;j++){
      const a=base+i*m+j,c=a+m;
      if(i===STEPS-1)I.push(a,a+1,base+STEPS*m);
      else if(j)I.push(a,a+1,c,c,a+1,c+1);
      else I.push(a,a+1,c+1,a,c+1,c);
    }
  }

  kit.stems.forEach(([from,to],n)=>{
    const nodes=[],phase=rand()*6.28,sway=.05+.07*rand();
    for(let i=from;i<to;i+=2){
      const t=(i-from)/(to-from-2),p=new T.Vector3().fromBufferAttribute(position,i);
      p.lerp(v.fromBufferAttribute(position,i+1),.5).multiply(scale);
      p.x+=sway*t*Math.sin(phase+4*t);
      nodes.push(p);
    }
    const curve=new T.CatmullRomCurve3(nodes,false,'centripetal'),length=curve.getLength();
    // A round stem, thick where it leaves the planting and fine at its tip.
    const rings=nodes.length+3,base=P.length/3,bark=rgb(from),lit=rgb(from+1);
    for(let i=0;i<=rings;i++){
      const s=i/rings,r=mix(.024,.006,s);
      curve.getPointAt(s,v);curve.getTangentAt(s,tan);
      side.set(1,0,0).addScaledVector(tan,-tan.x).normalize();up.crossVectors(side,tan);
      for(let j=0;j<4;j++){
        const a=j*Math.PI*2/3,d=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
        put(v.clone().addScaledVector(d,r),d,.75,.25,bark.map((c,k)=>mix(c,lit[k],s)));
        if(i&&j){const b=base+i*4+j;I.push(b-5,b-1,b-4,b-4,b-1,b)}
      }
    }
    // Leaves alternate down the stem from the lip, closer and smaller towards the tip.
    const start=.34,span=length-start,count=Math.max(6,Math.min(16,Math.round(span/.2)));
    for(let i=0;i<=count;i++){
      const t=i/count,last=i===count;
      const s=(start+span*Math.min(1,t**.9+(last?0:(rand()-.5)*.35/count)))/length;
      const pick=kit.leaves[Math.floor(rand()*kit.leaves.length)];
      leaf(curve.getPointAt(Math.min(1,s)),(i+n)%2?1:-1,
        mix(.8,.4,t**1.3)*(.82+.36*rand()),last?1:.15+.6*t*rand(),
        [pick,pick+2,pick+1].map(rgb),.9+.2*rand());
    }
  });

  // Undo the site's stretch, which the shared pose puts back when the run is merged.
  const count=P.length/3,g=new T.BufferGeometry();
  for(let i=0;i<count;i++){
    v.fromArray(P,i*3).divide(scale).toArray(P,i*3);
    v.fromArray(N,i*3).multiply(scale).normalize().toArray(N,i*3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new T.BufferAttribute(new uv.array.constructor(count*2),2,uv.normalized));
  g.setAttribute('color',new T.BufferAttribute(new color.array.constructor(count*color.itemSize),color.itemSize,color.normalized));
  for(let i=0;i<count;i++){
    g.attributes.uv.setXY(i,U[i*2],U[i*2+1]);
    for(let k=0;k<color.itemSize;k++)g.attributes.color.setComponent(i,k,k<3?Math.min(1,C[i*3+k]):1);
  }
  g.setIndex(I);
  return g;
}
