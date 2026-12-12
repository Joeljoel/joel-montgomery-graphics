import {animateRobot} from './animation.js';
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
  const lamp=ball(body,led.clone(),0,.49,-.299,.079,.079,.022);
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
  const dashJets=[];
  for(const side of [-1,1]){
    const jet=rod(body,new T.MeshBasicMaterial({color:0x9dfff6}),side*.17,.22,-.56,.058,1.1,0);
    jet.position.y-=.33;jet.rotation.x=Math.PI/2;dashJets.push(jet);
  }
  return animateRobot({root,pivot,body,head,eyes,limbs,lamp,chassis,dashJets});
}
export function patrol(scene,kind){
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
  ball(torso,kind==='spring'?0x10c282:kind==='flyer'?0xfa4771:0x993ae5,0,.46,0,.484,.415,.44);
  for(const side of [-1,1]){
    const foot=group(root,.22*side,.11,.06),ear=group(torso,side*.2,.75,0);
    feet.push(foot);ears.push(ear);
    ball(foot,0x482765,0,0,0,.187,.11,.21);
    ball(ear,kind==='flyer'?0xffb513:kind==='spring'?0x069364:0xd055fd,0,.07,0,.097,.178,.094);
    for(const joint of [foot,ear])finish(bake(joint).material,'lacquer');

    const trim=ring(torso,0x21e7d9,.157*side,.5,.407,.123,.022);
    trim.scale.y=1.15;
    ball(torso,shell,.157*side,.5,.393,.108,.138,.054);
    ball(torso,boot,.157*side,.5,.435,.055,.09,.031);
    ball(torso,0xffffff,.157*side-.017,.528,.463,.018);
  }
  finish(bake(torso).material,'lacquer');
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
    torso.rotation.set(.085*(1-flat),.14*step,.105*step);
    torso.position.y=kind==='flyer'?0:.062*step*step;
    const stretch=1-.72*flat-.06*Math.cos(phase*2)*(1-flat)+.18*spring;
    torso.scale.set(1+.21*flat-.08*spring,stretch,1+.19*flat-.08*spring);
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
      if(kind==='flyer')foot.position.set(side*.19,.1,-.1);
      foot.position.lerp(recoveryPose.set(side*.22,.081,.04),flat);
      foot.rotation.x=.42*lift*(1-flat);
      ears[i].rotation.z=-side*(.33+.78*flat+.45*spring)+.27*Math.sin(phase-.64)*(1-flat);
    }
  };
}
