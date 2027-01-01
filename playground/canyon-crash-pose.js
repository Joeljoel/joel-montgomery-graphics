import * as T from './vendor/three.module.min.js';
const {sin,cos,PI,max,min}=Math;
const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion();
const down=V(0,-1,0),up=V(0,1,0);
// Wagon coordinates in metres. Shared tangents keep the hip moving through
// steps while a repeated boot position gives a dead stop at footfall.
function path(t,keys,exit){
  let i=1;
  while(i<keys.length-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],dt=b[0]-a[0];
  const u=globalThis.CanyonCrash.clamp((t-a[0])/dt);
  return a.slice(1).map((x,k)=>{
    const j=k+1;
    function slope(n){
      if(!n)return 0;
      if(n===keys.length-1)return exit?exit[k]:0;
      const speed=h=>(keys[h][j]-keys[h-1][j])/(keys[h][0]-keys[h-1][0]);
      const l=speed(n),r=speed(n+1);
      return l*r>0?2*l*r/(l+r):0;
    }
    return x+(b[j]-x)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*slope(i-1)-u*slope(i));
  });
}
function escape(b){
  const {poseTime:t,actor:a}=b,{ease,mix}=globalThis.CanyonCrash;
  const E=(l,r)=>ease(l,r,t);
  const load=E(13.505,13.673)*(1-E(13.699,13.77)),open=E(13.709,13.82);
  const eyes=[a.eyes[0]+.14*load+.29*open,a.eyes[1]-.53*load+.24*open];
  if(a.leap){
    // Same surveyed launch frame and inherited train velocity. Leave
    // from the rim with a lower arc and a stronger kick toward the lens.
    const s=a.leap,feet=a.feet.clone().add(V(0,1.262-.46-2*s+1.5*s*s,1.061-.212+1.8*s)
      .applyAxisAngle(up,b.track.yaw));
    return {...a,feet,eyes,crouch:0,x:0,y:1.705,z:1.061,heading:0};
  }
  // x, hip height, z, heading. Drive from the floor to a two-hand
  // catch, push the chest past the bar, then settle over the boots.
  const [x,y,z,heading]=path(t,[
    [12.22,0,.846,.083,PI],[12.4,-.012,.836,.083,3.09],
    [12.51,.03,.815,.052,2.88],[12.73,.121,.819,-.029,1.58],
    [12.84,.083,.843,-.011,.91],[12.97,-.004,.789,.037,.17],
    [13.068,-.041,.852,.196,.06],[13.157,.007,.831,.331,-.09],
    [13.231,.036,.854,.436,-.025],[13.282,-.014,.797,.444,0],
    [13.326,-.012,.889,.466,0],[13.38,-.002,1.115,.485,0],
    [13.464,.016,1.466,.536,0],[13.54,.047,1.659,.79,0],
    [13.59,.016,1.65,.863,0],[13.688,-.038,1.571,.932,0],
    [13.735,-.017,1.6,.942,0],[13.77,0,1.705,1.061,0]
  ],[.43,6.15,5.25,0]);
  const brace=E(13.014,13.258)*(1-E(13.464,13.64));
  const lift=E(13.485,13.553)*(1-E(13.56,13.68));
  const chest=mix(a.chest,-.096+.795*E(13.285,13.45),
    E(12.917,13.247)*(1-E(13.464,13.64)))-.183*lift+.095*load;
  const twist=mix(a.twist,-.037+.045*E(13.296,13.426),brace);
  const nod=mix(a.nod,-chest+.15-.33*E(13.425,13.56),brace)+.07*load;
  const roll=.09*sin((t-12.71)*15)*E(12.63,12.84)*(1-E(13.19,13.28));
  const feet=V(x,y-.443,z).applyEuler(new T.Euler(b.body.pitch,b.body.yaw,b.body.bank,'YXZ')).add(b.body);
  return {...a,feet,eyes,heading,x,y,z,yaw:b.body.yaw+heading,chest,nod,twist,roll,crouch:0};
}

// Solve onto a fixed ankle, with an outward knee pole. Heel offset and
// sole thickness come from bindPlayer. Both links stay at 153 mm.
function plantBoot(limb,a,t){
  const {leg,knee,ankle,side:v}=limb,left=v>0;
  const {ease}=globalThis.CanyonCrash;
  const k=1-ease(left?13.77:13.794,left?13.918:13.991,t);
  const tuck=left?1.31-.68*ease(14.07,14.49,t):.19+.87*ease(13.94,14.25,t);
  leg.rotation.set(-tuck,0,v*.09);
  knee.rotation.set(1.85+.43*tuck,0,0);
  ankle.rotation.set(-.42,v*.045,0);
  if(!k)return;
  const floor=.425+.1734,lip=1.262+.1734;
  const [x,y,z,yaw]=path(t,left?[
    [12.22,-.131,floor,.083,PI],[12.412,-.131,floor,.083,PI],
    [12.55,-.086,.693,-.097,2.56],[12.73,.121,floor,-.164,1.58],
    [12.971,.121,floor,-.164,.27],[13.068,.183,.725,.142,.044],
    [13.157,.143,floor,.414,.044],[13.282,.143,floor,.414,.044],
    [13.36,.149,.893,.517,.08],[13.46,.152,1.318,.571,.07],
    [13.505,.164,1.463,.664,.05],[13.558,.16,lip,.973,.05],
    [13.704,.16,lip,.973,.05],[13.77,.165,1.573,1.208,.05]
  ]:[
    [12.22,.131,floor,.094,PI],[12.413,.131,floor,.094,PI],
    [12.73,.131,floor,.094,1.58],[12.85,.012,.698,.225,.79],
    [12.97,-.143,floor,.207,-.044],[13.149,-.143,floor,.207,-.044],
    [13.218,-.165,.695,.392,-.06],[13.28,-.144,floor,.531,-.06],
    [13.318,-.144,floor,.531,-.06],[13.357,-.141,.747,.51,-.06],
    [13.404,-.136,.952,.476,-.063],[13.46,-.131,1.198,.474,-.07],
    [13.53,-.128,1.453,.636,-.07],[13.603,-.133,lip,.957,-.07],
    [13.77,-.133,lip,.957,-.07]
  ]);
  const d=V(x-a.x,y-a.y,z-a.z).applyAxisAngle(up,-a.heading);
  d.x-=v*.118;
  const length=d.length(),aim=d.normalize(),pole=V(v*.42,0,1);
  pole.addScaledVector(aim,-pole.dot(aim)).normalize();
  const angle=Math.acos(min(1,length/.306));
  const swing=Q().setFromUnitVectors(down,aim);
  const axis=aim.clone().cross(pole).normalize();
  const upper=Q().setFromAxisAngle(axis,angle).multiply(swing);
  const lower=Q().setFromAxisAngle(axis,-angle).multiply(swing);
  leg.quaternion.slerp(upper,k);
  knee.quaternion.slerp(upper.clone().invert().multiply(lower),k);
  ankle.quaternion.slerp(lower.invert().multiply(Q().setFromAxisAngle(up,yaw-a.heading)),k);
}

export function direct(rig,b){
  const {poseTime:t,after}=b,{pivot,body,head,eyes,limbs}=rig;
  if(b.shot.name==='escape')b.escape=escape(b);
  const a=b.escape||b.actor;
  const {mix,ease}=globalThis.CanyonCrash,k=1-a.release;
  function turn(o,x,y,z){
    const goal=Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
    o.quaternion.slerp(goal,k);
  }
  pivot.position.lerp(V(0,.65-.26*a.prone-a.crouch,.14*a.prone),k);
  pivot.scale.lerp(V(1,1,1),k);
  turn(pivot,PI/2*a.prone,0,0);
  body.position.lerp(V(0,-.215,0),k);
  turn(body,a.chest*(1-a.prone),a.twist,a.roll);
  head.position.y=mix(head.position.y,.739,k);
  turn(head,a.nod,a.look,-.35*a.roll);
  for(const eye of eyes)eye.scale.lerp(V(...a.eyes,1),k);
  const E=(l,r)=>ease(l,r,t),pulse=(l,r,s,u)=>E(l,r)*(1-E(s,u));
  for(const limb of limbs){
    const {arm,elbow,leg,knee,ankle,side:v}=limb;
    // Stock procedural proportions. bindPlayer maps these to unit GLB scale.
    arm.scale.set(.8,1.2,.82);
    turn(arm,after?-.13-1.34*a.prone-.72*(1-a.stand):-1,0,v*.44);
    turn(elbow,-.62,0,0);
    leg.position.lerp(V(v*.118,-.207,0),k);
    if(b.escape){
      knee.position.y=ankle.position.y=-.153;
      plantBoot(limb,a,t);
      continue;
    }
    // Pivot on the right boot. Land left, load right, drive off
    // the right toes. The trailing knee folds later in flight.
    const front=v>0;
    const pivot=pulse(12.39,12.738,12.77,12.993);
    const slide=front?E(12.993,13.235):E(13.214,13.48);
    const foot=front?mix(-.172,.125,slide):mix(-.056,.204,slide);
    const travel=E(12.87,13.018)*(1-(front?E(13.602,13.77):E(13.738,13.77)));
    const step=front?.69*pivot+pulse(12.993,13.098,13.11,13.235)+.77*E(13.592,13.77):
      pulse(13.214,13.342,13.353,13.48);
    const base=.443-a.crouch-.1734;
    // Fixed soles, alternating planted boot on the two recovery steps.
    const anchor=-.197+v*.036;
    const back=(a.z-anchor)*pulse(5.44,5.87,10.4,10.59);
    const plant=(a.z-.14)*pulse(3.09,3.28,3.54,3.79);
    const drive=back+plant+mix(-v*.085*pivot,foot-a.z,travel);
    const h=max(.105,base-.086*step);
    const fold=after?Math.acos(max(0,1-a.crouch/.306)):Math.acos(min(1,Math.hypot(h,drive)/.306));
    const angle=Math.atan2(drive,h);
    const kick=after?0:front?E(13.726,13.896):E(13.77,13.975),lead=v>0;
    const tuck=lead?1.31-.68*E(14.07,14.49):.19+.87*E(13.94,14.25);
    turn(leg,mix(-fold-angle-.47*a.prone,-tuck,kick),0,v*.045*k);
    turn(knee,mix(2*fold+.15*a.prone,1.85+.43*tuck,kick),0,0);
    turn(ankle,mix(angle-fold,-.42,kick),v*.045,0);
  }
}

// Ball joint + fixed two-link elbow. Keep the closed fist in line with
// the forearm. A target outside the arc stops at the reach limit.
function bend(arm,elbow,wrist,target,pole,weight,v,curl,tip=.126){
  const space=arm.parent;
  const aim=space.worldToLocal(target.clone()).sub(arm.position);
  const d=aim.length();
  aim.normalize();
  const upper=-elbow.position.y,lower=wrist? -wrist.position.y+tip:.143;
  const span=min(upper+lower-.001,max(lower-upper+.018,d));
  const projection=(upper*upper-lower*lower+span*span)/(2*span);
  const across=Math.sqrt(max(0,upper*upper-projection*projection));
  pole.addScaledVector(aim,-pole.dot(aim)).normalize();
  const hinge=aim.clone().multiplyScalar(projection).addScaledVector(pole,across);
  const next=aim.multiplyScalar(span).sub(hinge).normalize();
  const shoulder=Q().setFromUnitVectors(down,hinge.normalize());
  const lowerQ=Q().setFromUnitVectors(down,next);
  arm.quaternion.slerp(shoulder,weight);
  elbow.quaternion.slerp(shoulder.clone().invert().multiply(lowerQ),weight);
  if(wrist){
    wrist.quaternion.slerp(Q().setFromAxisAngle(up,.32*v),weight);
    for(const part of ['FingerFront','FingerBack','Thumb']){
      const finger=wrist.getObjectByName((v>0?'Left':'Right')+part);
      if(finger)finger.rotation.z=(part==='Thumb'?1:-1)*v*curl;
    }
  }
}

export function positionActor(model,w,rig,b){
  const {lever:l,poseTime:t,after}=b,a=b.escape||b.actor;
  model.position.copy(a.feet);
  model.scale.setScalar(1);
  if(after||a.leap)model.rotation.set(a.pitch,a.yaw,a.bank,'YXZ');
  else{
    model.quaternion.copy(w.quaternion);
    model.rotateY(a.yaw-b.body.yaw);
  }
  model.updateMatrixWorld(true);
  const {ease}=globalThis.CanyonCrash;
  const E=(lo,hi)=>ease(lo,hi,t),P=(lo,hi,hold,end)=>E(lo,hi)*(1-E(hold,end));
  const fight=P(.28,.63,3.87,4.34),brace=P(2.87,3.21,3.34,3.52);
  const swing=E(3.372,3.52),hook=P(3.23,3.34,3.525,3.82);
  const run=P(12.46,12.91,13.47,13.706);
  for(const limb of rig.limbs){
    const v=limb.side,name=v>0?'Left':'Right';
    const wrist=model.getObjectByName(name+'Wrist');
    const elbow=wrist?.parent||limb.elbow,arm=elbow.parent;
    if(after){
      const plant=1-ease(16.08,16.61,b.acting);
      if(plant)bend(arm,elbow,wrist,model.localToWorld(V(v*.385,.095,.18)),V(v,-1,0),plant,v,.04);
      continue;
    }
    const shoulder=arm.getWorldPosition(V());
    const jab=v>0?P(1,1.16,1.21,1.43)+P(2.13,2.28,2.37,2.61):P(1.31,1.52,1.61,1.86);
    const guard=V(-v*.066,.147+.05*jab,.244+.079*jab);
    const gesture=V(v*.018,-.184,.19);
    gesture.lerp(V(v*.065,.029,.231),1-E(0,.29));
    gesture.lerp(guard,fight);
    if(v>0)gesture.lerp(V(.029,.197,-.16),brace);
    else gesture.lerp(V(-.01,.181,.223),brace);
    const stride=-v*cos((t-13.188)*11.7);
    gesture.lerp(V(v*.032,-.103+.106*stride,.036+.239*stride),run);

    if(v<0)gesture.lerp(V(.104,.008,.16),P(3.28,3.41,3.54,3.7));
    if(b.escape){
      // Spread for balance, sweep behind the hips, then drive the near
      // hand past the visor first. Keep the gloves outside the helmet.
      const lead=v>0,drive=t-(lead?0:.079);
      const balance=E(13.45,13.572),wind=E(13.553,13.69);
      gesture.lerp(V(v*.262,-.098,.043),balance);
      gesture.lerp(V(v*.183,-.067,-.252),wind);
      gesture.lerp(V(v*.279,-.045,.064),ease(13.693,13.771,drive));
      gesture.lerp(V(v*.207,lead?.113:.026,.298),ease(13.74,13.862,drive));
      gesture.lerp(V(v*.242,.035,.245),E(13.918,14.23));
    }else{
      gesture.lerp(V(v*.026,-.127,-.211),P(13.498,13.69,13.716,13.849));
      gesture.lerp(v>0?V(-.091,.131,.243):V(-.03,-.126,-.193),E(13.699,13.863));
      gesture.lerp(V(-v*.028,.076,.174),E(v>0?13.89:13.819,14.09));
    }
    const rotation=model.getWorldQuaternion(Q()).multiply(Q().setFromAxisAngle(up,a.twist));
    const target=gesture.applyQuaternion(rotation).add(shoulder);
    if(v>0&&hook){
      // Horizontal roundhouse. The planted foot and shoulder turn carry
      // the fist around the outside of the front tread, then across it.
      const punch=V(-.164,.331,.033).lerp(V(.013,.274,-.285),swing);
      punch.x+=.182*sin(PI*swing);
      punch.z-=.092*sin(PI*swing);
      punch.y+=.014*sin(PI*swing);
      punch.x+=.16*E(3.52,3.63);
      target.lerp(shoulder.clone().add(punch.applyQuaternion(w.quaternion)),hook);
    }
    if(a.hands){
      const grip=V(-v*.204,0,0).applyAxisAngle(V(0,0,1),l.tilt).add(l.grip);
      target.lerp(w.localToWorld(grip),a.hands);
    }
    const pole=V(v*(.4+.54*hook),-.92+.65*hook,-.47);
    bend(arm,elbow,wrist,target,pole,1,v,.39*fight+.26*a.hands);
    if(b.escape&&wrist){
      // Lift the fingertips inside the tub before reaching across the
      // raised steel strip. One palm follows the other onto the edge.
      const u=t-(v>0?0:.023),reach=ease(13.015,13.159,u)*(1-ease(13.459,13.575,u));
      if(reach){
        const [x,y,z]=path(u,[
          [13.015,.36,.942,.29],[13.163,.397,1.057,.539],
          [13.254,.401,1.141,.563],[13.315,.418,1.278,.59],
          [13.353,.39,1.389,.678],[13.389,.353,1.3805,.804],
          [13.459,.353,1.3805,.804],[13.534,.471,1.634,.805]
        ]);
        // With the wrist pitched down the fingertips sit 118.48 mm
        // below it at z=.974, over the raised course (.947 to 1.047).
        const grip=w.localToWorld(V(v*x,y,z));
        bend(arm,elbow,wrist,grip,V(v,.09,-.64),reach,v,0,0);
        const palm=w.quaternion.clone().multiply(Q().setFromAxisAngle(V(1,0,0),-1.3));
        wrist.quaternion.slerp(elbow.getWorldQuaternion(Q()).invert().multiply(palm),reach);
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
