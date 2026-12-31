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
    const step=.056*a.brace+.064*a.wind+.048*a.hauling;
    leg.position.lerp(V(v*(.118+step),-.207,v*step),k);
    const tuck=a.launch*(v>0?1.13:.37),flex=Math.acos(max(0,1-a.crouch/.306));
    const run=v*a.stride;
    turn(leg,-flex-tuck-.47*a.prone+.54*run-a.chest*a.hands*.82,0,v*step);
    turn(knee,2*flex+tuck*1.51+.15*a.prone+.68*max(0,-run),0,0);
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
// Two separate link rotations keep the elbow ABOVE the rail. A normal
// wrist-to-shoulder aim takes a shortcut through the raised sideboard.
// Distances are measured on the posed skin, never in camera coordinates.
function overRail(w,arm,elbow,wrist,center,bar,v,k,fly){
  const down=V(0,-1,0),world=w.getWorldQuaternion(new T.Quaternion());
  const hand=world.clone().multiply(bar);
  const end=w.localToWorld(center.clone()).addScaledVector(V(0,1,0).applyQuaternion(hand),.174);
  const shoulder=arm.getWorldPosition(V());
  const crook=w.worldToLocal(shoulder.clone());
  const wp=w.worldToLocal(end.clone());
  // Route the elbow beside the visor, then extend the forearm over
  // the side. Keep the elbow under the glove on the loaded return.
  const free=fly?crook.clone().lerp(wp,.48):null;
  crook.lerp(wp,.43);
  crook.y=max(1.16,wp.y-.245);
  crook.z-=v*.104;
  crook.x=max(-.382,min(.385,crook.x));
  crook.z=max(-.66,min(.66,crook.z));
  if(free){
    free.y-=.08;
    crook.lerp(free,fly);
  }
  const bend=w.localToWorld(crook);
  function place(joint,child,a,b){
    const delta=joint.parent.worldToLocal(b.clone()).sub(joint.parent.worldToLocal(a.clone()));
    const length=delta.length();
    const q=new T.Quaternion().setFromUnitVectors(down,delta.normalize());
    joint.quaternion.slerp(q,k);
    const stretch=1+(length/-child.position.y-1)*k;
    const shell=joint.children.find(o=>o.userData.name===joint.userData.name+' shell');
    if(shell){
      // The mesh includes both bearing caps. Map the complete axial
      // interval to the new length plus fixed overhangs at either end.
      const upper=joint===arm,margin=upper?.082:.052;
      shell.scale.z*=1+(length+child.position.y)*k/(upper?.258:.205);
      shell.position.y=margin-(upper?.215:.052)*shell.scale.z;
    }
    child.position.y*=stretch;
    joint.updateWorldMatrix(true,false);
  }
  arm.scale.lerp(V(1,1,1),k);
  place(arm,elbow,shoulder,bend);
  place(elbow,wrist,bend,end);
  wrist.quaternion.slerp(elbow.getWorldQuaternion(new T.Quaternion()).invert().multiply(hand),k);
}
// The procedural backup has no wrist bone. Aim the baked mitten
// from above the grip, fitting only the upper housing between pivots.
function mitten(w,arm,elbow,center,k,fly){
  const socket=arm.getWorldPosition(V());
  const base=w.worldToLocal(socket.clone());
  const high=globalThis.CanyonCrash.ease(.36,.68,Math.abs(center.x))*(1-fly);
  center.y+=high*.114;
  center.z-=max(0,center.z-.52)*(1-fly);
  const bend=base.clone().lerp(center,.61);
  bend.y+=.164*high;
  bend.x=max(-.41,min(.46,bend.x))*(1-fly)+bend.x*fly;
  const dir=arm.parent.worldToLocal(w.localToWorld(bend)).sub(arm.position);
  const length=dir.length(),axis=V(0,-1,0);
  arm.scale.lerp(V(.82,1,.82),k);
  arm.quaternion.slerp(new T.Quaternion().setFromUnitVectors(axis,dir.normalize()),k);
  elbow.position.y+=(-length-elbow.position.y)*k;
  const sleeve=arm.children.find(o=>o.isMesh);
  if(sleeve){
    sleeve.scale.y=1+(length-.123)*k/.32;
    sleeve.position.y=.115*(1-sleeve.scale.y);
  }
  const end=arm.worldToLocal(w.localToWorld(center)).sub(elbow.position);
  elbow.scale.lerp(V(.91,end.length()/.143,.86),k);
  elbow.quaternion.slerp(new T.Quaternion().setFromUnitVectors(axis,end.normalize()),k);
}
export function positionActor(model,w,rig,b,enemy,firstDraw=0){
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
  const grapple=ease(.56,.72,t)*(1-ease(2.26,2.59,t));
  const plant=after?1-ease(16.11,16.52,t):0;
  // Match the last rail grip even when several physics ticks precede the draw.
  const staged=after?0:ease(firstDraw,firstDraw+.047,t);
  if(after&&!plant)return;
  for(const limb of rig.limbs){
    const v=limb.side,name=v>0?'Left':'Right';
    const wrist=model.getObjectByName(name+'Wrist');
    const elbow=wrist?.parent||limb.elbow,arm=elbow.parent;
    if(plant){
      reach(arm,elbow,wrist,model.localToWorld(V(v*.403,.106,.2)),v,plant);
      continue;
    }
    // All targets share one wagon frame. Blending joint angles would
    // swing the ends through the timber on the path to a legal grip.
    const center=w.worldToLocal(model.localToWorld(V(v*.306,.74,.24)));
    center.x=max(-.35,min(.35,center.x));center.z=max(-.57,min(.55,center.z));
    center.y=1.15+.18*a.fight+.12*a.hook;
    // Release the two iron grab rails inward as the chassis uncoils.
    center.x*=ease(.045,.2,t);
    const bar=new T.Quaternion();
    if(grapple){
      const target=w.worldToLocal(enemy.hull.localToWorld(V(-v*.31,.31,.25)));
      target.z=max(-.7,target.z);
      target.y=min(1.49,max(1.405,target.y));
      const free=ease(1.81,2.12,t);
      if(v>0&&free){
        // The right glove anchors the hull. Swing the free fist around
        // the outside of its visor, then follow through across the prow.
        const swing=ease(2.14,2.26,t);
        const coil=V(.49,1.38,.24),arc=V(1.13,1.73,-.16);
        const contact=w.worldToLocal(enemy.hull.localToWorld(V(.395,.405,.215)));
        coil.lerp(arc,swing).lerp(arc.lerp(contact,swing),swing);
        if(t>2.26){
          // Break contact on the impact frame. Do not inherit the
          // opposing hull's velocity as it flies clear.
          coil.lerp(V(.73,1.64,-.31),ease(2.26,2.295,t));
          coil.lerp(V(.55,1.72,-.45),ease(2.27,2.41,t));
        }
        target.lerp(coil,free);
      }else if(t>2.21)target.lerp(V(.27,1.39,.12),ease(2.21,2.27,t));
      center.lerp(target,grapple);
    }
    const lift=ease(4.97,5.45,t)*(1-ease(5.45,5.72,t));
    center.y+=.32*lift;
    if(a.hands){
      const latch=ease(5.4,5.72,t)*(1-ease(10.76,10.89,t));
      bar.slerp(new T.Quaternion().setFromEuler(new T.Euler(l.angle,0,l.tilt,'ZXY')),latch);
      const grip=V(0,0,-v*.16).applyQuaternion(bar).add(l.grip);
      center.lerp(grip,latch);
    }
    const panic=ease(10.76,11.12,t);
    if(panic){
      const step=v*a.stride;
      const side=a.yaw-b.body.yaw;
      const fling=V(v*(.417+.087*step),0,.185-.23*step).applyAxisAngle(V(0,1,0),side);
      fling.y=1.49+.181*step+.31*a.launch;
      fling.z+=.22+.15*ease(11.38,12.1,t);
      center.lerp(fling,panic);
      if(a.launch){
        // Feet and gloves now share the same independent ballistic
        // frame. Do not drag the wrists along with the wreck's roll.
        const air=w.worldToLocal(a.feet.clone());
        center.y+=max(0,air.y-.46);
        const fling=V(v*(.8-.1*a.launch),1.22+.21*v+.05*sin(t*22),.32+.16*v);
        center.lerp(w.worldToLocal(model.localToWorld(fling)),a.launch);
        bar.slerp(w.getWorldQuaternion(new T.Quaternion()).invert()
          .multiply(model.getWorldQuaternion(new T.Quaternion()))
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(-.68,0,v*1.67))),a.launch);
      }
    }
    if(wrist){
      // Retain the rail grip through the first draw, then open the hand.
      wrist.rotation.y+=v*.4*(1-staged);
      overRail(w,arm,elbow,wrist,center,bar,v,staged,a.launch);
      const curl=v*(.4*(1-staged)+.47*grapple-.09*a.hands);
      for(const id of ['FingerFront','FingerBack','Thumb']){
        const finger=wrist.getObjectByName(name+id);
        if(finger)finger.rotation.z=(id==='Thumb'?1:-1)*curl;
      }
    }else if(staged)mitten(w,arm,elbow,center,staged,a.launch);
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
