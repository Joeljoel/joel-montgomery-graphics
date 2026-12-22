import {backupFinish,coat,finishBatch} from './enemy-finishes.js?v=0.386.0-dev';
// COMBAT-TEST 01 view: the neutral little thrower bot (scoop arm, tracked base), its telegraph and the cartoon star ball.
// Reads state from thrower.js only (enemy fields state/stateT/aimX/aimZ and the projectile list); it owns no game logic.
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ball,ring} from './models.js?v=0.386.0-dev';

import {parkAsset} from './park-assets.js?v=0.261.0-dev';
import {bombBlasts} from './bomb-blast.js?v=0.634.0-dev';
import {glbFace,pixelVisor} from './enemy-face.js?v=0.323.0-dev';

// Local +Z faces the target. The authored bind rotations lower the scoop to idle.
// At release the three pivots put its socket at station.scoop() in the .78 root.
function rigThrower(model,root,ticks){
  const nodes={};
  model.traverse(o=>{
    nodes[o.userData.name||o.name]=o;
    if(o.isMesh){
      o.castShadow=true;
      if(o.material.name==='Smoked optics')o.material=o.material.clone();
    }
  });
  const joint=name=>{
    if(!nodes[name])throw Error('Missing Thrower pivot '+name);
    return nodes[name];
  };
  const shoulder=joint('Throw shoulder'),elbow=joint('Throw elbow'),cup=joint('Scoop pitch'),
    star=joint('Star ball release'),head=joint('Head yaw'),lean=joint('Suspension'),
    utility=joint('Utility shoulder'),left=joint('Track.L'),right=joint('Track.R');
  const paint=finishBatch();
  model.traverse(o=>{
    if(o.isMesh&&o.material.name==='Enamel'&&!star.getObjectById(o.id))coat(o,paint);
  });
  // Same shared fixed-pixel visor as the other regular enemies.
  glbFace(head,'thrower');
  root.add(model);
  cup.add(ticks);ticks.position.copy(star.position);ticks.scale.setScalar(1.12);
  let previous=null;
  return (e,t,flat,ballShown,glow)=>{
    const u=e.stateT,aim=e.state==='aim',lob=e.state==='lob',back=e.state==='recover';
    const lift=aim?smooth(clamp(u/.55)):lob?1:back?1-smooth(clamp(u/.64)):0;
    const cast=lob?smooth(clamp(u/.126)):back?lift:0;
    const follow=lob?smooth(clamp((u-.126)/.154)):back?lift:0;
    shoulder.rotation.set(-.18*lift+.588*cast+.76*follow,0,-.58*(1-lift)+.402*cast);
    elbow.rotation.z=-.17*(1-lift)+1.52*cast-.69*follow;
    cup.rotation.z=.75*(1-lift)-.65*cast-.54*follow;
    star.visible=ballShown;star.scale.setScalar((1+.04*glow)*(1-.26*cast));
    lean.scale.y=1-.55*flat-.05*(lift-cast);
    lean.rotation.x=.13*follow;
    head.rotation.set(-.12*lift+.07*follow,.08*Math.sin(t*2)*(1-lift),0);
    utility.rotation.x=-.08*Math.sin(t*3)-.32*lift;
    // This sentry turns in place. Opposing track loading only while pivoting.
    const turn=previous===null||previous.g!==e.generation?0:
      clamp(Math.sin(e.heading-previous.yaw)/Math.max(.008,t-previous.t),-4,4);
    previous={g:e.generation,yaw:e.heading,t};
    left.rotation.x=.009*turn;right.rotation.x=-left.rotation.x;
  };
}

const cream=0xf1e3c6,purple=0x5c2a4a,yellow=0xf6c21a,tread=0x3a2d3d,dark=0x1b1626,orange=0xf08a24;
const smooth=u=>u*u*(3-2*u),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

function starShape(r=1,ri=.45){
  const s=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,k=i%2?ri:1;const x=Math.cos(a)*r*k,y=Math.sin(a)*r*k;i?s.lineTo(x,y):s.moveTo(x,y)}
  s.closePath();return s;
}
const starGeo=new T.ShapeGeometry(starShape());

// The cartoon ball: purple sphere with four yellow stars so it reads from any side and while spinning.
function starBall(parent,r=.26){
  const g=group(parent);
  ball(g,purple,0,0,0,r,r,r);   // ball() sizes are radii
  const mat=new T.MeshBasicMaterial({color:0xffd23a,side:T.DoubleSide});
  for(const [x,y,z,ry] of [[0,0,r,0],[0,0,-r,Math.PI],[r,0,0,Math.PI/2],[-r,0,0,-Math.PI/2]]){
    const m=new T.Mesh(starGeo,mat);m.position.set(x*1.03,y,z*1.03);m.rotation.y=ry;m.scale.setScalar(r*.62);g.add(m);m.castShadow=false;
  }
  return g;
}

// The same unskinned mesh buffers serve every station. Per-instance clones
// own their transforms, animated visor and coating.
let pending,template;
function warmThrower(){
  pending??=parkAsset('Thrower',model=>{
    const pivots=new Set();
    model.traverse(o=>pivots.add(o.userData.name||o.name));
    if(['Throw shoulder','Throw elbow','Scoop pitch','Star ball release','Head yaw',
        'Suspension','Utility shoulder','Track.L','Track.R'].every(k=>pivots.has(k)))template=model;
  });
}
function standby(root,ticks,touched){
  const body=group(root);
  // Tracked base: two treads with yellow hubs, and a hazard plate on the front.
  for(const s of [-1,1]){
    box(body,tread,s*.46,.2,0,.34,.4,1.02,.12);
    for(const z of [-.34,.34])rod(body,yellow,s*.65,.2,z,.15,.1).rotation.z=Math.PI/2;
  }
  // Tread cues: lighter cleats across each tread, a purple fender over it and a rear hub, so the base reads as tracks.
  for(const s of [-1,1]){
    for(let i=0;i<7;i++)box(body,0x7a6a80,s*.46,.2,-.42+i*.14,.37,.42,.05);
    box(body,purple,s*.46,.43,0,.4,.05,.9,.02);
    rod(body,yellow,s*.65,.2,0,.09,.12).rotation.z=Math.PI/2;
  }
  box(body,yellow,0,.3,.52,.74,.22,.12,.04);
  for(const x of [-.24,0,.24])box(body,dark,x,.3,.585,.08,.2,.03).rotation.z=.5;
  box(body,purple,0,.46,0,.78,.12,.78,.05);
  // Chassis, belt and head: no costume, plain glowing visor.
  const lean=group(body,0,.5,0);
  box(lean,cream,0,.46,0,.86,.7,.74,.2);
  box(lean,purple,0,.18,0,.9,.12,.78,.04);
  rod(lean,purple,0,.84,0,.2,.14);rod(lean,yellow,0,.77,0,.24,.05);     // neck pivot and collar
  const head=group(lean,0,.8,.02);
  ball(head,cream,0,.26,0,.37,.29,.31);
  // Procedural fallback: the same pixel visor, squinting (whole rows) when sleepy.
  const visorBox=box(head,dark,0,.28,.3,.54,.28,.2,.08);
  visorBox.material=new T.MeshStandardMaterial();
  const eyes=pixelVisor(visorBox.material,{family:'thrower',x:0,y:0,eyeX:.13,eyeY:.01,color:0xfff2b0});
  rod(head,purple,0,.55,0,.04,.14);ball(head,yellow,0,.64,0,.05);
  // Idle arm stub on the left.
  const lArm=group(lean,-.5,.7,0);
  rod(lArm,purple,0,-.16,0,.09,.4);ball(lArm,yellow,0,-.4,0,.11);
  // Scoop arm on the right: shoulder > upper arm > elbow > forearm > yellow scoop.
  const shoulder=group(lean,.52,.72,0);
  ball(shoulder,yellow,0,0,0,.14);
  rod(shoulder,purple,0,.3,0,.1,.6);
  const elbow=group(shoulder,0,.6,0);
  ball(elbow,yellow,0,0,0,.11);
  rod(elbow,purple,0,.25,0,.09,.5);
  const wrist=group(elbow,0,.52,0);
  // Open curved palm: a deep yellow bowl with a dark lining and a bright rim, opening along the forearm so the ball shows.
  const cupMat=new T.MeshPhongMaterial({color:yellow,shininess:40,side:T.DoubleSide});
  const palm=group(wrist,0,.05,0);
  const cup=new T.Mesh(new T.SphereGeometry(.3,18,12,0,Math.PI*2,0,Math.PI*.62),cupMat);
  cup.rotation.x=Math.PI;cup.castShadow=true;palm.add(cup);
  const lining=new T.Mesh(new T.SphereGeometry(.255,16,10,0,Math.PI*2,0,Math.PI*.6),new T.MeshPhongMaterial({color:0x7a3d2e,side:T.DoubleSide}));
  lining.rotation.x=Math.PI;lining.position.y=.02;palm.add(lining);
  const rim=ring(palm,0xffe27a,0,.155,0,.23,.036);rim.rotation.x=Math.PI/2;
  rod(wrist,0xc99a10,0,-.04,0,.08,.16);
  backupFinish(body);
  const held=starBall(wrist,.2);held.position.set(0,.17,0);
  wrist.add(ticks);ticks.position.set(0,.22,0);
  const geo=new Set(),paint=new Set();
  body.traverse(m=>{
    if(!m.isMesh||m.parent===ticks)return;
    m.onBeforeRender=touched;
    // Unit boxes, unit balls, shared star faces and cached paints are borrowed.
    if(m===cup||m===lining||m.geometry.type==='CylinderGeometry'||m.geometry.type==='TorusGeometry'||(m.geometry.isBufferGeometry&&m.geometry instanceof T.BoxGeometry&&m.geometry.constructor!==T.BoxGeometry))geo.add(m.geometry);
    if(!m.material.isMeshPhongMaterial||m===cup||m===lining)paint.add(m.material);
  });
  return {
    release(){
      body.removeFromParent();
      for(const g of geo)g.dispose();
      for(const m of paint)m.dispose();
    },
    pose(t,a1,a2,sz,tilt,squash,flat,ballShown,glow,sleepy){
      lean.rotation.x=tilt;lean.scale.set(1+squash*.6+.2*flat,1-squash-.55*flat,1+squash*.6+.2*flat);
      shoulder.rotation.x=a1;shoulder.rotation.z=sz;elbow.rotation.x=a2;wrist.rotation.x=0;
      lArm.rotation.x=-.3*Math.sin(t*3)*.2;
      held.visible=ballShown;held.rotation.y=t*3;held.scale.setScalar(1+.12*glow);
      const eyeOn=sleepy>.5?.25:1;
      eyes.faceOpen.value=eyeOn;
    }
  };
}
export function throwerPatrol(scene){
  const root=group(scene);root.name='Thrower';root.visible=false;
  // Tick marks that flicker around the loaded scoop (the telegraph's "about to throw" cue).
  const ticks=group(root,0,.22,0),tickMat=new T.MeshBasicMaterial({color:0xffd23a});
  for(let i=0;i<3;i++){const a=-.3+i*.5;const m=box(ticks,tickMat,Math.sin(a)*.72,Math.cos(a)*.72,0,.05,.2,.05);m.rotation.z=-a;m.material=tickMat;m.castShadow=false}
  // Sleepy "z" for idle/recover.
  const zz=group(root,.15,2.55,0);
  for(let i=0;i<2;i++){const m=new T.Mesh(starGeo,new T.MeshBasicMaterial({color:0xfff2b0,side:T.DoubleSide,transparent:true}));m.scale.setScalar(.12+i*.05);m.position.set(i*.22,i*.28,0);zz.add(m)}
  root.traverse(m=>{if(m.isMesh&&m.material===tickMat)m.castShadow=false});
  let backup,animateModel,drawn=false,generation;
  warmThrower();
  function mount(){
    animateModel=rigThrower(template.clone(),root,ticks);
    backup?.release();backup=null;
  }
  if(template)mount();
  else pending.then(()=>{if(template&&!backup&&!animateModel)mount()});
  return (e,t)=>{
    const death=e.dead?Math.min(1,(t-e.defeatedAt)/.4):0;
    root.visible=!!(e.station&&(e.dead?death<1&&e.defeatedAt>0:true));
    if(!root.visible)return;
    if(!animateModel){
      if(template&&(!drawn||generation!==e.generation)&&!e.dead)mount();
      else backup??=standby(root,ticks,()=>{drawn=true});
      generation=e.generation;drawn=false;
    }
    const fling=death&&(e.launchX||e.launchZ)?1:0,travel=fling*3.6*death*(2-death);
    root.position.set(e.x+(e.launchX||0)*travel,e.y+Math.sin(death*Math.PI)*(.82+fling),e.z+(e.launchZ||0)*travel);
    root.scale.setScalar(.78*(1-death*death));
    root.rotation.set(fling*death*10,e.heading+death*8,fling*death*4);
    const st=e.state,u=e.stateT;
    let a1=.5,a2=.5,sz=-.12,tilt=0,glow=0,ballShown=false,sleepy=0,squash=0;
    if(st==='idle'){a1=.35+.04*Math.sin(t*2.2);a2=.4;sleepy=1;tilt=.03*Math.sin(t*2.2)}
    else if(st==='aim'){
      // Arm lifts out to the side with the forearm cocked forward: the open palm faces the target holding the glowing ball.
      const k=smooth(clamp(u/.55));
      a1=.35-.55*k;a2=.4+.85*k;sz=-.12-.33*k;tilt=-.15*k;squash=.06*k;ballShown=true;
      glow=.5+.5*Math.sin(u*28)*clamp(u/.35);
      a1+=.03*Math.sin(u*40)*k;
    }else if(st==='lob'){
      const k=smooth(clamp(u/.28));
      a1=-.2+1.9*k;a2=.9-.75*k;sz=-.45+.35*k;tilt=-.15+.4*k;ballShown=!e.released;glow=.3;
    }else if(st==='recover'){
      const k=smooth(clamp(u/.5));
      a1=1.7+(.8-1.7)*k;a2=.15+(.5-.15)*k;sz=-.1-.02*k;tilt=.25*(1-k);sleepy=clamp((u-.5)/.5)*.6;squash=-.04*(1-k);
    }
    // Stomp squash / stun wobble and contact flash reuse the existing enemy fields.
    const flat=Math.min(1,(e.stun||0)*8);
    backup?.pose(t,a1,a2,sz,tilt,squash,flat,ballShown,glow,sleepy);
    ticks.visible=ballShown&&glow>.55;
    animateModel?.(e,t,flat,ballShown,glow);
    zz.visible=sleepy>0;zz.position.y=2.45+.15*Math.sin(t*2);zz.children.forEach((m,i)=>{m.material.opacity=sleepy*(.6+.4*Math.sin(t*3+i))});
  };
}

// Floor reticle (the telegraph), flying star balls with ground shadows, and the landing splat.
export function throwerEffects(scene,station){
  if(!station)return ()=>{};
  const reticle=group(scene);
  const ringMat=new T.MeshBasicMaterial({color:0xff8a1a,transparent:true,opacity:.85,depthWrite:false});
  const outer=ring(reticle,ringMat,0,0,0,1,.07);outer.rotation.x=-Math.PI/2;
  const inner=ring(reticle,ringMat,0,0,0,.55,.05);inner.rotation.x=-Math.PI/2;
  const fillMat=new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.22,depthWrite:false});
  const fill=part(reticle,new T.CircleGeometry(1,28),fillMat,0,0,0);fill.rotation.x=-Math.PI/2;
  reticle.traverse(m=>{m.castShadow=false});reticle.visible=false;
  const pool=Array.from({length:4},()=>{
    const g=group(scene);const b=starBall(g,.27);
    const shadow=part(g,new T.CircleGeometry(.4,16),new T.MeshBasicMaterial({color:0x2a1a30,transparent:true,opacity:.3,depthWrite:false}),0,0,0);
    shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;
    const bits=Array.from({length:6},()=>{const m=new T.Mesh(starGeo,new T.MeshBasicMaterial({color:0xffd23a,side:T.DoubleSide,transparent:true}));m.scale.setScalar(.16);m.castShadow=false;g.add(m);return m});
    const puff=ring(g,new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.7,depthWrite:false}),0,.05,0,.3,.05);puff.rotation.x=-Math.PI/2;puff.castShadow=false;
    g.visible=false;return {g,b,shadow,bits,puff};
  });
  const blasts=bombBlasts(scene,4,.46);
  return t=>{
    blasts(t,station.blasts);
    const e=station.enemy,pad=station.pad;
    const aiming=station.active&&!e.dead&&e.state==='aim';
    reticle.visible=aiming;
    if(aiming){
      const k=clamp(e.stateT/station.t.WINDUP);
      reticle.position.set(e.aimX,pad.h+.04,e.aimZ);
      outer.scale.setScalar(1.15-.15*k*k);inner.scale.setScalar(.6+.4*Math.sin(t*14)*.08+.1*k);
      ringMat.opacity=.55+.4*Math.abs(Math.sin(t*(7+10*k)));fillMat.opacity=.12+.28*k;
      fill.scale.setScalar(1.1-.1*k);
    }
    pool.forEach((p,i)=>{
      const b=station.active?station.projectiles[i]:null;
      p.g.visible=!!b;if(!b)return;
      const splat=b.state==='splat';
      p.b.visible=!splat;
      p.g.position.set(0,0,0);
      p.b.position.set(b.x,b.y,b.z);p.b.rotation.set(b.spin*.6,b.spin,0);
      const fall=clamp(1-(b.y-pad.h)/6);
      p.shadow.position.set(b.x,pad.h+.05,b.z);
      p.shadow.scale.setScalar(splat?0:.7+.6*fall);p.shadow.material.opacity=.14+.22*fall;
      // The star pop is a Spin's harmless knock-out. Real detonations draw from station.blasts.
      const pop=splat&&b.popped;
      p.puff.visible=pop;p.bits.forEach(m=>m.visible=pop);
      if(pop){
        const u=clamp(b.splatT/station.t.SPLAT);
        p.puff.position.set(b.x,b.y,b.z);p.puff.scale.setScalar(1+3.2*u);p.puff.material.opacity=.7*(1-u);
        p.bits.forEach((m,j)=>{
          const a=j/6*Math.PI*2+.4,r=.25+1.1*u;
          m.position.set(b.x+Math.cos(a)*r,b.y+1.1*u*(1-u)*2.4,b.z+Math.sin(a)*r);
          m.rotation.set(0,a,u*6);m.material.opacity=1-u*u;
        });
      }
    });
  };
}
