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
// Carry velocity through the pivot and steps. Use a shared slope at
// each knot, with zero speed only at an actual reversal of direction.
function stride(t,rows){
  const last=rows.length-1;
  let i=1;
  while(i<last&&t>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],dt=b[0]-a[0],u=C().clamp((t-a[0])/dt);
  function slope(n,k){
    // At release the feet themselves acquire 8.15 m/s upward.
    // Subtract that component from the pelvis extension exactly once.
    if(rows[n][0]===13.77)return [.43,3.45,0,.96,1.1,n===i?-7.6:.55,-.6,0][k-1];
    if(!n||n===last)return 0;
    const delta=j=>(rows[j][k]-rows[j-1][k])/(rows[j][0]-rows[j-1][0]);
    const l=delta(n),r=delta(n+1);
    return l*r<=0?0:2*l*r/(l+r);
  }
  return a.slice(1).map((v,j)=>{
    const k=j+1;
    return C().mix(v,b[k],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*slope(i-1,k)-u*slope(i,k));
  });
}
// Keep the shelf fixed while the player still owns the wagon. Resolve
// the last fraction of a metre of landing prediction only after takeover.
export function intercept(R,m,time,landing){
  const {pounce,land,clamp,lead}=C(),start=R.end-lead;
  const ledge=m.line.frame(start+15),u=clamp((time-pounce)/(land-pounce));
  const position=point(ledge,2.38,.58,0);
  if(u){
    position.lerp(point(m.line.frame(landing),.025,1.25,-.904),u);
    position.y+=2.8*u*(1-u);
  }
  return {visible:true,ledge,position,yaw:ledge.yaw-1.13+.99*u,roll:0,size:1,pitch:.23,
    flight:u,contact:0,flail:0,punch:0,coil:between(time,.14,.32,.34,pounce)};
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
  const {mix,ease,clamp,impact,wake,launchAt}=C(),e=(a,b)=>ease(a,b,t),pulse=(...times)=>between(t,...times);
  const motion=q.travel(time),over=max(0,time-impact),after=time>=wake;
  const track=m.line.frame(min(motion.s,R.end));
  if(motion.s>R.end)Object.assign(track,m.room.at(0,0,R.end-motion.s));
  const load=pulse(1.36,1.57,1.8,2.05),wind=pulse(1.9,2.14,2.16,2.32);
  const slam=impulse(t,.68);
  // The return shove lands in real time as the shoulders load for the throw.
  const counter=impulse(t,1.16)+.65*impulse(t,1.56);
  const shove=impulse(t,1.63),fling=impulse(t,2.26);
  const {first,second,brace,pull,tension,effort}=brakePose(t);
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
  // Physical lever stops. A small slip between pulls resets his stance.
  const stop=-.16,loaded=.19;
  const effortAngle=stop+.132*first+.246*second+.042*brace+.35*pull+.006*tremor;
  const broken=time>=C().snap,drop=max(0,time-C().dropAt);
  const angle=broken?loaded:effortAngle;
  const pivot=V(...C().socket),L=C().shaftLength;
  const grip=V(0,L*cos(angle),L*sin(angle)).add(pivot);
  const seconds=time;
  time=C().stageTime(seconds);
  const E=(a,b)=>ease(a,b,time),P=(...k)=>between(time,...k);
  const pop=E(10.4,10.59),settle=E(10.6,10.99),inspect=E(11,11.35);
  grip.z+=.377*pop-.099*settle-.045*inspect;
  grip.y+=.154*pop-.122*settle+.039*inspect;
  grip.x+=drop*2.76;grip.y+=drop*(3-11*drop);grip.z-=drop*.83;
  const lever={effort,brakeAt,pivot,grip,angle:angle+.74*pop-.69*settle+.46*inspect+drop*7.6,
    tilt:drop*7,broken,visible:drop<.55};

  // Feet in the tub, with independent pelvis and shoulder headings.
  // The Basic wins the first exchange. Duck under the next ram, leave
  // daylight between them, then wind the left shoulder past the hip.
  let [x,z,hip,twist,chest,crouch,nod,look]=keys(time,[
    [0,0,.13,0,0,.18,0,-.12,0],
    [.36,0,.14,-.12,-.14,.15,.025,-.19,-.54],
    [.65,0,.22,-.25,-.1,-.12,.028,-.39,.12],
    [.77,-.04,.37,-.16,.21,-.36,.109,.06,.08],
    [1.03,-.03,.34,0,.28,-.13,.079,-.1,-.27],
    [1.16,0,.113,0,-.52,-.16,.024,-.02,.51],
    [1.36,0,.17,0,-.19,.04,.05,-.23,.13],
    [1.51,-.02,.106,0,.52,-.12,.024,-.09,-.41],
    [1.68,0,.19,0,.16,.04,.058,-.3,-.19],
    [1.86,.06,.38,.13,.42,-.38,.092,.13,-.42],
    [2.12,.08,.35,.18,.33,-.17,.078,-.02,-.45],
    [2.28,-.02,.123,-.19,-.39,-.15,.028,-.02,.55],
    [2.55,-.01,.2,-.14,-.23,.24,.046,-.41,.41],
    [2.86,.02,.34,.12,.11,-.19,.065,.05,-.17],
    [3.14,.05,.33,.35,.66,.39,.124,-.38,-.83],
    [3.32,.055,.3,.29,.77,.44,.132,-.53,-.91],
    [3.432,.06,.239,-.32,-.09,.14,.08,-.51,-.32],
    [3.52,.04,.097,-.65,-1.26,.113,.002,-.1,1.26],
    [3.635,.046,.104,-.7,-1.39,.23,.046,-.21,1.18],
    [3.83,.03,.05,-.21,-.42,.19,.08,-.44,.46],
    [4.14,.02,.14,0,-.15,.05,.02,-.21,.51],
    [4.41,0,.11,0,0,-.14,.02,.16,0],
    [4.64,0,.11,0,0,-.06,.02,.1,0],
    [5.16,0,.11,0,0,.08,.02,.1,0],
    [5.46,0,-.013,0,0,.29,.052,.21,0],
    [5.87,0,-.238,0,0,.39,.048,.11,0],
    [6.01,0,-.238,0,0,.39,.048,.11,0],
    [6.43,0,-.207,0,0,.076,.084,-.014,0],
    [6.67,0,-.207,0,0,.055,.073,.18,0],
    [6.98,0,-.238,0,0,.39,.062,-.4,0],
    [7.55,0,-.238,0,0,.39,.054,-.48,-.22],
    [8.19,0,-.165,0,0,-.125,.024,.035,0],
    [8.51,0,-.165,0,0,-.115,.035,.31,0],
    [8.96,0,-.228,0,0,.31,.09,.1,0],
    [9.36,0,-.235,0,0,.35,.114,-.32,0],
    [9.86,0,-.23,0,0,.33,.095,.19,0],
    [10.4,0,-.13,0,0,-.42,.025,.39,0],
    [10.595,0,.205,0,0,-.51,.062,.44,0],
    [10.99,0,.108,0,0,-.04,.06,.42,0],
    [11.32,0,.1,0,0,.095,.05,.34,-.12],
    [11.61,0,.1,0,0,-.065,.023,.012,0],
    [12.29,0,.1,0,0,-.08,.022,.04,0],
  ]);
  if(time>12.29&&!after){
    [x,z,hip,twist,chest,crouch,nod,look]=stride(time,[
      [12.29,0,.1,0,0,-.08,.022,.04,0],
      [12.47,-.031,.068,-.085,-.22,.11,.048,-.18,-.94],
      [12.68,-.047,-.082,-.71,-.65,.149,.074,-.23,-1.03],
      [12.83,-.024,-.179,-1.65,-.49,.148,.101,-.19,-.64],
      [13.02,-.039,-.146,-2.83,-.19,.31,.066,-.27,-.15],
      [13.145,-.048,-.082,-3.02,.14,.38,.039,-.32,-.04],
      [13.26,.03,.001,-3.17,.29,.44,.091,-.35,-.16],
      [13.395,.057,.079,-3.19,.01,.39,.035,-.31,.02],
      [13.52,-.012,.121,-3.09,-.29,.43,.084,-.32,.21],
      [13.63,-.057,.13,-3.12,-.26,.53,.115,-.48,.18],
      [13.695,-.036,.138,-PI,-.128,.48,.143,-.5,.12],
      [13.74,-.014,.151,-PI,.006,.268,.101,-.23,.02],
      [13.77,0,.212,-PI,.05,.214,-.026,-.21,0],
      [13.806,.014,.336,-PI,.094,.29,-.015,-.268,-.04],
      [13.975,.03,.39,-PI,.225,.74,.048,-.6,-.21],
      [14.28,0,.39,-PI,-.31,.92,.07,-.66,.16],
      [14.62,0,.39,-PI,-.59,1.21,.08,-.82,.5]
    ]);
  }
  // Work against the handle, then absorb the kick with a recovery step.
  const hands=P(5.43,5.87,12.28,12.47);
  const seated=E(5.5,5.87)*(1-E(12.28,12.45));
  const sweep=sin(time*42)*.013*tension;
  // Keep the visor behind the knuckles even at the bottom of the dip.
  const setFeet=P(5.35,5.71,10.4,10.54);
  chest-=max(0,chest-.162)*setFeet;
  crouch-=max(0,crouch-.062)*setFeet;
  nod-=.076*setFeet;
  chest+=sweep;
  look-=.088*P(9.08,9.32,10.4,10.78);
  nod=mix(nod,.242-.091*E(9.94,10.39)-chest,P(9.05,9.26,10.39,10.74));
  x+=.055*P(2.92,3.12,3.34,3.43);
  chest-=.11*P(2.95,3.08,3.34,3.4);
  const reach=.345-.006*first+.006*pull-.094*pop+.087*settle;
  z=mix(z,grip.z+drop*.83+reach+.213*sin(chest),seated);
  const leap=max(0,seconds-launchAt),launch=E(13.77,13.94);
  const feet=point(body,x,.46,z);
  if(leap>0&&!after){
    // Depart from the actual takeoff pose. The cart subsequently loses
    // forward speed and slews sideways, the rider retains his velocity.
    const at=q.travel(launchAt),base=m.line.frame(at.s);
    feet.copy(point(base,.43*leap,.46+leap*(8.15-10.7*leap),.212+(3.45-at.speed)*leap));
  }
  const widened=P(4.16,4.34,5.26,5.55)+P(10.43,10.55,11.11,11.3)+P(11.41,11.59,12.84,13.02);
  // Catch the wall in a squint, open fast and settle on the threat.
  const lock=P(4.02,4.14,4.14,4.41);
  look-=.42*lock;nod+=.17*lock;
  const blink=P(4.035,4.14,4.162,4.258),shock=P(4.175,4.31,4.347,4.58);
  const eyes=[1+.61*widened+.28*shock-.19*blink,1+.43*widened+.20*shock-.59*blink-.62*P(3,3.17,3.54,3.74)-.71*tension-.84*P(8.94,9.4,9.86,10.23)];
  const actor={feet,yaw:PI+hip+(leap?track:body).yaw,pitch:leap?0:body.pitch,bank:leap?-.41*launch:body.bank,
    chest,nod,look,crouch,eyes,twist,hip,z,leap,launch,hands,roll:.16*counter-.19*P(3,3.26,3.35,3.48),
    prone:0,stand:1,release:0};
  if(after){
    const stand=e(15.41,16.96),prone=1-e(15.18,16.49),scan=e(16.76,17.12)-1.85*e(17.21,17.66)+.85*e(17.88,18.49);
    const awake=e(15.2,15.61)*(1-.87*pulse(16.59,16.65,16.68,16.76));
    Object.assign(actor,{feet:V().copy(m.spawn),yaw:m.spawn.face,pitch:0,bank:0,twist:0,roll:0,prone,stand,release:e(18.65,19.24),
      chest:.59*(1-stand)+.08*scan,nod:-.64*pulse(15,15.81,16.02,16.83)+.16*(1-stand),
      look:.81*scan,eyes:[1,.1+.9*awake],crouch:.19*pulse(15.36,16.19,16.27,16.94),launch:0});
  }
  const raider={visible:time<release+.49};
  if(raider.visible){
    Object.assign(raider,intercept(R,m,time,q.travel(C().land).s));
    const h=max(0,time-release);
    if(time>=C().land){
      const [dx,dz,tilt,crush]=keys(time,[
        [.68,.025,-.904,.22,0],[.77,.04,-.85,.56,.28],[.94,.04,-.75,.21,.05],
        [1.16,.03,-.712,.38,.04],[1.29,.02,-.905,-.41,.09],
        [1.51,.08,-.73,.32,.11],[1.69,.04,-.82,.07,.14],
        [1.83,.045,-.54,.65,.06],[2.09,.035,-.64,.47,.04],
        [2.27,.035,-.736,.33,.09],[2.42,.005,-.94,-.42,.16],[2.68,-.035,-.82,.21,.05],
        [2.96,.08,-.66,.4,.1],[3.18,.045,-.77,.11,.25],
        [3.38,.024,-.84,.07,.17],[3.52,.032,-.868,.38,.13]
      ]);
      const kick=max(0,h-.026),recoil=ease(0,.064,h);
      const side=dx-.165*E(2.39,3.21);
      const rim=point(body,side,1.25,-.91);
      const pos=point(body,side,1.25,dz-.16*E(2.65,3.16));
      // The shell takes the hit first. Only then do the tracks peel away.
      if(h){
        const at=q.travel(release),mark=m.line.frame(at.s);
        pos.lerp(point(mark,side-4*kick,1.25+kick*(5.75-11.5*kick),dz-.16-.16*recoil-kick*5-h*at.speed),ease(0,.055,h));
      }
      Object.assign(raider,{position:pos,yaw:track.yaw-.14+kick*5,roll:-h*7-.15*counter,
        pitch:tilt-1.44*recoil,size:1-crush,contact:1-ease(.026,.064,h),rim,
        flail:min(1,kick*10),punch:load-counter-.52*shove});
    }
  }
  return {t:seconds,poseTime:time,travel:q.travel,acting:t,shot:C().shot(seconds),motion,track,body,actor,lever,raider,over,after,black:seconds>=C().black&&!after};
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
  // A fixed span in the subject plane. Pulling back contracts the
  // field of view, driving in expands it by the reciprocal factor.
  function dolly(eye,aim,span){
    return cam(eye,aim,360/PI*Math.atan(.5*span/eye.distanceTo(aim)));
  }
  // Quintic endpoints give zero velocity and acceleration at both
  // cuts. Interpolate in log distance so the final approach can coast.
  const slide=u=>u*u*u*(10+u*(6*u-15));
  const phase=(b.t-b.shot.start)/(b.shot.end-b.shot.start);
  switch(name){
    case 'intercept':{
      // Stay over the platform-side shoulder through the landing.
      // Retain the original down-line target and one-second push.
      const rider=p(.36,1.64,-.4),mark=room(2.35,1.85,C().lead-52);
      const push=ease(0,1,b.t);
      return cam(p(1.53+.38*push,3.02-.55*push,4.19-1.24*push),mark.lerp(rider,.89+.11*push),49+6*push);
    }
    case 'tussle':
      return ride([2.22-.11*u,2.29-.14*u,-.18-.05*u],[0,1.4,-.21],41+3*u);
    case 'platform':{
      // Inside the row of posts. See both gate leaves beyond the lens.
      const z=C().stationBack+1.1;
      return cam(room(2.74,1.43,z),room(0,1.43,z),88);
    }
    case 'throw':{
      const turn=ease(3.71,4.46,b.t),kick=impulse(b.t,C().release);
      const follow=between(b.t,3.48,3.66,3.72,4.07);
      const a=.32+.88*turn;
      return ride([1.98*cos(a),2.22-.37*turn+.045*kick,-1.98*sin(a)],
        [0,1.42+.095*follow,-.25-.11*follow+.054*kick+.39*turn],45-10*turn+3*follow);
    }
    case 'brake':
      return ride([1.47,3.23-.12*u,-1.62],[0,1.23,-.25],40-4*u);
    case 'alarm':{
      const recoil=slide(phase),distance=1.13*Math.pow(2.95,recoil);
      // Account for the visor moving rearward as his chest straightens.
      const z=b.actor.z-.39-.535*sin(b.actor.chest);
      return dolly(p(.113*distance,1.533,z-distance),p(0,1.533,z),.912);
    }
    case 'barrier':{
      // Stay on the visor axis. Widen the lens steadily while driving
      // in faster than the zoom, so the wall grows and the posts pass.
      // Carry a fifth of the push through both cuts at constant log rate.
      const push=Math.pow(1.95,.2*phase+.8*slide(phase));
      const range=158*Math.pow(.7,phase)/push;
      return dolly(room(0,1.535,range),room(0,1.68,0),23.4/push);
    }
    case 'closing':
      // Follow the rails at a restrained, steady rush. Keep the wall ahead.
      return cam(room(.14,1.35,mix(31,13.5,phase*(1.2-.2*phase))),room(0,2,0),52);
    case 'retry':{
      // Shoot across the right hand from inside the tub, allowing
      // the transverse bar to travel through the frame on the pull.
      const g=b.lever.grip,d=g.z+.695;
      return cam(point(b.body,.439,1.168,-.863+.04*d),
        point(b.body,.105,g.y-.013,-.687+.53*d),54);
    }
    case 'strain':
      return ride([.104,.97,-1.43],[0,1.2,-.315],70-5*ease(10.18,10.65,b.poseTime));
    case 'reaction':
      return ride([.63-.39*u,1.63,-1.76],[0,1.47+.06*u,.033],39-4*u);
    case 'escape':{
      // See over the back board on the turn. Raise the lens ahead
      // of the climb and leave room below both feet for the push.
      const t=b.poseTime,run=ease(12.32,13.33,t),rise=ease(13.21,13.651,t);
      const fly=ease(13.704,14.114,t),roll=ease(14.02,14.49,t);
      const local=b.actor.feet.clone().sub(V().copy(track)).applyAxisAngle(V(0,1,0),-track.yaw);
      // Smooth only the camera across the change to ballistic velocity.
      const s=b.actor.leap,soft=max(0,.105-Math.abs(t-13.77))**2/.42;
      const y=1.35-.06*run+.597*rise+local.y-.46-2*s+1.5*s*s+6.15*soft-.017*fly;
      const z=.103+.47*run+.43*rise+(s?local.z-.212:0)+1.8*s+5.25*soft;
      return cam(p(.89+.22*run+.18*rise-.33*fly,y+.538+.59*run-.53*rise-.578*fly,
          z+1.527+.04*run+.09*rise+.365*fly),
        p(-.14*rise-.06*roll,y,z-.3*roll),39+3*run+3*rise+6*fly+6*roll);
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
