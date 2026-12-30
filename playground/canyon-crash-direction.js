// All wagon-space blocking uses +X rider right, -Z forward, Y up.
// The camera follows the survey, never the roll of the tub.
import * as T from './vendor/three.module.min.js';
const {sin,cos,PI,exp,max,min,atan,tan}=Math;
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
export function block(R,m,q,t){
  const {ease,clamp,snap,impact,wake}=C(),e=(a,b)=>ease(a,b,t),pulse=(...times)=>between(t,...times);
  const motion=q.travel(t),over=max(0,t-impact),after=t>=wake;
  const track=m.line.frame(min(motion.s,R.end));
  if(motion.s>R.end)Object.assign(track,m.room.at(0,0,R.end-motion.s));
  const load=pulse(1.36,1.57,1.8,2.05),wind=pulse(1.9,2.14,2.16,2.32);
  const fight=pulse(.35,.66,2.24,2.69),slam=impulse(t,.68),counter=impulse(t,1.16);
  const shove=impulse(t,1.63),fling=impulse(t,2.26);
  const first=pulse(5.85,6.32,6.53,6.72),second=pulse(7.24,7.71,7.87,8.11);
  const brace=pulse(8.04,8.57,8.89,9.19),pull=e(8.9,9.21),recoil=pulse(9.21,9.34,9.41,9.84);
  const tension=.5*first+.85*second+pull*(1-e(snap,9.31));
  const tremor=tension*tension*sin(t*53);
  const roll=-(q.lean||0)*.34*(1-e(0,.32))+.39*slam-.33*counter+.35*shove-.39*fling+
    .13*wind-.15*load-.055*tension+.21*impulse(t,snap)-.18*e(impact,13);
  const jump=clamp(1-((q.air||0)-t)/R.hop),lift=5.8*jump*(1-jump);
  const body={...point(track,0,.61*Math.abs(sin(roll))+lift,0),yaw:track.yaw-.7*e(impact,13.29),
    pitch:track.pitch+.15*sin(jump*2*PI)+.09*counter-.21*e(impact,12.82),bank:track.bank+roll};
  body.x-=cos(track.yaw)*2.45*e(impact,13.33);
  body.z+=sin(track.yaw)*2.45*e(impact,13.33);
  const leverAngle=-.31+.053*first+.116*second+.2*pull+.01*tremor;
  const pivot=V(...C().socket);
  const grip=V(0,.36*cos(leverAngle),.36*sin(leverAngle)).add(pivot);
  const broken=t>=snap,drop=max(0,t-10.8);
  // Match both position and angular velocity at fracture. The snapped
  // lower end goes up with the handle, leaving a bronze stub in the clevis.
  grip.lerp(V(.516,1.535,.078),e(snap,9.36)).lerp(V(.592,1.339,.04),e(9.4,9.77));
  grip.x+=drop*1.22;grip.y+=drop*(2.7-11*drop);grip.z+=drop*.48;
  const lever={pivot,grip,angle:leverAngle+.48*recoil+.42*e(9.43,9.77)+drop*7.6,
    tilt:broken?-.96*e(snap,9.54)-drop*6:0,broken,visible:drop<.69};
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
    [12.1,0,.46,.14,0,.15,-.18,0],[12.26,0,.46,.16,0,.59,-.54,0],
    [12.39,0,.46,.17,0,-.16,.14,0],[12.69,0,.46,.17,0,.54,-.5,0]
  ]);
  const space=pulse(5.18,5.61,9.18,9.4);
  chest-=.2*space;nod+=.16*space;
  chest-=.21*tension;chest+=.024*tremor;
  nod+=.1*tension;
  const leap=min(.84,max(0,t-12.27)),launch=e(12.26,12.46),panic=pulse(10.99,11.25,12,12.23);
  const crouch=.09*wind+.061*brace+.18*pulse(12.06,12.24,12.26,12.39)+.054*slam;
  const feet=point(body,x,y,z);
  // After launch momentum is in the track frame, independent of wreck yaw.
  if(leap>0&&!after){
    // Once the bumper hits, carry Joelbot forward independently through
    // the breach. Braking belongs to the wagon alone.
    const free=over?1.04-q.travel(impact).speed*over-(R.end-motion.s):0;
    feet.copy(point(track,.34*leap,.46+leap*(9-12*leap),.16+leap*5.45+free));
  }
  const shock=pulse(3.71,3.83,5.06,5.25)+pulse(10.02,10.13,12.83,13);
  const eyes=[1+.78*shock,1+.56*shock-.49*fight-.76*tension-.7*brace-.89*pulse(9.31,9.41,9.52,9.66)];
  const actor={feet,yaw:yaw+(leap?track:body).yaw,pitch:(leap?track:body).pitch,bank:leap?-.22*launch:body.bank,
    chest,nod,look,crouch,eyes,wind,panic,launch,fight,brace,fling,roll:load*.21-.18*counter,
    hands:pulse(5.29,5.72,10.76,10.89),prone:0,stand:1,release:0};
  if(after){
    const stand=e(15.41,16.96),prone=1-e(15.18,16.49),scan=e(16.76,17.12)-1.85*e(17.21,17.66)+.85*e(17.88,18.49);
    const awake=e(15.2,15.61)*(1-.87*pulse(16.59,16.65,16.68,16.76));
    Object.assign(actor,{feet:V().copy(m.spawn),yaw:m.spawn.face,pitch:0,bank:0,prone,stand,release:e(18.65,19.24),
      chest:.59*(1-stand)+.08*scan,nod:-.64*pulse(15,15.81,16.02,16.83)+.16*(1-stand),
      look:.81*scan,eyes:[1,.1+.9*awake],crouch:.19*pulse(15.36,16.19,16.27,16.94),launch:0});
  }
  const raider={visible:t<3.28};
  if(raider.visible){
    const takeoff=q.travel(.2),landing=q.travel(.68),ledge=m.line.frame(takeoff.s+3.1);
    const u=clamp((t-.2)/.48),h=max(0,t-2.26),fold=pulse(.68,.74,.76,.91);
    const from=point(ledge,-2.76,.58,0);
    from.y=ledge.y+.58;
    const to=point(m.line.frame(landing.s),-.68,1.25,-.31);
    const rim=point(body,-.68+.22*load+.12*wind,1.25-.24*wind,-.31+.12*load);
    const pos=from.lerp(to,u).lerp(rim,e(.54,.68));
    pos.y+=4.9*u*(1-u);
    // The winner launches him across the near rail, not back to the ledge.
    if(t>2.2){
      const mark=m.line.frame(q.travel(2.26).s);
      pos.lerp(point(mark,-.64-7*h,1.19+h*(6.4-11.8*h),-.31+h*2.3),e(2.2,2.26));
    }
    Object.assign(raider,{ledge,position:pos,yaw:track.yaw+1.13+h*4,roll:-h*8+.18*counter,
      size:.92-.32*fold-.17*wind,pitch:.32+.57*fold-.46*counter+.35*load+.4*wind,
      flight:u,contact:e(.6,.68)*(1-e(2.2,2.26)),rim:point(body,-.68,1.25,-.31),
      flail:min(1,h*9),punch:load-counter,coil:pulse(0,.12,.16,.28)});
  }
  return {t,shot:C().shot(t),motion,track,body,actor,lever,raider,over,after,black:t>=C().black&&!after};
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
  const {t,shot:{name,u},track}=b,{mix,ease}=C();
  const p=(...v)=>point(track,...v),room=(...v)=>V().copy(m.room.at(...v));
  const cam=(eye,aim,fov)=>({eye,aim,fov});
  const ride=(eye,aim,fov)=>cam(p(...eye),p(...aim),fov);
  // Use actual sight-line distance for the long lens, including the grade.
  const barrier=room(0,2.39,0);
  switch(name){
    case 'intercept':return ride([-.56,2.68,3.36],[-1,1.57+.26*sin(PI*u),-2+1.92*u],58);
    case 'contact':return ride([.11,2.17,-2.59],[-.22,1.8,0],47-4*u);
    case 'wrestle':return ride([1.28,2.27,-1.93],[-.16,1.81,-.11],46);
    case 'throw':return ride([-.74-1.2*u,2.6,-4.23],[-.21-1.8*u,1.84,0],51);
    case 'notice':return ride([-.95+.87*u,1.7,-2.38+.49*u],[0,1.51,0],34-4*u);
    case 'zoom':{
      const eye=p(0,1.81,-1.08),k=ease(4.24,4.47,t),long=2*atan(3.28/eye.distanceTo(barrier));
      return cam(eye,barrier,180/PI*2*atan(mix(tan(PI/6),tan(long/2),k)));
    }
    case 'find':return ride([1.73,2.09,-1.51],[.19+.3*u,1.54-.13*u,-.09],37-6*u);
    case 'jam':return ride([1.73,1.69,-1.38],[.32,1.41,-.07],36-3*u);
    case 'closer':return cam(p(.55,1.74,-.63),barrier,29);
    case 'strain':return ride([1.73,1.88,-.69],[.34,1.44,-.1],44-4*u);
    case 'socket':return ride([1.69,1.23,-.71],[.78,1.22,-.08],36-7*u);
    case 'heave':return ride([.84,1.74,-1.85],[.28,1.41,0],39+7*ease(9.15,9.32,t));
    case 'broken':return ride([1.86-.21*u,1.68,-.97],[.33,1.468,.01],41-5*u);
    case 'reverse':{
      const k=ease(10.91,12.34,t),fly=ease(12.23,12.8,t);
      const eye=p(-.96+.98*fly,1.88+.19*k+.64*fly,1.9+2.29*k+.64*fly);
      return cam(eye,p(-.26+.26*fly,1.58+.93*fly,0),47+7*k+9*fly);
    }
    case 'collapse':return cam(room(4.45,2.04,5.21),room(0,1.51,-.64),55);
    case 'black':case 'down':return cam(room(1.8+.54*u,.56+.46*u,-10.07),room(0,.27+.4*u,-8.5),39);
    case 'rise':return cam(room(1.69-.6*u,1.29,-10.61),room(0,.66+.27*u,-8.27),39);
    case 'release':{
      const {x,y,z,face}=m.spawn;
      const end=orbit(m,{cx:x,cy:y+.85,cz:z,angle:face+PI,pitch:.34,cameraDistance:distance},fov);
      return cam(room(-1.12,1.63,-5.38).lerp(end.eye,u),room(0,.94,-8.81).lerp(end.aim,u),mix(43,fov,u));
    }
  }
}
