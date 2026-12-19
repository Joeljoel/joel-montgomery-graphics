import {turbineJet} from './turbine-jet.js?v=0.302.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.10.0';

function flame(){
  // Rounded ignition cap, narrow neck, then a tapered stream with a blue tip.
  const points=[[.004,-1],[.072,-.62],[.116,-.35],[.108,-.16],[.075,0],[.001,.025]];
  const g=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),16);
  const colors=[],c=new T.Color(),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=-pos.getY(i);
    c.set(t>.78?0x4376ff:t>.5?0x06bfff:t>.23?0x24faff:0xfafff2);
    colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

export function propulsion(scene){
  const root=group(scene),shell=flame(),jet=turbineJet(scene);
  root.name='Boot jets';
  const blue=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.82,depthWrite:false});
  const white=new T.MeshBasicMaterial({color:0xf6fffc});
  const cyan=new T.MeshBasicMaterial({color:0x2eefff});
  const sparks=new T.IcosahedronGeometry(.041,1);
  const chassis=scene.getObjectByName('Chassis');
  const pair=[-1,1].map(side=>{
    const plume=group(root);
    part(plume,shell,blue,0,0,0);
    part(plume,shell,white,0,0,0).scale.set(.64,.68,.64);
    const flecks=Array.from({length:4},(_,i)=>part(plume,sparks,i%2?cyan:white,0,0,0));
    for(const m of plume.children)m.castShadow=m.receiveShadow=false;
    return {plume,side,flecks,boot:scene.getObjectByName(side>0?'LeftBoot':'RightBoot')};
  });
  const anchor=new T.Vector3();
  let since=0,lastReset=-1;
  let kind,length;
  function thrust(s,p){
    kind=null;
    const sprint=s.running&&s.sprinting&&!s.airborne&&!s.slide&&!s.grinding&&Math.hypot(p.vx,p.vz)>2;
    if(!sprint||s.resetId!==lastReset)since=0;
    lastReset=s.resetId;
    if(sprint)since+=s.elapsed;
    const kick=s.sprintKick==null?Math.exp(-since*9):s.sprintKick/.3;
    const pulse=t=>t<0||t>1?0:Math.sin(Math.PI*Math.sqrt(t));
    const mega=s.mega&&s.flight==='rebound';
    let power=0,angle=0,feet=false;
    if(s.waterJet){
      power=1.94*pulse(1-s.waterJet);angle=Math.PI/2;
    }else if(s.plunge?.lift){
      power=1.52*pulse(s.plunge.liftAge/.31);feet=true;
    }else if(s.flight==='double'||mega){
      if(s.combinedBoost&&(!mega||s.chargedLaunch)&&p.vy>0)kind='combined';
      power=(mega?2.15:1.43)*pulse(s.moveAge/(mega?.29:.22));feet=true;
    }else if(s.dashTime>0){
      kind='dash';power=1.6*pulse(1-s.dashTime/s.dashDuration);
    }else if(sprint){
      kind='sprint';power=.39+1.3*kick;
    }
    length=kind==='sprint'?.51+.88*kick:kind==='dash'?power*1.18:power*.92;
    const pullback=sprint?.4*kick:mega?.19*power:0;
    root.visible=(feet||!kind)&&power>.01;
    if(!root.visible)return pullback;
    root.position.set(p.x,p.y,p.z);root.rotation.y=p.face;
    for(const emitter of pair){
      const {plume,side,flecks,boot}=emitter;
      // Track the animated sockets while the exhaust direction stays in world space.
      if(boot&&chassis){
        if(feet){
          emitter.socket??=scene.getObjectByName('Joelbot asset')?.getObjectByName(boot.name);
          (emitter.socket||boot).localToWorld(anchor.set(0,emitter.socket?-.128:-.18,0));
        }
        else chassis.localToWorld(anchor.set(side*.218,.125,-.17));
        plume.position.copy(root.worldToLocal(anchor));
      }else plume.position.set(side*.19,.67,0);
      plume.rotation.x=angle;
      const radius=.56+.56*Math.min(1,power);
      plume.scale.set(radius,power*(1+.065*Math.sin(s.time*65+side)),radius);
      for(let i=0;i<flecks.length;i++){
        const u=(s.time*5+i*.25)%1,a=i*2.4+side;
        flecks[i].position.set(.14*Math.cos(a),-.3-u*.96,.14*Math.sin(a));
        const r=Math.sin(Math.PI*u);
        flecks[i].scale.set(r,r*2,r);
      }
    }
    return pullback;
  }
  // Limit the plume against the final camera, including Photo Flight.
  thrust.drawJet=(s,camera)=>jet(s,length,kind,camera);
  return thrust;
}
