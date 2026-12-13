'use strict';
// The route uses one continuous height scale from the pump court to the summit.
function createLands(){
  const point=(x,z,y=0)=>({x:x-80,z,y});
  const block=(x,z,w,d,h,name)=>({...point(x,z),w,d,h,name,demo:true,noClimb:true,thickness:60});
  const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const smooth=t=>t*t*(3-2*t);
  const clamp=t=>Math.max(0,Math.min(1,t));
  const height=52;
  function center(u){
    if(u<.41){
      const t=u/.41;
      return point(12+4.6*Math.sin(4*Math.PI*t)*Math.sin(Math.PI*t)**2,-90+80*t,height-20*smooth(t));
    }
    if(u<.605){
      const a=Math.PI*(u-.41)/.195;
      return point(12*Math.cos(a),-10+12*Math.sin(a),32-3*smooth((u-.41)/.195));
    }
    const t=(u-.605)/.395;
    return point(-12+12*smooth(clamp((t-.55)/.4)),-10-99*t,29-3*t+3.5*clamp((t-.88)/.12)**3);
  }
  function path(u){
    const p=center(u),a=center(u-.0001),b=center(u+.0001);
    const face=Math.atan2(b.x-a.x,b.z-a.z);
    const cross=(b.x-p.x)*(p.z-a.z)-(b.z-p.z)*(p.x-a.x);
    return {...p,face,bank:Math.max(-1,Math.min(1,-cross*1800000))};
  }
  const d=createSlidePark(path);
  const start=block(0,-5,40,26,0,'Pump room');
  const lower=block(0,-15,6,6,0,'Power lift');
  const pump=block(0,-24,40,12,7,'Turbine deck');
  const floats=[0,1,2].map((i)=>block([-5,0,5][i],-33-i*6,5,4.6,2,'Float'));
  const channel=block(0,-39,40,18,1,'Reservoir');
  const relay=block(0,-56,40,16,12,'Relay court');
  const cars=Array.from({length:6},(_,i)=>({...block(0,-60.6,3.8,3.6,12,'Gondola'),car:i,thickness:.46}));
  // Dwell at each boarding stop, carrying a standing rider in both axes.
  function wheel(p,dt){
    const rider=p&&cars.find(b=>d.aboard(p,b));
    if(rider&&rider.h<16)d.boarded=rider;
    if(d.fuse)d.turn=(d.turn+dt/2.25)%6;
    d.angle=(Math.floor(d.turn)+smooth(clamp((d.turn%1-.31)/.69)))*Math.PI/3;
    for(const b of cars){
      const a=d.angle+b.car*Math.PI/3;
      const x=-80+6*Math.sin(a),h=18-6*Math.cos(a);
      if(b===rider){
        p.x+=x-b.x;p.y=h;
        // Transfer the charge at the high terminal on the ascending side.
        if(d.pressure&&!d.combined&&d.boarded===b&&h>=19&&x> -80){
          d.combined=true;sound('boost');
        }
      }else if(d.boarded===b)d.boarded=null;
      b.x=x;b.h=h;
    }
  }
  const terrace=block(0,-71,40,14,19,'Splash terrace');
  const steps=[block(-7,-81,5,5,19.65,'Buoy'),block(0,-85,7,5,20.4,'Ferry'),block(8,-86,5,5,21,'Buoy')];
  const baths=[channel,block(0,-84,40,12,12,'Plunge pool')];
  const contacts=[block(-5,-52,4,4,13,'Contact'),block(-10,-55,4,4,14.5,'Contact'),block(-13,-60,5,4,16,'Contact')];
  const tower=block(12,-58,5,6,18,'Water tower');
  const nozzle=point(7,-54,12);
  const tank={...point(-12,-10),r:5.15,h:8.2};
  const seating=[[14,0,0],[9,0,-5],[-16,7,-28.5],[16,19,-71],[-14,22,-100],[15,22,-104]].map(([x,y,z],i)=>({...point(x,z,y),c:[0xff593c,0x13cdad,0xffb424][i%3],h:y+3.7,r:1.5}));
  const posts=[tank,...seating];
  for(let i=0;i<181;i+=11){
    if([0,33,99,121,132,176].includes(i)||i>140&&i<164)continue;
    const p=d.track[i];
    for(const side of [-1,1])posts.push({x:p.x+side*1.36*Math.cos(p.face),z:p.z-side*1.36*Math.sin(p.face),h:p.y-.4,r:.24});
  }
  for(const b of [...steps,...floats,lower])b.thickness=.72;
  const plaza=block(0,-102,40,24,22,'Summit');
  const lift=block(12,-92,4,4,22,'Thruster');
  lift.thickness=.7;
  const canyon=block(0,-134,52,40,22,'Canyon Passage');
  const breaker=point(-3,-8),turbine=point(-117,-46,28.5),pressure=point(12,-58,18),
    fuse=point(-13,-60,16),gate=point(-4,-128,22);
  const cellSpawn=point(5,-4);
  Object.assign(d,{bank:point(6,-10,.82),battery:{...cellSpawn},outlet:point(-4,-10,.82),
    cableLength:11.8,cablePosts:[{...point(1,-9.4),r:1.12,h:1.8}]});
  posts.push(...d.cablePosts);
  const solids=[...posts,...[d.bank,d.outlet].map(b=>({...b,r:.75,h:1.22}))];
  attachSupply(d);
  const controls=[breaker,turbine,pressure,fuse,gate];
  const buttons=[turbine,pressure].map(b=>({...block(b.x+80,b.z,2.5,2.5,b.y+.46,'Pad'),radius:1.25}));
  const wing=westLoop(d);
  const seen=new Set();
  function welcome(land){
    if(seen.has(land))return;
    seen.add(land);d.arrival=4;d.banner=land;
    sound(land==='splash'?'welcome':'frontier');
  }
  const platforms=[...wing.platforms,...buttons,lift,lower,...cars,...floats,...steps,...contacts,tower,...baths,start,pump,relay,terrace,plaza,canyon];
  Object.assign(d,{wing,platforms,seating,baths,steps,contacts,nozzle,posts,land:true,controls,buttons,lift,lower,cars,floats,height,gate,fence:-114,
    sentries:[{home:start,phase:.1,range:1.7,lane:6},{home:pump,phase:.3,dx:4,range:2,kind:'spring'},
      {home:relay,phase:1.6,range:3.4,hunts:true,lane:2},
      {home:terrace,phase:.5,range:3.1,kind:'armour',hunts:true},
      {home:terrace,phase:1,range:2.8,kind:'helmet',dx:6,lane:-3}]});
  d.clear=()=>{
    wing.clear();
    Object.assign(d.battery,cellSpawn);
    Object.assign(d,{installed:false,connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false});
    Object.assign(d,{power:false,water:false,pressure:false,fuse:false,combined:false,opened:false,
      boarded:null,circuit:0,clock:0,across:false,count:0,ascent:0,away:0,returning:false,fill:0,notice:0,arrival:0,banner:null,ride:0,launch:0,lean:0,hop:0,onRail:false});
    for(const c of d.coins){c.taken=false;c.flash=0}
    for(const c of controls)c.reject=0;
    lower.h=0;d.turn=0;wheel(null,0);lift.h=22;buttons[0].h=28.96;buttons[1].h=18.46;lower.up=false;steps[1].x=-80;baths[0].surface=5;baths[1].surface=18.55;
    floats.forEach(b=>b.h=5.36);
  };
  d.clear();
  d.reset=(p,active)=>{
    d.active=active;d.ride=d.launch=d.hop=d.lean=d.notice=d.ascent=d.away=0;
    d.onRail=d.returning=false;lift.h=22;
    wing.ride=0;d.arrival=0;d.queuePlug=false;d.transfer=null;d.carrying=null;
    if(!d.installed)Object.assign(d.battery,cellSpawn);
    if(!d.connected)d.rope=[];
    if(active)Object.assign(p,d.across?point(0,-134,22):wing.returned?point(0,-26,7):wing.beached?point(-126,-7,7):d.power?point(-30,-24,7):point(0,37));
  };
  d.ready=()=>d.combined;
  d.aboard=(p,b=lift)=>Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&Math.abs(p.y-b.h)<.01&&p.vy===0;
  const reject=(b,msg)=>{
    if(!b.reject){b.reject=.44;d.notice=2;d.message=msg;sound('rail')}
  };
  d.spin=p=>{
    if(d.ride||d.launch)return;
    const at=b=>near(p,b)<2.5&&Math.abs(p.y-b.y)<1.8;
    if(at(breaker)&&!d.power){
      if(!d.connected)return reject(breaker,d.installed?'Connect the cable first':'Find the battery first');
      d.power=true;sound('boost')}
    if(at(fuse)&&!d.fuse){
      if(d.circuit<3)return reject(fuse,'Step on the yellow contacts in order');
      d.fuse=true;sound('boost');
    }
    if(d.aboard(p)&&!d.ascent&&lift.h===22){
      if(!d.combined)return reject(lift,'Restore the wheel and water supply');
      d.ascent=.001;p.vx=p.vz=0;sound('boost');
    }
    if(at(gate)&&!d.opened){
      if(!d.across)return reject(gate,'Enter Canyon Passage first');
      d.opened=true;sound('heart');
    }
  };
  d.press=p=>{
    for(const [i,key] of ['water','pressure'].entries()){
      const b=buttons[i];
      if(near(p,b)<1.42&&Math.abs(p.y-b.h)<.01&&!d[key]){
        d[key]=true;b.h-=.26;sound('boost');
      }
    }
  };
  function move(p,b,h){
    if(d.aboard(p,b))p.y=h;
    b.h=h;
  }
  d.advance=(p,dt,steer)=>{
    d.updateSupply(p,dt);
    for(const c of [...controls,lift])c.reject=Math.max(0,(c.reject||0)-dt);
    for(const c of d.coins)c.flash=Math.max(0,(c.flash||0)-dt);
    d.notice=Math.max(0,d.notice-dt);
    if(d.across)welcome('canyon');
    else if(p.z<29&&p.z>22&&p.x> -100)welcome('splash');
    d.arrival=Math.max(0,d.arrival-dt);
    d.clock+=dt;
    if(d.circuit<3&&d.aboard(p,contacts[d.circuit])){
      d.circuit++;sound('coin');
    }
    const ferry=steps[1],nextX=-80+3.3*Math.sin(d.clock*.94);
    if(d.aboard(p,ferry))p.x+=nextX-ferry.x;
    ferry.x=nextX;
    
    if(d.water)d.fill=clamp(d.fill+dt*.43);
    baths[0].surface=5+1.65*smooth(d.fill);
    floats.forEach((b,i)=>move(p,b,5.36+(2.15+i*1.4)*smooth(d.fill)));
    const shuttle=wing.advance(p,dt,steer);
    if(shuttle)return shuttle;
    wheel(p,dt);
    if(d.power){
      const b=lower,base=0;
      if(d.aboard(p,b))b.up=true;
      if(b.up){
        move(p,b,Math.min(base+7,b.h+dt*5.8));
        if(!d.aboard(p,b)&&b.h===base+7)b.up=false;
      }else move(p,b,Math.max(base,b.h-4*dt));
    }
    if(d.ascent){
      d.ascent=clamp(d.ascent+dt/1.48);
      const t=d.ascent,aboard=d.aboard(p);
      move(p,lift,t===1?height:22+30*t*t*(2.55-1.55*t));
      if(t===1){d.ascent=0;if(aboard)return 'brake'}
    }else if(lift.h>22){
      d.away=d.aboard(p)?0:d.away+dt;
      if(d.away>2)d.returning=true;
      if(d.returning){move(p,lift,Math.max(22,lift.h-10*dt));if(lift.h===22)d.returning=false}
    }
    if(d.ride)return d.rideStep(p,dt,steer);
  };
  d.constrain=(p,oldZ,dt,oldX=p.x)=>{
    if(d.launch)return;
    d.limitCable(p,dt);
    const west=wing.constrain(p,oldX,oldZ,d.power,d.water);
    if(west)return west==='slide';
    if(oldX<=-100&&p.z> -18)p.x=-100.01;
    p.x=Math.min(-61,p.x);p.z=Math.max(-151,p.z);
    if(!d.opened||Math.abs(p.x+80)>3.35)p.z=oldZ>d.fence?Math.max(-113.3,p.z):Math.min(-114.7,p.z);
    for(const b of solids){
      if(p.y>=b.h)continue;
      const r=near(p,b),gap=b.r+.32;
      if(r<gap){
        const a=Math.atan2(p.x-b.x,p.z-b.z);
        p.x=b.x+gap*Math.sin(a);p.z=b.z+gap*Math.cos(a);
      }
    }
    // Solid retaining walls prevent air-dash and vault shortcuts.
    if((!d.power||p.y<6.97)&&oldZ>=-18)p.z=Math.max(-17.8,p.z);
    if((!d.water||p.y<11.97)&&oldZ>=-48)p.z=Math.max(-47.8,p.z);
    if((!d.combined||p.y<18.97)&&oldZ>=-64)p.z=Math.max(-63.8,p.z);
    if(d.combined&&p.z> -90&&p.z< -85&&Math.abs(p.x-lift.x)<1.83&&p.y>=height-.4&&p.y<=height+.38&&p.vy<0){
      d.ride=.001;d.lean=d.hop=0;sound('skim');return true;
    }
    // Collision follows the covered tube. Entry is only possible at its mouth.
    for(let i=5;i<d.track.length-3;i++){
      if(i>140&&i<164)continue;
      const b=d.track[i];
      if(Math.abs(p.z-b.z)>2.6||Math.abs(p.x-b.x)>2.6||p.y+1.4<b.y-.44||p.y>b.y+3.5)continue;
      const dist=near(p,b);
      if(dist<2.55){
        if(p.y>=b.y+2.9){p.y=b.y+3.5;p.vy=0}
        else if(dist<.001)p.x=b.x+2.55;
        else{p.x=b.x+(p.x-b.x)*2.55/dist;p.z=b.z+(p.z-b.z)*2.55/dist}
      }
    }

  };
  d.objective=p=>{
    if(d.notice)return [d.message,null];
    if(d.ride)return [d.ride>.6&&d.ride<.82?'Jump for gold or grind the rail':'Lean left or right for coins',null];
    if(d.launch)return ['Canyon Passage ahead',null];
    if(d.across)return d.opened?['Gateway open · Explore the landing',null]:['Spin · Unlock the gateway',gate];
    if(p.x<=-100)return wing.objective(p);
    if(p.z>29)return ['Ticket gates',{x:-80,z:28}];
    if(p.z>25)return ['Entrance steps',{x:-80,z:19}];
    if(p.z>16&&p.y<.85)return ['Entrance steps',{x:-80,z:19}];
    if(p.z>8&&p.y<1.75)return ['Entrance steps',{x:-80,z:12}];
    if(!d.installed)return d.carrying==='battery'?['E · Insert the battery',d.bank]:['E · Pick up the battery',d.battery];
    if(!d.connected)return d.carrying==='plug'?[d.taut?'Cable taut · Go around the pump':'E · Plug into the outlet',d.outlet]:['E · Take the cable',d.bank];
    if(!d.power)return ['Start the power station',breaker];
    if(p.x> -100&&p.z> -18&&p.y<6.98)return ['Board the striped lift',lower];
    if(!d.water)return wing.objective(p);
    if(p.z> -48){
      if(p.y<7&&p.z< -30)return ['Swim to the low pontoon',floats[0]];
      return ['Cross the pontoons',floats.find(b=>b.z<p.z-1)||relay];
    }
    if(d.circuit<3)return ['Light the contacts · '+d.circuit+' / 3',contacts[d.circuit]];
    if(!d.fuse)return ['Spin · Open the power conduit',fuse];
    if(!d.pressure&&(p.y<15||p.x< -77))return ['Ride the fountain to the pump',nozzle];
    if(!d.pressure)return ['Pressurise the line',pressure];
    if(p.z> -64){
      const car=cars.find(b=>d.aboard(p,b));
      if(car)return !d.combined||car.h<19?['Ride up to charge the exit',null]:['Jump to the terrace',point(0,-70,19)];
      return ['Board the Ferris wheel at the bottom',point(0,-60.6,12)];
    }
    if(p.z> -78)return ['Cross the lagoon',steps[0]];
    if(d.ascent)return ['Going up!',null];
    if(p.y>=height-.1)return ['Jump into the slide',path(0)];
    if(d.aboard(p))return ['Spin · Launch the lift',null];
    if(d.aboard(p,steps[0]))return ['Catch the ferry',steps[1]];
    if(d.aboard(p,steps[1]))return ['Ride right · Jump to the float',steps[2]];
    if(p.z> -90&&p.y<19.1)return ['Swim back to a float',steps[0]];
    return ['Climb to the launch lift',lift];
  };
  return d;
}

// The western loop shares a single river centreline between the current,
// bank collision, floating tubes, camera and water mesh.
function westLoop(park){
  const deck=(x,z,w,d,h,name)=>({x,z,w,d,h,name,demo:true,noClimb:true,thickness:50});
  const entry=deck(-80,27,24,38,0,'Welcome walk');
  const first=deck(-80,19,24,6,.88,'First jump');
  const second=deck(-80,12,24,8,1.76,'Second jump');
  const bend=deck(-113,-24,26,12,7,'Palm walk');
  const dock=deck(-119,-11.5,14,13,7,'River dock');
  const river={...deck(-165,12,128,54,1,'Lazy river'),surface:6.62};
  const apron=deck(-195,-34,6,50,7,'Beach');
  const court=deck(-216,-32,36,54,7,'Spray court');
  const towers=[deck(-216,-20,10,12,13,'Splash fort'),deck(-217,-34,14,12,19,'Jump court'),
    deck(-209,-34,6,12,22.5,'Sky deck'),deck(-197,-46,12,12,28.5,'Chute deck')];
  const walls=[deck(-216,-34,1.5,11,24.5,'Kick wall'),towers[2]];
  for(const b of walls)b.noClimb=false;
  const jets=[[-208,-10,7,-216,-17],[-216,-23,13,-213,-32],[-209,-37,22.5,-200,-45]]
    .map(([x,z,y,tx,tz])=>({x,z,y,tx,tz,r:1.46,speed:18,pulse:0}));
  const platforms=[first,second,entry,bend,dock,...towers,walls[0],apron,court,river];
  // Two winding straights connected by semicircles. Distances wrap at
  // the entry dock. Both the mesh and current sample the same curve.
  const span=86,radius=12,turn=Math.PI*radius,lap=2*(span+turn);
  function line(s){
    s=((s%lap)+lap)%lap;
    const back=s>=span+turn;
    if(back)s-=span+turn;
    const x=back?-208:-122,sign=back?1:-1;
    if(s<span){
      const a=s*Math.PI/span;
      return {x:x+sign*s,z:(back?24:0)+sign*4.6*Math.sin(3*a)*Math.sin(a)};
    }
    const a=(s-span)/radius;
    return {x:x+sign*(span+radius*Math.sin(a)),z:12+sign*radius*Math.cos(a)};
  }
  function course(s){
    const p=line(s),a=line(s-.02),b=line(s+.02),len=Math.hypot(b.x-a.x,b.z-a.z);
    return {...p,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len};
  }
  const loop=Array.from({length:257},(_,i)=>course(i*lap/256));
  function nearest(x,z){
    let min=Infinity,index=0,u=0;
    for(let i=0;i<256;i++){
      const a=loop[i],b=loop[i+1],dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
      const sq=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2;
      if(sq<min){index=i;u=t;min=sq}
    }
    const s=(index+u)*lap/256;
    return {...course(s),s,dist:Math.sqrt(min)};
  }
  const bank={...river,h:7,name:'River walk',contains:(x,z)=>riverZone(x,z)&&nearest(x,z).dist>=5};
  platforms.unshift(bank);
  const exit=(x,z)=>z<=-4.98&&((x>=-125.9&&x<=-112.1)||(x>=-233.6&&x<=-198.1));
  const riverZone=(x,z)=>x<=-100&&(z>=-5||z>=-13&&x< -126&&x> -198);
  function chuteZ(u){
    const a=2*Math.PI*u,t=u*u*(3-2*u);
    const tail=Math.max(0,Math.min(1,(u-.43)/.24));
    return -46+10*t+7*Math.sin(a*1.5)*Math.sin(Math.PI*u)*(1-tail*tail*(3-2*tail));
  }
  function path(u){
    const a=2*Math.PI*u,t=u*u*(3-2*u);
    return {x:-192+98*u,y:28.5-21.35*t,z:chuteZ(u),
      face:Math.atan2(.0196,chuteZ(u+.0001)-chuteZ(u-.0001)),bank:.65*Math.sin(a*2)};
  }
  const track=Array.from({length:201},(_,i)=>path(i/200));
  const wing={platforms,entry,towers,walls,jets,river,bank,loop,course,lap,nearest,riverZone,path,track,short:true,ready:()=>park.water};
  wing.clear=()=>{wing.ride=wing.lean=0;wing.returned=wing.beached=false;for(const j of jets)j.pulse=0};
  wing.clear();
  wing.flow=(p,dt)=>{
    const q=nearest(p.x,p.z);
    p.x+=(q.dx*6.4+(q.x-p.x)*.78)*dt;
    p.z+=(q.dz*6.4+(q.z-p.z)*.78)*dt;
    return Math.atan2(-q.dx,-q.dz);
  };
  wing.advance=(p,dt,steer)=>{
    for(const j of jets)j.pulse=Math.max(0,j.pulse-dt);
    if(!wing.ride)return;
    const u=wing.ride=Math.min(1,wing.ride+dt*(.13+.1*Math.min(1,wing.ride*3)));
    const q=path(u);
    wing.lean+=(steer-wing.lean)*(1-Math.exp(-10*dt));
    p.x=q.x-Math.cos(q.face)*wing.lean;p.z=q.z+Math.sin(q.face)*wing.lean;p.y=q.y;p.face=q.face;
    if(u===1){
      wing.ride=wing.lean=0;wing.returned=true;sound('boost');return 'runout';
    }
    return 'slide';
  };
  wing.constrain=(p,oldX,oldZ,open)=>{
    if(p.x> -100){
      if(p.z>7&&oldZ<=7&&Math.abs(p.x+80)>11.5)p.z=6.5;
      if(p.z>7){
        p.z=Math.min(43,p.z);p.x=Math.max(-91.5,Math.min(-68.5,p.x));
        // The two ticket offices flank three walk-through turnstiles.
        if(Math.abs(p.z-29)<2.3&&Math.abs(p.x+80)>3.72){
          if(Math.abs(oldZ-29)>=2.3)p.z=oldZ;
          else p.x=oldX;
        }
        if(Math.abs(p.z-29)<1.18)for(const x of [-81.45,-78.55]){
          if(Math.abs(p.x-x)<.53){
            if(Math.abs(oldZ-29)>=1.18)p.z=oldZ;
            else p.x=oldX;
          }
        }
      }
      else if(oldZ<=7&&p.z>6.5&&Math.abs(p.x+80)>11.5)p.z=6.5;
      return false;
    }
    if(!open||oldX> -100&&(p.z< -29.6||p.z> -18.4)){p.x=-99.99;return false}
    if(riverZone(p.x,p.z)||riverZone(oldX,oldZ)&&!exit(p.x,p.z)){
      const q=nearest(p.x,p.z);
      const radius=p.y<6.99?4.96:7.55;
      if(q.dist>radius){
        const ratio=radius/q.dist;
        p.x=q.x+(p.x-q.x)*ratio;p.z=q.z+(p.z-q.z)*ratio;
      }
      return true;
    }
    if(p.x> -160){
      p.x=Math.max(-125.6,p.x);
      if(oldX<=-112&&p.z> -18.4)p.x=Math.min(-112.4,p.x);
      p.z=Math.max(-29.6,Math.min(p.x> -112?-18.4:-5,p.z));
    }else{
      p.x=Math.max(-233.4,Math.min(p.z> -9?-198.35:-192.2,p.x));
      p.z=Math.max(-58.4,Math.min(-5,p.z));
      if(p.y>=7)wing.beached=true;
    }
    if(park.water&&p.x>=-193.6&&p.x<=-191&&Math.abs(p.z+46)<1.9&&p.y>=28.35&&p.y<29&&p.vy<=0){
      wing.ride=.001;sound('skim');return 'slide';
    }
    return true;
  };
  wing.objective=p=>{
    if(wing.ride)return ['Palm Plunge · Lean left or right',null];
    if(wing.returned&&p.x> -126&&p.z< -16)return ['Back to the rising pontoons',{x:-85,z:-29}];
    if(riverZone(p.x,p.z)){
      if(p.x< -197&&p.z<6)return ['Jump out at Spray Bay',{x:-208,z:-8}];
      const q=nearest(p.x,p.z);
      return ['Ride the loop to Spray Bay',course(q.s+9)];
    }
    if(p.x> -160)return p.x> -112?['Follow the palm walk',{x:-119,z:-24}]:['Jump into Palm River',{x:-122,z:0}];
    if(p.y<12.9)return ['Stand on the bubbling jet',jets[0]];
    if(p.y<18.9)return ['Ride the next spray jet',jets[1]];
    if(p.y<22.4)return ['Wall jump to the high jet',{x:-215,z:-34}];
    if(p.y<28.4)return ['Ride the high jet',jets[2]];
    if(!park.water)return ['Jump + Ctrl · Start Palm Plunge',park.controls[1]];
    return ['Step into Palm Plunge',track[0]];
  };
  return wing;
}
