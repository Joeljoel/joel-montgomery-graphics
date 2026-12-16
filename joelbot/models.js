import {animateRobot} from './animation.js?v=0.183.0-dev';
import {finish} from './lighting.js';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const sphere=new T.SphereGeometry(1,24,16);
const cube=new T.BoxGeometry();
const materials=new Map();
export function paint(color){
  if(color.isMaterial)return color;
  if(!materials.has(color))materials.set(color,new T.MeshPhongMaterial({color,shininess:48,specular:0x474747}));
  return materials.get(color);
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  parent.add(g);g.position.set(x,y,z);
  return g;
}
export function part(parent,geometry,color,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,paint(color));
  m.position.set(x,y,z);parent.add(m);
  m.castShadow=m.receiveShadow=true;
  return m;
}
export function ball(g,c,x,y,z,w,h=w,d=w){
  const m=part(g,sphere,c,x,y,z);
  m.scale.set(w,h,d);return m;
}
export function box(g,c,x,y,z,w,h,d,r=0){
  const m=part(g,r?new RoundedBoxGeometry(w,h,d,2,r):cube,c,x,y,z);
  if(!r)m.scale.set(w,h,d);
  return m;
}
export function rod(g,c,x,y,z,r,h,r2=r){
  return part(g,new T.CylinderGeometry(r,r2,h,20),c,x,y,z);
}
export function ring(g,c,x,y,z,r,t){
  return part(g,new T.TorusGeometry(r,t,10,36),c,x,y,z);
}
export function tube(g,c,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return part(g,new T.TubeGeometry(path,points.length*5,r,10,false),c);
}
// Bake fixed parts in local space, preserving movable joints as separate groups.
export function bake(g){
  const pieces=[];
  for(const m of [...g.children]){
    if(!m.isMesh||m.material.map||m.material.isMeshBasicMaterial)continue;
    m.updateMatrix();
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    geo.deleteAttribute("uv"); // Solid parts only need positions, normals and vertex colours.
    geo.applyMatrix4(m.matrix);
    const colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    pieces.push(geo);g.remove(m);
  }
  if(!pieces.length)return;
  const result=part(g,mergeGeometries(pieces),new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
  return result;
}

const orange=0xff700b, gold=0xffb526, shell=0xfff2d1, boot=0x172a49, rubber=0x283754;
// A tiny playable-looking diorama projected above the controller.
function pocketGame(root){
  const pad=group(root),screen=group(root);
  pad.name='Controller';screen.name='Hologram';
  box(pad,boot,0,0,0,.41,.11,.21,.046);
  for(const side of [-1,1]){
    ball(pad,side>0?0xff3981:0x37e5ff,.19*side,-.01,.02,.093,.077,.14);
    rod(pad,shell,.115*side,.062,0,.048,.036);
  }
  const panel=new T.MeshBasicMaterial({color:0x0455b3,transparent:true,opacity:.63,depthWrite:false});
  box(screen,panel,0,0,0,1.39,.82,.018,.07);
  const neon=new T.MeshBasicMaterial({color:0x74ffff});
  const sky=new T.MeshBasicMaterial({color:0x21caff});
  const sun=new T.MeshBasicMaterial({color:0xffdc4a});
  for(const side of [-1,1]){
    box(screen,neon,0,side*.409,0,1.4,.021,.025);
    box(screen,neon,side*.691,0,0,.021,.82,.025);
    box(screen,sky,0,side*.355,0,1.34,.008,.03);
  }
  const runner=group(screen),coin=group(screen);
  box(runner,orange,0,.115,0,.196,.14,.1,.05);
  box(runner,boot,0,.12,0,.158,.084,.118,.032);
  ball(runner,orange,0,0,0,.07,.065,.053);
  const feet=[];
  for(const side of [-1,1]){
    box(runner,neon,.034*side,.12,0,.019,.047,.13);
    feet.push(box(runner,shell,side*.04,-.067,0,.07,.049,.065,.019));
  }
  rod(coin,sun,0,0,0,.071,.043).rotation.x=Math.PI/2;
  const blocks=Array.from({length:3},()=>box(screen,neon,0,-.259,0,.38,.067,.06,.018));
  for(const obj of [screen,pad])obj.traverse(m=>{m.castShadow=false;m.receiveShadow=false});
  const beams=[];
  for(const side of [-1,1]){
    const beam=rod(root,sky,0,0,0,.004,1,.009);
    beam.castShadow=false;beams.push(beam);
  }
  return (sit,age,time)=>{
    const show=Math.min(1,Math.max(0,(age-8.5)*3));
    pad.visible=sit>.25;screen.visible=show>0;
    pad.position.set(0,.37+.018*Math.sin(time*15),.39);
    pad.rotation.set(.28,.065*Math.sin(time*7),.07*Math.cos(time*8));
    pad.scale.setScalar(sit);
    screen.position.set(0,1.14+.025*Math.sin(time*4),1.18);
    screen.rotation.x=.12;
    screen.scale.set(show,show*show,show);
    const cycle=(age*1.23)%1;
    for(let i=0;i<2;i++){
      const beam=beams[i],dx=(i?1:-1)*.4;
      beam.visible=screen.visible;
      if(!beam.visible)continue;
      const dy=screen.position.y-.41-pad.position.y;
      beam.position.set(dx/2,pad.position.y+dy/2,.76);
      beam.scale.y=Math.hypot(dx,dy,.74);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,.74).normalize());
    }
    if(!screen.visible)return;
    runner.position.set(-.1,-.13+.258*Math.sin(Math.PI*cycle),0);
    runner.rotation.z=.12*Math.sin(time*13);
    for(let i=0;i<2;i++)feet[i].position.y=-.077+.032*Math.sin(time*19+i*Math.PI);
    coin.position.set(.21-cycle*.62,.14,0);
    coin.visible=cycle<.45;coin.rotation.y=time*5;
    blocks.forEach((b,i)=>{b.position.x=(i-cycle)*.62-.1;b.visible=Math.abs(b.position.x)<.54});
  };
}

export function robot(scene){
  const root=group(scene),pivot=group(root,0,.65,0),body=group(pivot,0,-.65,0);
  const head=group(body,0,1.025,0);
  // A smaller helmet, a tapered waist, longer articulated legs.
  body.scale.set(.735,.9,.75);
  head.scale.set(1,.83,.95);
  pivot.name="Flip";body.name="Chassis";
  root.name='Joelbot';head.name='Helmet';
  // The helmet, face seal, and wraparound glass are nested rounded solids.
  box(head,orange,0,0,0,.91,.793,.795,.335);
  box(head,shell,0,.003,.247,.833,.58,.422,.176);
  const glass=new T.MeshPhongMaterial({color:0x06182d,specular:0x6194af,shininess:24});
  const visor=box(head,glass,0,0,.292,.77,.514,.393,.169);
  finish(glass,'glass');
  const eyes=[];
  const led=new T.MeshBasicMaterial({color:0x67fff0});
  for(const side of [-1,1]){
    eyes.push(box(head,led,side*.148,.012,.491,.078,.218,.041,.02));
    for(const [x,r,c] of [[.438,.157,0xdb4805],[.47,.132,shell],[.496,.084,orange]]){
      rod(head,c,side*x,-.018,0,r,.047).rotation.z=Math.PI/2;
    }
    rod(head,boot,side*.52,-.018,0,.044,.009).rotation.z=Math.PI/2;
    rod(head,0x5affef,side*.526,-.018,0,.025,.008).rotation.z=Math.PI/2;
    // Following the moulded back corners keeps the panel seam flush.
    tube(head,0xc8410a,[[side*.451,-.038,-.07],[side*.407,-.038,-.238],
      [side*.27,-.038,-.365],[side*.135,-.038,-.397]],.009);
    ball(head,gold,side*.205,-.122,-.383,.022);
    ball(head,shell,side*.201,-.118,-.398,.01);

  }
  for(const y of [.016,.094]){
    tube(head,shell,[[-.144,y,-.399],[-.07,y+.025,-.4],[.068,y-.022,-.4],[.144,y,-.399]],.015);
  }
  for(const x of [-.07,0,.07])box(head,0xa23810,x,-.154,-.388,.029,.077,.03,.014);
  head.remove(visor);bake(head);head.add(visor);
  const torso=new T.LatheGeometry([
    [.12,-.23],[.215,-.19],[.25,-.12],[.31,.025],[.324,.112],[.29,.174],[.17,.224]
  ].map(([x,y])=>new T.Vector2(x,y)),32);
  part(body,torso,orange,0,.486,0).scale.z=.875;
  rod(body,boot,0,.704,0,.223,.095);
  rod(body,shell,0,.345,0,.255,.046);
  ball(body,shell,0,.493,.195,.184,.165,.12);
  // Miniature life ring on the chest.
  ring(body,orange,0,.494,.312,.085,.021);
  for(let i=0;i<4;i++){
    part(body,new T.TorusGeometry(.085,.022,6,5,.48),shell,0,.494,.312).rotation.z=i*Math.PI/2-.24;
  }
  ball(body,boot,0,.494,.314,.056,.056,.012);
  ring(body,shell,0,.49,-.272,.121,.032);
  rod(body,boot,0,.49,-.274,.117,.044).rotation.x=Math.PI/2;
  // Recess the middle of the illuminated lens as thrust is spent.
  const lamp=ball(body,led.clone(),0,.49,-.303,.094,.094,.012);
  const iris=part(body,new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:boot}),0,.49,-.316);
  iris.rotation.y=Math.PI;iris.name='Thrust inset';
  const limbs=[];
  for(const side of [-1,1]){
    const arm=group(body,.308*side,.567,0),leg=group(body,.127*side,.443,0);
    const elbow=group(arm,0,-.123,0),knee=group(leg,0,-.153,0),ankle=group(knee,0,-.153,0);
    knee.name=side>0?'LeftKnee':'RightKnee';
    arm.scale.set(.8,1.2,.82);
    ankle.scale.set(.735,.85,.81);
    elbow.name=side>0?'LeftElbow':'RightElbow';
    ankle.name=side>0?'LeftBoot':'RightBoot';
    arm.name=side>0?'LeftArm':'RightArm';
    leg.name=side>0?'LeftLeg':'RightLeg';
    ball(arm,orange,0,0,0,.115);
    rod(arm,boot,0,-.079,0,.078,.133);
    ball(arm,boot,0,-.123,0,.082);
    rod(arm,orange,0,-.183,0,.113,.076);
    rod(arm,0x10bfc3,0,-.211,0,.115,.027);
    ball(arm,shell,0,-.266,.027,.137,.144,.146);
    ball(arm,shell,-side*.083,-.238,.119,.066);
    rod(leg,rubber,0,-.075,0,.063,.158);
    ball(knee,boot,0,0,0,.079);
    rod(knee,rubber,0,-.077,0,.059,.156);
    rod(knee,orange,0,-.113,0,.083,.053);
    bake(knee);
    box(leg,boot,0,-.19,.048,.29,.24,.418,.111);
    box(leg,0x405372,0,-.264,.044,.283,.101,.41,.049);
    rod(leg,orange,0,-.104,0,.136,.086);
    box(leg,shell,0,-.219,-.15,.177,.025,.02,.009);
    box(leg,0x12bfcb,0,-.164,-.15,.075,.04,.022,.01);
    for(const z of [-.055,.045,.145])box(leg,boot,0,-.313,z,.19,.022,.039,.008);
    // Move geometry into its joint's local frame while retaining the rest pose.
    for(const joint of [arm,leg]){
      const end=joint===arm?elbow:ankle;
      for(const m of [...joint.children]){
        if(!m.isMesh||m.position.y>=(joint===arm?-.13:-.09))continue;
        m.position.y+=joint===arm?.123:.12;end.add(m);
      }
      bake(joint);bake(end);
    }
    pivot.add(leg);
    limbs.push({side,arm,leg,elbow,knee,ankle});
  }
  const chassis=bake(body);
  for(const o of body.children)o.position.y-=.33;
  root.traverse(o=>{
    if(o.isMesh&&o.material.vertexColors)finish(o.material,'lacquer');
  });
  visor.name='Glass';lamp.name='Charge';
  return animateRobot({pocket:pocketGame(root),root,pivot,body,head,eyes,limbs,lamp,iris,chassis});
}
export function patrol(scene,kind,starter=false){
  const root=group(scene);root.name="Patrol";
  const torso=group(root);
  const wings=[];
  if(kind==='spring'){
    for(let j=0;j<3;j++)ring(torso,0xffbd17,0,.72+j*.077,0,.26-j*.02,.03).rotation.x=Math.PI/2;
    rod(torso,0x1ed690,0,.953,0,.37,.091);
    ring(torso,shell,0,1,0,.27,.026).rotation.x=Math.PI/2;
    rod(torso,0xffcd29,0,1,0,.135,.027);
  }
  if(kind==='flyer')for(const side of [-1,1]){
    const wing=group(torso,.38*side,.58,0);
    ball(wing,shell,.22*side,0,0,.31,.076,.185);
    ball(wing,0xffdf80,.19*side,-.014,-.135,.24,.063,.136);
    finish(bake(wing).material,'lacquer');wings.push({side,wing});
  }
  const feet=[],ears=[];
  // The patrols wear swimming goggles, with a continuous strap.
  ring(torso,boot,0,.5,0,.451,.04).rotation.x=Math.PI/2;
  box(torso,boot,0,.502,.427,.143,.052,.043,.02);
  // The COMBAT-02 bulwark wears both the helmet's spikes and the armour's shield plates.
  const spiked=kind==='helmet'||kind==='bulwark',shielded=kind==='armour'||kind==='bulwark';
  if(spiked){
    ball(torso,0x243356,0,.77,0,.52,.29,.49);
    rod(torso,gold,0,.755,0,.54,.084);
    for(const x of [-.29,0,.29])rod(torso,shell,x,.995+(x?0:.09),0,0,.27,.106);
  }
  const plates=[];
  const grin=spiked?ball(torso,boot,0,.327,.428,.102,.057,.025):null;
  if(shielded){
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        const shield=group(torso);
        box(shield,0x36497c,0,0,0,.18,.53,.37,.074);
        box(shield,0x47e7ed,side*.092,0,0,.044,.106,.32,.02);
        bake(shield);plates.push({shield,side,end});
      }
    }
    rod(torso,0x162e50,0,.3,0,.49,.14);
    rod(torso,0x65fffc,0,.31,0,.5,.04);
  }
  ball(torso,kind==='spring'?0x10c282:kind==='flyer'?0xfa4771:0x993ae5,0,.46,0,.484,.415,.44);
  for(const side of [-1,1]){
    const foot=group(root,.22*side,.11,.06),ear=group(torso,side*.2,.75,0);
    feet.push(foot);ears.push(ear);
    ball(foot,0x482765,0,0,0,.187,.11,.21);
    if(spiked)ear.visible=false;
    ball(ear,kind==='flyer'?0xffb513:kind==='spring'?0x069364:0xd055fd,0,.07,0,.097,.178,.094);
    for(const joint of [foot,ear])finish(bake(joint).material,'lacquer');

    const trim=ring(torso,0x21e7d9,.157*side,.5,.407,.123,.022);
    trim.scale.y=1.15;
    ball(torso,shell,.157*side,.5,.393,.108,.138,.054);
    ball(torso,boot,.157*side,.5,.435,.055,.09,.031);
    ball(torso,0xffffff,.157*side-.017,.528,.463,.018);
  }
  finish(bake(torso).material,'lacquer');
  const warning=starter?group(root):null;
  if(warning){
    const gold=new T.MeshBasicMaterial({color:0xffba16});
    ring(warning,gold,0,.045,0,.72,.044).rotation.x=Math.PI/2;
    const hot=new T.MeshBasicMaterial({color:0xff4319});
    part(warning,new T.CylinderGeometry(.109,.065,.44,8),hot,0,1.77,0);
    ball(warning,gold,0,1.36,0,.096);
    warning.traverse(m=>{m.castShadow=false});
  }
  let recovery=-1,stunned=false,generation=null;
  const anchors=feet.map(()=>new T.Vector3());
  const recoveryPose=new T.Vector3();
  const planted=[false,false];
  return (e,t)=>{
    const death=e.dead?Math.min(1,(t-e.defeatedAt)/.4):0;
    root.visible=death<1;
    if(!root.visible)return;
    const reset=generation!==e.generation;
    if(reset){
      generation=e.generation;planted.fill(false);recovery=-1;stunned=false;
    }
    if(stunned&&!e.stun)recovery=t;
    stunned=e.stun>0;
    const spring=Math.max(0,1-(t-recovery)/.34)*Math.sin((t-recovery)*22);
    const flat=Math.min(1,e.stun*8);
    const phase=e.travel/.94*2*Math.PI;
    const step=Math.sin(phase)*(1-flat);
    const fling=death&&(e.launchX||e.launchZ)?1:0;
    const travel=fling*3.6*death*(2-death);
    root.position.set(e.x+(e.launchX||0)*travel,e.y+Math.sin(death*Math.PI)*(.82+fling),
      e.z+(e.launchZ||0)*travel);
    root.scale.setScalar(1-death*death);
    for(const {side,wing} of wings)wing.rotation.z=side*Math.sin(t*23)*.78;
    root.rotation.set(fling*death*10,e.heading+death*8,fling*death*4);
    if(e.entering){
      const u=(e.entrance.age-e.delay)/e.duration;
      root.rotation.x=-Math.PI*2*u;
    }
    torso.rotation.set(.085*(1-flat),.14*step,.105*step);
    torso.position.y=kind==='flyer'?0:.062*step*step;
    const stretch=1-.72*flat-.06*Math.cos(phase*2)*(1-flat)+.18*spring;
    torso.scale.set(1+.21*flat-.08*spring,stretch,1+.19*flat-.08*spring);
    const brace=Math.min(1,(e.brace||0)*5,Math.max(0,(.84-e.brace)*10)||0);
    for(const {shield,side,end} of plates){
      const a=.32+.54*brace;
      shield.position.set(side*.51*Math.cos(a),.44-.04*brace,end*.51*Math.sin(a));
      shield.rotation.y=-side*end*a*brace;
      shield.scale.set(1,1+.36*brace,1+1.22*brace);
    }
    if(grin){
      const ha=e.laugh?Math.sin(e.laugh*26):0;
      grin.scale.y=e.laugh?.075+.035*ha:.016;
      torso.rotation.x-=e.laugh?.26+.18*ha:0;
      torso.rotation.z+=ha*.15;torso.position.y+=Math.abs(ha)*.1;
    }
    if(e.brace)torso.scale.y*=1-.24*brace;
    if(warning){
      warning.visible=e.alert>0&&!e.dead;
      if(warning.visible){
        const charge=Math.sin(Math.PI*(1-e.alert/.76));
        warning.scale.setScalar(1+.14*charge);
        torso.position.y+=.15*Math.sin(Math.min(1,(.76-e.alert)/.28)*Math.PI);
        torso.rotation.x-=.38*charge;
        torso.scale.y*=1-.23*charge;
      }
    }else if(e.alert)torso.position.y+=.19*Math.sin(e.alert*Math.PI/.32);
    const c=Math.cos(e.heading),s=Math.sin(e.heading);
    for(let i=0;i<2;i++){
      const side=i*2-1,foot=feet[i],a=anchors[i];
      const f=(e.travel/.94+.5*i)%1;
      const swing=Math.max(0,(f-.5)*2);
      const lift=Math.sin(swing*Math.PI);
      if(f<.5){
        if(!planted[i]){
          const z=.235-.94*f;
          a.set(e.x+c*side*.204+s*z,0,e.z-s*side*.204+c*z);
        }
        planted[i]=true;
        foot.position.set((a.x-e.x)*c-(a.z-e.z)*s,.11,(a.x-e.x)*s+(a.z-e.z)*c);
      }else{
        // Keep the toe on the last foothold as it lifts around a bend.
        if(reset){
          a.set(e.x+c*side*.204-s*.235,0,e.z-s*side*.204-c*.235);
        }
        planted[i]=false;
        const u=swing*swing*(3-2*swing);
        const dx=a.x-e.x,dz=a.z-e.z;
        const localX=dx*c-dz*s,localZ=dx*s+dz*c;
        foot.position.set(localX+(side*.204-localX)*u,.11+.136*lift,
          localZ+(.235+.47*(1-swing)-localZ)*u);
      }
      if(kind==='flyer'||e.entering)foot.position.set(side*.19,.1,-.1);
      foot.position.lerp(recoveryPose.set(side*.22,.081,.04),flat);
      foot.rotation.x=.42*lift*(1-flat);
      ears[i].rotation.z=-side*(.33+.78*flat+.45*spring)+.27*Math.sin(phase-.64)*(1-flat);
    }
  };
}
