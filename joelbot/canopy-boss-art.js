import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

const ease=x=>T.MathUtils.smoothstep(x,0,1),up=new T.Vector3(0,1,0);
export function loadCarrier(m,name){
  m.requested=true;
  parkAsset(name,rig=>{
    const parts=Object.fromEntries(rig.children.map(o=>[o.name,o]));
    const {Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR,Feed,Pod}=parts;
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
    const port=Port.position.clone(),head=Head.position.clone(),flap=Flap.position.clone();
    const localMatrix=new T.Matrix4();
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
    // Solve the resting height of each loose curved panel after the parent
    // rolls, so the debris no longer follows the carrier up during recoil.
    function groundPanel(mesh,k,fallOffset){
      if(!k)return;
      mesh.updateMatrix();rig.updateMatrix();
      const mat=localMatrix.multiplyMatrices(rig.matrix,mesh.matrix).elements;
      const verts=mesh.geometry.attributes.position;
      let low=Infinity;
      for(let i=0;i<verts.count;i++)low=Math.min(low,mat[1]*verts.getX(i)+mat[5]*verts.getY(i)+mat[9]*verts.getZ(i)+mat[13]);
      mesh.position.y+=k*(.015+.45*fallOffset-low)/rig.matrix.elements[5];
    }
    const clawHome=Claw.position.clone();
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
      let cy=0,cz=0,cs=1,open=0,lean=0;
      if(sweep){
        const W=durations.SWEEP_WIND,Hh=durations.SWEEP_HIT,w=uq;
        if(w<W){const k=ease(w/W),a=w<W*.2?Math.sin(Math.PI*w/(W*.2)):0;
          cy=.75*k-.12*S*a;cz=.5*k;open=k;lean=.3*k-.06*S*a}
        else if(w<W+Hh){const k=ease((w-W)/Hh);cy=.75-2.6*k;cz=.5-.72*k;cs=1+.62*Math.sin(Math.PI*Math.min(1,k*1.15));open=1-.6*k;lean=.3-.78*k}
        else{const k=w-W-Hh,f=Math.exp(-5*k),r=ease(k/durations.SWEEP_SETTLE);
          cy=(-1.85-.35*S*Math.sin(k*12)*f)*(1-r);cz=-.22*(1-r);cs=1+.08*S*f*Math.sin(k*15);lean=(-.48-.12*S*Math.sin(k*11)*f)*(1-r)}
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
      Claw.position.copy(clawHome);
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
      Inner.visible=hits>0;Gear.visible=hits>=2;Scuff.visible=hits>0;
      Flap.position.copy(flap);Flap.rotation.z=hits>=2?-.49:hits?-.295:0;
      if(hits){Flap.position.z+=.107;Flap.position.x-=.081}
      Port.position.copy(port);Port.rotation.set(0,0,0);
      if(hits>=2){
        const k=state==='hurt'&&hits===2?ease(u/.54):1;
        Port.position.addScaledVector(axis.set(-1.03,-2.15,1.03),k);
        Port.rotation.x=-1.49*k;Port.rotation.z=-.21*k;groundPanel(Port,k,fall);
      }
      if(dead){
        const k=ease(u/.86);
        Flap.position.addScaledVector(axis.set(-2.57,-3.41,.99),k);
        Flap.position.y+=Math.sin(k*Math.PI)*1.72;
        Flap.rotation.x=-k*1.43;groundPanel(Flap,ease((k-.65)/.35),fall);
      }
    };
  },'0.326.0-dev');
}
