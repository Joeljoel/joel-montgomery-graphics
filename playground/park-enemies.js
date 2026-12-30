'use strict';
// Splash Heights ordinary enemies: stable roster, checkpoint-aware persistence, local aggro and pursuit.
// Coordinates are local to the map (origin added once). Bosses, their escorts, the plaza starters and the
// Filter Works deck crew keep their own owners. A traversal helper (a bounce bot a route needs) must NOT be
// listed here: give it `respawn` and leave it on game.js's bounded patrol loop. No current route needs one.
//
// rank orders an encounter along the campaign. Dying revives only what fell since the last checkpoint or
// milestone and lies ahead of the restored stop. Distance never revives anything; it only thins simulation.
(function(){
  const STOPS={entry:0,hub:1,palm:1.5,meadow:2,outlet:3,terrace:4,overlook:5,works:6,coolant:7,canopy:8,bank:9,canyon:10};
  // Simulation tiers around the player: full rate, ten updates a second, asleep.
  const FULL=30,SLEEP=54,SLICE=.1;
  const NOTICE=20,RELEASE=31,FORGET=1.6;
  const ZONES={
    river:{box:[-151,-47,-46,48],y0:7,y1:12.7},
    pond:{box:[-125,-37.5,-114.5,-65.6],y0:21.4,y1:22.3},
    hall:{box:[80,156,40,63.4],y0:7.5,y1:8.4},
    press:{box:[161.2,166.8,51.4,56.4],y0:14.2,y1:14.9},
    gallery:{box:[89,156,19.4,27.6],y0:19.5,y1:20.4},
    store:{box:[26,66,24,72],y0:19.5,y1:20.4},
    bank:{box:[-16,32,-118,-65.2],y0:9,y1:10.4},
    court:{court:true}
  };
  // id, zone, kind, x, z, rank, patrol radius
  const ROSTER=[
    // Up to Palm River: the court path, then the meadow and both raft banks.
    ['river-gate','river','basic',-61,-4,1.8,2],
    ['river-bend','river','spring',-71,1,1.8,2],
    ['river-court','river','helmet',-80,-2,1.8,1.8],
    ['river-kite','river','flyer',-75,-9,1.8,2.6],
    ['river-shield','river','armour',-67,-1.5,1.8,1.6],
    ['river-lob','river','thrower',-78,-10,1.8,.8],
    ['river-kite-east','river','flyer',-66,-8,1.8,2.6],
    ['raft-guard','river','basic',-109,-12,2.2,1.8],
    ['raft-near','river','armour',-122.5,-23.6,2.3,1.6],
    ['raft-kite','river','flyer',-116,-32,2.3,4.5],
    ['raft-far-west','river','basic',-125,-41.4,3.1,1.6],
    ['raft-far-east','river','spring',-119.5,-38.6,3.1,1.2],
    ['grove-west','river','helmet',-141,-8,2.2,2],
    ['grove-south','river','basic',-131,8.6,2.2,1.8],
    // Battery Pond. Throwers hold two islets off the carrying line and lob across the water.
    ['pond-lob-north','pond','thrower',-79.1,-106,4.4,.5],
    ['pond-lob-west','pond','thrower',-96.6,-90.2,4.4,.5],
    ['pond-isle-west','pond','basic',-118.2,-86.6,4.4,.9],
    ['pond-isle-south','pond','spring',-78,-75.3,4.4,.9],
    ['pond-kite-middle','pond','flyer',-105,-90,4.4,3.4],
    ['pond-kite-shaft','pond','flyer',-68,-73.4,4.4,3.2],
    // Filter Works: the cable bays, the press line and the gallery before the Crawler.
    ['cable-west','hall','basic',97,57,6.2,2],
    ['cable-second','hall','spring',113,57.5,6.2,2],
    ['cable-fourth','hall','helmet',129,57.5,6.2,2],
    ['cable-east','hall','basic',145,58,6.2,1.8],
    ['press-floor','hall','basic',151,56.5,6.6,1.4],
    ['press-walk','press','spring',164,54.4,6.6,.9],
    ['gallery-first','gallery','basic',131,23.4,7.4,1.8],
    ['gallery-second','gallery','helmet',121,23.2,7.4,1.8],
    ['gallery-third','gallery','spring',111,23.4,7.4,1.8],
    // Four bots pin Rivet inside the upper store.
    ['store-left','store','basic',0,0,7.8,0],
    ['store-right','store','spring',0,0,7.8,0],
    ['store-middle','store','helmet',0,0,7.8,0],
    ['store-lookout','store','basic',44,42,7.8,1.6],
    // Canopy Court independents. Bay crews and carriers are separate.
    ['court-west','court','basic',51,-63,8.4,1.8],
    ['court-trail','court','spring',52,-84,8.4,1.6],
    ['court-corner','court','helmet',57,-106,8.4,1.8],
    ['court-north','court','basic',76,-120,8.4,1.8],
    ['court-north-kite','court','flyer',69,-98,8.4,3.4],
    ['court-isle-west','court','basic',90,-68,8.4,1.6],
    ['court-isle','court','armour',108,-80,8.4,1.6],
    ['court-isle-lob','court','thrower',112,-60,8.4,.6],
    ['court-isle-kite','court','flyer',122,-72,8.4,3.4],
    ['court-east','court','basic',144,-58,8.4,1.8],
    ['court-cove','court','spring',150,-88,8.4,1.6],
    ['court-east-bank','court','helmet',182,-104,8.4,1.6],
    ['court-lagoon','court','basic',183,-60,8.4,1.6],
    ['court-south','court','basic',88,-24,8.4,1.6],
    ['court-south-kite','court','flyer',132,-32,8.4,3.4],
    // Far bank of the Gap, on the approach to the Sun Wheel.
    ['wheel-east','bank','basic',18,-84,9.2,2.2],
    ['wheel-path','bank','helmet',4,-92,9.2,2.2],
    ['wheel-spring','bank','spring',-7,-84,9.2,1.8],
    ['wheel-lob','bank','thrower',-8,-104,9.2,.6],
    ['wheel-kite','bank','flyer',10,-101,9.2,3.6]
  ];
  // Palm River approach. These wait out of the world until Joelbot comes down to the open gate, then arrive
  // once: over the black lawn fence (z 5.14, top 11.55), off the 20-high rock beside the path, or by air.
  // `from` is hidden from the approach, `edge` is the take-off mark, `to` the landing. at: seconds after the cue.
  // tumble: whole forward turns in the air. Points are map-local [x,y,z].
  const AMBUSH={
    'river-gate':{at:0,from:[-61.4,8,9.8],edge:[-61.4,8,7.45],to:[-60.8,8,2.3],air:1.14,arc:4.5,tumble:1},
    'river-shield':{at:.5,from:[-65.4,8,10.6],edge:[-65.4,8,7.45],to:[-64.6,8,2.1],air:1.18,arc:4.5,tumble:0},
    'river-bend':{at:1.05,from:[-69.8,8,11.2],edge:[-69.8,8,7.45],to:[-69,8,2.4],air:1.14,arc:4.6,tumble:1},
    'river-court':{at:.9,from:[-87.4,20,-10.4],edge:[-83.5,20,-10],to:[-75.5,8,-5],air:1.25,arc:4.2,tumble:1},
    'river-lob':{at:2.3,from:[-87.4,20,-13.8],edge:[-83.5,20,-13.4],to:[-78.4,8,-10],air:1.22,arc:4,tumble:0},
    'river-kite':{at:1.6,air:2.1,path:[[-88,20.2,-12.5],[-80,25.5,-11],[-70,7.4,-3.5],[-66.5,9.04,-5]]},
    'river-kite-east':{at:3,air:2.2,path:[[-88,20.2,-15.5],[-78,26,-15],[-64,7.6,-12],[-62.5,9.04,-6.5]]}
  };
  const FRESH=['river-shield','river-lob','river-kite-east'];
  const DASH=5,CROUCH=.24,SETTLE=.36;
  // Two on the ground, one in the air and the thrower may press at once; never more than five, as in the Hub.
  const PACK={ground:2,flyer:1,thrower:1},role=e=>PACK[e.kind]?e.kind:'ground';
  // Chase speed by build. Joelbot runs at 5.7, so every one of them can be outrun.
  const CHASE={basic:4.35,spring:4.25,helmet:4,armour:3.5,bulwark:3.5,flyer:4.7,thrower:3.2};

  // Reuse the Canopy pathfinder on a plain rectangular room.
  function zoneNav(zone,d,platforms){
    const [x0,x1,z0,z1]=zone.box;
    const room={geom:{onPlateau:zone.contains??((x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1)},levels:{lagoonBed:zone.y0-.5},
      exit:{door:{x:1e9,z:1e9,w:0},floor:{h:0}},floor:{topAt:()=>-99},fill:0,outlets:[]};
    const X0=x0+d.origin-3,X1=x1+d.origin+3;
    return canopyPursuit(room,d.origin,platforms,{online:true},{
      top:zone.y1,limit:2200,quota:10,budget:16,
      keep:b=>!b.oneWay&&b.car===undefined&&b.kind!=='raft'&&b.h>zone.y0-1&&
        b.x+b.w/2>X0&&b.x-b.w/2<X1&&b.z+b.d/2>z0-3&&b.z-b.d/2<z1+3,
      wet:(x,y,z)=>{const w=d.waterAt({x,y:y+.02,z});return !!w&&(w.surface??0)-y>.3}
    });
  }

  globalThis.createParkEnemies=function(d,platforms,guards,raftPatrol){
    const O=d.origin,shop=d.shop,court=d.canopy;
    const down=new Set(),bank=new Set();
    let mark='',store=false,storeAge=0,finale=null,crawler=false,clockId=0;
    let sprung=false,sprungFor=0,engaged=false; // engaged: the entrance was seen this session and someone from it still stands
    const zones={};
    const arcade=shop.arcade;
    for(const [name,z] of Object.entries({...ZONES,arcade:arcade.zone})){
      const zone=zones[name]={name,...z,units:[]};
      Object.defineProperty(zone,'nav',{get(){return this.map??=z.court?court.hunt:zoneNav(z,d,platforms)}});
      zone.has=z.court?p=>zone.nav.court(p):p=>p.x>=O+z.box[0]&&p.x<=O+z.box[1]&&p.z>=z.box[2]&&p.z<=z.box[3]&&
        p.y>z.y0-1.2&&p.y<z.y1+4.4&&(!z.contains||z.contains(p.x-O,p.z));
    }
    const units=[];
    function enlist(e,id,zone,kind,x,z,rank,range){
      Object.assign(e,{id,roster:true,zone:zones[zone],kind,rank,range,hunts:true,
        phase:units.length*.77%6.28,path:0,dx:0,lane:0,travel:0,heading:0,generation:0,height:kind==='thrower'?1.35:.87,
        spot:{x:O+x,z},home:e.home||{x:O+x,z,w:9,d:9,h:0},dead:false,defeatedAt:-99,chase:CHASE[kind]});
      e.shade={x:O+x,z,w:9,d:9,h:0};
      e.floorAt=(a,b)=>e.shade.h;
      const clear=e.onDefeat;
      e.onDefeat=zone==='arcade'?()=>{e.cleared=true}:()=>{
        down.add(id);clear?.();
        if(zone==='store'&&!store&&zones.store.units.every(u=>u.dead||down.has(u.id))){store=true;storeAge=0}
        d.parkSave.save();
      };
      units.push(e);zones[zone].units.push(e);return e;
    }
    // The original raft patrol and the three relay guards keep their actors and join the same rules.
    enlist(raftPatrol,'raft-patrol','river','basic',-114,-16,2.2,2.6);
    guards.forEach((e,i)=>{
      const {home}=e;
      enlist(e,'pond-relay-'+(i+1),'pond','basic',home.x-O+(e.dx||0)*.6,home.z,4.4,1);
      e.guard=true;
    });
    for(const row of ROSTER){
      const e={};
      if(row[2]==='thrower'&&globalThis.createThrower){
        const gun=createThrower({x:O+row[3],z:row[4],w:32,d:32,h:0});
        Object.assign(gun.enemy,{home:null});
        const u=enlist(gun.enemy,...row);u.escortGun=gun;u.station=true;
        gun.onPad=()=>u.hunting&&!u.alert&&u.shotClear;
      }else if(row[2]!=='thrower')enlist(e,...row);
    }
    const byId=new Map(units.map(e=>[e.id,e]));
    // Local encounter, deliberately outside the persistent id table. These
    // slots sleep behind the shutter and never join the plaza evacuation.
    const crew=zones.arcade.units;
    let deployed=0;
    for(const [kind,u,v] of [['basic',-10,-48],['helmet',10,-41],['spring',7,-57]]){
      const [x,z]=arcade.site.point(u,v);
      const e=enlist({},'arcade-'+kind,'arcade',kind,x,z,1,1.1);
      e.club=true;
      // Shared robot rendering expects an entrance progress source while a crew member drops.
      e.entrance={progress:q=>q.arrival??0};
      e.carrierBlocks=(X,Z)=>!arcade.zone.contains(X-O,Z); // pulse knockback uses the same boundary
    }
    const ambushers=Object.keys(AMBUSH).map(id=>byId.get(id)).filter(Boolean);
    const airborne={progress:e=>e.leap?.phase==='air'?Math.min(1,e.leap.t/e.ambush.air):0};
    for(const e of ambushers){e.ambush=AMBUSH[e.id];e.entrance=airborne}
    // Outside the closed doors, evenly across the opening.
    const front={'store-left':[-1.55,.05],'store-right':[1.55,.05],'store-middle':[0,.12]};
    for(const [id,[u,v]] of Object.entries(front)){
      const e=byId.get(id),at=shop.terrace.point(u,v);
      e.siege={x:O+at.x,z:at.z,u};Object.assign(e.spot,{x:O+at.x,z:at.z});
    }

    const present=e=>!down.has(e.id)&&!e.cleared&&!(e.ambush&&!sprung)&&!(e.guard&&e.delay&&!e.entrance.released)&&
      (e.zone!==zones.arcade||deployed);
    function seat(e){
      const {nav}=e.zone;nav.refresh();
      const y=nav.surface(e.spot.x,e.spot.z,e.zone.court?1e9:e.zone.y1);
      e.x=e.spot.x;e.z=e.spot.z;
      const water=d.waterAt({x:e.x,y:Math.max(y,e.zone.y0??19)+.02,z:e.z});
      e.ground=e.kind==='flyer'?Math.max(y,water?.surface??-99):y;
      e.y=e.ground+(e.kind==='flyer'?1.04:0);
      e.home.h=e.shade.h=e.ground;e.shade.x=e.x;e.shade.z=e.z;
      if(e.ambush)Object.assign(e,{leap:null,pending:false,entering:false,landing:null});
      Object.assign(e,{travel:0,path:0,stun:0,brace:0,laugh:0,alert:0,hunting:false,lost:0,swoop:0,rest:0,lag:0,nav:null,way:null,
        wayAt:0,senseIn:1,blocked:0,launchX:0,launchZ:0,shotClear:false,pulseFall:null,
        heading:e.siege?shop.terrace.room.yaw+Math.PI:e.phase});
      if(e.escortGun){
        Object.assign(e,{state:'idle',stateT:0,released:false});
        e.escortGun.projectiles.length=e.escortGun.blasts.length=0;e.escortGun.active=true;
      }
    }
    // Reset, reload or a map change: everyone standing returns to a post. The fallen stay down.
    function place(e,id,time){
      if(e.zone===zones.arcade){
        deployed=0;
        Object.assign(e,{dead:true,cleared:false,hunting:false,defeatedAt:-99,generation:id,x:e.spot.x,z:e.spot.z,y:d.club.floor,entering:false,stun:0});
        return;
      }
      const live=present(e);
      seat(e);e.dead=!live;e.generation=id;
      if(live)e.safeUntil=time+1.2;else{e.defeatedAt=-99;if(e.escortGun)e.escortGun.active=false}
    }
    // The first fence jump is a one-shot entrance. Wait for the shop camera
    // to hand back control of the view, even if Joelbot cleared the plaza here.
    function atGate(p){
      const x=p.x-O;
      if(d.evac.pending||d.evac.age!=null&&d.evac.age<shop.revealEnd||p.y<6.5||p.y>14)return false;
      return x<-39.5&&x>-49&&Math.abs(p.z-1)<6.2||x<=-49&&x>-101&&p.z>-44&&p.z<5.1;
    }
    function spring(){
      sprung=true;sprungFor=0;engaged=ambushers.some(e=>!down.has(e.id));
      for(const e of ambushers)e.pending=!down.has(e.id);
      d.parkSave.save();
    }
    // One at a time, each from its own hidden mark. The rig first appears there, never on the path.
    function enter(e){
      const a=e.ambush,[x,y,z]=a.from||a.path[0],next=a.edge||a.path[1];
      seat(e);
      Object.assign(e,{x:O+x,y,z,dead:false,defeatedAt:-99,entering:true,generation:e.generation+1,
        heading:Math.atan2(next[0]-x,next[2]-z),leap:{phase:a.path?'air':'run',t:0,roll:0}});
      under(e);
    }
    // Ground below, for the contact shadow only: the rock top, then the lawn or path.
    function under(e){
      const s=e.shade;s.x=e.x;s.z=e.z;s.h=e.x-O<-83&&e.z<-8.2&&e.y>19?20:8;
    }
    // Never come down on Joelbot, on a standing bot or on another bot's mark.
    function touchdown(e,p){
      const [x,y,z]=e.ambush.to;let best=O+x,gap=-1;
      for(const k of [0,1.7,-1.7,3.2,-3.2]){
        const X=O+x+k;let room=Math.hypot(p.x-X,p.z-z);
        for(const v of e.zone.units)if(v!==e&&!v.dead){
          const at=v.landing||v;room=Math.min(room,Math.hypot(at.x-X,at.z-z));
        }
        if(room>2.1)return {x:X,y,z};
        if(room>gap){gap=room;best=X}
      }
      return {x:best,y,z};
    }
    // Run-up, crouch, a ballistic arc, then a settled landing. It cannot hurt or be hurt until `entering` ends.
    function leap(e,dt,p,env){
      const a=e.ambush,l=e.leap;l.t+=dt;
      if(a.path){
        const u=Math.min(1,l.t/a.air),k=u*(1.55-.55*u),v=1-k,q=a.path,x=e.x,z=e.z;
        const at=i=>v*v*v*q[0][i]+3*v*v*k*q[1][i]+3*v*k*k*q[2][i]+k*k*k*q[3][i];
        e.x=O+at(0);e.y=at(1)+.32*u*Math.sin(env.time*3.6+e.phase);e.z=at(2);
        const yaw=u<.8?Math.atan2(e.x-x,e.z-z):Math.atan2(p.x-e.x,p.z-e.z),off=yaw-e.heading;
        const bank=Math.max(-.6,Math.min(.6,-3*Math.atan2(Math.sin(off),Math.cos(off))))*(1-u);
        l.roll+=(bank-l.roll)*(1-Math.exp(-6*dt));turn(e,yaw,8,dt);
        if(u===1)arrive(e,env);
      }else if(l.phase==='run'){
        const dx=O+a.edge[0]-e.x,dz=a.edge[2]-e.z,len=Math.hypot(dx,dz),stride=Math.min(len,DASH*dt);
        if(len>.001){e.x+=dx*stride/len;e.z+=dz*stride/len;e.travel+=stride}
        if(len-stride<.01){l.phase='crouch';l.t=0}
      }else if(l.phase==='crouch'){
        e.landing??=touchdown(e,p);
        turn(e,Math.atan2(e.landing.x-e.x,e.landing.z-e.z),16,dt);
        if(l.t>=CROUCH){Object.assign(l,{phase:'air',t:0,x:e.x,y:e.y,z:e.z});env.sound('jump')}
      }else if(l.phase==='air'){
        const u=Math.min(1,l.t/a.air),to=e.landing;
        e.x=l.x+(to.x-l.x)*u;e.z=l.z+(to.z-l.z)*u;e.y=l.y+(to.y-l.y)*u+4*a.arc*u*(1-u);
        if(u===1){l.phase='land';l.t=0;env.sound('scrubGrip')}
      }else{
        turn(e,Math.atan2(p.x-e.x,p.z-e.z),9,dt);
        if(l.t>=SETTLE)arrive(e,env);
      }
      under(e);
    }
    function arrive(e,env){
      Object.assign(e,{leap:null,entering:false,landing:null,nav:null,senseIn:.12,lag:0,safeUntil:env.time+.85,
        way:{x:e.spot.x,z:e.spot.z},wayAt:12});
      e.ground=e.kind==='flyer'?8:e.y;
    }
    // For the music: 'live' from the exact step the gate crew is cued until the last of them falls, while Joelbot is
    // still around the path; 'armed' beforehand, so the theme is decoded in time. A reload never claims an entrance.
    function ambushScore(p){
      if(!sprung)return !d.evac.pending&&ambushers.some(e=>!down.has(e.id))?'armed':'';
      const x=p.x-O;
      return engaged&&x<-37&&x>-103&&p.z>-46&&p.z<9&&p.y<18?'live':'';
    }
    const pursuing=e=>e.zone.court&&court.mask===7;
    function awake(e,p){
      const dist=Math.hypot(p.x-e.x,p.z-e.z);
      e.away=dist;
      if(e.leap)return true; // finish the arrival even if Joelbot retreats
      if(dist<SLEEP||pursuing(e)&&e.zone.has(p))return true;
      if(e.hunting){e.hunting=false;e.swoop=0;e.nav=null;e.way={x:e.spot.x,z:e.spot.z};e.wayAt=30}
      return false;
    }
    function sense(e,p,env){
      const {nav}=e.zone,d2=Math.hypot(p.x-e.x,p.z-e.z),area=!env.quiet&&e.zone.has(p);
      let want;
      if(pursuing(e))want=area;
      else if(e.hunting)want=area&&d2<RELEASE;
      else want=area&&d2<(e.siege?15:NOTICE)&&Math.abs(p.y-e.y)<(e.kind==='flyer'?6:4.5)&&nav.clear(e,p,.85);
      // The gate crew takes turns: a few press at once, the rest hold their posts unless Joelbot reaches them.
      if(want&&e.ambush&&!e.hunting){
        const busy=ambushers.filter(v=>v.hunting&&!v.dead);
        if(busy.length>=5||d2>4.5&&busy.filter(v=>role(v)===role(e)).length>=PACK[role(e)])want=false;
      }
      if(want){
        e.lost=0;
        if(!e.hunting){e.hunting=true;e.alert=.46;e.way=null}
      }else if(e.hunting&&((e.lost+=.12)>FORGET||env.quiet)){
        e.hunting=false;e.swoop=0;e.way={x:e.spot.x,z:e.spot.z};e.wayAt=30;
      }
      if(e.escortGun)e.shotClear=e.hunting&&d2<=17&&Math.abs(p.y-e.y)<3.5&&nav.clear(e,p,1.1)&&
        nav.floor(p)>-50&&nav.arc(e.escortGun.scoop(),p,1.15,.26);
    }
    function wander(e,dt){
      e.wayAt-=dt;
      if(!e.way||e.wayAt<=0||Math.hypot(e.way.x-e.x,e.way.z-e.z)<.35){
        e.path+=2.4;const a=e.phase+e.path;
        e.way={x:e.spot.x+Math.sin(a)*e.range,z:e.spot.z+Math.cos(a)*e.range};e.wayAt=4.5;
      }
      return e.way;
    }
    const turn=(e,yaw,rate,dt)=>{const q=yaw-e.heading;e.heading+=Math.atan2(Math.sin(q),Math.cos(q))*(1-Math.exp(-rate*dt))};
    function walk(e,to,dt,env){
      const {nav}=e.zone,x=e.x,z=e.z;
      // Keep the support proof local to this walk. A rejected sidestep,
      // a new deck in range or a deferred patrol must still settle exactly.
      const goal={x:to.x,z:to.z,y:to.y??e.y,next:Infinity,support:undefined};
      nav.follow(e,goal,dt,env.time,e.zone.court?peers():e.zone.units,goal);
      const y=goal.support??nav.surface(e.x,e.z,e.y+.32);if(y>-50)e.y=y;
      if(e.zone.court&&court.fill>0&&court.river.contains(e.x,e.z))e.y=Math.max(y,court.river.surface-.42);
      e.ground=e.y;
      return e.x!==x||e.z!==z;
    }
    let crowd=null,crowdAt=-1;
    function peers(){
      if(crowdAt!==clockId){
        crowdAt=clockId;crowd=zones.court.units.slice();
        for(const o of court.outlets)for(const unit of o.station.units)crowd.push(unit);
      }
      return crowd;
    }
    // Flyers keep their hover and close by air. A short dip brings the hull down to Joelbot, then it climbs away.
    function fly(e,p,dt,env){
      const {nav}=e.zone,to=e.hunting?p:wander(e,dt),dx=to.x-e.x,dz=to.z-e.z,len=Math.hypot(dx,dz);
      if(len>.05)turn(e,Math.atan2(dx,dz),8,dt);
      e.rest=Math.max(0,e.rest-dt);e.swoop=Math.max(0,e.swoop-dt);
      if(!e.hunting)e.swoop=0;
      else if(!e.alert&&!e.swoop&&!e.rest&&len<3.4&&p.y<e.y+.6){e.swoop=1.05;e.rest=2.7}
      const speed=e.alert?0:e.hunting?(e.swoop||e.rest<1.5?e.chase:2.1):1.9;
      const stride=Math.min(len,speed*dt),yaw=Math.atan2(dx,dz);
      let moved=false;
      if(stride>.0001)for(const a of [0,.5,-.5,1.05,-1.05,1.7,-1.7]){
        const x=e.x+stride*Math.sin(yaw+a*e.side),z=e.z+stride*Math.cos(yaw+a*e.side);
        if(!nav.within(x,z)||nav.blocked(x,Math.min(e.y,e.ground+1.1),z,.95,.42))continue;
        if(e.zone.units.some(v=>v!==e&&!v.dead&&v.kind==='flyer'&&Math.hypot(x-v.x,z-v.z)<1.2&&Math.hypot(x-v.x,z-v.z)<Math.hypot(e.x-v.x,e.z-v.z)))continue;
        e.x=x;e.z=z;e.travel+=stride;moved=true;break;
      }
      if(!moved&&stride>.0001&&(e.blocked+=dt)>.4){e.side=-e.side;e.blocked=0;e.wayAt=0}
      const bed=nav.surface(e.x,e.z,Math.max(e.y,p.y)+.4),w=d.waterAt({x:e.x,y:Math.max(bed,e.zone.y0??19)+.02,z:e.z});
      const under=Math.max(bed,w?.surface??-99);
      if(under>-50)e.ground=under;
      const bob=.32*Math.sin(env.time*3.6+e.phase);
      let y=e.ground+1.04+bob;
      if(e.hunting)y=Math.max(y,Math.min(p.y+1.04+bob,e.ground+4));
      if(e.swoop>0)y=Math.max(e.ground+.06,p.y+.06);
      e.y+=(y-e.y)*(1-Math.exp(-(e.swoop?7:3.4)*dt));
    }
    function lob(e,p,dt,env){
      const gun=e.escortGun;gun.active=true;
      if(e.state==='idle'&&!gun.projectiles.length){
        const h=e.zone.nav.floor(p);
        if(h>-50){gun.pad.x=p.x;gun.pad.z=p.z;gun.pad.h=h}
      }
      gun.update(e,dt,env);
      if(e.stun||e.state!=='idle'&&e.state!=='recover')return;
      const dist=Math.hypot(p.x-e.x,p.z-e.z);
      if(e.hunting&&e.shotClear&&dist>3.2){turn(e,Math.atan2(p.x-e.x,p.z-e.z),6,dt);return}
      if(e.state==='recover')return;
      if(!walk(e,e.hunting?p:wander(e,dt),dt,env)&&e.hunting)turn(e,Math.atan2(p.x-e.x,p.z-e.z),6,dt);
    }
    // Shoulder-charge the glass from fixed marks until Joelbot is close enough to matter.
    function batter(e,dt,env){
      const s=e.siege,away=Math.hypot(e.x-s.x,e.z-s.z),yaw=shop.terrace.room.yaw+Math.PI;
      if(!e.slam&&away>.4){walk(e,s,dt,env);return}
      const beat=(env.time*.78+s.u*.21+9)%1,lean=beat<.62?-.24*beat/.62:beat<.74?-.24+.56*(beat-.62)/.12:.32*(1-(beat-.74)/.26);
      turn(e,yaw,10,dt);
      const x=s.x+Math.sin(yaw)*lean,z=s.z+Math.cos(yaw)*lean;
      e.travel+=Math.hypot(x-e.x,z-e.z);e.x=x;e.z=z;
      if(beat>=.74&&e.slam===1){
        shop.terrace.hitAt=env.time;shop.terrace.hitSide=Math.sign(s.u)||1;
        // Workshop impacts are local to the upper terrace, not global combat sounds.
        if(e.away<26)globalThis.joelAudio?.parkAt(d,'claw_slam_02',e.x,e.y+1,e.z,14,.56);
      }
      e.slam=beat>=.62&&beat<.74?1:2;
    }
    function update(e,step,p,env){
      if(e.dead)return;
      if(e.club){
        // The home, shade and stun pose ride the same pistons as the player.
        e.home.h=e.shade.h=e.ground=d.club.floor+d.club.support(d.club.U(e),d.club.V(e));
        e.y=e.ground;
        if(e.entering){
          e.arrival=Math.min(1,e.arrival+step/.82);
          e.y=e.ground+5*(1-e.arrival**2);
          if(e.arrival===1)e.entering=false;
          return;
        }
        if(d.club.mode!=='fight'){e.hunting=false;e.stun=.22;return}
      }
      if(e.leap){leap(e,step,p,env);return}
      if(e.entering){
        // Relay reinforcements still ride the chute to their islets before joining the hunt.
        e.x=e.spot.x;e.z=e.spot.z;e.y=e.home.h;
        if(e.entrance.launch(e,step,env)){e.safeUntil=env.time+.85;e.nav=null;e.senseIn=.3}
        return;
      }
      e.lag+=step;
      if(e.away>FULL&&e.lag<SLICE)return;
      const dt=Math.min(.2,e.lag);e.lag=0;
      e.zone.nav.refresh();
      if(!e.escortGun){
        e.stun=Math.max(0,e.stun-dt);e.brace=Math.max(0,e.brace-dt);e.laugh=Math.max(0,e.laugh-dt);
        if(e.laugh)turn(e,Math.atan2(p.x-e.x,p.z-e.z),9,dt);
        if(e.stun||e.brace||e.laugh)return;
      }
      e.alert=Math.max(0,e.alert-dt);
      if((e.senseIn-=dt)<=0){e.senseIn=.12;sense(e,p,env)}
      if(e.kind==='flyer')fly(e,p,dt,env);
      else if(e.escortGun)lob(e,p,dt,env);
      else if(e.hunting){
        e.slam=0;
        if(!walk(e,p,dt,env))turn(e,Math.atan2(p.x-e.x,p.z-e.z),8,dt);
      }else if(e.siege&&!store)batter(e,dt,env);
      else walk(e,wander(e,dt),dt,env);
      const s=e.shade;s.x=e.x;s.z=e.z;s.h=e.ground;
    }
    // Same spark and break-up as any defeat; a distant one is simply switched off.
    function shortOut(e,env){
      if(e.dead||down.has(e.id))return;
      down.add(e.id);env.shortOut(e,e.away<46);
    }
    // Once, on the strike that finishes the last carrier. Whoever is already fighting Joelbot keeps
    // coming, everywhere in the court (pursuing() above); the rest lose power where they stand.
    function lastCarrier(env){
      let spared=0;
      for(const e of zones.court.units){
        if(e.dead||down.has(e.id))continue;
        if(e.hunting){e.lost=0;spared++}else shortOut(e,env);
      }
      d.parkSave.save();
      return spared;
    }
    const roster={units,zones,byId,down,bank,ambushers,get sprung(){return sprung},ambushScore,present,place,awake,update,lastCarrier,
      get besieged(){return !store},get storeAge(){return storeAge},
      tick(dt,env){
        clockId++;
        // The existing local crew drop in from the club rig. At most one
        // of each build, never a kill prerequisite or a campaign kill ID.
        const club=arcade.club;
        if(club.active){
          if(deployed!==club.serial){
            deployed=club.serial;
            for(const e of crew)e.due=e.dead;
          }
          for(const [i,e] of crew.entries()){
            if(!e.due||club.mode!=='fight'||club.beat>46||
              club.beat<club.track.crewAt[i]||
              Math.hypot(e.spot.x-env.player.x,e.spot.z-env.player.z)<3)continue;
            seat(e);e.generation++;e.senseIn=.1;
            Object.assign(e,{due:false,dead:false,cleared:false,defeatBreak:null,entering:true,arrival:0,
              safeUntil:env.time+1.23,defeatedAt:-99});
          }
        }else if(deployed){
          deployed=0;
          for(const e of crew)if(!e.dead){
            e.hunting=e.entering=false;
            if(club.clear)env.shortOut(e,true);
            else{e.dead=true;e.defeatedAt=-99}
          }
        }
        if(!sprung&&!env.quiet&&atGate(env.player))spring();
        if(engaged&&ambushers.every(e=>down.has(e.id)))engaged=false;
        if(sprung&&sprungFor<9){
          sprungFor+=dt;
          for(const e of ambushers)if(e.pending&&sprungFor>=e.ambush.at){e.pending=false;enter(e)}
        }
        if(store&&storeAge<60){
          const was=storeAge;storeAge+=dt;
          if(was<.35&&storeAge>=.35)env.sound('rail');
          if(was<1.5&&storeAge>=1.5){d.notice=4.6;d.message='Rivet · Thank you, Joelbot! Come on in, the store is open'}
        }
        shop.terrace.settle(roster.doorOpen());
        // The Crawler's burst clears its own hallway. Nobody else may crowd that chase.
        const burst=!!(d.works.breach.doorOpen||d.works.breach.done||d.works.chase?.holding);
        if(burst&&!crawler){
          for(const e of zones.gallery.units)shortOut(e,env);
          d.parkSave.save();
        }
        crawler=burst;
        // Final strike, before the wreck timer and the outlet clean-up run.
        const last=court.outlets?.filter(o=>!(court.mask&o.bit));
        const b=last?.length===1?last[0].station.boss:null;
        if(b&&b.state==='dead'&&finale!==b.generation){finale=b.generation;lastCarrier(env)}
      },
      doorOpen(){const u=Math.max(0,Math.min(1,(storeAge-.35)/1.15));return store?u*u*(3-2*u):0},
      // Called by every save. Kills are banked when the stop or a campaign milestone moves on.
      progress(key){
        if(key===mark)return;
        mark=key;bank.clear();for(const id of down)bank.add(id);
      },
      // A death: revive only what fell since then and lies ahead of the restored stop.
      recover(stop){
        const from=STOPS[stop]??0;
        for(const id of [...down]){
          const e=byId.get(id);
          if(bank.has(id)||e.rank<from||e.siege&&store||e.zone===zones.store&&store)continue;
          down.delete(id);if(e.guard)e.cleared=false;
        }
        // Back at the plaza after a defeat: whoever is still standing waits for the gate again.
        if(from<=STOPS.hub)sprung=engaged=false;
        finale=null;
      },
      snapshot(){
        const fresh=[...down].filter(id=>!bank.has(id));
        return {v:1,down:[...down],fresh:fresh.length?fresh:undefined,store:store||undefined,ambush:sprung?1:0};
      },
      clear(){down.clear();bank.clear();mark='';store=false;storeAge=0;finale=null;crawler=false;sprung=engaged=false;sprungFor=0},
      load(s,legacy){
        roster.clear();
        const known=Array.isArray(s?.down)?s.down.filter(id=>byId.has(id)):[];
        for(const id of known)down.add(id);
        // Saves from before the roster: solved encounters stay solved, untouched areas gain their new bots.
        for(const e of guards)if(e.cleared)down.add(e.id);else if(down.has(e.id))e.cleared=true;
        store=s?.store===true||!s&&!!legacy?.store;
        if(store){storeAge=60;for(const e of zones.store.units)down.add(e.id)}
        if(!s&&legacy?.court)for(const e of zones.court.units)down.add(e.id);
        if(legacy?.crawler)for(const e of zones.gallery.units)down.add(e.id);
        // Saves from before the ambush: an untouched path gets it whole. Once Joelbot has fought or passed there,
        // the original four keep their posts and their defeats, and the later recruits never turn up behind him.
        if(s?.ambush!==undefined)sprung=s.ambush===1;
        else{
          sprung=(STOPS[d.parkSave.stop]??0)>STOPS.hub||d.pumps>0||!!d.connected||zones.river.units.some(e=>down.has(e.id));
          if(sprung)for(const id of FRESH)down.add(id);
        }
        const fresh=new Set(Array.isArray(s?.fresh)?s.fresh:[]);
        for(const id of down)if(!fresh.has(id))bank.add(id);
        mark=legacy?.key??'';
      }};
    for(const e of units)e.side=units.indexOf(e)%2?1:-1;
    return roster;
  };
})();
