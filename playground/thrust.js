import {turbineJet} from './turbine-jet.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {rideExhaust} from './summit-ride-pose.js?v=0.1624.0-dev';
import {group,part} from './models.js?v=0.1624.0-dev';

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
  const white=new T.MeshBasicMaterial({color:0xf6fffc,transparent:true,depthWrite:false});
  const shard=new T.InstancedMesh(new T.IcosahedronGeometry(.061,0),new T.MeshBasicMaterial({transparent:true,opacity:.92,depthWrite:false}),18);
  shard.name='Exhaust breakup';shard.frustumCulled=false;shard.count=0;scene.add(shard);
  let shardPrimed=false;shard.onAfterRender=()=>{shardPrimed=true};
  const bits=[],stamp=new T.Object3D(),tone=new T.Color(),down=new T.Vector3(0,-1,0),rear=new T.Vector3(0,0,-1),axis=new T.Vector3();
  let seq=0,clock=0,nextBoot=0,nextBack=0,bootLevel=0,backLevel=0,backKind=null,bootAge=1,backAge=1,peakBoot=0,peakBack=0;
  function shed(at,dir,n,body){
    for(let i=0;i<n&&bits.length<18;i++){
      const k=++seq,a=k*2.39996,ttl=.151+.079*((k*.618)%1);
      const hot=body&&i<2;
      const start=at.clone().addScaledVector(dir,hot ? .28+.22*i : .10+.095*i);
      const speed=dir.clone().multiplyScalar(2.45+(k%4)*.38);
      speed.x+=1.08*Math.cos(a);speed.z+=1.08*Math.sin(a);speed.y+=.48*Math.sin(a*2);
      if(hot)speed.multiplyScalar(.76);
      bits.push({start,speed,born:clock,ttl,k,hot,dir});
    }
  }
  function paint(){
    let i=0;
    for(let n=bits.length-1;n>=0;n--)if(clock-bits[n].born>=bits[n].ttl)bits.splice(n,1);
    for(const b of bits){
      const age=clock-b.born,u=age/b.ttl,r=(1-u)**1.35;
      stamp.position.copy(b.start).addScaledVector(b.speed,age);
      if(b.hot&&u<.65){
        const swell=Math.max(0,1-u/.67), wide=(b.k%2?1.55:1.12)*swell;
        stamp.quaternion.setFromUnitVectors(down,b.dir);
        stamp.rotateZ((b.k%2?1:-1)*(.17+u*.51));
        stamp.scale.set(.76*r+wide,1.55*r+3.2*swell,.72*r+wide*.71);
      }else{
        stamp.rotation.set(b.k+age*14,b.k*.52+age*10,0);stamp.scale.set(.75*r,1.55*r,.72*r);
      }
      stamp.updateMatrix();shard.setMatrixAt(i,stamp.matrix);
      tone.set(b.hot&&u<.37?(b.k%2?0xcdffff:0xffefbb):u<.29?(b.k%3===0?0x92efff:0xfff0b2):0xff913d).multiplyScalar(.47+.53*r);
      shard.setColorAt(i++,tone);
    }
    shard.count=i;shard.visible=i>0||!shardPrimed;if(i){shard.instanceMatrix.needsUpdate=true;shard.instanceColor.needsUpdate=true}
  }
  const chassis=scene.getObjectByName('Chassis');
  const pair=[-1,1].map(side=>{
    const plume=group(root);
    part(plume,shell,blue,0,0,0);
    part(plume,shell,white,0,0,0).scale.set(.64,.68,.64);
    for(const m of plume.children)m.castShadow=m.receiveShadow=false;
    return {plume,side,boot:scene.getObjectByName(side>0?'LeftBoot':'RightBoot')};
  });
  const anchor=new T.Vector3();
  let since=0,lastReset=-1,backSocket;
  let kind,length;
  function thrust(s,p){
    kind=null;
    if(s.resetId!==lastReset){bits.length=0;clock=nextBoot=nextBack=0;bootLevel=backLevel=peakBoot=peakBack=0;bootAge=backAge=1;backKind=null;shard.count=0;}
    const dt=Math.min(.05,Math.max(0,s.elapsed||0));clock+=dt;
    const sprint=s.running&&s.sprinting&&!s.airborne&&!s.slide&&!s.grinding&&Math.hypot(p.vx,p.vz)>2;
    if(!sprint||s.resetId!==lastReset)since=0;
    lastReset=s.resetId;
    if(sprint)since+=s.elapsed;
    const kick=s.sprintKick==null?Math.exp(-since*9):s.sprintKick/.3;
    const pulse=t=>t<0||t>1?0:Math.sin(Math.PI*Math.sqrt(t));
    const mega=s.mega&&s.flight==='rebound';
    let power=0,angle=0,feet=false;
    // The level-exit pose burns both boots on its own real-time clock while simulated time stands still.
    const show=s.finale?.thrust||0,flick=show?s.finale.t:s.time;
    const departing=s.finale?.departing;
    if(departing){
      // The simulation clock is frozen. Discard the last hover flecks
      // and suppress dormant gameplay tails, even when show reaches zero.
      bits.length=0;backKind=null;peakBack=0;
    }
    if(show||departing){
      power=1.5*show;feet=true;
    }else if(s.waterJet){
      power=1.94*pulse(1-s.waterJet);angle=Math.PI/2;
    }else if(s.plunge?.lift){
      power=1.52*pulse(s.plunge.liftAge/.31);feet=true;
    }else if(s.flight==='double'||mega){
      if(s.combinedBoost&&(!mega||s.chargedLaunch)&&p.vy>0)kind='combined';
      power=(mega?2.15:1.43)*pulse(s.moveAge/(mega?.29:.22));feet=true;
    }else if(s.dashTime>0){
      kind='dash';power=1.6*pulse(1-s.dashTime/s.dashDuration);
    }else if(s.rideBoost>.01){
      kind='ride';power=1.5*s.rideBoost;
    }else if(sprint){
      kind='sprint';power=.39+1.3*kick;
    }
    length=kind==='sprint'?.51+.88*kick:kind==='dash'?power*1.18:kind==='ride'?power:power*.92;
    const pullback=sprint?.4*kick:mega?.19*power:0;
    const bNow=feet?power:0, rNow=kind?length:0;
    // Continue has its own tapered burn. Don't shed debris or leave a
    // world-space afterburn on the hidden rig in the ground-toy shot.
    const bBurst=!departing&&dt&&bootLevel>.25&&bNow<bootLevel-.012&&clock>=nextBoot;
    const rBurst=dt&&backKind&&backLevel>.27&&rNow<backLevel-.012&&clock>=nextBack;
    if(bNow>.012&&bNow>=peakBoot*.30){bootAge=0;peakBoot=Math.max(peakBoot,bNow)}else{bootAge+=dt}
    if(rNow>.012&&rNow>=peakBack*.29){backAge=0;backKind=kind;peakBack=Math.max(peakBack,rNow)}else{backAge+=dt}
    const fade=(a,d)=>Math.max(0,1-a/d)**1.6;
    if(bootAge>=.22||departing)peakBoot=0;
    if(backAge>=.22){peakBack=0;backKind=null;}
    const bootTail=bootAge>0&&bootAge<.22?peakBoot*.30*fade(bootAge,.22):0;
    if(backAge>0&&backKind){kind??=backKind;length=Math.max(rNow,peakBack*.29*fade(backAge,.22));}
    bootLevel=bNow;backLevel=rNow;
    if(bBurst)nextBoot=clock+.041;
    if(rBurst){
      nextBack=clock+.043;
      const body=scene.getObjectByName('Joelbot');
      if(body&&chassis){
        backSocket??=body.getObjectByName('Charge');
        (kind==='ride'?rideExhaust(axis,s.rideSlope):axis.copy(rear)).transformDirection(body.matrixWorld);
        (backSocket||chassis).localToWorld(backSocket?anchor.set(0,0,-.012):anchor.set(0,.49,-.317));
        anchor.addScaledVector(axis,.19);shed(anchor,axis.clone(),3,rNow>.07||backAge<.065);
      }
    }
    const bootVisual=feet||bootTail>.01;
    const visualPower=bootVisual?Math.max(bNow,bootTail):power;
    root.visible=(bootVisual||!kind)&&visualPower>.01;
    if(!root.visible){paint();return pullback;}
    root.position.set(p.x,p.y,p.z);root.rotation.y=departing?s.finale.heading:p.face;
    // Open the nozzles only for the kick. Fan the cores apart slightly
    // so the two streams stay distinct as the camera passes broadside.
    const flare=departing?T.MathUtils.smoothstep(visualPower,1,2.8):0;
    for(const emitter of pair){
      const {plume,side,boot}=emitter;
      // Track the animated sockets while the exhaust direction stays in world space.
      if(boot&&chassis){
        if(bootVisual){
          emitter.socket??=scene.getObjectByName('Joelbot asset')?.getObjectByName(boot.name);
          (emitter.socket||boot).localToWorld(anchor.set(0,emitter.socket?-.128:-.18,0));
        }
        else chassis.localToWorld(anchor.set(side*.218,.125,-.17));
        plume.position.copy(root.worldToLocal(anchor));
      }else plume.position.set(side*.19,.67,0);
      plume.rotation.x=departing?.48*T.MathUtils.smoothstep(s.finale.out,.40,.49):angle;
      plume.rotation.z=side*.085*flare;
      const h=show&&s.finale.hover;
      const burn=h?1+h.weight*(side===h.side?.76*h.fire-h.cut:.24*h.fire-.16*h.cut):1;
      const aperture=departing?Math.sqrt(Math.min(1,visualPower/.84)):1;
      const radius=(1+.90*flare)*aperture*(.48+.52*Math.min(1,visualPower))*Math.sqrt(burn);
      plume.scale.set(radius,burn*visualPower*(1+.082*Math.sin(flick*65+side)),radius);
      if(bBurst&&boot&&chassis)shed(plume.getWorldPosition(anchor),down,2,bNow>.08||bootAge<.063);
    }
    blue.opacity=bootTail>bNow?.70*fade(bootAge,.22):.82;
    white.opacity=bootTail>bNow?.80*fade(bootAge,.22):1;
    paint();
    return pullback;
  }
  // Limit the plume against the final camera, including Photo Flight.
  thrust.drawJet=(s,camera)=>jet(s,length,kind,camera);
  return thrust;
}
