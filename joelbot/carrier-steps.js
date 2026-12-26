// Pose only: state/heading are the encounter's, anchors and sounds are presentation.
export const sockets=[[-2.27,-1.14],[-2.27,1.14],[2.27,-1.14],[2.27,1.14]];
const clamp=(p,a=0,b=1)=>Math.max(a,Math.min(p,b));
const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
export const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const ground=(b,bed,x,z)=>{const y=bed(x,z);return Number.isFinite(y)&&Math.abs(y-b.y)<.63?y:b.y};
function target(b,bed,i,yaw=b.heading){
  const [a,d]=sockets[i],c=Math.cos(yaw),s=Math.sin(yaw),x=b.x+c*a+s*d,z=b.z-s*a+c*d;
  return {x,y:ground(b,bed,x,z)+.012,z,yaw,h:0,pitch:0};
}
export function carrierSteps(bed,onPlant=()=>{}){
  let feet=[],step=null,prev=null,generation=null,body={x:0,y:0,z:0,roll:0,pitch:0},turn=0,jump=0,landing=0;
  function clear(){feet=[];step=null;prev=null;turn=0;jump=0;landing=0;generation=null;body={x:0,y:0,z:0,roll:0,pitch:0}}
  function pose(b,dt,blocked){
    if(take){take=null;clear()}
    if(blocked||b.generation!==generation){clear();if(blocked)return null;generation=b.generation}
    if(!feet.length){feet=sockets.map((_,i)=>target(b,bed,i));prev=b.heading}
    const change=angle(b.heading,prev);prev=b.heading;
    const rate=clamp(change/Math.max(.012,dt),-2.1,2.1);
    turn+=(rate-turn)*(1-Math.exp(-17*dt));
    jump=Math.max(0,jump-dt);if(Math.abs(change)>.40)jump=.70;
    landing=Math.max(0,landing-dt);
    const steppingAllowed=!['lob','sweep','dead'].includes(b.state);
    const quiet=b.state==='aim',reel=b.state==='hurt';
    if(dt<=0)return {feet,body,turn,lift:0,step:null};
    if(!step&&steppingAllowed){
      const options=feet.map((f,i)=>{
        const dst=target(b,bed,i),err=Math.hypot(f.x-dst.x,f.z-dst.z);
        const side=Math.sign(turn||change||1);
        return {f,i,err,p:err+.038*sockets[i][0]*side-(reel?.05*sockets[i][1]:.022*sockets[i][1]*side)};
      }).sort((a,b)=>b.p-a.p||a.i-b.i);
      const o=options[0], threshold=reel?.13:b.pacing?.38:Math.abs(turn)>.18?.30:.24;
      if(o.err>threshold){
        const d=reel?.15:b.pacing?.345:clamp(.26-o.err*.047,.156,.244),yaw=b.heading+clamp(turn*d*.56,-.22,.22);
        // Lead the landing a fraction of one step. The planted foot
        // then stays fixed in world space as the shell moves over it.
        const to=target(b,bed,o.i,yaw);
        if(b.pacing){
          to.x+=b.walkX*d;to.z+=b.walkZ*d;
          to.y=ground(b,bed,to.x,to.z)+.012;
        }
        step={i:o.i,from:{...o.f},to,age:0,d,h:clamp((b.pacing?.24:.12)+o.err*.19,.16,.46),power:clamp(o.err/1.18,.2,1)};
      }
    }
    let x=0,y=-.13*landing/.14,z=0,lift=0;
    if(step){
      const {from,to,i,h,power}=step;
      step.age+=dt;const u=clamp(step.age/step.d),v=ease((u-.085)/.83),arch=Math.sin(Math.PI*u);
      const f=feet[i];
      f.x=from.x+(to.x-from.x)*v;f.z=from.z+(to.z-from.z)*v;
      f.y=from.y+(to.y-from.y)*v;f.yaw=from.yaw+angle(to.yaw,from.yaw)*v;
      f.h=h*arch**1.25;f.pitch=Math.min(.23*arch,.95*f.h)*Math.cos(Math.PI*u);
      const [sx,sz]=sockets[i],w=arch*((b.pacing?.165:.10)+.11*power);
      x=-Math.sign(sx)*w;z=-Math.sign(sz)*w*.77;y-=.12*arch;lift=arch;
      if(u===1){
        Object.assign(f,to);if(!quiet&&steppingAllowed)onPlant(i,f,power);
        landing=b.pacing?.18:.14;step=null;
      }
    }
    // Actual arms and facing are not damped. Their brace weight is reserved for grounded follow/recovery.
    const weight=(quiet||!steppingAllowed)?0:1;
    const a=1-Math.exp(-15*dt);
    body.x+=(x*weight-body.x)*a;body.y+=(y*weight-body.y)*a;body.z+=(z*weight-body.z)*a;
    body.roll+=(-.10*x*weight-body.roll)*a;body.pitch+=(.13*z*weight-body.pitch)*a;
    return {feet,body,turn,lift,step:step?.i??null,jump};
  }
    // During the protected bridge shot the world clock stops. Use the shot
  // clock and the four actual plants at handoff, including a foot in flight.
  let take=null,marks,weight;
  function march(cut,b){
    if(take!==cut){
      take=cut;marks=sockets.map((_,i)=>({...feet[i]??target(b,bed,i)}));weight={...body};
    }
    const t=cut.t,home=cut.o.station.pad;
    const u=clamp((t-.12)/1.78),v=clamp((t-2.64)/1.77);
    const f=ease(u)-ease(v),yaw=b.heading+angle(0,b.heading)*f;
    const x=b.x+(home.x-b.x)*f,z=b.z+(home.z+3.77-b.z)*f;
    const planted=sockets.map(([a,d],i)=>{
      const m=marks[i],tx=home.x+a,tz=home.z+3.77+d;
      const goal=target(b,bed,i),end=v>0?goal:{x:tx,z:tz,y:bed(tx,tz)+.012,yaw:0,pitch:0,h:0};
      const start=v>0?{x:tx,z:tz,y:bed(tx,tz)+.012,yaw:0,pitch:0,h:0}:m;
      const phase=(v>0?v:u)*6,first=(i===0||i===3)!==(v>0)?0:1;
      let p=0,h=0,pitch=0;
      for(let j=first;j<6;j+=2){
        const s=clamp(phase-j),arch=Math.sin(s*Math.PI);
        const to=j>=4?1:ease((j+1.5)/6);
        p+=(to-p)*ease((s-.03)/.94);
        h+=.43*arch**1.35;pitch+=.14*Math.sin(2*Math.PI*s);
      }
      return {x:start.x+(end.x-start.x)*p,z:start.z+(end.z-start.z)*p,y:start.y+(end.y-start.y)*p,
        h:h+start.h*(1-ease(t/.12)),pitch:pitch+start.pitch*(1-ease(t/.12)),yaw:start.yaw+angle(end.yaw,start.yaw)*p};
    });
    const step=(u+v)*Math.PI*6,swing=Math.sin(step),blend=1-ease(t/.24);
    const load=ease(t/.15)*(1-ease((t-.16)/.27)),brace=ease((t-1.81)/.15)*(1-ease((t-1.96)/.24));
    const slam=ease((t-cut.hit)/.09)*(1-ease((t-cut.hit-.09)/.32));
    const sink=.115*load+.095*Math.abs(swing)+.085*brace+.22*slam;
    return {march:true,feet:planted,x,z,yaw,body:{x:weight.x*blend+.09*swing,y:weight.y*blend-sink,z:weight.z*blend,
      pitch:weight.pitch*blend+.055*slam,roll:weight.roll*blend-.034*swing}};
  }
  return {pose,clear,march};

}
