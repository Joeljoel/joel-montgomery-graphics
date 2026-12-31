import {fullIdle,idleEpisode,applyRarePose} from './rare-idles.js?v=0.689.0-dev';
import {danceFloor,discoPose} from './disco-pose.js?v=0.1356.0-dev';
import {summitRider} from './summit-ride-pose.js?v=0.1608.0-dev';
// Visual pose only. The simulation owns movement, contact times and facing.
const tau=Math.PI*2;
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const smoothed=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)};
const pulse=(t,start,end)=>t<=start||t>=end?0:Math.sin(Math.PI*(t-start)/(end-start));

// Splash entrance, seconds after the cut at 31.8. Shared by the pose, lens and paint.
// Slow coil, .2 s strike, stillness, then release on the battle downbeat at 3.35.
export function entryBeats(age){
  const t=age-31.8,r=(a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
  const soft=u=>u*u*(3-2*u),ease=(a,b)=>soft(r(a,b));
  // Leave hard, peak early, brake late. The echo carries momentum past the
  // mark and dies with zero speed, so the held frame is truly still.
  const whip=(a,b)=>soft(1-(1-r(a,b))**1.7);
  const echo=(a,b)=>{const u=r(a,b);return Math.sin(Math.PI*u)*(1-u)**2};
  const u=r(0,.95),spin=r(3.42,3.92);
  return {t,spin,
    coil:ease(0,.86),                                   // sink and wind away from the strike
    back:ease(.20,.74),backLift:Math.sin(Math.PI*r(.20,.74)),
    step:whip(.92,1.12),stepLift:Math.sin(Math.PI*r(.92,1.12)),
    torso:whip(.93,1.15),trail:whip(.96,1.20),lead:whip(.99,1.23),
    jolt:echo(1.12,1.34),carry:echo(1.22,1.44),
    beckon:ease(1.40,1.48)*(1-ease(1.48,1.62)),
    glare:ease(1.04,1.18)*(1-ease(3.36,3.46)),
    load:ease(3.35,3.42)*(1-ease(3.42,3.56)),           // one last wind, opposite the spin
    hold:1-ease(3.42,3.58),legs:1-ease(3.56,4.0),
    push:.35*u+.65*u*u,surge:1-(1-r(.95,1.36))**3,
    dive:ease(3.35,3.55),swing:whip(3.41,4.2),
    paint:r(1.66,2.12)**1.5,clear:r(2.94,3.34)**1.7};
}

export function animateRobot(rig){
  const {root,pivot,body,head,eyes,limbs,lamp,chassis}=rig;
  const weights={},episode=idleEpisode(),disco=discoPose(rig),rider=summitRider(rig);
  let rareWasSuppressed=false;
  const tilt=body.quaternion.clone(),axis=body.position.clone();
  let yaw,previous,swimPhase=0,phase=0,idle=0,lead=1,launchAge=1,spin=0;
  let coast=null,spinTrace=null,backFloatSince=null,backFloat=0,swimArmed=false;
  const aim=body.position.clone(),hangs=body.position.clone().set(0,-1,0),aimed=body.quaternion.clone();
  let release=null;
  let pressing=0,pressed=null;
  // ZXY arms: pitch, twist, outward swing, then elbow bend and forearm roll.
  // Right gathers at the chest, then opens palm-up toward the lens. Left sweeps
  // out behind the shoulder as its counterweight.
  const gather={'-1':[-.62,-.50,-.90,-1.32,-.35],1:[-.22,.42,.90,-1.18,.20]};
  const invite={'-1':[-.70,-1.25,-1.45,-.52,-1.30],1:[-.28,1.25,1.20,-.62,.35]};
  const turnTo=body.rotation.clone(),mixed=body.quaternion.clone(),tilted=body.quaternion.clone();
  let entered=false;
  function entryStance(age){
    const b=entryBeats(age),{coil,torso,hold,legs,load,carry,jolt}=b;
    const settled=smoothed(b.t/.12)*(1-smoothed((b.t-4.02)/.16));
    const low=(mix(.045*coil,.125,b.step)+.05*jolt+.035*load)*legs;
    const px=(.050*coil-.026*b.step)*legs,pz=(-.030*coil-.022*b.step+.03*carry)*legs;
    pivot.position.x=mix(pivot.position.x,px,settled);
    pivot.position.y=mix(pivot.position.y,.65-low,settled);
    pivot.position.z=mix(pivot.position.z,pz,settled);
    body.position.y=mix(body.position.y,-.215,settled*hold);
    // Add yaw to the running spin. Replace pitch and roll so breathing stops in the hold.
    const yaw=(-.36*coil*(1-torso)+.58*torso+.20*jolt)*hold+.30*load;
    const still=settled*hold;
    body.rotation.x=mix(body.rotation.x,.07*coil*(1-torso)+.13*torso+.10*jolt+.05*load,still);
    body.rotation.z=mix(body.rotation.z,-.05*coil*(1-torso)+.085*torso,still);
    body.rotation.y+=yaw;
    head.rotation.x=mix(head.rotation.x,.10*coil*(1-torso)-.02*torso-.07*jolt,still);
    head.rotation.y=mix(head.rotation.y,-.97*yaw,still);
    head.rotation.z=mix(head.rotation.z,.04*coil*(1-torso)-.10*torso,still);
    head.position.y=mix(head.position.y,.739-.035*jolt,still);
    for(const eye of eyes){
      eye.scale.x=mix(eye.scale.x,1+.16*b.glare,still);
      eye.scale.y=mix(eye.scale.y,1-.44*b.glare+.10*load,still);
    }
    for(const limb of limbs){
      const {side,arm,elbow,leg,knee,ankle}=limb,right=side<0;
      const go=right?b.lead:b.trail,over=(right?carry:.6*carry),flick=right?b.beckon:0;
      const weight=smoothed((b.t-.03)/.42)*hold,from=gather[side],to=invite[side];
      mixed.setFromEuler(turnTo.set(from[0],from[1],from[2],'ZXY'));
      mixed.slerp(aimed.setFromEuler(turnTo.set(to[0]-.10*over,to[1],to[2],'ZXY')),go);
      arm.quaternion.slerp(mixed,weight);
      mixed.setFromEuler(turnTo.set(from[3],from[4],0,'XYZ'));
      mixed.slerp(aimed.setFromEuler(turnTo.set(to[3]+.42*over-.20*flick,to[4],0,'XYZ')),go);
      elbow.quaternion.slerp(mixed,weight);
      arm.scale.y=mix(arm.scale.y,1.2-.06*coil*(1-go)+(right?.17:.10)*go+.20*over,weight);
      // Existing glove hook: negative opens the claw, one dry curl beckons.
      limb.discoGrip=weight*(.16*coil*(1-go)-(right?.26:.18)*go+.62*flick);
      // Solve each sole from its floor mark. The rear boot steps out during
      // the coil; the front boot stamps on the strike.
      const step=right?b.step:b.back,lift=(right?.080*b.stepLift:.026*b.backLift);
      const out=side*(.130+(right?.125:.165)*step*legs)-px;
      const ahead=(right?.135:-.155)*step*legs-pz,down=.2696-low-lift;
      const lateral=out-side*.118,plane=Math.hypot(down,lateral),span=Math.hypot(plane,ahead);
      const link=Math.max(.153,span*.503),bend=Math.acos(Math.min(1,span/(2*link)));
      leg.position.set(mix(leg.position.x,side*.118,settled),mix(leg.position.y,-.207,settled),mix(leg.position.z,0,settled));
      knee.position.y=ankle.position.y=mix(knee.position.y,-link,settled);
      mixed.setFromEuler(turnTo.set(-Math.atan2(ahead,plane)-bend,0,Math.atan2(lateral,down),'ZXY'));
      leg.quaternion.slerp(mixed,settled);
      knee.rotation.x=mix(knee.rotation.x,2*bend,settled);
      // Undo the leg at the ankle: flat sole, toes opened outward.
      tilted.setFromEuler(turnTo.set(2*bend,0,0,'XYZ'));mixed.multiply(tilted).invert();
      tilted.setFromEuler(turnTo.set(right?-.22*b.stepLift:0,side*(right?.16:.52)*step*legs,0,'YXZ'));
      ankle.quaternion.slerp(mixed.multiply(tilted),settled);
    }
  }
  let offsetX=0,offsetZ=0,previousSpeed=0,braking=0,crankAngle=0,chuteAngle=0;
  return (p,s,smooth)=>{
    const time=s.time,dt=Math.min(.08,Math.max(0,s.stillShot?s.elapsed:time-(previous?.time??time)));
    const fresh=!previous||previous.resetId!==s.resetId||
      (previous.walking&&!s.admission&&previous.gait>(s.gait??0));
    // Remove the trail immediately. Ease just the outgoing rotations back
    // to the live pose, never the stretched gloves or world transform.
    if(fresh||!s.shotBase)release=null;
    else if(!previous.shotBase){
      if(previous.twisting)release={age:0,joints:[pivot,body,...limbs.flatMap(l=>[l.arm,l.elbow])].map(o=>[o,o.quaternion.clone()])};
      coast=spinTrace=null;
    }
    const speed=s.stillShot||s.openingWonder!=null||s.openingNotice!=null?0:s.transfer?.approach>0?6:s.buttonPress?.approach>.01?s.buttonPress.pace:Math.hypot(p.vx,p.vz);
    const contact=s.grip||s.vault;
    const grounded=!s.airborne&&s.flight==='ordinary';
    const swim=s.flight==='submerged',floating=s.flight==='float'&&!s.raft;
    const dive=s.flight==='dive',hurt=s.flight==='hurt';
    const air=s.airborne&&!contact&&!dive;
    if(fresh){
      yaw=p.face;offsetX=offsetZ=swimPhase=phase=idle=braking=spin=0;
      launchAge=1;previousSpeed=speed;lead=1;coast=spinTrace=backFloatSince=null;backFloat=0;swimArmed=false;
    }
    // A quiet swimmer can roll onto his back; the movement controller never waits for the pose.
    if(s.floatRest==='idle')backFloatSince??=time;
    else backFloatSince=null;
    const relaxing=backFloatSince!==null&&time-backFloatSince>=2;
    backFloat=s.floatRest?Math.max(0,Math.min(1,backFloat+dt*(relaxing?1/.56:-1/.18))):0;
    // Frame-rate independent blends allow a new action to interrupt any pose.
    function blend(name,target,rate=18){
      const value=fresh?target:mix(weights[name],target,1-Math.exp(-rate*dt));
      weights[name]=value;
      return value;
    }
    if(!fresh&&air&&p.vy>2&&(!previous.air||s.flight!==previous.flight||p.vy>previous.vy+3)){
      launchAge=0;
      lead=s.flight==='double'||speed<1?-lead:Math.cos(phase)>0?1:-1;
    }
    launchAge+=dt;
    const travel=fresh?0:Math.max(0,(s.gait??0)-previous.gait);
    const lastGait=fresh?s.gait:previous.gait;
    previous={shotBase:s.shotBase,twisting:!!(s.attack||coast),air,flight:s.flight,vy:p.vy,time,resetId:s.resetId,gait:s.gait??0,walking:!!s.admission};
    const delta=shortest(p.face-yaw);
    yaw+=delta*(1-Math.exp(-dt*(contact||s.dashTime>0||s.buttonPress?38:22)));
    const bank=blend('bank',Math.sin(delta)*Math.min(1,speed/4),14);
    const drill=!!s.corkscrew;
    const barrel=drill?smooth(s.diveTime/.165):0;
    const roll=drill?tau*(1.4*s.diveTime+4.1*Math.max(0,s.diveTime-.1)):0;
    const rocket=s.mega&&s.flight==='rebound'?pulse(s.moveAge,0,.34):0;
    const spinAge=!drill&&s.attack>0?1-s.attack/s.spinDuration:0;
    // Negative local Y turns clockwise from overhead. Holds stop the
    // attack clock near .5 and advance extraTurns instead. Finish at a
    // whole turn, consuming any fractional remainder only after release.
    const extra=spinAge>0?s.extraTurns||0:0;
    const spinPhase=smooth((spinAge-.10)/.88);
    const tail=smooth((spinAge-.55)/.43);
    let turns=spinPhase+extra+(Math.floor(extra+.78)-extra)*tail;
    // Dizzy limit: the controller stops advancing extraTurns at once. Carry
    // the measured yaw rate on, decaying into a whole turn, so the body winds
    // down out of the spin instead of stopping dead before the tumble.
    if(spinAge>0&&!s.overheated&&!coast){
      const rate=spinTrace&&dt>0?(turns-spinTrace.turns)/dt:0;
      spinTrace={turns,rate:mix(spinTrace?.rate||0,rate,.35)};
    }
    let stag=0,coastAge=0;
    // The dizzy fall inherits the spin. A jump, hit or water entry cancels it.
    if(coast&&!s.overheated&&(!s.dazed||s.flight==='hurt'))coast=spinTrace=null;
    if(coast)coast.age+=dt;
    if(!coast&&s.overheated&&spinTrace&&spinTrace.rate>1.2){
      // Continue from the last held frame so the first wound-down step matches.
      const from=spinTrace.turns,D=Math.ceil(from+spinTrace.rate*.55/3)-from;
      coast={from,D,m:spinTrace.rate*.55,age:dt};
    }
    if(coast){
      coastAge=coast.age;
      // Hermite: leave at the measured rate, land on a whole turn at rest.
      const u=Math.min(1,coastAge/.55);
      turns=coast.from+coast.m*(u*(1-u)*(1-u))+coast.D*u*u*(3-2*u);
      stag=smooth(coastAge/.1)*(1-smooth((coastAge-.3)/.25));
      if(u>=1)coast=spinTrace=null;
    }else if(!s.attack&&!s.dazed)spinTrace=null;
    const wind=pulse(spinAge,0,.26);
    const sweepOut=smooth((spinAge-.1)/.21)*smooth((.97-spinAge)/.21);
    const snap=pulse(spinAge,.8,1);
    const flare=smooth((spinAge-.18)/.23)*smooth((.89-spinAge)/.24);
    const tip=s.tumble||0,age=s.tumbleAge||0;
    const forward=smooth(((s.tumbleSpeed||0)-.3)/1.4);
    const rollPhase=Math.min(1,age/.4),tuckRoll=Math.sin(Math.PI*rollPhase);
    const sideFall=tip*(1-forward);
    const dizzy=blend('dizzy',s.dazed?1:0,14);
    const pose=blend('hero',s.hero?1:0,36);
    const reelPhase=s.transfer?.kind==='reel'?s.transfer:null;
    const liftAt=reelPhase?.liftAt||.25,ru=reelPhase?.u||0;
    const reelBend=reelPhase?smooth(ru/(liftAt*.63))*(1-smooth((ru-liftAt*.60)/(liftAt*.70))):0;
    const squat=blend('squat',Math.max(s.crouch||s.hero?1:0,.81*reelBend),25);
    const fit=s.raft?.ringFit||0;
    const waterSeat=s.raft?.seat||0;
    const seat=waterSeat*(1-fit);
    const ringCarry=blend('ringCarry',s.raft&&!s.attack?1-waterSeat:0,20);
    // Seated on a moulded play chute: tip with its floor, then stand at the lip.
    const seated=s.chutePitch!=null;if(seated)chuteAngle=s.chutePitch;
    const chute=blend('chute',seated?1:0,22);
    const slide=blend('slide',s.slide>0||s.flume||seated||seat>.5?1:0,24);
    const riding=blend('riding',s.flume||seated?1:seat,18),flying=blend('flying',s.soaring?1:0,13);
    const palmBody=blend('palmBody',s.palmBody?1:0,19);
    const faultAge=s.worksStartle||0;
    const jolt=blend('worksStartle',faultAge?smooth(faultAge/.095)*(1-smooth((faultAge-.17)/.36)):0,28);
    const catchStep=jolt*Math.sin(Math.min(1,faultAge/.47)*Math.PI*1.6);
    // A plug-in lifts and pushes with the same forward reach as setting a battery in place.
    // v0.374 cable reel: arms only, a big circular crank in the spirit of the spin's sweep. The
    // body, head and facing stay put, and the hands are not carrying while it winds.
    const reeling=s.transfer?.kind==='reel';
    const tr=reeling?null:s.transfer,place=tr?.kind==='place'||tr?.kind==='insert';
    const handling=tr?Math.sin(Math.PI*tr.u):0;
    const cargo=blend('cargo',reeling?smooth((ru-.73)/.19):tr?.kind==='grab'?smooth(tr.u/.38):s.carrying||tr?1:0,26);
    const reelHaul=reeling?Math.max(0,(ru-liftAt)/(1-liftAt)):0;
    const crank=blend('crank',reeling?1-smooth((ru-.88)/.12):0,reeling?30:16);
    if(reeling)crankAngle=tau*s.transfer.turns*reelHaul;
    const surf=blend('surf',s.skim>0&&!s.raft||s.grinding?1:0,21);
    // The stance turns sideways. Put the boots along the rail, one ahead
    // of the other, and adjust their height when reversing on an incline.
    const grind=blend('grind',s.grinding?1:0,29);
    const grade=blend('grade',(s.grinding?.grade||0)*Math.cos(yaw),28);
    const run=blend('run',grounded&&!seated&&!s.dazed&&!s.slide&&!s.grinding?Math.min(1,speed/4.5):0,grounded?19:26);
    const sprint=blend('sprint',grounded&&!s.slide&&!s.grinding&&s.sprinting?smooth(speed/8):0);
    // Ease into a forward sprint with the head counter-rotated for a steady gaze.
    const lean=blend('sprintLean',sprint,4);
    const water=blend('water',swim||floating?1:0,14);
    const wall=blend('wall',contact?1:0,contact?24:19);
    const brace=s.grip?smooth((1-s.grip.time)/.14):0;
    const catchPose=s.grip?pulse(1-s.grip.time,0,.215):0;
    const reach=blend('reach',air?smooth(p.vy/6):0,26);
    const fall=blend('fall',air?smooth(-p.vy/6):0);
    const jump=blend('jump',air?1:0,26);
    const float=blend('float',floating?1:0,16);
    const ease=blend('idle',grounded&&speed<.35?1:0,9);
    const recoil=blend('hurt',hurt?1:s.pitFall?.72:0,24);
    const kick=blend('kick',s.flight==='kick'?1-smooth(launchAge/.35):0,32);
    const dance=danceFloor(s.club,p,s,smooth);
    if(!s.mineControl&&!dance&&!s.buttonPress&&!s.openingAge&&!s.raft&&!s.fitAmount&&!s.carrying&&grounded&&speed<.22&&!s.attack&&!s.crouch&&!s.dazed&&!s.hero&&!s.grinding&&!s.slide)idle+=dt;
    else idle=0;
    const choice=fullIdle(s.equippedOutfit);
    const rare=episode(choice,!!(idle>0&&choice&&s.rareAllowed?.(choice)),dt,s.resetId);
    if(rareWasSuppressed&&!rare?.suppress)idle=0;
    rareWasSuppressed=!!rare?.suppress;
    const sitBlend=blend('sit',rare?.suppress?0:smooth((idle-7.65)/.62),26),sit=s.mineControl?0:sitBlend;
    rig.pocket(sit,rare?.suppress?0:idle,time,s.equippedHead);
    const look=ease*(pulse(idle%8,1.6,3.5)-.73*pulse(idle%8,3.6,5.3));
    const breath=Math.sin(time*3.45)*ease;
    braking=Math.max(braking*Math.exp(-dt*10),grounded?(previousSpeed-speed)/Math.max(dt,.008)/140:0);
    previousSpeed=speed;
    const brake=Math.min(1,braking+Math.sin(Math.PI*s.brakeTime/.14));
    const dashAge=s.dashDuration-s.dashTime;
    const dash=smooth(s.dashTime/.089)*smooth(dashAge/.055);
    const burst=blend('burst',dash,64);
    const dashLoad=pulse(dashAge,0,.052);
    const jetStretch=burst*(.14+.15*pulse(dashAge,.032,.15));
    // Fold during the existing hover, then shoot feet-first towards the floor.
    const tuck=dive?smooth(s.diveTime/.085)*(1-smooth((s.diveTime-s.hangDuration+.025)/.055)):0;
    const pound=blend('pound',dive?smooth((s.diveTime-s.hangDuration+.022)/.052):0,58);
    const diveCurl=blend('curl',tuck,48);
    const diveAngle=blend('swimAngle',swim?(s.plunge.lift?-.68:1.52*Math.cos(Math.PI*s.plunge.age/s.plunge.duration)):0,23);
    const flip=s.flipTime>0?1-s.flipTime/.72:1;
    const curl=Math.sin(Math.PI*flip)**2;
    // Accelerate through the tucked middle of a somersault, then open out.
    if(s.flipTime>0)spin=s.combo===4?0:tau*smooth(flip);
    else spin=shortest(spin)*Math.exp(-dt*24);
    const double=blend('secondJump',s.flight==='double'?pulse(launchAge,0,.42):0,38);
    // Carry the leading knee through weightlessness, then reach for the ground.
    const hang=jump*(1-reach)*(1-fall)*(1-burst)*(1-recoil)*(1-curl);
    const bound=reach+.68*hang;
    const takeoff=air&&!hurt&&!s.impact?pulse(launchAge,0,.057):0;
    const push=pulse(launchAge,.026,.221)*reach*(s.mega?1.32:1);
    const load=s.landingForce*(1-smooth(s.landingAge/.108));
    const rebound=s.landingForce*pulse(s.landingAge,.068,.235);
    const settle=s.landingForce*pulse(s.landingAge,.205,.35);
    const compression=load-.34*rebound+.11*settle;
    // One cycle covers both steps. Stance lasts until the boot reaches the
    // back of its planted travel. The remainder includes a real flight phase.
    // Add distance mostly in flight. Keeping plant travel separate keeps
    // the sole moving at ground speed without overextending the legs.
    // On the admission walk one boot stays down through each
    // weight transfer. Keep the normal run's airborne beat out of it.
    const walking=s.admission;
    const cycle=walking?2*walking.stepLength:mix(1.98,3.38,sprint);
    const plantDistance=walking?cycle*.5:mix(1.98*.274,.64,sprint);
    // Start admission with both feet level. Anchor both samples to
    // distance so the mid-stance cuts don't depend on render rate.
    const fromPhase=walking?(.25+lastGait/cycle)*tau:phase;
    const nextPhase=walking?(.25+s.gait/cycle)*tau:phase+travel*tau/cycle;
    const foot=grounded&&!seated&&run>.24&&!s.grinding&&!s.slide&&s.landingAge>.085&&
      Math.floor(nextPhase/Math.PI)!==Math.floor(fromPhase/Math.PI);
    phase=nextPhase%tau;
    const stride=phase/tau;
    const stance=plantDistance/cycle;
    const beat=(stride%.5)*2;
    const absorb=run*pulse(beat,0,stance*2);
    const flightArc=run*pulse(beat,stance*2,1);
    const drive=run*pulse(beat,stance,.76);
    const strideWeight=run;
    const step=Math.cos(phase+.21)*strideWeight,pass=Math.sin(phase)*strideWeight;
    const bounce=(.026+.046*sprint)*flightArc;
    const bob=-.019*absorb+.003*drive;
    // A continuous cycle carries the idle scull into a travelling crawl.
    // Let the existing skim, jet, attack and seated poses take priority.
    const belly=blend('belly',s.breaker?1:0,s.breaker?15:13);
    const paddling=floating&&!s.skim&&!s.attack&&!s.waterJet;
    const paddle=blend('paddle',paddling?1:0,18);
    const effort=smooth(Math.min(1,Math.max(0,(speed-.35)/3.55)));
    const crawl=blend('crawl',paddling?effort:0,9)*paddle;
    const tread=paddle-crawl;
    // Entry is the recovering hand crossing into the visible pull arc.
    // Keep its edge on the actual crawl phase, including a wrap; no audio clock.
    const nextSwim=swimPhase+(paddle>.001?dt*tau*(.65+.42*effort):0);
    const entry0=Math.floor((swimPhase-.24)/Math.PI),entry1=Math.floor((nextSwim-.24)/Math.PI);
    const strokeOn=!!(paddling&&s.swimPropelling&&!s.airborne&&crawl>.31);
    const hand=swimArmed&&strokeOn&&entry1!==entry0?(entry1%2===0?1:-1):0;
    swimArmed=strokeOn;swimPhase=nextSwim%tau;
    const stroke=Math.sin(time*8.6)*water*(1-paddle);
    // Keep the shell rigid through the stride. Let the knees and ankles
    // absorb contact, reserving large shape changes for attacks and impact.
    const stretch=1-.235*compression-.105*diveCurl+.115*pound*(1-load)
      -.045*takeoff+.066*push-.045*curl-.03*brake-.06*dashLoad;
    const vault=blend('vault',s.vault?smooth(s.vault.age/.18):0,29);
    // Start the reach on approach, before the collision capsule hits the wall.
    // Measure from the actual plane, since the simulation can stop short by a step.
    const face=contact||s.approach;
    let dx=0,dz=0,reachWall=0;
    if(face){
      const {nx,nz,b}=face;
      const distance=nx*(p.x-b.x)+nz*(p.z-b.z)-(nx?b.w:b.d)/2;
      if(contact||face.catchable)reachWall=smooth((.91-distance)/.58)*(1-vault);
      const clearance=mix(.44,.382,wall);
      const correction=Math.max(0,clearance-distance)*(1-vault);
      dx=nx*correction;dz=nz*correction;
    }
    const attach=face?1:1-Math.exp(-dt*22);
    offsetX=mix(offsetX,dx,attach);
    offsetZ=mix(offsetZ,dz,attach);
    const hands=blend('hands',Math.max(reachWall,wall),30);
    root.position.set(p.x+offsetX,p.y+(s.raft?.lift||0),p.z+offsetZ);
    root.rotation.y=2.17*sit+yaw+.81*surf;
    // The glazed Palm bend rolls the full seat around the slide floor.
    root.rotation.z=s.seatRoll||0;
    if(s.seatLift)root.translateY(s.seatLift);
    root.scale.set(1/Math.sqrt(stretch),stretch,1/Math.sqrt(stretch));
    pivot.scale.set(1-.10*burst,1+jetStretch,1-.13*burst);
    pivot.rotation.x=(s.knockRoll||0)+spin+diveAngle+1.49*burst+.83*diveCurl+.38*double-.29*recoil;
    pivot.rotation.y=0;
    // Third is a front tuck, fourth a cartwheel, fifth a twisting somersault.
    const trick=s.flipTime>0?tau*smooth(flip):0;
    if(s.combo===5)pivot.rotation.y+=trick;
    pivot.rotation.z=(s.combo===4?lead*trick:0)+.27*double*lead-.19*kick*lead+.19*recoil*Math.sin(time*24);
    if(drill){
      pivot.rotation.set(2.87*barrel,roll,.24*barrel);
      pivot.scale.set(1-.13*barrel,1+.18*barrel,1-.13*barrel);
    }
    if(swim&&s.plunge.rollTime!=null&&s.plunge.age<.36){
      const u=s.plunge.age/.36,t=s.plunge.rollTime;
      const initial=tau*(1.4*t+4.1*Math.max(0,t-.1));
      const end=tau*(Math.ceil(initial/tau)+1);
      pivot.rotation.set(mix(2.87,diveAngle,smooth(u)),mix(initial,end,u*(2-u)),.24*(1-u));
    }
    const waterKick=blend('waterKick',s.waterJet?Math.sin(Math.PI*Math.sqrt(s.waterJet)):0,42);
    pivot.rotation.x+=.81*waterKick;
    pivot.scale.z*=1+.22*waterKick;
    pivot.position.y=.65+bounce+.155*diveCurl+.09*burst+float*.045*Math.sin(time*5.4)+.12*curl+.035*wall-.048*catchPose;
    // Rotate the upper body about the waist so the planted boot stays put.
    body.position.set(.007*pass,.435-.65-.18*squat-.22*slide-.085*surf+bob+.012*breath-.035*catchPose,0);
    body.rotation.set(.26*run+.20*lean+.03*absorb-.024*drive+.48*squat-.37*slide+.09*surf-.28*brake+.22*load+.35*vault-.105*wall-.13*reach,
      .183*step+.31*lead*bound+.35*look,-.019*pass-.2*bank+.021*breath+.073*wall);
    head.rotation.set(-.32*squat-1.16*burst-.185*run-.13*sprint-.07*lean-.026*absorb+.018*drive-.18*reach+.16*fall+.24*compression+.065*breath+.3*curl,
      -.164*step+.24*wind+.45*look+.33*bank-.62*surf,-body.rotation.z*.49+.011*Math.sin(phase-.6)*run-.12*look);
    if(walking){
      // Look up at the clock, acknowledge the waving guest on the left,
      // then follow the reader light down and lift the visor to the tower.
      const {age:t,reverseAt,insideAt,readerAt}=walking;
      const hello=pulse(t,reverseAt-.65,reverseAt+.56);
      const scan=pulse(t,insideAt-.51,readerAt-.08);
      head.rotation.x+=.15*scan-.27*pulse(t,0,reverseAt)-.18*pulse(t,readerAt,readerAt+1.65);
      head.rotation.y+=.42*scan-.56*hello;
      head.rotation.z+=.09*hello-.07*scan;
    }
    const rollStroke=Math.sin(swimPhase);
    pivot.rotation.x+=1.04*crawl+.12*tread;
    // Sink the shoulders while sculling. The pitched crawl needs less
    // depth to keep the eyes above the surface at the low beat.
    pivot.position.y+=crawl*(.01+.035*Math.cos(2*swimPhase))-.235*tread;
    body.rotation.y-=.26*rollStroke*crawl;
    head.rotation.x-=.82*crawl+.09*tread;
    head.rotation.y-=.18*rollStroke*crawl;
    head.position.y=.739-.015*run+.007*run*Math.cos(2*phase-1.88)-.04*push-.065*diveCurl-.048*load+.022*rebound+.01*breath;
    body.position.y-=.282*sit;
    body.rotation.x=mix(body.rotation.x,-.045,sit);
    head.rotation.x=mix(head.rotation.x,-.19+.07*Math.sin(time*8),sit);
    head.rotation.y*=1-sit;
    // The roll axis follows the final velocity. Curl in flight and settle
    // onto the leading shoulder, keeping a side flop for a stationary spin.
    pivot.rotation.x+=tau*smooth(rollPhase)+1.29*forward*tip;
    // Keep the visor and headwear up as the low arm takes the weight.
    const sideBrace=sideFall*smooth((age-.14)/.23);
    pivot.rotation.z+=1.42*sideFall-.17*sideBrace+.42*tip*forward;
    pivot.position.x=-.43*sideFall;
    pivot.position.z=.31*forward*tip;
    pivot.position.y+=tuckRoll*(.25+.036*Math.min(9,s.tumbleSpeed||0))-.19*tip;
    // Follow the soles up as the lower leg uncurls from the dizzy roll.
    // This is the pose pivot only. Feet and ground contact in game space stay fixed.
    if(age>.54)pivot.position.y+=.49*tip*(1-tip)*smooth((1-tip)/.48);
    pivot.position.y+=.022*sideBrace;
    body.rotation.x+=.45*tuckRoll;
    head.rotation.x+=.57*tuckRoll;
    body.rotation.x+=.58*pose+.17*dizzy;
    body.rotation.z+=.24*dizzy*(1-.78*sideBrace)*Math.sin(time*9)-.21*pose;
    head.rotation.z+=.36*dizzy*Math.sin(time*9-1);
    head.rotation.y+=.43*dizzy*Math.sin(time*7);
    body.rotation.x=mix(body.rotation.x,.06,barrel)-.18*rocket;
    head.rotation.x+=.4*barrel-.22*rocket;
    // Keep the waist seated on the pelvis and the display rigid.
    body.rotation.x*=1-sweepOut;
    body.rotation.z*=1-sweepOut;
    body.rotation.y=body.rotation.y*(1-sweepOut)-tau*turns;
    body.rotation.z+=.22*stag*Math.sin(coastAge*8);
    // v0.428: a short sideways lean as Joelbot slips past a guest (glancing contact).
    body.rotation.z+=.3*blend('npcLean',s.npcLean||0,22);
    body.rotation.x-=.14*stag;
    head.rotation.y+=.14*wind+.12*sweepOut-.1*snap;
    head.scale.set(1,.83,.95);
    const blink=pulse(time%4.7,1.7,1.87)+pulse(time%4.7,3.92,4.04);
    const reaction=(s.openingAge||0)-6.6;
    // His close-up opens on a held beat: a last contented glance, a flicker of notice, then wide eyes.
    // The final sixth opens with the first dark chord, when the story clock moves again.
    const notice=s.openingNotice;
    const shock=reaction<0?0:notice!=null?.30*smooth((notice-.50)/.22)+.54*smooth((notice-.72)/.38):
      (.84+.16*smooth(reaction/.20))*(1-smooth((reaction-4.52)/.28));
    if(reaction>=0&&reaction<4.8){
      const glance=notice==null?0:smooth((notice+.04)/.26)*(1-smooth((notice-.36)/.30));
      head.rotation.y+=.24*glance;head.rotation.z+=.07*glance;
      head.rotation.x-=.20*shock;
    }
    // Opening-only acting; no heading, collision or movement changes.
    // Taking in the park: up at the shops and flume, across to the bowl, then level for the close-up.
    const wonder=s.openingWonder??-1,awe=wonder>=0?smooth((wonder+.05)/.45)*(1-smooth((wonder-1.34)/.30)):0;
    if(wonder>=0){
      const left=smooth((wonder+.08)/.42)*(1-smooth((wonder-.52)/.40));
      const right=smooth((wonder-.54)/.50)*(1-smooth((wonder-1.32)/.34))*(.9+.1*smooth((wonder-1.0)/.25));
      body.rotation.y+=.20*left-.26*right;body.rotation.x-=.06*right;
      head.rotation.y+=.62*left-.80*right;head.rotation.x-=.13*left+.30*right;
      head.rotation.z+=.06*left-.09*right;
    }
    const passAge=(s.openingAge||0)-8.46,flee=(s.openingAge||0)-10.98;
    const alarm=passAge>=0&&flee<0?smooth((passAge+.08)/.25)*(1-smooth((passAge-2.70)/.40)):0;
    if(passAge>=0&&flee<0){
      const turn=smooth((passAge+.04)/.25)*(1-smooth((passAge-.56)/.32));
      body.rotation.y+=2.57*turn;head.rotation.y+=.53*turn;
      body.rotation.x-=.27*alarm;body.rotation.z+=.14*alarm;
      pivot.position.y-=.12*alarm;
      head.rotation.z+=.16*alarm*(1-turn);
    }
    if(flee>=0&&flee<1.40){
      const recovery=smooth((flee-.47)/.17)*(1-smooth((flee-.67)/.30));
      body.rotation.z+=.22*recovery;body.rotation.x+=.16*recovery;
      pivot.position.y-=.12*recovery;
    }
    for(const eye of eyes)eye.scale.set(1+.65*shock,Math.max(.11,1-.98*blink*(1-shock)-.88*load-.6*burst+.32*shock),1);
    if(s.protection>1&&Math.cos(s.protection*33)>-.35)lamp.material.color.set(0xff1200);
    else if(s.health===1)lamp.material.color.set(0xff7800).multiplyScalar(.61+.39*Math.sin(time*7));
    else lamp.material.color.set(0x50edff);
    const spent=Number(s.canDash===false)+Number(s.canDouble===false);
    rig.iris.visible=spent>0;
    rig.iris.scale.setScalar(spent===2?.076:.052);
    chassis.material.emissive.set(s.protection>0&&Math.sin(time*22)>0?0xff4b26:0);
    // Prone, chin up and forearms reaching down the face. Sink the
    // pivot toward the real ramp as the last wash slides under the hull.
    if(belly>.001){
      pivot.rotation.x=mix(pivot.rotation.x,1.39,belly);
      pivot.position.y=mix(pivot.position.y,.71-.39*(s.beachBlend||0),belly);
      body.rotation.set(mix(body.rotation.x,-.09,belly),body.rotation.y*(1-belly),body.rotation.z*(1-belly));
      head.rotation.x=mix(head.rotation.x,-.96,belly);
    }
    const strokePose=(base,idle,fast)=>base*(1-paddle)+idle*tread+fast*crawl;
    for(const {side,arm,elbow,leg,knee,ankle} of limbs){

      const high=side===lead?1:0;
      const fold=bound*high+.6*curl+.6*double+.95*diveCurl;
      const hand=side*lead;
      // Opposite hand leads, with the elbow following a little later.
      const swingPhase=phase+.11*Math.sin(phase*2-.53);
      const pump=side*Math.cos(swingPhase-.04)*strideWeight;
      const elbowDrive=side*Math.cos(swingPhase-.79)*strideWeight;
      const shoulder=side*step;
      arm.position.y=.237+.029*shoulder+.012*side*pass;
      arm.rotation.y=side*(.15*strideWeight-.19*pump);
      elbow.rotation.z=-side*(.16*strideWeight+.12*Math.max(0,-elbowDrive));
      arm.rotation.order='ZXY';
      arm.rotation.x=mix((.96+.19*sprint)*pump+.19*run+.81*squat+.085*breath+hand*1.27*bound+.29*burst-.64*wind
        -1.01*diveCurl+.17*pound-.5*recoil+.38*stroke*side,side>0?-1.98-.12*catchPose:-1.35,hands);
      arm.rotation.z=side*mix(.32+.08*breath+.035*run+.115*Math.max(0,pump)+.19*brake+.40*jump+.51*hang+.38*fall+
        .35*load+.85*water+.24*stroke*side-.69*burst-.43*curl,.08,hands);
      elbow.rotation.x=mix(-.16-.86*run-.19*sprint+.55*elbowDrive-.56*fold+.1*breath,-.16-.28*catchPose,hands);
      arm.rotation.z=mix(arm.rotation.z,side*(1.23+.08*Math.sin(time*7)),surf);
      arm.rotation.x=mix(arm.rotation.x,.69,slide);
      // Punch up opposite the leading knee, then open both hands at the apex.
      const punch=reach*(1-high)*(1-hands)*(1-curl)*(1-diveCurl)*(1-recoil);
      arm.rotation.x=mix(arm.rotation.x,-2.54,punch);
      arm.rotation.z=mix(arm.rotation.z,-side*.58,punch);
      elbow.rotation.x=mix(elbow.rotation.x,-.38,punch);
      arm.rotation.z=mix(arm.rotation.z,side*.18,burst);
      arm.rotation.x=mix(arm.rotation.x,.15+side*.19,burst);
      elbow.rotation.x*=1-.93*burst;
      // Counter the running shoulder pump while the hands are extended.
      arm.position.y=mix(arm.position.y,.237,sweepOut);
      arm.rotation.y*=1-sweepOut;
      elbow.rotation.z*=1-sweepOut;
      arm.rotation.z=mix(arm.rotation.z,side>0?1.73:-1.66,sweepOut);
      if(s.combo===4||s.combo===5)arm.rotation.z=mix(arm.rotation.z,side*(s.combo===4?2.43:1.45),curl);
      arm.rotation.x=mix(arm.rotation.x,side>0?-.12:.15,sweepOut)+side*.39*snap;
      elbow.rotation.x=mix(elbow.rotation.x,-1.16,wind);
      elbow.rotation.x=mix(elbow.rotation.x,side>0?-.11:-.26,sweepOut)-.48*snap;
      arm.rotation.x=mix(arm.rotation.x,side>0?-1.15:1.32,pose);
      arm.rotation.z=mix(arm.rotation.z,side>0?.18:-.71,pose);
      elbow.rotation.x*=1-pose;
      // Flail both arms to catch the balance as the dizzy spin winds down.
      arm.rotation.z=mix(arm.rotation.z,side*(1+.4*Math.sin(coastAge*13+side)),.7*stag);
      arm.rotation.x+=.5*stag*Math.sin(coastAge*13+2*side);
      arm.rotation.x=mix(arm.rotation.x,-.82+.065*side*Math.sin(time*15),sit);
      arm.rotation.z=mix(arm.rotation.z,-side*.24,sit);
      elbow.rotation.x=mix(elbow.rotation.x,-1.24,sit);
      // Tuck into a narrow drill, and sweep both arms down to launch from a squat.
      arm.rotation.x=mix(arm.rotation.x,side>0?-2.91:.32,barrel);
      arm.rotation.z=mix(arm.rotation.z,side*.2,barrel);
      arm.rotation.x=mix(arm.rotation.x,.64,rocket);
      arm.rotation.z=mix(arm.rotation.z,side*.37,rocket);
      elbow.rotation.x*=1-.82*Math.max(barrel,rocket);
      arm.scale.y=.24*pose+mix(1.2,side>0?1.33:1.18,hands);
      // Pull out the gloves and smear them along the tangent of the swing.
      arm.scale.y+=.55*flare+.055*drive+.12*push+.19*punch+.14*pound;
      arm.scale.z=.82+.48*flare;
      arm.position.x=side*(.308+.047*run+.045*push+.045*punch);
      arm.position.z=-.045*shoulder+(side>0?.031:.001)*hands+.012*brace+(side>0?.059:.012)*catchPose;
      // One stance interval per stride. The shoe moves back at ground speed
      // through stance, then the heel lifts before the knee swings forward.
      const f=(stride+(side>0?0:.5))%1;
      const swing=Math.max(0,(f-stance)/(1-stance));
      // Kick back on release, fold the heel up, drive the knee through,
      // then extend past the contact point to sweep back into the plant.
      const heel=pulse(swing,0,.61);
      const reachFoot=pulse(swing,.57,1);
      // Clear the long tread at toe-off and heel strike, even at walk speed.
      const clearance=walking?run*(.44*heel+.24*reachFoot):0;
      const lift=run*smooth(swing/.33)*(1-smooth((swing-.50)/.5))+clearance;
      const sweep=f<stance?.5-f/stance:smooth((swing-.22)/.58)-.5;
      // In stance the boot retreats exactly one metre per metre walked,
      // even during acceleration and braking. Return it with a smooth
      // world-space swing between plants, including the two half steps.
      const footZ=walking?plantDistance*(.5-2*f+2*smooth(swing)):
        run*(plantDistance*sweep-(.085+.045*sprint)*heel+(.052+.043*sprint)*reachFoot);
      const kneeUp=-.08*rocket+.155*fold+.068*water+.071*stroke*side;
      const airborneZ=.16*side*barrel+.21*fold-.194*bound*(1-high)-.083*fall-.11*burst;
      const plant=wall*(1-vault);
      const length=.153;
      const down=mix(Math.max(.034,.269-lift*(.148+.052*sprint)-kneeUp-.036*jump
        -.18*squat-.13*slide-.068*surf+.052*pound-.022*absorb+.19*side*grade),side>0?.111:.202,plant);
      // Advance the hip opposite the shoulder without dragging a planted foot.
      const hipZ=walking?.062*side*Math.cos(phase):.044*side*Math.cos(phase-.32)*strideWeight;
      const hipY=.018*side*pass;
      const ahead=mix(-side*.255*pose+footZ-hipZ+airborneZ+.22*slide+side*(.16*surf-.30*grind),.207,plant);
      // A soft extension limit removes the snap at a fully straight knee.
      const span=Math.hypot(down+hipY,ahead);
      const excess=span*.5-length;
      const link=length+.5*(excess+Math.hypot(excess,.023*strideWeight));
      const bend=Math.acos(Math.min(1,span/(2*link)));
      const thigh=-Math.atan2(ahead,down+hipY)-bend;
      const toe=mix(run*((walking?.48:.89)*heel-.33*reachFoot)+.36*fold+.34*fall+.65*burst,-Math.PI/2,plant);
      leg.position.set(side*.118,.443-.65-.022*absorb-.18*squat-.13*slide-.068*surf+hipY,hipZ);
      leg.position.y-=.282*sit;
      // Splay the whole walking leg about the hip, so bending the knee
      // doesn't sweep a planted boot sideways. Restore the usual order on exit.
      leg.rotation.set(mix(thigh,-1.66,sit),0,side*(.045+.15*fall+.18*load+.11*water),walking?'ZXY':'XYZ');
      // Stretch the links on a long step without resizing the boot.
      knee.position.y=ankle.position.y=-link;
      knee.rotation.x=mix(2*bend,.23,sit);
      ankle.rotation.y=0;
      ankle.rotation.x=toe-thigh-2*bend-.69*grade;
      ankle.rotation.x=mix(ankle.rotation.x,.64,sit);
      ankle.rotation.z=-leg.rotation.z-.72*grade;
      if(paddle>.001){
        // Opposite hands reach and pull. Bend the recovering elbow clear
        // of the surface, with two flutter kicks per full arm cycle.
        const reach=side*Math.cos(swimPhase),pull=side*rollStroke;
        const recover=Math.max(0,-pull),kick=side*Math.sin(2*swimPhase+.45);
        arm.scale.y+=.22*crawl;
        arm.rotation.x=strokePose(arm.rotation.x,-.42+.36*rollStroke,-.86*pull);
        arm.rotation.y=strokePose(arm.rotation.y,side*.27,side*(.18+.54*recover));
        arm.rotation.z=strokePose(arm.rotation.z,side*(.98+.42*Math.cos(swimPhase)),side*(1.48+1.06*reach));
        elbow.rotation.x=strokePose(elbow.rotation.x,-.73-.25*rollStroke,-.12-.64*recover-.44*Math.max(0,pull));
        leg.rotation.x=strokePose(leg.rotation.x,-.4+.33*reach,-.13+.37*kick);
        knee.rotation.x=strokePose(knee.rotation.x,.84-.43*pull,.32-.24*side*Math.cos(2*swimPhase));
        ankle.rotation.x=strokePose(ankle.rotation.x,.35,.83-.18*kick);
      }
      if(jolt>.001){
        arm.rotation.x-=jolt*(.71+.22*side);
        arm.rotation.z+=side*(.59*jolt+.13*catchStep);
        elbow.rotation.x-=.61*jolt;
        leg.rotation.x+=side*.47*catchStep;
        knee.rotation.x+=jolt*.33+side*.12*catchStep;
      }
      if(palmBody>.001){
        const lead=side*Math.sin(time*4)*.12;
        arm.rotation.x=mix(arm.rotation.x,-.57+lead,palmBody);
        arm.rotation.z=mix(arm.rotation.z,side*.44,palmBody);
        elbow.rotation.x=mix(elbow.rotation.x,-.67,palmBody);
        leg.rotation.x=mix(leg.rotation.x,-1.13+lead,palmBody);
        knee.rotation.x=mix(knee.rotation.x,.43,palmBody);
        ankle.rotation.x=mix(ankle.rotation.x,.25,palmBody);
      }
      if(belly>.001){
        arm.rotation.x=mix(arm.rotation.x,-3.07,belly);
        arm.rotation.y*=1-belly;
        arm.rotation.z=mix(arm.rotation.z,-side*.84,belly);
        elbow.rotation.x=mix(elbow.rotation.x,-.33,belly);
        leg.rotation.x=mix(leg.rotation.x,-.06,belly);
        knee.rotation.x=mix(knee.rotation.x,.33+.11*side*Math.sin(time*9),belly);
        ankle.rotation.x=mix(ankle.rotation.x,.63,belly);
      }
    }
    body.rotation.x+=handling*(place?-.15:.62);
    body.position.y-=handling*(place?.025:.16);
    head.rotation.x+=handling*(place?-.39:.25);
    const bankAngle=(s.bankAngle||0)*riding;
    // This authored tip follows the old flume's fixed drop. On Summit it threw
    // him forward on the second leg's climb; that course reads its real grade.
    if(!s.summit)pivot.rotation.x+=riding*(.76*Math.sin(Math.PI*Math.min(1,(s.flume||0)/.31))-.56*smooth(((s.flume||0)-.84)/.16));
    if(chute>.001){
      // Turn about the seat rather than the waist, so the hull stays on the chute.
      const a=chute*chuteAngle;
      pivot.rotation.x+=a;pivot.position.y-=.65*(1-Math.cos(a));pivot.position.z+=.65*Math.sin(a);
    }
    const hop=Math.sin(Math.PI*(s.rideHop||0));
    body.rotation.z+=.39*(s.rideLean||0)+.54*(s.guardSide||0);
    pivot.rotation.x+=hop*.31;
    body.rotation.z+=.48*bankAngle+.14*flying*Math.sin(time*6);
    body.rotation.x-=.23*riding+.46*palmBody+.31*jolt;
    body.rotation.z+=.15*catchStep;
    head.rotation.x+=.19*jolt;
    body.position.y-=.28*palmBody;
    head.rotation.x+=.29*palmBody;
    // Fold at the waist before the jets, then absorb their push with bent arms.
    const summit=s.summit?riding:0;
    const ridden=rider.step(p,s,dt,fresh,summit);
    const jetForce=blend('pressure',s.jetLoad||0,14)*summit;
    const ready=blend('braceAhead',s.braceAhead||0,14)*summit;
    const flumeJump=s.summit?.hop;
    const flumeAge=flumeJump?.age||0,flumeLand=flumeJump?.landed?flumeAge-flumeJump.landed:0;
    const flumeLoad=flumeAge<.16?Math.sin(Math.PI*flumeAge/.16):Math.sin(Math.PI*flumeLand/.14);
    const flumeThrust=flumeAge>.08&&flumeAge<.27?Math.sin(Math.PI*(flumeAge-.08)/.19):0;
    const slideHop=Math.min(1,(s.summit?.lift||0)*.96);
    const flumeFold=slideHop*(1-flumeThrust);
    const reachDown=flumeJump&&flumeJump.vy<0&&!flumeLand?Math.sin(Math.PI*slideHop):0;
    // Helmet on the roof: compress, spill backwards onto the water, then
    // sway back upright under the stars.
    const bumpAge=flumeJump?.bumped?flumeAge-flumeJump.bumped:-1;
    const bonk=bumpAge>=0?1-smooth(bumpAge/.16):0;
    const flop=blend('slideFlop',flumeJump?.bumped?1:smooth(((s.summit?.daze||0)-.34)/.36),flumeJump?.bumped?20:12);
    const woozy=blend('slideWoozy',s.summit?.daze?smooth(s.summit.daze/.3):0,14);
    body.position.y-=.105*flumeLoad;
    body.rotation.x+=.43*flumeLoad-.32*flumeThrust-.17*flumeFold;
    head.rotation.x+=.13*slideHop-.25*flumeLoad;
    body.rotation.z+=.15*flumeFold*(s.summit?.lane||0);
    head.position.y-=.055*bonk;head.rotation.x+=.46*bonk-.24*flop;
    body.rotation.x-=.50*flop;
    body.rotation.z+=woozy*.15*Math.sin(time*9);
    head.rotation.z+=woozy*.34*Math.sin(time*9-1);
    head.rotation.y+=woozy*.36*Math.sin(time*7);
    const rush=summit*smooth(((s.summit?.v||0)-9)/27);
    body.rotation.x+=.52*summit+.18*rush+.16*ready-.29*jetForce;
    head.rotation.x-=.14*summit+.10*ready-.08*jetForce;
    const line=blend("summitLine",s.chute?s.summit.lane:0,28);
    // Keep the seat inside the shoulder of the trough while banking the
    // upper body into the turn. The roll frame already follows the steep bank.
    body.rotation.z+=summit*(.22*line-.31*bankAngle-.54*(s.guardSide||0));
    // Lift the wall hand before the first port, relax after the last.
    // Keep the regular steering pose through all other stretches.
    let guard=0;
    if(s.chute){
      for(const [a,b] of s.chute.jetRuns){
        const outside=Math.max(a-s.summit.s,s.summit.s-b);
        guard=Math.max(guard,smooth(Math.max(0,Math.min(1,(7-outside)/6))));
      }
      const tuck=(s.chute.leg==='b'?.33+.03*guard:.18+.065*guard)*line*line*line;
      s.seatTuck=tuck;
      // The root already carries the trough's crossfall.
      root.translateX(tuck);
    }
    for(const {side,arm,elbow,leg,knee,ankle} of limbs){
      arm.rotation.x=mix(arm.rotation.x,-1.36+handling*(place?-1.04:.22),cargo);
      arm.rotation.z=mix(arm.rotation.z,-side*.13,cargo);
      elbow.rotation.x=mix(elbow.rotation.x,-.48,cargo);
      arm.rotation.z=mix(arm.rotation.z,side*(side<0?1.39:.23),tip);
      // In the stationary side fall the low claw braces in front of the
      // shoulder. Extending sideways would put it through the paving.
      if(side<0&&sideBrace){
        arm.rotation.z=mix(arm.rotation.z,-.08,sideBrace);
        arm.rotation.x=mix(arm.rotation.x,-1.12,sideBrace);
        elbow.rotation.x=mix(elbow.rotation.x,-.65,sideBrace);
      }
      leg.rotation.x-=1.1*tuckRoll+tip*(side>0?.51:.19);
      knee.rotation.x+=1.4*tuckRoll+tip*.48;
      arm.scale.y+=.48*handling+.2*cargo;
      arm.rotation.z=mix(arm.rotation.z,side*(1.54+.37*side*bankAngle),riding);
      if(summit){
        const outer=Math.max(0,-side*line),inner=Math.max(0,side*line);
        const reach=.98+.38*slideHop+.32*flumeThrust-.48*flumeLoad+.13*side*bankAngle-.15*ready+.15*jetForce+(1.24+.58*guard)*outer-.64*inner;
        arm.rotation.z=mix(arm.rotation.z,side*reach,summit);
        arm.rotation.x=mix(arm.rotation.x,-.72-.19*ready+.24*jetForce+(.47+.07*guard)*outer-.38*inner,summit);
        elbow.rotation.x=mix(elbow.rotation.x,-.71-.22*ready+.25*jetForce-(.52-.23*guard)*outer,summit);
      }
      // Lift just the rail-side hand as the rider steers up the wall.
      if(!summit&&side*s.guardSide>0){
        const lift=side*s.guardSide;
        arm.rotation.x=mix(arm.rotation.x,-.15,lift);
        arm.rotation.z+=1.18*s.guardSide;
        elbow.rotation.x=mix(elbow.rotation.x,-.3,lift);
      }
      arm.rotation.z=mix(arm.rotation.z,side*(2.34+.18*Math.sin(time*10)),flying);
      arm.rotation.z=mix(arm.rotation.z,side*1.8,hop);
      leg.rotation.x-=hop*.71;knee.rotation.x+=hop*1.23;
      leg.rotation.x=mix(leg.rotation.x,-1.52+side*.12,riding);
      knee.rotation.x=mix(knee.rotation.x,.22,riding);
      ankle.rotation.x=mix(ankle.rotation.x,.8,riding);
      if(flop>.001){
        arm.rotation.z=mix(arm.rotation.z,side*1.95,flop);
        arm.rotation.x=mix(arm.rotation.x,-.25+.3*side*Math.sin(time*21)*flop,flop);
        elbow.rotation.x=mix(elbow.rotation.x,-.3,flop);
        leg.rotation.x-=.34*flop*(1+.35*side);knee.rotation.x+=.3*flop;
      }
      if(flumeJump){
        const balance=side*line;
        arm.rotation.x+=.79*flumeLoad-.83*flumeThrust-.28*flumeFold+.32*balance*flumeFold;
        elbow.rotation.x+=.54*flumeThrust-.44*flumeLoad;
        leg.rotation.x+=.84*flumeThrust-.54*flumeLoad-(.64+.21*balance)*flumeFold+.32*reachDown;
        knee.rotation.x+=1.14*flumeLoad+(1.2-.21*balance)*flumeFold-.19*flumeThrust-.16*reachDown;
        ankle.rotation.x-=.72*flumeThrust+.42*flumeFold+.4*flumeLoad;
      }
      // Keep the hands out over the side handles as the boots take over.
      arm.rotation.x=mix(arm.rotation.x,-.22,ringCarry);
      arm.rotation.z=mix(arm.rotation.z,side*1.24,ringCarry);
      elbow.rotation.x=mix(elbow.rotation.x,-.43,ringCarry);
      if(crank>.001){
        // Reach down, then keep one glove guiding the lead while the other
        // takes short hand-over-hand pulls close to the chest, not wide circles.
        const a=crankAngle,reach=1-reelBend,haul=smooth(reelHaul/.12);
        const stroke=Math.sin(a)*haul;
        arm.rotation.x=mix(arm.rotation.x,mix(-.32,side>0?-.82:-.95-.23*stroke,reach),crank);
        arm.rotation.z=mix(arm.rotation.z,side*mix(.09,-.18+(side<0?.09*Math.cos(a)*haul:0),reach),crank);
        elbow.rotation.x=mix(elbow.rotation.x,mix(-.05,side>0?-1.02:-.92+.36*stroke,reach),crank);
        arm.scale.y+=.10*reelBend*crank;
      }
    }
    if(ridden)rider.pose(s,{line,hop:slideHop,flop});
    if(s.ladderY!=null){
      const reach=Math.sin(s.ladderY*Math.PI/.68),weight=smooth((s.ladderY-8)*3)*smooth((20.65-s.ladderY)*2);
      for(const {leg,knee,arm,elbow,side} of limbs){
        const stride=side*reach;
        arm.rotation.x=mix(arm.rotation.x,-1.82+.54*stride,weight);
        arm.rotation.z=mix(arm.rotation.z,.26*side,weight);
        elbow.rotation.x=mix(elbow.rotation.x,-.53,weight);
        leg.rotation.x=mix(leg.rotation.x,-.83-.52*stride,weight);
        knee.rotation.x=mix(knee.rotation.x,1+.62*stride,weight);
      }
    }
    if(s.pipeAge){
      const u=s.pipeAge/1.95,tuck=smooth(u*6)*smooth((1-u)*6);
      pivot.rotation.set(tau*3*u,.23*tuck,.32*tuck);
      for(const {leg,knee,arm,elbow} of limbs){
        leg.rotation.x=mix(leg.rotation.x,-1.45,tuck);knee.rotation.x=mix(knee.rotation.x,1.95,tuck);
        arm.rotation.x=mix(arm.rotation.x,-.84,tuck);elbow.rotation.x=mix(elbow.rotation.x,-1.5,tuck);
      }
    }
    // Breaker press. Full reach lands exactly on the contact tick; the palm rides the button
    // in, then lets go before it springs back. Any interruption just drops the arm.
    if(fresh){pressing=0;pressed=null}
    if(s.buttonPress){
      pressed=s.buttonPress;
      pressing=pressed.fired?1-smooth((pressed.since-.12)/.22):smooth(pressed.age/pressed.contact);
    }else pressing=pressed?pressing*Math.exp(-28*dt):0;
    if(pressing<.004){pressing=0;pressed=null}
    if(pressing){
      const h=pressed,k=pressing*(1-sweepOut),t=h.since;
      const cock=h.fired?0:pulse(h.age/h.contact,0,1);
      // Match the drawn control: cap travel plus spring recoil, or the big rocker's own easing.
      const push=!h.fired?0:h.rocker?h.rocker*(h.live?.143*(1-Math.exp(-16*t)):.105*Math.sin(Math.PI*Math.min(1,t/.46))):
        h.live?.133*smooth(t/.068)+.17*Math.exp(-7*t)*Math.max(0,Math.sin(19*Math.min(t,.165))):
        .053*Math.sin(Math.PI*Math.min(1,t/.17));
      const rise=h.fired?1-Math.min(1,Math.max(0,t-.08)/.25)**2:Math.sin(Math.PI/2*Math.min(1,h.age/h.contact));
      const hop=h.lift>0?rise*(1-sweepOut)*(s.buttonPress?1:k):0;
      pivot.position.y+=h.lift*hop;pivot.position.z+=h.lunge*k;
      body.rotation.x+=k*(.12+.9*push);
      body.rotation.y=mix(body.rotation.y,.30,k);body.rotation.z*=1-k;
      head.rotation.x+=k*(.10-.6*push);head.rotation.y=mix(head.rotation.y,-.26,k);
      // Left boot ahead, knees soft, soles level.
      const brace=k*.17;
      body.position.y-=.05*brace;
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        const ahead=-side*brace;
        leg.position.y-=.05*brace;
        leg.rotation.x+=ahead-.23*brace;knee.rotation.x+=.46*brace;ankle.rotation.x-=ahead+.23*brace;
        leg.rotation.x-=(side>0?.75:.3)*hop;knee.rotation.x+=(side>0?1.1:.7)*hop;
        if(side>0){
          arm.rotation.x+=.34*k;elbow.rotation.x-=.5*k;continue;
        }
        body.updateWorldMatrix(true,false);
        const b=h.button;
        aim.set(b.x-push*Math.sin(b.yaw),b.y,b.z-push*Math.cos(b.yaw));
        body.worldToLocal(aim).sub(arm.position);
        const length=aim.length();
        arm.quaternion.slerp(aimed.setFromUnitVectors(hangs,aim.divideScalar(length||1)),k);
        elbow.rotation.x=mix(elbow.rotation.x,-.85*cock,k);elbow.rotation.z*=1-k;
        // .474 is shoulder to fingertips at the resting 1.2 stretch.
        arm.scale.y=mix(arm.scale.y,1.2*Math.max(.8,Math.min(1.65,length/.474)),k);
      }
    }
    if(awe)for(const {arm,elbow,side} of limbs){
      arm.rotation.z+=side*.34*awe;arm.rotation.x-=.22*awe;elbow.rotation.x-=.35*awe;
    }
    if(alarm)for(const {arm,elbow,leg,knee,side} of limbs){
      arm.rotation.z+=side*.78*alarm;
      arm.rotation.x-=(.61+side*.20)*alarm;
      elbow.rotation.x-=.89*alarm;
      leg.rotation.z+=side*.19*alarm;knee.rotation.x+=.28*alarm;
    }
    if(s.openingAge>=31.8){entered=true;entryStance(s.openingAge)}
    else if(entered){
      entered=false;pivot.position.x=pivot.position.z=0;
      for(const limb of limbs)limb.discoGrip=0;
    }
    // Plant wide and bring both gloves up for the freeze.
    if(s.iceGuard){
      const ready=s.iceGuard;
      pivot.position.y-=.079*ready;
      body.rotation.y+=.29*ready;head.rotation.y-=.29*ready;
      head.rotation.x+=.09*ready;
      for(const {arm,elbow,leg,knee,ankle,side} of limbs){
        arm.rotation.z+=side*.51*ready;arm.rotation.x-=(.86+side*.23)*ready;
        elbow.rotation.x-=1.14*ready;
        leg.rotation.z+=side*.29*ready;ankle.rotation.z-=side*.29*ready;
        leg.rotation.x+=(-.38+side*.34)*ready;knee.rotation.x+=.68*ready;
        ankle.rotation.x-=(.30+side*.34)*ready;
      }
    }
    if(s.coolantLook){
      body.rotation.x+=.16*s.coolantLook;
      head.rotation.x+=.43*s.coolantLook;
    }
    // Under the claw: weight thrown back over a staggered, bent-kneed stance, hands up, visor craned to the threat.
    const fear=s.clawFear?.k||0;
    rig.fear=fear;rig.fearJolt=s.clawFear?.jolt||0;
    if(fear>0){
      const {pitch,yaw:toward,load,jolt}=s.clawFear;
      const shiver=.011*Math.sin(time*37)*fear,back=.25+.05*load+.10*jolt,low=.082+.022*load+.026*jolt;
      const aside=Math.max(-.2,Math.min(.2,shortest(toward-p.face)));
      pivot.position.y-=low*fear;pivot.position.z-=.05*jolt*fear;
      body.rotation.x=mix(body.rotation.x,-back,fear);
      body.rotation.y=mix(body.rotation.y,-.20+.3*aside+shiver,fear);
      body.rotation.z=mix(body.rotation.z,.035+shiver,fear);
      head.rotation.x=mix(head.rotation.x,-Math.max(.36,Math.min(.68,.98*pitch-back))+shiver,fear);
      head.rotation.y=mix(head.rotation.y,.20+.7*aside,fear);
      head.rotation.z=mix(head.rotation.z,-.09-.05*jolt+1.4*shiver,fear);
      for(const {arm,elbow,leg,knee,ankle,side} of limbs){
        // Right hand shields high, left one wards wide. Shoulders turn in ZXY order, so a raised arm opens
        // outward on a negative side angle.
        const left=side>0;
        arm.rotation.x=mix(arm.rotation.x,(left?-2.22:-2.42)-.10*load-.20*jolt+2*shiver,fear);
        arm.rotation.y=mix(arm.rotation.y,0,fear);
        arm.rotation.z=mix(arm.rotation.z,-side*((left?.80:.62)+.14*jolt),fear);
        elbow.rotation.x=mix(elbow.rotation.x,(left?-.62:-.52)-.26*jolt,fear);
        elbow.rotation.z=mix(elbow.rotation.z,0,fear);
        // Solve both soles flat to the floor from the lowered hips: right foot forward, left foot caught behind.
        const down=.269-low,ahead=left?-.20:.18,span=Math.hypot(down,ahead),link=Math.max(.153,span*.515);
        const bend=Math.acos(Math.min(1,span/(2*link))),thigh=-Math.atan2(ahead,down)-bend;
        leg.position.x=mix(leg.position.x,side*.135,fear);
        leg.position.y=mix(leg.position.y,-.207,fear);leg.position.z=mix(leg.position.z,-.07,fear);
        leg.rotation.x=mix(leg.rotation.x,thigh,fear);leg.rotation.z=mix(leg.rotation.z,side*.17,fear);
        knee.position.y=mix(knee.position.y,-link,fear);ankle.position.y=mix(ankle.position.y,-link,fear);
        knee.rotation.x=mix(knee.rotation.x,2*bend,fear);
        ankle.rotation.x=mix(ankle.rotation.x,-thigh-2*bend,fear);ankle.rotation.z=mix(ankle.rotation.z,-side*.17,fear);
      }
    }
    if(wind)for(const {side,arm} of limbs){
      arm.rotation.z+=side*.48*wind;
      arm.rotation.x+=side*.98*wind;
    }
    // Feet thread through the open tube. Lift before folding the knees,
    // then sink the hips into the opening. Reverse on the first stroke.
    const tube=fit*waterSeat;
    if(fit>0&&!s.attack){
      // Blend from the rim carry into the stroke only once. Mixing both
      // weights independently lets the walking arm swing through the tube.
      // v0.420 dry grip: both hands close over the inner crown of the tube at the hips, just behind the
      // shoulder line (the navy handle bars sit out of arm's reach). Swing back a little more as the body
      // leans into the walk so the palms stay on the rim instead of floating above it.
      const carry=fit,lean=Math.min(1,speed/2);
      for(const {side,arm,elbow} of limbs){
        arm.rotation.z=mix(arm.rotation.z,side*(1.47+.03*lean),carry);
        arm.rotation.x=mix(arm.rotation.x,.2+.26*lean,carry);
        elbow.rotation.x=mix(elbow.rotation.x,-.12,carry);
      }
    }
    rig.lounge=0;rig.sleepyLid=false;
    if(tube>0){
      const u=s.raft.doze||0,rest=smooth(u),hop=Math.sin(Math.PI*rest);
      const sleep=smooth((u-.68)/.32);
      rig.lounge=s.raft.rest>2.25?sleep*tube:0;
      const kick=Math.sin(time*8.5)*effort*(1-rest);
      root.position.y+=tube*(-.248-.032*rest+.43*hop);
      root.translateZ(-.13*rest*tube);
      body.rotation.x=mix(body.rotation.x,.10*effort-.105*rest+.06*breath,tube);
      head.rotation.x=mix(head.rotation.x,.38*sleep+.035*breath,tube);
      head.rotation.z-=.13*tube*sleep;
      rig.sleepyLid=!!s.raftResting&&s.raft.rest>2.25&&sleep*tube>.48;
      for(const {side,leg,knee,ankle,arm,elbow} of limbs){
        const beat=side*kick;
        leg.rotation.x=mix(leg.rotation.x,-.14+.5*beat-1.873*rest-.52*hop,tube);
        knee.rotation.x=mix(knee.rotation.x,.31+.18*beat+.65*hop-.19*rest,tube);
        ankle.rotation.x=mix(ankle.rotation.x,.13+.2*beat+.18*rest,tube);
        leg.rotation.z=mix(leg.rotation.z,side*(.015+.23*rest),tube);
        arm.rotation.z=mix(arm.rotation.z,side*(1.68-(side>0?.24:.114)*rest+.34*hop+.05*beat),tube);
        arm.rotation.x=mix(arm.rotation.x,-.28-.32*beat-(side>0?.22:.12)*rest,tube);
        elbow.rotation.x=mix(elbow.rotation.x,-.35+.17*beat-(side>0?.73:0)*rest,tube);
      }
    }
    // Negative Flip pitch turns the visor toward the sky. Retain the live
    // swimmer heave and current by posing relative to the player, never a fixed water Y.
    if(backFloat>0){
      const rest=smooth(backFloat),rock=Math.sin(time*1.67),sway=Math.sin(time*1.31+.7);
      rig.sleepyLid=relaxing&&rest>.72;
      pivot.rotation.x=mix(pivot.rotation.x,-1.49+.021*rock,rest);
      pivot.rotation.z=mix(pivot.rotation.z,.035+.035*sway,rest);
      pivot.position.y=mix(pivot.position.y,.445+.018*sway,rest);
      body.rotation.set(mix(body.rotation.x,.045,rest),body.rotation.y*(1-rest),body.rotation.z*(1-rest));
      head.rotation.set(mix(head.rotation.x,-.11+.018*rock,rest),mix(head.rotation.y,.055,rest),mix(head.rotation.z,-.042,rest));
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        const left=side>0,drift=side*.022*sway;
        arm.rotation.set(mix(arm.rotation.x,(left?-.27:-.19)+drift,rest),mix(arm.rotation.y,side*.12,rest),mix(arm.rotation.z,side*((left?1.22:1.03)+.04*rock),rest));
        elbow.rotation.set(mix(elbow.rotation.x,left?-.31:-.23,rest),elbow.rotation.y*(1-rest),elbow.rotation.z*(1-rest));
        leg.rotation.set(mix(leg.rotation.x,(left?-.27:-.18)+drift,rest),leg.rotation.y*(1-rest),mix(leg.rotation.z,side*(left?.12:.075),rest));
        knee.rotation.x=mix(knee.rotation.x,left?.12:.075,rest);
        ankle.rotation.x=mix(ankle.rotation.x,left?.48:.57,rest);
      }
    }
    // The GLB visor swaps masks; keep a narrow closed-eye pose in the procedural fallback.
    if(rig.sleepyLid)for(const eye of eyes)eye.scale.y=.11;
    // Travel stays in world space while the waist turns underneath.
    // Transform the horizontal tilt axis back through Flip, never Chassis.
    const vx=blend('spinX',p.vx,23),vz=blend('spinZ',p.vz,23);
    if(sweepOut){
      const pace=Math.hypot(vx,vz);
      const drift=1-smooth(pace/2);
      const gain=.225/Math.max(10,pace);
      const x=gain*vz+.044*drift*Math.sin(4.7*time);
      const z=-gain*vx+.052*drift*Math.cos(3.8*time);
      const amount=Math.hypot(x,z);
      if(amount>1e-6){
        tilt.copy(root.quaternion).multiply(pivot.quaternion).invert();
        axis.set(x/amount,0,z/amount).applyQuaternion(tilt);
        body.quaternion.premultiply(tilt.setFromAxisAngle(axis,amount*sweepOut));
      }
    }
    // Counter-grab has its own backwards, visor-up fall; do not reuse
    // the forward dizzy tumble. Angle never changes the physics body.
    if(s.throwCounter&&s.throwCounter.phase!=='drop'){
      const a=s.throwCounter,held=a.phase==='hold',down=a.phase==='down';
      const rise=down?smooth((a.age-.25)/.40):0;
      const tip=held?smooth(a.age/.135)*.19:1.55*smooth(a.age/.37);
      const escape=held&&a.escapeAt!=null?smooth((a.age-a.escapeAt)/.19):0;
      const target=down?-1.53*(1-rise):held?.29-tip-escape*.24:-tip;
      const k=down?1-rise:held?smooth(a.age/.055):1;
      root.rotation.y=p.face;
      pivot.rotation.set(mix(pivot.rotation.x,target,k),escape*Math.PI*2,.08*k*(1-rise));
      pivot.position.y=mix(pivot.position.y,held?.58:down?.39+.29*rise:.66-.24*smooth(a.age/.40),k);
      body.rotation.set(mix(body.rotation.x,held?.14:.05,k),mix(body.rotation.y,.10*k,k),0);
      head.rotation.set(mix(head.rotation.x,held?-.18:-.04,k),0,0);
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        arm.rotation.x=mix(arm.rotation.x,held?-.62+escape*.72:down?-.28:-1.02+side*.29,k);
        arm.rotation.z=mix(arm.rotation.z,side*(held?.63+escape*.94:down?1.02:.92),k);
        elbow.rotation.x=mix(elbow.rotation.x,held?-.86:-.24,k);
        leg.rotation.x=mix(leg.rotation.x,held?-.56:down?-.28-.64*rise:-.58+side*.14,k);
        leg.rotation.z=mix(leg.rotation.z,side*.13,k);
        knee.rotation.x=mix(knee.rotation.x,held?.84:down?.30+.68*rise:.85,k);
        ankle.rotation.x=mix(ankle.rotation.x,-.12,k);
      }
    }
    if(s.slamLimp!=null){
      const t=s.slamLimp,weight=1-smooth((t-.37)/.22);
      const bounce=Math.sin(t*23)*Math.exp(-9*t);
      pivot.position.y=mix(pivot.position.y,.41+.09*bounce,weight);
      pivot.rotation.x=mix(pivot.rotation.x,.39+.17*bounce,weight);
      body.rotation.z+=.18*weight;
      head.rotation.set((.73+.26*bounce)*weight,-.21*weight,-.32*weight);
      for(const {side,arm,elbow,leg,knee,ankle} of limbs){
        arm.rotation.set(-.17*weight,0,side*(.17+.16*bounce)*weight);
        elbow.rotation.x=-.26*weight;
        leg.rotation.set((-.94+.18*side)*weight,0,side*.32*weight);
        knee.rotation.x=(1.26+.24*side)*weight;
        ankle.rotation.x=-.5*weight;
      }
    }
    disco(s,dt,fresh,dance,travel,phase,cycle,smooth);
    const rarePose=applyRarePose(rig,rare);
    if(release){
      release.age+=dt;
      const weight=1-smooth(release.age/.12);
      for(const [joint,from] of release.joints)joint.quaternion.slerp(from,weight);
      if(!weight)release=null;
    }
    return {rare:rarePose,barrel,roll,heading:root.rotation.y,sweepOut,flare,hand,handEffort:effort,foot:foot?(phase<Math.PI?1:-1):0};
  };
}
