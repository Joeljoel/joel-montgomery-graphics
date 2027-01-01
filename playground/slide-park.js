'use strict';
// Coordinates are shared by the simulation, objective compass and scenery.
function spinOffer(p,anchor,label){
  if(anchor&&(Math.hypot(p.x-anchor.x,p.z-anchor.z)>=2.35||Math.abs(p.y-(anchor.y??p.y))>=2))return null;
  return {action:'spin',anchor,label,ready:true};
}
function createSlidePark(customPath){
  const point=(x,z,y=0)=>({x:70+x,z,y});
  const deck={x:70,z:-34,w:32,d:80,h:0};
  const lift={x:80.6,z:-51.5,w:3.6,d:3,h:0,thickness:2.6};
  const stair={x:83.55,z:-51.5,w:2.3,d:3,h:0};
  for(const b of [deck,lift,stair])b.demo=true;
  const battery=point(-8,-7),bank=point(-8,-15,.82),outlet=point(5,-15,.82);
  const buttons=[point(0,-4),point(7,-7)];
  for(const b of buttons)Object.assign(b,{demo:true,noClimb:true,radius:1.24,w:2.48,d:2.48});
  const power=point(6,-12.3),height=25;
  const entrance=point(10.6,-51.5,2.5),gate=point(-8.25,-57),gateX=63,fence=-55;
  const mouth=point(10.6,-49.45,height);
  const posts=[{...point(-2,-15),r:2.05},{...point(1,-12.6),r:1.7}];
  const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const cableLength=14.25;
  const park={mouth,power,height,lift,stair,deck,bank,outlet,buttons,entrance,gate,gateX,fence,posts,battery,cableLength,
    active:false,rope:[],slack:cableLength};
  function resetLift(){
    Object.assign(park,{ascent:0,away:0,lowering:false,lean:0,hop:0,onRail:false,airTime:0});
    lift.h=park.pressed[1]?2.5:0;
  }
  function clear(){
    Object.assign(park,{pressed:[false,false],progress:[0,0],carrying:null,installed:false,
      winch:0,powered:false,connected:false,opened:false,across:false,ride:0,launch:0,rope:[],taut:false,notice:0});
    resetLift();
    park.count=0;
    for(const coin of park.coins||[])coin.taken=false;
    for(const b of buttons)b.h=.48;
    lift.h=stair.h=0;Object.assign(battery,point(-8,-7));
  }
  clear();
  park.clear=clear;
  park.ready=()=>park.powered&&park.pressed[1];
  park.aboard=p=>Math.abs(p.x-lift.x)<=1.96&&Math.abs(p.z-lift.z)<=1.66&&Math.abs(p.y-lift.h)<.012&&p.vy===0;
  park.spin=p=>{
    if(park.ready()&&park.aboard(p)&&lift.h===2.5&&!park.ascent&&!park.lowering){
      park.ascent=.001;p.vx=p.vz=0;sound('boost');return;
    }
    if(p.y>1.75||park.carrying||park.ride||park.launch)return;
    if(!park.connected&&near(p,power)<2.35&&!power.reject){
      power.reject=.46;park.missing=2;sound('rail');
    }
    if(park.connected&&!park.powered&&near(p,power)<2.35){
      park.powered=true;sound('boost');
    }
    if(park.across&&!park.opened&&p.z<fence&&near(p,gate)<2.35){
      park.opened=true;sound('heart');
    }
  };
  park.reset=(p,active)=>{
    park.active=active;park.transfer=null;park.queuePlug=false;
    resetLift();park.ride=park.launch=park.notice=0;
    if(park.carrying==='battery')Object.assign(battery,point(-8,-7));
    if(!park.connected)park.rope=[];
    park.carrying=null;
    if(active)Object.assign(p,point(0,2));
    park.across=false;
  };
  park.press=(p)=>{
    buttons.forEach((b,i)=>{
      if(near(p,b)<1.41&&!park.pressed[i]&&Math.abs(p.y-b.h)<.01){
        park.pressed[i]=true;sound('boost');
      }
    });
  };
  attachSupply(park);
  // Arc length on the deck, with a rounded crest, half circle and launch lip.
  const straight=29,turn=3.6*Math.PI,length=straight*2+turn;
  park.gapStart=.70;park.gapEnd=.82;
  park.path=u=>{
    const s=u*length;
    if(s<straight){
      const t=s/straight;
      return {...point(10.6,-50+s,height-(height-3.2)*t*t*(3-2*t)),face:0,bank:0};
    }
    if(s<straight+turn){
      const a=(s-straight)/3.6;
      return {...point(7+3.6*Math.cos(a),-21+3.6*Math.sin(a),3.2),face:-a,bank:Math.sin(a)};
    }
    const t=(s-straight-turn)/straight;
    return {...point(3.4,-21-straight*t,3.2-2.2*t+2.55*Math.max(0,(t-.74)/.26)**3),face:-Math.PI,bank:0};
  };
  if(customPath)park.path=customPath;
  park.track=Array.from({length:201},(_,i)=>park.path(i/200));
  function lane(u,offset,up){
    const {x,y,z,face,bank}=park.path(u);
    return {x:x-offset*Math.cos(face),y:y+up-offset*.26*bank,z:z+offset*Math.sin(face),face};
  }
  park.coins=[];
  for(const [start,side] of [[.08,-1],[.27,1],[.51,-1],[.9,1]]){
    for(let i=0;i<3;i++){
      const u=start+i*.029;
      park.coins.push({...lane(u,side*1.17,.86),u,side});
    }
  }
  park.coins.push({...lane(.76,0,3.06),u:.76,high:true});
  park.jumpGap=()=>{
    if(park.ride<(customPath?.64:.585)||park.ride>=.77||park.hop)return;
    // Buffer an early press up to the lip, keeping the apex over the token.
    if(customPath&&park.ride<.686){park.queuedHop=true;return}
    park.hop=.001;sound('jump');
  };
  function rideStep(p,dt,steer){
    const u=Math.min(1,park.ride);
    const gap=u>=park.gapStart&&u<=park.gapEnd;
    if(u<.6)park.queuedHop=false;
    if(park.queuedHop&&u>=.686){park.queuedHop=false;park.jumpGap()}
    if(park.hop){
      park.hop=Math.min(1,park.hop+dt/(customPath?.86:.73));
      if(park.hop===1)park.hop=0;
    }
    const rise=9.8*park.hop*(1-park.hop);
    const rail=gap&&!park.hop;
    if(rail&&!park.onRail)sound('rail');
    park.onRail=rail;
    const centering=Math.min(1,Math.max(0,Math.abs(u-.76)-.06)*17);
    park.lean+=(steer*centering-park.lean)*(1-Math.exp(-12*dt));
    Object.assign(p,lane(u,park.lean*1.16,rise));
    for(const coin of park.coins){
      if(!coin.taken&&Math.abs(coin.u-u)<.014&&
        (coin.high?rise>1.48:coin.side*park.lean>.45)){
        coin.taken=true;coin.flash=.27;park.count++;sound('coin');
      }
    }
    park.ride+=dt*(customPath?.052+.06*Math.min(1,u/.38):.086+.121*Math.min(1,u/.38));
    if(u===1){
      park.ride=park.lean=park.hop=0;park.launch=1;p.face=Math.PI;
      p.vx=0;p.vz=-10.6;return 'launch';
    }
    return 'slide';
  }
  park.rideStep=rideStep;
  park.advance=(p,dt,steer=0)=>{
    for(const c of park.coins)if(c.flash)c.flash=Math.max(0,c.flash-dt);
    park.updateSupply(p,dt);
    power.reject=Math.max(0,(power.reject||0)-dt);park.missing=Math.max(0,(park.missing||0)-dt);
    park.notice=Math.max(0,park.notice-dt);
    for(let i=0;i<2;i++)if(park.pressed[i])park.progress[i]=Math.min(1,park.progress[i]+dt*.92);
    if(park.progress[0]===1)park.winch=Math.min(1,park.winch+dt*1.5);
    const dockHeight=2.5*park.progress[1];
    stair.h=dockHeight/2;
    buttons.forEach((b,i)=>{b.h=.48-.28*Math.min(1,park.progress[i]*8)});
    const aboard=park.aboard(p);
    if(park.ascent){
      park.ascent=Math.min(1,park.ascent+dt/1.28);
      const t=park.ascent;
      lift.h=2.5+(height-2.5)*t*t*(2.55-1.55*t);
      if(aboard)p.y=lift.h;
      if(t===1){
        lift.h=height;park.ascent=park.away=0;
        if(aboard)return 'brake';
      }
    }else if(lift.h===height||park.lowering){
      park.away=aboard?0:park.away+dt;
      if(park.away>2)park.lowering=true;
      if(park.lowering){
        lift.h=Math.max(dockHeight,lift.h-dt*9);
        if(aboard)p.y=lift.h;
        if(lift.h===dockHeight)park.lowering=false;
      }
    }else lift.h=dockHeight;
    if(park.ride)return rideStep(p,dt,steer);
  };
  const bases=[bank,outlet,{x:59,z:-7},gate,power];
  park.constrain=(p,oldZ,dt)=>{
    if(park.launch)return;
    p.x=Math.max(54.5,Math.min(85.5,p.x));p.z=Math.max(-73.5,Math.min(5.5,p.z));
    if(!park.opened||Math.abs(p.x-gateX)>1.58){
      if(oldZ>fence)p.z=Math.max(fence+.53,p.z);
      else p.z=Math.min(fence-.53,p.z);
    }
    for(const b of posts){
      const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz);
      if(d<b.r+.34&&d>0){p.x=b.x+dx*(b.r+.34)/d;p.z=b.z+dz*(b.r+.34)/d}
    }
    // Give each machine a solid base. The delivery radius extends past it.
    for(const b of bases){
      const dx=p.x-b.x,dz=p.z-b.z,dist=Math.hypot(dx,dz);
      const rocker=b===gate||b===power;
      const radius=rocker?.97:1.06;
      if(dist<radius&&dist>.00001&&p.y<(rocker?2.42:1.25)){
        p.x=b.x+dx*radius/dist;p.z=b.z+dz*radius/dist;
      }
    }
    // Keep the service aisle alongside the tower open.
    if(p.z< -15.3&&p.z> -49.8){
      let closest,dist=2;
      for(const b of park.track){
        const r=near(p,b);
        if(r<dist){dist=r;closest=b}
      }
      if(closest&&p.y<closest.y+1.2&&dist>.001&&!(p.y>=height-.3&&p.z< -45)){
        p.x=closest.x+2*(p.x-closest.x)/dist;
        p.z=closest.z+2*(p.z-closest.z)/dist;
      }
    }
    park.limitCable(p,dt);
    if(!park.carrying&&park.ready()&&Math.abs(p.x-mouth.x)<1.83&&p.z> -49.96&&p.z< -45.5&&
       p.y>=height-.3&&p.y<=height+.35&&p.vy<0){
      park.ride=.001;park.hop=park.lean=0;sound('skim');return true;
    }
  };
  if(customPath)return park; // The legacy map supplies its own actions and compass.
  // The practice scene reads slot 1 for its world arrow. It needs no copy.
  park.objective=p=>{
    if(park.missing)return [null,outlet];
    if(park.ascent||park.ride||park.launch||park.opened)return [null,null];
    if(park.across)return [null,gate];
    if(!park.pressed[0])return [null,buttons[0]];
    if(park.progress[0]<1)return [null,battery];
    if(park.transfer)return [null,null];
    if(!park.installed)return [null,park.carrying?bank:battery];
    if(!park.connected){
      const plug=park.plugAt();
      return [null,park.ownsPlug()?outlet:plug&&!plug.rest?plug:bank];
    }
    if(!park.powered)return [null,power];
    if(!park.pressed[1])return [null,buttons[1]];
    if(p.y>height-1)return [null,mouth];
    if(park.lowering||lift.h>=height)return [null,stair];
    return [null,park.aboard(p)?null:near(p,stair)>2.1?stair:entrance];
  };
  park.interaction=p=>{
    if(park.missing||park.ascent||park.ride||park.launch||park.opened||park.transfer)return null;
    if(park.across)return p.z<fence&&!park.carrying&&p.y<=1.75?spinOffer(p,gate,'Return gate'):null;
    if(!park.pressed[0]||park.progress[0]<1)return null;
    if(!park.installed)return park.batteryAction(p);
    if(!park.connected)return park.cableAction(p,'Plug in','Take cable',true);
    return !park.powered?spinOffer(p,power,'Slide switch'):null;
  };
  const repair={anchor:power},rideGoal={anchor:mouth},unlock={anchor:gate};
  park.majorObjective=()=>park.opened?null:park.across?unlock:park.powered?rideGoal:repair;
  return park;
}

// Shared cable geometry. The simulation and every supply view read the same numbers.
// Terminals are 1.54 wide by 1.32 deep boxes. A face yaw points out of a box
// (x=sin, z=cos, the same convention as Joelbot's facing).
// half: box face; plate: front of the socket plate (the mating face); exitY: socket height
// above the cable floor; pins: half spacing; pin: pin length; body: plug length; lie: plug
// centre height lying on the floor; pick: reach to a lying plug; lift: line-up gap.
const CABLE={half:.66,plate:.73,exitY:.78,pins:.14,pin:.22,body:.47,lie:.24,pick:1.7,lift:.45};
function cablePorts(park){
  const {bank,outlet}=park,floor=park.cableFloor||0;
  const toward=(a,b)=>a===b||a.x===b.x&&a.z===b.z?0:Math.atan2(b.x-a.x,b.z-a.z);
  function face(b,yaw,depth){
    const nx=Math.sin(yaw),nz=Math.cos(yaw),y=floor+CABLE.exitY;
    // Out along the face normal, then sideways (+lx, +lz is the box's local +x).
    const at=(k,side=0)=>({x:b.x+nx*k+nz*side,y,z:b.z+nz*k-nx*side});
    return {yaw,nx,nz,lx:nz,lz:-nx,at,face:at(depth)};
  }
  const source=face(bank,park.bankYaw??toward(bank,outlet),CABLE.half+.02);
  const mate=face(outlet,park.outletYaw??toward(outlet,bank),CABLE.plate);
  // Seated: the plug body sits against the mating face with both pin tips in its openings.
  mate.seats=[-1,1].map(s=>mate.at(CABLE.plate-CABLE.pin,s*CABLE.pins));
  mate.body=mate.at(CABLE.plate+CABLE.body/2);
  mate.tail=mate.at(CABLE.plate+CABLE.body);
  // Lined up one lift away from the openings, before the push.
  mate.ready=mate.at(CABLE.plate+CABLE.body/2+CABLE.lift);
  // Where Joelbot stands to plug in: square to the face, one reach out.
  mate.stand=mate.at(CABLE.half+1.02);
  return {source,mate,exit:source.face,dims:CABLE};
}

// Shared by the repair practice area and the park entrance.
function attachSupply(park){
  const {bank,battery,outlet,cableLength}=park;
  const posts=park.cablePosts||park.posts;
  const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Ground height the cable lies on; 0 everywhere except raised greybox maps.
  const floor=park.cableFloor||0;
  // Raised ground a lead can lie on. Flat at the cable floor unless a map says otherwise.
  const ground=park.cableGround||null;
  const ports=park.ports=cablePorts(park),{source,mate}=ports;
  const reelCentre={x:bank.x,y:floor+.82,z:bank.z};
  // Non-enumerable, so saves, logs and JSON dumps never walk back into the supply.
  Object.defineProperty(park,'self',{value:park,configurable:true});
  const owned=t=>Object.defineProperty(t,'owner',{value:park,enumerable:false});
  // Which hands own this plug. Greybox supplies share Joelbot's hands.
  if(!Object.hasOwn(park,'ownsPlug'))park.ownsPlug=()=>park.carrying==='plug';
  // Somewhere a plug can lie and Joelbot can reach it again: the cable's own dry floor.
  if(!Object.hasOwn(park,'cableDry'))park.cableDry=q=>!park.waterAt?.({x:q.x,y:floor,z:q.z});
  // The resting plug lies on the floor just out from the source face, like the staff nook's.
  const restAt=park.restAt?{y:floor,...park.restAt}:
    (()=>{const q=source.at(CABLE.half+1.55,.55);return {x:q.x,y:floor,z:q.z,yaw:source.yaw+Math.PI+.55}})();
  restAt.rest=true;
  // v0.374 wrapping. Explicit rounded blockers {x,z,r} (substantial pillars only; legacy posts
  // above keep their old behaviour). The route from the reel keeps ordered contacts, each with
  // the angle the cable turns round its blocker, so a genuine loop keeps its length until the
  // tail retraces it. A contact starts only when the free leg cuts well into a blocker, and
  // ends only once the cable has swung clearly back past the tangent.
  const blockers=park.cableBlockers||[];
  const WRAP={release:.1,reach:1.3,reelSpeed:15,bank:2.75};
  const enterDepth=b=>b.enter??Math.max(.14,.22*b.r);
  const TAU=Math.PI*2,mod=a=>(a%TAU+TAU)%TAU,signed=a=>mod(a+Math.PI)-Math.PI;
  park.wraps=[];
  let wrapRope=null;
  // Tangent between two circles given signed radii (dir*r; 0 for a point). The cable leaves `a`
  // and meets `b` with each centre on its turning side. Returns the two touch points.
  function tangent(a,sa,b,sb){
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<1e-6)return null;
    const ux=dx/d,uz=dz/d,k=(sb-sa)/d;
    if(Math.abs(k)>=1)return null;
    const m=Math.sqrt(1-k*k),nx=k*ux-m*uz,nz=k*uz+m*ux;
    return [{x:a.x-sa*nx,z:a.z-sa*nz},{x:b.x-sb*nx,z:b.z-sb*nz}];
  }
  // A point Joelbot or the plug can be at, kept just outside every blocker for routing.
  function outside(q){
    for(const b of blockers){
      const dx=q.x-b.x,dz=q.z-b.z,d=Math.hypot(dx,dz);
      if(d<b.r+.02){const s=(b.r+.02)/(d||1);return {x:b.x+(d?dx:b.r)*s,z:b.z+(d?dz:0)*s}}
    }
    return q;
  }
  // The taut legs from the reel through each contact to `end`.
  function route(end){
    const e=outside(end);
    const pts=[{x:reelCentre.x,z:reelCentre.z,s:0},...park.wraps.map(w=>({x:w.b.x,z:w.b.z,s:w.dir*w.b.r})),{x:e.x,z:e.z,s:0}];
    const legs=[];
    for(let i=0;i<pts.length-1;i++){
      const t=tangent(pts[i],pts[i].s,pts[i+1],pts[i+1].s);
      if(!t)return null;
      legs.push(t);
    }
    return legs;
  }
  const arc=(w,into,out)=>mod(w.dir*(Math.atan2(out.z-w.b.z,out.x-w.b.x)-Math.atan2(into.z-w.b.z,into.x-w.b.x)));
  function updateWraps(end){
    if(!blockers.length)return null;
    if(wrapRope!==park.rope){park.wraps=[];wrapRope=park.rope}
    for(let guard=0;guard<8;guard++){
      const legs=route(end);
      if(!legs)return null;
      // Track each turn continuously, so more than a full loop is remembered.
      park.wraps.forEach((w,j)=>{
        const r=arc(w,legs[j][1],legs[j+1][0]);
        w.turn=w.fresh?signed(r):w.turn+signed(r-mod(w.turn));w.fresh=false;
      });
      const top=park.wraps.at(-1);
      if(top&&top.turn< -(top.b.release??WRAP.release)){park.wraps.pop();continue}
      const from=legs.at(-1)[0],e=outside(end),dx=e.x-from.x,dz=e.z-from.z,l2=dx*dx+dz*dz;
      let hit=null,first=1;
      if(l2>1e-6)for(const b of blockers){
        if(b===top?.b)continue;
        const t=((b.x-from.x)*dx+(b.z-from.z)*dz)/l2;
        if(t<=0||t>=first)continue;
        const depth=b.r-Math.hypot(from.x+dx*t-b.x,from.z+dz*t-b.z);
        if(depth>enterDepth(b)){first=t;hit={b,dir:dx*(b.z-from.z)-dz*(b.x-from.x)>0?1:-1}}
      }
      if(!hit)return legs;
      park.wraps.push({...hit,turn:0,fresh:true});
    }
    return route(end);
  }
  // Length of the route up to where it leaves the last contact.
  function wrapUsed(legs){
    let used=0;
    park.wraps.forEach((w,j)=>{used+=Math.hypot(legs[j][1].x-legs[j][0].x,legs[j][1].z-legs[j][0].z)+w.b.r*Math.max(0,w.turn)});
    return used;
  }
  // Upstream of the last contact the cable lies on its route: positions for those nodes by length.
  function wrapPins(legs,link){
    if(!park.wraps.length)return [];
    const path=[{x:reelCentre.x,z:reelCentre.z}];
    park.wraps.forEach((w,j)=>{
      const a=legs[j][1],r=w.b.r+.09,a0=Math.atan2(a.z-w.b.z,a.x-w.b.x),turn=Math.max(0,w.turn),n=Math.max(1,Math.ceil(turn/.25));
      for(let k=0;k<=n;k++){const t=a0+w.dir*turn*k/n;path.push({x:w.b.x+r*Math.cos(t),z:w.b.z+r*Math.sin(t)})}
    });
    const pins=[];
    let j=0,at=0;
    for(let i=1;;i++){
      const s=i*link;
      while(j<path.length-1&&at+near(path[j],path[j+1])<s){at+=near(path[j],path[j+1]);j++}
      if(j>=path.length-1)break;
      const a=path[j],b=path[j+1],f=(s-at)/(near(a,b)||1);
      pins.push({x:a.x+(b.x-a.x)*f,y:floor+.075+(reelCentre.y-floor-.075)*(1-smooth(s/(cableLength*.14))),z:a.z+(b.z-a.z)*f});
    }
    return pins;
  }
  // Walk the plug's end back along `nodes` from its tail to index k (then `to`), so contacts
  // the tail passes back over unwind and earlier ones stay.
  function retrace(nodes,k,to){
    if(!blockers.length||!park.wraps.length)return;
    const steps=[];
    for(let i=nodes.length-1;i>=k;i--)steps.push(nodes[i]);
    if(to)steps.push(to);
    for(let i=1;i<steps.length;i++){
      const a=steps[i-1],b=steps[i],n=Math.ceil(near(a,b)/.2);
      for(let m=1;m<=n;m++)updateWraps({x:a.x+(b.x-a.x)*m/n,z:a.z+(b.z-a.z)*m/n});
    }
  }
  const tailOf=(end,lift=CABLE.lie)=>({x:end.x+Math.sin(end.yaw)*CABLE.body/2,y:end.y+lift,z:end.z+Math.cos(end.yaw)*CABLE.body/2});
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  // A relaxed S on the floor from the source exit to a plug lying at `end`.
  function lay(end){
    const e=source.face,t=tailOf(end,.075),ty=Math.sin(end.yaw),tz=Math.cos(end.yaw);
    const span=Math.hypot(t.x-e.x,t.z-e.z),k=Math.min(1.5,span*.55);
    const c1={x:e.x+source.nx*k,z:e.z+source.nz*k},c2={x:t.x+ty*k,z:t.z+tz*k};
    const sx=(t.z-e.z)/(span||1),sz=-(t.x-e.x)/(span||1);
    const rope=Array.from({length:41},(_,i)=>{
      const u=i/40,v=1-u,wave=.2*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);
      const x=v*v*v*e.x+3*v*v*u*c1.x+3*v*u*u*c2.x+u*u*u*t.x+sx*wave;
      const z=v*v*v*e.z+3*v*v*u*c1.z+3*v*u*u*c2.z+u*u*u*t.z+sz*wave;
      const y=floor+.075+(e.y-floor-.075)*(1-smooth(u/.14));
      return {x,y,z,px:x,py:y,pz:z};
    });
    // The solver's anchor (never drawn; the view starts at the exit face).
    Object.assign(rope[0],{...reelCentre,px:reelCentre.x,py:reelCentre.y,pz:reelCentre.z});
    return rope;
  }
  park.restRope=lay(restAt);
  // The one ground endpoint. Rendering, pickup and prompts all read it.
  // null while held, seating, seated, or before the battery is installed.
  park.plugAt=()=>{
    if(park.noCable||!park.installed||park.connected||park.ownsPlug())return null;
    return park.rope.length&&park.loose?park.loose:restAt;
  };
  // v0.374: the nearest reachable point along a dropped lead (not its end, not at the reel).
  // The rope must lie on this floor within reach, in clear line from Joelbot (no blocker, and
  // nothing the map's cableReach rejects, so no grabbing through walls).
  function handoff(p){
    const end=park.plugAt();
    if(!end||end.rest||park.rope.length<3||Math.abs(p.y-(ground?ground(p.x,p.z):floor))>=.65||near(p,end)<CABLE.pick||near(p,bank)<WRAP.bank)return null;
    const nodes=park.rope,last=nodes.length-1,at=[0];
    for(let i=1;i<=last;i++)at.push(at[i-1]+near(nodes[i-1],nodes[i]));
    const found=[];
    for(let i=1;i<last;i++){
      const a=nodes[i],b=nodes[i+1];
      if(Math.max(a.y,b.y)>floor+.5)continue;
      const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;
      const t=l2>1e-9?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l2)):0;
      const q={x:a.x+dx*t,y:floor+.075,z:a.z+dz*t},r=near(p,q),s=at[i]+t*(at[i+1]-at[i]);
      if(r<WRAP.reach&&at[last]-s>.35)found.push({i,t,q,r,s,at});
    }
    found.sort((a,b)=>a.r-b.r);
    const clear=q=>blockers.every(b=>{
      const dx=q.x-p.x,dz=q.z-p.z,l2=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((b.x-p.x)*dx+(b.z-p.z)*dz)/l2));
      return Math.hypot(p.x+dx*t-b.x,p.z+dz*t-b.z)>b.r;
    })&&park.cableReach?.(p,q)!==false;
    return found.find(h=>clear(h.q))||null;
  }
  park.canTake=p=>{
    const end=park.plugAt();
    if(!end||Math.abs(p.y-(ground?ground(p.x,p.z):floor))>=.65)return false;
    return near(p,end)<CABLE.pick||near(p,bank)<WRAP.bank||!!handoff(p);
  };
  // Ranking between several leads (Filter Works): an end or a reel always beats a point
  // partway along another lead, so a crossing lead never steals the pickup.
  park.grabGap=p=>{
    const end=park.plugAt();
    if(!end)return Infinity;
    const r=near(p,end);
    if(r<CABLE.pick||end.rest||near(p,bank)<WRAP.bank)return r;
    const h=handoff(p);
    return h?100+h.r:r;
  };
  // Interaction availability is determined by geometry, never by a caption.
  const use=(anchor,label)=>({action:'use',anchor,label,ready:true});
  park.batteryAction=p=>{
    const low=Math.abs(p.y-floor)<.65;
    if(park.carrying==='battery')return low&&near(p,bank)<2.6?use(bank,'Install battery'):null;
    return !park.carrying&&near(p,battery)<1.96&&(park.land?Math.abs(p.y-battery.y)<.55:low)?use(battery,'Pick up battery'):null;
  };
  park.cableAction=(p,connect='Plug in the cable',takeLabel='Take the cable',allowDrop=false)=>{
    if(park.ownsPlug()){
      if(Math.abs(p.y-floor)<.65&&near(p,outlet)<1.85)return park.reaches?use(outlet,connect):null;
      return allowDrop&&!park.taut?use(null,'Set it down'):null;
    }
    if(!park.canTake(p))return null;
    const end=park.plugAt();
    if(end.rest)return use(bank,takeLabel);
    if(near(p,end)<CABLE.pick&&Math.abs(p.y-end.y)<.65)return use(end,'Pick up the cable');
    return handoff(p)?use(end,'Reel in the cable'):null;
  };
  // The solver's fixed node stays at the reel's centre, exactly as before, so how the
  // cable wraps posts, its reach and its range are unchanged. The view draws it leaving
  // through the source's exit face.
  function coil(p){
    park.slack=cableLength;park.taut=false;park.loose=null;
    const e=reelCentre;
    park.rope=Array.from({length:41},(_,i)=>{
      const u=i/40,x=e.x+(p.x-e.x)*u,y=floor+.82,z=e.z+(p.z-e.z)*u;
      return {x,y,z,px:x,py:y,pz:z};
    });
  }
  // Resample the laid route from the source to where it first reaches `to` (else its
  // nearest node), then on to `to`. Anything beyond, out over water or up a ledge, is wound in.
  function retract(to){
    const nodes=park.rope;
    let k=nodes.findIndex(n=>near(n,to)<.6);
    if(k<0){let best=Infinity;nodes.forEach((n,i)=>{const r=near(n,to);if(r<best){best=r;k=i}})}
    retrace(nodes,Math.max(1,k),to);
    const line=[...nodes.slice(0,Math.max(1,k)),{x:to.x,y:floor+.075,z:to.z}];
    resample(line);
    // Resampling replaced the array. Retain its old nodes only for the
    // released plug's visual recovery, never for collision or pickup.
    return {nodes,cut:Math.max(0,k-1)};
  }
  // Lay 41 nodes evenly along `line` as the new rope. Contacts carry over (see retrace).
  function resample(line){
    const keep=wrapRope===park.rope;
    const at=[0];
    for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i].x-line[i-1].x,line[i].y-line[i-1].y,line[i].z-line[i-1].z));
    const total=at.at(-1)||1;
    let j=0;
    park.rope=Array.from({length:41},(_,i)=>{
      const s=total*i/40;
      while(j<line.length-2&&at[j+1]<s)j++;
      const a=line[j],b=line[j+1]||a,f=Math.max(0,Math.min(1,(s-at[j])/((at[j+1]-at[j])||1)));
      const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f;
      return {x,y,z,px:x,py:y,pz:z};
    });
    if(keep)wrapRope=park.rope;
  }
  // Let go of a held plug. On dry cable floor it stays where it is dropped, keeping the
  // laid route. Over water or off the cable floor it pulls back only as far as the last
  // dry floor Joelbot stood on with it, which is always reachable again.
  function dropPlug(p,wet){
    const forward={x:p.x+.42*Math.sin(p.face),z:p.z+.42*Math.cos(p.face)};
    // The same height band pickup uses: within .65 of the cable floor counts as on it.
    const dry=!wet&&Math.abs(p.y-(ground?ground(p.x,p.z):floor))<.65&&park.cableDry(p);
    const free=forward===outside(forward)&&blockers.every(b=>near(forward,b)>b.r+.2);
    let end;
    if(dry)end={...(park.cableDry(forward)&&free?forward:{x:p.x,z:p.z}),yaw:p.face+Math.PI};
    else{
      const to=park.lastDry||{x:restAt.x,z:restAt.z};
      const path=park.rope.length&&retract(to);
      const back=park.rope[Math.max(0,park.rope.length-6)]||source.face;
      end={x:to.x,z:to.z,yaw:Math.atan2(back.x-to.x,back.z-to.z)};
      if(path)Object.defineProperty(end,'returnPath',{value:path});
    }
    end.y=ground?ground(end.x,end.z):floor;
    if(!park.rope.length)coil(end);
    park.loose=end;park.carrying=null;
    // Lay it down: no swing carried over, then let the links fall onto the floor.
    for(const n of park.rope){n.px=n.x;n.pz=n.z}
    for(let i=0;i<60;i++)solveCable(tailOf(end),1/120);
    Object.assign(end,{x:park.rope.at(-1).x-Math.sin(end.yaw)*CABLE.body/2,z:park.rope.at(-1).z-Math.cos(end.yaw)*CABLE.body/2});
    if(ground)end.y=ground(end.x,end.z);
    park.taut=false;
    return end;
  }
  park.dropCable=(p,wet)=>park.ownsPlug()?dropPlug(p,wet):null;
  // Verlet integration. The reel pays out slack, with unilateral length
  // constraints, floor friction, and collision against each pump housing.
  function solveCable(end,dt){
    const nodes=park.rope,last=nodes.length-1,link=cableLength/last;
    if(last<1)return;
    const tip=nodes[last];
    // Pond terrain is fixed throughout this call. Reuse a height only
    // for the identical horizontal point, even when pins reset a link.
    const samples=ground?new Float64Array(last*3):null;
    // Contacts first, from where the end is now; the nodes they cover are laid on the route.
    const legs=updateWraps(end);
    const pins=legs?wrapPins(legs,link).slice(0,last-1):[];
    const pin=()=>pins.forEach((q,i)=>{const n=nodes[i+1];n.x=n.px=q.x;n.z=n.pz=q.z;n.y=n.py=q.y});
    for(let i=1;i<last;i++){
      const n=nodes[i],h=ground?ground(n.x,n.z):floor,damp=n.y<h+.11?.85:.987;
      if(samples){samples[3*i]=n.x;samples[3*i+1]=n.z;samples[3*i+2]=h}
      const {x,y,z}=n;
      n.x+=(x-n.px)*damp;n.z+=(z-n.pz)*damp;n.y+=(y-n.py)*.975-18*dt*dt;
      n.px=x;n.py=y;n.pz=z;
    }
    Object.assign(tip,{x:end.x,y:end.y,z:end.z});
    pin();
    // Each internal node is independent between the length sweep and pin(). Keep
    // the same obstacle order, but read each circle once per sweep.
    const obstacles=!posts.length?blockers:!blockers.length?posts:posts.concat(blockers);
    for(let k=0;k<20;k++){
      for(let j=0;j<last;j++){
        const i=k%2?last-1-j:j,a=nodes[i],b=nodes[i+1];
        const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
        const length=Math.sqrt(x*x+y*y+z*z);
        if(length<=link)continue;
        const scale=(1-link/length)*(i===0||i===last-1?1:.5);
        if(i){a.x+=x*scale;a.y+=y*scale;a.z+=z*scale}
        if(i<last-1){b.x-=x*scale;b.y-=y*scale;b.z-=z*scale}
      }
      for(let i=1;i<last;i++){
        const n=nodes[i];
        if(ground){
          const at=3*i;
          if(!Object.is(samples[at],n.x)||!Object.is(samples[at+1],n.z)){
            samples[at]=n.x;samples[at+1]=n.z;samples[at+2]=ground(n.x,n.z);
          }
          const h=samples[at+2];
          // A link swinging into a sheer side stops there. Only a link from above lands on top.
          if(h-n.y>.45&&ground(n.px,n.pz)<h-.45){n.x=n.px;n.z=n.pz;n.y=Math.max(floor+.075,n.y)}
          else n.y=Math.max(h+.075,n.y);
        }else n.y=Math.max(floor+.075,n.y);
      }
      for(let j=0;j<obstacles.length;j++){
        const b=obstacles[j],bx=b.x,bz=b.z,r=b.r+.09,r2=r**2;
        for(let i=1;i<last;i++){
          const n=nodes[i],dx=n.x-bx,dz=n.z-bz,d2=dx*dx+dz*dz;
          if(d2<r2){
            const s=r/Math.sqrt(d2||.0001);
            n.x=bx+dx*s;n.z=bz+dz*s;
          }
        }
      }
      pin();
    }
    // Measure the route at contact points rather than charging for loose
    // coils on the ground. Keep bends in the order the cable wraps them.
    // Measured from the reel's centre as before, so reach and range are unchanged.
    let prev=reelCentre,used=0;
    if(legs){
      // Explicit blockers: the taut route through the ordered contacts, arcs included.
      used=wrapUsed(legs);
      const o=legs[park.wraps.length][0];prev={x:o.x,y:reelCentre.y,z:o.z};
    }else if(posts.length)for(let i=1;i<last;i++){
      const n=nodes[i];
      if(posts.some(b=>near(n,b)<b.r+.14)){
        used+=near(prev,n);prev=n;
      }
    }
    const tail=Math.hypot(end.x-prev.x,end.z-prev.z,end.y-floor-.82);
    park.reaches=used+near(prev,outlet)<=cableLength+.025;
    park.slack=cableLength-used-tail;
    park.taut=park.slack<.16;
    if(!park.connected&&park.slack<0){
      const scale=Math.max(0,1+park.slack/Math.max(.001,tail));
      end.x=prev.x+(end.x-prev.x)*scale;end.z=prev.z+(end.z-prev.z)*scale;
      tip.x=end.x;tip.z=end.z;
    }
  }
  function transfer(p,kind,target){
    const dx=target.x-p.x,dz=target.z-p.z;
    if(Math.hypot(dx,dz)>.05)p.face=Math.atan2(dx,dz);
    const reach=kind==='place'?1.08:.65;
    const distance=Math.max(0,Math.hypot(dx,dz)-reach);
    park.transfer=owned({kind,u:0,duration:kind==='place'?.42:.34,approach:distance});
  }
  // Plugging in: walk square to the socket, lift the plug level with the openings, push
  // the pins home. Power, messages and saves wait for the seat (park.onSeat).
  function insert(p){
    const dx=mate.stand.x-p.x,dz=mate.stand.z-p.z,r=Math.hypot(dx,dz);
    if(r>.05)p.face=Math.atan2(dx,dz);
    park.transfer=owned({kind:'insert',u:0,duration:.56,approach:r,stand:mate.stand});
  }
  function take(p){
    const end=park.plugAt();
    // Partway along a dropped lead (away from its end and the reel): reel the plug back to here.
    const h=handoff(p);
    if(h){startReel(p,h);return}
    // Away from a dropped plug, E at the reel winds the cable in and hands over a fresh end.
    if(!park.rope.length||!end||end.rest||near(p,end)>=CABLE.pick)coil(p);
    park.loose=null;park.carrying='plug';park.lastDry=park.cableDry(p)?{x:p.x,z:p.z}:{x:restAt.x,z:restAt.z};
    sound('cableGrip');
  }
  // The quick reel: the plug runs back along the lead's own path (the laid nodes) to the
  // handoff point, unwinding only the contacts it passes back over. An arm-only crank plays
  // meanwhile (transfer kind 'reel': no movement, jump or spin, and no combat state).
  function startReel(p,h){
    const path=park.rope.map(n=>({x:n.x,y:n.y,z:n.z})),from=h.at.at(-1),to=h.s,length=from-to;
    const dx=h.q.x-p.x,dz=h.q.z-p.z;
    if(Math.hypot(dx,dz)>.05)p.face=Math.atan2(dx,dz);
    else {
      // Directly astride the strand: turn toward the trailing end instead
      // of keeping an unrelated heading through the player's body.
      const next=path[Math.min(path.length-1,h.i+2)];
      if(Math.hypot(next.x-h.q.x,next.z-h.q.z)>.05)p.face=Math.atan2(next.x-h.q.x,next.z-h.q.z);
    }
    const haul=Math.max(.36,Math.min(1.05,.16+length/WRAP.reelSpeed)),duration=haul+.32;
    park.transfer=owned({kind:'reel',u:0,duration,approach:0,turns:Math.max(1.5,Math.min(5,haul*4.6)),
      liftAt:.32/duration,grabPoint:h.q,arc:from,path,at:h.at,from,to,stand:{x:p.x,y:p.y,z:p.z}});
    sound('reel');
  }
  // Lay the rope along the snapshot path up to arc length s; the plug lies at s facing back up it.
  function reelTo(tr,s){
    const {path,at}=tr;
    let j=0;
    while(j<path.length-2&&at[j+1]<s)j++;
    const a=path[j],b=path[j+1],f=Math.max(0,Math.min(1,(s-at[j])/((at[j+1]-at[j])||1)));
    const q={x:a.x+(b.x-a.x)*f,y:floor+.075,z:a.z+(b.z-a.z)*f};
    // Retrace from where the plug was to here, in short steps.
    const was=tr.last||path.at(-1),n=Math.ceil(near(was,q)/.2);
    if(blockers.length&&park.wraps.length)for(let m=1;m<=n;m++)updateWraps({x:was.x+(q.x-was.x)*m/n,z:was.z+(q.z-was.z)*m/n});
    tr.last=q;
    const keep=wrapRope===park.rope;
    resample([...path.slice(0,j+1),q]);
    if(keep)wrapRope=park.rope;
    const back=near(a,q)>.05?a:path[Math.max(0,j-1)];
    const yaw=Math.atan2(back.x-q.x,back.z-q.z);
    park.loose={x:q.x-Math.sin(yaw)*CABLE.body/2,y:ground?ground(q.x,q.z):floor,z:q.z-Math.cos(yaw)*CABLE.body/2,yaw};
  }
  park.interact=p=>{
    if(park.ride||park.ascent||park.launch||park.wing?.ride)return;
    if(park.transfer){
      if(park.transfer.kind==='place')park.queuePlug=true;
      return;
    }
    const low=Math.abs(p.y-floor)<.65;
    if(park.carrying==='battery'){
      if(low&&near(p,bank)<2.6){transfer(p,'place',bank);park.installed=true}
      else {
        if(park.district)Object.assign(battery,park.district.drop(p));
        else {battery.x=p.x+.65*Math.sin(p.face);battery.z=p.z+.65*Math.cos(p.face)}
        transfer(p,'drop',battery);
      }
      park.carrying=null;return;
    }
    if(park.ownsPlug()){
      if(low&&near(p,outlet)<1.85){
        if(!park.reaches){
          park.notice=1.6;park.message='Cable snagged';return;
        }
        insert(p);return;
      }
      dropPlug(p);sound('rail');return;
    }
    if(!park.installed&&(park.land?Math.abs(p.y-battery.y)<.55:low&&park.progress[0]===1)&&near(p,battery)<1.96){
      park.carrying='battery';transfer(p,'grab',battery);
    }else if(!park.carrying&&park.canTake(p))take(p);
  };

  park.restoreCable=()=>{
    if(park.seatedLead){
      resample(park.seatedLead(ports));
      return;
    }
    coil(mate.tail);
    for(let i=0;i<24;i++)solveCable(mate.tail,1/120);
  };
  function seat(p){
    park.transfer=null;park.loose=null;park.carrying=null;park.connected=true;
    if(park.seatedLead)park.restoreCable();
    else for(let i=0;i<6;i++)solveCable(mate.tail,1/120);
    sound('plug');park.onSeat?.(p);
  }
  // Steps the one transfer in Joelbot's hands, whichever supply started it.
  park.stepTransfer=(p,dt)=>{
    const tr=park.transfer;
    if(tr.kind==='reel'){
      // Cancel safely if anything moved Joelbot (a knock, a rescue) or reset the lead: the
      // plug stays wherever it had reeled to, still a dropped lead that can be picked up.
      if(park.ownsPlug()||park.connected||park.rope.length<2||Math.abs(p.y-tr.stand.y)>.3||near(p,tr.stand)>.35){park.transfer=null;return}
      tr.u=Math.min(1,tr.u+dt/tr.duration);
      // Reach for the actual nearby section before winding the tail toward it.
      const haul=Math.max(0,(tr.u-tr.liftAt)/(1-tr.liftAt));
      if(haul>0){tr.arc=tr.from+(tr.to-tr.from)*smooth(haul);reelTo(tr,tr.arc)}
      if(tr.u===1){
        park.transfer=null;park.loose=null;park.carrying='plug';
        park.lastDry=park.cableDry(p)?{x:p.x,z:p.z}:{x:restAt.x,z:restAt.z};
        sound('cableGrip');
      }
      return;
    }
    if(tr.kind==='insert'){
      // Cancel cleanly if the plug left the hands or Joelbot was moved off the socket.
      if(!park.ownsPlug()||Math.abs(p.y-floor)>.65||near(p,outlet)>2.8){park.transfer=null;return}
      if(tr.approach>.001){
        const dx=tr.stand.x-p.x,dz=tr.stand.z-p.z,r=Math.hypot(dx,dz),step=Math.min(r,dt*6);
        if(r>.001){p.face=Math.atan2(dx,dz);p.x+=dx/r*step;p.z+=dz/r*step}
        tr.approach=r-step;
        if(tr.approach<=.001){tr.approach=0;p.face=mate.yaw+Math.PI}
        return;
      }
      p.face=mate.yaw+Math.PI;
      tr.u=Math.min(1,tr.u+dt/tr.duration);
      if(tr.u===1)seat(p);
      return;
    }
    if(tr.approach>0){
      const step=Math.min(tr.approach,dt*6);
      p.x+=step*Math.sin(p.face);p.z+=step*Math.cos(p.face);
      tr.approach-=step;
    }else tr.u=Math.min(1,tr.u+dt/tr.duration);
    if(tr.u===1){
      sound(tr.kind==='place'?'batterySeat':tr.kind==='grab'?'batteryGrip':'land');
      park.transfer=null;
      return true;
    }
  };
  park.updateSupply=(p,dt)=>{
    // Supplies that borrow Joelbot's hands leave the shared transfer to their host.
    if(park.transfer&&!park.sharedHands){
      const owner=park.transfer.owner||park;
      if(owner.stepTransfer(p,dt)&&park.queuePlug){park.queuePlug=false;park.interact(p)}
    }
    if(park.connected&&!park.stillCable)solveCable(mate.tail,dt);
  };
  park.limitCable=(p,dt)=>{
    if(park.ownsPlug()){
      const hand={x:p.x,y:p.y+.8,z:p.z};
      solveCable(hand,dt);
      p.x=hand.x;p.z=hand.z;
      // Remember the last dry cable floor Joelbot stood on: always reachable again.
      if(p.vy===0&&Math.abs(p.y-(ground?ground(p.x,p.z):floor))<.65&&park.cableDry(p))park.lastDry={x:p.x,z:p.z};
    }
  };
}
