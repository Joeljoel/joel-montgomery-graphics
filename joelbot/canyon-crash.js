// Classic script. The ending lives on the current run and dies with mine.reset.
// Nothing here owns progression, storage, wall-clock time or player controls.
(()=>{
  'use strict';
  const {cos,sin,hypot,min,max,abs,PI}=Math;
  const clamp=(v,a=0,b=1)=>min(b,max(a,v));
  const mix=(a,b,k)=>a+(b-a)*k;
  const ease=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  const socket=Object.freeze([0,.46,-.595]);
  // Add two joint intervals ahead of the bay. Keep the last jump,
  // takeover and full run to the wall independent of the new cut.
  const pounce=.39,land=.68,shaftLength=.624;
  const stationBack=348,lead=stationBack+76,release=3.52;
  const snap=12.4,dropAt=14.28,launchAt=15.77,impact=16.05;
  const black=16.63,blackHold=1.15,wake=17.18+blackHold,duration=21.29+blackHold;
  const cuts=[
    [0,'intercept'],[1.09,'tussle'],[2.27,'platform'],[2.78,'throw'],
    [4.02,'alarm'],[5.49,'barrier'],[7.46,'brake'],[9.32,'retry'],[11.23,'strain'],
    [12.78,'reaction'],[13.65,'closing'],[14.22,'escape'],[black,'black'],[wake,'down'],
    [18.84+blackHold,'rise'],[20.01+blackHold,'release']
  ];
  // Map performance keys only. Flight, recoil debris, the axles and
  // the wall all run in physical seconds.
  const beats=[[0,0],[1.42,1.42],[1.83,1.56],[2.53,1.67],[2.86,1.8],
    [3.34,2.14],[release,2.26],[3.63,2.43],[4.06,3.26],[4.49,3.93],
    [5.16,4.94],[5.87,5.72],[6.56,6.48],[7.02,6.79],[7.56,7.24],[8.63,7.93],[8.784,8.04],
    [9.33,8.57],[9.85,8.9],[10.4,9.21],[10.55,9.36],[11.13,9.87],
    [11.47,10.42],[11.65,10.65],[12.28,10.8],[12.61,11.17],[13.27,11.62],
    [13.77,12.27],[14.05,12.55],[14.63,13.43],
    [15.18,14.22],[16.84,16.25],[18.01,17.8],[19.29,19.25]];
  // Separate authored poses from the film clock. Preserve the fight
  // and give the two reciprocal lenses their own full action beats.
  function stageTime(t){
    // Extend only the black hold. Every visible aftermath pose keeps its original timing.
    if(t>=black)t=max(black,t-blackHold);
    if(t<=4.02)return t;
    if(t<5.49)return 4.02+(t-4.02)*.71/1.47;
    if(t<7.46)return 4.73+(t-5.49)*.73/1.97;
    return t-2;
  }
  function acting(seconds){
    const time=stageTime(seconds);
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
    // The station pass remains at 28 m/s. Integrate the smooth
    // throttle and brake ramps by their midpoints, solving for the
    // cruise speed that puts the front bumper on the surveyed wall.
    const blend=min(.84,.4*arc[n]/max(1,v0)),depart=2.87,cruiseAt=5.49;
    const load=8,mid=(depart+cruiseAt)/2,braking=impact-(load+snap)/2;
    const rush=(impact-snap)/4,free=arc[n]-.5*blend*v0;
    // Let the shoes bite hard on the last pull. Carry the established
    // launch speed through the breach so the camera stays outside
    // until the dust covers the opening.
    const scale=min(1,free/400),bay=28*scale,loaded=17.6*scale,final=20.7*scale;
    const cruise=(free-(mid-.5*blend)*bay-braking*loaded-rush*(final-loaded))/(impact-mid-braking);
    const keys=[[0,v0],[blend,bay],[depart,bay],[cruiseAt,cruise],
      [load,cruise],[snap,loaded],[impact,final]];
    function sample(t){
      t=max(0,t);
      if(t>=impact){
        const dt=min(t-impact,7.4/final);
        return {s:stop+final*dt*(1-dt*final/14.8),speed:max(0,final*(1-dt*final/7.4))};
      }
      let speed=v0,distance=0;
      for(let j=1;j<keys.length;j++){
        const [a,v]=keys[j-1],[b,w]=keys[j],dt=min(t,b)-a,u=dt/(b-a);
        // Keep the station run-in. Ease into and out of braking,
        // then build speed to the collision with a cubic surge.
        const surge=a===snap;
        speed=mix(v,w,j===1?u:surge?u*u*u:u*u*(3-2*u));
        distance+=j===1?(v+speed)*dt*.5:
          dt*(v+(w-v)*(surge?u*u*u/4:u*u*(1-u/2)));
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
  globalThis.CanyonCrash=Object.freeze({approach,prelude,pounce,land,shaftLength,socket,room,begin,skip,tick,shot,cuts,acting,stageTime,release,stationBack,lead,dropAt,launchAt,impact,black,wake,snap,duration,ease,mix,clamp});
})();
