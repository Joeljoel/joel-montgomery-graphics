// Shared reflected-bomb encounter. Optional sites supply bank-relative patrol, aim and terrain.
// v0.326: one bay wave of three regular patrol bots (persistent slots registered at construction),
// a gate that stays shut between waves, and a short telegraphed close claw sweep.
globalThis.createBoss=function(pad,roster=[],site=null){
  const T={WINDUP:1.0,LOB:.35,FLIGHT:1.3,FUSE:2.0,RETURN:.85,HURT:1.7,RECOVER:1.2,IDLE:.9,BOOM:.55,BURST:.5,
    IMPACT_R:.9,BLAST_R:2.5,SPIN_R:1.93,SLIDE_R:1.23,GRAV:17,HITS:3,BOMB_R:.5,
    // Bay wave: gate swing, stagger between bots, roll-out speed.
    GATE:.45,GAP:.34,ROLL:2.7,
    // Close claw sweep: windup, strike window, settle, cooldown; trigger range (inside the old no-lob
    // range), reach, half-arc and the height a jump must clear.
    SWEEP_WIND:.72,SWEEP_HIT:.22,SWEEP_SETTLE:.5,SWEEP_CD:2.6,SWEEP_NEAR:4.5,SWEEP_R:5.1,SWEEP_ARC:1.75,SWEEP_H:.72};
  const boss={x:pad.x,y:pad.h,z:pad.z-pad.d/2+4.6,r:2.7,height:4.6,heading:0,state:'idle',stateT:0,hits:0,invuln:0,
    variant:'timber',aimX:0,aimZ:0,released:false,lastHitAt:-99,pingAt:-99,generation:0,defeatedAt:-99,
    gate:0,sweepCool:0,sweepHit:false,sweepFrom:'idle'};
  const bombs=[],blasts=[];let nextId=1,pingCool=0,blastId=0;
  const z0=boss.z;
  // Bank-relative frame: u across the mouth, v out of it. Playground pad: fixed +z.
  const point=site?site.point:(u,v)=>({x:pad.x+u,z:z0+v});
  const floorAt=site?site.bed:()=>pad.h;
  // Boss-local (lx across, lz forward) to world, matching scoop().
  const local=(lx,lz,a=boss.heading)=>({x:boss.x+Math.cos(a)*lx+Math.sin(a)*lz,z:boss.z-Math.sin(a)*lx+Math.cos(a)*lz});
  // Three bay places (front pair, one behind) on the bay floor, and each bot's patrol home. Front bots
  // leave first so nobody passes through anyone else; homes are spread so the loops never meet.
  const BAY=[{lx:-.6,lz:1.32},{lx:.6,lz:1.32},{lx:0,lz:.5}],BAY_FLOOR=.4,LIP=1.95,RAMP_END=3.95;
  const HOMES=[[-3.1,7.2],[3.1,7.2],[0,5.2]],RANGE=1.1,RADIUS=.39*RANGE;
  const wave={on:false,inside:false,t:0,out:0,waitingForBay:false};
  function yAt(x,z){
    // Surviving bots wade rather than vanish under the refilled river.
    const g=floorAt(x,z),w=site?.water?.(x,z);
    return w!=null?Math.max(g,w-.42):g;
  }
  function routeOf(e){
    const b=BAY[e.slot],s=b.lx*.85,h=e.home;
    const pts=[{...local(b.lx,b.lz),y:boss.y+BAY_FLOOR,ramp:0},{...local(s,LIP),y:boss.y+.62,ramp:1},
      {...local(s,RAMP_END),y:null,ramp:1},{x:h.x-.9,z:h.z,y:null},{x:h.x,z:h.z,y:null}];
    let len=0;pts[0].s=0;
    for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);pts[i].s=len}
    return {pts,len,clear:pts[2].s+1.0};
  }
  function place(e){
    const b=BAY[e.slot];
    if(e.elapsed<0||!e.route){
      Object.assign(e,local(b.lx,b.lz));e.y=boss.y+BAY_FLOOR;e.heading=boss.heading;e.travel=0;return false;
    }
    const R=e.route,k=Math.min(1,e.elapsed*T.ROLL/R.len);
    // Ease in from rest, otherwise a steady roll; the last stretch is along +x, the patrol's start heading.
    // Preserve the launch speed and arc, but hand Court bots over at
    // ramp contact instead of driving them to the patrol's start.
    const end=site?.follow?R.pts[2].s:R.len;
    const s=Math.min(end,R.len*(k<.12?k*k/.24:k-.06)/.94);
    let i=1;while(i<R.pts.length-1&&R.pts[i].s<s)i++;
    const a=R.pts[i-1],c=R.pts[i],f=Math.max(0,Math.min(1,(s-a.s)/Math.max(.001,c.s-a.s)));
    e.x=a.x+(c.x-a.x)*f;e.z=a.z+(c.z-a.z)*f;
    const ya=a.y??yAt(a.x,a.z),yc=c.y??yAt(c.x,c.z);
    e.y=c.ramp?ya+(yc-ya)*f:yAt(e.x,e.z);
    const want=Math.atan2(c.x-a.x,c.z-a.z),d=Math.atan2(Math.sin(want-e.heading),Math.cos(want-e.heading));
    e.heading+=d*Math.min(1,.22+.8*f);
    e.travel=s;
    if(site?.follow&&s>=end){
      // Keep the original bay-clear time even though movement is live.
      wave.clearAt=Math.max(wave.clearAt,wave.t+R.clear/T.ROLL-e.elapsed);
      e.entering=false;e.route=null;return true;
    }
    if(k>=1){Object.assign(e,{x:e.home.x,z:e.home.z,y:yAt(e.home.x,e.home.z),heading:Math.PI/2,entering:false,route:null});return true}
    return false;
  }
  // One existing small-thrower controller per bay. Its firing pad tracks the locked
  // target's floor, never the standalone Playground station or its respawn loop.
  const gun=globalThis.createThrower?.({x:pad.x,z:z0,w:32,d:32,h:pad.h});
  const lineups=[['basic','helmet','spring'],['armour','bulwark','thrower'],
    ['helmet','armour','thrower'],['bulwark','spring','basic'],
    ['bulwark','basic','thrower'],['armour','helmet','spring']];
  let waveIndex=0;
  function pursue(e,dt,env){
    const p=env.player,F=e.kind==='thrower';
    if(site?.follow){
      const hunt=site.track(e,p);
      if(hunt&&!e.hunting)e.alert=.32;
      e.hunting=e.sensed=hunt;e.alert=Math.max(0,e.alert-dt);
      e.y=site.level(e);
      if(F){
        e.shotClear=hunt&&Math.hypot(e.x-p.x,e.z-p.z)<=6&&site.smallShot(e,p,gun);
        if(e.state==='idle'&&!gun.projectiles.length){
          gun.pad.x=p.x;gun.pad.z=p.z;gun.pad.h=site.targetFloor(p);
        }
        gun.update(e,dt,env);
        if(e.state!=='idle')return;
      }
      site.follow(e,hunt?p:e.home,dt,env.time,units);
      e.y=site.level(e);
      return;
    }
    e.y=yAt(e.x,e.z);
    e.senseIn=(e.senseIn||0)-dt;
    if(e.senseIn<=0){
      e.sensed=site?site.track(e,p):st.onPad(p);
      e.senseIn=.09;
    }
    const target=e.sensed&&Math.abs(p.y-e.y)<3.5;
    if(target&&!e.hunting){e.alert=.32;e.hunting=true}
    if(!target)e.hunting=false;
    e.alert=Math.max(0,e.alert-dt);
    const dx=(target?p:e.home).x-e.x,dz=(target?p:e.home).z-e.z,d=Math.hypot(dx,dz);
    if(F){
      if(e.state==='idle'&&!gun.projectiles.length){
        gun.pad.x=p.x;gun.pad.z=p.z;gun.pad.h=site?site.floor(p.x,p.z):pad.h;
      }
      gun.update(e,dt,env);
      if(e.state!=='idle')return;
    }
    if(d<.01)return;
    const turn=Math.atan2(dx,dz)-e.heading;
    e.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
    if(e.alert||F&&target&&d>3&&d<=6)return;
    // Steer around the shell and other escorts. Sample the floor and
    // standing volume at each candidate, including the short retreat.
    const back=F&&target&&d<=3;
    const stride=Math.min(d,dt*(target?3.15:2));
    const heading=back?e.heading+Math.PI:Math.atan2(dx,dz);
    const sign=e.slot===0?-1:1;
    for(const a of [0,.48,-.48,.94,-.94,1.34,-1.34]){
      const x=e.x+stride*Math.sin(heading+a*sign),z=e.z+stride*Math.cos(heading+a*sign);
      if(Math.hypot(x-boss.x,z-boss.z)<boss.r+.54||
         units.some(v=>v!==e&&!v.dead&&Math.hypot(x-v.x,z-v.z)<1.04&&
           Math.hypot(x-v.x,z-v.z)<Math.hypot(e.x-v.x,e.z-v.z)))continue;
      if(site?!site.canStep(e,x,z):!st.onPad({x,z,y:e.y}))continue;
      e.travel+=stride;e.x=x;e.z=z;e.y=yAt(x,z);break;
    }
  }
  const units=BAY.map((b,slot)=>{
    const [u,v]=HOMES[slot],{x,z}=point(u,v);
    return Object.assign(slot===2&&gun?gun.enemy:{},{escort:pursue,slot,home:{x,z,h:floorAt(x,z),w:4,d:3},range:RANGE,lane:RADIUS,phase:RANGE-RADIUS,dx:0,generation:0,
      dead:true,entering:false,defeatedAt:-99,elapsed:0,route:null,travel:0,heading:0,x,y:floorAt(x,z),z,
      carrierBlocks:(x,z)=>Math.hypot(x-boss.x,z-boss.z)<boss.r+.54,
      floorAt:(a,c)=>yAt(a,c),
      entrance:{progress:()=>0,launch:(e,dt,env)=>{
        if(e.elapsed>=0&&!e.route)e.route=routeOf(e);
        const landed=place(e);
        if(landed&&site?.follow&&dt)pursue(e,dt,env);
        return landed;
      }}});
  });
  if(gun){
    units[2].escortGun=gun;
    gun.onPad=p=>gun.enemy.hunting&&!gun.enemy.alert&&
      Math.hypot(p.x-gun.enemy.x,p.z-gun.enemy.z)<=6&&(site?.follow?gun.enemy.shotClear:site?site.track(gun.enemy,p):st.onPad(p));
  }
  // Persistent slots from construction: the view snapshots the roster once.
  for(const u of units)if(!roster.includes(u))roster.push(u);
  function clearUnits(){
    gun?.stop();waveIndex=0;
    for(const u of units)Object.assign(u,{dead:true,entering:false,nav:null,hunting:false,sensed:false,senseIn:0,alert:0,defeatedAt:-99,route:null,elapsed:0});
    Object.assign(wave,{on:false,inside:false,t:0,out:0,waitingForBay:false});boss.gate=0;
  }
  function deploy(p){
    // One wave of three, only once the last wave is all down.
    if(wave.on||units.some(u=>!u.dead))return;
    Object.assign(wave,{on:true,inside:true,clearAt:0,t:0,out:0});
    const start=({timber:0,tidal:2,stone:4})[boss.variant]??0;
    const roles=lineups[(start+waveIndex++)%lineups.length];
    if(gun)gun.active=roles[2]==='thrower'||gun.projectiles.length>0;
    for(const u of units){
      const kind=roles[u.slot]==='thrower'&&!gun?'basic':roles[u.slot];
      Object.assign(u,{kind,hunts:true,nav:null,hunting:false,senseIn:0,sensed:false,returning:false,station:kind==='thrower',
        height:kind==='thrower'?1.35:.87,state:'idle',stateT:0,released:false,elapsed:-(T.GATE+.08+u.slot*T.GAP),entering:true,dead:false,generation:u.generation+1,
        stun:0,brace:0,laugh:0,alert:0,launchX:0,launchZ:0,path:u.phase,route:null});
      if(site?.follow)u.hunting=u.sensed=site.track(u,p);
      place(u);
    }
  }
  // Runs even after the boss retires so a committed wave always finishes its roll-out.
  function tickUnits(dt){
    if(!wave.on)return;
    wave.t+=dt;
    for(const u of units)if(u.entering)u.elapsed+=dt;
    // The bay is busy (gate open, boss holds still) until the last bot is down the ramp.
    wave.inside=wave.t<wave.clearAt||units.some(u=>u.entering&&(!u.route||u.elapsed*T.ROLL<u.route.clear));
    if(wave.inside){boss.gate=Math.min(1,wave.t/T.GATE);wave.out=0}
    else{wave.out+=dt;boss.gate=Math.max(0,1-wave.out/T.GATE)}
    if(!boss.gate&&!wave.inside&&!units.some(u=>u.entering))wave.on=false;
  }
  // Small, uneven circuit between the headwall and the bay exits. Let
  // the shell coast to rest under the existing turn and aim telegraph.
  const offset={timber:0,tidal:1.8,stone:4.2};
  function patrol(dt,p,notice,free){
    const b=boss;
    const room=free&&b.state==='idle'&&!wave.on&&!bombs.length&&
      Math.hypot(p.x-b.x,p.z-b.z)>5;
    b.pacing=room&&!notice;
    if(!room){b.walkX=b.walkZ=0;return null}
    const amp=site?.approach(p)??1,phase=b.orbit,beat=phase+(offset[b.variant]||0);
    const side=1.24*Math.sin(phase),forward=1.08*(1-Math.cos(phase))+.08*Math.sin(2*phase);
    const goal=point(amp*side,amp*forward);
    const dx=goal.x-b.x,dz=goal.z-b.z,d=Math.hypot(dx,dz);
    if(b.pacing&&d<.18)b.orbit+=dt*(.53+.078*Math.sin(beat*3));
    const k=b.pacing?Math.min(9,(amp<1?1.65:.85)/Math.max(.001,d)):0;
    const blend=1-Math.exp(-12*dt);
    b.walkX+=(dx*k-b.walkX)*blend;b.walkZ+=(dz*k-b.walkZ)*blend;
    b.x+=b.walkX*dt;b.z+=b.walkZ*dt;b.y=floorAt(b.x,b.z);
    const turn=.49*Math.cos(phase+.26)+.088*Math.sin(beat*2);
    return b.pacing?(site?.yaw||0)+amp*turn*Math.min(1,phase*2.1):null;
  }
  // Presentation record of each detonation. It outlives its bomb, so the defeating hit (which clears
  // the bombs) still shows one. A returned bomb ends inside the hull: mark the shell it came through.
  function detonate(b,env,struck){
    const s=Math.hypot(b.vx,b.vz)||1,dx=struck?b.vx/s:0,dz=struck?b.vz/s:0;
    blasts.push({id:blastId++,at:env.time,x:b.x-dx*2.15,y:struck?b.y+.3:b.ground,z:b.z-dz*2.15,floor:struck?boss.y:b.ground,ground:!struck,dx,dz});
    if(blasts.length>3)blasts.shift();
  }
  // A valid hit knocks the carrier (body, pushout and view together) a short way along the bomb's
  // travel. It walks back to the same spot before HURT ends, so throws and patrol start unchanged.
  // Measure level, open floor under the trailing edge first, and shorten or drop the step without it.
  function stumble(b){
    boss.stumble=null;
    let dx=b?.vx||0,dz=b?.vz||0,s=Math.hypot(dx,dz);
    if(s<.01){dx=-Math.sin(boss.heading);dz=-Math.cos(boss.heading);s=1}
    dx/=s;dz/=s;
    const open=m=>[-.6,0,.6].every(a=>{
      const c=Math.cos(a),n=Math.sin(a),x=boss.x+dx*m+(dx*c-dz*n)*boss.r,z=boss.z+dz*m+(dz*c+dx*n)*boss.r;
      if(!site)return Math.abs(x-pad.x)<pad.w/2&&Math.abs(z-pad.z)<pad.d/2;
      return Math.abs(floorAt(x,z)-boss.y)<.4&&(!site.canStep||site.canStep(boss,x,z));
    });
    // Bay bots may still be on the ramp: keep its lip close to their route.
    const full=(boss.hits===1?.5:.64)*(wave.inside?.8:1);
    const reach=[full,full*.6,full*.3].find(open);
    if(reach)boss.stumble={x:boss.x,z:boss.z,dx,dz,reach};
  }
  function stagger(){
    const s=boss.stumble;if(!s)return;
    const e=(a,d)=>{const k=Math.max(0,Math.min(1,(boss.stateT-a)/d));return k*k*(3-2*k)};
    // First hit: one long give. Second: catches itself, then gives again.
    const k=(boss.hits===1?e(.04,.38):.58*e(.03,.25)+.42*e(.38,.27))*(1-e(1.02,.58));
    boss.x=s.x+s.dx*s.reach*k;boss.z=s.z+s.dz*s.reach*k;boss.y=floorAt(boss.x,boss.z);
    if(boss.stateT>=T.HURT)boss.stumble=null;
  }
  const st={site,boss,units,unit:units[0],bombs,blasts,pad,t:T,wave,active:false,retired:false,armed:false,variant:'timber',
    spawn:{x:pad.x,z:pad.z+pad.d/2-2.6},
    start(variant){this.active=true;this.retired=false;this.variant=boss.variant=variant||'timber';this.reset()},
    // Encounter exit or reset: everything, bots included.
    stop(){boss.tracking=false;boss.clawCounter=null;clearUnits();this.active=false;this.retired=false;boss.stumble=null;bombs.length=blasts.length=0;boss.state='idle'},
    // Boss cleanup only (culvert opened): bots already out keep patrolling and can still be defeated.
    retire(){wave.waitingForBay=false;boss.tracking=false;boss.clawCounter=null;this.active=false;this.retired=true;bombs.length=0;boss.sweepHit=true},
    tickUnits,
    reset(){clearUnits();boss.stage="normal";
      bombs.length=blasts.length=0;pingCool=0;boss.stumble=null;
      Object.assign(boss,{x:pad.x,y:pad.h,z:z0,orbit:0,called:false,tracking:false,pacing:false,walkX:0,walkZ:0,state:'idle',stateT:0,hits:0,invuln:0,released:false,
        lastHitAt:-99,pingAt:-99,defeatedAt:-99,generation:boss.generation+1,heading:site?.yaw||0,gate:0,clawCounter:null,grabSpin:-1,clawClang:-99,sweepCool:0,sweepHit:false});
    },
    onPad(p){if(site)return site.near(p);return Math.abs(p.x-pad.x)<pad.w/2+.4&&Math.abs(p.z-pad.z)<pad.d/2+.4},
    scoop(yaw=boss.heading){const s=Math.sin(yaw),c=Math.cos(yaw),lx=-2.5,lz=.9;
      return {x:boss.x+c*lx+s*lz,y:boss.y+4.7,z:boss.z-s*lx+c*lz}},
    live(){return bombs.some(b=>b.state==='flight'||b.state==='ground'||b.state==='return')},
    // Is the player inside the claw's swept volume right now (front arc, short reach, low)?
    inSweep(p){
      const dx=p.x-boss.x,dz=p.z-boss.z,d=Math.hypot(dx,dz);
      if(d>T.SWEEP_R)return false;
      const rel=Math.atan2(Math.sin(Math.atan2(dx,dz)-boss.heading),Math.cos(Math.atan2(dx,dz)-boss.heading));
      return Math.abs(rel)<=T.SWEEP_ARC&&p.y<(site?site.floor(p.x,p.z):pad.h)+T.SWEEP_H;
    },
    launch(tx,tz){
      const extra=site?.extraFlight?.(Math.hypot(tx-boss.x,tz-boss.z))||0;
      const o=this.scoop(),F=T.FLIGHT+extra,ground=boss.aimFloor??pad.h,floor=ground+T.BOMB_R;
      bombs.push({ground,returnTime:T.RETURN+extra*.7,id:nextId++,x:o.x,y:o.y,z:o.z,vx:(tx-o.x)/F,vz:(tz-o.z)/F,vy:((floor-o.y)+.5*T.GRAV*F*F)/F,
        state:'flight',age:0,fuse:0,tx,tz,returned:false,counted:false,boomT:0,spin:0,hop:0});
    },
    hit(env,impact){
      boss.hits++;boss.lastHitAt=env.time;boss.invuln=T.HURT;boss.stateT=0;
      env.sound('throwerBossStrike',boss,impact??{});
      // Bots already committed to the bay wave are not touched by the boss's defeat.
      if(boss.hits>=T.HITS){wave.waitingForBay=false;boss.stage='recoil';boss.state='dead';boss.defeatedAt=env.time;bombs.length=0}
      else{boss.stage=boss.hits===1?'scuffed':'exposed';boss.state='hurt';stumble(impact);env.sound('throwerBossPain',boss)}
    },
    // One frame. env: player, time, damage, sound, health, attacking() (spin active), sliding(), diving().
    update(dt,env){
      if(!dt)return;
      tickUnits(dt);
      if(!this.active)return;
      const p=env.player;
      boss.invuln=Math.max(0,boss.invuln-dt);pingCool=Math.max(0,pingCool-dt);boss.sweepCool=Math.max(0,boss.sweepCool-dt);
      const holding=boss.clawCounter?.phase==='hold';
      const committed=boss.state==='aim'||boss.state==='lob';
      if(!holding||committed)boss.stateT+=dt;
      // Detect a real body approach before the existing body pushes the feet
      // out. A spin reflected off a grounded bomb gets priority below.
      const bx=p.x-boss.x,bz=p.z-boss.z,range=Math.hypot(bx,bz);
      const engaged=!holding&&boss.state!=='dead'&&boss.state!=='hurt'&&boss.invuln<=0&&
        range<=boss.r+T.SPIN_R&&(!site||this.onPad(p)&&site.notice(p));
      const catchContact=engaged&&env.carrierContact?.(st,range,bx,bz);
      // Solid body: push the player out of the boss's footprint (no damage either way).
      {
        const dx=p.x-boss.x,dz=p.z-boss.z,d=Math.hypot(dx,dz);
        if(d<boss.r+.35&&p.y<pad.h+boss.height){const k=(boss.r+.35)/Math.max(.001,d);p.x=boss.x+dx*k;p.z=boss.z+dz*k}
        // Direct attacks on the body only ping: no damage.
        if(!catchContact&&env.attacking()&&d<boss.r+T.SPIN_R&&pingCool<=0){pingCool=.5;boss.pingAt=env.time;env.sound('rail')}
      }
      const dx=p.x-boss.x,dz=p.z-boss.z,dist=Math.hypot(dx,dz);
      const notice=site?.notice?site.notice(p):this.onPad(p);
      // First close, visible detection per encounter, even if tracking
      // started on the distant bank. Lost sight alone never rearms it.
      if(notice&&!boss.called&&dist<25&&boss.state!=='dead'){
        boss.called=true;env.sound('throwerNotice',boss);
      }
      // A retained target owns facing only. Attacks still require a
      // fresh, reachable mark, and a committed throw keeps its old mark.
      boss.tracking=site?.retains?notice||boss.tracking&&site.retains(p):notice;
      const facingBay=wave.waitingForBay&&!holding&&
        (boss.state==='idle'||boss.state==='wait'||boss.state==='recover');
      const course=facingBay?site.yaw:patrol(dt,p,boss.tracking,!holding&&!boss.gate&&!boss.sweepCool);
      if(!holding&&boss.state!=='dead'&&boss.state!=='hurt'&&!wave.inside&&!boss.gate){
        const want=course??(site&&!boss.tracking?site.yaw:Math.atan2(dx,dz)),delta=Math.atan2(Math.sin(want-boss.heading),Math.cos(want-boss.heading));
        if(boss.state==='idle'||boss.state==='wait'||boss.state==='recover')boss.heading+=Math.max(-.6,Math.min(.6,delta))*(1-Math.exp(-3*dt));
        // The windup keeps tracking, more slowly, so a sidestep early in the tell still matters.
        else if(boss.state==='sweep'&&boss.stateT<T.SWEEP_WIND*.6)boss.heading+=Math.max(-.4,Math.min(.4,delta))*(1-Math.exp(-2*dt));
      }
      // The ramp must open into the forward channel. Let Stone
      // turn its bay back toward them before a queued side-shot wave.
      // A reflected hit or an active claw hold naturally delays the turn.
      if(facingBay&&Math.cos(boss.heading-site.yaw)>.998){
        wave.waitingForBay=false;
        deploy(p);
      }
      // Close claw sweep. Only inside the range where the boss never lobbed, so longer-range play is unchanged.
      if(!holding&&(boss.state==='idle'||boss.state==='wait'||boss.state==='recover')&&!wave.waitingForBay&&!boss.gate&&!wave.inside&&boss.sweepCool<=0&&
         dist<=T.SWEEP_NEAR&&notice&&this.onPad(p)&&Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-boss.heading),Math.cos(Math.atan2(dx,dz)-boss.heading)))<T.SWEEP_ARC){
        boss.sweepFrom=boss.state;boss.state='sweep';boss.stateT=0;boss.sweepHit=false;env.sound('rail');
      }
      if(!holding||committed)switch(boss.state){
        case 'idle':
          if(boss.stateT>=T.IDLE&&notice&&dist>4.5&&!wave.waitingForBay&&!boss.gate&&!wave.inside&&
             Math.cos(Math.atan2(dx,dz)-boss.heading)>.998&&(!site?.canLob||site.canLob(p,this))){
            boss.state='aim';boss.stateT=0;boss.released=false;
            boss.walkX=boss.walkZ=0;
          // Snapshot the player's feet once, including the local bed/water level.
            boss.aimX=p.x;boss.aimZ=p.z;
            boss.aimFloor=site?.targetFloor?site.targetFloor(p):site?site.floor(p.x,p.z):pad.h;
            // Finish aligning to the locked floor mark during the tell.
            // One audio-only ticket for this committed aim; state/timing above are unchanged.
            boss.windupAudio={};
          }
          break;
        case 'aim':{
          const error=Math.atan2(boss.aimX-boss.x,boss.aimZ-boss.z)-boss.heading;
          boss.heading+=Math.atan2(Math.sin(error),Math.cos(error))*Math.min(1,dt*12);
          }
          if(boss.stateT>=T.WINDUP){boss.state='lob';boss.stateT=0}
          break;
        case 'lob':
          if(!boss.released&&boss.stateT>=T.LOB*.5){boss.released=true;this.launch(boss.aimX,boss.aimZ);env.sound('throwerBossToss',boss)}
          if(boss.stateT>=T.LOB){
            if(site?.sideShot?.({x:boss.aimX,z:boss.aimZ},boss)&&!wave.on&&units.every(u=>u.dead)){
              wave.waitingForBay=true;
            }else deploy(p);
            boss.state='wait';boss.stateT=0;
          }
          break;
        case 'wait':
          if(!this.live()&&boss.stateT>.2){boss.state='recover';boss.stateT=0}
          break;
        case 'recover':
          if(boss.stateT>=T.RECOVER){boss.state='idle';boss.stateT=0}
          break;
        case 'sweep':{
          const u=boss.stateT-T.SWEEP_WIND;
          if(u>=0&&u<T.SWEEP_HIT){
            if(u-dt<0)env.sound('spin');
            if(!catchContact&&!boss.sweepHit&&env.health()&&this.inSweep(p)){boss.sweepHit=true;env.damage(boss.x,boss.z)}
          }
          if(u>=T.SWEEP_HIT+T.SWEEP_SETTLE){
            boss.sweepCool=T.SWEEP_CD;boss.stateT=0;
            boss.state=this.live()?'wait':boss.sweepFrom==='recover'?'recover':'idle';
          }
          break;
        }
        case 'hurt':
          stagger();
          if(boss.stateT>=T.HURT){boss.state='idle';boss.stateT=0}
          break;
        case 'dead':
          if(boss.stateT>=2.4&&boss.stateT-dt<2.4)env.sound('throwerBossFinale',boss);
          boss.stage=boss.stateT<.4?'recoil':boss.stateT<2.4?'disabled':boss.stateT<3?'explosion':'wreck';
          break;
      }
      // Bombs keep running during the claw animation.
      let returnedHere=false;
      for(const b of bombs){
        b.age+=dt;
        if(b.state==='flight'){
          b.vy-=T.GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*6;
          if(b.y<=b.ground+T.BOMB_R&&b.vy<0){
            b.x=b.tx;b.z=b.tz;b.y=b.ground+T.BOMB_R;b.state='ground';b.fuse=0;b.hop=0;env.sound('throwerBossLand',b);
            // Strike once at touchdown. Use the painted aim center, independent
            // of flight integration error. The normal live fuse starts here.
            if(env.grounded&&env.health()&&Math.abs(p.y-b.ground)<.6&&
               Math.hypot(p.x-b.tx,p.z-b.tz)<=T.IMPACT_R)env.damage(b.tx,b.tz);
          }
        }else if(b.state==='ground'){
          b.fuse+=dt;b.hop+=dt;
          // Any intended attack in the grounded window sends it back to the boss.
          const ddx=p.x-b.x,ddz=p.z-b.z,dist=Math.hypot(ddx,ddz);
          const spun=env.attacking()&&dist<T.SPIN_R&&Math.abs(p.y+.63-b.y)<1.25;
          const slid=env.sliding()&&dist<T.SLIDE_R&&Math.abs(p.y-b.ground)<.6;
          const dived=env.diving()&&dist<1.5&&p.y<b.ground+1.4;
          const stomped=p.vy<0&&dist<.9&&p.y>b.y&&p.y<b.y+.9;
          if(spun||slid||dived||stomped||env.pulseHit?.(b)){
            returnedHere=true;if(spun)env.consumeCarrierSpin?.(st);
            const R=b.returnTime,tx=boss.x,ty=boss.y+2.6,tz=boss.z;
            b.state='return';b.returned=true;b.age=0;b.fuse=0;
            b.vx=(tx-b.x)/R;b.vz=(tz-b.z)/R;b.vy=((ty-b.y)+.5*T.GRAV*R*R)/R;
            env.sound('spin');
          }else if(b.fuse>=T.FUSE){
            b.state='boom';b.boomT=0;detonate(b,env,false);
            env.blastEnemies(b.x,b.ground,b.z,T.BLAST_R);
            if(env.health()&&Math.hypot(p.x-b.x,p.z-b.z)<T.BLAST_R&&p.y<b.ground+1.4)env.damage(b.x,b.z);
            env.sound('throwerBossFuse',b);
          }
        }else if(b.state==='return'){
          b.vy-=T.GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*12;
          if(b.age>=b.returnTime){
            detonate(b,env,true);
            // A returned bomb counts once; it is absorbed (no count) while the boss is invulnerable or already down.
            if(!b.counted&&boss.state!=='dead'&&boss.invuln<=0){b.counted=true;this.hit(env,b);b.state='burst'}
            else{b.counted=true;b.state='burst';b.absorbed=true}
            b.boomT=0;
          }
        }else{b.boomT+=dt}
      }
      if(catchContact&&!returnedHere&&!boss.clawCounter&&
         boss.state!=='dead'&&boss.state!=='hurt'&&env.carrierGrab?.(st,bx,bz,catchContact)){
        if(boss.state==='sweep'){boss.state=this.live()?'wait':'recover';boss.stateT=0;boss.sweepCool=T.SWEEP_CD}
      }
      for(let i=bombs.length-1;i>=0;i--){
        const b=bombs[i];
        if((b.state==='boom'&&b.boomT>T.BOOM)||(b.state==='burst'&&b.boomT>T.BURST))bombs.splice(i,1);
      }
    }
  };
  return st;
};
