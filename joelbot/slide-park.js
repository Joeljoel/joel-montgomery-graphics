'use strict';
// Coordinates are shared by the simulation, objective compass and scenery.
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
  park.objective=p=>{
    if(park.missing)return ['Connect the power cable first',outlet];
    if(park.ascent)return ['Thrust lift · Going up!',null];
    if(park.ride)return [park.ride>.56&&park.ride<park.gapEnd?
      'Jump for the high coin or ride the rail':'Lean left or right for coins',null];
    if(park.launch)return ['Ride the wave',null];
    if(park.opened)return ['Slide online · Gate unlocked',null];
    if(park.across)return ['Spin · Open the return gate',gate];
    if(!park.pressed[0])return ['Jump + Ctrl · Slam the red switch',buttons[0]];
    if(park.progress[0]<1)return ['Lowering battery…',battery];
    if(park.transfer)return [park.transfer.kind==='place'?'Installing · E to take cable':park.transfer.kind==='grab'?'Picking up…':'Setting down…',null];
    if(!park.installed)return park.carrying?[near(p,bank)<2.6?'E · Install battery':'Carry battery to bank · E to drop',bank]:['E · Pick up battery',battery];
    if(!park.connected)return park.carrying==='plug'?
      [park.notice?'Too short · Route behind the pumps':park.taut&&near(p,outlet)>=1.85?'Cable taut · E to reel in':(near(p,outlet)<1.85?'E · Plug in':'E · Reel in')+' · '+Math.max(0,park.slack).toFixed(1)+' m spare',outlet]:
      [near(p,bank)<2.75?'E · Take cable':'Return to power bank for cable',bank];
    if(!park.powered)return ['Spin · Switch on the slide',power];
    if(!park.pressed[1])return ['Jump + Ctrl · Slam the lift switch',buttons[1]];
    if(p.y>height-1)return ['Jump into the slide',mouth];
    if(park.lowering||lift.h>=height)return ['Lift returning',stair];
    if(park.aboard(p))return ['Spin to fire the thrusters',null];
    return near(p,stair)>2.1?['Follow the right aisle to the lift',stair]:['Jump onto the lift',entrance];
  };
  return park;
}

// Shared by the repair practice area and the park entrance.
function attachSupply(park){
  const {bank,battery,outlet,cableLength}=park;
  const posts=park.cablePosts||park.posts;
  const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Ground height the cable lies on; 0 everywhere except raised greybox maps.
  const floor=park.cableFloor||0;
  function coil(p){
    park.slack=cableLength;park.taut=false;
    park.rope=Array.from({length:41},(_,i)=>{
      const u=i/40,x=bank.x+(p.x-bank.x)*u,y=floor+.82,z=bank.z+(p.z-bank.z)*u;
      return {x,y,z,px:x,py:y,pz:z};
    });
  }
  // Verlet integration. The reel pays out slack, with unilateral length
  // constraints, floor friction, and collision against each pump housing.
  function solveCable(end,dt){
    const nodes=park.rope,last=nodes.length-1,link=cableLength/last;
    if(last<1)return;
    const tip=nodes[last];
    for(let i=1;i<last;i++){
      const n=nodes[i],damp=n.y<floor+.11?.85:.987;
      const {x,y,z}=n;
      n.x+=(x-n.px)*damp;n.z+=(z-n.pz)*damp;n.y+=(y-n.py)*.975-18*dt*dt;
      n.px=x;n.py=y;n.pz=z;
    }
    Object.assign(tip,{x:end.x,y:end.y,z:end.z});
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
        const n=nodes[i];n.y=Math.max(floor+.075,n.y);
        for(const b of posts){
          const dx=n.x-b.x,dz=n.z-b.z,d2=dx*dx+dz*dz;
          if(d2<(b.r+.09)**2){
            const s=(b.r+.09)/Math.sqrt(d2||.0001);
            n.x=b.x+dx*s;n.z=b.z+dz*s;
          }
        }
      }
    }
    // Measure the route at contact points rather than charging for loose
    // coils on the ground. Keep bends in the order the cable wraps them.
    let prev=nodes[0],used=0;
    for(let i=1;i<last;i++){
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
    park.transfer={kind,u:0,duration:kind==='place'?.42:.34,approach:distance};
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
    if(park.carrying==='plug'){
      if(near(p,outlet)<1.85){
        if(!park.reaches){
          park.notice=1.6;park.message='Cable snagged · Try a shorter route';return;
        }
        park.connected=true;sound('heart');
      }else{park.rope=[];sound('rail')}
      park.carrying=null;return;
    }
    if(!park.installed&&(park.land?Math.abs(p.y-battery.y)<.55:low&&park.progress[0]===1)&&near(p,battery)<1.96){
      park.carrying='battery';transfer(p,'grab',battery);
    }else if(low&&park.installed&&!park.connected&&near(p,bank)<2.75){
      park.carrying='plug';coil(p);sound('coin');
    }
  };

  park.restoreCable=()=>{
    coil(outlet);
    for(let i=0;i<24;i++)solveCable(outlet,1/120);
  };
  park.updateSupply=(p,dt)=>{
    if(park.transfer){
      const tr=park.transfer;
      if(tr.approach>0){
        const step=Math.min(tr.approach,dt*6);
        p.x+=step*Math.sin(p.face);p.z+=step*Math.cos(p.face);
        tr.approach-=step;
      }else tr.u=Math.min(1,tr.u+dt/tr.duration);
      if(tr.u===1){
        sound(tr.kind==='place'?'heart':tr.kind==='grab'?'coin':'land');
        park.transfer=null;
        if(park.queuePlug){park.queuePlug=false;park.interact(p)}
      }
    }
    if(park.connected)solveCable(outlet,dt);
  };
  park.limitCable=(p,dt)=>{
    if(park.carrying==='plug'){
      const hand={x:p.x,y:p.y+.8,z:p.z};
      solveCable(hand,dt);
      p.x=hand.x;p.z=hand.z;
    }
  };
}
