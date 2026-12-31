import * as T from './vendor/three.module.min.js';
const {sin,cos,PI,max,min}=Math;
const V=(...v)=>new T.Vector3(...v);

// The rig solve runs before bindPlayer copies to the GLB. Only placement
// and the last two-bone correction need the actual skin after that copy.
export function direct(rig,b){
  const {actor:a,acting:t,after}=b,{pivot,body,head,eyes,limbs}=rig;
  const {mix,ease}=globalThis.CanyonCrash,k=1-a.release;
  function turn(o,x,y,z){
    const goal=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
    o.quaternion.slerp(goal,k);
  }
  pivot.position.lerp(V(0,.65-.26*a.prone-a.crouch,.14*a.prone),k);
  pivot.scale.lerp(V(1,1,1),k);
  turn(pivot,PI/2*a.prone,0,0);
  body.position.lerp(V(0,-.215,0),k);
  turn(body,a.chest*(1-a.prone),0,a.roll);
  head.position.y=mix(head.position.y,.739,k);
  turn(head,a.nod,a.look,.09*a.wind+.1*a.panic*sin(t*19)-.19*a.roll);
  for(const eye of eyes)eye.scale.lerp(V(...a.eyes,1),k);
  for(const {arm,elbow,leg,knee,ankle,side:v} of limbs){
    const lead=v*sin((t-11.03)*19),f=a.fight;
    let reach=-1.07-.58*f+.34*a.wind-.66*a.fling,spread=.73-.61*f;
    let bend=-.52-.61*f;
    const slack=ease(2.48,3.29,t)*(1-ease(5.27,5.71,t));
    reach+=slack*.81;spread-=slack*.42;
    reach=mix(reach,-1.93+.61*lead,a.panic);
    spread+=a.panic*(.66+.4*lead);
    reach=mix(reach,-2.02+.16*v,a.launch);
    spread=mix(spread,.54,a.launch);bend=mix(bend,-.26,a.launch);
    if(after){
      reach=-.13-1.34*a.prone-.72*(1-a.stand);
      spread=.33+.45*a.prone;bend=-.19-.76*a.prone;
    }
    turn(arm,reach,0,v*spread);turn(elbow,bend,0,0);
    arm.scale.lerp(V(.8,1.2+.42*f+.38*a.launch,.82),k);
    arm.position.lerp(V(v*.308,.237,0),k);
    const step=.12*a.brace+.08*a.wind;
    leg.position.lerp(V(v*(.118+step),-.207,v*step),k);
    const tuck=a.launch*(v>0?1.13:.37),flex=Math.acos(max(0,1-a.crouch/.306));
    turn(leg,-flex-tuck-.47*a.prone,0,v*step);
    turn(knee,2*flex+tuck*1.51+.15*a.prone,0,0);
    turn(ankle,-flex-.57*a.launch,v*.09,0);
  }
}

// Solve in shoulder-parent space. Both authored joints have a -Y rest
// axis. The elbow rotates in its own sagittal plane. Account for the
// existing telescopic upper arm scale, including the fallback chassis.
export function reach(arm,elbow,wrist,target,v,weight){
  const local=arm.parent.worldToLocal(target.clone()).sub(arm.position);
  const distance=local.length(),upper=-elbow.position.y;
  const lower=wrist?-wrist.position.y:.143;
  if(wrist){
    // Stretch the two telescoping links alone. The GLB shell cylinders
    // are authored along local Z. Solve the link multiplier with a fixed
    // palm length, retaining a bent elbow even at maximum extension.
    const palm=.126,bend=.44+1.36*globalThis.CanyonCrash.ease(.53,.24,distance);
    const c=cos(bend),A=upper**2+lower**2+2*upper*lower*c,B=palm*(lower+upper*c);
    const k=(-B+Math.sqrt(max(0,B*B+A*(distance**2-palm**2))))/A;
    const link=max(.5,k);
    const ray=V(0,-upper*link-(lower*link+palm)*c,(lower*link+palm)*sin(bend));
    const aim=new T.Quaternion().setFromUnitVectors(ray.normalize(),local.normalize());
    aim.premultiply(new T.Quaternion().setFromAxisAngle(local,-v*.57));
    arm.quaternion.slerp(aim,weight);
    arm.scale.lerp(V(1,1,1),weight);
    elbow.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(1,0,0),-bend),weight);
    const extension=1+(link-1)*weight;
    for(const [joint,child] of [[arm,elbow],[elbow,wrist]]){
      const shell=joint.children.find(o=>o.userData.name===joint.userData.name+' shell');
      if(shell){shell.position.y*=extension;shell.scale.z*=extension}
      child.position.y*=extension;
    }
    return;
  }
  const bend=.32+1.54*globalThis.CanyonCrash.ease(.56,.23,distance);
  const z=lower*sin(bend)*arm.scale.z;
  const y=Math.sqrt(max(.0001,distance*distance-z*z));
  const stretch=y/(upper+lower*cos(bend));
  const aim=new T.Quaternion().setFromUnitVectors(V(0,-y,z).normalize(),local.normalize());
  // Rotate the elbow out from the chest without disturbing the endpoint.
  aim.premultiply(new T.Quaternion().setFromAxisAngle(local,-v*.57));
  arm.quaternion.slerp(aim,weight);
  elbow.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(1,0,0),-bend),weight);
  arm.scale.y+=(stretch-arm.scale.y)*weight;
}
export function positionActor(model,w,rig,b,enemy){
  const {actor:a,lever:l,acting:t,after}=b;
  model.position.copy(a.feet);model.scale.setScalar(1);
  if(after||a.launch){
    model.rotation.set(a.pitch,a.yaw,a.bank,'YXZ');
  }else{
    model.quaternion.copy(w.quaternion);
    model.rotateY(a.yaw-b.body.yaw);
  }
  model.updateMatrixWorld(true);
  const {ease}=globalThis.CanyonCrash;
  const grapple=ease(.62,.76,t)*(1-ease(2.17,2.26,t));
  const plant=after?1-ease(16.11,16.52,t):0;
  if(!a.hands&&!grapple&&!plant)return;
  for(const limb of rig.limbs){
    const v=limb.side,name=v>0?'Left':'Right';
    const wrist=model.getObjectByName(name+'Wrist');
    const elbow=wrist?.parent||limb.elbow,arm=elbow.parent;
    if(plant){
      const target=model.localToWorld(V(v*.403,.106,.2));
      reach(arm,elbow,wrist,target,v,plant);
    }else if(a.hands){
      const offset=V(0,0,-v*.176).applyEuler(new T.Euler(l.angle,0,l.tilt,'ZXY'));
      reach(arm,elbow,wrist,w.localToWorld(offset.add(l.grip)),v,a.hands);
    }else{
      // Grab the Basic's shoulder plates during the wrestle.
      const target=enemy.hull.localToWorld(V(-v*.42,.52,.15));
      reach(arm,elbow,wrist,target,v,grapple);
    }
    if(wrist){
      const sign=v*(a.hands||grapple);
      wrist.rotation.y=v*.38-.61*sign;
      for(const id of ['FingerFront','FingerBack','Thumb']){
        const finger=wrist.getObjectByName(name+id);
        if(finger)finger.rotation.z=(id==='Thumb'?1:-1)*sign*.43;
      }
    }
  }
}
export function opponent(enemy,b,crash){
  const {root,hull,treads}=enemy,r=b.raider;
  root.visible=r.visible;
  if(!r.visible)return;
  enemy.reset(b.t,crash);
  root.position.copy(r.position);
  root.rotation.set(0,r.yaw,r.roll,'YXZ');
  const tuck=4*r.flight*(1-r.flight);
  if(r.contact){
    // Keep the tread footprint on the rim while the hull sways in the grapple.
    root.position.lerp(r.rim,r.contact);
    const frame=new T.Quaternion().setFromEuler(new T.Euler(
      b.body.pitch,b.body.yaw,b.body.bank,'YXZ'));
    frame.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),r.yaw-b.body.yaw));
    root.quaternion.slerp(frame,r.contact);
  }
  hull.position.copy(root.worldToLocal(r.position.clone()));
  hull.position.y-=.31*(1-r.size)+.11*r.coil;
  hull.rotation.set(.67*r.pitch+.29*r.coil-.42*r.flail,.34*r.punch,.18*r.punch);
  hull.scale.y=r.size+.08-.24*r.coil;
  for(let i=0;i<treads.length;i++){
    const v=i*2-1,tread=treads[i];
    tread.position.y+=.12*tuck+.1*r.flail;
    tread.position.z+=v*(.13*r.punch+.12*r.flail);
    tread.rotation.x=v*(.78*tuck+1.11*r.flail);
  }
}
