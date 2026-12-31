// Classic script. The ending lives on the current run and dies with mine.reset.
// Nothing here owns progression, storage, wall-clock time or player controls.
(()=>{
  'use strict';
  const {cos,sin,hypot,min,max,abs,PI}=Math;
  const clamp=(v,a=0,b=1)=>min(b,max(a,v));
  const mix=(a,b,k)=>a+(b-a)*k;
  const ease=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  const socket=Object.freeze([.78,1.005,-.03]);
  // Add two joint intervals ahead of the bay. Keep the last jump,
  // takeover and full run to the wall independent of the new cut.
  const stationBack=156,lead=stationBack+76,release=3.52;
  const snap=10.4,dropAt=12.28,launchAt=13.77,impact=14.05;
  const black=14.63,wake=15.18,duration=19.29;
  const cuts=[
    [0,'intercept'],[1.09,'tussle'],[1.93,'platform'],[2.86,'throw'],
    [4.49,'barrier'],[5.16,'brake'],[7.32,'retry'],[9.23,'strain'],
    [10.78,'reaction'],[11.65,'closing'],[12.22,'escape'],[black,'black'],[wake,'down'],
    [16.84,'rise'],[18.01,'release']
  ];
  // Map performance keys only. Flight, recoil debris, the axles and
  // the wall all run in physical seconds.
  const beats=[[0,0],[1.42,1.42],[1.83,1.56],[2.53,1.67],[2.86,1.8],
    [3.34,2.14],[release,2.26],[3.63,2.43],[4.06,3.26],[4.49,3.93],
    [5.16,4.94],[5.87,5.72],[6.56,6.48],[7.02,6.79],[7.56,7.24],[8.63,7.93],[8.784,8.04],
    [9.33,8.57],[9.85,8.9],[snap,9.21],[10.55,9.36],[11.13,9.87],
    [11.47,10.42],[11.65,10.65],[dropAt,10.8],[12.61,11.17],[13.27,11.62],
    [launchAt,12.27],[impact,12.55],[black,13.43],
    [wake,14.22],[16.84,16.25],[18.01,17.8],[duration,19.25]];
  function acting(time){
    let i=1;
    while(i<beats.length-1&&time>beats[i][0])i++;
    const [a,u]=beats[i-1],[b,v]=beats[i];
    return mix(u,v,clamp((time-a)/(b-a)));
  }
  function shot(t){
    let i=0;
    while(i+1<cuts.length&&t>=cuts[i+1][0])i++;
    const [start,name]=cuts[i],end=cuts[i+1]?.[0]??duration;
    return {name,start,end,u:ease(start,end,t)};
  }
  // Terminal coordinates: +x rider right, -z down line. Level the floor
  // independently of the final grade. Keep an enclosing AABB for broad phase.
  function room(d,bed,line,end){
    const origin=line.frame(end),{x,y,z,yaw}=origin,c=cos(yaw),s=sin(yaw);
    const at=(u,h,v)=>({x:x+u*c+v*s,y:y+h,z:z-u*s+v*c});
    const local=p=>({x:c*(p.x-x)-s*(p.z-z),y:p.y-y,z:s*(p.x-x)+c*(p.z-z)});
    const center=at(0,-.14,-10);
    const platform=bed(center.x-d.origin,center.z,14*abs(c)+12*abs(s),14*abs(s)+12*abs(c),center.y,'canyon',2);
    platform.contains=(x,z)=>{const q=local({x,z});return abs(q.x)<7&&abs(q.z+10)<6};
    const spawn={...at(0,-.14,-8.25),face:yaw-PI},pad=at(1.4,-.14,-13.45);
    function contain(p){
      const q=local(p);
      Object.assign(p,at(clamp(q.x,-5.9,5.9),q.y,clamp(q.z,-15,-5.65)));
    }
    return {origin,at,local,platform,spawn,pad,contain};
  }
  // Integrate a continuous speed envelope in *graded* metres. The running
  // governor would stop at end. Here the front bumper crosses at impact.
  function plan(line,end,run){
    const start=run.s,stop=end-1.04,v0=run.speed;
    // Alignment interpolates between whole-metre survey stations.
    // Include every kink and the two fractional contact points exactly.
    const marks=[start],arc=[0];
    let a=line.point(start);
    for(let s=Math.floor(start)+1;;s++){
      const mark=min(s,stop),b=line.point(mark);
      marks.push(mark);
      arc.push(arc[arc.length-1]+hypot(b.x-a.x,b.y-a.y,b.z-a.z));a=b;
      if(mark===stop)break;
    }
    const n=arc.length-1;
    // Match the incoming speed, carry the rail joint through the bay
    // at speed, scrub under load, then run away as the brake parts.
    // Integrate each linear acceleration, solving the middle speed
    // from the measured remaining arc, including sub-tick overrun.
    // A late start (e.g. a delayed clear) can only spend the arc left.
    // Leave positive travel for the pulls even on a shortened run-in.
    const blend=min(.84,.4*arc[n]/max(1,v0)),rush=impact-snap;
    const dive=2.87,equal=3.43,mid=(dive+equal)/2;
    const scale=min(1,.72*(arc[n]-blend*v0/2)/((mid-blend/2)*28+5*rush));
    const bay=28*scale,gain=10*scale;
    const coast=(arc[n]-blend*v0/2-(mid-blend/2)*bay-.5*gain*rush)/(impact-mid);
    const final=coast+gain;
    const keys=[[0,v0],[blend,bay],[dive,bay],[equal,coast],[snap,coast],[impact,final]];
    function sample(t){
      t=max(0,t);
      if(t>=impact){
        const dt=min(t-impact,7.4/final);
        return {s:stop+final*dt*(1-dt*final/14.8),speed:max(0,final*(1-dt*final/7.4))};
      }
      let speed=v0,distance=0;
      for(let j=1;j<keys.length;j++){
        const [a,v]=keys[j-1],[b,w]=keys[j],dt=min(t,b)-a;
        speed=mix(v,w,dt/(b-a));
        distance+=(v+speed)*dt*.5;
        if(t<=b)break;
      }
      let lo=0,hi=n;
      while(hi-lo>1){
        const i=(lo+hi)>>1;
        if(arc[i]<distance)lo=i;
        else hi=i;
      }
      return {s:mix(marks[lo],marks[hi],(distance-arc[lo])/(arc[hi]-arc[lo])),speed};
    }
    return sample;
  }
  // The last 11 playable metres lead directly into film time zero.
  const takeoff=11,prelude=.275;
  const approach=(R,s)=>Math.min(0,(s-(R.end-lead))*prelude/takeoff);
  function begin(m,R){
    const r=m.run;
    const last=R.breaks[R.breaks.length-1];
    if(!r||r.phase!=='run'||r.s<max(R.end-lead,last.resume)||r.s>=R.end-1.04||r.enemy||R.turnout(r.s))return false;
    // Already airborne? Finish that arc. No more jump, lean or spin commands.
    const {body:entry,q:track}=R.carriage(m.line,r);
    const settle=entry.y-track.y-r.lift-.61*abs(sin(entry.bank))*cos(track.pitch);
    r.crash={t:0,entry,settle,travel:plan(m.line,R.end,r),air:r.air,lean:r.lean,skip:false,done:false};
    r.phase='crash';
    return true;
  }
  function skip(r){
    const q=r?.crash;
    if(!q||q.done||q.skip||q.t<1-1e-9)return false;
    return q.skip=true;
  }
  // The single terminal edge is consumed by game.js on a simulation tick.
  function tick(m,dt){
    const r=m.run,q=r?.crash;
    if(!q||q.done||!(dt>0))return false;
    q.t=q.skip?duration:min(duration,q.t+dt);
    Object.assign(r,q.travel(q.t));r.elapsed+=dt;
    if(q.t<duration-1e-9)return false;
    q.done=true;
    return true;
  }
  globalThis.CanyonCrash=Object.freeze({approach,prelude,socket,room,begin,skip,tick,shot,cuts,acting,release,stationBack,lead,dropAt,launchAt,impact,black,wake,snap,duration,ease,mix,clamp});
})();
