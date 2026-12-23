import * as T from './vendor/three.module.min.js';
// Aesthetic poses only. No physics, inventories, damage, aim, or weapon systems.
export const idleKinds={1:'swimmer',2:'western',3:'japanese',4:'arabian',5:'future'};
export const rareThreshold=7.65,rareChance=.20;
// The Arabian set owns two performances. One draw splits them 15/15/70, with no
// repeat veto, so the split holds for every episode. Other sets keep one rare.
export const arabianDance=.15,arabianMatch=.30;
function pickIdle(outfit,random,last){
  const roll=random();
  if(outfit==='arabian')return roll<arabianDance?'arabian':roll<arabianMatch?'arabianMatch':'common';
  return roll<rareChance&&last!==outfit?outfit:'common';
}
export function fullIdle(outfit){
  const h=outfit?.head;
  return outfit?.torso===h&&outfit?.feet===(h===4?5:h===5?4:h)?idleKinds[h]||'':'';
}
export const duration={swimmer:5.7,western:5.95,japanese:7.15,arabian:6.45,arabianMatch:8.6,future:5.65};
export function idleEpisode(random=()=>Math.random()){
  let age=0,result='',lastRare='',reset=null,outfit='';
  return (kind,eligible,dt,id)=>{
    if(!eligible||!kind||id!==reset||kind!==outfit){
      if(result&&result!=='common')lastRare=result;
      else if(result==='common')lastRare='';
      age=0;result='';reset=id;outfit=kind;
      if(!eligible||!kind)return null;
    }
    // A changed costume cannot inherit a previous pose and still has to wait a full threshold.
    age+=dt;
    if(!result&&age>=rareThreshold)result=pickIdle(kind,random,lastRare);
    if(!result||result==='common')return null;
    const t=age-rareThreshold;
    // The variant picks the pose and props. The outfit stays available to the cloth.
    return {kind:result,outfit:kind,t,active:t<duration[result],suppress:t<duration[result]+.54};
  };
}
// Torso-space knuckle targets; ground-space sole marks. A hold is a
// deliberate duplicate mark, not an automatic stop at every key.
const tau=Math.PI*2,D=new T.Vector3(0,-1,0),Y=new T.Vector3(0,1,0);
const cl=x=>Math.max(0,Math.min(1,x)),e=x=>{x=cl(x);return x*x*(3-2*x)};
const edge=(t,a,b)=>e((t-a)/(b-a));
const mix=(a,b,u)=>a+(b-a)*u;
const R=[-.316,-.095,.039],L=[.316,-.095,.039],flat=[0,0,0];
const upper=[0,0,0,0,0,0,0],head=[0,0,0];
const M=(t,a)=>[t,...a];
const end=(len,a=flat)=>[M(0,a),M(len,a)];
const library={
  western:{
    R:[M(0,R),[.39,-.40,-.03,.015],[.71,-.37,-.045,.06],[.89,-.39,.02,.09],
      [1.11,-.58,.10,.27],[1.32,-.81,.25,.13],[1.60,-.84,.30,.12],[1.81,-.76,.39,.15],
      [2.06,-.65,.46,.22],[2.34,-.62,.44,.20],[2.96,-.62,.44,.20],
      [3.30,-.44,.60,.15],[3.58,-.45,.64,.15],[3.70,-.59,.59,.12],[4.00,-.48,.43,.21],
      [4.34,-.53,.235,.19],[4.72,-.45,.01,.073],[5.07,-.35,-.075,-.009],M(5.95,R)],
    L:[M(0,L),[.45,.47,.19,.125],[.72,.50,.21,.13],[1.13,.52,.10,.20],[1.50,.59,-.02,.17],
      [1.97,.48,.22,.20],[2.34,.42,.25,.17],[2.96,.42,.25,.17],
      [3.46,.59,.10,.13],[3.68,.56,.16,.08],[4.10,.42,.12,.21],[4.50,.46,-.018,.14],M(5.95,L)],
    body:[M(0,upper),[.42,-.36,.075,-.036,-.093,.21,-.34,-.21],
      [.70,-.43,.090,-.041,-.096,.22,-.35,-.23],[.90,-.29,.025,.001,-.083,.10,-.17,.03],
      [1.31,.62,-.067,.03,-.042,-.10,.31,.29],[1.69,.56,-.055,.03,-.034,-.07,.20,.23],
      [2.32,.36,-.037,.042,-.048,-.06,.13,.145],[2.96,.36,-.037,.042,-.048,-.06,.13,.145],
      [3.58,.27,-.041,.04,-.018,-.22,.22,.22],[3.68,.37,-.026,.04,-.056,-.21,-.02,.18],
      [4.03,.25,-.035,.026,-.029,-.07,.13,.08],[4.59,-.18,.032,-.026,-.056,.12,-.19,-.12],
      [5.04,.05,.011,-.011,-.011,.03,-.065,-.04],M(5.95,upper)],
    head:[M(0,head),[.44,.34,-.31,.18],[.70,.34,-.31,.18],[1.11,.09,-.51,-.15],
      [1.51,.0,-.56,-.16],[2.34,-.19,-.37,-.11],[2.96,-.19,-.37,-.11],
      [3.56,-.46,-.21,-.15],[3.72,-.50,-.20,-.10],[4.14,-.10,-.15,.13],
      [4.70,.19,-.22,-.06],M(5.95,head)],
    step:[[.76,1.30,-1,-.245,.101,.064,-.28],[1.68,2.14,1,.215,-.06,.046,.23],
      [4.38,4.88,-1,-.126,-.022,.053,0],[5.0,5.57,1,.126,-.022,.047,0]],
  },
  japanese:{
    R:[M(0,R),[.57,-.24,-.002,.19],[.93,-.164,.065,.244],[1.19,-.18,.10,.28],
      [1.40,-.43,.195,.285],[1.77,-.565,.28,.233],[2.07,-.465,.466,.151],
      [2.48,-.435,.493,.205],[2.74,-.45,.468,.211],
      [3.03,-.535,.37,.25],[3.34,-.50,.145,.295],[3.67,-.19,.09,.332],
      [3.96,-.128,.132,.308],[4.36,-.19,.15,.322],[4.6,-.19,.15,.322],
      [5.02,-.465,.205,.272],[5.41,-.48,.11,.23],[5.76,-.28,.085,.275],
      [6.11,-.178,.065,.248],[6.46,-.16,.065,.242],M(7.15,R)],
    L:[M(0,L),[.70,.229,.022,.174],[1.15,.227,.017,.16],[1.76,.445,.035,.17],
      [2.10,.305,.188,.263],[2.57,.153,.193,.277],[3.04,.198,.144,.272],
      [3.48,.211,.022,.307],[3.98,.092,.092,.276],[4.59,.092,.092,.276],
      [5.21,.369,.068,.251],[5.83,.248,.026,.153],[6.39,.241,.016,.158],M(7.15,L)],
    body:[M(0,upper),[.70,-.53,.036,-.014,-.07,.105,-.18,-.10],
      [1.12,-.58,.024,.011,-.064,.067,-.13,-.085],[1.55,.29,-.035,.026,-.055,-.05,.26,.105],
      [2.24,.43,-.039,.024,-.035,-.10,.12,.15],[2.69,.44,-.033,.024,-.039,-.088,.14,.15],
      [3.05,.28,-.02,.033,-.088,.0,.26,.13],[3.63,-.53,.046,.065,-.113,.12,-.16,-.17],
      [4.02,-.48,.056,.059,-.105,.10,-.16,-.16],[4.61,-.46,.052,.05,-.102,.095,-.15,-.15],
      [5.18,.23,-.035,.004,-.064,.025,.11,.1],[5.66,-.22,-.015,-.01,-.035,.05,-.17,.08],
      [6.32,-.47,.028,-.012,-.043,.06,-.09,-.06],M(7.15,upper)],
    head:[M(0,head),[.70,.24,-.20,.05],[1.28,.13,-.22,.09],[1.75,-.077,-.28,.12],
      [2.35,-.17,-.24,-.10],[2.70,-.13,-.26,-.10],[3.29,.035,.49,.025],
      [3.69,.12,.43,.01],[4.60,.09,.41,.00],[5.30,.02,-.27,-.08],[6.28,.25,-.18,.04],M(7.15,head)],
    step:[[.63,1.11,-1,-.198,.120,.060,-.55],[2.85,3.42,1,.174,.234,.065,.26],
      [4.83,5.26,-1,-.194,-.048,.076,.30],[5.57,6.23,1,.128,-.022,.055,0],[6.32,6.92,-1,-.126,-.022,.053,0]],
  },
  arabian:{
    R:[M(0,R),[.54,-.362,-.035,.10],[.85,-.456,.155,.145],[1.29,-.546,.413,.09],
      [1.78,-.532,.487,.125],[2.07,-.54,.48,.126],[2.34,-.532,.442,.136],
      [2.65,-.532,.315,.18],[3.13,-.557,.200,.184],[3.70,-.548,.23,.117],
      [4.10,-.506,.283,.19],[4.63,-.501,.339,.22],[5.06,-.497,.23,.19],
      [5.46,-.449,.076,.17],[5.91,-.36,-.055,.085],M(6.45,R)],
    L:[M(0,L),[.74,.444,.035,.078],[1.48,.435,.041,.126],[1.90,.382,-.031,.122],
      [2.30,.396,-.005,.116],[2.54,.51,.08,.186],[2.91,.579,.139,.128],
      [3.43,.592,.102,.076],[3.97,.561,.05,.107],[4.48,.57,.116,.074],
      [4.94,.53,.098,.13],[5.34,.44,.033,.081],[5.94,.35,-.059,.05],M(6.45,L)],
    body:[M(0,upper),[.54,-.23,.033,-.018,-.053,.13,-.21,-.12],
      [1.28,.25,-.043,.012,.009,-.041,.11,.13],[1.78,.18,-.042,.024,.011,-.13,-.035,.10],
      [2.05,.17,-.04,.024,.012,-.14,-.04,.10],[2.36,-.38,.044,-.01,-.065,.025,-.30,-.16],
      [2.62,.48,.009,-.015,-.025,.04,.40,-.10],[3.04,1.94,-.017,-.012,-.028,.04,.31,.09],
      [3.47,3.63,.009,.006,-.025,.07,.24,-.06],[3.90,5.17,-.012,-.012,-.025,.04,.18,.09],
      [4.34,6.22,.046,.019,-.048,-.06,-.21,-.18],[4.81,6.48,.033,.019,-.019,-.04,-.12,-.12],
      [5.45,tau,-.011,-.007,-.014,.06,.08,.035],[6.45,tau,0,0,0,0,0,0]],
    head:[M(0,head),[.66,.10,-.30,.10],[1.37,-.19,-.41,-.10],[1.93,-.22,-.32,-.11],
      [2.16,.03,.32,.092],[2.47,.11,.58,-.08],[2.82,.045,.31,-.078],
      [3.35,.02,.35,.036],[3.98,-.08,.53,.07],[4.34,-.06,-.25,-.11],
      [4.91,-.01,-.28,.1],[5.76,.13,-.17,.035],M(6.45,head)],
    step:[[.83,1.26,-1,-.181,.082,.048,.28],[2.15,2.57,1,.123,-.128,.064,.41],
      [2.53,2.92,-1,.113,.131,.075,1.96],[2.90,3.28,1,-.151,-.023,.085,3.38],
      [3.27,3.64,-1,.082,-.141,.078,4.53],[3.63,4.03,1,.156,.051,.082,5.51],
      [4.02,4.43,-1,-.168,.077,.07,6.43],[4.60,5.11,1,.136,-.024,.045,6.18],
      [5.38,5.99,-1,-.126,-.022,.05,tau],[5.73,6.14,1,.126,-.022,.026,tau]],
  },
  // Draw, strike, admire, stay composed one beat too long, then let go.
  arabianMatch:{
    R:[M(0,R),[.46,-.27,-.07,.225],[.74,-.185,-.10,.235],[.94,-.185,-.095,.24],
      [1.24,-.25,.09,.29],[1.50,-.105,.165,.265],[1.62,-.105,.165,.265],[1.83,-.228,.165,.265],
      [2.0,-.43,.25,.27],[2.50,-.31,.32,.415],[3.6,-.30,.325,.42],[5.55,-.295,.315,.425],[6.24,-.295,.315,.425],
      [6.37,-.60,.43,.17],[6.52,-.61,.37,.13],[6.80,-.37,.14,.285],[7.36,-.345,.12,.29],
      [7.80,-.38,.0,.20],M(8.6,R)],
    L:[M(0,L),[.46,.27,-.07,.225],[.74,.185,-.10,.235],[.94,.185,-.095,.24],
      [1.24,.20,.065,.29],[1.50,.19,.08,.29],[1.70,.19,.08,.29],[1.92,.215,.075,.28],
      [2.34,.20,-.085,.24],[2.60,.19,-.10,.235],[3.05,.34,-.05,.13],[3.6,.39,-.02,.05],[6.24,.39,-.02,.05],
      [6.40,.55,.17,.12],[6.62,.45,.14,.20],[6.95,.10,.03,.33],[7.36,.09,.03,.33],
      [7.85,.30,-.05,.17],M(8.6,L)],
    body:[M(0,upper),[.74,0,0,0,-.035,.09,-.04,.02],[1.24,0,.006,0,-.026,.05,.03,0],
      [1.55,0,.012,-.004,-.046,.10,.13,.02],[1.85,0,-.012,.004,-.026,.01,-.12,-.035],
      [2.50,-.05,-.012,0,-.016,-.035,-.10,.03],[4.0,-.05,-.014,.008,-.022,.02,-.12,.036],
      [5.55,-.05,-.014,.014,-.028,.06,-.12,.03],[6.24,-.05,-.012,.012,-.024,.035,-.08,.02],
      [6.38,.05,.036,-.050,-.028,-.22,.17,.11],[6.60,.04,.024,-.045,-.034,-.09,.07,.05],
      [6.95,0,.008,-.02,-.034,.13,-.03,.02],[7.36,-.05,-.01,-.01,-.04,.12,-.10,.0],
      [7.90,-.02,0,0,-.015,.03,-.02,.015],M(8.6,upper)],
    head:[M(0,head),[.74,.30,-.06,.04],[1.24,.20,-.10,0],[1.55,.24,-.06,-.03],
      [1.85,.10,-.32,-.05],[2.50,-.05,-.47,-.08],[3.7,0,-.50,.07],[5.45,.10,-.49,.04],[5.62,.10,-.49,.04],
      [5.86,-.03,-.13,.05],[6.24,-.03,-.13,.05],
      [6.38,-.26,-.34,.17],[6.62,.10,-.42,-.08],[6.90,.26,-.18,.06],[7.10,.27,-.24,.03],
      [7.36,.30,-.58,-.05],[7.72,.30,-.58,-.05],[8.12,-.02,-.10,.03],M(8.6,head)],
    // Which way each hand points, from wrist to fingertips.
    aimR:[[0,0,-1,.1],[.74,.35,-.75,.5],[.94,.35,-.72,.5],[1.24,.55,.35,.75],[1.50,.62,.10,.78],
      [1.83,.62,.10,.78],[2.0,.20,.55,.75],[2.50,.10,.92,.38],[6.24,.10,.92,.38],[6.37,-.55,.80,.12],
      [6.80,.45,.55,.68],[7.36,.45,.55,.68],[7.80,0,-1,.2],[8.6,0,-1,.1]],
    aimL:[[0,0,-1,.1],[.74,-.35,-.75,.5],[.94,-.35,-.72,.5],[1.24,-.72,.15,.68],[1.92,-.72,.15,.68],
      [2.34,-.35,-.75,.5],[2.60,-.35,-.75,.5],[3.05,0,-1,.1],[6.24,0,-1,.1],[6.40,.55,.70,.35],
      [6.95,-.70,.35,.62],[7.36,-.70,.35,.62],[7.85,0,-1,.2],[8.6,0,-1,.1]],
    step:[[1.95,2.36,-1,-.158,.022,.036,-.16],[6.27,6.50,-1,-.165,-.060,.045,-.22],[6.31,6.60,1,.150,-.070,.045,.14],
      [7.66,8.02,-1,-.126,-.022,.040,0],[8.0,8.36,1,.126,-.022,.036,0]],
  },
  future:{
    R:[M(0,R),[.4,-.461,.22,.18],[.72,-.247,.469,.252],[.96,-.233,.486,.274],
      [1.09,-.241,.486,.272],[1.28,-.433,.328,.178],[1.64,-.37,.017,.20],
      [2.05,-.553,.079,.10],[2.41,-.584,.202,.127],[2.69,-.59,.287,.13],
      [2.91,-.56,.28,.245],[3.16,-.54,.138,.245],[3.44,-.47,.044,.211],
      [3.83,-.153,.122,.224],[4.22,-.20,.106,.250],[4.52,-.294,.095,.26],[4.66,-.283,.071,.258],M(5.65,R)],
    L:[M(0,L),[.69,.45,.028,.085],[1.52,.455,.046,.125],
      [2.26,.559,.09,.20],[2.65,.58,.25,.202],[2.99,.584,.33,.02],[3.25,.54,.175,.04],
      [3.71,.45,.07,.235],[4.08,.153,.122,.25],[4.46,.253,.091,.282],[4.72,.254,.078,.273],M(5.65,L)],
    body:[M(0,upper),[.60,.08,-.011,.013,-.034,.035,.15,.13],[1.09,.05,-.019,.014,-.035,.026,.13,.10],
      [1.52,-.17,.015,-.004,-.048,.195,-.03,-.06],[1.96,.02,-.037,.02,-.062,.14,.02,.16],
      [2.28,.05,-.025,0,.116,-.08,.07,.10],[2.54,.13,.008,0,.148,-.08,.12,-.05],
      [2.76,-.116,.042,-.015,.116,-.04,-.15,-.29],[2.97,.15,-.043,.025,.055,.15,.14,.23],
      [3.19,-.18,.012,.044,-.137,.27,-.11,-.10],[3.45,.04,.022,.023,-.065,.20,.15,-.10],
      [3.85,-.09,-.004,.01,-.015,.03,-.02,.045],
      [4.47,-.01,.0,.006,.005,-.08,.05,0],[5,-.02,0,0,0,-.02,0,0],M(5.65,upper)],
    head:[M(0,head),[.74,-.04,-.09,-.15],[1.1,-.01,-.14,-.14],
      [1.58,.51,-.18,.05],[2.06,.40,.26,-.08],[2.37,.02,.09,.01],
      [2.70,.33,.36,-.18],[2.97,.10,-.32,.18],[3.18,.48,-.03,-.11],[3.62,.23,.19,.15],[4.41,-.14,.03,.02],M(5.65,head)],
    step:[[3.00,3.20,1,.19,.005,.068,.27],[3.65,4.07,1,.126,-.022,.041,0]],
  },
  swimmer:{
    R:[M(0,R),[.31,-.427,.255,.163],[.55,-.297,.493,.265],[.81,-.302,.449,.284],
      [1.07,-.45,.217,.187],[1.43,-.388,-.092,.247],[1.89,-.35,-.104,.251],
      [2.36,-.36,-.097,.246],[2.77,-.375,-.076,.196],[3.04,-.44,.004,.18],
      [3.48,-.319,.416,.255],[3.83,-.302,.484,.257],[4.03,-.281,.505,.252],
      [4.24,-.428,.264,.204],[4.55,-.439,.056,.164],[5.05,-.393,.044,.17],M(5.7,R)],
    L:[M(0,L),[.31,.427,.255,.163],[.55,.302,.493,.265],[.81,.304,.449,.28],
      [1.08,.415,.189,.22],[1.48,.389,-.09,.244],[2.22,.35,-.118,.265],
      [2.62,.35,-.09,.217],[3.48,.312,.416,.274],[3.85,.313,.49,.274],
      [4.13,.421,.31,.224],[4.44,.50,.075,.16],[4.9,.48,.054,.21],M(5.7,L)],
    body:[M(0,upper),[.64,-.02,.0,.0,-.025,.015,.02,0],
      [1.15,.075,.013,-.012,-.052,.17,-.06,-.028],
      [1.66,.08,.02,.065,-.163,.47,-.08,-.045],[2.13,.10,.02,.069,-.174,.46,-.06,-.06],
      [2.49,-.19,-.028,.038,-.157,.47,-.13,.09],[2.86,.26,.036,.028,-.13,.36,.23,-.10],
      [3.21,.06,.03,.01,-.065,.10,.04,-.07],[3.78,.06,.003,0,-.031,.02,.04,0],
      [4.35,-.16,-.043,-.005,-.045,.095,-.05,.15],[4.78,.15,.038,.008,-.057,.12,.12,-.15],
      [5.13,.04,.016,.013,-.025,.035,.06,-.06],M(5.7,upper)],
    head:[M(0,head),[.55,-.11,.025,.04],[.94,.145,.01,.00],[1.61,-.28,.04,.05],
      [2.16,.47,-.14,.07],[2.56,.49,-.48,.13],[2.87,.36,.48,-.14],
      [3.22,.08,.31,-.13],[3.77,-.135,.015,.03],[4.41,.40,-.31,.08],[4.88,.39,.33,-.07],M(5.7,head)],
    step:[[1.02,1.48,1,.135,-.136,.054,.12],[3.13,3.56,1,.126,-.022,.063,.0],
      [4.29,4.58,-1,-.157,.015,.045,-.12],[4.61,4.93,1,.145,-.044,.038,.16],
      [5.06,5.36,-1,-.126,-.022,.035,0],[5.25,5.53,1,.126,-.022,.031,0]],
  }
};

function sample(keys,t){
  let k=1;while(k<keys.length-1&&t>keys[k][0])k++;
  const a=keys[k-1],b=keys[k],p=keys[k-2],q=keys[k+1],h=b[0]-a[0],u=cl((t-a[0])/h);
  const u2=u*u,u3=u2*u;
  const tangent=(x,y)=>(x*y<=0?0:2*x*y/(x+y));
  const out=[];
  for(let i=1;i<a.length;i++){
    const slope=(b[i]-a[i])/h;
    const l=p?tangent(slope,(a[i]-p[i])/(a[0]-p[0])):0;
    const r=q?tangent(slope,(q[i]-b[i])/(q[0]-b[0])):0;
    out.push((2*u3-3*u2+1)*a[i]+(u3-2*u2+u)*h*l+(-2*u3+3*u2)*b[i]+(u3-u2)*h*r);
  }
  return out;
}
function stance(steps,t,side){
  let x=side*.126,z=-.022,y=0,angle=0;
  for(const [a,b,s,X,Z,H,A] of steps){
    if(s!==side||t<a)continue;
    const u=cl((t-a)/(b-a)),v=e(u);
    x=mix(x,X,v);z=mix(z,Z,v);angle=mix(angle,A,v);
    y=H*Math.sin(Math.PI*u)**1.4;
  }
  return [x,y,z,angle];
}
// Shared clock for the match prop, the hands and the face.
export const matchCue={draw:.80,strike:1.62,light:1.73,struck:1.83,stow:2.60,touch:5.55,yelp:6.26,release:6.33};
function matchBeat(p,t){
  const c=matchCue,startle=t>=c.yelp&&t<6.98;
  // Fascinated, then heavy-lidded nonchalance while the flame is already on his fingers.
  const squint=.24*edge(t,2.3,2.8)+.34*edge(t,5.60,5.84);
  const wince=.62*edge(t,6.98,7.04)*(1-edge(t,7.30,7.44));
  const lid=startle?1.32:t<c.yelp?1-squint:1-wince;
  const shake=edge(t,6.80,6.90)*(1-edge(t,7.22,7.40))*Math.sin((t-6.80)*36);
  return {aimR:sample(p.aimR,t),aimL:sample(p.aimL,t),
    bend:edge(t,.30,.74)*(1-edge(t,7.45,8.15)),
    pinchR:edge(t,.58,.80)*(1-edge(t,c.release-.05,c.release+.02)),
    pinchL:edge(t,.58,.80)*(1-edge(t,2.62,2.9)),
    eyes:[startle?1.3:1,lid],startle,shake};
}
export function rarePose(kind,t){
  const p=library[kind],life=duration[kind];
  const [yaw,x,z,drop,pitch,twist,roll]=sample(p.body,t);
  const w=edge(t,0,.32)*(1-edge(t,life-.38,life));
  let prop=0,coat=0,mask=0,hover=0,grasp=0,hold=0;
  if(kind==='western'){prop=edge(t,.81,1.14)*(1-edge(t,4.65,5.07));grasp=edge(t,.56,.86)*(1-edge(t,5.0,5.25))}
  if(kind==='japanese'){prop=edge(t,1.13,1.55)*(1-edge(t,6.08,6.51));grasp=edge(t,.48,.89)*(1-edge(t,6.42,6.75));coat=.18*edge(t,1.28,1.72)+.43*edge(t,3.04,3.55)*(1-edge(t,4.04,4.8));coat*=1-edge(t,5.85,6.95)}
  if(kind==='arabian'){prop=edge(t,.69,.98)*(1-edge(t,5.73,6.14));grasp=edge(t,.55,.83)*(1-edge(t,5.97,6.25));hold=edge(t,2.12,2.63)*(1-edge(t,4.84,5.39));coat=.24*hold+.83*edge(t,2.63,3.3)*(1-edge(t,4.32,5.72))}
  let act=null;
  if(kind==='arabianMatch'){
    act=matchBeat(p,t);
    // The robe only puffs with the recoil. It is never gathered by the hand.
    coat=.22*edge(t,6.26,6.40)*(1-edge(t,6.55,7.2));
  }
  if(kind==='future'){hover=edge(t,2.08,2.35)*(1-edge(t,2.76,3.16));coat=.62*edge(t,2.13,2.5)*(1-edge(t,2.99,3.79))}
  if(kind==='swimmer')mask=1-edge(t,.55,.91)+edge(t,3.51,4.02);
  return {kind,t,w,yaw,x,z,drop,pitch,twist,roll,
    R:sample(p.R,t),L:sample(p.L,t),look:sample(p.head,t),coat,hold,mask,prop,hover,grasp,act,
    feet:[stance(p.step,t,-1),stance(p.step,t,1)]};
}

const v=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3(),u=new T.Vector3(),l=new T.Vector3();
const aQ=new T.Quaternion(),bQ=new T.Quaternion(),rel=new T.Quaternion();
function joint(upper,lower,target,pole,L1,L2,w){
  v.copy(target).sub(upper.position);
  const original=v.length();
  axis.copy(v).multiplyScalar(1/Math.max(.0001,original));
  const d=Math.max(.026,Math.min(L1+L2-.001,original));
  const a=(L1*L1-L2*L2+d*d)/(2*d);
  bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
  if(bend.lengthSq()<.001)bend.set(1,0,0).addScaledVector(axis,-axis.x).normalize();
  u.copy(axis).multiplyScalar(a).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-a*a)));
  l.copy(axis).multiplyScalar(d).sub(u);
  aQ.setFromUnitVectors(D,u.normalize());bQ.setFromUnitVectors(D,l.normalize());
  upper.quaternion.slerp(aQ,w);lower.quaternion.slerp(rel.copy(aQ).invert().multiply(bQ),w);
  return original;
}
const target=new T.Vector3(),pole=new T.Vector3(),ground=new T.Vector3(),bootRot=new T.Quaternion();
export function applyRarePose(rig,ep){
  if(!ep?.active)return null;
  const q=rarePose(ep.kind,ep.t),w=q.w;
  const {root,pivot,body,head,limbs}=rig;
  root.rotation.y+=q.yaw;
  pivot.position.x+=q.x*w;pivot.position.z+=q.z*w;pivot.position.y+=q.drop*w;
  body.rotation.x+=q.pitch*w;body.rotation.y+=q.twist*w;body.rotation.z+=q.roll*w;
  head.rotation.set(mix(head.rotation.x,q.look[0],w),mix(head.rotation.y,q.look[1],w),mix(head.rotation.z,q.look[2],w));
  for(const {side,arm,elbow} of limbs){
    target.fromArray(side<0?q.R:q.L);
    joint(arm,elbow,target,pole.set(.67*side,-.32,-.33),.146,.229,w);
  }
  if(q.act){
    const [wide,tall]=q.act.eyes;
    for(const eye of rig.eyes){eye.scale.x*=mix(1,wide,w);eye.scale.y=Math.max(.11,eye.scale.y*mix(1,tall,w))}
    // The visor's existing solid startled capsules, without the claw pose.
    if(q.act.startle)rig.fear=Math.max(rig.fear||0,w);
  }
  return {...ep,...q};
}
const palm=new T.Vector3(),aimed=new T.Vector3(),Z=new T.Vector3(0,0,1);
// Bend the wrist by the shortest arc until the fingers point along the body-space aim.
function aimHand(arm,elbow,wrist,aim,weight,wag){
  aQ.copy(arm.quaternion).multiply(elbow.quaternion);
  palm.copy(D).applyQuaternion(aQ);
  bQ.setFromUnitVectors(palm,aimed.fromArray(aim).normalize()).multiply(aQ);
  if(wag)bQ.multiply(rel.setFromAxisAngle(Z,wag));
  wrist.quaternion.slerp(aQ.invert().multiply(bQ),weight);
}
export function contactIdle(asset,rig,q){
  if(!q?.active||q.w<.0001)return;
  let cache=asset.userData.rareContact;
  if(!cache){
    cache=['Right','Left'].map(s=>['Arm','Elbow','Wrist','Leg','Knee','Boot'].map(k=>asset.getObjectByName(s+k)));
    asset.userData.rareContact=cache;
  }
  const w=q.w;
  for(let i=0;i<2;i++){
    const [arm,elbow,wrist,hip,knee,boot]=cache[i],side=i?1:-1;
    if(!arm||!elbow||!wrist||!hip||!knee||!boot)continue;
    target.fromArray(i?q.L:q.R);
    const distance=target.distanceTo(arm.position);
    const k=Math.min(1.32,Math.max(1,(distance+.005)/.363));
    arm.scale.set(mix(arm.scale.x,k,w),mix(arm.scale.y,k,w),mix(arm.scale.z,k,w));
    joint(arm,elbow,target,pole.set(.75*side,-.31,-.34),.133*k,.230*k,w);
    wrist.quaternion.slerp(rel.identity(),w);
    const s=i?'Left':'Right';
    if(q.grasp&&i===0)for(const name of ['Front','Back']){
      const finger=asset.getObjectByName(s+'Finger'+name);
      if(finger)finger.rotation.z=mix(finger.rotation.z,.34*q.grasp,w);
    }
    if(q.act){
      const close=.21*(i?q.act.pinchL:q.act.pinchR);
      aimHand(arm,elbow,wrist,i?q.act.aimL:q.act.aimR,w*q.act.bend,i?0:.42*q.act.shake);
      for(const [name,sign] of [['FingerFront',-1],['FingerBack',-1],['Thumb',1]]){
        const finger=asset.getObjectByName(s+name);
        if(finger)finger.rotation.z=mix(finger.rotation.z,sign*side*close,w);
      }
    }
    const [x,y,z,heading]=q.feet[i];
    // Exact ground mark in the original actor space despite root yaw.
    // 'boot' sits on the sole height; extra height is authored hover only.
    const lift=q.hover*(q.kind==='future'?.128+(i?.016*Math.sin(q.t*39):0):0);
    const sole=q.kind==='swimmer'?.168:.174;
    ground.set(x,sole+y+lift,z).applyAxisAngle(Y,-q.yaw);
    rig.root.localToWorld(ground);hip.parent.worldToLocal(ground);
    pole.set(.08*side,0,1).applyAxisAngle(Y,heading-q.yaw);
    const L1=Math.abs(knee.position.y),L2=Math.abs(boot.position.y);
    const needed=ground.distanceTo(hip.position),extension=Math.min(1.11,Math.max(1,(needed+.002)/(L1+L2)));
    knee.position.y=-L1*mix(1,extension,w);boot.position.y=-L2*mix(1,extension,w);boot.position.z*=1-w;
    joint(hip,knee,ground,pole,L1*extension,L2*extension,w);
    bootRot.setFromAxisAngle(Y,heading-q.yaw);
    // Keep the foot upright in actor space, away from the knees' roll.
    hip.parent.getWorldQuaternion(aQ).invert();rig.root.getWorldQuaternion(bQ);
    bootRot.premultiply(aQ.multiply(bQ));
    bQ.copy(hip.quaternion).multiply(knee.quaternion).invert();
    boot.quaternion.slerp(bootRot.premultiply(bQ),w);
  }
}
