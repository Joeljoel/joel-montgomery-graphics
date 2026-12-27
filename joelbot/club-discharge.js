import * as T from './vendor/three.module.min.js';
import {joint,makeBatch,ease,tau,ice,aqua,gold,purple} from './club-kit.js?v=0.1350.0-dev';

// A pair of persistent batches, with the arc terminals in the DJ frame.
// Sample the clock directly so a suspended frame freezes every branch.
export function discharge(base,score){
  const rig=joint(base,'Breaker');
  const rods=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5),
    new T.MeshBasicMaterial({fog:false,toneMapped:false}),256);
  rods.name='Flashover';rods.frustumCulled=false;
  rods.instanceMatrix.setUsage(T.DynamicDrawUsage);rig.add(rods);
  const bloom=makeBatch();
  bloom.pool(0,1.78,.95,2.77,2.3,aqua,1.5);
  for(const s of [-1,1])bloom.pool(s*1.18,1.48,.91,1.15,1.34,purple,1.6);
  const halo=bloom.mesh(rig,'Arc light',true);
  halo.material=halo.material.clone();
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),delta=new T.Vector3(),color=new T.Color();
  const a=new T.Vector3(),b=new T.Vector3(),tip=new T.Vector3();
  function wire(from,to,r,c){
    delta.subVectors(to,from);
    pose.position.lerpVectors(from,to,.5);
    pose.scale.set(r,delta.length()+r,r);
    pose.quaternion.setFromUnitVectors(up,delta.normalize());
    pose.updateMatrix();rods.setMatrixAt(rods.count,pose.matrix);
    rods.setColorAt(rods.count++,color.setHex(c));
  }
  const times=[...score.zaps,score.burst];
  return t=>{
    rig.visible=t>=0&&t<score.burst+.47;
    if(!rig.visible)return 0;
    const n=times.findLastIndex(at=>t>=at),age=t-times[n],big=n===times.length-1;
    const power=big?1.55:.47+n*.069,level=power*(1-ease(age/(big?.25:.155)));
    halo.material.opacity=.64*level;
    rods.count=0;
    const frame=Math.floor(age*40),lines=big?10:3+Math.floor(n/2);
    if(level>.02)for(let i=0;i<lines;i++){
      const s=(i+n)%2?1:-1,k=i*94+frame*3+n*31,high=i%4<2;
      const x=s*(high?.79:1.06),y=high?2.34:1.71;
      const dx=s*(big?1.5:.48),dy=high?.94:-.81;
      a.set(x,y,.49);
      for(let j=1;j<=9;j++){
        const u=j/9,f=Math.sin(Math.PI*u),seed=k+j*51;
        b.set(x+dx*u+f*s*(.43+.32*Math.sin(seed*17)),
          y+dy*u+f*(.33*Math.cos(seed*13)-.19),.49+.51*u+.22*f*Math.cos(seed));
        wire(a,b,.022*level,j%3?ice:aqua);
        if(j===4){
          tip.copy(b);tip.x+=s*.48;tip.y+=Math.sin(seed)*.39;
          wire(b,tip,.013*level,purple);
        }
        a.copy(b);
      }
    }
    const fade=1-ease(age/(big?.47:.32));
    for(let j=0;j<(big?52:14+n*2);j++){
      const angle=tau*(j*.618+n*.173),x=Math.sin(angle),y=Math.cos(angle);
      const r=.67+age*(2.92+power*(j%5));
      a.set(x*r,1.89+y*r*.72+age*(1.5-7*age),.86+.39*Math.sin(j*7)+age*1.7);
      if(a.y<.88)continue;
      b.set(a.x+.18*x*fade,a.y+.16*y*fade,a.z+.05);
      wire(a,b,.019*fade*power,j%3?gold:ice);
    }
    rods.instanceMatrix.needsUpdate=true;rods.instanceColor.needsUpdate=true;
    return level;
  };
}
