// Private player pose. The score continues in the foyer and on stage, so
// measure the lit tile rectangle in the club's own (rotated) coordinates.
export function danceFloor(c,p,s,smooth){
  if(!c?.clear||!c.inside||!c.lowered||c.ride||c.mode!=='dance'||c.track!==c.dance||
    !s.health||s.death||s.free||s.finale||s.openingAge||s.fitAmount||s.storeBlend||s.clawFear||
    s.openingWonder!=null||s.openingNotice!=null||s.throwCounter||s.slamLimp!=null||s.iceGuard||
    s.airborne||s.flight!=='ordinary'||s.attack||s.corkscrew||s.dazed||s.overheated||s.hero||
    s.dashTime||s.flipTime||s.crouch||s.slide||s.grinding||s.grip||s.vault||s.raft||s.skim||
    s.transfer||s.buttonPress||s.carrying||s.snacks?.held||s.snacks?.finish)return 0;
  const u=c.U(p),v=c.V(p),edge=Math.min(c.half-Math.abs(u),v-c.grid.first,c.apron-v);
  if(edge<=0||Math.abs(p.y-c.floor-c.support(u,v))>.025)return 0;
  // Fade *inside* the glass. No lingering pose on the other side of the seam.
  return smooth(edge/.82);
}

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
// Arm cues in shoulder space: pitch, outward sweep, elbow, glove closure.
// Diagonals, two low scoops, a bent-arm shake, then a double high finish.
const high=[-.33,2.48,-.10,-.08],low=[.32,.89,-.34,.12],belt=[.57,.6,-1.59,.28],
  punch=[-1.34,.84,-.21,-.06],wide=[-.12,1.61,-.17,-.08],curl=[-.34,1.12,-1.8,.32],
  down=[-.58,.51,-.47,.24],hook=[-.28,2.08,-.99,.25];
const cues=[
  [high,belt],[low,curl],[high,low],[belt,punch],
  [wide,down],[down,wide],[curl,curl],[low,low],
  [belt,high],[curl,low],[low,high],[punch,belt],
  [hook,down],[down,hook],[high,high],[curl,curl]
];
// Alternating independent footprints. Each entry is held through the
// opposite step, including its toe angle. Side reflects both the lane and turn.
const planted=[.157,0,.065];
const marks=[[.25,.06,.26],[.156,-.04,.04],[.19,.165,.13],[.17,-.088,.04],
  [.26,-.02,.28],[.16,.065,.03],[.22,.12,.19],[.166,-.04,.05]];

export function discoPose(rig){
  const {root,pivot,body,head,limbs}=rig;
  const feet=limbs.map(()=>({locked:false}));
  const angles=body.rotation.clone(),target=body.quaternion.clone(),sole=target.clone();
  const offset=body.position.clone();
  let active=false,age=0,restBeat=0,walking=0,pace=0,extra=0;
  return (s,dt,fresh,weight,travel,phase,cycle,smooth)=>{
    if(!weight){
      if(active)for(const limb of limbs)limb.discoGrip=0;
      active=false;
      return;
    }
    if(!active||fresh){
      for(const foot of feet)foot.locked=false;
      age=fresh?.16:0;
      restBeat=s.club.beat;
      active=true;
      walking=extra=pace=0;
    }
    // Only the step travels on the odometer. Keep the shoulders, head
    // and changes of level in the DJ's time, even with a partial stick.
    const b=s.club.beat,beat=tau*b,accent=.5+.5*Math.cos(beat-.35);
    if(dt){
      pace=mix(pace,travel/dt,1-Math.exp(-dt*22));
      const moving=travel/dt>.12;
      walking=Math.max(0,Math.min(1,walking+dt*(moving?10:-5)));
      if(walking===1||moving&&b-restBeat<4)restBeat=b;
      age+=dt;
    }
    // Groove immediately on stopping. Keep both boots down for a bar,
    // then open into the travelling arm phrase over two more counts.
    const w=weight*smooth(age/.16),walk=smooth(walking);
    const start=restBeat+4,full=smooth((b-start)/2);
    const pose=(groove,routine,strut)=>mix(mix(groove,routine,full),strut,walk);
    // Short, overlapping steps for a feathered stick. Return to the
    // original distance phase at speed without changing footstep events.
    const quick=smooth((pace-1.55)/2.35),length=mix(.86,cycle,quick);
    if(walk===0)extra=0;
    else if(walk===1&&quick<1)extra+=tau*travel*(1/length-1/cycle);
    else extra-=Math.sign(extra)*Math.min(Math.abs(extra),.48*travel);
    if(Math.abs(extra)>Math.PI)extra=Math.atan2(Math.sin(extra),Math.cos(extra));
    phase=(phase+extra+tau)%tau;
    const rock=Math.cos(beat*.5-.96),twist=Math.sin(beat*.5+.34);
    const step=Math.cos(phase+.26),pass=Math.sin(phase+.26);
    const scoop=Math.max(0,Math.cos((b-5.5)*tau/8))**4;
    const x=pose(.048*rock,.098*rock,.038*pass+.014*rock);
    const y=pose(-.008-.027*accent,-.014-.055*accent-.031*scoop,-.012-.022*Math.cos(phase*2-1.42)-.013*accent);
    const pitch=pose(-.056+.094*accent,-.09+.23*accent+.19*scoop,-.109+.06*accent);
    const turn=pose(.18*twist,.52*twist+.14*scoop*Math.sin(beat),.31*step+.105*twist);
    // Lean away from the free glove, then drop both shoulders into the scoop.
    const reach=Math.cos(beat/16)*Math.max(0,Math.cos((b-1)*tau/8))**2;
    const roll=pose(.101*rock,.216*rock-.22*reach,.107*pass+.065*rock);
    pivot.position.y=mix(pivot.position.y,.65,w);
    body.position.set(mix(body.position.x,x,w),mix(body.position.y,-.215+y,w),mix(body.position.z,0,w));
    body.rotation.set(mix(body.rotation.x,pitch,w),mix(body.rotation.y,turn,w),mix(body.rotation.z,roll,w));
    head.rotation.set(mix(head.rotation.x,pose(.07,.13,.13)*Math.cos(beat-1.1)-.095-.54*pitch,w),
      mix(head.rotation.y,-.68*turn+pose(.09,.23,0)*rock,w),mix(head.rotation.z,-.6*roll+.087*twist,w));

    const n=Math.floor(b),cue=cues[n%16],next=cues[(n+1)%16],hit=smooth((b-n-.24)/.76);
    const yaw=root.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw);
    for(let i=0;i<limbs.length;i++){
      const {side,arm,elbow,leg,knee,ankle}=limbs[i];
      const from=cue[i],to=next[i],key=k=>mix(from[k],to[k],hit);
      const swing=side*step,lag=side*Math.cos(phase-.25);
      const extend=smooth((key(1)-1.8)/.65);
      arm.scale.y=mix(arm.scale.y,1.2+.18*extend*full*(1-walk),w);
      arm.rotation.set(mix(arm.rotation.x,pose(.22*side*twist,key(0)+.10*twist,1.04*swing-.09),w),
        mix(arm.rotation.y,side*mix(-.18+.18*rock,-.24+.12*lag,walk),w),
        mix(arm.rotation.z,side*pose(.53+.085*side*rock+.055*accent,key(1)+.10*accent,.71+.20*accent+.08*lag),w));
      elbow.rotation.x=mix(elbow.rotation.x,pose(-.47-.19*accent,key(2)-.12*accent,-.48+.32*lag-.24*accent),w);
      elbow.rotation.z=mix(elbow.rotation.z,-side*mix(.08,.26-.16*lag,walk),w);
      limbs[i].discoGrip=w*pose(.09*accent,key(3),.065*lag);

      // One foot steps on each count. Transfer weight first, then lift,
      // turn in the air and land before the next downbeat.
      // Join on each boot's next lift. Never interpolate planted marks.
      const count=(b+i)/2,index=Math.floor(count),j=index%8;
      const first=Math.ceil((start+i-.19)/2);
      const a=index<=first?planted:marks[j],d=marks[(j+1)%8];
      const t=index<first?0:smooth(((count%1)*2-.19)/.79);
      const lift=Math.sin(t*Math.PI);
      // Include exact toe-off and round phase wrap into the new plant.
      const f=(phase/tau+(side<0?.5:0)+1e-10)%1;
      const plant=.44+.074*quick,stance=plant/length;
      const u=Math.max(0,(f-stance)/(1-stance));
      const arc=Math.sin(Math.PI*u);
      let fx=side*mix(mix(a[0],d[0],t),.153+.028*arc,walk);
      let fz=mix(mix(a[1],d[1],t)+.045*lift,
        f<=stance?plant*.5-f*length:plant*(smooth(u)-.5)-.035*Math.sin(tau*u),walk);
      const fy=mix((j%4===1?.14:.089)*lift,(.092+.05*quick)*arc,walk)+.13*walk*(1-walk);
      const toe=mix(-.23*lift,(.32+.19*quick)*arc*Math.cos(Math.PI*u),walk);
      let heading=side*mix(mix(a[2],d[2],t),.059,walk);
      // Remember the plant in world space through steering and acceleration.
      // Release on a hard reversal rather than wrenching a knee backwards.
      const foot=feet[i];
      if(f<=stance+1e-9&&walk===1){
        if(!foot.locked||f<foot.f){
          foot.x=root.position.x+(cs*fx+sn*fz)*root.scale.x;foot.z=root.position.z+(cs*fz-sn*fx)*root.scale.z;
          foot.yaw=yaw+heading;foot.locked=true;
        }
        foot.f=f;
        const dx=foot.x-root.position.x,dz=foot.z-root.position.z;
        const px=(cs*dx-sn*dz)/root.scale.x,pz=(sn*dx+cs*dz)/root.scale.z;
        if(Math.abs(px-side*.153)>.13||Math.abs(pz)>.31)foot.locked=false;
        else {fx=px;fz=pz;heading=foot.yaw-yaw}
      }else foot.locked=false;

      // Two equal links in a laterally tilted plane. Cancel that plane
      // and knee flexion at the ankle so the sole stays flat in stance.
      const hx=x+side*.118,hy=.443+y+side*.015*mix(rock,pass,walk);
      const hz=side*pose(-.027*twist,-.06*twist,.068*Math.cos(phase+.92));
      const lateral=fx-hx,down=hy-.1734-fy,ahead=fz-hz;
      const vertical=Math.hypot(down,lateral),span=Math.hypot(vertical,ahead);
      const link=.153+.25*(span-.306+Math.hypot(span-.306,.016));
      const bend=Math.acos(Math.min(1,span/(2*link)));
      leg.position.set(mix(leg.position.x,hx,w),mix(leg.position.y,hy-.65,w),mix(leg.position.z,hz,w));
      knee.position.y=ankle.position.y=mix(knee.position.y,-link,w);
      target.setFromEuler(angles.set(-Math.atan2(ahead,vertical)-bend,0,Math.atan2(lateral,down),'ZXY'));
      leg.quaternion.slerp(target,w);
      knee.rotation.x=mix(knee.rotation.x,2*bend,w);
      target.multiply(sole.setFromEuler(angles.set(2*bend,0,0))).invert();
      target.multiply(sole.setFromEuler(angles.set(toe,heading,0,'YXZ')));
      ankle.quaternion.slerp(target,w);
      if(w<1){
        // Interpolating rotations follows an arc. Keep the bottom of
        // that arc out of the glass at the entrance and after a landing.
        offset.copy(ankle.position).applyQuaternion(knee.quaternion).add(knee.position)
          .applyQuaternion(leg.quaternion).add(leg.position);
        leg.position.y+=Math.max(0,.1734-pivot.position.y-offset.y);
      }
    }
  };
}
