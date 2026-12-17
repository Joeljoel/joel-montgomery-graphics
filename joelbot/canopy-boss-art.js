import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

const ease=x=>T.MathUtils.smoothstep(x,0,1),up=new T.Vector3(0,1,0);
export function loadCarrier(m,name){
  m.requested=true;
  parkAsset(name,rig=>{
    const parts=Object.fromEntries(rig.children.map(o=>[o.name,o]));
    const {Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR}=parts;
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
    m.poseCarrier=(state,u,hits,fall,tilt,eye,t,durations,stage)=>{
      const aiming=state==='aim',lob=state==='lob',dead=hits===3;
      const wind=aiming?ease(u/(durations.WINDUP*.72)):lob?1-ease(u/(durations.LOB*.5)):0;
      const cast=lob?ease(1-Math.abs(2*u/durations.LOB-1)):0;
      const recoil=dead?Math.sin(Math.PI*ease(u/.4)):state==='hurt'?Math.sin(Math.PI*ease(u/.36)):0;
      const slump=dead?ease((u-.29)/.48):0,blast=dead?ease((u-2.4)/.53):0;
      const idle=dead?0:Math.sin(t*1.8);
      rig.rotation.set(tilt*.25*(1-cast)+slump*.04,0,-.23*recoil-.07*slump);
      rig.position.y=.45*fall+.55*recoil+.139*slump;
      rig.scale.y=1-.112*slump-.644*blast;
      rig.scale.x=1+.08*blast;
      tip.set(-4.14+.41*wind+1.64*cast+.53*slump,3.94+.61*wind+.56*cast+.07*idle*(1-cast)-3.285*slump,.8-.96*wind+.10*cast+.61*slump);
      elbow.set(-3.39+.51*wind+.3*cast-.17*slump,2.56+.54*wind+.29*cast-1.22*slump,.5-.68*wind);
      Cup.position.copy(tip);Cup.rotation.set((.29+.11*recoil)*(1-cast)+.77*slump,0,.29*(1-cast)+.22*slump);
      CupFront.visible=name!=='Timber'||hits<2;
      CupFront.rotation.x=hits===1&&name==='Timber'?-.15:0;
      joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip);
      link(Boom,shoulder,elbow);link(Forearm,elbow,joint);
      Claw.rotation.x=-.1*idle+.29*recoil+.12*slump;
      Claw.rotation.z=.12*wind+.11*slump;
      PincerL.rotation.z=-.09*idle-.16*wind;PincerR.rotation.z=-PincerL.rotation.z;
      Ramp.rotation.x=.235-(state==='idle'&&!hits?1.8*(1-ease(u/.68)):0)-.12*slump;
      Lights.visible=!dead||stage==='recoil';Bay.material.emissiveIntensity=Lights.visible?.19:0;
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
  },'0.284.0-dev');
}
