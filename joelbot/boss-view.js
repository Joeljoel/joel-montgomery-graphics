import {backupFinish} from './enemy-finishes.js?v=0.386.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';
import {loadCarrier} from './canopy-boss-art.js?v=0.535.0-dev';
import {carrierSteps} from './carrier-steps.js?v=0.464.0-dev';
import {wreckFx} from './canopy-boss-wreck.js?v=0.558.0-dev';
// COMBAT-TEST 02 view: Canopy boss (one shared silhouette, three related variants), its damage stages, hit pips and bombs.
// Reads state from boss.js only; owns no game logic. Local +z faces the player. ball() sizes are radii.
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ball,ring} from './models.js?v=0.386.0-dev';

const smooth=u=>u*u*(3-2*u),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const dark=0x1b1626,purple=0x5c2a4a,yellow=0xf6c21a,cream=0xf1e3c6,copper=0xb8683c;
const VARIANTS={
  timber:{name:'Timber',shell:0x9a6a3a,shell2:0x7a4f2a,trim:0xe3c991,accent:0x4a9a3a,scoop:0xb8843f,lining:0x6e4a28,emblem:'fern',moss:true,wave:false},
  tidal:{name:'Tidal',shell:0x2aa7a6,shell2:0x1c7f88,trim:0xf2e8cb,accent:0x2d86c4,scoop:0x2aa7a6,lining:0x14566c,emblem:'drop',moss:false,wave:true},
  stone:{name:'Stone',shell:0x7f838c,shell2:0x636770,trim:0xc98860,accent:0x5aa047,scoop:0x80848d,lining:0x4c4f57,emblem:'clover',moss:true,wave:false}
};
function starShape(r=1,ri=.45){
  const s=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,k=i%2?ri:1,x=Math.cos(a)*r*k,y=Math.sin(a)*r*k;i?s.lineTo(x,y):s.moveTo(x,y)}
  s.closePath();return s;
}
const starGeo=new T.ShapeGeometry(starShape());
function starBall(parent,r=.5,col=purple){
  const g=group(parent);ball(g,col,0,0,0,r,r,r);
  const mat=new T.MeshBasicMaterial({color:0xffd23a,side:T.DoubleSide});
  for(const [x,y,z,ry] of [[0,0,r,0],[0,0,-r,Math.PI],[r,0,0,Math.PI/2],[-r,0,0,-Math.PI/2]]){
    const m=new T.Mesh(starGeo,mat);m.position.set(x*1.03,y,z*1.03);m.rotation.y=ry;m.scale.setScalar(r*.62);g.add(m);m.castShadow=false;
  }
  return g;
}
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,200,90,1)');gr.addColorStop(.4,'rgba(255,120,40,.45)');gr.addColorStop(1,'rgba(255,80,20,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();

function buildBoss(scene,v){
  const root=group(scene);root.name='Canopy boss '+v.name;
  const body=group(root);
  const legs=[];
  for(const [x,z] of [[-1.9,-1.1],[1.9,-1.1],[-1.9,1.2],[1.9,1.2]]){
    const leg=group(body,x,0,z);
    box(leg,v.shell2,0,.55,0,.95,1.0,1.0,.2);box(leg,yellow,0,.12,.1,1.15,.26,1.25,.1);legs.push(leg);
  }
  const hull=group(body,0,0,0);
  box(hull,v.shell,0,1.55,0,5.0,1.4,4.0,.35);
  box(hull,v.trim,0,2.25,0,5.1,.2,4.1,.08);
  box(hull,v.shell2,0,1.0,0,5.1,.34,4.1,.1);
  const dome=group(hull,0,2.2,0);
  ball(dome,v.shell,0,.55,0,2.35,1.45,1.95);
  for(const s of [-1,1])box(dome,v.shell2,s*1.9,.75,.1,.35,.9,1.5,.1);   // shoulder plates
  // Head: visor dome on top of the shell.
  const head=group(dome,0,1.55,.1);
  ball(head,cream,0,.1,0,1.05,.82,.95);
  const glass=box(head,dark,0,.39,.8,1.35,.62,.45,.16);
  glass.name='Boss backup visor';
  const display=bossFace(glass,'carrierBackup',.02,.32);
  rod(head,v.trim,0,.9,0,.06,.3);ball(head,yellow,0,1.08,0,.09);
  // Carrier bay: arch frame, warm strips, recessed dark opening and a ramp (kept visible in every pose).
  const bay=group(hull,0,0,0);
  box(bay,dark,0,1.45,1.95,2.0,1.6,.2);
  box(bay,v.trim,0,2.38,2.05,2.6,.32,.5,.08);
  for(const s of [-1,1])box(bay,v.trim,s*1.2,1.6,2.05,.3,1.7,.5,.08);
  const stripMat=new T.MeshBasicMaterial({color:0xffe6a0});
  for(const s of [-1,1]){const m=box(bay,stripMat,s*.55,2.1,2.12,.6,.1,.12);m.material=stripMat;m.castShadow=false}
  // Gate hinged at the bay sill: upright (shut) between waves, down as a ramp while a wave rolls out.
  const gate=group(bay,0,.55,2.1);
  box(gate,v.shell2,0,0,.65,1.9,.14,1.3,.05);
  for(const s of [-1,1])box(gate,yellow,s*.98,.02,.65,.1,.16,1.3);
  // Scoop arm (left): shoulder > upper arm > elbow > forearm > wide open palm bowl.
  const shoulder=group(body,-2.45,3.0,.2);
  ball(shoulder,yellow,0,0,0,.42);
  rod(shoulder,v.shell2,0,.7,0,.27,1.4);
  const elbow=group(shoulder,0,1.4,0);
  ball(elbow,yellow,0,0,0,.33);
  rod(elbow,v.shell2,0,.55,0,.24,1.1);
  const wrist=group(elbow,0,1.15,0);
  const cupMat=new T.MeshPhongMaterial({color:v.scoop,shininess:30,side:T.DoubleSide});
  const palm=group(wrist,0,.05,0);
  const cup=new T.Mesh(new T.SphereGeometry(1.0,22,14,0,Math.PI*2,0,Math.PI*.62),cupMat);cup.rotation.x=Math.PI;cup.castShadow=true;palm.add(cup);
  const lining=new T.Mesh(new T.SphereGeometry(.86,18,12,0,Math.PI*2,0,Math.PI*.6),new T.MeshPhongMaterial({color:v.lining,side:T.DoubleSide}));
  lining.rotation.x=Math.PI;lining.position.y=.05;palm.add(lining);
  const rim=ring(palm,v.trim,0,.53,0,.78,.1);rim.rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;box(palm,yellow,Math.cos(a)*.82,.4,Math.sin(a)*.82,.16,.34,.16)}   // bands
  const held=starBall(wrist,.5);held.position.set(0,.52,0);
  const glow=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  glow.scale.set(2.6,2.6,1);glow.position.set(0,.55,0);wrist.add(glow);
  // Claw arm (right): hangs low at the side.
  const claw=group(body,2.5,2.5,.3);
  ball(claw,yellow,0,0,0,.4);rod(claw,v.shell2,.15,-.8,.2,.26,1.6).rotation.z=.15;
  const hand=group(claw,.3,-1.6,.5);
  ball(hand,v.shell2,0,0,0,.4);
  for(const s of [-1,1]){const g=new T.Mesh(new T.TorusGeometry(.62,.17,8,16,Math.PI*1.1),new T.MeshPhongMaterial({color:v.trim}));g.rotation.set(0,0,s>0?Math.PI*.1:Math.PI*.9);g.position.set(s*.35,-.5,0);hand.add(g)}
  // Damage stages.
  const crack=new T.MeshBasicMaterial({color:0x2a1a14});
  const cracks1=group(hull),cracks2=group(hull);
  for(const [g,list] of [[cracks1,[[-1.2,3.05,1.62,.5],[.9,2.7,1.7,-.4],[-.4,3.5,1.1,.2]]],[cracks2,[[1.5,2.95,1.3,.7],[-1.7,2.6,1.2,-.6],[.4,3.8,.7,-.3],[-.9,2.2,1.85,.9]]]])
    for(const [x,y,z,r] of list){const m=box(g,crack,x,y,z,.15,1.1,.06);m.material=crack;m.rotation.z=r;m.castShadow=false;const b=box(g,crack,x+.2,y-.5,z,.12,.7,.06);b.material=crack;b.rotation.z=-r;b.castShadow=false;const sc=ball(g,0x3a2820,x,y-.1,z-.02,.55,.45,.04);sc.castShadow=false}
  cracks1.visible=cracks2.visible=false;
  const hanging=box(hull,v.shell2,-2.55,1.7,.7,.2,1.1,1.5,.05);hanging.visible=false;   // plate knocked loose after hit one
  const hole=box(hull,dark,2.52,2.4,.4,.12,1.0,1.3);hole.visible=false;                  // missing plate after hit two
  const fx=group(root);
  const puff=(col,op)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffTex,color:col,transparent:true,opacity:op,depthWrite:false}));fx.add(s);return s};
  const steam=Array.from({length:4},()=>puff(0xffffff,.55)),smoke=Array.from({length:5},()=>puff(0x2a2a2e,.6));
  const sparks=Array.from({length:4},()=>{const m=new T.Mesh(starGeo,new T.MeshBasicMaterial({color:0xffe14a,side:T.DoubleSide,transparent:true}));m.scale.setScalar(.22);fx.add(m);return m});
  const flash=new T.Sprite(new T.SpriteMaterial({map:puffTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));flash.scale.set(7,6,1);flash.position.set(0,2.6,1.2);root.add(flash);
  // Hit pips above the head.
  const pips=group(root,0,5.3,0),pipOn=[],pipOff=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*.9,on=ball(pips,0xff7a30,x,0,0,.3);const g=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));g.scale.set(1.2,1.2,1);g.position.set(x,0,0);pips.add(g);
    const off=ring(pips,0x6a5a70,x,0,0,.34,.06);pipOn.push({on,g});pipOff.push(off);
  }
  backupFinish(body,v);
  root.traverse(m=>{if(m.isSprite||m.material===crack||m.material===stripMat)m.castShadow=false});
  return {root,body,hull,head,display,shoulder,elbow,wrist,held,glow,claw,hand,legs,cracks1,cracks2,hanging,hole,steam,smoke,sparks,flash,pips,pipOn,pipOff,dome,gate};
}

export function bossEffects(scene,station,contact=()=>{}){
  if(!station)return ()=>{};
  const models={};
  for(const k of station.site?[station.variant]:Object.keys(VARIANTS)){models[k]=buildBoss(scene,VARIANTS[k]);models[k].root.visible=false}
  // Telegraph reticle: blast radius outline plus a filling disc.
  const ret=group(scene),R=station.t.BLAST_R;
  const retMat=new T.MeshBasicMaterial({color:0xff5a2a,transparent:true,opacity:.85,depthWrite:false});
  const retOuter=ring(ret,retMat,0,0,0,R,.09);retOuter.rotation.x=-Math.PI/2;
  const retFillMat=new T.MeshBasicMaterial({color:0xff8a3a,transparent:true,opacity:.2,depthWrite:false});
  const retFill=part(ret,new T.CircleGeometry(R,32),retFillMat,0,0,0);retFill.rotation.x=-Math.PI/2;
  // Keep the contact boundary fixed. Only brightness pulses.
  function impactRing(parent){
    const m=ring(parent,new T.MeshBasicMaterial({color:0x6af0ff,transparent:true,opacity:.9,depthWrite:false}),0,.03,0,station.t.IMPACT_R,.06);
    m.rotation.x=-Math.PI/2;return m;
  }
  impactRing(ret);
  ret.traverse(m=>{m.castShadow=false});ret.visible=false;
  // Claw-sweep telegraph: the swept sector on the floor (fills through the windup, flashes on the strike).
  const T0=station.t,sweepG=group(scene);
  const sweepMat=new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const sweepEdge=new T.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const sector=part(sweepG,new T.RingGeometry(2.4,T0.SWEEP_R,40,1,-Math.PI/2-T0.SWEEP_ARC,2*T0.SWEEP_ARC),sweepMat,0,0,0);sector.rotation.x=-Math.PI/2;
  const rim2=part(sweepG,new T.RingGeometry(T0.SWEEP_R-.12,T0.SWEEP_R,40,1,-Math.PI/2-T0.SWEEP_ARC,2*T0.SWEEP_ARC),sweepEdge,0,.01,0);rim2.rotation.x=-Math.PI/2;
  sweepG.traverse(m=>{m.castShadow=false});sweepG.visible=false;
  const pool=Array.from({length:3},()=>{
    const g=group(scene);
    const b=starBall(g,station.t.BOMB_R);
    const fuse=ball(b,0xffb347,0,station.t.BOMB_R+.12,0,.1);
    const hot=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));hot.scale.set(2.2,2.2,1);g.add(hot);
    const blast=ring(g,new T.MeshBasicMaterial({color:0xff4a2a,transparent:true,opacity:.7,depthWrite:false}),0,.05,0,R,.07);blast.rotation.x=-Math.PI/2;
    const fill=part(g,new T.CircleGeometry(R,32),new T.MeshBasicMaterial({color:0xff6a2a,transparent:true,opacity:.18,depthWrite:false}),0,.045,0);fill.rotation.x=-Math.PI/2;
    const cue=impactRing(g);
    const shadow=part(g,new T.CircleGeometry(.6,16),new T.MeshBasicMaterial({color:0x2a1a30,transparent:true,opacity:.3,depthWrite:false}),0,.05,0);shadow.rotation.x=-Math.PI/2;
    const bits=Array.from({length:8},()=>{const m=new T.Mesh(starGeo,new T.MeshBasicMaterial({color:0xffd23a,side:T.DoubleSide,transparent:true}));m.scale.setScalar(.3);g.add(m);return m});
    const trail=Array.from({length:3},()=>{const m=new T.Mesh(starGeo,new T.MeshBasicMaterial({color:0x6af0ff,side:T.DoubleSide,transparent:true}));m.scale.setScalar(.24);g.add(m);return m});
    const burst=ring(g,new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.8,depthWrite:false}),0,.1,0,.5,.1);burst.rotation.x=-Math.PI/2;
    g.traverse(m=>{m.castShadow=false});g.visible=false;
    return {g,b,fuse,hot,blast,fill,cue,shadow,bits,trail,burst};
  });
  const tmp=new T.Vector3();
  // v0.328 wreck: free debris, fragments and the burst, one set per skin. It keeps running after the
  // boss retires (culvert open) and is cleared on reset, exit or a new encounter.
  const wrecks={},groundAt=station.site?(x,z)=>station.site.bed(x,z)
    :(x,z)=>Math.abs(x-station.pad.x)<station.pad.w/2+.2&&Math.abs(z-station.pad.z)<station.pad.d/2+.2?station.pad.h:-60;
  let seenGen=null,lastT=null,clean=true;
  const stepper=carrierSteps(groundAt,(i,p,w)=>contact(p,w,'foot'));
  function wreckOf(k){const v=VARIANTS[k];return wrecks[k]??=wreckFx(scene,groundAt,[v.shell,v.shell2,v.trim,yellow,v.accent,0x3a3440])}
  function clearWreck(){for(const k of Object.keys(wrecks))wrecks[k].clear();for(const k of Object.keys(models)){const mm=models[k];mm.seenHits=0;mm.burstDone=false;mm.restoreWreck?.();mm.body.visible=!mm.poseCarrier}clean=true}
  return (t,cut,courtView)=>{
    const bo=station.boss,pad=station.pad,vkey=station.variant;
    const dt=lastT==null?0:clamp(t-lastT,0,.1);lastT=t;
    if(bo.generation!==seenGen||(!station.active&&!station.retired)){if(!clean||bo.generation!==seenGen)clearWreck();seenGen=bo.generation}
    for(const k of Object.keys(wrecks)){if(k!==vkey&&wrecks[k].pieces+wrecks[k].fragments)wrecks[k].clear();wrecks[k].step(dt)}
    if(courtView)wrecks[vkey]?.clearView(courtView);
    for(const k of Object.keys(models))models[k].root.visible=station.active&&k===vkey;
    if(!station.active){stepper.clear();ret.visible=false;sweepG.visible=false;pool.forEach(p=>p.g.visible=false);return}
    const m=models[vkey];
    if(!m.requested)loadCarrier(m,VARIANTS[vkey].name);
    const st=bo.state,u=bo.stateT,hits=bo.hits;
    const dead=st==='dead',deadK=dead?smooth(clamp((t-bo.defeatedAt)/1.2)):0;
    // Pose.
    let a1=.15,a2=.35,sz=.2,tilt=0,glow=0,showBall=false,eyeK=1;
    if(st==='idle'||st==='recover'||st==='wait'){a1=.2+.03*Math.sin(t*1.6);a2=.4;sz=.15}
    if(st==='aim'){const k=smooth(clamp(u/.7));a1=.2-.45*k;a2=.4+.9*k;sz=.15-.45*k;tilt=-.1*k;showBall=true;glow=.5+.5*Math.sin(u*24)*clamp(u/.3);eyeK=1.25}
    else if(st==='lob'){const k=smooth(clamp(u/.35));a1=-.25+1.6*k;a2=1.3-1.0*k;sz=-.3+.4*k;tilt=-.1+.28*k;showBall=!bo.released;glow=.3}
    else if(st==='wait'||st==='recover'){tilt=.05}
    if(st==='hurt'){const k=clamp(u/.35);tilt=-.22*Math.sin(Math.min(1,k)*Math.PI)+.05*Math.sin(u*34)*(1-k);a1=.5;a2=.2;eyeK=.45}
    if(hits>=2&&!dead){a1+=.35;a2-=.2;tilt+=.05}
    if(dead){a1=.9*deadK+.2*(1-deadK);a2=.1;sz=.3;eyeK=0}
    m.root.position.set(bo.x,bo.y-.45*deadK,bo.z);m.root.rotation.set(0,bo.heading,0);
    const capture=bo.clawCounter,held=!!capture&&capture.phase==='hold',clang=t-(bo.clawClang??-99);
    const recoil=clang>=0&&clang<.44?smooth(clamp(clang/.067))*(1-smooth(clamp((clang-.058)/.38))):0;
    if(capture&&!cut&&!dead&&(held||capture.phase==='drop')){
      const blend=held?smooth(clamp(capture.age/.37)):1-smooth(clamp((t-capture.released)/.26));
      const to=capture.yaw-bo.heading;
      m.root.rotation.y+=Math.atan2(Math.sin(to),Math.cos(to))*blend;
    }
    if(clang>=0&&clang<.29){tilt-=.17*Math.sin(Math.PI*clamp(clang/.29));eyeK*=.32+.68*smooth(clang/.29)}
    m.body.rotation.x=tilt;m.body.scale.set(1+.05*deadK,1-.14*deadK,1+.05*deadK);
    m.shoulder.rotation.x=a1;m.shoulder.rotation.z=sz;m.elbow.rotation.x=a2;
    m.held.visible=showBall;m.held.rotation.y=t*3;m.held.scale.setScalar(1+.12*glow);m.glow.material.opacity=showBall?.25+.45*glow:0;
    m.claw.position.set(2.5,2.5,.3);m.claw.rotation.z=0;
    m.claw.rotation.x=-.12*Math.sin(t*1.8)+(st==='hurt'?.5:0);m.hand.rotation.z=.15*Math.sin(t*2.2);
    m.head.rotation.z=hits>=2?.18:hits>=1?.07:0;m.head.rotation.x=dead?.35*deadK:0;
    const sweeping=st==='sweep',sw=sweeping?u-station.t.SWEEP_WIND:0;
    m.display.faceColor.value.setHex(sweeping&&sw<station.t.SWEEP_HIT?0xff4a3a:hits>=2&&!dead&&Math.sin(t*30)>.6?0xff8a6a:0xfff0a8);
    if(m.gate)m.gate.rotation.x=.3-1.87*(1-smooth(clamp(bo.gate)));
    // Fallback claw follows the same sweep beats (the GLB rig is posed in poseCarrier).
    if(sweeping){const W=station.t.SWEEP_WIND,k=sw<0?smooth(clamp(u/W)):sw<station.t.SWEEP_HIT?1-2.4*smooth(clamp(sw/station.t.SWEEP_HIT)):-1.4*(1-smooth(clamp((sw-station.t.SWEEP_HIT)/station.t.SWEEP_SETTLE)));
      m.claw.rotation.y=.75*k;m.claw.rotation.z=sw<0?.5*k:0}else m.claw.rotation.y=0;
    sweepG.visible=sweeping&&sw<station.t.SWEEP_HIT+.08;
    if(sweepG.visible){
      sweepG.position.set(bo.x,(station.site?station.site.bed(bo.x,bo.z):pad.h)+.05,bo.z);sweepG.rotation.y=bo.heading;
      const k=clamp(u/station.t.SWEEP_WIND);
      sweepMat.opacity=sw<0?.12+.3*k+.12*Math.max(0,Math.sin(t*(10+18*k))):.75*(1-clamp(sw/(station.t.SWEEP_HIT+.08)));
      sweepEdge.opacity=sw<0?.5+.45*Math.abs(Math.sin(t*(8+16*k))):.9;
      sector.scale.setScalar(sw<0?.985+.015*k:1);
    }
    m.display.faceOpen.value=dead?(bo.stage==='recoil'?.124:-1):eyeK;
    m.poseCarrier?.(st,u,hits,deadK,tilt,eyeK,t,station.t,bo.stage,bo.gate);
    const gait=stepper.pose(bo,dt,!!cut||dead||!m.stepCarrier);
    m.stepCarrier?.(gait,bo,dt,groundAt,contact);
    if(!cut&&!dead&&bo.clawCounter){
      const a=bo.clawCounter;
      if(m.grabPose)m.grabPose(a,t);
      else{
        const after=a.phase==='hold'?0:t-a.released,k=a.phase==='hold'?smooth(clamp(a.age/.10)):1-smooth(clamp(after/.31));
        const dx=a.x-bo.x,dz=a.z-bo.z,c=Math.cos(m.root.rotation.y),s=Math.sin(m.root.rotation.y);
        m.claw.position.lerp(tmp.set(dx*c-dz*s,a.y-bo.y+2.10,dz*c+dx*s-.52),k);
        m.claw.rotation.x=-.22*k;m.hand.rotation.z=.25*k;
      }
    }
    if(cut?.bridge){
      const {t:age,hit,end}=cut,ease=(start,d)=>smooth(clamp((age-start)/d));
      // Timber loads the legs, follows the rising shoulder into a short
      // bound and drives through the planks. Keep velocity into impact.
      const weight=ease(0,.21)*(1-ease(end-.46,.45));
      const load=ease(.015,.27)*(1-ease(.285,.36));
      const bound=ease(.48,.91),retreat=ease(1.91,1.02);
      const drive=ease(.92,.61),swing=clamp((age-.97)/(hit-.97));
      const arc=swing*swing,through=ease(hit,.115)*(1-ease(hit+.115,.33));
      const lift=ease(.21,.92)*(1-drive),release=ease(1.76,1.03);
      const pull=1-release,reach=drive*pull;
      const recoil=ease(1.56,.34)*(1-ease(1.90,.76));
      const press=arc*pull;
      m.root.rotation.y=cut.o.yaw;
      m.root.position.z+=3.77*(bound-retreat)-.27*load;
      m.root.position.y+=.85*Math.sin(Math.PI*bound)+.47*Math.sin(Math.PI*retreat)-.09*load;
      const move={
        weight,
        x:.33*lift+.22*reach+.35*Math.sin(Math.PI*swing),
        y:-.14*load+.64*lift+2.04*reach+1.06*Math.sin(Math.PI*arc)-.39*through+.26*recoil,
        z:2.28*reach-.59*lift+.23*through,
        yaw:.29*lift-1.12*reach+.13*recoil,
        roll:-.12*load+1.91*ease(.2,.94)*(1-arc)+.69*press-.09*through+.17*recoil,
        spread:.54*lift-.15*press+.20*recoil,
        nod:.04*load-.13*lift+.075*through-.06*recoil
      };
      if(m.introPose)m.introPose(move);
      else{
        m.claw.position.set(2.5+move.x,2.5+move.y+1.55*press,.3+move.z+1.62*press);
        m.claw.rotation.set(-.26*press,move.yaw,move.roll);
        m.body.rotation.x=move.nod;
      }
    }else if(cut){
      const {t:age,hit,end}=cut,a=age-hit;
      const ease=(start,d)=>smooth(clamp((age-start)/d));
      const ready=ease(.2,.9),drop=ease(hit-.245,.245),rest=1-ease(end-1.28,.86);
      const wind=ready*(1-drop),press=drop*rest;
      const sweep=ease(2.06,.43)*rest;
      m.root.rotation.y=cut.o.yaw;
      const move={
        x:.34*wind+.22*press+.82*sweep,
        y:.5*wind+.095*press,
        z:1.11*press-.46*wind+.75*sweep,
        yaw:.25*wind-.83*press+1.07*sweep,
        roll:1.75*wind-.032*press+.15*sweep,
        spread:.49*wind-.15*press,
        nod:-.11*wind+(a>0?.105*Math.sin(16*a)*Math.exp(-5*a):0)
      };
      if(m.introPose)m.introPose(move);
      else{
        // Procedural fallback uses a shorter, downward-facing arm.
        m.claw.position.set(2.5+move.x,2.5+move.y+.08*press,.3+move.z+1.62*press);
        m.claw.rotation.set(-.26*press,move.yaw,move.roll);
        m.body.rotation.x=move.nod;
      }
    }
    if(!cut&&!dead&&recoil){
      if(m.escapeRecoil)m.escapeRecoil(recoil,capture?.side||1);
      else{
        m.body.rotation.x-=.23*recoil;
        m.head.rotation.x-=.49*recoil;
        m.head.rotation.z+=.26*recoil;
        m.claw.position.y+=.43*recoil;
        m.claw.rotation.z+=.41*recoil;
      }
    }
    // Hand damage to the wreck: the first two hits shed opposite panels, the third frees the vent, the
    // end of the powerless hold bursts and breaks the carrier up. Replays if the art loads late.
    {
      const W=wreckOf(vkey);m.seenHits??=0;
      while(m.seenHits<hits){m.seenHits++;clean=false;
        if(m.wreck)m.wreck('hit'+m.seenHits,W);else W.spray(6,tmp.set(bo.x,bo.y+3,bo.z),1)}
      if(bo.stage==='explosion'||bo.stage==='wreck'){if(!m.burstDone){m.burstDone=true;clean=false;
        if(m.wreck)m.wreck('burst',W);else{W.burst(tmp.set(bo.x,bo.y,bo.z));W.spray(20,tmp.set(bo.x,bo.y+2,bo.z),1.3);m.body.visible=false}}}
      m.pips.visible=!m.burstDone;
    }
    // Damage stages: 1 cracks + loose plate + steam; 2 more cracks, missing plate, sparks and smoke; defeat sinks and smokes.
    m.cracks1.visible=hits>=1;m.cracks2.visible=hits>=2;m.hanging.visible=hits>=1;m.hole.visible=hits>=2;
    m.hanging.rotation.z=hits>=1?-.42:0;m.hanging.position.set(-2.55-(hits>=1?.28:0),1.7-(hits>=1?.3:0),.7);
    m.steam.forEach((s,i)=>{s.visible=hits>=1&&!dead;const k=((t*.6+i/4)%1);s.position.set(-1.6,3.9+k*2.4,-.3);s.scale.setScalar(.7+k*1.5);s.material.opacity=.5*(1-k)});
    m.smoke.forEach((s,i)=>{s.visible=hits>=2;const k=((t*.5+i/5)%1);s.position.set(-1.6+Math.sin(i)*.4,(bo.stage==="wreck"?1:3.3)+k*3,1.3);s.scale.setScalar(.9+k*2);s.material.opacity=(dead?.8:.55)*(1-k)});
    m.sparks.forEach((s,i)=>{s.visible=hits>=2&&(!dead||bo.stage==="recoil")&&Math.sin(t*22+i*2.1)>.1;s.position.set(-2.5+Math.sin(t*9+i)*.5,3.3+Math.cos(t*7+i*2)*.5,.7);s.rotation.z=t*8+i});
    // Hit flash and star pop.
    const since=t-bo.lastHitAt;m.flash.material.opacity=since>=0&&since<.28?.9*(1-since/.28):0;
    const blast=bo.stage==='explosion',b=clamp((u-2.4)/.6);
    m.flash.scale.set(7,6,1);m.flash.material.color.setHex(blast?0xffa040:0xffffff);
    if(blast){
      m.flash.scale.setScalar(6+10*b);m.flash.material.opacity=.7*(1-b);
    }
    m.sparks.forEach((s,i)=>{
      s.scale.setScalar(blast?.65*(1-b):.22);
      if(!blast)return;
      const a=i*1.57+.44+b*.42;
      s.visible=true;s.position.set(Math.cos(a)*(1+5*b),2.1+Math.sin(a)*(1+2*b)+b,2.6);
    });
    if(clang>=0&&clang<.27&&capture&&!dead){
      // Small localized white/yellow shards from the visor, not the
      // damage-stage flash, so the escape never reads as a full boss hit.
      const k=clamp(clang/.27);
      m.sparks.forEach((s,i)=>{
        const a=i*1.62+.5;
        const lateral=Math.cos(a)*(.22+.86*k);
        const forward=-.23+.48*k;
        // Put the spark between the exposed visor and the striking hand,
        // a little into the clear camera side so the pincer can't hide it.
        s.visible=true;s.position.set(
          capture.x+capture.dx*forward+capture.dz*(lateral+.31*capture.side),
          capture.y+1.0+Math.sin(a)*(.13+.56*k),
          capture.z+capture.dz*forward-capture.dx*(lateral+.31*capture.side));
        m.root.worldToLocal(s.position);
        s.rotation.z=a+k*2;s.scale.setScalar(.23*(1-k)+.065);
      });
    }
    for(let i=0;i<3;i++){const on=hits>i;m.pipOn[i].on.visible=on;m.pipOn[i].g.visible=on;m.pipOff[i].visible=!on;
      if(on)m.pipOn[i].on.scale.setScalar(.3*(1+.1*Math.sin(t*6+i)))}
    m.pips.position.y=5.3-.5*deadK;m.pips.children.forEach(c=>{if(c.isSprite||c.isMesh)c.quaternion.identity()});
    // Telegraph reticle.
    const aiming=st==='aim';ret.visible=aiming;
    if(aiming){const k=clamp(bo.stateT/station.t.WINDUP);ret.position.set(bo.aimX,(bo.aimFloor??pad.h)+.04,bo.aimZ);
      retMat.opacity=.5+.4*Math.abs(Math.sin(t*(6+10*k)));retFillMat.opacity=.1+.25*k;retFill.scale.setScalar(.15+.85*k)}
    // Bombs.
    pool.forEach((p,i)=>{
      const b=station.bombs[i];p.g.visible=!!b;if(!b)return;
      const R2=station.t.BLAST_R,F=station.t.FUSE;
      const ground=b.state==='ground',boom=b.state==='boom',burst=b.state==='burst',ret2=b.state==='return',fl=b.state==='flight';
      p.g.position.set(0,0,0);
      p.b.visible=!boom&&!burst;
      const hop=ground?Math.max(0,.35*Math.sin(clamp(b.hop/.35)*Math.PI)):0;
      // Use the carrier's cartoon pod once its art has loaded (the star ball is the fallback).
      if(m.pod&&!p.pod){p.pod=m.pod.clone();p.pod.position.y=-.05;p.b.children.forEach(c=>{if(c!==p.fuse)c.visible=false});p.b.add(p.pod);p.fuse.position.y=.73}
      p.b.position.set(b.x,b.y+hop,b.z);p.b.rotation.set(ground&&p.pod?0:b.spin*.5,b.spin,0);
      p.b.scale.setScalar(ground?1+.06*Math.sin(t*(8+14*b.fuse/F)):1);
      const k=ground?b.fuse/F:0;
      p.hot.visible=ground;p.hot.position.set(b.x,b.y+.1,b.z);p.hot.material.opacity=ground?.25+.6*(.5+.5*Math.sin(t*(7+20*k)))*(.4+.6*k):0;p.hot.scale.setScalar(1.6+1.2*k);
      p.fuse.visible=ground||fl;
      p.blast.visible=ground;p.fill.visible=ground;p.cue.visible=ground||fl;
      if(p.cue.visible){
        p.cue.position.set(b.tx,b.ground+.07,b.tz);
        p.cue.material.opacity=.83+.14*Math.sin(t*10);
      }
      if(ground){
        p.blast.position.set(b.x,b.ground+.05,b.z);p.fill.position.set(b.x,b.ground+.045,b.z);p.fill.scale.setScalar(Math.max(.05,k));p.fill.material.opacity=.16+.2*k;
        p.blast.material.opacity=.45+.4*Math.abs(Math.sin(t*(6+14*k)));
      }
      p.shadow.visible=fl||ret2;p.shadow.position.set(b.x,b.ground+.05,b.z);p.shadow.scale.setScalar(.7+.5*clamp(1-(b.y-b.ground)/6));
      p.trail.forEach((s,j)=>{s.visible=ret2;if(ret2){const d=(j+1)*.09;s.position.set(b.x-b.vx*d,b.y-b.vy*d,b.z-b.vz*d);s.rotation.set(0,0,t*10+j);s.material.opacity=1-j*.28}});
      p.burst.visible=boom||burst;p.bits.forEach(s=>s.visible=boom||burst);
      if(boom||burst){
        const uu=clamp(b.boomT/(boom?station.t.BOOM:station.t.BURST)),rr=(boom?R2:1.4)*(.2+.8*smooth(uu));
        p.burst.position.set(b.x,b.ground+.1,b.z);p.burst.scale.setScalar(rr/.5);p.burst.material.opacity=.8*(1-uu);
        p.bits.forEach((s,j)=>{const a=j/8*Math.PI*2,rad=rr*(.55+.3*(j%2)),h=boom?.4+1.6*uu*(1-uu)*3:b.y+.4+1.5*uu;
          s.position.set(b.x+Math.cos(a)*rad,boom?b.ground+h:h,b.z+Math.sin(a)*rad);s.rotation.set(0,a,uu*7);s.material.opacity=1-uu*uu;s.scale.setScalar(boom?.38:.3)});
      }
    });
  };
}
export const bossVariants=VARIANTS;
