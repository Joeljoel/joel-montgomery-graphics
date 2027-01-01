// Presentation only. Reads the Summit course and the rider's station; never
// writes speed, station, lane, lift or any collision state.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Slope, turn and vertical curvature at the course's own track rings, plus the
// climbs worth a burn. Built once per course, about 0.67 m between samples.
const profiles=new WeakMap();
export function rideProfile(course){
  let profile=profiles.get(course);
  if(profile)return profile;
  const {track,length}=course,n=track.length,step=length/(n-1);
  const span=(i,k)=>[Math.max(0,i-k),Math.min(n-1,i+k)];
  const slope=Float32Array.from(track,(_,i)=>{
    const [a,b]=span(i,2),p=track[a],q=track[b];
    return Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z));
  });
  const turn=Float32Array.from(track,(_,i)=>{
    const [a,b]=span(i,3);
    return wrap(track[b].face-track[a].face)/((b-a)*step);
  });
  const curve=Float32Array.from(track,(_,i)=>{
    const [a,b]=span(i,3);
    return (slope[b]-slope[a])/((b-a)*step);
  });
  const climbs=[];
  let open=null;
  for(let i=0;i<n;i++){
    const s=i*step;
    if(!open&&slope[i]>.20){
      const last=climbs.at(-1);
      // A short easing in the grade is still the same climb.
      if(last&&s-last.b<10)open=climbs.pop();
      else open={a:s,b:s,peak:0};
    }
    if(open){
      open.b=s;open.peak=Math.max(open.peak,slope[i]);
      if(slope[i]<.14||i===n-1){climbs.push(open);open=null}
    }
  }
  // The short launch lip belongs to the scripted exit.
  profile={step,slope,turn,curve,climbs:climbs.filter(c=>c.b-c.a>8)};
  profiles.set(course,profile);
  return profile;
}

function at(row,step,s){
  const k=clamp(s/step,0,row.length-1),i=Math.min(row.length-2,Math.floor(k));
  return row[i]+(row[i+1]-row[i])*(k-i);
}

const hit=(x,rise,decay)=>x<=0?0:smooth(x/rise)*Math.exp(-((Math.max(0,x-rise)/decay)**2));

// A function of station, not a timer: pausing, frame rate and resets cannot
// desynchronise it. Brace, strong ignition, sustain, a second kick, ease out.
export function rideCue(course,s,v){
  const {step,slope,turn,curve,climbs}=rideProfile(course);
  let boost=0,brace=0;
  for(const c of climbs){
    const start=c.a+1,x=s-start,strength=.62+.38*smooth((c.peak-.3)/.4);
    if(x<-7||s>c.b)continue;
    brace=Math.max(brace,strength*smooth((x+6.5)/4.5)*(1-smooth(x/2.2)));
    let burn=.5*smooth(x/2.2)+.5*hit(x,2.2,6);
    if(c.b-start>26){
      const y=x-.52*(c.b-start),dip=Math.exp(-(((y+1.5)/2)**2));
      burn+=.46*hit(y,2,7)-.2*dip;
      brace=Math.max(brace,.6*strength*dip);
    }
    boost=Math.max(boost,strength*clamp(burn)*(1-smooth((s-c.b+7)/7)));
  }
  return {
    slope:at(slope,step,s),
    turn:Math.tanh(9*at(turn,step,s)),
    ahead:Math.tanh(9*at(turn,step,s+clamp(.32*v,3,9))),
    // Positive in a valley, negative over a crest.
    load:Math.tanh(v*v*at(curve,step,s)/22),
    boost,brace
  };
}

// The burn belongs to a seated rider. Jumps and the roof bump keep their own poses.
export const rideGrip=r=>r.daze?0:1-smooth((r.lift||0)*4);

// Back down the slope in the rider's own frame, lifted a touch off the water.
export function rideExhaust(axis,slope=0){
  const a=slope-.07;
  return axis.set(0,-Math.sin(a),-Math.cos(a));
}

export function summitRider({root,pivot,body,head,limbs}){
  const spring=()=>({x:0,v:0});
  const lean=spring(),load=spring();
  let w=0,slope=0,ahead=0,brace=0,boost=0,settled=0,lane=0,last=null,motion=null;
  function chase(q,target,omega,damping,dt){
    // Substeps keep the overshoot the same at 30 and 120 Hz.
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
    for(let i=0;i<n;i++){
      q.v+=(omega*omega*(target-q.x)-2*damping*omega*q.v)*h;
      q.x+=q.v*h;
    }
  }
  function clear(){
    w=slope=ahead=brace=boost=settled=lane=0;
    lean.x=lean.v=load.x=load.v=0;last=motion=null;
  }
  // The spiral bowl has no trough stations. Read grade and turn from its seat.
  function travelled(p,lift,dt){
    if(last&&dt>1e-4){
      const flat=Math.hypot(p.x-last.x,p.z-last.z);
      if(flat>.01&&flat<5)motion={
        slope:clamp(Math.atan2(p.y-lift-last.y,flat),-.55,.55),
        turn:Math.tanh(9*wrap(p.face-last.face)/flat)};
    }
    last={x:p.x,y:p.y-lift,z:p.z,face:p.face};
  }
  function step(p,s,dt,fresh,weight){
    if(fresh)clear();
    const run=s.summit;
    if(!run&&!w)return false;
    if(!run){
      w*=Math.exp(-12*dt);
      if(w<.004){clear();return false}
    }
    const entering=run&&!w;
    if(run){w=weight;travelled(p,run.lift||0,dt)}
    const cue=s.rideCue,q=cue||(run?motion:null)||{slope:run?slope:0,turn:0};
    const follow=(from,to,rate)=>from+(to-from)*(1-Math.exp(-rate*dt));
    if(entering){slope=q.slope;lane=run.lane||0}
    // Hold the last grade through the exit; the weight alone eases it out.
    if(run)slope=follow(slope,q.slope,cue?40:12);
    ahead=follow(ahead,q.ahead??q.turn,7);
    brace=follow(brace,q.brace||0,18);
    boost=follow(boost,q.boost||0,24);
    settled=follow(settled,boost,3);
    lane=follow(lane,run?.lane||0,6);
    // Local +X is the positive turn. Positive steering travels toward -X.
    const steer=clamp((run?.lane||0)-lane,-1,1);
    chase(lean,.8*q.turn-.55*steer,11,.52,dt);
    chase(load,q.load||0,13,.55,dt);
    // Sit on the trough's crossfall. Halve it when he is already against the
    // low bank, where a full roll would carry the helmet into the rail.
    const roll=Math.atan(.26*(s.bankAngle||0));
    root.rotation.z+=w*roll*(1-.5*clamp(Math.sign(roll)*(run?.lane||0)));
    return true;
  }
  function pose(s,{line,hop,flop}){
    const k=w*(1-flop),L=clamp(lean.x,-1.15,1.15)*k,G=clamp(load.x,-1.15,1.15)*k;
    const press=Math.max(0,G),rise=Math.max(0,-G),seat=1-hop;
    const set=brace*k*seat,burn=boost*k*seat,surge=clamp(boost-settled,-.3,1)*k*seat;
    const up=Math.max(0,slope)*k,down=Math.min(0,slope)*k;
    const speed=smooth(((s.summit?.v||0)-9)/24)*k*seat;
    // Pitch about the contact point, not the waist, so the seat stays wet.
    const a=-slope*w,height=.65-seat*k*(.04+.03*press+.02*set);
    pivot.rotation.x+=a;
    pivot.position.y+=height*Math.cos(a)-.65;
    pivot.position.z+=height*Math.sin(a);
    // Lean the chest into a climb and back on a drop. Coil, then snap open.
    const chest=.42*up+.55*down+.30*set+.10*burn-.36*surge+.12*press-.10*rise;
    // Leaning away from the near bank is free; leaning over it is not.
    const room=1-.8*clamp(-Math.sign(L)*line);
    const sway=.030*speed*Math.sin(2.3*s.time+.7*Math.sin(.9*s.time))*(1-.6*Math.abs(L));
    body.rotation.x+=chest;
    body.rotation.y+=.16*ahead*k;
    body.rotation.z+=-.20*L*room+sway;
    head.rotation.x-=.72*chest+.06*burn;
    head.rotation.y+=.28*ahead*k;
    head.rotation.z+=.11*L-.6*sway;
    for(const {side,arm,elbow,leg,knee,ankle} of limbs){
      const inside=Math.max(0,side*L),outside=Math.max(0,-side*L);
      // Leave the raised wall hand clear of the pressure ports.
      const free=1-Math.max(0,-side*line);
      const trail=speed*Math.sin(2.7*s.time+1.3*side);
      arm.rotation.z+=side*free*(.40*outside-.20*inside+.34*rise-.24*set+.05*trail-.08*burn);
      arm.rotation.x+=free*(.18*inside-.16*outside+.50*burn+.22*surge-.16*set);
      elbow.rotation.x+=free*(.26*burn-.34*set-.18*inside-.12*press+.05*trail);
      // Fold thigh and shin equally. The sole keeps its height and angle.
      const fold=seat*(.28*inside+.26*press+.34*set-.13*surge+.05*speed*side*Math.sin(3.1*s.time));
      leg.rotation.x-=.5*fold;knee.rotation.x+=fold;ankle.rotation.x-=.5*fold;
      leg.rotation.z+=side*seat*(.05*k+.09*rise);
    }
  }
  return {step,pose};
}
