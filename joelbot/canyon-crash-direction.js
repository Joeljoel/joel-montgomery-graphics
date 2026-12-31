// All wagon-space blocking uses +X rider right, -Z forward, Y up.
// The camera follows the survey, never the roll of the tub.
import * as T from './vendor/three.module.min.js';
const {sin,cos,PI,exp,max,min}=Math;
const V=(...v)=>new T.Vector3(...v);
const point=(f,x,y,z)=>V(x,y,z).applyEuler(new T.Euler(f.pitch,f.yaw,f.bank,'YXZ')).add(f);
const between=(t,a,b,c,d)=>C().ease(a,b,t)*(1-C().ease(c,d,t));
const C=()=>globalThis.CanyonCrash;
const impulse=(t,a)=>t<a?0:sin(25*(t-a))*exp(-6*(t-a));
function keys(t,rows){
  let i=1;
  while(i<rows.length-1&&t>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],k=C().ease(a[0],b[0],t);
  return a.slice(1).map((x,j)=>C().mix(x,b[j+1],k));
}
// Keep the shelf fixed while the player still owns the wagon. Resolve
// the last fraction of a metre of landing prediction only after takeover.
export function intercept(R,m,time,landing){
  const {prelude,lead,clamp,ease,mix}=C(),start=R.end-lead;
  const ledge=m.line.frame(start+18),u=clamp((time+prelude)/(.68+prelude));
  const mark=mix(start+24,landing??start+24,ease(0,.58,time));
  const position=point(ledge,2.76,0,0);
  position.y=ledge.y+.58;
  position.lerp(point(m.line.frame(mark),.61,1.25,-.64),u);
  position.y+=4.9*u*(1-u);
  return {visible:true,ledge,position,yaw:ledge.yaw-1.13,roll:0,size:.92,pitch:.32,
    flight:u,contact:0,flail:0,punch:0,coil:between(time,-.49,-.36,-.31,-.19)};
}
function brakePose(t){
  const first=between(t,5.85,6.32,6.53,6.72),second=between(t,7.24,7.71,7.87,8.11);
  const brace=between(t,8.04,8.57,8.89,9.19),pull=C().ease(8.9,9.21,t);
  const tension=.5*first+.85*second+pull*(1-C().ease(9.21,9.31,t));
  return {first,second,brace,pull,tension,effort:t>=9.21?0:max(.72*first,.91*second,.65*brace,pull)};
}
const brakeAt=time=>brakePose(C().acting(time));
export function block(R,m,q,time){
  const {release}=C(),t=C().acting(time),snap=9.21;
  const {ease,clamp,impact,wake,launchAt}=C(),e=(a,b)=>ease(a,b,t),pulse=(...times)=>between(t,...times);
  const motion=q.travel(time),over=max(0,time-impact),after=time>=wake;
  const track=m.line.frame(min(motion.s,R.end));
  if(motion.s>R.end)Object.assign(track,m.room.at(0,0,R.end-motion.s));
  const load=pulse(1.36,1.57,1.8,2.05),wind=pulse(1.9,2.14,2.16,2.32);
  const fight=pulse(.35,.66,2.24,2.69),slam=impulse(t,.68);
  // The return shove lands in real time as the shoulders load for the throw.
  const counter=impulse(t,1.16)+.65*impulse(t,1.56);
  const shove=impulse(t,1.63),fling=impulse(t,2.26);
  const {first,second,brace,pull,tension,effort}=brakePose(t),recoil=pulse(9.21,9.34,9.41,9.84);
  const tremor=tension*tension*sin(t*53);
  // The axles strike the fishplates in order. Keep the lens off
  // the suspension, including the reaction to the raider's shove.
  const dz=motion.s-(R.end-C().stationBack);
  const kick=d=>d<0?0:sin(3.8*d)*exp(-1.3*d);
  const rattle=kick(dz+.65)-kick(dz-.65);
  const entry=1-e(0,.16);
  const roll=(q.entry.bank-track.bank)*entry-.29*slam+.22*counter-.027*shove+.31*fling+
    .019*rattle+.009*sin(dz*2.72)*pulse(1.27,1.51,1.97,2.12)-
    .13*wind-.014*load-.055*tension+.21*impulse(t,snap)-.18*e(12.55,13);
  const jump=clamp(1-((q.air||0)-t)/R.hop),lift=6.4*jump*(1-jump);
  const body={...point(track,-Math.sign(roll)*.61*(1-cos(roll)),.61*Math.abs(sin(roll))+.014*Math.abs(rattle),0),yaw:track.yaw-.7*e(12.55,13.29),
    pitch:track.pitch+.22*sin(jump*2*PI)+.014*rattle+.05*counter-.21*e(12.55,12.82),bank:track.bank+roll};
  body.y+=lift+q.settle*entry;
  body.x-=cos(track.yaw)*2.45*e(12.55,13.33);
  body.z+=sin(track.yaw)*2.45*e(12.55,13.33);
  const leverAngle=-.31+.055*e(5.72,5.9)+.068*first+.123*second+.145*pull+.01*tremor;
  const pivot=V(...C().socket);
  const grip=V(0,.36*cos(leverAngle),.36*sin(leverAngle)).add(pivot);
  const broken=t>=snap,drop=max(0,time-C().dropAt);
  // Match both position and angular velocity at fracture. The snapped
  // lower end goes up with the handle, leaving a bronze stub in the clevis.
  grip.lerp(V(.704,1.578,.088),e(snap,9.36)).lerp(V(.686,1.417,.06),e(9.4,9.77));
  grip.x+=drop*1.22;grip.y+=drop*(2.7-11*drop);grip.z+=drop*.48;
  const lever={effort,brakeAt,pivot,grip,angle:leverAngle+.48*recoil+.42*e(9.43,9.77)+drop*7.6,
    tilt:broken?-.96*e(snap,9.54)-drop*6:0,broken,visible:drop<.56};
  // x, foot y, z, pelvis heading, chest pitch, helmet pitch and yaw
  // relative to the chest. Look leads the turn in both directions.
  let [x,y,z,yaw,chest,nod,look]=keys(t,[
    [0,0,.46,.13,PI,.21,-.12,0],[.29,0,.46,.13,3.31,.18,-.35,.7],
    [.63,-.08,.46,.03,4.25,.19,-.75,.12],[.74,.12,.46,.18,4.24,-.32,-.22,.08],
    [1.08,.05,.46,.16,4.34,.09,-.49,.08],[1.23,-.12,.46,.04,4.45,.4,-.68,.09],
    [1.59,.14,.46,.21,4.24,-.34,-.18,.14],[1.94,.04,.46,.06,4.38,.29,-.65,.04],
    [2.15,-.13,.46,-.02,4.25,.54,-.68,.16],[2.32,-.07,.46,-.14,4.72,-.19,-.46,.24],
    [2.58,-.24,.46,0,4.92,.31,-.59,.07],[2.94,-.19,.46,.07,4.95,.26,.12,.12],
    [3.38,-.08,.46,.13,3.95,.22,.02,.29],[3.69,-.05,.46,.12,3.47,.14,-.22,-.39],
    [3.93,0,.46,.12,PI,-.12,.09,0],[4.16,0,.46,.09,PI,.14,-.11,0],
    [4.94,0,.46,.09,PI,.12,-.08,0],[5.22,.06,.46,.06,2.22,.19,.23,-.62],
    [5.67,.22,.46,-.135,PI/2,.28,.09,0],[6.48,.22,.46,-.135,PI/2,.28,.09,0],
    [6.79,.22,.46,-.135,1.75,.08,-.09,1.22],[7.24,.22,.46,-.135,1.75,.08,-.09,1.22],
    [7.43,.22,.46,-.13,PI/2,.23,.14,0],[7.93,.22,.46,-.12,PI/2,.22,-.27,1.19],
    [8.48,.225,.46,-.1,PI/2,.3,.13,.06],[8.92,.225,.46,-.1,PI/2,.3,.13,.06],
    [9.21,.23,.46,-.07,PI/2,.1,.04,0],[9.36,.12,.46,.05,PI/2,-.36,.22,0],
    [9.87,.065,.46,.02,PI/2,.03,.44,0],[10.42,.065,.46,.02,PI/2,.03,.44,0],
    [10.8,.13,.46,.02,1.84,.03,-.06,1.24],[11.17,.05,.46,.02,PI,-.18,.17,.03],
    [11.62,0,.46,.08,PI,.18,-.11,-.03],[11.8,.04,.46,.08,2.63,.2,-.16,-1],
    [12.1,0,.46,.14,0,.15,-.18,0],[12.27,0,.46,.16,0,.59,-.54,0],
    [12.39,0,.46,.17,0,-.16,.14,0],[12.69,0,.46,.17,0,.54,-.5,0]
  ]);
  // He braces against the rear board as the Basic rides the forward
  // corner. Keep their silhouettes apart from the platform side.
  const split=pulse(.22,.61,2.26,2.9);
  z+=.18*split;
  yaw+=.17*load-.18*wind;
  // Keep the raider on the near rim. Finish the turn on center
  // before the rider reaches across to the right-hand brake.
  if(t<3.93){x=-x;yaw=2*PI-yaw;look=-look}
  // The left shoulder coils away from the opponent. Plant the opposite
  // boot and rotate through the hit before looking past the tumbling hull.
  const coil=pulse(1.83,2.12,2.14,2.26),hook=pulse(2.14,2.27,2.31,2.74);
  yaw+=.48*coil-.56*hook;
  z+=.204*coil+.126*hook;
  x-=.16*coil+.072*hook;
  chest-=.29*coil;
  const space=pulse(5.18,5.61,9.18,9.4);
  chest-=.2*space+.15*shove;nod+=.16*space;
  // Plant inside the sideboard. Hips counter the pull, while the head
  // stays tipped toward the lever. Each pull takes up a little more slack.
  const hauling=space*(.48*first+.74*second+.38*brace+.95*pull);
  x-=.11*hauling;
  z+=.11*space+.105*hauling;
  yaw+=.16*hauling;
  chest-=.52*hauling;chest+=.024*tremor;
  nod+=.28*hauling;
  nod+=.1*tension;
  const leap=min(.86,max(0,time-launchAt)),launch=e(12.27,12.46),panic=pulse(10.99,11.25,12,12.23);
  const crouch=max(0,.09*wind+.061*brace+.18*pulse(12.06,12.24,12.26,12.39)+.054*slam);
  // Two short retreat steps, then a planted compression at the rear sill.
  const scramble=pulse(11.09,11.49,12.17,12.27);
  const stride=sin(15*(t-11.09))*scramble;
  x+=.062*stride;
  z+=.235*e(11.12,12.22);
  const feet=point(body,x,y,z);
  // After launch momentum is in the track frame, independent of wreck yaw.
  if(leap>0&&!after){
    // Once the bumper hits, carry Joelbot forward independently through
    // the breach. Braking belongs to the wagon alone.
    const launchMotion=q.travel(launchAt);
    const free=motion.s-launchMotion.s-launchMotion.speed*leap;
    feet.copy(point(track,.34*leap,.46+leap*(9-10.6*leap),.395+leap*(2.08+2.27*ease(.06,.32,leap))+free));
  }
  const shock=pulse(3.71,3.83,5.06,5.25)+pulse(10.02,10.13,12.83,13);
  const eyes=[1+.78*shock,1+.56*shock-.49*fight-.76*tension-.7*brace-.89*pulse(9.31,9.41,9.52,9.66)];
  const actor={feet,yaw:yaw+(leap?track:body).yaw,pitch:(leap?track:body).pitch,bank:leap?-.22*launch:body.bank,
    chest,nod,look,crouch,eyes,wind,panic,launch,fight,brace,fling,roll:load*.21-.18*counter,
    coil,hook,hauling,stride,hands:pulse(5.14,5.72,10.76,10.89),prone:0,stand:1,release:0};
  if(after){
    const stand=e(15.41,16.96),prone=1-e(15.18,16.49),scan=e(16.76,17.12)-1.85*e(17.21,17.66)+.85*e(17.88,18.49);
    const awake=e(15.2,15.61)*(1-.87*pulse(16.59,16.65,16.68,16.76));
    Object.assign(actor,{feet:V().copy(m.spawn),yaw:m.spawn.face,pitch:0,bank:0,prone,stand,release:e(18.65,19.24),
      chest:.59*(1-stand)+.08*scan,nod:-.64*pulse(15,15.81,16.02,16.83)+.16*(1-stand),
      look:.81*scan,eyes:[1,.1+.9*awake],crouch:.19*pulse(15.36,16.19,16.27,16.94),launch:0});
  }
  const raider={visible:time<release+.49};
  if(raider.visible){
    Object.assign(raider,intercept(R,m,time,q.travel(.68).s));
    const pos=raider.position,h=max(0,time-release),fold=pulse(.68,.74,.76,.91);
    const rim=point(body,.61,1.25,-.64);
    if(t>=.68)pos.copy(point(body,.61-.137*load+.046*wind,1.25-.061*wind,-.64-.09*load-.084*wind));
    // Carry the forward component through the throw. He falls away
    // to starboard, just downstream of the last gate.
    if(h>0){
      const at=q.travel(release),mark=m.line.frame(at.s);
      const thrown=point(mark,.75+7*h,1.22+h*(6.4-11.8*h),-.64-h*(at.speed+3.9));
      pos.lerp(thrown,ease(0,.04,h));
    }
    Object.assign(raider,{yaw:track.yaw-1.13+.36*e(.68,1.1)-h*4,roll:h*8-.18*counter,
      size:.92-.32*fold-.17*wind,pitch:.32+.57*fold-.78*pulse(2.26,2.35,2.45,2.8)-.46*counter-.37*shove+.35*load+.4*wind,
      contact:e(.675,.68)*(1-e(2.21,2.26)),rim,
      flail:min(1,h*9),punch:load-counter-.52*shove});
  }
  return {t:time,travel:q.travel,acting:t,shot:C().shot(time),motion,track,body,actor,lever,raider,over,after,black:time>=C().black&&!after};
}

// Match the final wake frame to the same constrained orbit used in play.
// Room bounds include camera space beyond the physical walking rectangle.
export function orbit(m,s,fov){
  const {room}=m,aim=V(s.cx,s.cy,s.cz),p=room.local(aim),a=s.angle-room.origin.yaw;
  const cp=cos(s.pitch),dir=V(cp*sin(a),sin(s.pitch),cp*cos(a));
  let boom=min(8.6,s.cameraDistance);
  for(const [k,lo,hi] of [['x',-8.25,8.25],['y',.27,8.1],['z',-17.65,-1.35]]){
    if(Math.abs(dir[k])>.001)boom=min(boom,((dir[k]>0?hi:lo)-p[k])/dir[k]);
  }
  const eye=V().copy(room.at(p.x+dir.x*boom,p.y+dir.y*boom,p.z+dir.z*boom));
  return {eye,aim,fov};
}
export function compose(m,b,distance,fov){
  const {acting:t,shot:{name,u},track}=b,{mix,ease}=C();
  const p=(...v)=>point(track,...v),room=(...v)=>V().copy(m.room.at(...v));
  const cam=(eye,aim,fov)=>({eye,aim,fov});
  const ride=(eye,aim,fov)=>cam(p(...eye),p(...aim),fov);
  switch(name){
    case 'intercept':{
      // Stay over the platform-side shoulder through the landing.
      // Retain the original down-line target and one-second push.
      const rider=p(.36,1.64,-.4),mark=room(2.35,1.85,C().lead-52);
      const push=ease(0,1,b.t);
      return cam(p(1.53+.38*push,3.02-.55*push,4.19-1.24*push),mark.lerp(rider,.89+.11*push),49+6*push);
    }
    case 'tussle':
      return ride([2.06-.11*u,2.08-.16*u,.24-.18*u],[.27,1.58,-.19],44-2*u);
    case 'platform':{
      // Look across the track from between the loading-deck roof posts.
      const z=C().stationBack+1.4,eyeY=1.4;
      return cam(room(5.22,eyeY,z),room(0,eyeY,z),55);
    }
    case 'throw':{
      // Keep the two profiles separated until the raider clears the rim.
      // Follow his exit briefly, then settle on Joelbot looking ahead.
      const elapsed=b.t-C().release;
      const turn=ease(.22,.96,elapsed),follow=between(elapsed,0,.16,.16,.45);
      const a=-.036+1.026*turn,r=2.32-.05*turn;
      return ride([r*cos(a),2.15-.28*turn,-r*sin(a)],
        [.26*(1-turn)+.57*follow,1.56+.28*follow,-.16*(1-turn)],47-10*turn);
    }
    case 'brake':
      return ride([2.14-.17*u,2.05+.09*u,-1.57],[.27,1.36,-.02],43-4*u);
    case 'barrier':case 'closing':{
      // Matched looks down the right rail. The second opens out as
      // the lintel grows to fill the frame.
      const near=name==='closing';
      return cam(p(near?1.18:1.62,1.58,-1.18),room(0,2.16,0),near?9.7+1.4*u:6.1-.9*u);
    }
    case 'retry':
      // Open up to show the whole tub pitching under the second yank.
      return ride([1.56+.34*u,1.95,-2.29+.14*u],[.26,1.32,-.04],46);
    case 'strain':
      return ride([1.53-.12*u,1.82,-1.34],[.31,1.4,-.01],44);
    case 'reaction':
      return ride([1.69-.38*u,1.73+.19*u,-.83-1.03*u],
        [.32-.28*u,1.49+.12*u,-.03],33-3*u);
    case 'escape':{
      // Stay behind the right shoulder. Let the cart run out from under
      // the lens at impact and follow the independent airborne trajectory.
      const retreat=ease(10.77,12.36,t),jump=ease(12.13,12.76,t);
      const fly=ease(12.27,12.69,t),hit=ease(0,.32,b.over);
      const eye=p(.84+.58*retreat+.79*hit,1.96+.39*retreat+.67*jump,
        1.63+1.78*retreat+1.91*jump);
      // Hold Joelbot in the foreground until the wall punches through.
      const aim=p(.11*(1-retreat),1.57+.18*retreat+1.23*fly-.73*hit,.12+.18*retreat-1.85*hit);
      return cam(eye,aim,39+10*retreat+13*jump);
    }
    case 'black':case 'down':return cam(room(1.8+.54*u,.56+.46*u,-10.07),room(0,.27+.4*u,-8.5),39);
    case 'rise':return cam(room(1.69-.6*u,1.29,-10.61),room(0,.66+.27*u,-8.27),39);
    case 'release':{
      const {x,y,z,face}=m.spawn;
      const end=orbit(m,{cx:x,cy:y+.85,cz:z,angle:face+PI,pitch:.34,cameraDistance:distance},fov);
      return cam(room(-1.12,1.63,-5.38).lerp(end.eye,u),room(0,.94,-8.81).lerp(end.aim,u),mix(43,fov,u));
    }
  }
}
