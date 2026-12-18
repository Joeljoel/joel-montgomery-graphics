import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

const ease=x=>T.MathUtils.smoothstep(x,0,1),up=new T.Vector3(0,1,0);
export function loadCarrier(m,name){
  m.requested=true;
  parkAsset(name,rig=>{
    const parts=Object.fromEntries(rig.children.map(o=>[o.name,o]));
    const {Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR,Feed,Pod,Cog,RodA,RodB,SleeveA,SleeveB}=parts;
    if(![Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR].every(o=>o?.isMesh))return;
    const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:name==='Tidal'?.39:name==='Stone'?.94:.79,side:T.DoubleSide});
    const metal=paint.clone();metal.metalness=.38;metal.roughness=.42;
    for(const o of rig.children){o.material=[Gear,Boom,Forearm,Claw].includes(o)?metal:paint;o.castShadow=true}
    Head.material=paint.clone();Head.material.roughness=.56;
    Glass.material=paint.clone();Glass.material.roughness=.19;
    Eyes.material=new T.MeshBasicMaterial({color:0xffda6a});
    Lights.material=new T.MeshBasicMaterial({color:0xffdb85});
    // Glow only on the lining. No scene lights or shader changes outside the bay.
    Bay.material=paint.clone();Bay.material.emissive.setHex(0xff720f);
    Head.attach(Glass);Head.attach(Eyes);Claw.attach(PincerL);Claw.attach(PincerR);
    Cup.attach(CupFront);Flap.attach(Scuff);
    const shoulder=Boom.position.clone(),elbow=Forearm.position.clone(),tip=Cup.position.clone();
    const head=Head.position.clone(),Seat=parts.Seat;
    const axis=new T.Vector3(),joint=new T.Vector3();
    function link(mesh,start,end){
      axis.subVectors(end,start);mesh.position.copy(start);
      mesh.scale.y=axis.length()/.92;
      mesh.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    m.root.add(rig);m.body.visible=false;
    Cup.add(m.held,m.glow);m.held.position.set(0,.2,0);m.glow.position.set(0,.35,0);
    // v0.326 art (optional nodes): the feed collar and the cartoon pod projectile.
    if(Feed?.isMesh){Feed.material=paint.clone();Feed.material.emissive.setHex(0xffc45a);Feed.material.emissiveIntensity=1.25;Feed.material.roughness=.3;Feed.visible=false;Feed.castShadow=false}
    if(Pod?.isMesh){
      rig.remove(Pod);Pod.position.set(0,0,0);Pod.material=paint.clone();Pod.material.roughness=.45;
      m.pod=Pod;
      for(const c of m.held.children)c.visible=false;
      const held=Pod.clone();held.position.y=-.12;m.held.add(held);m.held.userData.pod=held;
    }
    // v0.328 revealed machinery (optional nodes): a cog and piston behind the upper panel, the big
    // gear and a second piston behind the lower one. They run while powered and wind down when not.
    const machine=[Cog,RodA,RodB,SleeveA,SleeveB].filter(o=>o?.isMesh);
    for(const o of machine){o.material=metal;o.visible=false}
    const rodA=RodA?.position.clone(),rodB=RodB?.position.clone();
    let runT=0,lastT=null;
    // Warning beacon: a cartoon red lamp on a stalk that pops out of the crown once the carrier is
    // powerless, then pulses softly (about once a second, never a strobe).
    const beacon=new T.Group();beacon.visible=false;Head.add(beacon);
    {
      const stalk=new T.Mesh(new T.CylinderGeometry(.07,.09,.5,10),new T.MeshStandardMaterial({color:0xf2c21b,roughness:.5}));stalk.position.y=.25;beacon.add(stalk);
      const rim=new T.Mesh(new T.TorusGeometry(.2,.055,8,18),new T.MeshStandardMaterial({color:0xf2c21b,roughness:.4}));rim.rotation.x=Math.PI/2;rim.position.y=.52;beacon.add(rim);
      const lamp=new T.Mesh(new T.SphereGeometry(.22,18,12,0,Math.PI*2,0,Math.PI*.62),new T.MeshStandardMaterial({color:0xff2b22,emissive:0xff1a10,emissiveIntensity:.8,roughness:.25}));lamp.position.y=.5;beacon.add(lamp);
      const cap=new T.Mesh(new T.SphereGeometry(.06,10,8),new T.MeshStandardMaterial({color:0xfff0e0,emissive:0xffffff,emissiveIntensity:.4}));cap.position.set(-.07,.68,.07);beacon.add(cap);
      const halo=new T.Sprite(new T.SpriteMaterial({map:m.glow.material.map,color:0xff3a2a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));halo.scale.set(1.6,1.6,1);halo.position.y=.6;beacon.add(halo);
      beacon.userData={lamp,halo};beacon.traverse(o=>{if(o.isMesh)o.castShadow=false});
    }
    beacon.position.set(0,1.0,-.05);
    m.beacon=beacon;
    // Wreck hooks for boss-view: panels leave as free world-space debris; the burst breaks the rest up.
    m.off={flap:false,port:false,broken:false};
    const wq=new T.Quaternion(),wp=new T.Vector3();
    const world=(x,y,z)=>{m.root.getWorldQuaternion(wq);return new T.Vector3(x,y,z).applyQuaternion(wq)};
    const spin=k=>new T.Vector3((Math.random()-.5)*k,(Math.random()-.5)*k,(Math.random()-.5)*k);
    m.wreck=(kind,W)=>{
      rig.updateWorldMatrix(true,true);
      const at=o=>o.getWorldPosition(new T.Vector3());
      if((kind==='hit1'||kind==='burst')&&!m.off.flap){m.off.flap=true;W.detach(Flap,world(-2.6,3.6,2.1),world(-2.5,1.2,3.5));W.spray(5,at(Flap),.8,world(-.6,0,.6))}
      if((kind==='hit2'||kind==='burst')&&!m.off.port){m.off.port=true;W.detach(Port,world(-2.2,2.6,2.6),world(1.8,-.8,-3));W.spray(5,at(Port),.8,world(-.6,0,.6))}
      if(kind==='hit3')W.spray(10,at(Head).add(wp.set(0,-.8,0)),1.1);
      if(kind==='burst'&&!m.off.broken){
        m.off.broken=true;
        W.burst(m.root.getWorldPosition(new T.Vector3()));
        const throwOut=[[Head,0,8.5,1.2,6],[Cup,-3.2,5,1.6,7],[Claw,3.4,4.5,1.2,7],[Boom,-2,6,-1.5,9],[Forearm,-2.8,4.8,1,9],[Ramp,.3,3.4,3.6,5],[Seat,0,7,-1.8,5]];
        for(const [o,x,y,z,w] of throwOut)if(o?.isMesh)W.detach(o,world(x+(Math.random()-.5),y,z+(Math.random()-.5)),spin(w),.6);
        W.spray(22,at(Hull).add(wp.set(0,1.6,0)),1.35);
        rig.visible=false;
      }
    };
    m.restoreWreck=()=>{m.off.flap=m.off.port=m.off.broken=false;rig.visible=true;runT=0};
    const clawHome=Claw.position.clone();
    // Telescoping shoulder sleeve, shown only while the socket is slid out for the sweep.
    const sleeve=new T.Mesh(new T.CylinderGeometry(.34,.38,1,14,1,true),metal);sleeve.visible=false;sleeve.castShadow=true;rig.add(sleeve);
    const collar=new T.Mesh(new T.TorusGeometry(.37,.07,8,16),new T.MeshStandardMaterial({color:0xf2b72a,roughness:.45}));sleeve.add(collar);collar.rotation.x=Math.PI/2;collar.position.y=.5;
    m.poseCarrier=(state,u,hits,fall,tilt,eye,t,durations,stage,gate=1)=>{
      const aiming=state==='aim',lob=state==='lob',dead=hits===3,sweep=state==='sweep';
      // Healthy: anticipation, overshoot and a springy follow-through. Each hit takes amplitude out
      // (stiffer) and steps the clock (choppier) while keeping the same quick timings.
      const H=Math.min(2,hits),S=[1,.5,.18][H],step=[0,1/14,1/8][H];
      const q=x=>step?Math.floor(x/step)*step:x;
      const uq=dead?u:q(u),tq=dead?t:q(t);
      const back=(x,o)=>{x=Math.max(0,Math.min(1,x));const c=1.70158*o;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
      let wind=0,cast=0;
      if(aiming){
        const k=uq/(durations.WINDUP*.72),dip=k<.24?Math.sin(Math.PI*k/.24):0;
        wind=back((k-.12)/.88,S)-.28*S*dip+(k>=1?.025*S*Math.sin(tq*38):0);
      }else if(lob){
        wind=1-ease(uq/(durations.LOB*.45));
        cast=ease(1-Math.abs(2*uq/durations.LOB-1));
      }else if(state==='wait'&&uq<.7){
        // Follow-through past the release, then a damped settle.
        const f=Math.exp(-6.5*uq);
        cast=S*(.55*f*Math.cos(uq*13))+(1-S)*.35*Math.max(0,1-uq/.2);
        wind=-.18*S*f*Math.sin(uq*13);
      }
      const recoil=dead?Math.sin(Math.PI*ease(u/.4)):state==='hurt'?Math.sin(Math.PI*ease(uq/.36)):0;
      const slump=dead?ease((u-.29)/.48):0,blast=dead?ease((u-2.4)/.53):0;
      const idle=dead?0:Math.sin(tq*1.8)*(.4+.6*S);
      // Claw sweep: wind back and up with pincers open, a fast low swing across the front that
      // stretches toward the player, then a follow-through that settles (springy when healthy).
      let cy=0,cz=0,cs=1,open=0,lean=0,reach=0;
      if(sweep){
        const W=durations.SWEEP_WIND,Hh=durations.SWEEP_HIT,w=uq;
        if(w<W){const k=ease(w/W),a=w<W*.2?Math.sin(Math.PI*w/(W*.2)):0;
          cy=.75*k-.12*S*a;cz=.5*k;open=k;lean=.3*k-.06*S*a}
        else if(w<W+Hh){const k=ease((w-W)/Hh);cy=.75-2.6*k;cz=.5-.72*k;cs=1+.62*Math.sin(Math.PI*Math.min(1,k*1.15));open=1-.6*k;lean=.3-.78*k;reach=k}
        else{const k=w-W-Hh,f=Math.exp(-5*k),r=ease(k/durations.SWEEP_SETTLE);
          cy=(-1.85-.35*S*Math.sin(k*12)*f)*(1-r);cz=-.22*(1-r);cs=1+.08*S*f*Math.sin(k*15);lean=(-.48-.12*S*Math.sin(k*11)*f)*(1-r);reach=1-r}
      }
      rig.rotation.set(tilt*.25*(1-cast)+slump*.04,lean,-.23*recoil-.07*slump);
      rig.position.y=.45*fall+.55*recoil+.139*slump;
      rig.scale.y=1-.112*slump-.644*blast;
      rig.scale.x=1+.08*blast;
      tip.set(-4.14+.41*wind+1.64*cast+.53*slump,3.94+.61*wind+.56*cast+.07*idle*(1-cast)-3.285*slump,.8-.96*wind+.10*cast+.61*slump);
      elbow.set(-3.39+.51*wind+.3*cast-.17*slump,2.56+.54*wind+.29*cast-1.22*slump,.5-.68*wind);
      Cup.position.copy(tip);Cup.rotation.set((.29+.11*recoil)*(1-cast)+.77*slump,0,.29*(1-cast)+.22*slump);
      // Feed cue: a glowing collar travels shoulder > elbow > scoop through the first part of the
      // wind-up; the pod pops into the scoop as it arrives.
      let fed=1;
      if(Feed){
        const k=aiming?Math.max(0,Math.min(1,(uq/(durations.WINDUP*.72)-.04)/.62)):0;
        fed=aiming?k:1;
        Feed.visible=aiming&&k<1;
        if(Feed.visible){
          const a=k<.5?shoulder:elbow,c=k<.5?elbow:joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip),f=k<.5?k*2:k*2-1;
          Feed.position.lerpVectors(a,c,f);
          Feed.quaternion.setFromUnitVectors(up,axis.subVectors(c,a).normalize());
          Feed.scale.setScalar(1.02+.2*Math.sin(Math.PI*f)-(k>.9?(k-.9)*4:0));Feed.material.emissiveIntensity=1.05+.45*Math.sin(tq*30);
        }
      }
      const pod=m.held.userData.pod;
      if(pod){const g=Math.max(0,Math.min(1,(fed-.97)/.03+(aiming?0:1)));
        const since=aiming?uq-durations.WINDUP*.72*(.04+.62):1;
        pod.scale.setScalar(g?1+.28*S*Math.exp(-9*Math.max(0,since))*Math.sin(Math.max(0,since)*22):.001);}
      CupFront.visible=name!=='Timber'||hits<2;
      CupFront.rotation.x=hits===1&&name==='Timber'?-.15:0;
      joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip);
      link(Boom,shoulder,elbow);link(Forearm,elbow,joint);
      // The shoulder socket slides out and forward as the arm swings across, so the upper arm
      // passes in front of the shoulder armour instead of through it (tell and timing unchanged).
      Claw.position.copy(clawHome);Claw.position.x+=.95*reach;Claw.position.z+=.85*reach;Claw.position.y+=.1*reach;
      sleeve.visible=reach>.04&&!m.off.broken;
      if(sleeve.visible){axis.subVectors(Claw.position,clawHome);const L=axis.length();sleeve.position.copy(clawHome).addScaledVector(axis,.5);
        sleeve.scale.set(1,Math.max(.01,L+.25),1);sleeve.quaternion.setFromUnitVectors(up,axis.normalize());collar.scale.set(1,1/Math.max(.01,L+.25),1)}
      Claw.rotation.x=sweep?0:-.1*idle+.29*recoil+.12*slump;
      Claw.rotation.y=cy;
      Claw.rotation.z=sweep?cz:.12*wind+.11*slump;
      Claw.scale.setScalar(cs);
      PincerL.rotation.z=-.09*idle-.16*wind-.55*open;PincerR.rotation.z=-PincerL.rotation.z;
      // Stomach gate: shut (upright) unless a bay wave is rolling out.
      Ramp.rotation.x=.235-1.8*(1-ease(gate))-.12*slump;
      Lights.visible=!dead||stage==='recoil';Bay.material.emissiveIntensity=Lights.visible?.19+.35*gate:0;
      Head.position.copy(head);Head.position.y+=.085*slump;
      Head.rotation.z=(hits>=2?-.087:hits?-.045:0)-slump*.17;
      Head.rotation.x=.22*slump;
      Eyes.scale.y=dead?.124:Math.max(.01,eye);Eyes.visible=Lights.visible;
      Eyes.material.color.copy(m.eyeMat.color);
      // Panels are either on the carrier or already free debris (boss-view owns the hand-off).
      Flap.visible=!m.off.flap;Port.visible=!m.off.port;
      Inner.visible=hits>0;Gear.visible=hits>=2;Scuff.visible=hits>0;
      // Machinery: runs with the carrier's (choppier when hurt) clock, then winds down to a stop over
      // the powerless hold. Revealed piece by piece as the panels come off.
      const power=dead?Math.max(0,1-ease((u-.35)/1.5)):1;
      const dtp=lastT==null?0:Math.max(0,Math.min(.1,t-lastT));lastT=t;
      runT+=dtp*power*(state==='hurt'?2.2:1);
      const rt=dead?runT:q(runT);
      Gear.rotation.z=-1.8*rt;
      if(Cog){Cog.visible=hits>=1;Cog.rotation.z=2.9*rt}
      if(SleeveA)SleeveA.visible=hits>=1;if(SleeveB)SleeveB.visible=hits>=2;
      if(RodA){RodA.visible=hits>=1;RodA.position.copy(rodA);RodA.position.y-=.2*(.5+.5*Math.sin(rt*6.2))}
      if(RodB){RodB.visible=hits>=2;RodB.position.copy(rodB);RodB.position.y-=.2*(.5+.5*Math.sin(rt*6.2+2.1))}
      // Beacon: pops up with an overshoot after the third-hit recoil, holds and pulses softly.
      const pop=dead&&!m.off.broken?back((u-.42)/.28,1.6):0;
      beacon.visible=pop>.01;
      if(beacon.visible){
        beacon.scale.setScalar(1.45*Math.max(.01,pop));
        const pulse=.5+.5*Math.sin(2*Math.PI*1.05*(u-.7));
        beacon.userData.lamp.material.emissiveIntensity=.55+1.1*pulse;
        beacon.userData.halo.material.opacity=.18+.42*pulse;
        beacon.userData.halo.scale.setScalar(1.4+.5*pulse);
      }
    };
  },'0.328.0-dev');
}
