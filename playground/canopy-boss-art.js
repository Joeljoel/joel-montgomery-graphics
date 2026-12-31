import {coat,finishBatch,polished} from './enemy-finishes.js?v=0.386.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';
import * as T from './vendor/three.module.min.js';
import {carrierLegs} from './carrier-legs.js?v=0.634.0-dev';
import {parkAsset} from './park-assets.js?v=0.1625.0-dev';

const ease=x=>T.MathUtils.smoothstep(x,0,1),up=new T.Vector3(0,1,0);
export function loadCarrier(m,name){
  m.requested=true;
  parkAsset(name,rig=>{
    const parts=Object.fromEntries(rig.children.map(o=>[o.name,o]));
    const {Cowl,Skirt,Vent,Chamber,Strut,Drive,Ram,Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR,Feed,Pod,Cog,RodA,RodB,SleeveA,SleeveB}=parts;
    if(![Cowl,Skirt,Vent,Chamber,Strut,Drive,Ram,Hull,Inner,Bay,Lights,Ramp,Port,Flap,Scuff,Gear,Head,Glass,Eyes,Boom,Forearm,Cup,CupFront,Claw,PincerL,PincerR].every(o=>o?.isMesh))return;
    const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:name==='Tidal'?.39:name==='Stone'?.94:.79,side:T.DoubleSide});
    const coating=finishBatch(T.DoubleSide);
    const metal=polished(new T.MeshStandardMaterial({color:0x746761,metalness:.7,roughness:.31,side:T.DoubleSide}));
    for(const o of rig.children){
      o.castShadow=true;
      if([Glass,Eyes,Head,Feed,Pod,Bay,Lights,Scuff].includes(o))o.material=paint;
      else coat(o,coating,name);
    }
    Head.material=paint.clone();Head.material.roughness=.56;
    const display=bossFace(Glass,'carrier',.53,.25);
    Eyes.removeFromParent();
    Lights.material=new T.MeshBasicMaterial({color:0xffdb85});
    // Glow only on the lining. No scene lights or shader changes outside the bay.
    Bay.material=paint.clone();Bay.material.emissive.setHex(0xff720f);
    Head.attach(Glass);Claw.attach(PincerL);Claw.attach(PincerR);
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
    Cup.add(m.held,m.glow);m.held.position.set(0,.49,0);m.glow.position.set(0,.35,0);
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
    for(const o of machine)o.visible=false;
    const rodA=RodA?.position.clone(),rodB=RodB?.position.clone();
    let runT=0,lastT=null,previousState='',following=false;
    const shaft=new T.Vector3(Math.sin(.62),0,Math.cos(.62)),ramHome=Ram.position.y;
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
    m.off={flap:false,port:false,vent:false,broken:false};
    const wq=new T.Quaternion(),wp=new T.Vector3();
    const world=(x,y,z)=>{m.root.getWorldQuaternion(wq);return new T.Vector3(x,y,z).applyQuaternion(wq)};
    const spin=k=>new T.Vector3((Math.random()-.5)*k,(Math.random()-.5)*k,(Math.random()-.5)*k);
    m.wreck=(kind,W)=>{
      rig.updateWorldMatrix(true,true);
      const at=o=>o.getWorldPosition(new T.Vector3());
      // The inspection hatch breaks low on the first hit, opposite the high port flap.
      // Hand off the actual mounted meshes, including their current yaw and recoil.
      const shed=(o,x,y,z,a,b,c,n)=>{
        W.detach(o,world(x,y,z),world(a,b,c));o.visible=false;
        W.spray(n,at(o),.8,world(Math.sign(x)*.63,0,.55));
      };
      if((kind==='hit1'||kind==='burst')&&!m.off.flap){
        m.off.flap=true;
        shed(Flap,-2.6,3.6,2.1,-2.5,1.2,3.5,3);
        shed(Skirt,2.35,2.1,3.65,3.8,-1.9,-2.2,2);
      }
      if((kind==='hit2'||kind==='burst')&&!m.off.port){
        m.off.port=true;
        shed(Port,-2.2,2.6,2.6,1.8,-.8,-3,2);
        shed(Cowl,1.35,3.3,4.2,-3,1.2,2,3);
      }
      if((kind==='hit3'||kind==='burst')&&!m.off.vent){
        m.off.vent=true;
        shed(Vent,4.1,3.8,1.1,2.5,-1,5.1,3);
        W.spray(7,at(Head).add(wp.set(0,-.8,0)),1.1);
      }
      if(kind==='burst'&&!m.off.broken){
        m.off.broken=true;
        W.burst(m.root.getWorldPosition(new T.Vector3()));
        const throwOut=[[Head,0,8.5,1.2,6],[Cup,-3.2,5,1.6,7],[Claw,3.4,4.5,1.2,7],[Boom,-2,6,-1.5,9],[Forearm,-2.8,4.8,1,9],[Ramp,.3,3.4,3.6,5],[Seat,0,7,-1.8,5]];
        for(const [o,x,y,z,w] of throwOut)if(o?.isMesh)W.detach(o,world(x+(Math.random()-.5),y,z+(Math.random()-.5)),spin(w),.6);
        W.spray(20,at(Hull).add(wp.set(0,1.6,0)),1.35);
        rig.visible=false;
      }
    };
    m.restoreWreck=()=>{m.off.flap=m.off.port=m.off.vent=m.off.broken=false;rig.visible=true;runT=0;lastT=null;previousState="";following=false};
    const clawHome=Claw.position.clone();
    const stride=carrierLegs(rig,Hull,name,metal);
    // Geometry-derived pincer tip reference, not a contact timestamp.
    const clawTips=[PincerL,PincerR].map(o=>{
      const p=o.geometry.getAttribute('position');let y=Infinity,v;
      for(let i=0;i<p.count;i++)if(p.getY(i)<y){y=p.getY(i);v=new T.Vector3(p.getX(i),y,p.getZ(i))}
      return [o,v];
    });
    let brace=null,cool=0;
    const tipA=new T.Vector3(),tipB=new T.Vector3(),offset=new T.Vector3(),localP=new T.Vector3();
    m.stepCarrier=stride?(g,bo,dt,bed,contact)=>{
      stride(g,bo);
      // Take the sag out of the idle wrist on the loaded side of a step.
      if(g&&!g.march&&bo.state==='idle'&&!brace){
        Claw.position.y+=Math.max(0,-g.body.y-3.3*g.body.roll);
      }
      if(!g||g.march||!['idle','wait','recover'].includes(bo.state)||bo.gate>.1){
        brace=null;cool=0;return;
      }
      if(!dt)return;
      cool=Math.max(0,cool-dt);
      const heldRight=g.step!=null&&g.step<2;
      if(!brace&&cool===0&&heldRight&&Math.abs(g.turn)>.86&&g.lift>.36){
        const [a,l]=clawTips[0],[b,r]=clawTips[1];a.localToWorld(tipA.copy(l));b.localToWorld(tipB.copy(r));
        const q=tipA.y<tipB.y?tipA:tipB,y=bed(q.x,q.z);
        if(y>bo.y-.20&&y<bo.y+.25&&q.y-y>-.08&&q.y-y<.36&&Math.hypot(q.x-bo.x,q.z-bo.z)>3.2){
          brace={at:q.clone().setY(y+.025),which:q===tipA?0:1,age:0,sounded:false};
          cool=1.8;
        }
      }
      if(!brace)return;
      brace.age+=dt;
      const [node,v]=clawTips[brace.which];node.localToWorld(tipA.copy(v));
      const gain=ease(brace.age/.10)*(1-ease((brace.age-.23)/.16));
      offset.copy(brace.at).sub(tipA);
      if(brace.age>=.39||Math.hypot(offset.x,offset.z)>.73||Math.abs(offset.y)>.57){brace=null;return}
      const target=localP.copy(tipA).addScaledVector(offset,gain);
      rig.worldToLocal(target);rig.worldToLocal(tipA);
      Claw.position.add(target.sub(tipA));extend(Claw.position.distanceToSquared(clawHome)>.002);
      if(!brace.sounded&&gain>.98&&Math.abs(offset.y*(1-gain))<.028){
        brace.sounded=true;contact(brace.at,.5,'claw');
      }
    }:null;
    // Scale only the piston. Its ferrule is a rigid sibling, centred on
    // the moving end. Both ends of the barrel overlap their ball joints.
    const sleeve=new T.Mesh(new T.CylinderGeometry(.34,.38,1,14,1,true),metal);
    const collar=new T.Mesh(new T.TorusGeometry(.37,.07,8,16),new T.MeshStandardMaterial({color:0xf2b72a,roughness:.45}));
    sleeve.name='Claw piston';collar.name='Claw ferrule';
    sleeve.visible=collar.visible=false;sleeve.castShadow=true;rig.add(sleeve,collar);
    function extend(out){
      sleeve.visible=collar.visible=out&&!m.off.broken;
      if(!sleeve.visible)return;
      axis.subVectors(Claw.position,clawHome);
      const length=axis.length();
      sleeve.position.copy(clawHome).lerp(Claw.position,.5);
      sleeve.scale.y=length+.25;
      sleeve.quaternion.setFromUnitVectors(up,axis.normalize());
      collar.position.copy(Claw.position).addScaledVector(axis,-Math.min(.39,length*.42));
      collar.quaternion.copy(sleeve.quaternion);
      collar.rotateX(Math.PI/2);
    }
    // Lift and drive the existing claw from its telescoping socket.
    m.introPose=p=>{
      rig.rotation.x=p.nod;
      Claw.position.set(clawHome.x+p.x,clawHome.y+p.y,clawHome.z+p.z);
      const idle=1-(p.weight??1);
      Claw.rotation.set(idle*Claw.rotation.x,p.yaw,p.roll);
      const spread=p.spread-idle*PincerL.rotation.z;
      PincerL.rotation.z=-spread;PincerR.rotation.z=spread;
      extend(Claw.position.distanceToSquared(clawHome)>.002);
    };
    // Reuse the real pincer apexes and existing hydraulic socket. Match
    // the same world-space torso mark as the player's caught presentation.
    m.grabPose=(a,t)=>{
      const holding=a.phase==='hold',after=holding?0:t-a.released;
      if(after>=.31)return;
      const k=holding?ease(a.age/.16):1-ease(after/.31);
      const gap=holding?.18+.24*(1-ease(a.age/.14))+(a.hit?.28:0):.22+.57*ease(after/.14);
      const [l,lv]=clawTips[0],[r,rv]=clawTips[1];
      Claw.rotation.x+=(-.62-.12*ease(a.age/.56))*k;Claw.rotation.y+=-.46*k;Claw.rotation.z+=(.76+.08*ease(a.age/.56))*k;
      if(holding){
        // The head inclines toward the held player; the face reaction
        // reads as a quick double-take at the moment of the escape strike.
        Head.rotation.x+=.14*ease((a.age-.12)/.53);
        Head.rotation.z+=-.09*ease(a.age/.68);
      }
      PincerL.rotation.z=-gap;PincerR.rotation.z=gap;
      l.localToWorld(tipA.copy(lv));r.localToWorld(tipB.copy(rv));
      tipA.lerp(tipB,.5);
      const launch=a.phase==='air'?Math.min(.91,after*a.pace*.75):0;
      localP.set(a.x+a.dx*launch,a.y+.68+after*1.25,a.z+a.dz*launch);
      rig.worldToLocal(localP);rig.worldToLocal(tipA);
      offset.copy(localP).sub(tipA).multiplyScalar(k).clampLength(0,5.8);
      Claw.position.add(offset);extend(Claw.position.distanceToSquared(clawHome)>.002);
    };
    // A visor clang is a mechanical flinch, not another damage level.
    // Drive head/claw independently, leaving scoop origin and attack timing.
    m.escapeRecoil=(k,side)=>{
      Head.rotation.x-=.54*k;
      Head.rotation.y=.27*k*side;
      Head.rotation.z+=.17*k*side;
      Head.position.y+=.16*k;
      Head.position.z-=.31*k;
      Claw.position.x+=.51*k;
      Claw.position.y+=.39*k;
      Claw.position.z-=.63*k;
      Claw.rotation.x+=.51*k;
      Claw.rotation.z-=.42*k;
      PincerL.rotation.z-=.28*k;PincerR.rotation.z+=.28*k;
      extend(Claw.position.distanceToSquared(clawHome)>.002);
    };
    // A returned bomb: torso thrown back, throwing arm flung past the shoulder, the claw arm swung
    // across the visor. Runs after poseCarrier and before the legs, so planted boots stay planted.
    m.hitReact=p=>{
      rig.rotation.x-=.15*p.snap+.05*p.guard;rig.rotation.y+=.15*p.side*p.snap-.10*p.guard;
      rig.rotation.z+=.05*p.side*p.sway;rig.position.y-=.17*p.sink;
      Head.rotation.x-=.36*p.snap-.17*p.guard;Head.rotation.y+=.30*p.side*p.snap+.26*p.shake+.16*p.guard;
      Head.rotation.z+=.16*p.side*p.snap+.05*p.shake;Head.position.z-=.22*p.snap;
      const a=p.arm;
      tip.x-=.12*a;tip.y+=1.05*a;tip.z-=1.65*a;elbow.x+=.1*a;elbow.y+=.72*a;elbow.z-=1.02*a;
      Cup.position.copy(tip);Cup.rotation.x-=.95*a;Cup.rotation.z+=.2*a;
      joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip);
      link(Boom,shoulder,elbow);link(Forearm,elbow,joint);
      const g=p.guard;
      if(g>.001){
        Claw.rotation.x+=(-1.28-Claw.rotation.x)*g;Claw.rotation.y+=(-1.95-Claw.rotation.y)*g;Claw.rotation.z+=(.12-Claw.rotation.z)*g;
        Claw.position.x+=.42*g;Claw.position.y+=(.12+.05*p.tremble)*g;Claw.position.z+=.62*g;
        PincerL.rotation.z-=.24*g;PincerR.rotation.z+=.24*g;
        extend(Claw.position.distanceToSquared(clawHome)>.002);
      }
      if(p.eye!=null)display.faceOpen.value=p.eye;
    };
    m.poseCarrier=(state,u,hits,fall,tilt,eye,t,durations,stage,gate=1)=>{
      const aiming=state==='aim',lob=state==='lob',dead=hits===3,sweep=state==='sweep';
      // Damage changes the springs and throw-arm load, never the sample clock.
      const H=Math.min(2,hits),damage=state==='hurt'?H-1+ease(u/.28):H;
      const S=1-.34*damage;
      if(state!==previousState){
        following=state==='wait'&&previousState==='lob';
        previousState=state;
      }
      const back=(x,o)=>{x=Math.max(0,Math.min(1,x));const c=1.70158*o;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
      // Pull the socket back, accelerate through the ballistic hand-off,
      // then carry the scoop down and forward before the spring returns.
      let wind=0,cast=0,follow=0;
      if(aiming){
        const k=u/durations.WINDUP;
        wind=back(ease((k-.08)/.74),.62*S)-(k<.23?.18*Math.sin(Math.PI*k/.23)**2:0);
      }else if(lob){
        const k=2*u/durations.LOB;
        wind=1-ease(k);cast=ease(k);follow=ease(k-1);
      }else if(following){
        cast=1-ease((u-.045)/.58);
        follow=1-back(ease((u-.04)/.60),.85*S);
      }
      const recoil=dead?Math.sin(Math.PI*ease(u/.4)):state==='hurt'?Math.sin(Math.PI*ease(u/.36)):0;
      const slump=dead?ease((u-.29)/.48):0,blast=dead?ease((u-2.4)/.53):0;
      const idle=dead?0:Math.sin(t*1.8)*(.4+.6*S);
      // Claw sweep: wind back and up with pincers open, a fast low swing across the front that
      // stretches toward the player, then a follow-through that settles (springy when healthy).
      let cy=0,cz=0,cs=1,open=0,lean=0,reach=0;
      if(sweep){
        const W=durations.SWEEP_WIND,Hh=durations.SWEEP_HIT,w=u;
        if(w<W){const k=ease(w/W),a=w<W*.2?Math.sin(Math.PI*w/(W*.2))**2:0;
          cy=.75*k-.12*S*a;cz=.5*k;open=k;lean=.3*k-.06*S*a}
        else if(w<W+Hh){const k=ease((w-W)/Hh);cy=.75-2.6*k;cz=.5-.72*k;cs=1+.62*Math.sin(Math.PI*Math.min(1,k*1.15));open=1-.6*k;lean=.3-.78*k;reach=k}
        else{const k=w-W-Hh,f=Math.exp(-5*k),r=ease(k/durations.SWEEP_SETTLE);
          cy=(-1.85-.35*S*Math.sin(k*12)*f)*(1-r);cz=-.22*(1-r);cs=1+.08*S*f*Math.sin(k*15);lean=(-.48-.12*S*Math.sin(k*11)*f)*(1-r);reach=1-r;open=.4*(1-r)}
      }
      const sway=sweep?ease(u/.18)*(1-ease((u-durations.SWEEP_WIND-durations.SWEEP_HIT)/durations.SWEEP_SETTLE)):0;
      const pitch=state==='hurt'?tilt-(H===2?.05:0):-.35*wind+.40*follow;
      rig.rotation.set((pitch+.05*Math.max(0,damage-1)*(1-slump)*(1-cast))*.25+slump*.04,lean-.31*wind+.20*follow,-.23*recoil-.07*slump);
      rig.position.set(0,.45*fall+.55*recoil+.139*slump,0);
      rig.scale.y=1-.112*slump-.644*blast;
      rig.scale.x=1+.08*blast;
      const lift=Math.sin(Math.PI*cast)*(1-follow);
      // At release the rig is square, cup upright and the center of the held
      // pod at (-2.5,4.65,.9), including the flying mesh's -.05 offset.
      tip.set(-4.14+.70*wind+1.64*cast-.44*follow+.53*slump,
        3.94+.70*wind+.34*cast+.42*lift-1.39*follow+.07*idle*(1-cast)-3.285*slump,
        .8-2.08*wind+.10*cast+1.52*follow+.61*slump);
      elbow.set(-3.39+.14*wind+.24*cast-.21*follow-.17*slump,
        2.56+.84*wind+.72*cast-.65*follow+.4*lift-1.22*slump,.5-1.61*wind+.18*cast+1.12*follow);
      Cup.position.copy(tip);
      Cup.rotation.set((.29+.11*recoil)*(1-cast)-.89*wind+1.06*follow+.77*slump,0,.29*(1-cast)+.22*slump);
      // Feed cue: a glowing collar travels shoulder > elbow > scoop through the first part of the
      // wind-up; the pod pops into the scoop as it arrives.
      let fed=1;
      if(Feed){
        const k=aiming?Math.max(0,Math.min(1,(u/(durations.WINDUP*.72)-.04)/.62)):0;
        fed=aiming?k:1;
        Feed.visible=aiming&&k<1;
        if(Feed.visible){
          const a=k<.5?shoulder:elbow,c=k<.5?elbow:joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip),f=k<.5?k*2:k*2-1;
          Feed.position.lerpVectors(a,c,f);
          Feed.quaternion.setFromUnitVectors(up,axis.subVectors(c,a).normalize());
          Feed.scale.setScalar(1.02+.2*Math.sin(Math.PI*f)-(k>.9?(k-.9)*4:0));Feed.material.emissiveIntensity=1.05+.45*Math.sin(t*30);
        }
      }
      const pod=m.held.userData.pod;
      if(pod){const g=Math.max(0,Math.min(1,(fed-.97)/.03+(aiming?0:1)));
        const since=aiming?u-durations.WINDUP*.72*(.04+.62):1;
        pod.scale.setScalar(g?1+.28*S*Math.exp(-9*Math.max(0,since))*Math.sin(Math.max(0,since)*22):.001);}
      CupFront.visible=name!=='Timber'||hits<2;
      CupFront.rotation.x=hits===1&&name==='Timber'?-.15:0;
      joint.set(0,-.83,0).applyQuaternion(Cup.quaternion).add(tip);
      link(Boom,shoulder,elbow);link(Forearm,elbow,joint);
      // The shoulder socket slides out and forward as the arm swings across, so the upper arm
      // passes in front of the shoulder armour instead of through it (tell and timing unchanged).
      Claw.position.copy(clawHome);Claw.position.x+=.95*reach;Claw.position.z+=.85*reach;Claw.position.y+=.1*reach;
      extend(reach>.04);
      Claw.rotation.x=-.1*idle*(1-sway)+.29*recoil+.12*slump;
      Claw.rotation.y=cy;
      Claw.rotation.z=cz+.12*wind+.11*slump-.028*damage*(1-sway)*(1-slump);
      Claw.scale.setScalar(cs);
      PincerL.rotation.z=-.09*idle-.16*wind-.55*open;PincerR.rotation.z=-PincerL.rotation.z;
      // Stomach gate: shut (upright) unless a bay wave is rolling out.
      Ramp.rotation.x=.235-1.8*(1-ease(gate))-.12*slump;
      Lights.visible=!dead||stage==='recoil';Bay.material.emissiveIntensity=Lights.visible?.19+.35*gate:0;
      Head.position.copy(head);Head.position.y+=.085*slump;
      Head.rotation.z=-.044*damage-slump*.17;
      Head.rotation.x=.22*slump;Head.rotation.y=0;
      display.faceOpen.value=dead?(Lights.visible?.124:-1):eye;
      display.faceColor.value.copy(m.display.faceColor.value);
      // Panels are either on the carrier or already free debris (boss-view owns the hand-off).
      Flap.visible=!m.off.flap;Port.visible=!m.off.port;
      Inner.visible=hits>0;Gear.visible=hits>=2;Scuff.visible=hits>0;
      Skirt.visible=!m.off.flap;Cowl.visible=!m.off.port;Vent.visible=!m.off.vent;
      Chamber.visible=Drive.visible=hits>=1;Ram.visible=Strut.visible=hits>=2;
      // Wind opposing gear trains down together during the disabled hold.
      const power=dead?Math.max(0,1-ease((u-.35)/1.5)):1;
      const dtp=lastT==null?0:Math.max(0,Math.min(.1,t-lastT));lastT=t;
      runT+=dtp*power*(state==='hurt'?2.2:1);
      const rt=runT;
      Drive.quaternion.setFromAxisAngle(shaft,-3.35*rt);
      Ram.position.y=ramHome+.09*(1+Math.sin(6.7*rt+.8));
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
  },'0.338.0-dev');
}
