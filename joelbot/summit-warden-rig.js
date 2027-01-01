// Summit Warden rig for the ascent: the authored model (assets/SummitWarden.glb) under its own pose driver.
//
//   createWardenRig(parent) -> {root, sockets:{hand, core}, ready, update(dt, state)}
//   root     sits at the station floor, +Z faces the arena. The pedestal never turns; only the upper assembly moves.
//   sockets  hand: centre of a held buoy, parented to the authored Grip_R. core: the authored Core pivot.
//   state    {yaw, lean 0..1, mode, windup 0..1, hits, total, flash 0..1, time}. yaw 0 faces the arena.
//   mode     idle | windup | throw | rest | exposed | hit | defeated, load | toss | jolt for the grenades, and for the arm sweeps
//            reach | sweep | turn | haul | stuck | dazed | recover, and for the water supplies charge | surge | choke | dry
//   supplies [{dead, t}] west, centre, east floor pipes. Each one lost scorches a part of him and leaves him lower and dimmer.
//            and for the intermissions call | watch, and for the finale overload | jam | sever | quench | spent.
//   finale   {on, arm, quench, t}. The core runs white hot, then dimmer with each quench. arm: the left arm is burnt out.
//   arm      {k, a, s, e, w, h, dir, palm, turn}: the left elbow, wrist and fist run out to these exact station points.
//   panels   [{dead, t, aimed}] west, centre, east console sections. lit: they are what the player should be looking at.
//   side     -1, 0 or 1: which section was just hit, so he recoils away from it.
//   coreHitAge    seconds into the wide arena's second or third confirmed strike, absent otherwise.
//   recoil   {x,z,t} horizontal world impulse at contact and age on the hit or film clock.
//   ramFace   front of the relief piston along the core's local Z axis.
// Rules never read the rig. The plain stand-in shows until the model has loaded and bound, and stays if it fails.
import * as T from './vendor/three.module.min.js';
import {group,ball,box,rod,ring} from './models.js?v=0.1731.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {rig as bindPose} from './summit-warden-pose.js?v=warden-joints-1640';

function standIn(parent){
  const navy=0x163854,gold=0xffb52d,cream=0xf3ecdc,teal=0x35b7c8,root=group(parent);
  root.name='Summit Warden stand-in';
  const glow=c=>new T.MeshBasicMaterial({color:c});
  rod(root,navy,0,.12,0,1.75,.24,1.85);rod(root,cream,0,.65,0,1.3,.85,1.5);ring(root,gold,0,1.08,0,1.3,.12).rotation.x=Math.PI/2;
  const lamps=[0,1,2].map(i=>{const m=new T.Mesh(new T.SphereGeometry(.17,12,8),glow(0xff4a35));m.position.set((i-1)*.5,.7,1.42);root.add(m);return m});
  const turn=group(root,0,1.1,0),torso=group(turn);
  rod(torso,navy,0,.2,0,.62,.5,.8);
  ball(torso,cream,0,1.35,0,1.25,.95,.85);box(torso,navy,0,2.05,0,2.3,.2,1,.08);
  for(const k of [-1,1]){rod(torso,teal,k*.85,2.55,-.35,.28,.9);rod(torso,gold,k*.85,3.05,-.35,.33,.14)}
  ball(torso,gold,0,2.65,.1,.55,.5,.5);box(torso,navy,0,2.65,.5,.8,.26,.2,.06);
  const eyes=glow(0xff2f1f);for(const k of [-1,1]){const m=new T.Mesh(new T.BoxGeometry(.2,.1,.04),eyes);m.position.set(k*.2,2.65,.62);torso.add(m)}
  const coreMat=glow(0xff8a1c),core=group(torso,0,1.25,.82),disc=new T.Mesh(new T.SphereGeometry(.42,20,14),coreMat);core.add(disc);
  ring(core,navy,0,0,0,.52,.1);
  const segments=Array.from({length:4},(_,i)=>{const m=new T.Mesh(new T.RingGeometry(.085,.39,12,1,Math.PI/2-i*Math.PI/2+.055,Math.PI/2-.11),glow(0xff8a1c));m.position.z=.425;m.visible=false;core.add(m);return m});
  const doors=[-1,1].map(k=>box(torso,navy,k*.26,1.25,1.1,.52,1,.16,.05));
  const arms=[-1,1].map(k=>{const a=group(torso,k*1.35,1.75,0);ball(a,cream,0,0,0,.42);rod(a,navy,0,-.6,0,.2,1.1);ball(a,gold,0,-1.2,0,.32);return a});
  const hand=group(arms[1],0,-1.55,0),UP=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3();
  const bars=[teal,teal,gold].map((c,i)=>{const m=new T.Mesh(i<2?new T.CylinderGeometry(.2,.2,1,14):new T.SphereGeometry(.45,18,12),new T.MeshStandardMaterial({color:c}));root.add(m);return m});
  const lay=(m,a,b)=>{A.copy(a);B.copy(b).sub(A);const l=B.length();m.position.copy(A).addScaledVector(B,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(UP,B.normalize())};
  let raise=0,open=0,slump=0;
  return {root,sockets:{hand,core},update(dt,s){
    const to=(v,goal,rate)=>v+(goal-v)*(1-Math.exp(-rate*dt)),off=s.mode==='defeated',weak=s.mode==='exposed'&&s.open!==false||s.mode==='dazed';
    raise=to(raise,['windup','load','charge','surge'].includes(s.mode)?1:0,s.mode==='throw'||s.mode==='toss'?18:7);
    open=to(open,weak||off?1:0,9);slump=to(slump,off?1:weak?.35:0,5);
    const reach=s.arm?.k>.6;turn.rotation.y=s.arm?.k?s.arm.turn:s.yaw;
    for(const m of bars)m.visible=reach;
    if(reach){lay(bars[0],s.arm.s,s.arm.e);lay(bars[1],s.arm.e,s.arm.w);bars[2].position.copy(s.arm.h)}
    torso.rotation.set(.12+.3*s.lean+.34*slump-.22*raise,0,s.flash>.2?.1*Math.sin(s.time*60)*s.flash:weak?.04*Math.sin(s.time*8):0);
    if(s.ascent)arms[1].visible=!s.finale?.arm;
    arms[1].rotation.x=-2.75*raise-.2;arms[0].rotation.x=-.45+.3*slump;
    doors.forEach((m,i)=>{m.position.x=(i?1:-1)*(.26+.5*open)});
    disc.scale.setScalar(weak&&!s.roof?1.15+.18*Math.sin(s.time*12):1);
    coreMat.color.setHex(off||s.ascent?0x26232a:weak&&Math.sin(s.time*14)>0?0xfff0a0:0xff8a1c);
    segments.forEach((m,i)=>{
      m.visible=!!s.ascent;m.position.z=Math.max(.425,.015+(s.ramFace??0));
      m.material.color.setHex(i<s.hits||off?0x30282b:s.roof?0x50dfff:weak&&Math.sin(s.time*14)>0?0xfff0a0:0xff8a1c);
    });
    eyes.color.setHex(off?0x3a2622:0xff2f1f);
    lamps.forEach((m,i)=>m.material.color.setHex(s.panels?.[i]?.dead?0x14181c:i<s.hits?0x35e07a:0xff4a35));
  }};
}

// Arm poses. x is outward from the body, y up, z toward the arena. palm and finger are where the hand faces and points.
const ARMS={
  idle:{upper:[.8,-.56,.2],fore:[.6,-.56,.57],palm:[-.2,-.35,.92],finger:[.1,-.93,-.35],grip:.25,spread:.12},
  cock:{upper:[.86,.48,-.12],fore:[.12,.99,.02],palm:[0,.97,.24],finger:[.1,.24,-.97],grip:.22,spread:.55},
  aim:{upper:[.72,-.3,.62],fore:[-.12,.02,1],palm:[0,-.9,.42],finger:[0,.42,.9],grip:.1,spread:.35},
  release:{upper:[.62,.18,.76],fore:[.04,-.16,.98],palm:[0,-.62,.78],finger:[0,.78,.62],grip:.05,spread:.8},
  tuck:{upper:[.74,-.62,-.26],fore:[.2,-.2,.96],palm:[-.8,-.3,.5],finger:[0,-.5,.86],grip:.9,spread:0},
  slump:{upper:[.34,-.3,.89],fore:[.02,-.3,.95],palm:[0,-.42,-.9],finger:[0,-.9,.42],grip:.12,spread:.2},
  fist:{upper:[.8,-.2,.5],fore:[.5,-.3,.8],palm:[-.2,-.35,.92],finger:[.1,-.93,-.35],grip:1,spread:0},
  brace:{upper:[.86,-.5,.1],fore:[-.1,-.75,.66],palm:[-.2,-.5,.8],finger:[.1,-.5,.85],grip:.9,spread:0},
  // What the left arm does for the rest of the fight once it has been wrecked: hangs, half open.
  limp:{upper:[.46,-.88,.1],fore:[.12,-.98,.16],palm:[-.5,-.1,.85],finger:[.05,-1,.05],grip:.1,spread:.35},
  // A loose elbow swings wide of the console as the turntable kicks.
  trail:{upper:[.78,-.36,.51],fore:[.31,-.64,.72],palm:[-.5,-.1,.85],finger:[.05,-1,.05],grip:.1,spread:.35},
  // Straight up, palm to the rafters, for the water shot.
  hurl:{upper:[.7,.7,.14],fore:[.05,1,.06],palm:[0,.97,.24],finger:[.1,.24,-.97],grip:.05,spread:.9},
  recoil:{upper:[.9,.3,-.1],fore:[.55,.66,.5],palm:[-.2,.1,.97],finger:[.3,.94,-.1],grip:0,spread:1},
  guard:{upper:[.78,-.56,.25],fore:[-.43,.52,.78],palm:[-.74,.1,.66],finger:[.76,.56,-.23],grip:1,spread:0},
  fling:{upper:[.96,.12,.23],fore:[.84,.25,.45],palm:[-.12,-.35,.95],finger:[.96,-.15,.11],grip:0,spread:.95},
  sag:{upper:[.79,-.35,.56],fore:[.52,-.22,.88],palm:[-.55,.15,.79],finger:[.21,-.95,.35],grip:.08,spread:.28},
  confused:{upper:[.55,-.50,.55],fore:[-.23,.38,.87],palm:[.55,.35,-.75],finger:[.22,.87,.36],grip:.04,spread:.4}
};
// Degrees, except lift (units), brow and exposed.
const BODY={
  idle:{lean:2,bank:0,nod:2,lift:0,brow:.35,exposed:0,R:'idle',L:'idle'},
  rest:{lean:4,bank:0,nod:3,lift:0,brow:.6,exposed:0,R:'idle',L:'idle'},
  windup:{lean:-8,bank:-7,nod:5,lift:.1,brow:1,exposed:0,R:'cock',L:'aim'},
  throw:{lean:17,bank:8,nod:-9,lift:.04,brow:1,exposed:0,R:'release',L:'tuck'},
  // Grenades: a deep wind back so the raised hand clears his own head, the same release, and a hard recoil off the console.
  load:{lean:-10,bank:-9,nod:6,lift:.13,brow:1,exposed:0,R:'cock',L:'aim'},
  toss:{lean:18,bank:9,nod:-9,lift:.04,brow:1,exposed:0,R:'release',L:'tuck'},
  jolt:{lean:-9,bank:11,nod:-13,lift:.12,brow:-1,exposed:.6,R:'recoil',L:'recoil'},
  // Water: sinks back with the hand up as he fills, drives it at the roof, chokes when a pipe goes, strains when all are dry.
  charge:{lean:-12,bank:-6,nod:-10,lift:.14,brow:1,exposed:0,R:'cock',L:'aim'},
  surge:{lean:-3,bank:-4,nod:-16,lift:.2,brow:1,exposed:0,R:'hurl',L:'tuck'},
  choke:{lean:12,bank:12,nod:15,lift:-.08,brow:-1,exposed:.6,R:'recoil',L:'recoil'},
  dry:{lean:6,bank:-5,nod:9,lift:-.04,brow:-.6,exposed:.3,R:'cock',L:'aim'},
  // Between phases: an arm up to call the bots in, then he sags on one arm and gets his breath.
  call:{lean:-7,bank:-5,nod:-13,lift:.12,brow:.8,exposed:0,R:'hurl',L:'idle'},
  watch:{lean:11,bank:6,nod:3,lift:-.05,brow:.1,exposed:.1,R:'brace',L:'idle'},
  // Finale: swells with pressure he cannot hold, heaves on the seized arm, loses it, chokes on the water, and runs out.
  overload:{lean:-10,bank:0,nod:-14,lift:.15,brow:1,exposed:1,R:'recoil',L:'recoil'},
  jam:{lean:-9,bank:-11,nod:11,lift:.02,brow:-.5,exposed:.6,R:'brace',L:'fist'},
  sever:{lean:-8,bank:12,nod:-13,lift:.08,brow:-1,exposed:.8,R:'recoil',L:'recoil'},
  quench:{lean:15,bank:5,nod:13,lift:-.05,brow:-1,exposed:.4,R:'tuck',L:'slump'},
  brace:{lean:-5,bank:-9,nod:-6,lift:.08,brow:.8,exposed:0,R:'brace',L:'limp'},
  recoil:{lean:-10,bank:9,nod:-10,lift:.1,brow:-1,exposed:0,R:'recoil',L:'limp'},
  spent:{lean:18,bank:-11,nod:12,lift:-.09,brow:-1,exposed:0,R:'limp',L:'slump'},
  exposed:{lean:20,bank:0,nod:13,lift:-.11,brow:-1,exposed:1,R:'slump',L:'slump'},
  hit:{lean:-10,bank:9,nod:-14,lift:.06,brow:-1,exposed:.35,R:'recoil',L:'recoil'},
  reach:{lean:-9,bank:-6,nod:-6,lift:.1,brow:1,exposed:0,R:'brace',L:'fist'},
  sweep:{lean:9,bank:4,nod:6,lift:.13,brow:1,exposed:0,R:'brace',L:'fist'},
  turn:{lean:5,bank:0,nod:2,lift:.04,brow:1,exposed:0,R:'brace',L:'fist'},
  haul:{lean:-10,bank:-9,nod:-12,lift:.15,brow:1,exposed:.25,R:'cock',L:'fist'},
  stuck:{lean:13,bank:9,nod:-14,lift:.08,brow:-1,exposed:.3,R:'recoil',L:'fist'},
  dazed:{lean:17,bank:8,nod:13,lift:.02,brow:-1,exposed:.2,R:'slump',L:'fist'},
  recover:{lean:-4,bank:4,nod:-8,lift:.05,brow:.5,exposed:0,R:'idle',L:'idle'},
  cinemaReel:{lean:-10,bank:12,nod:-14,lift:.09,brow:-1,exposed:.2,R:'recoil',L:'limp'},
  cinemaRecognize:{lean:3,bank:0,nod:3,lift:.015,brow:0,exposed:0,R:'confused',L:'limp'},
  cinemaOverload:{lean:-7,bank:-7,nod:-11,lift:.12,brow:-.65,exposed:.5,R:'recoil',L:'limp'},
  defeated:{lean:20,bank:11,nod:13,lift:-.11,brow:-.7,exposed:0,R:'slump',L:'slump'}
};
const RATE={cinemaReel:14,cinemaRecognize:4.7,cinemaOverload:13,reach:7,sweep:11,turn:9,haul:8,stuck:24,dazed:5,recover:7,windup:7,throw:19,load:7,toss:19,jolt:18,charge:6,surge:17,choke:15,dry:5,call:9,watch:3,overload:6,jam:9,sever:20,quench:16,spent:2.2,exposed:6,hit:20,defeated:3.5,rest:5,idle:3},DEG=180/Math.PI,KEYS=['lean','bank','nod','lift','brow','exposed'];

// Change the targets of the existing damped joints during the two 0.9 s
// core hits. The solver eases into rest from the last pose. The
// scorched cannon stays slack, even when the opposite shoulder heaves.
function coreRecoil(t,dry,body,arm){
  const step=(a,b)=>T.MathUtils.smoothstep(t,a,b),mix=T.MathUtils.lerp;
  // With pressure, the turntable winds back, then arrests the swing with
  // a clenched hand. With all feeds cut, the ram sinks, catches and slips.
  const swing=dry?step(.08,.43):step(.11,.39);
  const catchUp=dry?step(.41,.56)-step(.56,.71):0;
  // The dry pose only recovers part way before ordinary rest takes over.
  const settle=dry?step(.68,1.04):step(.43,.83);
  const recoil=(kick,stop,end)=>mix(mix(kick,stop,swing),end,settle);
  body.yaw=dry?recoil(-17,12,0):recoil(23,-13,0);
  body.bank=dry?recoil(8-15*step(.05,.15),12,2)-5*catchUp:recoil(9-21*step(.05,.15),8,0);
  // The driver adds the lasting forward lean from each lost supply.
  body.lean=dry?recoil(-19,9,4)-7*catchUp:recoil(-13,11,4);
  body.lift=dry?recoil(.08,-.106,0)+.065*catchUp:recoil(.14,-.05,0);
  body.nod=dry?-10+22*step(.19,.5)-7*step(.75,.98):-12+23*step(.16,.43)-10*step(.48,.75);
  body.look=-.74*body.yaw;
  body.brow=dry?-.95+.48*settle:-1+1.65*step(.24,.62);

  // Let the forearm follow the elbow, then close or release the fingers.
  const from=dry?ARMS.fling:ARMS.recoil,to=dry?ARMS.sag:ARMS.guard,rest=ARMS.idle;
  const elbow=step(.12,dry ? .4 : .36),wrist=step(.19,dry ? .49 : .44);
  const lower=dry?step(.73,1.08):step(.51,.87);
  for(const key of ['upper','fore','palm','finger']){
    const u=key==='upper'?elbow:wrist;
    for(let i=0;i<3;i++)arm[key][i]=mix(mix(from[key][i],to[key][i],u),rest[key][i],lower);
  }
  arm.fore[1]+=.25*catchUp;
  arm.grip=mix(mix(from.grip,to.grip,step(.23,.46)),rest.grip,lower);
  arm.spread=mix(mix(from.spread,to.spread,wrist),rest.spread,lower);
}

// Throw the weight over the planted rams, then give the pose back to
// the powered catch, dry slump or film before the chip leaves its socket.
function strikeRecoil(p,turntable,{x,z,t},hits){
  // Let the seized barrel pull clear before the load reaches the rams.
  const arm=hits===1;
  if(arm)t-=.075;
  const step=(a,b)=>T.MathUtils.smoothstep(t,a,b),mix=T.MathUtils.lerp;
  const middle=hits===2||hits===3;
  // Catch a core blow high on the rams. Hold the silhouette through
  // the fuse flash, then compress into the existing powered/dry catch.
  // The seized arm and the final film keep their own authored strokes.
  const hold=middle?1-step(.235,.49):arm?1-step(.23,.49):1-step(.18,.43);
  const kick=step(0,middle ? .105 : .14)*hold;
  const trail=step(.045,.19)*(1-step(.25,.5));
  // Both core reactions start square. Suppress the canned initial twist
  // even on the first frame, so it can't lead the blow the wrong way.
  const turn=middle?hold:kick;
  // Keep the dial facing the sprung ram through the catch. Otherwise
  // folding the barrel turns the dial edge-on just as the contact trips.
  const catchRam=arm?step(.19,.48)*(1-step(.48,.8)):0;
  if(arm)p.yaw=mix(p.yaw,15+10*x*hold,step(0,.14)*(1-step(.49,.8)));
  else p.yaw=p.yaw*(1-turn)+(middle?10:18)*x*kick;
  // Project the fixed blow into the turning assembly's axes. Positive
  // pitch carries the visor forward, positive roll carries it to -X.
  const c=Math.cos(p.yaw/DEG),s=Math.sin(p.yaw/DEG);
  const side=c*x-s*z,forward=s*x+c*z;
  // More travel across the deck than towards the rear shutters.
  // The pedestal stays fixed. The pose solver still fits the feed hoses.
  const rock=(hits===4 ? .105 : middle ? .11 : .07)*kick;
  turntable.rotation.set(rock*forward,0,-(arm ? .155 : middle ? .23 : .105)*side*kick,'YXZ');
  p.bank=p.bank*(1-turn)-(arm?16:12)*side*kick;
  // Brake the rearward stroke first, before the tanks meet the shutters.
  const brake=middle?step(.205,.35)-step(.35,.51):0;
  p.lean=mix(p.lean,forward*(forward<0?6:20),kick)+10*brake;
  p.lift=mix(p.lift,.15,kick);
  if(middle){
    p.lean+=3*(step(0,.035)-step(.035,.105));
    p.ramLift=.34*kick;
    // The drained bottles lag at their lower mounts instead of being
    // driven through the closed shutters by the extra rearward stroke.
    p.tankLag=(.37+.085*Math.max(0,-forward))*kick;
  }
  p.look=mix(p.look,18*side,trail);
  p.nod=mix(p.nod,-14+23*Math.max(0,forward),trail);
  if(arm){
    // One compression under load, then the hydraulics lift him back up.
    p.lift=mix(p.lift,-.1,catchRam);
    p.lean=mix(p.lean,8,catchRam);
    p.nod=mix(p.nod,10,catchRam);
    p.bank=mix(p.bank,-4,catchRam);
  }
  // Directions only. The forearm trails the shoulder, the loose nozzle
  // swings out in front of the stop as the right hand takes the load.
  const low=Math.max(0,-side),dry=hits===3;
  p.R.upper[1]+=(.32+(.62+.58*Math.max(0,forward))*low)*kick;
  p.R.upper[2]+=((dry ? .72 : .95)*low+.54*Math.max(0,-forward))*kick;
  p.R.fore[1]+=.95*low*kick;
  p.R.fore[0]+=((hits===4?0:.34)*Math.max(0,side)-(dry ? 1 : .5)*low)*trail;
  p.R.fore[2]+=.34*forward*trail;
  if(middle){
    p.R.upper[1]+=.56*kick;
    p.R.fore[1]+=.62*trail;
    p.L.upper[0]+=.12*(1-step(0,.12))+.54*kick;
    p.L.upper[2]+=.55*kick;
  }
  p.L.fore[2]+=.46*kick;
}

// The last impact and the blue-eye checks bookend one action. Sample the
// middle directly on the film clock, including when a render is skipped.
function followChip(p,{t,wideFilm:{eject,chipLand:land,blue}},reaction){
  const step=(a,b)=>T.MathUtils.smoothstep(t,a,b),mix=T.MathUtils.lerp;
  const fade=1-step(blue-.52,blue),weight=step(0,.23)*fade;
  // Blend from the last displayed pose on impact, into the live recognition
  // pose at the blink. In between, the keyed motion has full weight.
  const from=fade===1?reaction.start:p;
  const tug=step(.24,eject),kick=step(eject+.025,eject+.39),fall=step(eject+.31,land+.27);
  const brace=step(land+.19,land+.82),sink=step(land+.73,land+1.52),rise=step(land+1.4,blue-.16);
  // The ram catches once under load, then loses pressure. Keep its smaller
  // vibrations out of the socket at release and out of the eye checks.
  const strain=step(land-.22,land+.22)*(1-step(land+1.25,blue-.42));
  const shake=strain*(Math.sin(21*t)+.45*Math.sin(32*t));
  function body(hit,pull,back,miss,catching,low,up){
    let v=mix(hit,pull,tug);
    v=mix(v,back,kick);v=mix(v,miss,fall);v=mix(v,catching,brace);
    return mix(mix(v,low,sink),up,rise);
  }
  p.lean=mix(from.lean,body(-6,2.45,-4,17,8,19,11)+.52*shake,weight);
  p.bank=mix(from.bank,body(-3,11.2,-6,8,-7,10,-1)+.88*shake,weight);
  p.lift=mix(from.lift,body(.14,.10,.14,-.067,.05,-.087,.034)+.009*shake,weight);
  p.yaw=mix(from.yaw,body(5,0,5,-11,-5,-12,2),weight);
  // Eyes follow the falling module ahead of the shoulders, then find Joelbot.
  p.nod=mix(from.nod,-12+7*tug-4*kick+20*step(eject+.10,land-.38)-13*step(land+1.28,blue-.23),weight);
  p.look=mix(from.look,-11*tug-8*kick+13*step(eject+.38,land+.18)-6*brace+6*sink+5*step(land+1.3,blue-.35),weight);
  p.brow=mix(from.brow,-1+.85*rise,weight);

  // Reach, close on empty air, draw the hand back. The elbow and wrist
  // trail the shoulder. Only directions change, never the lengths of links.
  const {open,reach,fold,turn}=reaction,r=p.R,arm=step(.015,.34)*fade;
  const extend=step(eject+.33,land+.13),draw=step(land+.32,blue-.35);
  for(const key of ['upper','fore']){
    const k=key==='upper'?extend:step(eject+.5,land+.26);
    for(let i=0;i<3;i++){
      const point=mix(open[key][i],reach[key][i],k);
      r[key][i]=mix(from.R[key][i],mix(point,fold[key][i],draw),arm);
    }
  }
  r.fore[1]+=weight*(.32*brace-.49*sink+.17*rise+.016*shake);
  turn.copy(open.wrist).slerp(reach.wrist,step(eject+.44,land+.25)).slerp(fold.wrist,step(land+.52,blue-.22));
  r.wrist.copy(from.R.wrist).slerp(turn,arm);
  const clench=step(land-.04,land+.44)*(1-step(land+.68,blue-.27));
  r.grip=mix(from.R.grip,.78*clench+.04*draw,arm);
  r.spread=mix(from.R.spread,(1-.6*draw)*(1-clench),arm);
}

// Core_Heat has four stepped discs. Their cap triangles span the centre,
// so sorting whole triangles by centroid puts pieces of a dead quarter in
// its neighbours. Cut the original enamel, normals and colour at the two
// divider edges once at bind time. Clockwise from upper right.
function chestQuarters(geometry){
  const {position,normal,color}=geometry.attributes,ix=geometry.index;
  const vertices=Array.from({length:position.count},(_,j)=>{
    const v=[position,normal,color].flatMap(a=>[a.getX(j),a.getY(j),a.getZ(j)]);
    // Carry the outer lip back to the bezel. The extra thickness shows
    // the colour of a raised contact from the side of the arena.
    if(v[2]<0&&Math.abs(normal.getZ(j))<.1)v[2]=-.035;
    return v;
  });
  function clip(points,axis,sign){
    const inside=p=>sign*p[axis]-.017,out=[];
    let a=points.at(-1);
    for(const b of points){
      const da=inside(a),db=inside(b);
      if((da<0)!==(db<0))out.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
      if(db>=0)out.push(b);
      a=b;
    }
    return out;
  }
  return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>{
    const data=[];
    for(let j=0;j<ix.count;j+=3){
      const tri=[vertices[ix.getX(j)],vertices[ix.getX(j+1)],vertices[ix.getX(j+2)]];
      const poly=clip(clip(tri,0,x),1,y);
      for(let k=2;k<poly.length;k++)data.push(...poly[0],...poly[k-1],...poly[k]);
    }
    const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(data),9);
    ['position','normal','color'].forEach((name,j)=>g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,3,3*j)));
    return {g,x,y};
  });
}

const WHITE=new T.Color(1,1,1);
export function driver(model){
  const pose=bindPose(model),get=n=>{const o=model.getObjectByName(n);if(!o)throw Error(n);return o};
  const turntable=get('Yaw'),turnOrder=turntable.rotation.order;
  const hand=new T.Group();hand.position.set(0,.04,.5);get('Grip_R').add(hand);
  const face=new T.Group();face.position.set(0,.035,.445);get('Head').add(face);
  // The module plugs into a small socket on the upper torso. It is
  // empty after the reveal; no change to the authored helmet or dial.
  const chipMount=new T.Group();chipMount.position.set(-.69,.70,.72);get('Torso').add(chipMount);
  const slot=new T.Mesh(new T.BoxGeometry(.48,.38,.105),new T.MeshStandardMaterial({color:0x263947,roughness:.54,metalness:.25}));slot.name='Warden sabotage module socket';slot.position.z=-.04;chipMount.add(slot);slot.visible=false;
  const slotNotch=new T.Mesh(new T.BoxGeometry(.37,.29,.018),new T.MeshStandardMaterial({color:0x081520,roughness:.65}));slotNotch.position.z=.021;slot.add(slotNotch);
  // Each pressure tank and each eye has its own material.
  const own=n=>{const m=get(n);return m.material=m.material.clone()};
  const tanks=['Tank_L_Fluid','Tank_R_Fluid'].map(own),full=tanks[0].emissive.clone();
  const fluid=tanks.map(m=>m.color.clone());
  // Core_Heat is already made local by bindPose. Restore the original
  // enamel on restart as well as the light emission.
  const heatMesh=get('Core_Heat'),heatDisc=heatMesh.material,heatPaint=heatDisc.color.clone();
  // Keep the uncut face and original dividers for the climb and the
  // wreckage. Only the roof fight needs independently moving quarters.
  const seams=new T.Group();seams.name='Warden health dial seams';seams.visible=false;heatMesh.parent.add(seams);
  const seamMat=new T.MeshStandardMaterial({color:0x27303a,roughness:.65,metalness:.15});
  const quarter=Math.PI/2;
  for(let i=0;i<4;i++){const a=i*quarter,m=new T.Mesh(new T.BoxGeometry(.012,.18,.018),seamMat);m.position.set(Math.sin(a)*.157,Math.cos(a)*.157,.056);m.rotation.z=-a;seams.add(m)}
  // Dark piston backs fill the seams when seen obliquely, even with
  // one contact pushed into its seat.
  const profile=new T.Shape();
  profile.moveTo(0,0);profile.absarc(0,0,.241,0,quarter);profile.lineTo(0,0);
  const piston=new T.ExtrudeGeometry(profile,{depth:.16,bevelEnabled:false,curveSegments:6}).translate(0,0,-.156);
  const iron=new T.MeshStandardMaterial({color:0x12202b,roughness:.67,metalness:.23});
  const cold=new T.MeshStandardMaterial({color:0x81ddef,roughness:.52});
  const burnt=new T.MeshStandardMaterial({color:0x3b5162,roughness:.91});
  const fuse=new T.MeshStandardMaterial({color:0xff9b36,roughness:.52});
  // One carrier for all four contacts. Leave a dark cross between them
  // and enough room outside the faces for the gold/white strike rim.
  const dial=group(heatMesh.parent);
  dial.name='Warden pressure dial';dial.visible=false;
  const seat=new T.Mesh(new T.CylinderGeometry(.395,.385,.09,32),iron);
  seat.rotation.x=Math.PI/2;seat.position.z=-.046;dial.add(seat);
  const segments=chestQuarters(heatMesh.geometry).map(({g,x,y},i)=>{
    const face=new T.Mesh(g,cold);face.scale.set(1.4,1.4,1);
    face.name='Warden chest segment '+(i+1);dial.add(face);
    const back=new T.Mesh(piston,iron);back.rotation.z=-i*quarter;face.add(back);
    return {face,back,x,y};
  });
  let stroke=0;
  function chest(s,dt){
    const down=s.hits>=segments.length||s.mode==='defeated';
    // Only a confirmed impulse can trip a contact. A retry, a dry valve
    // or a timed withdrawal shows the settled count without replaying it.
    const age=s.recoil?.t??Infinity;
    const trip=age<.36,active=!!(s.ascent&&s.roof&&(!down||trip));
    dial.visible=active;
    dial.position.z=Math.max(.06,.015+(s.ramFace??0));
    heatMesh.visible=!active;
    seams.visible=!!s.ascent&&!active;
    if(s.ascent){
      heatDisc.color.copy(heatPaint);
      if(down){heatDisc.emissive.setScalar(0);heatDisc.color.setHex(0x342e33)}
    }
    // Pressure stays blue through overload, both quenches and exposure.
    // Red belongs to the cooling fins and amber/white to the strike rim.
    const open=active&&s.open;
    // The outgoing quarter kicks proud, burns white to amber and drops
    // into the bezel. One dip and recovery on the surviving blue lamps.
    const step=(a,b)=>T.MathUtils.smoothstep(age,a,b);
    const surge=step(.08,.18)-step(.21,.36),dip=step(.2,.32)-step(.32,.54);
    cold.emissive.setRGB(.035+.12*surge,.59+.31*surge,.92+.35*surge).multiplyScalar(1-.35*dip);
    if(trip)fuse.emissive.setRGB(1.6,1.05-.96*step(.095,.22),.6*(1-step(.065,.15)));
    const speed=open?8:s.recoil?-10:-6;
    stroke=active&&s.hits?T.MathUtils.clamp(stroke+dt*speed,0,1):0;
    // Part slightly as they come forward, so the release also reads
    // straight on. The backs still overlap the seat at full extension.
    const lift=T.MathUtils.smoothstep(stroke,0,1),spread=.016*lift;
    segments.forEach(({face,back,x,y},i)=>{
      const live=i>=s.hits&&!down,tripping=trip&&i===s.hits-1;
      face.userData.lit=live;
      back.visible=live||tripping;
      if(tripping)face.position.set(x*.045*surge,y*.045*surge,.035+.1*surge);
      else if(live)face.position.set(x*spread,y*spread,.035+.04*lift);
      else face.position.set(0,0,0);
      face.material=tripping?fuse:live?cold:burnt;
    });
  }
  const eyes=['Pixels_L_LED','Pixels_R_LED'].map(own),lit=eyes[0].emissiveIntensity;
  const eyePaint=eyes.map(m=>m.color.clone()),eyeGlow=eyes.map(m=>m.emissive.clone()),friendlyEye=new T.Color(0x38dfff),friendlyGlow=new T.Color(0x16bfff);
  // Preserve the authored curvature and individual LED tiles. For his
  // newly lucid face rearrange the same 14 tiles into a symmetric soft
  // capsule, rather than merely recolouring the angry sloping pixels.
  const eyeMeshes=['Pixels_L_LED','Pixels_R_LED'].map(get),angryGeo=eyeMeshes.map(m=>m.geometry);
  const friendlyGeo=angryGeo.map(g=>{
    const p=g.attributes.position,tiles=[];
    for(let i=0;i<p.count;i+=24){let x=0,y=0;for(let k=i;k<i+24;k++){x+=p.getX(k);y+=p.getY(k)}tiles.push({i,x:x/24,y:y/24})}
    const columns=[];for(const t of tiles.sort((a,b)=>a.x-b.x)){if(!columns.length||Math.abs(t.x-columns.at(-1).x)>.012)columns.push(t)}
    // Rounded corners, fully open centre; the same 14 tile count.
    if(columns.length!==6||tiles.length!==14)return g;
    const out=g.clone(),dst=out.attributes.position;let i=0;
    columns.forEach((t,col)=>{for(const y of (col===0||col===5?[0]:[-.036,0,.036])){
      for(let k=0;k<24;k++,i++){
        for(const name in g.attributes){const a=g.attributes[name],q=out.attributes[name];for(let c=0;c<a.itemSize;c++)q.array[i*a.itemSize+c]=a.array[(t.i+k)*a.itemSize+c]}
        dst.setY(i,p.getY(t.i+k)-t.y+y-.015);
      }
    }});out.computeBoundingBox();out.computeBoundingSphere();return out;
  });

  // Large pieces cast; bolts, digits, lamps and glass do not.
  model.traverse(o=>{if(o.isMesh)o.castShadow=/^(Pedestal|Torso|Head|Bellows|Pauldron_.|UpperArm_.|Elbow_.|Wrist_.|Tank_.)_Enamel$/.test(o.name)});
  // This piece stands for the whole assembly: if its bound is on screen, the pose is worth solving.
  const sentinel=get('Pedestal_Alloy');let seen=2;
  sentinel.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,3.2,.3),4.6);sentinel.onBeforeRender=()=>{seen=2};
  const now={...BODY.idle,yaw:0,look:0,heave:0},arm=k=>Object.fromEntries(Object.entries(ARMS[k]).map(([n,v])=>[n,Array.isArray(v)?[...v]:v]));
  const arms={R:arm('idle'),L:arm('idle')},X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),M=new T.Matrix4();
  const impact={...BODY.hit},freeArm=arm('idle'),palm=new T.Quaternion();
  const wrist={R:new T.Quaternion(),L:new T.Quaternion()};
  const side=(k,s,a=arms[k],q=wrist[k])=>{
    Z.set(s*a.palm[0],a.palm[1],a.palm[2]).normalize();Y.set(-s*a.finger[0],-a.finger[1],-a.finger[2]);
    X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X);q.setFromRotationMatrix(M.makeBasis(X,Y,Z));
    return {upper:[s*a.upper[0],a.upper[1],a.upper[2]],fore:[s*a.fore[0],a.fore[1],a.fore[2]],wrist:q,grip:a.grip,spread:a.spread};
  };
  let reaction,previous;
  const right=a=>side('R',-1,a,new T.Quaternion());
  // Permanent asymmetric cannon for the ascent. Normal shoulder and
  // elbow links retain their authored dimensions. Only the hand is replaced
  // by a compact articulated hydraulic barrel; no fingers or wrist roll.
  const limb={arm:get('UpperArm_L'),elbow:get('Elbow_L'),hand:get('Wrist_L')},eRest=limb.elbow.position.clone(),wRest=limb.hand.position.clone();
  const hiddenHand=[...limb.hand.children],legacyCuff=own('Wrist_L_Enamel');
  const barrel=new T.Group();barrel.name='Warden pressure cannon';barrel.position.copy(wRest);barrel.visible=false;limb.elbow.add(barrel);
  const cannonPaint=(color,roughness=.45,metalness=.17)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const navy=cannonPaint(0x173b55),steel=cannonPaint(0xa2bbc6,.32,.32),teal=cannonPaint(0x147e94,.4,.18),gold=cannonPaint(0xffb52d),dark=cannonPaint(0x091b25,.64,.06);
  const ringPaint=gold.clone();
  const axis=new T.Vector3(0,0,1),UP=new T.Vector3(0,1,0);
  function cylinder(parent,r0,r1,l,z,mat,open=false){
    const m=new T.Mesh(new T.CylinderGeometry(r0,r1,l,24,1,open),mat);m.rotation.x=Math.PI/2;m.position.z=z;m.castShadow=!open;parent.add(m);return m;
  }
  // The barrel is broad at its pivot, a ribbed teal pressure chamber,
  // dark narrowing muzzle, flanged metal opening and visible bore.
  cylinder(barrel,.255,.28,.19,-.04,navy);cylinder(barrel,.29,.29,.32,.19,teal);
  cylinder(barrel,.30,.30,.075,.065,steel);cylinder(barrel,.305,.305,.075,.30,gold);
  cylinder(barrel,.245,.295,.13,.395,navy);cylinder(barrel,.28,.28,.12,.505,steel,true);
  cylinder(barrel,.225,.225,.15,.505,dark,true);
  const rim=new T.Mesh(new T.TorusGeometry(.249,.034,10,24),ringPaint);rim.position.z=.57;barrel.add(rim);
  const inside=new T.Mesh(new T.CircleGeometry(.224,24),dark);inside.position.z=.467;barrel.add(inside);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;const bolt=new T.Mesh(new T.BoxGeometry(.07,.07,.23),steel);bolt.position.set(Math.cos(a)*.278,Math.sin(a)*.278,.21);bolt.rotation.z=a;barrel.add(bolt)}
  // Distinct underside fan outlet, always present. It pivots independently
  // toward the nearby contact patch and visibly explains close water spray.
  const vent=new T.Group();vent.name='Warden cannon wash outlet';vent.position.set(0,-.26,.30);barrel.add(vent);
  cylinder(vent,.14,.16,.16,.04,navy);cylinder(vent,.145,.145,.07,.145,gold,true);cylinder(vent,.10,.10,.09,.15,dark,true);
  const ventLip=new T.Mesh(new T.TorusGeometry(.12,.022,8,20),steel);ventLip.position.z=.19;vent.add(ventLip);
  const nozzle=new T.Group();nozzle.name='Warden cannon nozzle centre';nozzle.position.z=.58;barrel.add(nozzle);
  const under=new T.Group();under.name='Warden cannon wash nozzle centre';under.position.z=.20;vent.add(under);
  const E=new T.Vector3(),W=new T.Vector3(),H=new T.Vector3(),Q=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion();
  const idleCannon=new T.Quaternion().setFromUnitVectors(axis,wRest.clone().normalize()),idleVent=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/3);
  let out=false;
  const world=(v,p)=>model.parent.localToWorld(v.set(p.x,p.y,p.z));
  function aimNozzle(g,point,arc,blend,idle){
    // Stable world-up basis: aiming changes pitch/yaw, never rolls around
    // the nozzle like the former hand's palm reversal.
    g.parent.updateWorldMatrix(true,false);
    g.getWorldPosition(W);Z.copy(world(H,point)).sub(W);Z.y+=arc;Z.normalize();
    X.crossVectors(UP,Z).normalize();Y.crossVectors(Z,X).normalize();
    Q3.setFromRotationMatrix(M.makeBasis(X,Y,Z));g.parent.getWorldQuaternion(Q2).invert().multiply(Q3);
    g.quaternion.copy(idle).slerp(Q2,blend);g.updateWorldMatrix(true,true);
  }
  function extend(a,ascent){
    const k=a?.k??0,{arm:u,elbow:e,hand:h}=limb;
    barrel.visible=!!ascent;for(const m of hiddenHand)m.visible=!ascent;
    if(k<=0){out=false;barrel.quaternion.copy(idleCannon);vent.quaternion.copy(idleVent);return}
    out=true;
    u.parent.worldToLocal(world(E,a.e)).sub(u.position);
    u.quaternion.slerp(Q.setFromUnitVectors(X.copy(eRest).normalize(),Y.copy(E).normalize()),k);
    u.updateWorldMatrix(true,true);
    u.worldToLocal(world(W,a.w)).sub(e.position);
    e.quaternion.slerp(Q.setFromUnitVectors(X.copy(wRest).normalize(),Y.copy(W).normalize()),k);
    e.updateWorldMatrix(true,true);
    if(ascent){
      aimNozzle(barrel,a.endpoint,.20,k,idleCannon);
      aimNozzle(vent,a.nearEnd,.08,k,idleVent);
    }
  }
  // The struck arm stays scorched and slack for the rest of the fight.
  const skin=['UpperArm_L_Enamel','Elbow_L_Enamel','Pauldron_L_Enamel'].map(own),paint=skin.map(m=>m.color.clone()),char=new T.Color(.24,.2,.19);
  // Losing a floor pipe scorches what it fed: west his right arm, centre the chest, east the head.
  const fed=[['Pauldron_R_Enamel','UpperArm_R_Enamel','Elbow_R_Enamel'],['Torso_Enamel'],['Head_Enamel','Neck_Enamel']].map(a=>a.map(n=>{const m=own(n);return {m,paint:m.color.clone()}}));
  const dull=[.36,.33,.34];
  // The console's three sections, cut from the authored meshes by position: no shape changes, only their own materials.
  const cut=(name,z0)=>{
    const m=get(name),g=m.geometry,P=g.attributes.position,I=g.index,rest=[],mine=[[],[],[]];
    const where=i=>{const x=P.getX(i),y=P.getY(i);return P.getZ(i)<(Math.abs(x)<=.66?z0:.7)||y<.3||y>2.26?-1:x<-.66?0:x>.66?2:1};
    for(let i=0;i<I.count;i+=3){
      const t=[I.getX(i),I.getX(i+1),I.getX(i+2)],k=where(t[0]);
      (k>=0&&where(t[1])===k&&where(t[2])===k?mine[k]:rest).push(...t);
    }
    m.geometry=g.clone();m.geometry.setIndex(rest);
    return mine.map(index=>{
      if(!index.length)return null;
      const h=new T.BufferGeometry();for(const n in g.attributes)h.setAttribute(n,g.attributes[n]);h.setIndex(index);
      const o=new T.Mesh(h,m.material.clone());o.name='Console section';o.receiveShadow=true;m.add(o);
      return {m:o.material,paint:o.material.color.clone(),glow:o.material.emissive.clone(),power:o.material.emissiveIntensity,count:index.length/3};
    });
  };
  const shell=cut('Pedestal_Enamel',1.28),lights=['Pedestal_LED','Pedestal_Fluid'].map(n=>cut(n,1.28)),BLUE=new T.Color(.03,.62,.85),soot=new T.Color(.1,.085,.08);
  // The red handwheel is a movable child, outside the three panel cuts.
  const wheel=own('Valve_Enamel'),wheelPaint=wheel.color.clone();
  function console3(s){
    if(!s.panels)return;
    // The first actual break supplies the contactor. Use the same
    // rupture age on a retry, including an outstanding return.
    const supply=s.ascent&&s.supplies?.find(q=>q.reply===s.panels[1]);
    const power=!s.ascent||s.panels[1].dead?1:supply?T.MathUtils.smoothstep(supply.t,0,.36):0;
    wheel.color.copy(wheelPaint).multiplyScalar(.16+.84*power);
    s.panels.forEach((q,i)=>{
      const live=s.lit&&(!s.roof||i===1);
      const v=shell[i],burn=q.dead?Math.min(1,q.t/.5):0,short=q.dead&&q.t<1.4&&Math.sin(q.t*70)>.1,beat=.5+.5*Math.sin(s.time*(q.aimed?26:5)+i*.7);
      if(v){
        v.m.color.copy(v.paint);v.m.color.r*=1-burn*(1-soot.r);v.m.color.g*=1-burn*(1-soot.g);v.m.color.b*=1-burn*(1-soot.b);
        if(power<1)v.m.color.multiplyScalar(.25+.75*power);
        // Live sections breathe blue while grenades are the way in. One about to be hit flutters.
        v.m.emissive.copy(BLUE);v.m.emissiveIntensity=short?1.6:q.dead||!live?0:q.aimed?.25+.8*beat:.08+.3*beat;
      }
      for(const n of lights){
        const l=n[i];if(!l)continue;
        l.m.emissiveIntensity=power*l.power*(short?2.2:q.dead?0:live?1+.9*beat:s.roof&&!s.panels[1].dead?.12:1);
        l.m.color.copy(l.paint).multiplyScalar(q.dead&&!short?.12:.25+.75*power);
      }
    });
  }
  return {sections:shell,sockets:{hand,core:get('Core'),nozzle,under,face,chipMount},joint:limb.elbow,solved:0,update(dt,s){
    slot.visible=!!s.ascent;const cine=s.cinema,ct=cine?.t??0,reach=s.arm?.k>0,wrecked=s.hits>0,last=s.finale?.on?s.finale:null,heat=last?[1,.55,0][last.quench]:0;
    skin.forEach((m,i)=>m.color.copy(paint[i]).multiply(wrecked?char:WHITE).multiplyScalar(last?.arm?.4:1));console3(s);
    let lost=0;
    s.supplies?.forEach((q,i)=>{
      const k=q.dead?Math.min(1,q.t/.6):0;lost+=k;
      for(const {m,paint:c} of fed[i])m.color.setRGB(c.r*(1-k*(1-dull[0])),c.g*(1-k*(1-dull[1])),c.b*(1-k*(1-dull[2])));
    });
    // Carry the ram's amber/white contact change onto the side of the
    // chamber. Its thin muzzle rim is edge-on from the entry stair.
    teal.emissive.setHex(s.ascent&&s.mode==='dazed'?(s.contact?0xfffbdc:0xff7909):0);
    const cuff=s.ascent?ringPaint:legacyCuff;if(s.mode==='dazed'&&Math.sin(s.time*10)>-.2)cuff.emissive.setRGB(1,.42,.02);else if(last&&!last.arm)cuff.emissive.setRGB(.75+.25*Math.sin(s.time*17),.2,.01);else cuff.emissive.setRGB(0,0,0);
    // Bleed off the last pressure while braced. The slump and exposed
    // core have one start time, shared with the floor band and hit test.
    const down=s.ascent&&s.mode==='defeated',brace=s.ascent&&(s.mode==='spent'||s.mode==='exposed'&&!s.open);
    const struck=s.coreHitAge!=null;
    if(struck)coreRecoil(s.coreHitAge,s.hits===3,impact,freeArm);
    const goal=struck?impact:brace?BODY.brace:s.ascent&&s.mode==='quench'&&last?.quench===2?BODY.recoil:BODY[s.mode]??BODY.idle;
    const k=1-Math.exp(-(RATE[s.mode]??5)*dt),to=(v,g,q=k)=>v+(g-v)*q;
    for(const n of KEYS)now[n]=to(now[n],goal[n]);
    for(const n of ['R','L']){
      const a=arms[n],slack=down||n==='L'&&wrecked&&!reach&&s.mode!=='defeated';
      const b=struck?(n==='R'?freeArm:ARMS.trail):ARMS[slack?'limp':goal[n]];
      const rate=struck&&n==='L'?1-Math.exp(-42*dt):k;
      for(const j of ['upper','fore','palm','finger'])for(let i=0;i<3;i++)a[j][i]=to(a[j][i],b[j][i],rate);
      a.grip=to(a.grip,b.grip);a.spread=to(a.spread,b.spread);
    }
    // Yaw stops where the approved rig stops. The head carries the rest.
    // Reaching out, the turntable carries the whole body round behind the arm and he watches his own fist.
    const wide=reach?78:Math.max(26,Math.abs(now.yaw)),daze=s.mode==='dazed'||s.mode==='stuck';
    const track=cine?0:reach?s.arm.a*DEG:['exposed','hit','defeated','spent','quench'].includes(s.mode)?0:s.yaw*DEG;
    const turn=reach?s.arm.turn*DEG:T.MathUtils.clamp(track,-26,26),q=1-Math.exp(-(reach?13:5)*dt);
    const heave=s.mode==='sweep'?-4*s.arm.dir:s.mode==='turn'?7*s.arm.dir:0;
    now.yaw=struck?to(now.yaw,impact.yaw):to(now.yaw,turn,q);
    const glance=cine&&s.mode==='cinemaRecognize'?(ct<4.48?-8:ct<5.05?23:ct<5.65?-23:10):cine&&s.mode==='cinemaOverload'?-12+10*Math.sin(ct*5):0;
    now.look=struck?to(now.look,impact.look):to(now.look,cine?glance:daze?24*Math.sin(s.time*2.6):T.MathUtils.clamp(track-turn,-38,38),q);
    now.heave=to(now.heave,cine?(s.mode==="cinemaReel"?7*Math.sin(ct*18)*Math.exp(-ct*2):s.mode==="cinemaOverload"?4.6*Math.sin(ct*23):0):heave,1-Math.exp(-10*dt));
    const off=s.mode==='defeated',weak=s.mode==='exposed'&&!brace||s.mode==='dazed';
    const jolt=s.flash>.2?Math.sin(s.time*55)*s.flash*(struck ? .38 : 1):0;
    const breathe=off?0:Math.sin(s.time*(weak?5:1.7));
    // Sunlit fluid used to look full even with its lamp out. Keep the
    // first two pressure losses visible above the shoulders during combat.
    tanks.forEach((m,i)=>{
      const spent=s.roof&&s.hits>i;
      m.color.copy(fluid[i]);
      if(spent){m.color.multiplyScalar(.23);m.emissive.copy(full).multiplyScalar(.045);return}
      m.emissive.copy(full).multiplyScalar(off?.06:s.hits>i?.1+(Math.sin(s.time*23+i)>.93?.7:0):1);
    });
    for(const m of eyes)m.emissiveIntensity=lit*(off?.04:weak?(Math.sin(s.time*20)>0?1:.25)*(last?.45:1):s.mode==='spent'?Math.max(.08,1-last.t/1.4)*(Math.sin(s.time*27)>0?1:.3):s.mode==='overload'?1.7:(1-.2*lost)*(lost&&Math.sin(s.time*31)*Math.sin(s.time*7.3)>.8?.2:1));
    // The pedestal need not be drawn to see the visor or the reaching arm.
    const film=cine?.wideFilm&&!cine.exploded;
    if(!film)reaction=null;
    if(!film&&(seen<=0&&!reach&&!out||!dt&&this.solved)){chest(s,dt);return;}
    seen--;this.solved++;
    if(film&&ct<cine.blueAt&&!reaction){
      // side() reuses the wrist quaternion, but the launch pose must stay fixed.
      if(previous)previous.R.wrist=previous.R.wrist.clone();
      reaction={start:previous??{...BODY.exposed,yaw:0,look:0,R:right(ARMS.slump)},
        open:right(ARMS.recoil),fold:right(ARMS.confused),turn:new T.Quaternion(),
        reach:right({upper:[.8,-.18,.61],fore:[-.12,.16,1],palm:[-.18,-.95,.15],finger:[-.12,.16,.97]})};
    }
    // The exposed palm starts facing nearly backwards. Limit the turn
    // through this reversal before side() overwrites the last wrist pose.
    const limitPalm=struck||s.recoil&&s.hits===1;
    if(limitPalm)palm.copy(wrist.R);
    const body={turn:wide,yaw:now.yaw,look:now.look,lean:now.lean+(weak||off?0:4*s.lean+1.5*s.hits+2*lost)+.5*breathe,bank:now.bank*(s.mode==='jolt'||s.mode==='choke'?s.side||.3:1)+now.heave+7*jolt+(s.mode==='overload'?2.5*Math.sin(s.time*31):0),nod:now.nod+breathe+5*jolt+(cine&&s.mode==="cinemaRecognize"?5*Math.sin(ct*2.8):cine&&s.mode==="cinemaOverload"?3*Math.sin(ct*20):0),
      lift:now.lift+.012*breathe,brow:now.brow,exposed:weak?now.exposed*(.62+.38*Math.sin(s.time*11)):Math.max(now.exposed*(last?.quench===2?.2:1),heat*(.8+.2*Math.sin(s.time*(9+8*heat)))),R:side('R',-1),L:side('L',1)};
    // Draw the bottle out clear of the helmet as the mark locks. Settle
    // back on the authored release pose before the socket hands it off.
    if(s.roof&&s.lit&&s.mode==='load'){
      const wind=T.MathUtils.smoothstep(s.windup,.12,.54)*(1-T.MathUtils.smoothstep(s.windup,.78,1));
      body.R.fore[0]-=.34*wind;
      body.R.upper[1]+=.22*wind;
      body.R.fore[2]-=.18*wind;
    }
    if(limitPalm)body.R.wrist.copy(palm.rotateTowards(body.R.wrist,(s.recoil?12:15)*dt));
    if(film&&ct<cine.blueAt)followChip(body,cine,reaction);
    if(s.recoil&&s.recoil.t<(s.hits===1 ? .9 : .6))strikeRecoil(body,turntable,s.recoil,s.hits);
    else if(turntable.rotation.order!==turnOrder||turntable.rotation.x||turntable.rotation.z)turntable.rotation.set(0,0,0,turnOrder);
    if(!film)previous=body;
    pose(body);
    extend(s.arm,s.ascent);
    if(s.ascent){
      // The telescoping assembly is lost at the elbow in the water burst.
      // Leave the scorched shoulder hanging after the flash, even on victory.
      limb.elbow.visible=!last?.arm;
      eyes.forEach((m,i)=>{
        if(off){m.emissiveIntensity=0;m.color.setHex(0x14212a)}
        else {m.color.copy(eyePaint[i]);m.emissive.copy(eyeGlow[i])}
        eyeMeshes[i].geometry=cine&&!off&&ct>cine.blueAt+.16?friendlyGeo[i]:angryGeo[i];
        if(cine&&!off){const k=T.MathUtils.smoothstep(ct,cine.blueAt,cine.blueAt+.38);m.color.copy(eyePaint[i]).lerp(friendlyEye,k);m.emissive.copy(eyeGlow[i]).lerp(friendlyGlow,k);
          m.emissiveIntensity=lit*(ct<cine.blueAt?(.55+.43*Math.abs(Math.sin(ct*13))):s.mode==='cinemaOverload'?(.12+.9*Math.abs(Math.sin(ct*31))):1.08)}

      });
    }
    chest(s,dt);
  }};
}

export function createWardenRig(parent){
  const root=group(parent);root.name='Summit Warden';
  const plain=standIn(root);let live=plain;
  // Stable sockets: whatever is parented here moves across with the model.
  const sockets={hand:group(plain.sockets.hand),core:group(plain.sockets.core)};
  const out={root,sockets,ready:false,update(dt,s){live.update(dt,s)}};
  parkAsset('SummitWarden',model=>{
    root.add(model);
    try{
      const next=driver(model);
      next.sockets.hand.add(sockets.hand);next.sockets.core.add(sockets.core);
      root.remove(plain.root);live=next;out.joint=next.joint;out.nozzle=next.sockets.nozzle;out.under=next.sockets.under;out.face=next.sockets.face;out.chipMount=next.sockets.chipMount;out.ready=true;out.stats=next;
    }catch(error){root.remove(model);throw error}
  },'0.1127.0-arenaA');
  return out;
}
