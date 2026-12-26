// The visitor rigs have one rigid shin/boot per hip. During stance, move
// the sole back by the ground distance travelled, then lift it for the return.
// The cubic swing matches stance velocity at toe-off and at heel strike.
export function advanceWalk(state,x,z,time,kid,stride=1,seed=0){
  const dt=time-state.walkTime, ds=Math.hypot(x-state.walkX,z-state.walkZ);
  if(dt>0&&dt<.35&&ds<1.2)state.walkPace=(state.walkPace||0)+(ds/dt-(state.walkPace||0))*(1-Math.exp(-dt*9));
  else state.walkPace=0;
  const push=Math.max(0,Math.min(1,(state.walkPace-1.46)/1.36));
  const length=(kid?.274:.336)*(1+.42*push)/(1+.45*(stride-1));
  if(!(dt>=0&&dt<.35)||ds>1.2){
    state.cycle=state.cycle??(seed%1);
    state.weight=0;
  }else if(dt>0){
    state.cycle=(state.cycle+ds/(2*length))%1;
    const target=Math.min(1,ds/dt/.47);
    state.weight+=(target-state.weight)*(1-Math.exp(-dt*21));
  }
  state.walkTime=time;state.walkX=x;state.walkZ=z;state.halfStride=length;
}

export function plantSteps(b,state){
  const w=state.weight,scale=b.root.scale.y;
  const span=state.halfStride/scale;
  for(let j=0;j<2;j++){
    const leg=b.legs[j],phase=(state.cycle*2+j)%2,u=Math.max(0,phase-1);
    const reach=span*(.5-phase+2*u*u*(3-2*u))*w;
    const quick=Math.max(0,Math.min(1,((state.walkPace||0)-1.4)/1.35));
    const lift=(.086+.06*quick)*w*16*u*u*(1-u)*(1-u);
    const pitch=-2.3*reach;
    const sn=Math.sin(pitch),cs=Math.cos(pitch);
    // Solve the hip translation around the boot's contact patch. Compensate
    // for the rounded heel and toe when the boot is pitched.
    leg.rotation.x=pitch;
    leg.position.z=reach+.038*(1-cs)+.37*sn;
    leg.position.y=.37*cs+.038*sn+.058*Math.abs(sn)+lift;
  }
  const beat=Math.PI*2*state.cycle;
  b.body.position.y=w*(.022*Math.sin(beat)**2-.009);
  b.body.rotation.y=.138*w*Math.cos(beat);
  b.body.rotation.z=.029*w*Math.sin(beat);
}
// The cover and centre of mass use the same drop/roll in both LOD tiers.
// The detail pose adds anatomical joints without changing the collision path.
export function reactionLean(q,h){
  const r=q.react;
  if(!r)return [0,0];
  const rel=(q.fallYaw??h)-h,k=1.42*(r.fall||0);
  let pitch=Math.cos(rel)*k,roll=-Math.sin(rel)*k;
  if(r.kind==='brush')roll+=(r.side||1)*(r.tilt||0);
  else if(r.kind==='stagger'){pitch+=r.tilt||0;roll+=.5*(r.side||1)*(r.tilt||0)}
  else if(r.motion&&r.kind==='hop')roll+=Math.sin(rel)*(-(r.tilt||0)-.17*r.motion.tuck);
  else pitch+=r.tilt||0;
  return [pitch,roll];
}
export function reactionRootY(r){
  if(!r)return 0;
  return .13*(r.fall||0)-(r.motion?0:.16*(r.crouch||0));
}
// Each standing shin/boot is already one draw. Bend its lower vertices around
// the knee in a transient, near-only copy; no extra leg mesh or skeleton.
function hinge(joint,angle){
  const mesh=joint.children.find(m=>m.isMesh);
  if(!mesh)return;
  let h=joint.userData.contactHinge;
  if(!h||h.mesh!==mesh){
    const rest=mesh.geometry,geo=rest.clone(),p=rest.attributes.position;
    const weights=new Float32Array(p.count);
    for(let i=0;i<p.count;i++){
      const u=Math.max(0,Math.min(1,(-.132-p.getY(i))/.085));weights[i]=u*u*(3-2*u);
    }
    geo.attributes.position.setUsage(35048);
    if(geo.attributes.normal)geo.attributes.normal.setUsage(35048);
    h=joint.userData.contactHinge={mesh,rest,geo,weights};
  }
  if(angle<=.001){mesh.geometry=h.rest;return}
  const p=h.rest.attributes.position,n=h.rest.attributes.normal,pp=h.geo.attributes.position,nn=h.geo.attributes.normal;
  for(let j=0;j<p.count;j++){
    const a=angle*h.weights[j],c=Math.cos(a),s=Math.sin(a),y=p.getY(j)+.17,z=p.getZ(j);
    pp.setXYZ(j,p.getX(j),y*c-z*s-.17,y*s+z*c);
    if(n)nn.setXYZ(j,n.getX(j),n.getY(j)*c-n.getZ(j)*s,n.getY(j)*s+n.getZ(j)*c);
  }
  pp.needsUpdate=true;if(nn)nn.needsUpdate=true;
  mesh.geometry=h.geo;
}
export function resetReactionRig(b){
  if(!b.contactMotion)return;
  b.contactMotion=false;b.restoreContactArms?.();
  b.body.rotation.x=b.body.rotation.z=0;b.head.rotation.z=0;
  for(const leg of b.legs){hinge(leg,0);leg.position.y=.37;leg.position.z=0;leg.rotation.set(0,0,0)}
  for(const arm of b.arms)arm.rotation.set(0,0,0);
}
function impactRig(b,q,h){
  const r=q.react,m=r.motion,hop=r.kind==='hop',spin=r.kind==='spin',fall=r.fall;
  b.contactMotion=true;
  const [pitch,roll]=reactionLean(q,h),rel=(q.fallYaw??h)-h;
  const side=Math.sign(Math.sin(rel))||r.side||1;
  b.root.rotation.set(pitch,h,roll,'YXZ');b.root.position.y+=reactionRootY(r);
  b.body.rotation.set(hop?-.21*m.plant+.17*m.land:.36*m.plant+.25*m.brace,
    side*(hop?-.18*m.tuck:.22*m.plant),-side*(hop?.18*m.tuck:.15*m.brace));
  b.head.rotation.set(-.21*m.plant-.13*m.land+.25*fall,-side*.22*m.plant,side*.07*m.tuck);
  let low=0;
  for(let i=0;i<b.legs.length;i++){
    const dir=i?1:-1,lead=dir===side,leg=b.legs[i],kick=hop?(lead?.43:-.35)*m.tuck:(lead?-.31:.46)*m.plant;
    const bend=Math.min(1.3,r.crouch*(lead?1.46:1.72)+m.tuck*(lead?.48:.66)+(hop?0:.18*m.brace));
    const x=-.52*bend+kick,z=dir*(.10*r.crouch+(hop?(lead?.34:.11)*m.tuck:.10*m.plant));
    const sink=.37-(.17*Math.cos(x)+.20*Math.cos(x+bend));
    const tuck=hop?.045*m.tuck:0;
    leg.rotation.set(x,0,z);leg.position.y=.37-sink+tuck;
    leg.position.z=(lead?.08:-.075)*(hop?m.tuck:m.plant);
    hinge(leg,bend);
    low=Math.max(low,sink);
  }
  b.body.position.y=-low-.045*r.crouch;
  const arms=b.arms.length?b.arms:b.contactArms?.()??[];
  for(let i=0;i<arms.length;i++){
    const dir=i?1:-1,lead=dir===side,arm=arms[i];
    // Counterbalance sideways without sticking the inner hand into Joelbot.
    arm.rotation.set(hop?-.19*m.brace+dir*.34*m.tuck:
      -(lead?1.39:1.04)*m.brace+(lead?.46:-.52)*m.plant,
      dir*.17*m.brace,dir*(.07+(hop?(lead?1.02:.78):(spin?1.51:1.23))*m.brace));
  }
}
export function reactRig(b,q,h){
  const r=q.react;if(!r)return;
  if(r.motion){impactRig(b,q,h);return}
  resetReactionRig(b);
  const fall=r.fall||0,k=1.42*fall,rel=(q.fallYaw??h)-h,crouch=r.crouch||0,stag=r.stagger||0,side=r.side||1;
  let pitch=Math.cos(rel)*k,roll=-Math.sin(rel)*k;
  if(r.kind==='brush')roll+=side*(r.tilt||0);
  else if(r.kind==='stagger'){pitch+=r.tilt||0;roll+=.5*side*(r.tilt||0)}
  else pitch+=r.tilt||0;
  b.root.rotation.set(pitch,h,roll,'YXZ');
  b.root.position.y=(b.root.position.y||0)+.13*fall-.16*crouch;
  b.body.position.y=-.06*crouch;b.body.rotation.y=0;
  for(let j=0;j<b.legs.length;j++){
    const dir=j?1:-1,leg=b.legs[j];
    // Kneeling while rising (fall partly undone, crouching) tucks the legs; a stumble scissors them.
    const kneel=fall>.15&&fall<.95?crouch*1.6:0;
    leg.rotation.x=-.55*crouch-kneel+dir*.75*stag;leg.rotation.z=dir*.18*crouch;
  }
  for(let j=0;j<(b.arms?.length||0);j++){
    const dir=j?1:-1,arm=b.arms[j],brace=Math.max(stag,r.kind==='fly'?1:0,fall*(1-fall)*4);
    arm.rotation.x=-1.1*brace-.6*crouch+(r.kind==='fly'?dir*.6:0);arm.rotation.z=dir*(.35+1.5*brace);
  }
  b.head.rotation.x=-.25*crouch+.35*fall*(1-fall);
}
