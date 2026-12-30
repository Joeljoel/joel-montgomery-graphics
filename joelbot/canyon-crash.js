// Classic script. The ending lives on the current run and dies with mine.reset.
// Nothing here owns progression, storage, wall-clock time or player controls.
(()=>{
  'use strict';
  const {cos,sin,hypot,min,max,abs,PI}=Math;
  const clamp=(v,a=0,b=1)=>min(b,max(a,v));
  const mix=(a,b,k)=>a+(b-a)*k;
  const ease=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  const socket=Object.freeze([.78,1.005,-.03]);
  const lead=96,impact=12.55,black=13.43,wake=14.22,duration=19.25,snap=9.21;
  const cuts=[
    [0,'intercept'],[.65,'contact'],[1.4,'wrestle'],[2.14,'throw'],[3.14,'notice'],
    [4.16,'zoom'],[4.94,'find'],[5.58,'jam'],[6.8,'closer'],[7.24,'strain'],
    [8.15,'socket'],[8.66,'heave'],[9.33,'broken'],[10.7,'reverse'],
    [12.86,'collapse'],[black,'black'],[wake,'down'],[16.25,'rise'],[17.8,'release']
  ];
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
    const start=run.s,stop=end-1.04,v0=run.speed,span=stop-start;
    const arc=[0],n=Math.ceil(span*2);
    let a=line.frame(start);
    for(let i=1;i<=n;i++){
      const b=line.frame(start+span*i/n);
      arc.push(arc[i-1]+hypot(b.x-a.x,b.y-a.y,b.z-a.z));a=b;
    }
    const brake=min(1.85,arc[n]/max(1,v0)),rush=impact-9.2,gain=1.65;
    const coast=(arc[n]-v0*brake/2)/(impact-brake/2+gain*rush/2);
    const final=coast*(1+gain);
    function sample(t){
      t=max(0,t);
      if(t>=impact){
        const dt=min(t-impact,7.4/final);
        return {s:stop+final*dt*(1-dt*final/14.8),speed:max(0,final*(1-dt*final/7.4))};
      }
      const u=min(t,brake),w=max(0,t-9.2);
      const distance=coast*t+(v0-coast)*u*(1-u/(2*brake))+coast*gain*w*w/(2*rush);
      let i=1;
      while(i<n&&arc[i]<distance)i++;
      return {s:start+span*(i-1+(distance-arc[i-1])/(arc[i]-arc[i-1]))/n,
        speed:mix(v0,coast,u/brake)+coast*gain*w/rush};
    }
    return sample;
  }
  function begin(m,R){
    const r=m.run;
    if(!r||r.phase!=='run'||r.s<R.end-lead||r.s>=R.end-1.04||r.enemy||R.turnout(r.s))return false;
    // Already airborne? Finish that arc. No more jump, lean or spin commands.
    r.crash={t:0,travel:plan(m.line,R.end,r),air:r.air,lean:r.lean,skip:false,done:false};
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
  globalThis.CanyonCrash=Object.freeze({socket,room,begin,skip,tick,shot,cuts,lead,impact,black,wake,snap,duration,ease,mix,clamp});
})();
