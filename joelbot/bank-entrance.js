// The shot owns its actors. A patrol rig here is never an enemy slot.
import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.622.0-dev';
import {patrol} from './models.js?v=0.1182.0-dev-patrol';
import {enemyBreaks} from './enemy-break.js?v=0.659.0-dev';

const ease=(x,a,d)=>T.MathUtils.smoothstep((x-a)/d,0,1);
export function bankEntrance(parent,deck,d,scene){
  const C=d.canopy,source=C.spans.source,tidal=C.outlets?.[1],O=d.origin;
  deck.name='Source footbridge';
  if(!tidal)return ()=>{};
  const fragments=group(parent),stage=group(parent),sparks=group(parent);
  stage.name='Lagoon extra';fragments.name='Broken span';sparks.name='Impact';
  // Only presentation traversal is skipped before the bridge breaks.
  // Explicit world queries remain unchanged and visible debris is still updated.
  for(const o of [fragments,sparks]){const visit=o.updateMatrixWorld;o.updateMatrixWorld=function retiredFallbackVisit(force){if(this.visible)visit.call(this,force)}}
  const extra=group(stage),animate=patrol(extra,'basic');
  const bot={x:0,y:0,z:0,heading:0,travel:0,stun:0,generation:1};
  const span=source.segs[0],rays=[];
  // Four groups of planks keep their stringers and twisted rails. Fit the
  // resting plane to the actual bank, independently of the water level.
  const sections=[],bits=[],H=C.geom.groundAt;
  function section(x0,x,z,yaw,n,side,duration){
    const m=group(fragments),u=span.along(x0,span.a[1]),half=n===8?span.half:1.02;
    const len=n*.5,edge=side*(half-.12);
    for(let i=0;i<n;i++){
      const a=(i+.5)*.5-len/2,broken=i===0||i===n-1;
      const tip=broken?.81+.48*Math.cos(2*x0+i):.105*(1+Math.sin(i*x0));
      const tone=[0xdf9a59,0xd48b50,0xe1a460,0xcf824a,0xd99354][(i+n)%5];
      const board=box(m,tone,a,-.055,side*tip/2,.474,.11,half*2-tip);
      if(broken){
        board.rotation.y=.045*side*Math.sign(a);
        // Uneven split grain at both broken end planks.
        for(const j of [-1,0,1]){
          const length=.13+tip*(.46+.34*Math.sin(i+j*2+x0));
          const splinter=box(m,j===0?0xe5a357:tone,a+j*.14,-.066,side*(tip-half-length*.5+.05),.124,.08,length);
          splinter.rotation.y=.04*j;
        }
      }
      for(const s of [-1,1])if(!broken||s===side)
        box(m,0x63412e,a,.001,s*(half-.29),.076,.012,.076);
    }
    for(const s of [-1,1])box(m,0x874127,0,-.169,s*(half-.3),len+.13,.195,.21);
    // The posts buckle inwards, leaving their teal caps and a low rail.
    const lean=side*(n===8?-.72:-1.35),h=1.13*Math.cos(lean),dz=1.13*Math.sin(lean);
    for(const s of [-1,1]){
      const a=s*(len/2-.62);
      box(m,0x623922,a,h/2,edge+dz/2,.14,1.13,.14).rotation.x=lean;
      box(m,0x14686b,a,h*.89,edge+dz*.89,.22,.16,.22).rotation.x=lean;
    }
    const rail=box(m,0xa35331,0,h,edge+dz,len-.43,.155,.16);
    rail.rotation.z=.032*side;
    box(m,0xbb7040,len/2-.085,h+.042*side,edge+dz,.34,.12,.077).rotation.y=.19*side;
    bake(m);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const slope=(a,b)=>Math.atan((H(x+a,z+b)-H(x-a,z-b))/2);
    const pitch=-slope(s,c),roll=slope(c,-s);
    const start=new T.Vector3(x0,span.profile(u),span.a[1]);
    const end=new T.Vector3(x,H(x,z)+.22,z);
    const tilt=new T.Quaternion().setFromEuler(new T.Euler(0,0,Math.atan((span.profile(u-.5)-span.profile(u+.5)))));
    const rest=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
    // Support the lowest beam on the bank, including the sloped shoulders.
    const v=new T.Vector3();
    let support=-Infinity;
    m.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let j=0;j<a.count;j++){
        v.fromBufferAttribute(a,j).applyQuaternion(rest);
        support=Math.max(support,H(x+v.x,z+v.z)-v.y);
      }
    });
    end.y=support;
    sections.push({m,start,end,tilt,rest,side,duration});
  }
  function fracture(){
    section(110.65,111.2,-114.66,-.2,8,-1,.81);
    section(114.5,114.65,-109.02,1.4,6,1,1.07);
    section(121.9,123.14,-114.03,-1.43,5,-1,.94);
    section(125.4,124.86,-108.08,.52,8,1,.87);
    for(let i=0;i<11;i++){
      const x=116.3+i*.337,sign=i%2?1:-1;
      const m=box(fragments,i%3?0xc37d42:0x844022,0,0,0,.22+.15*Math.sin(i),.12,.53+.48*Math.cos(i*3.1)**2);
      m.castShadow=false;
      bits.push({m,size:m.scale.clone(),x,y:span.profile(span.along(x,span.a[1])),vx:(i-5)*.75,vy:1.2+3*Math.sin(i*4)**2,vz:sign*(1.3+i%3)});
    }
  }
  function settle(t){
    for(const {m,start,end,tilt,rest,side,duration} of sections){
      const f=Math.min(1,t/duration),lift=f*(1-f),bounce=Math.max(0,t-duration);
      const tap=bounce<.24?Math.sin(Math.PI*bounce/.24)*(1-bounce/.24):0;
      m.position.lerpVectors(start,end,f*(1.32-.32*f));
      m.position.y+=8.1*duration*duration*lift+.17*tap;
      m.quaternion.slerpQuaternions(tilt,rest,f);
      m.rotateX(side*(2.45*lift+.09*tap));m.rotateZ(side*lift*1.86);
    }
    for(const p of bits){
      const m=p.m;m.visible=t<1.25;
      if(!m.visible)continue;
      m.position.set(p.x+p.vx*t,p.y+p.vy*t-10.4*t*t,span.a[1]+p.vz*t);
      m.rotation.set(t*p.vz*2,t*p.vz*1.8,t*p.vx*2.5);
      const floor=Math.max(H(m.position.x,m.position.z),C.fill?C.river.surface:0);
      m.scale.copy(p.size).multiplyScalar((1-ease(t,.69,.55))*ease(m.position.y-floor,-.1,.56));
    }
  }
  // Batch the four sections once at map construction, never on impact.
  fracture();
  let settled=false,breaks=null,breakCut=null;
  const extraDeath={};
  // A brief radial fan of bright chips at contact, rendered with depth.
  for(let i=0;i<13;i++){
    const m=part(sparks,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%2?0xffc644:0xfff4bd}),0,0,0);
    m.castShadow=false;rays.push(m);
  }
  return (time,camera)=>{
    const cut=C.intro,broken=source.pieces[0].broken;
    deck.visible=!broken;
    const age=cut?.struck?Math.max(0,cut.t-cut.hit):-1;
    fragments.visible=broken;
    if(!broken)settled=false;
    else if(!settled){
      const elapsed=cut?.bridge?Math.max(0,age):2;
      settle(elapsed);settled=elapsed>1.35;
    }
    sparks.visible=age>=0&&age<.32;
    if(sparks.visible){
      const r=cut.bridge?1.42:.79,u=age/.32;
      const point=cut.o.station.site.point(cut.bridge?2.65:3,cut.bridge?9.25:3.2);
      sparks.position.set(point.x-O,cut.bridge?span.profile(span.along(point.x-O,point.z))+.12:tidal.y+.48,point.z);
      sparks.rotation.y=cut.o.yaw;
      rays.forEach((m,i)=>{
        const a=2*Math.PI*i/rays.length,l=r*(.42+2.1*u)*(i%2?.8:1);
        m.position.set(Math.sin(a)*l,Math.cos(a)*l+.25,Math.sin(a*4)*l*.43);
        m.rotation.z=-a;m.scale.set(.11,.57,.11).multiplyScalar((1-u)*r);
      });
    }
    const b=tidal.station.boss,play=cut?.o===tidal;
    stage.visible=!!(tidal.station.active&&d.works.online&&(play||(!(C.intros&2)&&!b.released&&!b.hits))&&
      Math.hypot(camera.position.x-b.x,camera.position.z-b.z)<55);
    if(!stage.visible){if(breakCut){breaks.begin({resetId:null});breakCut=null}return}
    if(breakCut&&cut!==breakCut){breaks.begin({resetId:null});breakCut=null}
    extra.visible=true;
    const t=play?cut.t:0;
    // The world clock freezes for the shot. Let the extra continue
    // pacing for a beat, then ease it under the claw.
    const cycle=1.84*(time+t),pace=1-ease(t,.36,.78);
    const walk=Math.sin(cycle)*.81*pace;
    const p=tidal.station.site.point(3.06+walk,3.2),floor=C.geom.groundAt(p.x-O,p.z);
    stage.position.set(p.x-O,floor,p.z);stage.rotation.y=tidal.yaw;
    bot.travel=walk;bot.heading=.55+.99*Math.cos(cycle)*pace;
    if(!play||t<cut.hit){animate(bot,time);return}
    if(breakCut!==cut){
      // Capture the intact authored patrol at impact, in world coordinates.
      // This cinematic extra is not a gameplay enemy or a progression slot.
      animate(bot,time);stage.updateWorldMatrix(true,true);
      breaks??=enemyBreaks(scene,{cinematic:true});breakCut=cut;
      const next=tidal.station.site.point(4.06,3.55),dx=next.x-p.x,dz=next.z-p.z,n=Math.hypot(dx,dz)||1;
      extraDeath.dead=true;extraDeath.defeatedAt=cut.hit;
      extraDeath.defeatBreak={reset:cut,t:cut.hit,x:p.x,y:floor,z:p.z,floor,spun:false,dx:dx/n,dz:dz/n};
      breaks.begin({resetId:cut});
      breaks.observe(extraDeath,{resetId:cut,time:cut.t},camera,extra,parent);
    }
    extra.visible=false;
    const m=extraDeath.defeatBreak;
    breaks.draw({time:cut.t,swipe:{at:2.18-cut.hit,dx:m.dx,dz:m.dz}});
  };
}
