// Two scene doubles, not ambient crowd agents or colliders. Their contact mark rides the real hinge.
import * as T from './vendor/three.module.min.js';
import {guest} from './plaza-guests.js?v=0.742.0-dev-style1161-hull1162';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const blend=(a,b,t)=>a+(b-a)*t,tau=2*Math.PI;
const shortest=x=>Math.atan2(Math.sin(x),Math.cos(x));
// Reverse cutaway: two park-side approaches, planted before the existing
// hinge clock starts, then short alternating steps behind the moving end.
const up=new T.Vector3(0,1,0);
function closePose(gate,side,advance,amount){
  const sweep=1-amount,engage=smooth((sweep-.095)/.62);
  const r=4.165-1.58*smooth((sweep-.14)/.75);
  // leaf() uses the live amount; compute an equivalent pose at saved angles
  // for the step anchors without touching the shared gate state.
  const a=amount*Math.PI/2,c=Math.cos(a),s=Math.sin(a),k=gate.spanScale;
  const n=Math.hypot(s,k*c),tx=-s/n,tz=-side*k*c/n,nx=-k*c/n,nz=side*s/n;
  const hx=gate.x-gate.inset,hz=gate.z+side*k*gate.hinge;
  const lx=hx-r*s,lz=hz-side*r*k*c;
  let x=lx+tx*(.70-.69*engage)+nx*(.041+.64*smooth((sweep-.075)/.50));
  let z=lz+tz*(.70-.69*engage)+nz*(.041+.64*smooth((sweep-.075)/.50));
  // Preserve clearance for the helmet as it leans towards the rail. The
  // measured surface extends around the end, not just along the slat.
  const f=Math.max(0,Math.min(gate.len*n,(x-hx)*tx+(z-hz)*tz)),cx=hx+f*tx,cz=hz+f*tz;
  const gap=Math.hypot(x-cx,z-cz),keep=.715;
  if(gap<keep){const pad=keep/(gap||1);x=cx+(x-cx)*pad;z=cz+(z-cz)*pad}
  const markX=lx+tx*.045,markZ=lz+tz*.045;
  const yaw=Math.atan2(markX-x,markZ-z);
  const sx=gate.x-6.04-sweep*.02,sz=gate.z+side*2.24;
  const startYaw=Math.atan2(x-sx,z-sz);
  const turn=smooth((advance-.60)/.40);
  return {x:blend(sx,x,advance),z:blend(sz,z,advance),h:startYaw+shortest(yaw-startYaw)*turn,
    r,tx,tz,nx,nz,engage,sweep};
}
function sole(q,side,splaying){
  const trail=splaying*(side<0?-.10:.14),wide=side*(.128+.028*splaying);
  const heel=.058*smooth((q.sweep-.05)/.13);
  return [q.x+Math.cos(q.h)*wide+Math.sin(q.h)*trail+heel*q.nx,q.z-Math.sin(q.h)*wide+Math.cos(q.h)*trail+heel*q.nz];
}
const soles=new WeakMap();
function soleHeight(leg){
  const mesh=leg.children.find(m=>m.isMesh),geo=mesh?.geometry;
  if(!geo)return 0;
  let bottom=soles.get(geo);
  if(!bottom){
    const pos=geo.attributes.position;bottom=[];
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<-.20)
      bottom.push(pos.getX(i),pos.getY(i),pos.getZ(i));
    soles.set(geo,bottom);
  }
  const q=leg.quaternion;
  // The rig's world yaw cannot alter height; measure the existing boot
  // geometry in that local vertical coordinate, no replacement mesh.
  const x=2*(q.x*q.y+q.z*q.w),y=(1-2*(q.x*q.x+q.z*q.z))*leg.scale.y,z=2*(q.y*q.z-q.x*q.w);
  let floor=Infinity;
  for(let i=0;i<bottom.length;i+=3)
    floor=Math.min(floor,leg.position.y+x*bottom[i]+y*bottom[i+1]+z*bottom[i+2]);
  return Number.isFinite(floor)?floor:0;
}
function closeGuest(parent,b,gate,i,t,world,local,turn){
  const side=i===0?1:-1,age=t-i*.067,amount=gate.amount(side),into=smooth(age/.54);
  const q=closePose(gate,side,into,amount);
  const brace=smooth((age-.42)/.25),drive=1-amount;
  const held=1-smooth((drive-.94)/.053);
  const effort=brace*held*(.75+.25*Math.sin(Math.PI*clamp(drive+.13)));
  const stridePhase=into*2.8*Math.PI+i*.9;
  const moving=Math.sin(Math.PI*into);
  b.root.visible=true;b.root.position.set(q.x,gate.y,q.z);b.root.rotation.set(0,q.h,0);
  const preload=effort*(1-q.engage);
  b.body.position.set(0,.033*moving*Math.abs(Math.sin(stridePhase))-.122*effort,.105*preload);
  b.body.rotation.set(.12*moving+.23*effort+.13*preload,0,.035*effort*Math.sin(drive*18+i));
  b.head.position.z=-.082*effort-.22*preload;
  b.head.rotation.set(-.10*moving+.05*effort,-.07*side*effort,0);
  // Deterministic world-space toe anchors: each boot stays fixed through
  // its stance. It hops to the next anchor, not dragged by the root arc.
  const boot=closeGuest.boot??=new T.Vector3(),aim=closeGuest.aim??=new T.Vector3();
  const shin=closeGuest.shin??=new T.Vector3();
  const movingLeaf=amount<.99999;
  for(let j=0;j<2;j++){
    const sign=j?1:-1,leg=b.legs[j],arm=b.arms[j];
    const paths=movingLeaf?(j?[0,.104,.24,.387,.52,.65,.78,.91,1]:[0,.18,.32,.454,.586,.717,.849,1]):
      (j?[0,.13,.43,.72,1]:[0,.27,.58,.86,1]);
    const p=movingLeaf?drive:into;
    let k=1;while(k<paths.length-1&&p>paths[k])k++;
    const lo=paths[k-1],hi=paths[k],s=clamp((p-lo)/(hi-lo));
    const u=smooth((s-.42)/.50);
    const point=v=>movingLeaf?closePose(gate,side,1,1-v):closePose(gate,side,v,1);
    const stamp=n=>!movingLeaf||n===0||n===paths.length-1?paths[n]:blend(paths[n],paths[n+1],.28);
    const A=point(stamp(k-1)),B=point(stamp(k)),a=sole(A,sign,movingLeaf||lo===1?1:lo),c=sole(B,sign,movingLeaf||hi===1?1:hi);
    // Keep the rigid visitor shins visually attached at the hips, and solve
    // each bone towards the fixed boot anchor rather than moving the hip
    // with the foot. Only flex the bone along its original length.
    boot.set(blend(a[0],c[0],u)-q.x,.066,blend(a[1],c[1],u)-q.z).applyAxisAngle(up,-q.h);
    const hx=sign*.107,hy=.365+b.body.position.y*.58,hz=.019+.063*effort;
    const swing=(movingLeaf?.086:.109)*4*u*(1-u);
    boot.y+=swing;
    leg.position.set(hx,hy,hz);
    for(let fit=0;fit<3;fit++){
      aim.copy(boot).sub(leg.position);
      const len=aim.length(),size=Math.sqrt(Math.max(.002,len*len-.04*.04));
      shin.set(0,-size,.04).normalize();
      leg.scale.set(1,size/.305,1);leg.quaternion.setFromUnitVectors(shin,aim.normalize());
      if(fit<2)boot.y+=swing-soleHeight(leg);
    }
    arm.scale.set(1,1,1);
    arm.rotation.set(-.66*Math.sin(stridePhase+sign*Math.PI/2)*moving,0,-.22*sign*moving);
    if(brace>.001){
      // First catch the END stile, then transfer palm pressure onto the
      // reverse face. These are contact points, not the body trajectory.
      const R=q.r-.108*sign*q.engage;
      const at=gate.leaf(side,R);
      const push=.026+.106*q.engage,grip=.063*(1-q.engage);
      world.set(at.x+q.nx*push+q.tx*grip,gate.y+.61+.058*sign,
        at.z+q.nz*push+q.tz*grip+sign*.088*(1-q.engage));
      parent.localToWorld(world);
      arm.parent.worldToLocal(local.copy(world)).sub(arm.position);
      const handX=sign*.034,handZ=.06,length=local.length();
      const scale=Math.max(.86,Math.min(1.67,Math.sqrt(Math.max(.002,length*length-handX*handX-handZ*handZ))/.275));
      shin.set(handX,-.275*scale,handZ).normalize();
      turn.setFromUnitVectors(shin,local.normalize());arm.quaternion.slerp(turn,brace);
      arm.scale.y=blend(1,scale,brace);
    }
  }
}
// Crossing marks in the centre of the real opening. The running crowd is
// a cinematic-only cast; the established brace and reopening actors stay.
const arrivals=[
  [-1.08,-.35,0x4bd3a1],[.82,-.26,0x517ed9],[.06,-.08,0xe69d50],
  [-1.13,.15,0x41a1bb],[1.13,.20,0xc962bd],[-.17,.39,0xe1b34d],
  [.86,.48,0x7ebd52],[-.82,.62,0xe87263],[.05,.80,0x4da8a3],
];
export function palmEvacMark(gate,t,i){
  if(i<arrivals.length){
    const [lane,cross]=arrivals[i],v=t-cross,rate=[5.18,6.34,5.71,6.78,5.54,6.48,5.92,6.64,6.22][i];
    // Distance, not shared time, drives cadence. Small local acceleration
    // before the gate, with crossing marks stable against the moving leaves.
    const walk=v*rate+.135*Math.sin(v*(4+i*.23));
    const running=Math.abs(rate+.135*(4+i*.23)*Math.cos(v*(4+i*.23)));
    const drift=Math.sign(lane)*.67*smooth((-v-.11)/.97)
      + Math.sign(lane)*.42*smooth((v-.67)/.50);
    const feed=t<-0.1?Math.sin(Math.min(1,(-t-.1)/1.6)*Math.PI/2)*[2.95,2.20,3.72,3.42,2.65,3.76,2.83,3.21,1.84][i]:0;
    return {x:gate.x-gate.inset-walk,z:gate.z+lane+drift+feed,
      yaw:-Math.PI/2+feed*.13,pace:running/6.1,brace:0,
      step:walk*[2.53,2.91,3.15,2.61,3.09,2.68,2.83,3.03,3.07][i],stride:[.82,.96,.79,1.04,.81,.91,1.03,.87,.98][i]};
  }
  // The last runner is still on the plaza side. Brake before the leaf
  // envelope, surrender the stride, and lift hands in a panicked flinch.
  const b=clamp((t-1.10)/.36);
  const stride=t<=1.10?t:1.10+.36*(b-.5*b*b);
  return {x:gate.x+.73+5.5*(1.28-stride),z:gate.z+.39-.34*smooth(t/1.35),
    yaw:-Math.PI/2-.29*smooth((t-1.28)/.32),
    pace:1-b,brace:smooth((t-1.27)/.15)*(1-.4*smooth((t-1.59)/.26))};
}
function poseArrival(g,b,t,i){
  const p=palmEvacMark(g,t,i),cycle=(p.step??t*17.8)+i*1.38;
  b.root.position.set(p.x,g.y+.073*Math.abs(Math.sin(cycle))*p.pace,p.z);
  b.root.rotation.set(.16*p.pace-.22*p.brace,p.yaw,.06*p.brace);
  b.body.position.y=-.12*p.brace;
  b.head.rotation.set(-.11*p.pace-.18*p.brace,.07*Math.sin(cycle*.63)+.24*p.brace,.10*p.brace);
  for(let j=0;j<2;j++){
    const sign=j?1:-1,stride=Math.sin(cycle+j*Math.PI)*(p.stride??1);
    b.legs[j].rotation.set(.80*stride*p.pace+sign*.17*p.brace,0,sign*.13*p.brace);
    b.arms[j].rotation.set(-.74*stride*p.pace-1.56*p.brace,0,-sign*(.32*p.pace+.49*p.brace));
  }
}
// Pull from the inside face and follow the moving outer stile. The root,
 // helmet and boot stay on its safe side until it is fully stowed.
export function palmOpenMark(gate,t,i){
  const side=i===0?1:-1,amount=gate.amount(side);
  const settle=smooth((t-1.86-i*.07)/.39);
  const reach=smooth((t-.15-i*.046)/(.34+i*.034));
  const r=3.12+1.02*smooth(amount/.93),arc=gate.leaf(side,r);
  const tx=-Math.sin(amount*Math.PI/2),tz=-side*Math.cos(amount*Math.PI/2)*gate.spanScale;
  const roundTip=smooth((amount-.50)/.32);
  const stepBack=smooth((amount-.59)/.29);
  const x=blend(arc.x+arc.nx*.79+tx*(.20+.45*amount),gate.x-6.12,roundTip);
  const z=blend(arc.z+arc.nz*.79+tz*.20,gate.z+side*1.81,stepBack);
  const sx=gate.x-3.05-i*.20,sz=gate.z+side*(1.16+i*.24);
  const face=Math.atan2(arc.x-x,arc.z-z);
  const watch=Math.atan2(.9,side*.7);
  return {x:blend(sx,x,reach)-.43*settle,z:blend(sz,z,reach)-.17*side*settle,
    yaw:face+shortest(watch-face)*settle*.76,r,arc,side,amount,reach,settle,tx,tz};
}
function reopenGuest(parent,b,gate,t,i,world,local,turn){
  const q=palmOpenMark(gate,t,i),p=t-i*.046,tense=smooth((p-.18)/.25)*(1-smooth((q.amount-.46)/.26))*(1-q.settle);
  const stride=(Math.sin(Math.PI*q.reach)*.9+Math.sin(Math.PI*q.amount)*.24)*(1-q.settle);
  const beat=(q.reach*2.85+q.amount*2.45+q.settle*.73)*tau+i*.77;
  b.root.visible=true;b.root.position.set(q.x,gate.y,q.z);b.root.rotation.set(0,q.yaw,0);
  b.body.position.set(0,.047*Math.abs(Math.sin(beat))*stride-.102*tense,.062*tense);
  b.body.rotation.set(.12*stride-.20*tense,0,-q.side*.05*tense);
  b.head.position.z=-.043*tense;
  b.head.rotation.set(-.15*stride+.08*tense,.32*Math.sin((t+1+i)*3.1)*(1-tense),-.06*q.side*tense);
  const goal=reopenGuest.goal??=new T.Vector3();
  for(let j=0;j<2;j++){
    const sign=j?1:-1,foot=b.legs[j],arm=b.arms[j],kick=Math.sin(beat+Math.PI*j)*stride;
    foot.position.set(sign*.107,.37,0);foot.scale.setScalar(1);
    foot.rotation.set(.59*kick-.11*tense,0,sign*.08*tense);
    foot.position.y+=Math.max(0,.008-soleHeight(foot))+.045*Math.max(0,kick);
    arm.scale.set(1,1,1);arm.rotation.set(-.69*kick,0,-sign*.16);
    if(tense>.001){
      const at=gate.leaf(q.side,q.r-sign*.094);
      world.set(at.x+at.nx*.057,gate.y+.62+sign*.036,at.z+at.nz*.057);
      parent.localToWorld(world);arm.parent.worldToLocal(local.copy(world)).sub(arm.position);
      const x=sign*.034,z=.06,fit=Math.max(.89,Math.min(1.7,Math.sqrt(Math.max(.001,local.lengthSq()-x*x-z*z))/.275));
      goal.set(x,-.275*fit,z).normalize();turn.setFromUnitVectors(goal,local.normalize());
      arm.quaternion.slerp(turn,tense);arm.scale.y=blend(1,fit,tense);
    }
  }
}
function cautiousGuests(parent,gate){
  const actors=[0x4fb8c4,0xf1ce56,0x89bf70,0xda7290].map((c,i)=>{
    const b=guest(parent,c,false,undefined,true);
    b.root.name='Palm entrance onlooker '+(i+1);return b;
  });
  return t=>actors.forEach((b,i)=>{
    b.root.visible=t!=null;if(t==null)return;
    const steps=smooth((t-[.19,.72,.38,.98][i])/[.92,.61,1.52,.74][i]);
    const exit=smooth((t-2.06-i*.063)/.53);
    const [x,z]=[[-7.74,-.59],[-8.46,1.69],[-9.13,.26],[-8.55,-1.78]][i];
    const gait=Math.sin(steps*(i%2?1.9:2.8)*Math.PI+i*.53),wring=[.76,.17,1.02,.49][i];
    const curious=smooth((t-.13-i*.19)/.32)*(1-.48*steps);
    b.root.position.set(gate.x+x+steps*[1.34,.78,1.57,.71][i]-.52*exit,gate.y+.039*Math.abs(gait)*Math.sin(Math.PI*steps),gate.z+z+.17*exit);
    b.root.rotation.y=Math.PI/2+([.42,-.21,.31,-.33][i])*(1-steps);
    b.body.rotation.x=.12*wring*curious;b.body.position.y=-.055*(i%3)*curious;
    b.head.rotation.set(-.17*curious,.54*Math.sin(t*(1.46+i*.18)+i)*curious,(i-1.5)*.08*curious);
    for(let j=0;j<2;j++){
      const sign=j?1:-1;
      const foot=b.legs[j];foot.position.y=.37;
      foot.rotation.x=sign*.69*gait*Math.sin(Math.PI*steps);
      foot.position.y+=Math.max(0,.008-soleHeight(foot));
      b.arms[j].rotation.set(-sign*.63*gait*Math.sin(Math.PI*steps)-wring*curious,0,-sign*(.16+.52*curious));
    }
  });
}
export function palmGateActors(parent,gate){
  let cast=null,evacuees=null,onlookers=null;
  const world=new T.Vector3(),local=new T.Vector3(),turn=new T.Quaternion();
  return beat=>{
    if(!beat){
      if(cast)for(const b of cast)b.root.visible=false;
      if(evacuees)for(const b of evacuees)b.root.visible=false;
      onlookers?.(null);
      return;
    }
    cast??=[0xb76cda,0xf09a32].map((color,i)=>{
      const b=guest(parent,color,false,undefined,true);
      b.root.name='Palm Gate Guest '+(i+1);return b;
    });
    const {mode,t}=beat;
    if(mode==='open')onlookers??=cautiousGuests(parent,gate);
    onlookers?.(mode==='open'?t:null);
    if(mode==='close'||mode==='approach'){
      evacuees??=[...arrivals.map(a=>a[2]),0xf5ca58].map((color,i)=>{
        const b=guest(parent,color,false,undefined,true);
        b.root.name=i===arrivals.length?'Palm Gate Late Guest':'Palm Gate Crossing '+(i+1);
        return b;
      });
      evacuees.forEach((b,i)=>{b.root.visible=true;poseArrival(gate,b,t,i)});
    }else if(evacuees)for(const b of evacuees)b.root.visible=false;
    for(let i=0;i<cast.length;i++){
      const b=cast[i];
      if(mode==='approach'){b.root.visible=false;continue}
      if(mode==='close'){closeGuest(parent,b,gate,i,t,world,local,turn);continue}
      reopenGuest(parent,b,gate,t,i,world,local,turn);
    }
  };
}
