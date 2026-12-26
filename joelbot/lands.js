'use strict';
// Water occupies its own footprint from the pool floor to the live surface.
// Looking down from a deck selects the highest water reachable from above.
function waterAt(volumes,{x,y,z}){
  let result=null;
  for(const b of volumes){
    if(y<b.h-.001||Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2)continue;
    if(b.wet&&!b.wet(x,z))continue;
    if(!result||b.surface>result.surface)result=b;
  }
  return result;
}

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
    // Swing the return tube west around the descending gondolas.
    const bend=smooth(clamp((t-.30)/.14))*smooth(clamp((.68-t)/.11));
    return point(-12-2.8*bend+12*smooth(clamp((t-.55)/.4)),-10-99*t,29-3*t+3.5*clamp((t-.88)/.12)**3);
  }
  function path(u){
    const p=center(u),a=center(u-.0001),b=center(u+.0001);
    const face=Math.atan2(b.x-a.x,b.z-a.z);
    const cross=(b.x-p.x)*(p.z-a.z)-(b.z-p.z)*(p.x-a.x);
    return {...p,face,bank:Math.max(-1,Math.min(1,-cross*1800000))};
  }
  const d=createSlidePark(path);
  const district=d.district=arrivalDistrict(),start=district.plaza;
  const lower=block(0,-15,6,6,0,'Power lift');
  const pump=block(0,-24,40,12,7,'Turbine deck');
  // Leave a clear swimming lane at z=-36. The fixed hop centres spread
  // from 5.1 to 6.1 to 6.25 units, with broad takeoff and landing margins.
  const floats=[block(-5,-32.7,6,4.6,2,'Float'),block(-2,-39.6,6,4.6,2,'Float'),
    block(6.25,-45,5,4.8,2,'Float')];
  const rest=block(-6,-43,4,4,9.25,'Rest stop');
  const hop=block(0,-45,3.8,4,9.8,'Island');
  const ramp=block(-11,-43,6,4,9.25,'Recovery ramp');
  // Reach the landing before its collision margin begins.
  ramp.run=ramp.w-.2;
  ramp.topAt=x=>6.82+(ramp.h-6.82)*clamp((x-ramp.x+ramp.w/2)/ramp.run);
  const bankSteps=[0,1,2,3].map(i=>block(11.6,-38.8-i*2.62,3.25,2.62,6.92+1.27*i,'Bank steps'));
  const crossing=[floats[0],floats[1],rest,hop,floats[2]];
  const staff=point(14,-50.5,12);
  const bridge=block(17.5,-48,3.25,0,12,'Staff bridge');
  Object.assign(bridge,{base:11.4,thickness:.6,riverPart:true});
  const shutter=block(17.5,-48.5,3.35,.45,16.4,'Staff gate');
  Object.assign(shutter,{base:12,thickness:4.4,riverPart:true});
  function deploy(t){
    d.deployed=t;
    bridge.d=33*smooth(t);bridge.z=-48+bridge.d/2;bridge.broken=!t;
    shutter.h=16.4-4.5*smooth(t);shutter.base=shutter.h-4.4;
    shutter.broken=t===1;
  }
  const channel=block(0,-39,40,18,1,'Reservoir');
  const relay=block(0,-56,40,16,12,'Relay court');
  // Wheel coordinates are world-space. The forecourt, scoop, ride, camera
  // and painted station all share the same datum.
  const sun=d.sun={x:-1,z:68,r:11.3,floor:4.3,rise:.9,run:5.1,period:3.6};
  sun.low=sun.floor+sun.rise;
  sun.y=sun.low+sun.r;
  const station=(dx,dz,w,depth,h,name)=>block(sun.x+80+dx,sun.z+dz,w,depth,h,name);
  const cars=Array.from({length:8},(_,i)=>({...station(0,0,5.4,4.8,sun.low,'Gondola'),car:i,thickness:.74}));
  const boarding=station(0,5.4,6,6,sun.low,'Boarding ramp');
  boarding.topAt=(_,z)=>sun.floor+sun.rise*clamp((boarding.z+2.9-z)/sun.run);
  const apron=station(0,0,6,4.8,sun.low-.05,'Boarding apron');
  const queue=[-1,1].map(side=>station(side*3.15,5.6,.24,5.5,sun.low+.65,'Queue rail'));
  const exit=station(sun.r+5.5,0,5.6,8,sun.y-.5,'Sun landing');
  const terrace=block(0,-71,40,14,22.6,'Splash terrace');
  const service=block(0,-60.5,6,7,relay.h,'Skywalk service lift');
  service.thickness=.7;
  Object.assign(sun,{boarding,apron,queue,exit,terrace,service,
    aligned:b=>b.x>sun.x+sun.r-.7&&b.h>=exit.h&&b.h<exit.h+3.4});
  // Slow through the two stations without ever stopping. All eight decks
  // stay level and carry riders by displacement, preserving their own input.
  function wheel(p,dt){
    const live=d.fuse&&d.pressure;
    if(live)d.turn=(d.turn+dt/sun.period)%cars.length;
    const pitch=2*Math.PI/cars.length;
    d.angle=pitch*(d.turn-.87*Math.sin(2*Math.PI*d.turn)/(2*Math.PI));
    d.boarded=null;
    for(const b of cars){
      const a=d.angle+b.car*pitch;
      const x=sun.x+sun.r*Math.sin(a),h=sun.y-sun.r*Math.cos(a);
      b.broken=!live;
      // A missed car leaves a stationary apron underfoot. Pick up waiting
      // riders near the low point, without snapping them to the centre.
      const scoop=p&&d.aboard(p,apron)&&h<sun.low+.115&&Math.abs(p.x-x)<2.54;
      b.vx=dt?(x-b.x)/dt:0;b.vy=dt?(h-b.h)/dt:0;
      if(live&&p&&!d.boarded&&(d.aboard(p,b)||scoop)){
        d.boarded=b;
        p.x+=x-b.x;p.y=h;
      }
      b.x=x;b.h=h;
    }
    if(live&&p&&!d.boarded&&!d.combined&&(d.aboard(p,exit)||d.aboard(p,entry.overlook))){
      d.combined=true;d.parkSave.mark('sunLanding');
    }
    // Temporary connector at the former wheel site. Return automatically
    // after a miss, and never save an in-flight position.
    if(!p){service.h=relay.h;return}
    const riding=live&&d.combined&&d.court&&d.aboard(p,service);
    move(p,service,riding?Math.min(terrace.h,service.h+dt*5):Math.max(relay.h,service.h-dt*5));
  }
  const steps=[block(-7,-81,5,5,19.1,'Buoy'),block(0,-85,7,5,20.4,'Ferry'),block(8,-86,5,5,20.65,'Valve island'),
    block(14,-84.6,5,4.2,21.5,'Lift float'),block(8,-81,4,4,19.1,'Rescue'),
    block(17,-80,4,4,21.5,'Return pier')];
  steps[0].oneWay=steps[4].oneWay=true;
  const sluices=[{key:'ferryFlow',deck:steps[0],float:steps[1],top:20.4},
    {key:'liftFlow',deck:steps[2],float:steps[3],top:21.5}];
  d.sluices=sluices;
  function routeWater(p,dt){
    for(const v of sluices){
      v.fill=dt===0?Number(d[v.key]):Math.min(1,v.fill+(d[v.key]?dt/1.4:0));
      v.float.broken=!v.fill;
      move(p,v.float,18.58+(v.top-18.58)*smooth(v.fill));
    }
    steps[5].broken=!d.pierOpen;
    const ferry=steps[1],x=-80+3.3*Math.sin(d.clock*.94)*smooth(sluices[0].fill);
    if(p&&!ferry.broken&&d.aboard(p,ferry))p.x+=x-ferry.x;
    ferry.x=x;
    // Start alongside the island. Leave room for the return pier at the near stop.
    const pad=steps[3];
    if(sluices[1].fill===1)pad.phase=(pad.phase+dt/6)%1;
    else pad.phase=0;
    const z=-84.6-3*smooth(.5-.5*Math.cos(2*Math.PI*pad.phase));
    if(p&&!pad.broken&&d.aboard(p,pad))p.z+=z-pad.z;
    pad.z=z;
  }
  const baths=[channel,block(0,-84,40,12,12,'Plunge pool')];
  const works=filterWorks(d),contacts=works.contacts;

  const tank={...point(-12,-10),r:5.15,h:8.2};
  const seating=[[11,0,5],[-16,7,-28.5],[11,terrace.h,-69],[-14,22,-100],[15,22,-104]].map(([x,y,z],i)=>({...point(x,z,y),c:[0xff593c,0x13cdad,0xffb424][i%3],h:y+3.7,r:1.5}));
  const posts=[tank,...seating];
  for(let i=0;i<181;i+=11){
    if([0,33,99,121,132,176].includes(i)||i>140&&i<164)continue;
    const p=d.track[i];
    for(const side of [-1,1])posts.push({x:p.x+side*1.36*Math.cos(p.face),z:p.z-side*1.36*Math.sin(p.face),h:p.y-.4,r:.24});
  }
  for(const b of [...steps,...floats,lower])b.thickness=.72;
  const plaza=block(0,-102,40,24,22,'Summit');
  d.spillSwitch=point(0,-98,22);
  const retry=block(15.75,-93,3.5,6,22.4,'Retry ledge');
  const kickWall=block(18.3,-93,1.6,6,28.5,'Kick wall');
  kickWall.noClimb=false;
  const lift=block(12,-92,4,4,25.7,'Thruster');
  lift.dock=lift.h;
  const pedestal=block(12,-92,4,4,lift.dock-.72,'Lift base');
  d.exitLane={retry,kickWall,pedestal};
  lift.thickness=.7;
  const canyon=block(0,-134,52,40,22,'Canyon Passage');
  const breaker=point(-3,-8),turbine=point(-105,-46,34.5),pressure=point(-29,-89,18),
    fuse=point(-45,-92,12),gate=point(-4,-128,22);
  const cellSpawn=district.battery;
  Object.assign(d,{bank:point(6,-10,.82),battery:{...cellSpawn},outlet:point(-4,-10,.82),
    cableLength:11.8,cablePosts:[{...point(1,-9.4),r:1.12,h:1.8}]});
  posts.push(...d.cablePosts);
  const solids=[...posts,...[d.bank,d.outlet].map(b=>({...b,r:.75,h:1.22}))];
  attachSupply(d);
  const controls=[breaker,turbine,pressure,fuse,gate];
  const buttons=[turbine,pressure].map(b=>({...block(b.x+80,b.z,2.5,2.5,b.y+.46,'Pad'),radius:1.25}));
  const wing=westLoop(d);
  const finale=d.finale=block(2,80,6,6,0,'Finale lift');
  finale.thickness=.72;
  const entry=d.entry=hillside(d);
  d.waters=[...baths,wing.river,wing.pool,entry.dive,entry.wave,entry.canopyPool];
  d.waterAt=p=>waterAt(d.waters,p);
  const seen=new Set();
  const hubDeck=entry.stops.find(b=>b[0]==='hill4')[2];
  function welcome(land){
    if(seen.has(land))return;
    seen.add(land);d.arrival=4;d.banner=land;
    sound(land==='splash'?'welcome':'frontier');
  }
  const sky=d.sky=skywalk(d,terrace);
  const platforms=[finale,...cars,boarding,apron,...queue,exit,...entry.blocks,...sky.blocks,...district.blocks,...wing.platforms,...buttons,lift,pedestal,kickWall,retry,lower,service,shutter,bridge,rest,ramp,hop,...bankSteps,...floats,...steps,...works.blocks,...baths,pump,relay,terrace,plaza,canyon];
  Object.assign(d,{crossing,bankSteps,staff,bridge,shutter,ramp,wing,platforms,seating,baths,steps,contacts,works,posts,land:true,controls,buttons,lift,lower,cars,floats,height,gate,fence:-114,
    sentries:[...entry.enemies,...sky.enemies,works.spring,works.guard,{home:wing.corner,kind:'spring',respawn:2.5,range:.65,phase:.3,dx:-2.4,lane:-2},
      {home:wing.side,kind:'helmet',range:2.5,phase:.4},{home:district.floor,phase:.5,dx:-12.5,range:1.1,lane:-6.5},{home:start,phase:.1,range:1.7,lane:6},{home:pump,phase:.3,dx:4,range:2,kind:'spring'},
      {home:{x:-125,z:-56,h:12},phase:1.6,range:2.6},
      {home:terrace,phase:.5,range:2.2,kind:'armour',dx:-14,lane:1},
      {home:terrace,phase:1,range:2.8,kind:'helmet',dx:6,lane:-3}]});
  // Trail IDs are independent of position so moving a deck preserves its rewards.
  d.tokens=[];
  function trail(name,points){
    points.forEach(([x,y,z],i)=>d.tokens.push({id:name+'-'+i,x,y,z,taken:false,park:true}));
  }
  entry.trails(trail);
  trail('tickets',[[-80,.8,26],[-80,1.7,20],[-80,2.55,13]]);
  trail('court',[[-71,.8,1],[-65,.8,1],[-59,.8,1]]);
  for(const [name,path] of [['crates',district.crates],['cabanas',district.roofs]])
    trail(name,path.map(b=>[b.x,b.h+.8,b.z]));
  trail('delivery',[[-36,.8,-12],[-45,.8,-12],[-53,.8,-12],[-61,.8,-12]]);
  trail('lift',[[-90,7.8,-23],[-97,7.8,-24],[-109,7.8,-24],[-119,7.8,-22],[-120,7.8,-13]]);
  trail('river',[8,23,39,54,69,81].map(s=>{
    const q=wing.course(s);return [q.x,6.92,q.z];
  }));
  trail('shortcut',wing.drums.map(b=>[b.x,b.h+.8,b.goal]));
  trail('steps',wing.stones.map(b=>[b.x,b.h+.8,b.z]));
  trail('cove',[[-145,8,13],[-140,11,12],[-135,8,14],[-132,9,10]]);
  trail('deep',[[-194,3,44.8],[-194,.1,46],[-194,-1.3,48],[-194,3.3,49]]);
  trail('balcony',[-52,-50,-48].map(z=>[-232,38.5,z]));
  trail('spur',[-218,-215,-212].map(x=>[x,35.3,-56]));
  trail('spraySteps',wing.stairs.map(b=>[b.x,b.h+.8,b.z]));
  trail('lookout',[-221,-216,-211,-205,-199,-193,-187].map(x=>[x,35.3,-61]));
  trail('plunge',[.06,.16,.26,.36,.46,.56,.66,.76,.86,.96].map(u=>{
    const q=wing.path(u);return [q.x,q.y+.8,q.z];
  }));
  trail('chain',[[-86,10.05,-43],[-83,11,-44],[-80,10.6,-45],[-76.5,11.8,-45]]);
  trail('east',bankSteps.map(b=>[b.x,b.h+.8,b.z]));
  trail('wake',[-94,-89,-84,-79,-74,-69].map(x=>[x,6.9,-36]));
  trail('spray',wing.jets.map(j=>[j.x,j.y+2,j.z]));
  trail('relay',contacts.map(b=>[b.x,b.h+.8,b.z]));
  sky.trails(trail);
  trail('lagoon',[[-87,19.9,-81],[-72,21.8,-86],[-68,22.85,-92]]);
  for(const c of d.coins)c.id=c.high?'flume-rail':'flume-'+Math.round(c.u*1000);
  d.total=d.coins.length+d.tokens.length;
  d.clear=()=>{
    finale.h=0;d.transit=null;works.clear();wing.clear();d.staffOpen=false;d.basinShot=0;deploy(0);
    Object.assign(d.battery,cellSpawn);
    Object.assign(d,{installed:false,connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false});
    Object.assign(d,{power:false,water:false,pressure:false,fuse:false,combined:false,court:false,opened:false,
      visitedCanyon:false,boarded:null,circuit:0,clock:0,across:false,count:0,ascent:0,away:0,returning:false,fill:0,notice:0,arrival:0,banner:null,ride:0,launch:0,lean:0,hop:0,onRail:false});
    for(const c of [...d.coins,...d.tokens]){c.taken=false;c.flash=0;c.pickedAt=undefined}
    d.ferryFlow=d.liftFlow=d.pierOpen=false;entry.reset();sky.clear();routeWater(null,0);
    for(const c of controls)c.reject=0;
    lower.h=0;d.turn=0;wheel(null,0);lift.h=lift.dock;buttons[0].h=turbine.y+.46;buttons[1].h=pressure.y+.46;lower.up=false;steps[1].x=-80;baths[0].surface=5;baths[1].surface=18.55;
    floats.forEach(b=>b.h=5.36);floats[2].x=-73.75;
    d.parkSave?.restart();
  };
  d.clear();
  function syncBasin(p){
    const level=smooth(d.fill);
    baths[0].surface=5+1.65*level;
    floats.forEach((b,i)=>{
      const lag=.06+i*.045;
      const t=clamp((d.fill-lag)/(1-lag));
      const bob=.14*Math.sin(5*Math.PI*t)*Math.sin(Math.PI*t);
      if(i===2){
        const x=-73.75+.85*level*Math.sin(d.clock*.76);
        if(p&&d.aboard(p,b))p.x+=x-b.x;
        b.x=x;
      }
      move(p,b,5.36+(2.15+i*1.4)*smooth(t)+bob);
    });
  }
  d.restoreMachinery=()=>{
    entry.reset();sky.restore();routeWater(null,0);wheel(null,0);works.restore();wing.restore();deploy(d.staffOpen?1:0);
    if(d.connected)d.restoreCable();
    if(d.water){d.fill=1;buttons[0].h=turbine.y+.2;syncBasin(null)}
    if(d.pressure)buttons[1].h=pressure.y+.2;
  };
  const always=()=>true,powered=s=>s.power,wet=s=>s.water,upper=s=>s.combined;
  // Each spawn is on solid ground, clear of enemy patrols and moving lifts.
  const stops=[
    ['entry','Ticket gates',null,point(0,237),always],
    ...entry.stops,
    ['plaza','Power Plaza',start,point(0,4),always],
    ['riverbank','River steps',entry.riverTop,point(-31.5,38,7),powered],
    ['river','Palm River',pump,point(-11,-23,7),s=>s.power&&!s.water],
    ['spray','Spray Bay',wing.court,point(-126,-7,7),powered],
    ['upperSpray','Spray Bay balcony',wing.balcony,point(-120,-44,28.5),s=>s.catwalk&&s.skyValve],
    ['plunge','Palm Plunge',wing.towers[3],point(-108,-44,34.5),powered],
    ['basin','Central Basin',null,point(-5,-27,7),wet],
    ['wheel','Pump Deck',relay,point(-6,-50,12),wet],
    ['sky','Upper boardwalk',terrace,point(-6,-68,terrace.h),upper],
    ['sunBase','Sun Wheel',entry.forecourt,{x:sun.x,y:sun.floor,z:sun.z+11},s=>s.fuse&&s.pressure],
    ['sunLanding','Sun landing',exit,{x:exit.x,y:exit.h,z:exit.z},upper],
    ['court','Canopy Court',entry.courtDeck,{x:entry.courtDeck.x,y:entry.courtDeck.h,z:entry.courtDeck.z},s=>s.combined&&s.court],
    ...sky.stops,
    ['island','Aqueduct',steps[2],point(8,-86,20.65),s=>s.ferryFlow],
    ['summit','Summit',plaza,point(10,-97,22),s=>s.liftFlow],
    ['canyon','Canyon Passage',canyon,point(0,-134,22),s=>s.visitedCanyon]
  ].map(([id,name,deck,spawn,enabled])=>({id,name,deck,spawn,enabled}));
  d.parkSave=parkProgress(d,stops,seen);
  d.reset=(p,active)=>{
    finale.h=0;d.transit=null;service.h=relay.h;d.boarded=null;works.resetRide();d.basinShot=0;d.active=active;d.ride=d.launch=d.hop=d.lean=d.notice=d.ascent=d.away=0;
    d.onRail=d.returning=false;lift.h=lift.dock;
    wing.ride=0;wing.awaitingLanding=false;d.arrival=0;d.queuePlug=false;d.transfer=null;d.carrying=null;
    if(!d.installed)Object.assign(d.battery,cellSpawn);
    if(!d.connected)d.rope=[];
    if(active)d.parkSave.respawn(p);
  };
  d.ready=()=>d.skyDone&&sluices.every(v=>d[v.key]&&v.fill===1);
  // The old summit lift remains available for pre-loop saves. The plaza
  // express checks the whole route, including the far end of the gold shuttle.
  d.liftLock=()=>{
    if(!d.installed||!d.connected||!d.power)return 'Restore power';
    if(!d.water||!wing.returned)return 'Finish Palm River';
    if(!d.fuse||!d.pressure)return 'Repair Filter Works';
    if(!d.combined||!d.court)return 'Finish Canopy Court';
    if(!d.skyDone)return 'Finish Skywalk';
    if(!d.ferryFlow)return 'Open blue valve';
    if(!d.liftFlow)return 'Open gold valve';
    if(!d.ready())return 'Filling channels';
    if(!d.pierOpen)return 'Reach the summit';
    return '';
  };
  d.aboard=(p,b=lift)=>Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&Math.abs(p.y-b.h)<.01&&p.vy===0;
  const reject=(b,msg)=>{
    if(!b.reject){b.reject=.44;d.notice=2;d.message=msg;sound('rail')}
  };
  d.spin=(p,jet=null)=>{
    if(d.ride||d.launch||wing.spin(p,jet))return;
    const at=b=>jet?jet===b:near(p,b)<2.5&&Math.abs(p.y-b.y)<1.8;
    if(!jet&&d.aboard(p,finale)){
      if(d.transit)return;
      const lock=d.liftLock();
      if(lock)return reject(finale,'Finale lift locked · '+lock);
      d.parkSave.mark('hill4');
      d.transit={age:0,finale:true,x:p.x,z:p.z};
      d.notice=0;d.away=d.ascent=0;d.returning=false;
      sound('boost');return;
    }
    if(at(d.spillSwitch)&&d.aboard(p,plaza)){
      if(!d.ready()||!d.pierOpen)return reject(d.spillSwitch,'Spillway locked · Supply both channels');
      d.transit={age:0,spill:true};sound('splash');return;
    }
    if(!d.staffOpen&&d.water&&at(staff)&&d.aboard(p,relay)){
      d.staffOpen=true;d.notice=2;d.message='Staff bridge open · Return to Power Plaza';
      sound('boost');d.parkSave.save();return;
    }
    if(at(breaker)&&!d.power){
      if(!d.connected)return reject(breaker,d.installed?'Connect the cable first':'Find the battery first');
      d.power=true;sound('boost')}
    if(at(fuse)&&!d.fuse){
      if(!works.hatch.broken||!d.water)return reject(fuse,'Dive through the maintenance hatch');
      if(!works.guard.dead)return reject(fuse,'Stomp the shield guard');
      if(d.circuit<3)return reject(fuse,'Step on the yellow contacts in order');
      d.fuse=true;works.finish();sound('boost');
    }
    for(const v of sluices){
      if(jet&&jet!==v.deck||d[v.key]||!d.aboard(p,v.deck))continue;
      if(!d.skyDone)return reject(v,'Finish Skywalk to supply the aqueduct');
      if(v.key==='liftFlow'&&sluices[0].fill<1)return reject(v,'Open blue sluice 1 first');
      d[v.key]=true;d.notice=1.4;
      d.message=v.key==='ferryFlow'?'Blue channel filling · Ferry rising':'Gold channel filling · Lift float rising';
      sound('boost');d.parkSave.save();return;
    }
    if(!jet&&d.aboard(p)&&!d.ascent&&lift.h===lift.dock){
      if(!d.combined)return reject(lift,'Restore the wheel and water supply');
      if(!d.skyDone)return reject(lift,'Complete the Skywalk circuit first');
      if(!d.ready())return reject(lift,!d.ferryFlow?'Open blue sluice 1':!d.liftFlow?'Open gold sluice 2':'Wait for the channels to fill');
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
        if(i===0&&wing.pressure()<2)return reject(turbine,'Close both Spray Bay valves');
        // Standing on the pump pad is the approach; however the player got there, the pound counts.
        if(i===1&&!d.water)return reject(pressure,'Restore the water supply first');
        d[key]=true;b.h-=.26;sound('boost');
        if(i===1)works.finish();
        if(i===0){
          if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)d.basinShot=4.45;
          d.parkSave.save();
        }
      }
    }
  };
  function move(p,b,h){
    if(p&&d.aboard(p,b))p.y=h;
    b.h=h;
  }
  d.landedInWater=p=>{
    if(!wing.awaitingLanding||d.waterAt(p)!==entry.wave)return;
    wing.awaitingLanding=false;wing.returned=true;d.notice=3;
    d.message='Palm River restored · Gate 2 to Filter Works open';sound('heart');d.parkSave.mark('hill4');
  };
  // Cross the buried section under cover. Only the dry destination is saved.
  d.conduit=(p,dt)=>{
    if(!d.transit){
      if(!d.court||!entry.gates[3].broken||p.x<1||p.z<103||p.z>113||p.y<5.9||p.y>13)return false;
      d.transit={age:0};sound('splash');
    }
    const t=d.transit;t.age+=dt;
    if(t.finale){
      const centre=smooth(clamp(t.age/.42)),u=clamp(t.age/2.6);
      // Change shafts under the fade. No physics or live ride is persisted.
      t.arrived=u>=.5;
      const deck=t.arrived?lift:finale;
      if(t.arrived)finale.h=0;
      p.x=t.x+(deck.x-t.x)*centre;p.z=t.z+(deck.z-t.z)*centre;
      p.y=deck.h=height*smooth(u);
      if(u===1){
        d.transit=null;d.parkSave.mark('summit');sound('jet');
      }
      return true;
    }
    if(t.spill){
      if(t.age<.32)return true;
      t.arrived=true;
      const b=entry.spillway,u=clamp((t.age-.32)/1.45);
      p.x=b.x;p.z=b.z-b.d/2+(b.d+3)*u*(.4+.6*u);
      p.y=Math.max(.45,b.topAt(p.x,p.z));p.face=0;
      if(u===1){
        d.transit=null;d.parkSave.mark('hill4');d.notice=3;
        d.message=d.liftLock()||'Finale lift ready · Swim east and spin on the pad';
      }
      return true;
    }
    if(!t.arrived&&t.age>=.32){
      t.arrived=true;
      Object.assign(p,{x:-86,y:terrace.h,z:-68,face:Math.PI});
      d.parkSave.mark('sky');sound('boost');
    }
    if(t.age>=.69)d.transit=null;
    return true;
  };
  d.advance=(p,dt,steer)=>{
    d.updateSupply(p,dt);
    for(const c of [...controls,lift,finale,d.spillSwitch,...sluices])c.reject=Math.max(0,(c.reject||0)-dt);
    for(const c of d.coins)c.flash=Math.max(0,(c.flash||0)-dt);
    d.notice=Math.max(0,d.notice-dt);
    if(d.opened&&!d.launch&&!d.ride)d.across=p.z<d.fence;
    if(d.across){d.visitedCanyon=true;welcome('canyon')}
    // The Splash Heights title belongs to the Basin Plaza reveal, not the ticket path.
    // It plays once (the seen set is saved), so hub returns and reloads stay quiet.
    else if(!d.ride&&!d.launch&&d.aboard(p,hubDeck))welcome('splash');
    d.arrival=Math.max(0,d.arrival-dt);
    d.clock+=dt;
    entry.tick(p,dt);works.tick(p,dt);
    if(works.hatch.broken&&d.circuit<3&&d.aboard(p,contacts[d.circuit])){
      d.circuit++;sound('coin');
    }
    const flowing=d.ready();
    routeWater(p,dt);
    if(!flowing&&d.ready()){
      d.notice=2.6;d.message='Blue + gold online · Ride the shuttle';sound('heart');
    }
    if(!d.pierOpen&&d.ready()&&(d.aboard(p,lift)||d.aboard(p,plaza))){
      d.parkSave.mark('summit');
      d.pierOpen=true;steps[5].broken=false;d.parkSave.save();
      d.notice=1.35;d.message='Both supplies online · Lift or plaza spillway';sound('heart');
    }
    if(d.staffOpen&&d.deployed<1)deploy(Math.min(1,d.deployed+dt/1.6));
    d.basinShot=Math.max(0,d.basinShot-dt);
    if(d.water)d.fill=clamp(d.fill+dt/4);
    syncBasin(p);
    const shuttle=wing.advance(p,dt,steer);
    if(shuttle)return shuttle;
    wheel(p,dt);sky.advance(p,dt);
    if(wing.returned){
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
      move(p,lift,t===1?height:lift.dock+(height-lift.dock)*t*t*(2.55-1.55*t));
      if(t===1){d.ascent=0;if(aboard)return 'brake'}
    }else if(lift.h>lift.dock){
      d.away=d.aboard(p)?0:d.away+dt;
      if(d.away>2)d.returning=true;
      if(d.returning){move(p,lift,Math.max(lift.dock,lift.h-10*dt));if(lift.h===lift.dock)d.returning=false}
    }
    if(d.ride)return d.rideStep(p,dt,steer);
  };
  d.constrain=(p,oldZ,dt,oldX=p.x)=>{
    if(d.launch)return;
    d.limitCable(p,dt);
    if(p.z>=36&&p.x>=-122||sky.overhead(p)||entry.inTrail(p))return false;
    if(works.inside(p)&&d.water&&p.y>=11.99)return false;
    const west=wing.constrain(p,oldX,oldZ,d.power,d.water);
    if(west)return west==='slide';
    if(oldX<=-100&&p.z> -18)p.x=-100.01;
    if(p.z< -18)p.x=Math.min(-61,p.x);
    p.z=Math.max(-151,p.z);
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

    if(d.ready()&&p.z> -90&&p.z< -85&&Math.abs(p.x-lift.x)<1.83&&p.y>=height-.4&&p.y<=height+.38&&p.vy<0){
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
    if(d.transit?.finale)return ['Finale lift · Going up',null];
    if(d.aboard(p,finale))return [d.liftLock()||'Spin · Ride the finale lift',finale];
    if(d.wheelShot)return ['Sun Wheel online · Jump to skip',null];
    if(d.basinShot)return ['Central Basin filling · Jump to skip',null];
    if(d.notice)return [d.message,null];
    if(d.ride)return [d.ride>.6&&d.ride<.82?'Jump for gold or grind the rail':'Lean left or right for coins',null];
    if(d.launch)return ['Canyon Passage ahead',null];
    if(d.across)return d.opened?['Gateway open · Explore the landing',null]:['Spin · Unlock the gateway',gate];
    if((p.z>=37&&p.x>=-122||entry.inTrail(p))&&!wing.ride)return entry.hint(p);
    if(!wing.ride&&sky.overhead(p))return sky.hint(p);
    if(!wing.ride&&works.inside(p))return works.hint(p);
    if(wing.ride||p.x<=-100)return wing.objective(p);
    if(!d.installed&&!d.carrying&&near(p,d.battery)<1.96&&Math.abs(p.y-d.battery.y)<.55)
      return ['E · Pick up the battery',d.battery];
    if(p.x> -61){
      if(d.carrying==='battery')return p.z> -10?['Drop to the service lane',{x:-37,z:-12}]:['Return to the power bank',d.bank];
      if(!d.installed){
        if(d.battery.y<3.6)return ['Find the dropped battery',d.battery];
        if(p.x< -51&&p.z> -4&&p.z<6)return ['← Crates   •   Cabanas →',null];
        if(p.x< -51&&p.z<=-4)return ['Jump up the crates',district.crates[0]];
        if(p.z>=6&&p.x< -43)return ['Follow the ramp',district.roofs[0]];
        if(p.z>4)return ['Jump across the roofs',district.roofs[2]];
        return ['Battery · Service shelf',d.battery];
      }
      return ['Back to Power Plaza',d.bank];
    }
    if(p.z>29&&d.power&&!wing.returned)return ['Return to Basin Plaza',{x:-78,z:56}];
    if(p.z>29)return ['Power Plaza',{x:-80,z:28}];
    if(p.z>25)return ['Entrance steps',{x:-80,z:19}];
    if(p.z>16&&p.y<.85)return ['Entrance steps',{x:-80,z:19}];
    if(p.z>8&&p.y<1.75)return ['Entrance steps',{x:-80,z:12}];
    if(!d.installed){
      if(d.carrying==='battery')return ['E · Insert the battery',d.bank];
      if(d.battery.x<=-61)return ['Find the dropped battery',d.battery];
      return ['Towel Court · Find the battery',{x:-58,z:1}];
    }
    if(!d.connected)return d.transfer?.kind==='insert'?['Plugging in…',null]:d.carrying==='plug'?[d.taut?'Cable taut · Go around the pump':'E · Plug into the outlet',d.outlet]:d.cableCue(p)||['E · Take the cable',d.bank];
    if(!d.power)return ['Start the power station',breaker];
    if(!wing.returned&&p.x> -100&&p.z> -18)return ['Back through the arch · Gate 1',{x:-80,z:47}];
    if(d.fuse&&d.pressure&&p.x> -100&&p.z> -18&&p.y<6.98)return ['Back through the arch · Basin Plaza',{x:-80,z:47}];
    if(p.x> -100&&p.z> -18&&p.y<6.98)return ['Board the striped lift',lower];
    if(!d.water)return wing.objective(p);
    if(d.staffOpen&&d.aboard(p,bridge))return ['Drop into Power Plaza',point(17.5,-13)];
    if(p.z> -48){
      if(p.x> -71&&p.z< -34)return ['Climb the yellow steps',bankSteps.find(b=>b.h>p.y+.1)||point(11,-50)];
      if(p.y<7&&p.z< -38)return ['Jump onto the low end of the ramp',point(-13,-43)];
      if(p.y<7&&p.z< -30)return ['Jump onto the first float or dash along the buoys',floats[0]];
      if(Math.abs(p.z-ramp.z)<=2&&p.x>=-94&&p.x< -88)return ['Follow the ramp to the rest stop',rest];
      const i=crossing.findIndex(b=>d.aboard(p,b));
      return ['Cross the pontoons',crossing[i+1]||point(7,-50)];
    }
    if(!d.staffOpen&&near(p,staff)<5)return ['Spin · Open the bridge to Power Plaza',staff];
    if(!d.fuse||!d.pressure)return ['Filter Works · '+(d.fuse?'Pressure missing':d.pressure?'Power missing':'Restore power and pressure'),point(-23,-56,12)];
    if(p.z> -64){
      if(!d.court)return ['Staff bridge · Gate 3 via Basin Plaza',bridge];
      return d.aboard(p,service)?['Step forward at the top',terrace]:['Skywalk · Board the service lift',service];
    }
    if(!d.skyDone&&p.z<=-78)return ['Jump back to the boardwalk',steps[0]];
    if(!d.skyDone)return ['Ride the striped Skywalk lift',sky.lift];
    if(p.z> -90&&p.y<19.1)return ['Swim to the striped steps',p.x< -79?steps[0]:steps[4]];
    if(!d.ferryFlow)return ['Spin · Open blue sluice 1',steps[0]];
    if(sluices[0].fill<1)return ['Wait for the ferry to rise',steps[1]];
    if(d.ascent)return ['Going up!',null];
    if(p.y>=height-.1)return ['Jump into the slide',path(0)];
    if(p.z> -78)return d.pierOpen?['Take the return pier',steps[5]]:['Drop to the blue landing',steps[0]];
    if(d.aboard(p,steps[0]))return ['Catch the ferry',steps[1]];
    if(d.aboard(p,steps[1]))return ['Ride right · Jump to the island',steps[2]];
    if(!d.liftFlow)return ['Spin · Open gold sluice 2',steps[2]];
    if(!d.ready())return ['Wait for the lift float',steps[3]];
    if(d.aboard(p,plaza)&&d.ready()){
      if(near(p,d.spillSwitch)<2.5)return ['Spin · Spillway to Basin Plaza',d.spillSwitch];
      return ['Launch lift east · Plaza spillway at centre',d.spillSwitch];
    }
    if(d.aboard(p))return ['Spin · Launch the lift',null];
    if(d.aboard(p,retry))return ['Jump at the striped wall · Kick left',kickWall];
    if(d.aboard(p,steps[2]))return ['Board the gold shuttle',steps[3]];
    if(d.aboard(p,steps[3]))return [steps[3].z< -86.8?'Jump to the yellow ledge':'Ride toward the ledge',retry];
    return ['Wall jump to the launch lift',retry];
  };
  // The archived park has its own milestone sequence. No lifts' feeder
  // steps, islands, ramps or other route hints become compass targets.
  const major=(label,anchor)=>({label,anchor});
  const mainGoals={
    power:major('Restore park power',breaker),palm:major('Restore Palm River'),
    works:major('Repair Filter Works'),court:major('Restore Canopy Court'),
    finale:major('Ride the finale lift',finale),canyon:major('Open Canyon Passage',gate)
  };
  d.majorObjective=()=>d.opened?null:d.across?mainGoals.canyon:!d.power?mainGoals.power:
    !wing.returned?mainGoals.palm:!d.fuse||!d.pressure?mainGoals.works:!d.court?mainGoals.court:
    !d.liftLock()?mainGoals.finale:null;
  return d;
}

// The western loop shares a single river centreline between the current,
// bank collision, floating tubes, camera and water mesh.
function westLoop(park){
  const deck=(x,z,w,d,h,name)=>({x,z,w,d,h,name,demo:true,noClimb:true,thickness:50});
  const bend=deck(-113,-24,26,12,7,'Palm walk');
  const dock=deck(-119,-11.5,14,13,7,'River dock');
  const river={...deck(-165,12,128,48,1,'Lazy river'),surface:6.62};
  const apron=deck(-195,-34,6,50,7,'Beach');
  const court=deck(-216,-32,36,54,7,'Spray court');
  const towers=[deck(-216,-20,10,12,13,'Splash fort'),deck(-217,-34,14,12,19,'Jump court'),
    deck(-209,-34,6,12,22.5,'Sky deck'),deck(-185,-46,12,12,34.5,'Chute deck')];
  const walls=[deck(-216,-34,1.5,11,24.5,'Kick wall'),towers[2]];
  for(const b of walls)b.noClimb=false;
  const jets=[[-208,-10,7,-216,-17],[-216,-23,13,-213,-32],[-209,-37,22.5,-200,-45]]
    .map(([x,z,y,tx,tz])=>({x,z,y,tx,tz,r:1.46,speed:18,pulse:0}));
  const platforms=[bend,dock,...towers,walls[0],apron,court,river];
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
  const riverZone=(x,z)=>x>=-229&&x<=-102&&z<=36&&
    (z>=-5||z>=-13&&x<=-126&&x>=-198);
  // A second channel cuts across the inside bend and rejoins upstream of the beach.
  const inlet=[[-145,-3],[-150,7],[-157,8],[-163,4]];
  function branch(x,z){
    let dist=Infinity,best;
    for(let i=1;i<inlet.length;i++){
      const [a,b]=inlet[i-1],dx=inlet[i][0]-a,dz=inlet[i][1]-b,len=Math.hypot(dx,dz);
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)));
      const q={x:a+dx*t,z:b+dz*t,dx:dx/len,dz:dz/len};
      const r=Math.hypot(x-q.x,z-q.z);
      if(r<dist){dist=r;best=q}
    }
    return {...best,dist};
  }
  const shore=(x,z)=>Math.min(nearest(x,z).dist-5,branch(x,z).dist-2.6);
  const bank={...river,h:7,name:'River walk',contains:(x,z)=>riverZone(x,z)&&shore(x,z)>=0};
  platforms.unshift(bank);
  river.wet=(x,z)=>riverZone(x,z)&&shore(x,z)<0;
  // Sample a smooth centreline by distance so bends don't change ride speed.
  const route=[[-180,-46],[-169,-46],[-161,-55],[-149,-51],[-149,-36],[-161,-30],
    [-166,-14],[-150,6],[-151,36],[-144,60],[-124,79],[-100,80]];
  const {path,track}=shortFlumePath(route,u=>34.5-34.1*u**3);
  const wing={shore,inlet,platforms,court,towers,walls,jets,river,bank,loop,course,lap,nearest,riverZone,path,track,short:true,ready:()=>park.water};
  riverDistrict(park,wing);
  wing.clear=()=>{wing.resetDistrict();wing.ride=wing.lean=0;wing.awaitingLanding=wing.returned=wing.beached=false;for(const j of jets)j.pulse=0};
  wing.clear();
  wing.flow=(p,dt)=>{
    const local=branch(p.x,p.z);
    const diverted=park.sluice&&local.dist<2.6&&p.x> -162;
    const q=diverted?local:nearest(p.x,p.z);
    const speed=diverted?8.8:q.x< -208?8:6.4;
    const x=p.x+(q.dx*speed+(q.x-p.x)*.78)*dt;
    const z=p.z+(q.dz*speed+(q.z-p.z)*.78)*dt;
    if(river.wet(x,z)){p.x=x;p.z=z}
    return Math.atan2(-q.dx,-q.dz);
  };
  wing.advance=(p,dt,steer)=>{
    wing.tickDistrict(p,dt);
    for(const j of jets)j.pulse=Math.max(0,j.pulse-dt);
    if(!wing.ride)return;
    const u=wing.ride=Math.min(1,wing.ride+dt*(.055+.055*Math.min(1,wing.ride*3)));
    const q=path(u);
    wing.lean+=(steer-wing.lean)*(1-Math.exp(-10*dt));
    p.x=q.x-Math.cos(q.face)*wing.lean;p.z=q.z+Math.sin(q.face)*wing.lean;p.y=q.y;p.face=q.face;
    if(u===1){
      wing.ride=wing.lean=0;wing.awaitingLanding=true;sound('boost');return 'runout';
    }
    return 'slide';
  };
  wing.constrain=(p,oldX,oldZ,open)=>{
    if(p.x> -100)return false;
    // The outlet occupies a separate bay from Palm Walk. Do not let swimmers
    // cross through its retaining wall into the ride supports.
    if(oldX> -100&&p.z< -30){p.x=-99.8;p.vx=0;return true}
    if(!open||oldX> -100&&(p.z< -29.6||p.z> -18.4)){p.x=-99.99;return false}
    if(p.x< -198&&p.z<=-5&&p.y>=7)wing.beached=true;
    if(park.water&&p.x>=-181.6&&p.x<=-179&&Math.abs(p.z+46)<1.9&&p.y>=34.35&&p.y<35&&p.vy<=0){
      wing.ride=.001;sound('skim');return 'slide';
    }
    return true;
  };
  wing.objective=p=>{
    if(wing.ride)return ['Palm Plunge · Lean left or right',null];
    if(wing.returned&&p.x> -126&&p.z< -16)return ['Back to the rising pontoons',{x:-85,z:-29}];
    if(p.z>35)return ['Return across the footbridge',{x:-197,z:34}];
    if(riverZone(p.x,p.z)){
      if(p.z< -6)return ['Follow the shore to Spray Bay',{x:-208,z:-8}];
      if(p.x< -197&&p.z<6)return ['Jump out at Spray Bay',{x:-208,z:-8}];
      const q=nearest(p.x,p.z);
      return ['Ride the loop to Spray Bay',course(q.s+9)];
    }
    if(p.x> -160)return p.x> -112?['Follow the palm walk',{x:-119,z:-24}]:['Jump into Palm River',{x:-122,z:0}];
    if(p.y<12.9)return ['Stand on the bubbling jet',jets[0]];
    if(!park.catwalk)return ['Spin the catwalk valve',wing.valves[1]];
    if(p.y<18.9)return ['Ride the next spray jet',jets[1]];
    if(p.y<22.4)return ['Wall jump to the high jet',{x:-215,z:-34}];
    if(!park.skyValve)return ['Spin the striped tower valve',wing.valves[2]];
    if(p.y>26&&p.y<28.4&&p.x< -205)return ['Jump back to the first nozzle',wing.balcony];
    if(p.y<28.4)return ['Ride the high jet',jets[2]];
    if(p.y<32.45)return ['Ride the pulsing jets or jump up the steps',wing.corner];
    if(p.y<34.45)return ['Climb to the overlook',{x:-224,z:-61}];
    if(p.z< -52&&p.x< -190)return ['Cross the overlook to Palm Plunge',{x:-186,z:-61}];
    if(!park.water)return ['Jump + Ctrl · Start Palm Plunge',park.controls[1]];
    return ['Step into Palm Plunge',track[0]];
  };
  return wing;
}

// Every solid in these districts supplies the same footprint to the renderer,
// camera and controller. Heights are deck tops, including overhangs.
function riverDistrict(d,w){
  const parts=w.parts=[];
  function add(kind,x,z,width,depth,h,base=0){
    const b={riverPart:true,demo:true,noClimb:true,kind,x,z,w:width,d:depth,h,base,thickness:h-base};
    parts.push(b);return b;
  }
  for(const args of [
    [-229,16,2,42,18],[-102,16,2,42,19],[-165,-13,68,2,17],
    [-128.5,-21,5,18,20],[-113,-31,28,2,19],[-106,-11.5,12,13,17],
    [-235,-35,2,62,29],[-232,-5,6,2,18],[-207,-66,58,2,31],
    [-191,-34.5,2,49,26],[-195,-9.7,6,1,14],
    [-215,36,29,2,16],[-141.5,36,49,2,17],[-103.5,36,3,2,17],
    [-201,47,2,24,16],[-166,47,2,24,16],[-184,58,36,2,16]
  ])add('garden',...args);

  add('sand',-107,-2.5,10,5,7);
  add('shop',-190,12,8,4,13);
  for(const x of [-136,-197]){
    const back=x===-197;
    add('bridge',x,back?25:-2,4,18,9.65,9.18);
    for(const s of [-1,1])add('step',x,(back?25:-2)+s*9.8,4,1.6,8.3);
  }
  w.stones=[-153,-158,-164,-171,-179].map((x,i)=>add('stone',x,-10.45,3.1,2.9,7.45+.28*i));
  w.drums=[-150,-154,-159].map((x,i)=>{
    const b=add('drum',x,11,2.6,2.6,7.48,6.8);
    b.goal=[5.35,5.9,5.2][i];return b;
  });
  w.pool={x:-184,z:46,w:26,d:16,h:-4,surface:6.62};
  add('pool',-184,46,26,16,-4,-5);
  add('sand',-184,37,34,2,7,-5);
  add('sand',-184,55.5,34,3,7,-5);
  for(const x of [-199,-169])add('sand',x,46,4,16,7,-5);
  w.partition=add('partition',-184,46,26,.55,7.55,1.3);
  for(const [i,x] of [-176,-185,-194].entries()){
    const y=8.6+2.2*i;
    add('board',x,39,4,4,y,y-.4);
    add('support',x,37.5,4,1,y-.4,7);
    for(let k=0;k<=i;k++)add('step',x,36-k*2,4,2,y-1.1*(k+1),7);
  }
  for(const x of [-173,-195])add('step',x,53,4,2,6.02,-4);
  add('foam',-132,12,4,4,9);
  const ramp=add('chute',-136,12,4,2.8,9,7);
  ramp.topAt=x=>Math.max(7,Math.min(9,9+(x+134)*.5));
  w.pads=[[-144,11,-140,12],[-140,12,-132,12]].map(([x,z,tx,tz])=>
    ({x,z,tx,tz,y:7,r:1.06,speed:12,travel:1,pulse:0}));
  w.launchers=[...w.jets,...w.pads];
  w.shades=[[-230,-14],[-230,-44],[-204,-54]].map(([x,z])=>add('shade',x,z,5,5,10.165,9.835));
  add('walk',-226,-20,10,4,13,12.42);
  add('step',-228,-26,6,5,9);
  add('step',-228,-30,6,3,11);
  add('step',-228,-34,6,5,13);
  add('step',-226,-35,3,3,15.5);
  w.valves=[['sluice',-129,-10.65,7],['catwalk',-229.5,-20,13],['skyValve',-209,-30.5,22.5]]
    .map(([key,x,z,y])=>({key,x,z,y}));
  for(const v of w.valves){
    const edge=v.key==='catwalk';
    add('housing',v.x,v.z,edge?.52:2.1,edge?2.1:.52,v.y+2.22,v.y);
  }
  // Two lanes share landings. The steps stay usable throughout the pulse cycle.
  const stage=(x,z,width,depth,h,kind='stage')=>add(kind,x,z,width,depth,h,h-.65);
  add('sand',-213,-62,42,6,7);
  add('sand',-185,-58,14,14,7);
  add('garden',-178,-58,2,14,30);
  w.balcony=stage(-200,-46,10,12,28.5);
  stage(-213,-45,7,6,30.5);
  w.corner=stage(-225,-48,10,12,32.5);
  w.prize=stage(-232,-50,4,6,37.7,'prize');
  w.stairs=Array.from({length:4},(_,i)=>stage(-207-4*i+(i===3?.5:0),-51,i===3?3:4,6,29.5+i,'stair'));
  stage(-225,-56,10,4,33.5,'stair');
  w.lookout=stage(-206,-61,48,6,34.5);
  stage(-186,-55,8,6,34.5);
  w.side=stage(-215,-56,9,4,34.5,'prize');
  // Catch a missed pulse below the jet lane. Climb back at the first nozzle.
  stage(-212.5,-45,15,6,27.3,'catch');
  w.pulses=[[-203,-213,28.5],[-215,-225,30.5]].map(([x,tx,y],i)=>{
    const phase=()=>d.clock*Math.PI/1.5+i*Math.PI;
    return {x,z:-45,y,tx,tz:-45,speed:13,travel:1.11,r:1.23,pulse:0,
      strength:()=>.5+.5*Math.sin(phase()),enabled:()=>Math.sin(phase())>0};
  });
  w.launchers.push(...w.pulses);
  w.sweep={x:-208,z:-61,r:3.35,angle:0};
  w.platforms.unshift(...parts.sort((a,b)=>b.h-a.h));
  w.targets=[[-146,14],[-140,8],[-134,16]].map(([x,z])=>({x,z,y:7}));
  w.pressure=()=>Number(d.catwalk)+Number(d.skyValve);
  w.jets[2].enabled=()=>w.pressure()===2;
  w.spin=(p,jet=null)=>{
    const close=b=>jet?jet===b:Math.hypot(b.x-p.x,b.z-p.z)<2.4&&Math.abs(b.y-p.y)<1.6;
    const valve=w.valves.find(close);
    if(valve&&!d[valve.key]){
      d[valve.key]=true;d.notice=2;
      d.message=valve.key==='sluice'?'Inlet open · Follow the drums':'Spray Bay pressure · '+w.pressure()+'/2';
      sound(w.pressure()===2?'boost':'heart');return true;
    }
    const target=w.targets.find(close);
    if(!target||target.lit)return false;
    target.lit=true;
    if(w.targets.every(t=>t.lit)){w.show=5;sound('welcome')}else sound('heart');
    return true;
  };
  function settle(p){
    for(const b of w.drums){
      const z=11+(b.goal-11)*w.open;
      if(p&&d.aboard(p,b))p.z+=z-b.z;
      b.z=z;
    }
  }
  w.restore=()=>{
    if(d.water)d.catwalk=d.skyValve=true; // pre-valve checkpoints
    w.open=Number(d.sluice);settle();
  };
  w.resetDistrict=()=>{
    for(const v of w.valves)d[v.key]=false;
    for(const t of w.targets)t.lit=false;
    w.open=w.show=0;settle();
  };
  w.tickDistrict=(p,dt)=>{
    if(d.sluice&&w.open<1){w.open=Math.min(1,w.open+dt*.5);settle(p)}
    if(w.show>0&&(w.show-=dt)<=0)for(const t of w.targets)t.lit=false;
    if(p.vy===0&&Math.abs(p.z-ramp.z)<1.35&&p.x>=-138&&p.x< -134&&Math.abs(p.y-ramp.topAt(p.x))<.05){
      p.vx=-9;p.face=-Math.PI/2;
    }
    if(!w.jets[2].enabled()&&Math.hypot(p.x+209,p.z+37)<2&&p.y>=22.4&&p.y<23&&!d.notice){
      d.notice=2;d.message=d.catwalk?'Spin the striped tower valve':'Spin the catwalk valve';
    }
    for(const j of w.pulses)j.pulse=Math.max(0,j.pulse-dt);
    const arm=w.sweep;
    arm.angle=d.clock*1.45;
    const sx=p.x-arm.x,sz=p.z-arm.z;
    if(p.y>=34.49&&p.y<35.15&&Math.hypot(sx,sz)<arm.r&&Math.abs(sx*Math.sin(arm.angle)-sz*Math.cos(arm.angle))<.24){
      p.vz+=Math.sign(sx||1)*dt*68;
    }
    const a=d.clock*1.7,dx=p.x+224,dz=p.z+20;
    if(!d.catwalk&&p.y===13&&Math.hypot(dx,dz)<2.55&&Math.abs(dx*Math.sin(a)-dz*Math.cos(a))<.22)
      p.vx+=Math.sign(dx)*dt*45;
  };
}

// West of Pump Deck. Use the same solids for the camera, collision and scenery.
function filterWorks(d){
  const blocks=[];
  function slab(name,x,z,w,depth,h,base=12){
    const b={name,x,z,w,d:depth,h,base,thickness:h-base,demo:true,riverPart:true,noClimb:true};
    blocks.push(b);return b;
  }
  const inside=p=>p.x<=-100&&p.x>=-141&&p.z<=-49&&p.z>=-96;
  slab('Floor',-120.5,-72.5,41,47,12,0);
  slab('Wall',-140.5,-72.5,1,47,32,0);
  slab('Wall',-120,-95.5,40,1,32,0);
  slab('Wall',-100.5,-80,1,32,32,0);
  slab('Rail',-120,-49.4,40,.8,29,0);
  const spring={home:{x:-130,z:-63,h:12},phase:.1,range:.34,kind:'spring',respawn:2.5,dx:0,lane:0};
  slab('Foot',-130,-70,12,8,16);
  slab('Kick',-133,-70,1.5,8,22).noClimb=false;
  const tower=slab('Kick',-125,-70,5,8,19.5);
  tower.noClimb=false;
  // The catwalk doubles as the ceiling. Only the centre tile breaks.
  slab('Wall',-130,-74.5,20,1,19.5);
  slab('Wall',-120.5,-80,1,12,19.5);
  slab('Wall',-120.5,-93,1,4,19.5);
  const door=slab('Door',-120.5,-88.5,1,5,19.5);
  slab('Deck',-134,-85,12,20,19.5,19);
  slab('Deck',-121.5,-85,3,20,19.5,19);
  slab('Deck',-125.5,-76.5,5,3,19.5,19);
  slab('Deck',-125.5,-89,5,12,19.5,19);
  const hatch=slab('Hatch',-125.5,-80.5,5,5,19.5,19);
  slab('Perch',-137,-78,5,5,14.25);
  const guard={home:{x:-131,z:-85,h:12,w:10,d:7},phase:.3,kind:'armour',range:2.2,hunts:true};
  const contacts=[[-132,-80],[-136,-88],[-130,-91]].map(([x,z])=>slab('Contact',x,z,3.6,3.6,12,11.9));
  const rotor=slab('Rotor',-110,-67,4.5,4.5,14,13.4);
  const ledge=slab('Landing',-110,-79,6,4.5,15.5);
  const step=slab('Step',-105,-84,4,4,16.8);
  slab('Pump',-109,-89,6,6,18);
  blocks.sort((a,b)=>b.h-a.h);
  const f={blocks,inside,spring,guard,door,hatch,contacts,rotor,ledge};
  f.resetRide=()=>{f.riding=f.carried=f.crossed=false;d.wheelShot=0;f.cooldown=0};
  f.clear=()=>{
    f.resetRide();f.angle=f.fan=0;door.broken=hatch.broken=f.bounced=false;
    rotor.x=-110;rotor.z=-67;
  };
  f.restore=()=>{door.broken=d.fuse;hatch.broken=f.bounced=d.fuse||d.circuit>0};
  f.crack=()=>{
    if(!f.bounced){d.message='Bounce on the spring to release the latch';d.notice=2;return false}
    hatch.broken=true;return true;
  };
  f.finish=()=>{
    door.broken=d.fuse;
    d.notice=2;d.message=d.fuse?'Power online · Return hatch open':'Pressure online · Find the relay';
    if(d.fuse&&d.pressure){
      d.message='Both lines live · Sun Wheel and staff bridge open';
      if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)d.wheelShot=3.4;
    }
    d.parkSave.save();
  };
  f.tick=(p,dt)=>{
    d.wheelShot=Math.max(0,d.wheelShot-dt);
    // Reaching the catwalk by any route releases the latch, so the hatch no longer
    // depends on having stomped the spring first (a spin can also remove the spring).
    if(inside(p)&&p.x< -120&&p.y>=19.4)f.bounced=true;
    if(!d.water)return;
    const aboard=d.aboard(p,rotor);
    f.angle+=dt*.84;
    const x=-110+4*Math.sin(f.angle),z=-71+4*Math.cos(f.angle);
    if(aboard){
      p.x+=x-rotor.x;p.z+=z-rotor.z;
      // Register the two ends in sequence so a hop from the recovery floor
      // onto the outgoing edge cannot stand in for the crossing.
      if(z>=-70)f.riding=true;
      if(f.riding&&z<=-72)f.carried=true;
    }
    rotor.x=x;rotor.z=z;
    if(f.carried&&d.aboard(p,ledge))f.crossed=true;
    if(inside(p)&&p.y<=12.01)f.riding=f.carried=f.crossed=false;
    // The orange sweeper only covers the centre aisle. Both alcoves are safe.
    f.fan+=dt*1.6;f.cooldown=Math.max(0,f.cooldown-dt);
    const dx=p.x+115,dz=p.z+56;
    if(!f.cooldown&&p.y>=12&&p.y<12.9&&Math.hypot(dx,dz)<4.8&&Math.abs(dx*Math.sin(f.fan)+dz*Math.cos(f.fan))<.49){
      f.cooldown=.8;p.vz=dx>0?-9:9;p.vx=dz>0?6:-6;sound('rail');
    }
  };
  f.hint=p=>{
    if(p.x< -121&&p.z< -75&&p.y<19){
      if(d.fuse)return ['Exit through the green hatch',door];
      if(!guard.dead)return ['Stomp the shield guard',guard.home];
      return d.circuit<3?['Light contacts · '+d.circuit+' / 3',contacts[d.circuit]]:['Spin the relay',d.controls[3]];
    }
    if(p.x> -120&&p.z< -65&&d.pressure)
      return ['Return down the service aisle',{x:-117,z:-60}];
    if(!d.pressure&&(p.x> -120&&p.z< -62||d.fuse)){
      if(f.crossed)return p.y<16.7?['Jump to the side ledge',step]:['Ground pound the pump',d.controls[2]];
      if(f.carried)return ['Jump to the striped ledge',ledge];
      if(f.riding)return ['Ride to the far side',ledge];
      return ['Board at the yellow arrow',{x:-110,z:-67}];
    }
    if(!d.fuse){
      if(p.y>=19.4&&p.x< -120)return [hatch.broken?'Drop into the relay room':'Dive through the cracked hatch',hatch];
      if(p.y>=15.9&&p.x< -121)return ['Wall kick to the catwalk',tower];
      return [spring.dead?'Spring recharging · Stand clear':'Bounce on the spring',spring.home];
    }
    return ['Return to the staff bridge',{x:-98,z:-56}];
  };
  return f;
}

// Two high runs share the park footprint. Thin awnings catch downward motion
// only, so the recovery lanes underneath never trap a jumping player.
function skywalk(d,terrace){
  const blocks=[];
  function deck(kind,x,z,w,depth,h){
    const b={kind,x,z,w,d:depth,h,base:h-.6,thickness:.6,oneWay:true,
      demo:true,riverPart:true,noClimb:true};
    blocks.push(b);return b;
  }
  const lift=deck('lift',-84,-73,6,7,terrace.h);
  const start=deck('walk',-93,-73,12,10,50);
  const shades=[-105,-114,-123].map(x=>deck('shade',x,-73,6.8,7,50));
  const bend=deck('walk',-137,-73,16,12,50);
  const recovery=deck('catch',-114,-67.5,44,26,44.5);
  for(let i=0;i<3;i++)deck('retry',-101-i*3,-78,3,4,48.65-1.35*i);
  // The high line rejoins before the river crossing.
  const awnings=Array.from({length:6},(_,i)=>deck('circuit',-96-i*6.8,-64+Math.sin(i*Math.PI/5)*5,5.8,5.8,51.2+Math.min(i,5-i)*1.15));
  const bridge=deck('bridge',-140,-34,8,66,50);
  const court=deck('court',-144,10,29,22,50);
  const overlook=deck('walk',-167,10,17,16,50);
  const slope=deck('slope',-168,-11,10,26,50);
  slope.topAt=(x,z)=>50-6*Math.max(0,Math.min(1,(2-z)/26))+.032*Math.max(0,Math.abs(x+168)-2)**2;
  const runout=deck('walk',-168,-30,14,12,44);
  const pads=[-46,-61,-77].map(z=>deck('dash',-168,z,10,8,44));
  const net=deck('catch',-168,-54,20,64,38.6);
  for(const b of [runout,...pads]){
    for(let i=0;i<3;i++)deck('retry',-161,b.z-2.9+i*2.9,4,2.9,42.65-i*1.35);
  }
  const turn=deck('walk',-168,-93,14,14,44);
  const home=deck('bridge',-130,-96,62,8,44);
  const finish=deck('walk',-88,-96,22,9,44);
  const drop=deck('walk',-80,-85,6,13,44);
  const stairs=Array.from({length:15},(_,i)=>deck('stairs',-128+i*1.30,12,1.3,5,48-2*i));
  const s={blocks,lift,start,shades,bend,bridge,court,overlook,slope,runout,pads,finish,turn,net,stairs,awnings,recovery,
    enemies:[{home:court,dx:3,lane:5,phase:1,range:4},{home:court,kind:'flyer',dx:-8,lane:-3,phase:.1,range:3}],
    stops:[
      ['skywalk','Skywalk',start,{x:-92,y:50,z:-73},a=>a.combined],
      ['canopy','Skywalk court',court,{x:-140,y:50,z:3},a=>a.canopy],
      ['runout','Dash course',runout,{x:-168,y:44,z:-30},a=>a.downhill],
      ['return','East overlook',turn,{x:-168,y:44,z:-93},a=>a.skyDone]
    ]};
  s.trails=trail=>{
    trail('canopy',[-66,-56,-46,-36,-26,-16,-6,4].map(z=>[-140,50.8,z]));
    trail('circuit',awnings.flatMap((b,i)=>(i===3?[-1.4,0,1.4]:[0]).map(v=>[b.x,b.h+.86,b.z+v])));
    trail('bank',[0,-4,-8,-12,-16,-20,-24].map(z=>[-168,slope.topAt(-168,z)+.8,z]));
    trail('air',pads.flatMap((b,i)=>{
      const front=i?pads[i-1].z-4:-36;
      return [.25,.5,.75].map(t=>[-168,44.8+Math.sin(Math.PI*t)*3,front+(b.z+4-front)*t]);
    }));
    trail('eastbound',[-157,-145,-133,-121,-109,-97].map(x=>[x,44.8,-96]));
  };
  const retries=blocks.filter(b=>b.kind==='retry'&&b.x===-161);
  const live=()=>d.combined&&d.fuse&&d.pressure;
  s.restore=()=>{
    if(d.skyDone)s.cleared=pads.length;
    for(const b of stairs)b.broken=!d.canopy;
    // Safety nets unfold with the ride, out of reach from Palm Plunge.
    net.broken=!live();
    for(const b of retries)b.broken=net.broken;

    home.broken=finish.broken=drop.broken=!d.skyDone;
  };
  s.clear=()=>{
    d.canopy=d.downhill=d.skyDone=false;s.ride=s.cleared=0;
    lift.h=terrace.h;lift.base=lift.h-.6;
    s.restore();
  };
  s.onSlope=p=>Math.abs(p.x-slope.x)<=5&&p.z<=2&&p.z>=-24&&Math.abs(p.y-slope.topAt(p.x,p.z))<.06;
  s.overhead=p=>live()&&p.x<=-76&&p.x>=-190&&p.z> -110&&p.z<27&&
    (p.y>=36||d.aboard(p,lift)&&s.ride>0||d.canopy&&p.x> -130&&p.x< -103&&Math.abs(p.z-12)<3&&p.y>=16);
  s.advance=(p,dt)=>{
    const rider=d.aboard(p,lift);
    if(live()&&rider&&Math.hypot(p.x-lift.x,p.z-lift.z)<2.25&&s.ride===0)s.ride=.001;
    if(s.ride){
      s.ride+=dt;
      if(s.ride>=10)s.ride=0;
      const t=Math.max(0,Math.min(1,(s.ride-.7)/3,(10-s.ride)/3));
      lift.h=terrace.h+(50-terrace.h)*t*t*(3-2*t);lift.base=lift.h-.6;
      if(rider)p.y=lift.h;
    }
    shades.forEach((b,i)=>{
      const held=d.aboard(p,b);
      const t=.5+.5*Math.cos(d.clock*1.36+i*Math.PI);
      const depth=3.6+4.4*t,z=-76.8+depth/2;
      // Retract toward the fixed blue edge, carrying anyone on the fabric.
      if(held&&p.z> -74)p.z=-74+(p.z+74)*(depth-2.8)/(b.d-2.8);
      b.z=z;b.d=depth;
    });
    if(!live())return;
    if(!d.canopy&&d.aboard(p,court))d.canopy=true;
    if(d.canopy&&!d.downhill&&d.aboard(p,runout))d.downhill=true;
    // Returning along a catch deck cannot substitute for the three landings.
    if(d.downhill&&s.cleared<pads.length&&d.aboard(p,pads[s.cleared])){
      s.cleared++;sound('coin');
    }
    if(d.downhill&&s.cleared===pads.length&&!d.skyDone&&d.aboard(p,turn)){
      d.skyDone=true;d.notice=2;d.message='East bridge open · Follow the blue channel';sound('boost');
    }
    s.restore();
  };
  s.hint=p=>{
    if(d.aboard(p,lift)&&s.ride)return ['Step west at the top',start];
    if(p.z>7&&p.x> -130)return ['Staff stairs · Drop to Palm River',stairs.at(-1)];
    if((p.z< -87||p.x> -99&&p.z< -78)&&d.skyDone)return p.x< -94?['Take the east bridge',finish]:['Drop to the lagoon',drop];
    if(p.x< -156&&p.z< -24){
      if(!d.canopy)return ['Visit the picnic court first',court];
      if(!d.downhill)return ['Start on the downhill landing',runout];
      if(p.y<43.99)return ['Climb the striped steps on the east side',{x:-161,z:Math.max(-75,p.z)}];
      if(s.cleared===pads.length)return ['Jump to the east bridge',turn];
      return ['Jump · Dash · Jump again  '+s.cleared+'/3',pads[s.cleared]];
    }
    if(p.x< -157)return ['Ground pound and hold Slide downhill',runout];
    if(p.z>=-1)return ['Cross the picnic court to the lookout',overlook];
    if(p.y<49.99&&p.z< -50)return ['Climb back at the striped end',{x:-107,z:-78}];
    if(p.x< -129)return ['Follow the high bridge to Canopy Court',court];
    if(p.y>51&&p.z> -68)return ['Sky Circuit · Follow the high awnings',awnings.find(b=>b.x<p.x-3)||bend];
    return ['Cross the sunshades near the blue edge',bend];
  };
  return s;
}

// The entry switchbacks occupy the hillside south of the existing rides.
function hillside(d){
  const blocks=[];
  function bed(kind,x,z,w,depth,h,base=-5){
    const b={kind,x,z,w,d:depth,h,base,thickness:h-base,noClimb:true,riverPart:true,demo:true};
    blocks.push(b);return b;
  }
  const path=(...a)=>bed('path',...a);
  const ridge=(x,z,w,depth,h=17)=>bed('ridge',x,z,w,depth,h);
  path(-80,231,24,26,0);
  path(-80,214,20,8,1);
  const bend=path(-80,198,20,24,2);
  path(-62,195,16,16,2);
  const lookout=path(-41.5,195,25,16,4.65);
  const lip=path(-37,177.5,16,19,4.65);
  const dive=bed('pool',-37,156,16,24,.5);dive.surface=4.55;
  const fence=bed('mesh',-37,156,16,.65,17,4.08);
  const beach=path(-37,136,16,16,4.65);
  const lane=path(-57.5,136,25,16,4.65);
  const run=path(-80,139,20,30,4.65);
  const gap=path(-80,120.2,20,7.6,.55);
  const landing=path(-80,112.2,20,8.4,3.25);
  for(let i=0;i<3;i++)path(-86,118+i*2.3,4,2.3,1.55+i*1.03);
  // A short staircase on the other side lets beginners climb out forward.
  for(let i=0;i<2;i++)path(-73,120-i*2,3,2,1.45+i*.9);
  path(-64,112,12,8,3.25);
  path(-64,106,12,4,2);
  path(-64,101,12,6,1);
  ridge(-80,246,28,4);ridge(-92,215,4,58);ridge(-68,224,4,42);
  ridge(-48,206,44,6);ridge(-72,170.5,54,33,23);
  ridge(-58,149,26,10);ridge(-26,166,6,86,21);
  ridge(-49.5,126,41,4);ridge(-64,122,12,4);
  ridge(-92,131,4,46,21);ridge(-80,106,20,4,21);
  ridge(-56,114,4,20);ridge(-64,118,12,4);
  bed('roof',-37,178,16,12,13,11);
  bed('roof',-64,111,12,10,13,11);
  // Broad plaza, with a real swimming pocket cut out of the paving.
  const plaza=path(-65.5,75,37,58,0);
  path(-94,95,20,18,0);path(-94,60,20,28,0);
  const wave=bed('pool',-94,80,20,12,-3.5);wave.surface=-.16;
  path(-111,75,14,58,0);
  const spillway=bed('spillway',-97,68,5,12,6.45);
  spillway.topAt=(_,z)=>spillway.h-(z-spillway.z+spillway.d/2)*.5;
  ridge(-120,61,4,32,25);ridge(-120,93,4,22,25);bed('roof',-120,79.5,4,5,25,15);
  // Gate 3's mouth (z 65..75) is cut through the east wall.
  ridge(-44,54.5,6,21,25);ridge(-44,80,6,10,25);ridge(-44,104,6,18,25);
  // The aqueduct intake turns behind the wheel foundation.
  ridge(-48,84,2,2,16);ridge(-48,96,2,2,16);
  path(-38.5,90,17,10,0);path(-35.5,104,11,18,0);
  ridge(-25,94,10,18,22);ridge(-5,102.5,30,1,22);
  ridge(-17.5,115,59,4,24);ridge(6,106,4,14,24);
  const climb=bed('wheelBank',-20,108,20,10,6);
  climb.run=19;climb.topAt=x=>6*Math.max(0,Math.min(1,(x-climb.x)/climb.run+.5));
  const intake=path(-3,108,14,10,6);
  bed('roof',-1,108,10,10,16,13);
  path(-44,70,6,10,0);
  // Door-frame flanks, as at Gate 2, so nobody slips round the shutter's ends.
  ridge(-48,64,2,2,16);ridge(-48,76,2,2,16);
  ridge(-94,105,48,2,21);ridge(-52,105,12,2);
  // The north wall now leaves a 10-wide mouth at x -62..-52 for Gate 2.
  ridge(-65,44,6,4,20);ridge(-49.5,44,5,4,20);
  // Door-frame flanks, like Gate 1's, so nobody can walk round the shutter.
  ridge(-63,48.5,2,5,16);ridge(-51,48.5,2,5,16);
  ridge(-118,43.5,2,15);ridge(-104,43.5,4,15);
  bed('panel',-68,69,12,4,7);
  const gates=[[-111.5,49],[-57,49],[-50,70],[-50,90]].map(([x,z],i)=>
    bed('gate',x,z,i===0?11:i<2?10:2,i<2?2:10,16,0));
  // The first covered mouth climbs to the south bank of Palm River.
  const ramp=path(-111.5,45,11,12,7);
  ramp.kind='gateRamp';ramp.topAt=(_,z)=>7*Math.max(0,Math.min(1,(50.75-z)/11.5));
  const riverTop=path(-111.5,37.5,11,3,7);
  ridge(-96,44,12,4,22);
  // Gate 2 trail. Ground-level lanes on the empty east side of the park lead
  // from the north wall around the Power Plaza wing, then climb a long ramp onto
  // the existing relay court. The way back is the existing staff bridge, which
  // now opens by itself after both repairs.
  const trunk=-20;
  path(-57,37.5,10,17,0);path(-38.5,24,47,10,0);path(trunk,-9.5,10,77,0);
  path(-22.5,-52,15,8,0);
  const rise=bed('ramp',-45,-52,30,8,12);
  rise.topAt=x=>12*Math.max(0,Math.min(1,(-30-x)/28));
  ridge(-42,-57,36,2,22);ridge(-14.5,-57,3,2,15);ridge(-44.5,-47,31,2,15);
  ridge(-27,-33,4,30,9);ridge(-27.5,18.5,5,1,15);
  ridge(-14,-13.5,2,89,9);ridge(-51,36,2,14,9);ridge(-38.5,30,27,2,9);
  // Gate 3 turns south around a planted shoulder, then east up the bank.
  // The north bank isolates the return and the Gate 2 path behind it.
  const sun=d.sun,{exit}=sun;
  ridge(-10,32.5,74,7,18);
  ridge(-38.5,50.5,5,29,18);
  path(-34,70,14,10,0);path(-31.5,80,9,10,0);
  ridge(-38.5,80,5,10,17);ridge(-21.5,63.5,11,23,18);
  const bank=bed('wheelBank',-21.5,80,11,10,sun.floor);
  bank.run=bank.w-1;bank.topAt=x=>bank.h*Math.max(0,Math.min(1,(x-bank.x)/bank.run+.5));
  const forecourt=path(2,78,36,40,sun.floor);
  ridge(-33,85,6,2,18);ridge(-23,87,14,4,18);ridge(-18,93.5,4,9,16);
  ridge(2,100,40,4,20);ridge(22,69,4,66,32);
  // The rim stands in front of a high rock spine. Its sole pass is the
  // upper landing, which turns north over the swimming pocket.
  const jamb=exit.x-exit.w/2;
  ridge((-16+jamb)/2,55,16+jamb,6,32);
  ridge((20+jamb+exit.w)/2,55,20-jamb-exit.w,6,32);
  const overlook=path(exit.x,58,exit.w,12,exit.h);
  const canopyPool=bed('pool',2,44,36,16,3);canopyPool.surface=6.4;
  const level=canopyPool.surface+.1;
  const deck=(x,z,w,depth)=>bed('deck',x,z,w,depth,level,canopyPool.h);
  const courtDecks=[deck(14,40,10,6),deck(6.5,40,5,3),deck(0,43,8,12)];
  // The charged fifth jump + double + dash + double reaches 8.89.
  // Raise only the last span so the rest stays just above the water.
  const ledge=path(-15,44,2,16,10);
  const span=bed('returnSpan',-9,46,10,5,ledge.h,canopyPool.h);
  span.run=span.w-1;
  span.topAt=x=>level+(span.h-level)*Math.max(0,Math.min(1,(span.x-x)/span.run+.5));
  path(-26,46,20,10,0);path(-31.5,58,9,14,0);
  ridge(-26,38.5,20,5,18);ridge(-21.5,51.5,11,1,18);
  // x0,x1,z0,z1 footprints of the lanes. Everything inside skips the old Power Plaza clamps.
  const lanes=[[-62,-52,19,46],[-62,-15,19,29],[-25,-15,-56,29],[-61.5,-15,-56,-48]];
  const markers=[bend,lip,beach,run,plaza];
  const names=['Garden bend','Dive school','Fern walk','Long jump','Basin Plaza'];
  const stops=markers.map((b,i)=>['hill'+i,names[i],b,{x:b.x,y:b.h,z:b.z+(i===4?13:0)},()=>true]);
  blocks.sort((a,b)=>b.h-a.h);
  const e={blocks,intake,spillway,riverTop,dive,wave,fence,gates,stops,gap,landing,forecourt,overlook,canopyPool,ledge,courtDecks,courtDeck:courtDecks[2],
    enemies:[{home:bend,phase:1,range:2.4,lane:1},{home:lane,phase:.3,range:1.7,kind:'spring'}]};
  const live=()=>!!(d.fuse&&d.pressure);
  e.inTrail=p=>lanes.some(([a,b,c,f])=>p.x>=a&&p.x<=b&&p.z>=c&&p.z<=f);
  e.rise=rise;e.trunk=trunk;
  e.reset=()=>{
    e.open=[d.power,d.wing.returned,live(),d.court].map(Number);gates.forEach((g,i)=>g.broken=!!e.open[i]);
    e.inside=false;
  };
  e.tick=(p,dt)=>{
    const states=[d.power,d.wing.returned,live(),d.court];
    gates.forEach((g,i)=>{
      if(states[i])e.open[i]=Math.min(1,e.open[i]+dt);
      g.broken=e.open[i]===1;
    });
    // The staff bridge is the way back, so it opens itself once both repairs are done.
    if(live()&&d.water&&!d.staffOpen){d.staffOpen=true;d.parkSave.save()}
    // Gate 3's loop is done on reaching the decks after riding the wheel.
    if(d.combined&&!d.court&&(courtDecks.some(b=>d.aboard(p,b))||d.aboard(p,ledge))){
      d.court=true;d.notice=3;d.message='Canopy Court · Gate 4 open · Drop back to Basin Plaza';
      sound('heart');d.parkSave.mark('court');
    }
    // Gate 2's mouth is only passable to someone already inside the trail.
    if(e.inTrail(p))e.inside=true;
    else if(p.z>=50.16&&p.x>=-122)e.inside=false;
    gates[1].broken=e.open[1]===1||e.inside;
  };
  e.trails=trail=>{
    trail('hillside',[[-80,1.8,214],[-80,2.8,206],[-65,2.8,195],[-57,4,195],[-51,5.45,195],[-37,5.45,184],[-37,5.45,171],[-37,2.6,157],[-37,2.6,155],[-37,5.45,139],[-62,5.45,136],[-80,5.45,128],[-80,7,122],[-80,7,119],[-80,4,113],[-65,4,112],[-64,2,102]]);
  };
  e.hint=p=>{
    if(p.z>=85&&p.z<=95&&p.x> -57&&p.x< -47&&!d.court)
      return ['Gate 4 locked · Finish Canopy Court',gates[2]];
    if(d.court&&((p.x> -47&&p.x< -30&&p.z>=85&&p.z<=113)||(p.z>=103&&p.z<=113&&p.x>=-30))){
      if(p.z<103)return ['Aqueduct · Turn right at the pipes',{x:-35,z:108}];
      return ['Follow the blue pipe into the water portal',{x:3,z:108}];
    }
    if(live()&&p.z>=36&&p.z<=98&&(p.x> -41||p.x> -47&&p.z>=65&&p.z<=75)){
      if(d.boarded)return sun.aligned(d.boarded)?['Step right onto the overlook',exit]:['Ride to the right-hand landing',exit];
      if(p.z<52&&p.x>=-16){
        if(!d.court)return ['Canopy Court · Hop onto the timber decks',courtDecks[0]];
        return ['Plaza · Drop from the west ledge',ledge];
      }
      if(p.x< -16&&(p.z<65||d.court&&p.x<-27&&p.z<=75))
        return ['Basin Plaza · Gate 3',p.z<65?{x:-32,z:70}:gates[2]];
      if(p.y>=exit.h-.1&&p.x>=jamb)return ['Jump into Canopy Court',courtDecks[0]];
      if(p.x< -16)return ['Sun Wheel · Up the bank',p.z<75?{x:-32,z:80}:forecourt];
      if(d.aboard(p,sun.apron))return ['Wait here for the next car',null];
      return ['Walk up the striped ramp to board',sun.boarding];
    }
    if(e.inTrail(p)){
      if(d.court&&p.z<-47)return ['Skywalk · Board the service lift',sun.service];
      if(p.z<-47)return ['Climb to the relay court',{x:-62,z:-52}];
      return [d.court?'Follow the trail to the Skywalk lift':'Follow the trail to Filter Works',p.z>29&&p.x<-52?{x:-57,z:24}:p.z>19&&p.x<-25?{x:trunk,z:24}:{x:trunk,z:-52}];
    }
    if(p.z>221)return ['Enter Splash Heights',bend];
    if(p.z>204&&p.x< -69)return ['Jump up both terraces',bend];
    if(p.z>186&&p.x< -54)return ['Turn right · Jump twice to climb',lookout];
    if(p.z>168)return ['Head through the covered walk',lip];
    if(p.z>156)return ['Jump then dive under the mesh',beach];
    if(p.z>144)return ['Jump out at the yellow edge',beach];
    if(p.z>128&&p.x> -70)return ['Follow the path west',run];
    if(p.z>116.4&&p.y<3.3)return ['Left to retry · Right for steps',landing];
    if(p.z>116.4)return ['Jump twice then dash · Or sprint and spin',landing];
    if(p.z>98)return ['Through the arch to Basin Plaza',plaza];
    if(!d.power)return ['Power Plaza · Restore the battery circuit',{x:-80,z:25}];
    if(!d.wing.returned)return ['Gate 1 · Palm River',gates[0]];
    if(!live())return ['Gate 2 · Follow the trail to Filter Works',gates[1]];
    if(!d.court)return ['Gate 3 · Sun Wheel and Canopy Court',gates[2]];
    if(!d.liftLock())return ['Finale lift · Spin beside the wave pool',d.finale];
    return ['Gate 4 · Aqueduct via Skywalk',gates[3]];
  };
  return e;
}


// Shared distance sampling for fixed and steerable short rides.
// Route points are [x,z] with a height function, or [x,z,y] for surveyed drops.
// v1.05: optional opts {arc, track} raise the sample counts (default 440/200, unchanged for existing flumes) and expose
// the arc so a course can tag spans by control index.
function shortFlumePath(route,height,opts={}){
  const AN=opts.arc||440,TN=opts.track||200;
  function sample(f){
    const i=Math.min(route.length-2,Math.floor(f)),t=f-i;
    return route[i].map((_,k)=>{
      const a=route[Math.max(0,i-1)][k],b=route[i][k],c=route[i+1][k],e=route[Math.min(route.length-1,i+2)][k];
      return b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*(b-c)+e-a)));
    });
  }
  const arc=[{s:0,x:route[0][0],z:route[0][1],y:route[0][2]??0}];
  for(let i=1;i<=AN;i++){
    const [x,z,y=0]=sample(i*(route.length-1)/AN),prev=arc[i-1];
    arc.push({x,z,y,s:prev.s+Math.hypot(x-prev.x,z-prev.z,y-prev.y)});
  }
  function path(u){
    const s=u*arc.at(-1).s;
    let lo=0,hi=arc.length-1;
    while(hi-lo>1){const m=(hi+lo)>>1;if(arc[m].s<s)lo=m;else hi=m}
    const a=arc[lo],b=arc[hi],t=(s-a.s)/(b.s-a.s);
    const left=arc[Math.max(0,lo-3)],right=arc[Math.min(hi+3,arc.length-1)];
    const face=Math.atan2(right.x-left.x,right.z-left.z);
    const bend=Math.sin(Math.atan2(right.x-b.x,right.z-b.z)-Math.atan2(a.x-left.x,a.z-left.z));
    return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),y:height?height(u):a.y+t*(b.y-a.y),
      face,bank:lo<3||hi>arc.length-4?0:Math.max(-.8,Math.min(.8,bend*2))};
  }
  const track=Array.from({length:TN+1},(_,i)=>path(i/TN));
  return {path,track,length:arc.at(-1).s,sAtControl:k=>arc[Math.round(k*AN/(route.length-1))].s};
}

// The Summit Slide and the comparison deck use the same local sections,
// arc-length ride samples, high-line decision and follow camera.
function createBowlRide(installation){
  const rim=11, tangentRadius=8.2;
  const bearing=-2.03, outX=Math.cos(bearing),outZ=Math.sin(bearing);
  const flowX=-outZ,flowZ=outX;
  const clampLab=t=>Math.max(0,Math.min(1,t));
  const smoothLab=t=>{t=clampLab(t);return t*t*(3-2*t)};
  const lerpLab=(a,b,t)=>a+(b-a)*t;
  const lab={active:false,ride:null,deck:[],courses:[]};

  const prototypes=[
    [0,'A · Shallow bank',1.8,1.62],
    [1,'B · Deeper bank',3.05,1.95],
    [2,'C · Spiral intake',2.96,1.26]
  ];
  for(const [index,name,bank,opening] of prototypes){
    const spiral=index===2;
    if(installation&&!spiral)continue;
    const x=installation?0:900+54*index,z=0;
    const point=(u,v,y)=>({x:x+u*flowX+v*outX,z:z+u*flowZ+v*outZ,y});
    const coordinates=(px,pz)=>[(px-x)*flowX+(pz-z)*flowZ,(px-x)*outX+(pz-z)*outZ];
    const polar=(a,r,y)=>point(Math.sin(a)*r,Math.cos(a)*r,y);
    // In plan the straight outer wall is tangent at u=0. The opposite
    // wall returns into the circle on a small common-tangent fillet.
    const half=rim-tangentRadius,inner=tangentRadius-half,turn=1.15;
    const cv=inner-turn,cu=-Math.sqrt((rim+turn)**2-cv**2);
    const cut=Math.atan2(cu,cv);
    const radius=index===1?5.55:4.95,base=7.24;
    const mouth=spiral
      ? {x:x-2.42,z:0,h:2.00,drop:.76,side:.88}
      : {x:x-(index?2.06:1.82),z:1.65,h:index?2.25:2.12,drop:0};
    // C's wet channel winds around the mound and meets the northbound
    // outlet on its west side. Angle is measured back from that chord.
    const channelRadius=angle=>x-mouth.x+.61*(1-Math.cos(angle));
    function intakeHeight(r,angle){
      const centre=channelRadius(angle);
      const side=(r-centre)/opening;
      const depth=mouth.drop*(1-smoothLab(angle/1.95));
      const edge=mouth.side-mouth.drop;
      let elevation;
      if(side < -1){
        elevation=lerpLab(1.50,edge,smoothLab(r/(centre-opening)));
      }else if(side<=1){
        elevation=-depth+(depth+edge)*side*side;
      }else{
        // A diminishing outer curl bounds just the collector, inside
        // the shallow annulus. It disappears as it reaches the main bed.
        const t=clampLab((r-centre-opening)/Math.max(.01,radius-centre-opening));
        const lip=4*t*(1-t)**2;
        elevation=edge*(1-smoothLab(t))+.67*lip;
      }
      const plain=1.50*(1-smoothLab(r/radius));
      return base+lerpLab(elevation,plain,smoothLab((angle-1.06)/1.2));
    }
    const floor=(u,v)=>{
      const r=Math.hypot(u,v);
      if(spiral&&r<radius){
        const dx=u*flowX+v*outX,dz=u*flowZ+v*outZ;
        return intakeHeight(r,Math.atan2(Math.abs(dz),-dx));
      }
      const bed=base+(7.72-base)*smoothLab((r-radius)/(tangentRadius-radius));
      // Distance to the boundary, never a second trough interpolated
      // across the dish. At either fillet tangent the gradients agree.
      let wall=rim-r;
      if(u<cu||(u<0&&Math.atan2(u,v)>cut)){
        const near=u<cu?v-inner:Math.hypot(u-cu,v-cv)-turn;
        wall=Math.min(near,rim-v);
      }
      const t=clampLab((cu-u)/(cu+22)),approach=smoothLab(t);
      // On Summit the approach is already descending at the seam.
      // Ease that grade to zero only where the tube opens onto the bank.
      const rise=installation
        ? installation.feedRise*approach+installation.feedSlope*(cu+22)*t*t*(t-1)
        : 1.58*approach;
      const surface=bed+rise+(bank+(.95-bank)*approach)*clampLab(1-wall/half)**2.35;
      if(installation&&u<cu-.18){
        // The bottom of the round sleeve IS the ride surface. Open it
        // into the bank with the same peel as the top of the tube.
        const r=clampLab((u+19.8)/(cu-.18+19.8));
        const open=smoothLab((r-.49)/.51);
        const dx=v-tangentRadius;
        const round=bed+rise+half-Math.sqrt(Math.max(0,half*half-dx*dx));
        return lerpLab(round,surface,open);
      }
      return surface;
    };
    const height=p=>floor(...coordinates(p.x,p.z));
    const pathPoints=[];
    const push=p=>pathPoints.push([p.x,p.z,p.y]);
    for(let u=-22;u<=0;u+=.5)push(point(u,tangentRadius,floor(u,tangentRadius)));
    // Coil toward the left-hand mouth. The flat inside landing and
    // the tunnel share one chord, with the rider headed straight across it.
    const orbitStart=pathPoints.length-1;
    const circleSteps=128;
    if(spiral){
      const finish=Math.PI-bearing;
      for(let i=1;i<=108;i++){
        const angle=Math.min(i*Math.PI*2/circleSteps,finish);
        const remaining=finish-angle;
        const curl=smoothLab((angle-1.36)/(finish-1.06-1.36));
        const p=polar(angle,lerpLab(tangentRadius,channelRadius(remaining),curl),0);
        p.y=height(p);
        push(p);
        if(angle===finish)break;
      }
    }else{
      const lead=1.42,south=index?6.98:6.56;
      const end=Math.atan2(south,lead)-bearing;
      const target=Math.hypot(lead,south);
      for(let i=1;i<=60;i++){
        const a=end*i/60,r=lerpLab(tangentRadius,target,smoothLab((a-2.0)/(end-2.0)));
        const p=polar(a,r,0);
        p.y=height(p);push(p);
      }
      for(let i=1;i<=16;i++){
        const t=i/16,w=1-t;
        const px=lead*w**3+3*w*w*t*(lead-2.42)+t*t*(3-2*t)*(mouth.x-x);
        const p={x:x+px,z:south*w**3+3*w*w*t*(south+.52)+3*w*t*t*(mouth.z+2.38)+mouth.z*t**3};
        p.y=height(p);push(p);
      }
    }
    const mouthIndex=pathPoints.length-1;
    if(installation){
      for(const p of installation.outlet(mouth,base))push(p);
    }else for(let i=1;i<=36;i++){
      const d=i*.45,turnIn=clampLab((d-1)/8);
      const east=turnIn**2*2.4+.60*Math.max(0,d-9);
      const bed=lerpLab(base-mouth.drop,3.13,smoothLab(d/(spiral?7.65:8.45)));
      push({x:mouth.x+east,z:mouth.z-d,y:bed});
    }
    // An integer number of samples per span puts the chord exactly
    // on the first tunnel cross-section, even in a short prototype.
    const route=shortFlumePath(pathPoints,null,{arc:16*(pathPoints.length-1),track:220});
    const throat=route.sAtControl(mouthIndex);
    let highLine;
    if(spiral){
      // Both lines have identical samples through the decision point.
      // Insert one closed orbit where the path is still exactly circular.
      const splice=orbitStart+24;
      const extra=[];
      for(let i=1;i<=circleSteps;i++){
        const angle=(24+i)*Math.PI*2/circleSteps;
        const wider=.47*Math.sin(Math.PI*i/circleSteps)**2;
        const q=polar(angle,tangentRadius+wider,0);
        extra.push([q.x,q.z,height(q)]);
      }
      const longer=[...pathPoints.slice(0,splice+1),...extra,...pathPoints.slice(splice+1)];
      const outer=shortFlumePath(longer,null,{arc:16*(longer.length-1),track:348});
      highLine={route:outer,throat:outer.sAtControl(mouthIndex+circleSteps),
        start:route.sAtControl(orbitStart),decision:route.sAtControl(splice-6)};
    }
    const start=point(-25,tangentRadius,9.3);
    const pad={x:x-6,z:0,w:54,d:64,h:3.05,thickness:1.1};
    const platform={x:start.x-flowX*2,z:start.z-flowZ*2,w:9,d:9,h:9.3,thickness:.42};
    const rampStart=platform.z+3.4,slopeStart=platform.z+5.7,rampEnd=slopeStart+16.5;
    const ramp={x:platform.x-1,z:(rampStart+rampEnd)/2,w:4,d:rampEnd-rampStart,h:platform.h,
      bottom:pad.h,thickness:.38,topAt:(_x,pz)=>lerpLab(platform.h,pad.h,clampLab((pz-slopeStart)/(rampEnd-slopeStart)))};
    const roofEnd=installation?route.length-1.85:throat+.75*(route.length-throat);
    const course={name,index,spiral,highLine,intakeHeight,x,z,rim,tangentRadius,bank,opening,roofEnd,inner,turn,cu,cv,cut,radius,base,mouth,point,polar,coordinates,height,
      floor,route,throat,start,pad,platform,ramp,face:Math.atan2(flowX,flowZ),
      view:null,ride:0,path:route.path};
    course.view=()=>{
      if(lab.ride?.course!==course)return null;
      const r=lab.ride,s=r.distance;
      const line=r.line||course;
      const track=line.route;
      const follow=smoothLab((s-line.throat+5)/5);
      const eyeDistance=Math.max(0,s-lerpLab(4,2.55,follow));
      const behind=track.path(eyeDistance/track.length);
      const ahead=track.path(Math.min(1,(s+1.6)/track.length));
      const inside=follow*(1-smoothLab((eyeDistance-(roofEnd+line.throat-throat))/2.15));
      const [eyeU]=coordinates(behind.x,behind.z);
      const entrance=1-smoothLab((eyeU-cu+.7)/2.6);
      const lift=lerpLab(2.5,1.22,Math.max(inside,entrance*.88));
      return {ex:behind.x,ey:behind.y+lift,ez:behind.z,lx:ahead.x,ly:ahead.y+.58,lz:ahead.z};
    };
    lab.courses.push(course);
    if(!installation)lab.deck.push(platform,ramp,pad);
  }
  lab.place=(player,index)=>{
    const c=lab.courses[index];
    lab.ride=null;lab.index=index;
    lab.reboardDelay=0;
    Object.assign(player,c.start,{vx:0,vy:0,vz:0,face:c.face});
    return c.face+Math.PI;
  };
  lab.advance=(player,dt,input)=>{
    lab.reboardDelay=Math.max(0,lab.reboardDelay-dt);
    if(!lab.ride){
      if(lab.reboardDelay>0)return false;
      for(const course of lab.courses){
        const [u,v]=course.coordinates(player.x,player.z);
        if(u>=-22.10&&u<=-20.15&&Math.abs(v-course.tangentRadius)<1.45&&
          player.y>course.floor(u,v)-.95&&player.y<course.floor(u,v)+1.25&&player.vy<=.3){
          lab.index=course.index;
          lab.ride={course,distance:Math.max(.01,u+22),offset:0};
          break;
        }
      }
      if(!lab.ride)return false;
    }
    const r=lab.ride,c=r.course,s=r.distance;
    const outer=c.highLine;
    if(outer&&s>=outer.start&&!r.line){
      const distance=Math.min(12*dt,outer.decision-s);
      r.highDistance=(r.highDistance||0)+Math.max(0,distance)*clampLab((r.offset-.32)/.45);
      if(s+12*dt>=outer.decision){
        const heldOutside=r.highDistance>.60*(outer.decision-outer.start)&&r.offset>.55;
        r.line=heldOutside?outer:c;
      }
    }
    const line=r.line||c,L=line.route.length;
    const slowing=smoothLab((s-line.throat)/8);
    const cruise=installation?9:4;
    r.distance=Math.min(L,s+lerpLab(12,cruise,slowing)*dt);
    const controlFade=outer?smoothLab((s-line.throat+14)/8):smoothLab((s-line.throat+8)/6);
    const steering=(installation?1:smoothLab((s-4)/5))*(1-controlFade)*(outer?-1:1);
    r.offset+=(Math.max(-1,Math.min(1,input))*steering*.84-r.offset)*(1-Math.exp(-6*dt));
    c.ride=r.distance/L;
    const p=line.route.path(c.ride);
    const px=p.x+Math.cos(p.face)*r.offset,pz=p.z-Math.sin(p.face)*r.offset;
    const [u,v]=c.coordinates(px,pz);
    const y=r.distance<line.throat?c.floor(u,v):p.y;
    Object.assign(player,{x:px,y,z:pz,face:p.face,vx:0,vz:0,vy:0});
    if(r.distance===L){lab.ride=null;lab.reboardDelay=.6;}
    return true;
  };
  return lab;
}
