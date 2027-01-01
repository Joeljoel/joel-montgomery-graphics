// v0.414 Filter Works campaign milestone 2: guard-room breach and catwalk chase. Classic script, global
// createWorksChase(d,w). Reuses chase.js (the verified demo crawler: planted pulls, swipe, oil drum, blind
// flails and head spin, hit volumes) in a pad frame laid along the coolant catwalk:
//   pad x (across) = ZC - room z,   pad z (along) = room x,   pad y = world y.
// Room = works-local (gallery) space. Greybox owns colliders and saved milestones.
// This module owns the crawler, scripted beats and control lock.
globalThis.createWorksChase=function(d,w){
  if(!globalThis.createChase)return null;
  const B=w.breach,A=w.arena413,H=20,ZC=-10.65;
  const OX=()=>d.origin+w.site.dx,DZ=w.site.dz;
  const pad={works:true,x:0,z:200,w:8.6,d:400,h:H};
  const st=globalThis.createChase(pad);
  const {boss,arms,oil,amber}=st;
  // The demo checks only longitudinal separation for a damaging catch.
  // Leave the centre lane and contact swipes intact, but don't score
  // that frontal catch at the flanks before the return can take over.
  st.gap=p=>{
    const lead=p.z-boss.z;
    return lead>0&&Math.abs(p.x-boss.x)>=boss.r-.3?Math.max(lead,st.t.CATCH):lead;
  };
  const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Stations along the catwalk (room x unless noted).
  const S={door:74,decoyX:75.65,decoyZ:-8.34,reach:3.28,emerge:77.2,barrelX:99,barrelZ:B.oilRest.front,
    hold:4.35,stop:135.7,gateZ:A.gate.z,park:[160.5,-20.6]};
  const toPad=(x,z)=>[ZC-(z-DZ),x-OX()];
  // A view of the real player in pad coordinates (getters and setters only, no copies).
  let real=null;
  const P={
    get x(){return ZC-(real.z-DZ)},set x(v){real.z=DZ+ZC-v},
    get z(){return real.x-OX()},set z(v){real.x=OX()+v},
    get y(){return real.y},set y(v){real.y=v},
    get vx(){return -real.vz},set vx(v){real.vz=-v},
    get vz(){return real.vx},set vz(v){real.vx=v},
    get vy(){return real.vy},set vy(v){real.vy=v},
    get face(){return real.face},set face(v){real.face=v}
  };
  let env=null;
  const nearCrawler=(b,base)=>Math.abs(real.y-H)<8&&Math.hypot(real.x-OX()-b.z,real.z-DZ-base+b.x)<36;
  // One-shot score hooks. Each is raised by the state change or contact itself, so it follows a late
  // Spin or a repeated slam. audio.js decides whether a hook has music; most are reserved and silent.
  const musicHit=name=>globalThis.joelAudio?.crawlerCue?.(name);
  // Only encounter status is recorded here.
  const say=(m,t=2.6)=>{d.message=m;d.notice=t};
  const penv={get player(){return P},get time(){return env.time},
    damage:(x,z)=>{
      // panicPose marks the actual sweep index before it dispatches contact.
      if(oil.phase==='wild'&&boss.mode==='blind'&&oil.hit===0)return;
      if(st.state!=='slam'||guardedTarget())env.damage(OX()+z,DZ+ZC-x)},sound:k=>{
      if(k==='crawlerOilRoar'&&nearCrawler(boss,ZC))
        globalThis.joelAudio?.reaction?.('oil',Math.hypot(real.x-OX()-boss.z,real.z-DZ-ZC+boss.x));
      if(!k.startsWith('crawler')||nearCrawler(boss,ZC)&&
        !(k==='crawlerDrag'&&oil.phase==='ready'&&boss.z>=oil.z-S.hold-.025))env.sound(k);
    },health:()=>env.health()};
  const M={st,drop:B.done?2:-1,state:'idle',t:0,lunge:null,kick:null,grab:null,scrapes:[],burst:null,knock:null,strike:null,
    cap:null,tear:null,wet:0,holding:false,stations:S,frame:{ZC,H},toPad,thuds:[]};
  // A heavy landing on the catwalk (pad coordinates). The view draws the dust, nothing reads it back.
  const thud=(x,z,size)=>{M.thuds.push({x,z,size,age:0});if(M.thuds.length>4)M.thuds.shift()};
  function placeBoss(z,x=0){boss.z=z;boss.x=x;boss.y=H}
  // A single ordinary patrol slot, at most two deployments in an attempt.
  // Coordinates are in the same pad frame as the existing claw rig.
  const bot=B.loader;
  const guard=M.blocked={};
  function retire(){
    Object.assign(bot,{dead:true,entering:false,defeatedAt:-Infinity,defeatBreak:null,
      hunting:false,returning:false,stun:0,carry:null,deckReturn:false,travel:0,launchX:0,launchZ:0});
  }
  function resetGuard(){
    retire();
    Object.assign(guard,{phase:'off',age:0,pull:null,armed:true,total:0,target:null});
    st.worksGrip=false;
  }
  function guardPhase(name){
    guard.phase=name;guard.age=0;
    guard.from=arms.map(a=>({...a}));
  }
  // Clear uninterrupted strip inside the pump rail, ahead of the guard
  // and short of the transfer gate. The tank shields the cooler side.
  function lane(x,z){
    return x>=-3.78&&x<=1.38&&z>=boss.z+3.22&&z<132&&
      !(x>oil.x-1.3&&Math.abs(z-oil.z)<1.44);
  }
  function guardedTarget(){
    return env.health()&&P.y>=H-.12&&P.y<H+1.04&&lane(P.x,P.z);
  }
  function placeBot(x,y,z){
    bot.x=OX()+z;bot.z=DZ+ZC-x;bot.y=H+y;
  }
  function flight(dt){
    const f=guard.target;
    if(!f||bot.dead||bot.carry!=='flight')return;
    const u=clamp((f.age+=dt)/f.duration,0,1);
    const roll=span(u,.79,.21);
    bot.turn=.68*span(u,0,.79)+.32*roll;
    const h=bot.turn*Math.PI*2;
    const lift=.48*(1-Math.cos(h));
    placeBot(mix(f.x0,f.x,u),f.y0*(1-u)+f.arc*4*u*(1-u)+lift,mix(f.z0,f.z,u));
    if(u<1)return;
    // The marker is locked. A late dodge onto it cannot create contact
    // damage. Hit, hop once, then roll forward into the normal patrol
    // with a safety interval.
    bot.carry='impact';bot.turn=0;bot.rollAge=0;env.sound('land');thud(f.x,f.z,1);
  }
  const HOP=.27,skip=.38;
  function rollOn(dt){
    const f=guard.target;
    if(bot.carry==='impact'){
      const u=Math.min(1,(bot.rollAge+=dt)/HOP);
      placeBot(f.x,1.5*u*(1-u),f.z+skip*u);
      if(u===1){bot.carry='roll';bot.rollAge=0;thud(f.x,f.z+skip,.5)}
      return;
    }
    if(bot.carry!=='roll')return;
    const u=span(bot.rollAge+=dt,0,.39);
    bot.turn=u;
    placeBot(f.x,.48*(1-Math.cos(2*Math.PI*u)),f.z+skip+(1.32-skip)*u);
    if(u<1)return;
    bot.entering=false;bot.carry=null;bot.turn=0;bot.safeUntil=env.time+.88;
    bot.dx=bot.x-bot.home.x;bot.lane=bot.z-bot.home.z+.39*bot.range;
    bot.path=.61*bot.range;bot.alert=0;guard.target=null;
  }
  // The catwalk has one continuous aisle. Each cooler recess opens
  // onto it, as do the two sides of the fallen tank. Use a straight
  // pursuit whenever the swept footprint clears those corners.
  function aisleClear(x,z,u,v){
    function hits(l,r,b,t){
      const dx=u-x,dz=v-z;
      let lo=0,hi=1;
      if(!dx){if(x<=l||x>=r)return false}
      else{lo=Math.max(lo,((dx>0?l:r)-x)/dx);hi=Math.min(hi,((dx>0?r:l)-x)/dx)}
      if(!dz){if(z<=b||z>=t)return false}
      else{lo=Math.max(lo,((dz>0?b:t)-z)/dz);hi=Math.min(hi,((dz>0?t:b)-z)/dz)}
      return lo<hi;
    }
    if(hits(97.5,100.5,-14.36,-11.36))return false;
    if(Math.min(z,v)<-14.47)for(const unit of w.units)
      if(hits(unit.x-3.03,unit.x+3.03,-21.53,-14.47))return false;
    return true;
  }
  bot.trackDeck=(p,dt)=>{
    const active=M.state==='chase'&&oil.phase==='ready'&&guard.phase!=='off';
    if(!active&&!bot.deckReturn)return false;
    const x=bot.x-OX(),z=bot.z-DZ;
    if(!active&&Math.abs(z+9.6)<.08&&x>=100.6&&x<=131.4){
      bot.deckReturn=false;
      bot.returning=true;bot.hunting=false;
      return false;
    }
    if(active&&!bot.deckReturn){
      bot.returnPoint={x:bot.x,z:bot.z};bot.alert=.19;bot.deckReturn=true;
    }
    bot.hunting=active;bot.returning=!active;
    bot.alert=Math.max(0,bot.alert-dt);
    if(bot.alert)return true;
    let u=active?clamp(p.x-OX(),98.1,141):clamp(x,101,130);
    let v=active?clamp(p.z-DZ,-21.44,-6.99):-9.6;
    // A player can stand on a housing or edge closer than a bot.
    if(v< -14.46)for(const unit of w.units){
      const dx=u-unit.x;
      if(Math.abs(dx)<3.04){
        if(3.04-Math.abs(dx)<-14.46-v)u=unit.x+Math.sign(dx||1)*3.04;
        else v=-14.46;
      }
    }
    if(u<100.52&&v< -11.34){
      if(100.52-u> -11.34-v)v=-11.34;
      else u=100.52;
    }
    if(!aisleClear(x,z,u,v)){
      // Return through this bay's mouth, then turn into the target bay.
      const center=-10.3;
      if(!aisleClear(x,z,u,center))u=x;
      v=center;
    }
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(len>.001){
      const step=Math.min(len,dt*(active?5.5:3.15));
      bot.heading=Math.atan2(dx,dz);bot.travel+=step;
      bot.x+=dx*step/len;bot.z+=dz*step/len;
    }
    return true;
  };
  // Coolant numbers are mounted on the unit centres. Keep the pump-side
  // arm free for the catch and the other claw planted against the shell.
  function retreat(dt){
    const g=guard,a=arms[0],line=w.units[5].x;
    if(P.z<line-3)g.armed=true;
    if(!g.pull){
      if(!g.armed||P.z<=line||!onDeck(real)||!env.health()||
        (g.phase!=='rest'&&g.phase!=='plant')||bot.entering)return false;
      g.pull={age:0,from:{...a},lean:boss.lean};
      M.grab={side:-1,stage:'reach',age:0};st.worksGrip=true;
      env.sound('rail');
    }
    const r=g.pull,t=r.age+=dt;
    // Reach .06-.67, reel to 1.89, cock to 2.12, cast to 2.32, fly .70 s,
    // hit the deck and get up. The claw owns Joelbot only until the release.
    const FREE=2.32,air=.70,DOWN=FREE+air,UP=DOWN+.62;
    const extend=span(t,.06,.61),back=span(t,2.52,.56),reach=extend-back;
    if(!r.catch&&t>=.67){
      r.catch={x:P.x,y:P.y-H,z:P.z};
      env.capture();env.sound('grab');B.lock=M.holding=true;
      M.grab.stage='hoist';g.armed=false;
    }
    const p=r.catch||{x:P.x,y:P.y-H,z:P.z},high=p.x>3.35;
    const clear=span(t,.71,high?.37:.22),draw=span(t,high?1.07:.81,high?.82:1.08);
    const cock=span(t,1.86,.26),cast=clamp((t-2.12)/(FREE-2.12),0,1)**1.7;
    // Lift clear of a cooler before crossing its edge. Keep the long pull
    // over the open aisle, then throw to a spot outside slam range.
    const holdZ=boss.z+5.95,fromZ=holdZ+1.05,toZ=boss.z+9.05,fromY=3.2;
    let x=mix(p.x,-1.08,high?span(t,1.06,.32):draw);
    let y=mix(mix(p.y,high?5.1:Math.max(p.y,1.74),clear),2.9,span(t,1.42,.44))+.62*cock;
    let z=mix(p.z,holdZ,draw)-.72*cock;
    y=mix(y,fromY,cast);z=mix(z,fromZ,cast);
    if(r.catch&&M.holding){
      M.grab.age=t-.67;
      if(t<FREE)carry(x,y,z);
      else{
        if(M.grab.stage==='hoist'){M.grab.stage='cast';env.sound('crawlerSweep')}
        const v=Math.min(air,t-FREE);
        M.grab.age=t-FREE;
        fly(x,fromY,fromZ,x,toZ,air,v);
        if(t>=DOWN){
          const s=Math.min(1,(t-DOWN)/.24);
          P.z=toZ+.42*s*(2-s);
          if(M.grab.stage==='cast'){M.grab.stage='impact';env.deckHit();env.sound('impact');thud(x,toZ,1.15)}
          M.grab.age=t-DOWN;
        }
      }
      if(t>=UP){
        M.holding=B.lock=false;
        env.land(true);bot.safeUntil=env.time+.92;
      }
    }
    if(t>=FREE){const q=span(t,FREE,.22);y=fromY-.85*q;z=fromZ+.7*q}
    const close=span(t,.58,.13)-span(t,FREE-.05,.09);
    const arch=Math.sin(Math.PI*reach);
    // Approach from inside the railing. In a deep recess the elbow
    // passes overhead so the piston descends into the bay from above.
    const yaw=Math.PI*(span(x,-2.88,1.36)-.5);
    hand(a,x-1.12*Math.sin(yaw),y+.36+arch*2.35,z-boss.z-1.12*Math.cos(yaw),
      -Math.PI/2,.57-.52*close,4.18);
    const over=span(p.x,2.6,1.25)*(1-span(t,1.06,.48));
    a.yaw=yaw;a.ex=mix(-2.52,a.x,over);a.ez=mix(.8+.33*a.z,a.z-1.08,over);
    a.ey+=2.32*over;
    a.y+=5.2*over*(1-span(t,.49,.18));
    for(const k of keys)a[k]=mix(r.from[k],a[k],reach);
    a.grip=close;M.grab.ext=Math.hypot(a.x+2.74,a.y-2.67,a.z-.52);
    // Lean into the reach, sit back against the load, then drive through.
    const load=span(t,.70,.42)*(1-span(t,2.10,.20)),drive=span(t,2.10,.22)*(1-span(t,2.46,.6));
    boss.lean=r.lean+.19*reach*(1-load)-.17*load-.10*cock*(1-cast)+.21*drive;
    boss.surge=.26*extend*(1-span(t,.70,.42))-.34*load+.46*drive;boss.sway=-.20*load+.14*drive;
    if(t>=UP){
      boss.lean=r.lean;g.pull=null;M.grab=null;st.worksGrip=false;guardPhase('rest');
    }
    return true;
  }
  function brace(dt){
    const g=guard,a=arms[0],post=arms[1],gap=P.z-boss.z;
    if(g.phase==='off'){
      boss.pulling=false;boss.zone=null;boss.mode='brace';
      guardPhase('plant');
    }
    if(retreat(dt))return;
    g.age+=dt;
    const t=g.age;
    // Existing bay slam clock, radius, impact, jump clearance and pose.
    // Lock it on a safe deck point, never arm the coolant port here.
    if(g.phase==='slam'){
      st.update(dt,penv);
      // Keep the supporting claw still through the opposite arm's blow.
      hand(post,oil.x,1.78,S.hold-1.42,-.14,.08,3.35);
      if(st.end.time>=2.42){
        st.state='chasing';st.end.mark=false;boss.mode='brace';guardPhase('rest');
      }
    }else{
      // Dig in behind (.0-.7), heave to the shoulder (.74-1.46), sink back
      // on the loaded side (1.5-1.95), then step the torso through the cast.
      const draw=g.phase==='throw',get=draw?span(t,.01,.63):0,
        load=draw?span(t,.74,.72):0,cast=draw?span(t,1.99,.36):0,
        follow=draw?span(t,2.33,.30):0,back=draw?span(t,2.78,.60):0;
      const pull=get-back,high=load-follow,drive=cast-back;
      const cock=draw?span(t,1.50,.42):0,sink=cock*(1-cast);
      const settle=g.phase==='plant'?span(t,0,.29):1;
      boss.mode=draw?'pitch':'brace';boss.pulling=false;
      boss.lean=.075*settle-.25*high-.09*sink+.29*drive;
      boss.heave=-.13*settle-.16*pull*(1-load)+.34*high-.27*sink-.21*drive+.038*Math.sin(M.t*3.4);
      // Feet stay planted. The hull rides over the back pair, then the front.
      boss.surge=-.20*pull*(1-load)-.36*high*(1-cast)-.18*sink+.50*drive;boss.sway=-.22*pull*(1-cast)-.12*sink+.24*drive;
      boss.twist=.26*pull-.27*high-.44*drive;boss.bank=-.12*high+.083*drive;
      // The inboard claw keeps purchase on the near shoulder of the tank.
      hand(post,oil.x,1.78,S.hold-1.42,-.14,.08,3.35+.21*high);
      const scoop=draw?span(t,.74,.72):0;
      hand(a,-3.08-.23*pull+.88*drive,1.83+.19*pull+2.18*load+.74*cock-.32*cast-2.46*follow-.33*back,
        1.65-4.04*pull+3.86*scoop-.62*cock+3.06*cast-2.16*back,-.11-.22*high-.27*drive,
        .12+.33*get-.41*span(t,.62,.13)*get+.52*drive-.37*back,3.2+2.09*high);
      a.ez-=1.25*(get-scoop);a.yaw=-.35+.29*pull;
      for(let i=0;i<2;i++)for(const k of keys)arms[i][k]=mix(g.from[i][k],arms[i][k],span(t,0,.32));
      if(draw){
        if(!g.target&&t>=.47&&t<.72){
          const {x,z}=g.locked;
          g.target={x,z,age:0};g.total++;
          Object.assign(bot,{generation:(bot.generation||0)+1,dead:false,entering:true,heading:Math.PI/2,
            carry:'pickup',deckReturn:false,hunting:false,returning:false,turn:0,brace:0,laugh:0,stun:0,travel:0,defeatBreak:null,launchX:0,launchZ:0});
          placeBot(-3.31,0,boss.z-2.39);
        }
        if(bot.carry==='pickup'&&t>=.7){env.sound('grab');bot.carry='held'}
        if(bot.carry==='held'){
          const h=a.y-1.83,z=boss.z+a.z-1.12*Math.sin(a.pitch);
          // It hangs in the closed hook, swinging a little against the pull.
          bot.turn=.035*Math.sin(t*9)*load*(1-cast)-.05*sink;
          placeBot(a.x,Math.max(0,h)*span(t,.70,.13),z);
          if(t>=2.26){
            const f=g.target;
            Object.assign(f,{x0:a.x,y0:h,z0:z,duration:.92+(f.z-z)*.026,arc:2.15+.05*(f.z-z)});
            bot.carry='flight';env.sound('crawlerSweep');
          }
        }
        if(t>=3.42)guardPhase('rest');
      }else if(t>(g.phase==='plant'?.56:1.37)&&!bot.entering&&guardedTarget()){
        if(Math.hypot(P.x,gap)<=7.4&&P.x<oil.x-1.36){
          guardPhase('slam');st.state='slam';boss.side=-1;boss.mode='aim';
          Object.assign(st.end,{x:P.x,z:P.z,time:0,mark:true,struck:false,bait:false});
          env.sound('rail');
        }else if(gap>=8.35&&g.total<2&&bot.dead&&env.time-bot.defeatedAt>1.4){
          // Aim once, while the player is still in the exposed lane.
          // Even at minimum range leave room for the complete roll.
          g.locked={x:clamp(P.x,-2.71,.11),z:clamp(P.z-3.4,100,127)};
          guardPhase('throw');
        }
      }
    }
    const r=Math.hypot(P.x,P.z-boss.z);
    if(r<boss.r+.35&&P.y<H+boss.height){
      const k=(boss.r+.35)/Math.max(.001,r);P.x*=k;P.z=boss.z+(P.z-boss.z)*k;
    }
  }
  const tankTop=B.reservoir.h;
  function hideAll(){
    B.reservoir.h=tankTop;
    resetGuard();M.lunge=M.kick=M.pass=null;st.openReach=boss.turning=false;
    st.active=false;M.state='idle';M.t=0;M.grab=null;M.holding=false;M.burst=M.knock=M.strike=M.cap=M.tear=M.rip=null;M.wet=0;
    boss.stride=0;M.leash=null;M.inside=M.crossed=false;st.worksGrip=false;M.capFall=M.cast=null;M.aim=0;for(const a of arms)a.grip=0;M.hit=M.landed=false;M.scrapes.length=M.thuds.length=0;boss.sway=boss.surge=0;
    Object.assign(oil,{x:ZC-S.barrelZ,z:S.barrelX,phase:'ready',age:0,flight:0});
  }
  // Fresh chase objects every attempt: oil drum ready between Coolant 2 and 3, no amber drum in the campaign.
  function arm(){
    resetGuard();st.reset();st.state='chasing';
    const [ox,oz]=toPad(OX()+S.barrelX,DZ+S.barrelZ);
    Object.assign(oil,{x:ox,z:oz,phase:'ready',age:0,flight:0});
    Object.assign(amber,{phase:'spent',age:10,bind:0,x:99,z:-999});
    placeBoss(S.emerge);boss.mode='idle';boss.yaw=0;
  }
  function parked(){
    st.reset();st.state='parked';st.active=true;
    oil.phase=amber.phase='spent';oil.age=amber.age=10;
    const [px,pz]=toPad(OX()+S.park[0],DZ+S.park[1]);
    placeBoss(pz,px);boss.mode='dormant';boss.yaw=Math.PI;boss.lean=boss.twist=boss.bank=0;boss.heave=-.12;
    restArms(1);
    M.state='parked';
  }
  function restArms(f=1){
    for(const a of arms){
      const s=a.side;
      const target={x:s*3.42,y:1.7,z:1.9,pitch:-.2,yaw:s*1.1,open:.08,ex:s*3.7,ey:3.1,ez:1.3};
      for(const k in target)a[k]=mix(a[k]??target[k],target[k],f);
    }
  }
  M.reset=()=>{hideAll();M.drop=B.done?2:-1;if(B.done)parked();arena.reset()};
  M.canRupture=()=>!M.holding&&!B.reservoir.broken&&M.drop>=.87&&M.state==='chase'&&oil.phase==='ready'&&st.active;
  // The fallen shell is about 1.05 in radius. Reach its surface from any
  // open side with the same 1.45 a normal Spin has on a patrol, and up its
  // 3.7 height on a hop. Pulse still supplies its own contact at the shell.
  Object.assign(oil,{strike:2.5,tall:2.3});
  // Nothing solid may stand between Joelbot and the shell (coolers, gate, grates).
  function openStrike(p){
    const r=B.reservoir,y=Math.max(p.y+.55,H+.3),dx=r.x-p.x,dz=r.z-p.z;
    for(const b of d.platforms){
      if(b===r||b.broken||b.contains||b.topAt||b.radius||b.h<=y||b.h-(b.thickness??1.6)>=y)continue;
      let lo=0,hi=1;
      for(const [o,v,c,s] of [[p.x,dx,b.x,b.w/2],[p.z,dz,b.z,b.d/2]]){
        if(!v){if(Math.abs(o-c)>=s){lo=2;break}continue}
        const m=(c-o)/v,k=s/Math.abs(v);lo=Math.max(lo,m-k);hi=Math.min(hi,m+k);
      }
      if(lo<hi)return false;
    }
    return true;
  }
  // A notice can outlast proximity. Match the strike in chase.js without mutating the pad player.
  M.canSpinOil=p=>!!env&&M.canRupture()&&Math.abs(p.y-H)<=oil.tall&&
    Math.hypot(ZC-(p.z-DZ)-oil.x,p.x-OX()-oil.z)<=oil.strike&&openStrike(p);
  M.spin=p=>{
    if(!env||!M.canRupture()||!openStrike(p))return false;
    const state=st.state;real=p;
    st.state='chasing';st.spin(P,penv);
    if(oil.phase==='ready'){st.state=state;return false}
    M.kick={lift:0,pitch:0,hit:false};
    musicHit('oil');say('Oil on the visor',1.6);
    if(guard.pull){guard.pull=null;M.grab=null;st.worksGrip=false;arms[0].grip=0}
    if(guard.phase!=='off'){
      // Interrupt the unreleased attack only. A committed throw still lands.
      if(bot.carry==='pickup'||bot.carry==='held')retire();
      guard.phase='off';st.end.mark=false;boss.zone=null;
      boss.age=0;boss.blend=true;for(const a of arms)for(const k of keys)a.from[k]=a[k];
      boss.mode='stagger';boss.staggerT=oil.flight+.1;boss.pulling=false;
    }
    return true;
  };
  // ---------- scripted beats ----------
  function breach(dt){
    const t=M.t;
    if(!M.burst){
      M.burst={};M.holding=true;env.capture();B.doorOpen=true;w.arena.broken=true;B.lock=true;st.active=true;say('The crawler breaks out!',2.4);
      env.sound('breach');env.sound('splash');musicHit('breach');
    }
    // Claw out of the doorway, both arms reaching through and planting on the deck.
    const out=ease(t/.62);
    placeBoss(mix(S.door-3.2,S.emerge,out));
    boss.mode=t<.9?'burst':t<2.3?'strike':'drag';
    if(t>=.15&&!M.knock){
      // Actual deck contact solves y(t)=H. Carry most of the shove
      // in flight and dissipate the remainder in a short skid.
      const up=6.2,g=env.gravity,air=(up+Math.sqrt(up*up+2*g*Math.max(0,P.y-H)))/g;
      const vx=(.12-P.x)/(air+.095),vz=(89.5-P.z)/(air+.095);
      M.knock={x:P.x,z:P.z,y:P.y,up,g,air,vx,vz};
      env.knock(vz,-vx,up);
    }
    if(M.knock){
      const k=M.knock,u=t-.15,v=Math.min(k.air,u),q=Math.max(0,u-v);
      const drag=Math.max(0,1-q/.19),travel=v+.095*(1-drag*drag);
      P.z=k.z+k.vz*travel;P.x=k.x+k.vx*travel;
      P.y=Math.max(H,k.y+k.up*v-.5*k.g*v*v);
      P.vz=k.vz*drag;P.vx=k.vx*drag;P.vy=u<k.air?k.up-k.g*u:0;
      if(u>=k.air&&!k.hit){k.hit=t;env.deckHit();env.sound('impact')}
    }
    // Rear up and strike the ceiling while Joelbot is down.
    if(t>=.9&&!M.strike){M.strike={t:0};}
    if(M.strike){
      M.strike.t+=dt;
      if(M.strike.t>=.42&&!M.strike.hit){M.strike.hit=true;env.sound('impact')}
    }
    poseBreach(t);
    // Start loading the shoulder as the west-facing lens takes over.
    if(t>2.84)openingStrike(Math.min(0,t-3.15));
    // Panels fall in a wave from the guard room east; the riser grate comes up last.
    for(const [i,b] of B.panels.entries()){
      const start=1.32+.17*i,dur=b.kind2==='riser'?.7:.58;
      const was=b.t;B.setPanel(b,ease((t-start)/dur));
      if(was<1&&b.t===1)env.sound(b.kind2==='riser'?'crawlerRiser':'crawlerRoof');
    }
    if(t>=3.15){
      B.lock=M.holding=false;env.land(false);M.state='chase';M.t=0;
      st.state='chasing';
    }
  }
  // No attack volume, capture or input override. Drive the pump-side arm
  // at the trailing boot, then hold the world contact while the hull dives.
  function openingStrike(t){
    const j=M.lunge??={side:-1,ext:0};
    j.t=t;
    const load=span(t,-.31,.39),reach=span(t,.095,.227);
    const fire=clamp((t-.16)/.18,0,1)**2.6;
    const press=span(t,.31,.117),yank=span(t,.49,.13),back=span(t,.52,.29);
    const high=load*(1-fire),drive=span(t,.084,.299)*(1-back),crush=press*(1-yank);
    if(t>=.13&&!j.air){j.air=true;env.sound('crawlerSweep')}
    if(!j.hit){
      j.x=clamp(P.x-1.38,-2.75,1.74);j.z=P.z-1.45;
      if(t>=.34){
        j.hit=true;M.drop=0;M.burst.releaseX=P.z;
        env.sound('crawlerSlam');env.rumble?.(1.12);thud(j.x,j.z,1.48);
      }
    }
    // Drive the boot rig only during the chassis step.
    boss.mode=t>.098&&t<.468?'drag':j.hit?'impact':'aim';
    boss.z=S.emerge+3.15*span(t,.098,.37);
    boss.lean=-.23*high+.31*drive+.09*crush;
    boss.heave=.31*high-.23*drive-.25*crush+.16*yank*(1-back);
    boss.bank=.14*high-.16*drive-.035*crush;
    boss.twist=-.27*high+.24*drive+.113*crush;
    boss.surge=-.39*high+.65*drive+.23*crush;
    const a=arms[0],post=arms[1],point=reach*(1-back);
    const deck=1.72231853; // lowest closed tooth in Crawler.glb
    hand(a,mix(-2.4-.69*load,j.x,point),
      mix(1.7+4.25*load,deck,fire)+1.51*yank*(1-back),
      mix(2.3-.8*high,j.z-boss.z,point),-.4*(1-load)-.62*high-.42*yank*(1-back),
      .18*(1-fire)+.12*high+.09*yank,3+2.54*load*(1-back)-.91*drive-.93*crush);
    a.yaw=-.35*(1-reach)-.74*back;
    a.ex=-3.4+.68*point-.29*back;a.ey+=.43*back;a.ez=1.4+2.2*point+.74*crush;
    j.ext=Math.hypot(a.x-a.ex,a.y-a.ey,a.z-a.ez);
    // Opposite hand braces ahead of the advancing chassis.
    hand(post,2.4-.17*load,mix(1.7,deck,load)+.72*Math.sin(Math.PI*load),
      2.3+2.55*load+S.emerge-boss.z,-.4*(1-load),.18*(1-load),3+.84*load-.83*drive);
    post.yaw=.35*(1-load);post.ex=mix(3.4,3.69,load);post.ey-=.31*back;
    if(back===1){
      M.lunge=null;boss.mode='drag';boss.planted=1;boss.gait=st.t.PULL;
      boss.rear=.43;boss.pin=boss.z+.43;boss.age=0;boss.blend=true;boss.cd=1.6;
      for(const arm of arms)for(const k of keys)arm.from[k]=arm[k];
    }
  }
  function dropTank(dt){
    const before=M.drop;
    // Preserve the free fall at walking speed. Sprint/dash compress the
    // release only as needed to seat the tank before the first Spin.
    M.drop+=dt;
    if(before<.87){
      const start=M.burst.releaseX;
      M.drop=Math.max(M.drop,.87*clamp((P.z-start)/(96.8-start),0,1));
      if(M.drop>=.87){
        B.reservoir.broken=undefined;
        env.sound('crawlerRoof');env.rumble?.(.48);thud(oil.x,oil.z,.85);
      }
    }
  }
  function poseBreach(t){
    const reach=ease(t/.45)*(1-ease((t-.7)/.35));
    const rear=M.strike?ease(M.strike.t/.42)*(1-ease((M.strike.t-.6)/.7)):0;
    boss.lean=-.18*reach-.3*rear;boss.heave=.15*reach+.35*rear;boss.twist=.08*Math.sin(t*9)*reach;boss.bank=0;
    for(const a of arms){
      const s=a.side;
      // Burst: both claws thrust out of the frame and slam down onto the catwalk ahead.
      let x=s*mix(2.4,3.3,reach),y=mix(3.2,1.7,ease((t-.35)/.3)),z=mix(1.2,4.6,reach)+1.1*ease((t-.35)/.3);
      let pitch=-.4-.9*(1-ease((t-.35)/.3)),open=.18;
      if(s>0&&rear){x=mix(x,1.6,rear);y=mix(y,10.2,rear);z=mix(z,3.4,rear);pitch=mix(pitch,-2.9,rear);open=.05}
      Object.assign(a,{x,y,z,pitch,yaw:s*.35,open,ex:s*3.4,ey:(2.7+y)*.5+.8,ez:(.5+z)*.5});
    }
  }
  // Campaign hydraulic catch. This trigger belongs to the crawler, not to
  // a lead-distance test on Joelbot. All marks use the existing catwalk axes.
  const lift={x:4.31,y:2.56,z:3.59},ground={x:4.13,y:0,z:4.44};
  const span=(t,start,length)=>ease((t-start)/length);
  function carry(x,y,z){
    P.x=x;P.y=H+y;P.z=z;
    P.vx=P.vy=P.vz=0;
  }
  // Real gravity between two deck points: height y0 at the release, 0 on contact.
  function fly(x0,y0,z0,x1,z1,air,v){
    const g=env.gravity,up=g*air/2-y0/air,u=v/air;
    P.x=mix(x0,x1,u);P.z=mix(z0,z1,u);P.y=H+Math.max(0,y0+up*v-g*v*v/2);
    P.vx=(x1-x0)/air;P.vz=(z1-z0)/air;P.vy=up-g*v;
    if(v>=air){P.y=H;P.vx=P.vy=P.vz=0}
  }
  function hand(a,x,y,z,pitch,open,elbow=3.8){
    const s=a.side;
    Object.assign(a,{x,y,z,pitch,yaw:s*.08,open,
      ex:mix(s*3.12,x,.32),ey:elbow,ez:.7+z*.26});
  }
  function stage(name){
    M.grab.stage=name;M.grab.age=0;
  }
  function startGrab(){
    resetGuard();
    M.state='grab';M.t=0;M.grab={side:1,age:0,stage:'reach',slams:0};
    boss.mode='grab';boss.zone=null;boss.pulling=false;boss.lean=boss.twist=boss.bank=0;
    st.worksGrip=true;env.sound('rail');if(!M.leash)restArms();musicHit(M.leash?'retrieve':'reach');
  }
  M.escape=()=>{
    if(!M.holding||M.state!=='grab'||M.grab?.stage!=='hold'||!env.health())return false;
    M.cast={pull:span(M.grab.age,1.39,.26),x:P.x,y:P.y-H,z:P.z,lean:boss.lean,heave:boss.heave};
    M.state=M.leash?'return':'breakout';M.landed=false;M.t=0;M.grab=null;M.hit=true;
    globalThis.joelAudio?.reaction?.('escape');
    env.spinFree();env.sound('impact');musicHit('spin-hit');say('Visor hit!',.8);
    return true;
  };
  function heldAt(x,y,z){
    if(!M.leash){carry(x,y,boss.z+z);return}
    const c=Math.cos(boss.yaw),s=Math.sin(boss.yaw),dx=x-gripLane;
    carry(boss.x+c*dx+s*z,y,boss.z+c*z-s*dx);
  }
  // Escape catch: a fast open-claw lunge while Joelbot keeps his own flight. It aims at where his
  // motion puts him at the closing beat. The lead runs out exactly there, so the jaws always meet the
  // live body, whatever he steers, and nothing owns him before that.
  const SNATCH=.26;
  function snatch(dt){
    const g=M.grab,r=M.leash,from=r.pose,t=g.age+=dt,a=arms[1];
    // The shot clock reaches the ordinary catch beat (.58) at contact: same camera, same hull turn.
    M.t=.58*Math.min(1,t/SNATCH);
    if(!env.health()){M.holding=B.lock=st.worksGrip=false;M.grab=null;M.state='defeat';return}
    const left=Math.max(0,SNATCH-t),u=span(t,0,SNATCH*.92),delta=r.yaw-r.from;
    boss.yaw=r.from+Math.atan2(Math.sin(delta),Math.cos(delta))*span(M.t,.55,.74);
    const c=Math.cos(boss.yaw),s=Math.sin(boss.yaw);
    const dx=P.x+P.vx*left-boss.x,dz=P.z+P.vz*left-boss.z;
    const fall=env.grounded?0:P.vy*left-env.gravity*left*left/2;
    restArms();
    clasp(a,c*dx-s*dz,Math.max(0,P.y-H+fall),s*dx+c*dz,1,.41-.335*span(t,SNATCH-.08,.08));
    arms.forEach((b,i)=>{for(const k of keys)b[k]=mix(from.arms[i][k],b[k],u)});
    a.grip=u;g.ext=Math.hypot(a.x-2.74,a.y-2.67,a.z-.52);
    for(const k of ['lean','twist','bank','heave'])boss[k]=mix(from[k],k==='lean'?.1:0,u);
    boss.surge=from.surge*(1-u);
    if(t<SNATCH)return;
    // Contact. A few centimetres of give take up his speed, then the usual reel takes over.
    g.from={x:P.x,y:P.y-H,z:P.z};g.give={x:P.vx,y:P.vy,z:P.vz};g.recoil=boss.lean;
    B.lock=M.holding=true;env.capture();
    env.sound('grab');stage('hoist');musicHit('catch');
  }
  function grab(dt){
    if(M.leash&&M.grab.stage==='reach'){snatch(dt);return}
    const g=M.grab,t=g.age+=dt,a=arms[1];
    let wx,wy,wz,open=.075;
    if(M.leash){
      const r=M.leash,delta=r.yaw-r.from;
      boss.yaw=r.from+Math.atan2(Math.sin(delta),Math.cos(delta))*span(M.t,.55,.74);
    }
    boss.heave=.06*Math.sin(t*4);boss.lean=-.065;
    if(g.recoil)boss.lean=mix(g.recoil,-.065,g.stage==='hoist'&&!g.slams?span(t,0,.24):1);
    if(g.stage==='reach'){
      const q=gripLocal();
      wx=q.x;wy=q.y+1.65;wz=q.z;
      open=.41-.34*span(t,.48,.10);
      if(t>=.58){
        g.from={x:P.x,y:P.y-H,z:P.z};B.lock=M.holding=true;env.capture();
        env.sound('grab');stage('hoist');musicHit('catch');
      }
    }else{
      const from=g.from;
      if(g.stage==='hoist'){
        const u=span(t,0,.73);
        if(M.leash){
          // Reel through the torn opening, then carry around the hull to the face.
          const y=mix(from.y,lift.y,u)+.59*Math.sin(u*Math.PI);
          if(g.slams)heldAt(mix(ground.x,lift.x,u),y,mix(ground.z,lift.z,u));
          else{
            const gate=145.7,through=span(u,0,.19),around=span(u,.19,.81);
            const a=Math.atan2(gripLane-boss.x,gate-boss.z),delta=M.leash.dir-a;
            const angle=a+Math.atan2(Math.sin(delta),Math.cos(delta))*around;
            const radius=mix(Math.hypot(gripLane-boss.x,gate-boss.z),
              Math.hypot(lift.x-gripLane,lift.z),Math.min(1,around*1.65));
            const give=.045*(1-Math.exp(-t/.045)),v=g.give;
            carry(mix(from.x+v.x*give,boss.x+radius*Math.sin(angle),through),Math.max(0,y+v.y*give*(1-u)),
              mix(from.z+v.z*give,boss.z+radius*Math.cos(angle),through));
          }
        }else carry(mix(from.x,lift.x,u),mix(from.y,lift.y,u)+.59*Math.sin(u*Math.PI),mix(from.z,boss.z+lift.z,u));
        if(t>=.73){stage('hold');env.sound('rail');musicHit('hold');}
      }else if(g.stage==='hold'){
        const u=span(t,1.4,.26);
        heldAt(lift.x,lift.y+.045*Math.sin(7*t)+.54*u,lift.z+.27*u);
        boss.lean=-.065-.11*u;
        if(t>=1.66)stage('slam');
      }else if(g.stage==='slam'){
        const u=Math.min(1,t/.14)**2.4;
        heldAt(mix(lift.x,ground.x,u),mix(lift.y+.54,0,u),mix(lift.z+.27,ground.z,u));
        boss.lean=mix(-.175,.29,u);boss.heave=-.25*u;
        if(u===1){
          g.slams++;stage('floor');env.deckHit();env.sound('impact');musicHit('failed-slam');env.pain(OX()+boss.z,DZ+ZC-boss.x);
          M.scrapes.push({x:P.x,z:P.z,age:0,big:true});
          if(!env.health()){M.holding=B.lock=st.worksGrip=false;M.grab=null;M.state='defeat';return}
          heldAt(ground.x,0,ground.z);env.capture();
        }
      }else{
        heldAt(ground.x,0,ground.z);boss.lean=.29-.355*span(t,0,.34);boss.heave=-.25*(1-span(t,0,.22));
        if(t>=.59){g.from={x:P.x,y:0,z:P.z};stage('hoist');env.sound('grab');musicHit('relift')}
      }
      real.face=-Math.PI/2+boss.yaw;
      const q=gripLocal();
      wx=q.x;wy=q.y+1.65;wz=q.z;
    }
    clasp(a,wx,wy-1.65,wz,g.stage==='reach'?span(t,.09,.49):1,open);
    g.ext=Math.hypot(a.x-2.74,a.y-2.67,a.z-.52);
  }
  // Turn the hook's down axis across the waist. The wrist stays outside
  // Joelbot and the two jaws pass in front of and behind the body.
  function clasp(a,x,y,z,u,open){
    hand(a,mix(3.42,x+1.12,u),mix(1.7,y+.36,u),mix(1.9,z,u),
      mix(-.2,-Math.PI*.5,u),open,mix(3.1,y+.61,u));
    a.yaw=mix(1.1,-Math.PI*.5,u);a.grip=u;
  }
  const release=.30,contact=.40,second=4.18,tip=1.722,face=A.gate.x-1.07;
  function breakout(dt){
    const t=M.t,L=arms[1],R=arms[0],lane=ZC-S.gateZ,start=M.cast;
    const recoil=span(t,0,.115)*(1-span(t,.12,.25)),swing=span(t,.08,.28);
    const rush=span(t,.18,.68),push=span(t,1.04,.41);
    const shock=span(t,1.08,.13)*(1-span(t,3.30,.28));
    const load=span(t,3.59,.36),blow=span(t,3.95,.23),recover=span(t,second,.56);
    boss.x=lane+.42*push;boss.z=S.stop-.48*recoil+2.37*rush+1.93*push-.32*load+.32*blow;
    boss.mode='breakout';boss.lean=mix(start.lean,.19,rush)-.18*push+.08*shock-.32*recoil-.16*load+.32*blow-.16*recover;
    boss.heave=start.heave*(1-rush)-.18*push+.058*shock*Math.sin(t*56)+.23*recoil+.18*load-.16*blow+.16*recover;
    boss.twist=-.28*recoil+.21*Math.sin(Math.PI*swing)+.19*load-.41*blow+.22*recover;
    boss.bank=.061*shock*Math.sin(t*42)-.13*recoil+.10*(load-blow);
    // Swing the gripping wrist out, then uncurl the jaw into the sheet.
    // The released player has a clear trajectory behind the leading hook.
    const launch=139.71,px=lane+2.59,py=2.38;
    const cast=span(t,.11,.19),arc=Math.sin(cast*Math.PI);
    const x=mix(start.x,px,cast)+.24*arc,z=mix(start.z,launch,cast)-.29*recoil;
    const y=mix(start.y,py,cast)+.29*recoil+.17*arc;
    if(M.holding){
      if(t<release){carry(x,y,z);real.face=-Math.PI/2}
      else{
        const g=env.gravity,air=.86,up=(g*air*air*.5-py)/air;
        const v=Math.min(air,t-release),slide=clamp((t-release-air)/.24,0,1);
        const speed=(157.3-launch)/(air+.12);
        carry(px+(7.95-px)*span(v,.29,air-.29),Math.max(0,py+up*v-g*v*v*.5),launch+speed*(v+.12*slide*(2-slide)));
        P.vz=speed*(1-slide);P.vy=v<air?up-g*v:0;const side=clamp((v-.29)/(air-.29),0,1);
        P.vx=(7.95-px)*6*side*(1-side)/(air-.29);
        if(v>=air&&!M.landed){M.landed=t;env.down();env.sound('impact');musicHit('throw-land')}
      }
    }
    const extend=span(t,release,.10),follow=span(t,contact,.22),fold=span(t,.65,.55);
    clasp(L,x-lane,y,z-boss.z,1,.075+.26*span(t,.23,.07));
    L.x-=.48*extend+.64*follow;
    L.y-=1.39*span(t,.28,.099)-.48*follow;
    L.z+=extend*(face-tip-launch)+1.91*follow;
    L.yaw*=1-extend;L.open*=1-extend;L.grip=1-span(t,.393,.12);
    L.ex+=.67*Math.sin(swing*Math.PI);L.ey+=.34*Math.sin(swing*Math.PI);
    if(!B.gateOpen&&boss.z+L.z+tip>=face-1e-6){
      B.openGate();M.tear={at:t,x:boss.z+L.z+tip,z:ZC-boss.x-L.x};
      env.sound('tear');env.sound('breach');musicHit('wall-breach');
    }
    const settle=(a,k)=>{
      if(!k)return;
      for(const [key,v] of Object.entries({x:a.side*3.31,y:1.7,z:1.76,pitch:-.2,yaw:a.side*1.1,open:.08,ex:a.side*3.7,ey:3.1,ez:1.3}))a[key]=mix(a[key],v,k);
    };
    settle(L,fold);
    // Drive the other claw up through the underside of the cap.
    const reach=span(t,.44,.45),lift=span(t,.91,.16);
    hand(R,mix(-3.42-.48*recoil,-1.34,reach),mix(1.7+.59*recoil,2.35+.968*lift,reach),
      mix(1.9,140.32-boss.z,reach),mix(-.2,-Math.PI,reach),.08*(1-reach),3.1+.61*reach);
    R.yaw=-1.1*(1-reach);R.ex=mix(R.ex,-3.62,reach);
    if(t>.91&&!B.capOff&&R.y+H+tip>=25.035){
      B.capOff=true;M.capFall={t:0};M.wet=1;env.sound('cap');env.sound('splash');musicHit('water');
    }
    settle(R,span(t,1.07,.53));
    if(t>=2.18&&M.holding){
      M.holding=st.worksGrip=false;B.finish();env.land(true);
    }
    // Live movement can reach the first opening while the motor is wet.
    // Keep the same solid hull there as during the following crawl.
    if(!M.holding&&P.y<H+boss.height){
      const dx=P.x-boss.x,dz=P.z-boss.z,r=boss.r+.35;
      if(dx*dx+dz*dz<r*r)P.z=boss.z+(dz<0?-1:1)*Math.sqrt(r*r-dx*dx);
    }
    // The second leaf remains solid through the whole electrical fault.
    M.aim=span(t,3.52,.44)*clamp(Math.atan2(P.x-boss.x,P.z-boss.z),-.86,.86);
    if(t>3.59){
      const thrust=clamp((t-3.95)/.23,0,1)**2;
      const reachOut=clamp((t-second)/.21,0,1),ahead=reachOut*(2-reachOut);
      R.x+=-.52*load+1.46*blow+.52*ahead;R.y+=1.81*load-.96*blow-.27*ahead;
      R.z=mix(R.z-1.06*load,face-tip-boss.z,thrust)+1.85*ahead;
      const straighten=span(t,3.94,.18);
      R.pitch=mix(R.pitch-.53*load,-Math.PI/2,straighten);R.yaw*=1-straighten;R.open*=1-straighten;
      R.ey+=load-.55*blow;R.ez+=1.25*blow;
      if(!B.torn&&boss.z+R.z+tip>=face-1e-6&&straighten===1){
        M.rip={at:t,x:boss.z+R.z+tip,z:ZC-boss.x-R.x};B.tearFrame();
        env.sound('tear');env.sound('impact');musicHit('second-tear');
      }
      settle(R,span(t,second+.21,.34));
    }
    if(t>=4.76){
      M.state='enter';M.t=0;boss.mode='drag';boss.gait=0;
      B.startArrivals();env.sound('rail');musicHit('enter');
    }
  }
  // Steer toward the live target as the hull clears the two jambs.
  // Hand this exact pose to arena AI, without visiting the reload mark.
  function enter(dt){
    const t=M.t+=dt,lane=ZC-S.gateZ;
    const bearing=Math.atan2(P.x-boss.x,P.z-boss.z);
    const freedom=span(boss.z,145.8,3.8);
    const limit=.075+freedom*(Math.PI-.075);
    const desired=clamp(bearing,-limit,limit),delta=desired-boss.yaw;
    boss.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-2.65*dt,2.65*dt);
    boss.gait+=dt;
    boss.pulling=boss.gait%(st.t.PULL+st.t.REST)<st.t.PULL;
    const step=dt*(boss.pulling?7.4:2.7)*(.28+.72*span(t,0,.28));
    boss.z=Math.min(150.2,boss.z+step);
    boss.x=clamp(boss.x+Math.sin(boss.yaw)*step*freedom,lane-.42,lane+2.3);
    M.aim=clamp(Math.atan2(Math.sin(bearing-boss.yaw),Math.cos(bearing-boss.yaw)),-.86,.86)*(1-freedom);
    boss.pin=boss.z;poseHaul();restArms(1-span(t,0,.32));
    const tuck=1-span(boss.z,145.6,2.65);
    for(const a of arms){a.x*=1-.27*tuck;a.ex*=1-.20*tuck;a.yaw*=1-.74*tuck}
    const dx=P.x-boss.x,dz=P.z-boss.z,d=Math.hypot(dx,dz),r=boss.r+.35;
    if(d<r&&P.y<H+boss.height){
      const nx=d>.001?dx/d:0,nz=d>.001?dz/d:1;
      if(boss.z<148.6&&P.z>=boss.z){
        P.z=boss.z+Math.sqrt(Math.max(0,r*r-dx*dx));
      }else if(boss.z<148.6){
        P.z=boss.z-Math.sqrt(Math.max(0,r*r-dx*dx));
      }else{P.x=boss.x+nx*r;P.z=boss.z+nz*r}
    }
    if(boss.z>=150.2){
      arena.reset();arena.yaw=boss.yaw;arena.state='prowl';
      b2.z=boss.z;b2.x=boss.x+ZC2-ZC;b2.gait=boss.gait;b2.mode='drag';
      b2.pin=boss.z;M.state='parked';st.state='parked';
    }
  }
  function poseHaul(){
    const cyc=st.t.PULL+st.t.REST,g=boss.gait%cyc,load=boss.pulling?Math.sin(Math.PI*g/st.t.PULL):0;
    boss.lean=.1*load;boss.heave=-.1*load;boss.twist=0;boss.bank=0;
    for(const a of arms){const s=a.side,on=(Math.floor(boss.gait/cyc)%2?1:-1)===s;
      Object.assign(a,{x:s*3.45,y:on?1.6:2.4+.8*Math.sin(Math.PI*g/cyc),z:on?3.4-2.4*(g/cyc):1.4+3.6*(g/cyc),pitch:-.4,yaw:s*.9,open:.1,ex:s*3.6,ey:3.1,ez:1.6})}
  }
  // This return is a positioning correction, never the visor challenge.
  // Pad z is distance along the catwalk, x is positive toward the coolers.
  function catchPass(){
    const side=P.x>boss.x?1:-1,a=arms[side>0?1:0];
    const dest=Math.min(140.4,boss.z+9);
    // Stay in the continuous pump-side strip, clear of the oil saddle,
    // cooler bays, side grate and the overhead outlet at the far end.
    let lane=-1.54;
    if(!bot.dead&&Math.abs(bot.x-OX()-dest)<1.8&&Math.abs(bot.z-DZ-ZC+lane)<1.75)lane=-3.03;
    M.pass={age:0,x:P.x,y:P.y-H,z:P.z,vz:clamp(P.vz,-7,7),side,a,from:{...a},dest,lane,lean:boss.lean};
    M.grab={side,age:0,stage:'reach'};M.holding=B.lock=st.worksGrip=true;
    guard.pull=null;
    if(bot.carry==='pickup'||bot.carry==='held')retire();
    if(guard.phase!=='off'){st.end.mark=false;st.state='chasing';guardPhase('rest')}
    env.capture();env.sound('rail');
  }
  function sendForward(dt){
    const r=M.pass,t=r.age+=dt,a=r.a,g=M.grab;
    // Snatch .0-.30, haul up beside the hull, sink back, cast at .98, then a
    // ballistic arc, a deck hit and a short get-up. No step here can hurt.
    const HOLD=.30,FREE=.98,air=.82,DOWN=FREE+air,UP=DOWN+.62;
    const loft=Math.max(4.55,r.y),side=r.side*3.55+boss.x;
    const lift=span(t,HOLD+.03,.33),wind=span(t,.64,.17),cast=clamp((t-.80)/(FREE-.80),0,1)**1.6;
    const outX=mix(side,r.lane,.16),outY=loft-.35,outZ=boss.z+2.9;
    // The last of the jump bleeds off while the open hook closes on him.
    const x0=r.x,z0=r.z+r.vz*.05*(1-Math.exp(-t/.05));
    let x=mix(mix(x0,side,lift),outX,cast);
    let y=mix(mix(r.y,loft,lift)-.42*wind,outY,cast);
    let z=mix(mix(z0,boss.z-.25,lift)-.95*wind,outZ,cast);
    if(t<FREE)carry(x,y,z);
    else{
      fly(outX,outY,outZ,r.lane,r.dest,air,Math.min(air,t-FREE));
      const q=span(t,FREE,.24);x=outX;y=outY-1.1*q;z=outZ+.55*q;
    }
    if(t>=HOLD&&g.stage==='reach'){g.stage='hoist';env.sound('grab')}
    if(t>=FREE&&g.stage==='hoist'){g.stage='cast';env.sound('crawlerSweep')}
    if(t>=DOWN){
      const s=Math.min(1,(t-DOWN)/.26);
      P.z=r.dest+.7*s*(2-s);
      if(g.stage==='cast'){g.stage='impact';env.deckHit();env.sound('impact');thud(r.lane,r.dest,1.15)}
    }
    g.age=Math.max(0,t-(g.stage==='impact'?DOWN:g.stage==='cast'?FREE:HOLD));
    const closed=span(t,.20,.10)-span(t,FREE-.05,.08);
    const reach=span(t,0,.27)*(1-span(t,1.16,.7));
    const yaw=-r.side*1.24;
    hand(a,x-1.12*Math.sin(yaw),y+.38,Math.min(z-boss.z,3.5)-1.12*Math.cos(yaw),-Math.PI/2,.60-.54*closed,4.2+lift);
    a.yaw=yaw;a.ex=r.side*2.83;a.ez=-.26;
    for(const k of keys)a[k]=mix(r.from[k],a[k],reach);
    a.grip=closed;g.ext=Math.hypot(a.x-r.side*2.74,a.y-2.67,a.z-.52);
    const back=span(t,.28,.4)*(1-cast),drive=cast*(1-span(t,1.12,.7));
    boss.lean=r.lean-.13*back-.08*wind*(1-cast)+.24*drive;
    boss.surge=-.30*back+.44*drive;boss.sway=r.side*(.26*back-.12*drive);
    if(t>=UP){
      a.grip=0;boss.lean=r.lean;
      M.grab=M.pass=null;M.holding=B.lock=st.worksGrip=false;
      env.land(true);bot.safeUntil=env.time+1.15;
    }
  }
  function onDeck(p){
    const x=p.x-OX(),z=p.z-DZ;
    return x>74.6&&x<143.2&&z>-22&&z<-6.1&&p.y>19.4&&p.y<27.6;
  }
  function tick(dt,e){
    env=e;real=e.player;
    if(!dt)return;
    if(!w.cleared&&w.tripped&&(onDeck(real)||B.done&&(inArena(real)||rail.on)))globalThis.joelAudio?.warmCrawler?.();
    watchExit();
    if(M.leash){
      if(M.state==='defeat')return;
      M.t+=dt;
      if(M.state==='grab')grab(dt);
      else if(M.state==='return')returnThrow();
      return;
    }
    if(M.state==='enter'){enter(dt);return}
    if(M.state==='breakout'){
      if(M.capFall)M.capFall.t+=dt;
      M.t+=dt;breakout(dt);return;
    }
    if(B.done){
      if(M.state!=='parked')parked();
      if(arena.state==='off'&&!w.cleared||arena.state==='off'&&B.frozen)arena.reset();
      if(M.crossed&&M.inside&&P.z<143&&onDeck(real)&&env.health()&&
         !B.frozen&&!w.cleared&&arena.state!=='freeze'){
        bringBack();return;
      }
      arena.tick(dt);
      return;
    }

    for(const s of M.scrapes)s.age+=dt;
    while(M.scrapes.length&&M.scrapes[0].age>7)M.scrapes.shift();
    if(M.capFall)M.capFall.t+=dt;
    if(M.state==='idle'){
      const distance=Math.hypot(real.x-OX()-S.decoyX,real.z-DZ-S.decoyZ);
      if(onDeck(real)&&distance<S.reach&&real.y<H+2.8&&w.tripped&&!w.cleared&&env.health()){
        arm();M.state='breach';M.t=0;st.active=true;
      }else{st.active=false;return}
    }
    if(M.state==='chase'){
      if(!env.health()){resetGuard();M.grab=null;M.holding=B.lock=false;return}
      if(!M.pass&&!M.holding&&P.z<=boss.z&&P.z>73&&P.z<143.25)catchPass();
      if(M.pass){sendForward(dt);return}
      if(M.drop>=0&&(oil.phase==='ready'||M.drop<1.86))dropTank(dt);
      if(M.lunge){
        M.t+=dt;
        // Dash may shorten the stroke. Braking can never rewind a pin.
        const progress=clamp((P.z-89.5)/7.3,0,1);
        openingStrike(Math.max(M.lunge.t+dt,.81*progress));
        return;
      }
      rollOn(dt);flight(dt);
    }
    M.t+=dt;
    if(M.state==='breach'){breach(dt);return}
    if(M.state==='grab'){grab(dt);return}
    if(M.state==='defeat')return;
    // ---------- chasing: the verified demo logic ----------
    // The last pull under the pipe is committed. Avoid repeating the
    // ordinary short-range catch while Joelbot waits at the closed wall.
    if(oil.phase==='spent'&&boss.z>=S.stop-10){
      boss.zone=null;boss.mode='drag';boss.gait+=dt;
      boss.pulling=(boss.gait%(st.t.PULL+st.t.REST))<st.t.PULL;
      boss.z=Math.min(S.stop,boss.z+dt*(boss.pulling?10.2:1.45));
      boss.x=(ZC-S.gateZ)*span(boss.z,S.stop-10,9.95);
      poseHaul();
      if(boss.z>=S.stop&&env.health())startGrab();
      return;
    }
    if(oil.phase==='ready'&&boss.z>=oil.z-S.hold){
      brace(dt);return;
    }
    const planted=boss.planted;
    st.update(dt,penv);
    if(boss.planted!==planted&&boss.mode==='drag'){
      const a=arms[boss.planted%2];M.scrapes.push({x:boss.x+a.x,z:boss.pin,age:0});
      if(M.scrapes.length>14)M.scrapes.shift();
    }
    // The crawler cannot drag itself past an unbroken oil tank.
    if(oil.phase==='ready'&&boss.z>=oil.z-S.hold){
      boss.z=oil.z-S.hold;boss.pin=boss.z;brace(0);
    }
    if(boss.z>S.stop)boss.z=S.stop;

    
  };
  function recoil(){
    const r=B.reservoir,k=M.kick;
    if(!k||k.rest||B.done||r.broken)return;
    const before=r.z,top=r.h,t=oil.age,air=.32,after=Math.max(0,t-air);
    // Pressure builds for 40 ms, then the vessel coasts ballistically.
    // The rear rim bites the deck in the gap. Skip back 18 cm and stop.
    const u=Math.min(t,air),run=u<.04?u*u/.08:u-.02;
    const bounce=Math.min(1,after/.15),travel=run/(air-.02);
    r.z=DZ+mix(B.oilRest.front,B.oilRest.back-.18,travel)+.18*bounce*(2-bounce);
    k.lift=.5*env.gravity*(u*(air-u)+.15**2*bounce*(1-bounce));
    r.h=tankTop+k.lift;
    k.pitch=-.21*travel+.30*span(after,0,.12)-.09*span(after,.12,.19);
    if(!k.hit&&t>=air){
      k.hit=true;env.sound('crawlerWallHit');env.rumble?.(.65);
      thud(ZC-(r.z-DZ),oil.z,1);
    }
    if(after>=.31){k.rest=true;r.z=DZ+B.oilRest.back;k.pitch=0}
    // Same .16 footprint padding as game.js. Carry just the boots on
    // the lid. Push only the swept face, in either direction, never a
    // runner elsewhere in the bay or a jumper clear of the shell.
    const dz=real.z-before,edge=r.d*.5+.16;
    if(Math.abs(real.x-r.x)>=r.w*.5+.16)return;
    if(Math.abs(real.y-top)<.001&&Math.abs(dz)<edge&&real.vy<=0){
      real.z+=r.z-before;real.y=r.h;
    }else if(real.y>=top-.001&&real.y<r.h&&Math.abs(real.z-r.z)<edge)real.y=r.h;
    else if(real.y>=H-.1&&real.y<r.h-.001&&Math.abs(real.z-r.z)<edge)
      real.z=r.z+Math.sign(dz||r.z-before)*(edge+.001);
  }
  M.tick=(dt,e)=>{
    const x=boss.x,z=boss.z;
    if(dt){
      boss.sway=boss.surge=0;
      for(const s of M.thuds)s.age+=dt;
      while(M.thuds.length&&M.thuds[0].age>.8)M.thuds.shift();
    }
    tick(dt,e);if(dt)recoil();
    const distance=Math.hypot(boss.x-x,boss.z-z);
    boss.stepping=boss.mode==='drag'&&distance>.00001&&distance<.5;
    if(boss.stepping)boss.stride=(boss.stride||0)+distance;
  };
  // ================= v0.415 milestone 3: arena fight and freeze finale =================
  // A second demo station laid on the arena: its service bay (port, marked slams, burst, spray, frost,
  // 7.25 s freeze with the visor tap and the demo camera) is reused as is. Its crawler state is mirrored
  // into the campaign crawler every tick, so there is only ever one rig.
  const F=B.finale,ZC2=F.ZC;
  const pad2={works:true,x:0,z:(146+F.botZ)/2,w:24,d:F.botZ-146,h:H,saveKey:null};
  const s2=globalThis.createChase(pad2),b2=s2.boss,arms2=s2.arms,end2=s2.end;
  const toPad2=(x,z)=>[ZC2-(z-DZ),x-OX()];
  const P2={
    get x(){return ZC2-(real.z-DZ)},set x(v){real.z=DZ+ZC2-v},
    get z(){return real.x-OX()},set z(v){real.x=OX()+v},
    get y(){return real.y},set y(v){real.y=v},
    get vx(){return -real.vz},set vx(v){real.vz=-v},
    get vz(){return real.vx},set vz(v){real.vx=v},
    get vy(){return real.vy},set vy(v){real.vy=v},
    get face(){return real.face-Math.PI/2},set face(v){real.face=v+Math.PI/2}
  };
  const penv2={get player(){return P2},get time(){return env.time},
    damage:(x,z)=>env.damage(OX()+z,DZ+ZC2-x),sound:k=>{
      if(!k.startsWith('crawler')||nearCrawler(b2,ZC2))env.sound(k);
    },health:()=>env.health()};
  const keys=['x','y','z','pitch','yaw','open','ex','ey','ez'];
  // Combat reach is the farthest point of the coolant window from the stop, so every ring is one a claw can meet.
  const REACH=8.5,WIND=.42;end2.lock=.98;end2.cycle=end2.lock+.70;
  const arena={st:s2,state:'off',t:0,slamCd:1.5,yaw:Math.PI,spin:0,surge:0,turning:false,settle:1,
    get active(){return B.done&&!w.cleared||B.frozen}};
  M.arena=arena;
  const R=A.route,rail=arena.rail={};
  const resetRoute=()=>{
    Object.assign(rail,{on:false,blend:0,path:R.at(R.entry),smash:null,debris:Infinity,exit:0,canExit:false,cool:0,hit:null,press:null,look:0,grate:B.access?1:0,air:false});
    rail.jam=null;rail.busView=0;rail.arc=Infinity;rail.flash=0;R.arm.solid(false);
    arena.sweep=null;arena.pattern=arena.repeat=0;
    end2.mark=end2.bait=false;end2.lock=.98;end2.cycle=1.68;
  };
  // What Joelbot stares at while the coolant takes hold: the visor first, then the seizing claw as it climbs.
  // World position, for the reaction pose only.
  arena.looming=()=>{
    const a=arms[0],k=ease((end2.time-1.75)/.75),c=Math.cos(boss.yaw||0),s=Math.sin(boss.yaw||0);
    const x=mix(0,a.x,k),y=mix(5.1,a.y+.2,k),z=mix(2.3,a.z,k);
    return {x:OX()+boss.z-s*x+c*z,y:H+y,z:DZ+ZC-(boss.x+c*x+s*z)};
  };
  function mirror(){
    const o=st.boss;
    o.x=b2.x+(ZC-ZC2);o.z=b2.z;o.y=H;o.yaw=arena.yaw;
    for(const k of ['lean','twist','bank','heave','mode','gait','planted','pulling','swingT'])o[k]=b2[k];
    o.pin=b2.pin;o.zone=null;st.end.time=end2.time;o.surge=arena.surge;o.turning=arena.turning;
    st.openReach=true;  // the catwalk's curb limit on the rig's claws does not exist in this room
    arms2.forEach((a,i)=>{for(const k of keys)arms[i][k]=a[k]});
    st.active=true;
  }
  function rotateArms(y){
    // Native poses are in pad axes; the rig is turned by yaw, so express them in the turned frame.
    if(!y)return;
    const c=Math.cos(-y),sn=Math.sin(-y);
    for(const a of arms2){
      const x=a.x,z=a.z;a.x=x*c+z*sn;a.z=-x*sn+z*c;
      const ex=a.ex,ez=a.ez;a.ex=ex*c+ez*sn;a.ez=-ex*sn+ez*c;a.yaw-=y;
    }
  }
  arena.reset=()=>{
    resetRoute();s2.reset();s2.state='off';s2.active=false;arena.t=0;arena.slamCd=1.5;arena.spin=arena.surge=0;arena.turning=false;arena.settle=1;arena.ice=null;arena.audioPlantCycle=-1;arena.audioRipCycle=-1;
    // No demo drums in the arena: the oil tank belongs to the catwalk chase only.
    Object.assign(s2.oil,{phase:'spent',age:10,z:-999});Object.assign(s2.amber,{phase:'spent',age:10,bind:0,z:-999});
    if(B.frozen){s2.freezeNow();arena.yaw=0;arena.state='frozen';mirror();return}
    const [px,pz]=toPad2(OX()+S.park[0],DZ+S.park[1]);
    b2.x=px;b2.z=pz;b2.mode='dormant';b2.heave=-.12;arena.yaw=Math.PI;arena.state=B.done&&!w.cleared?'wait':'off';
    arms.forEach((a,i)=>{for(const k of keys)arms2[i][k]=a[k];arms2[i].from=arms2[i].from||{}});
  };
  const inArena=p=>{const x=p.x-OX(),z=p.z-DZ;return x>146.6&&x<175.2&&z>-32.3&&z<-7.7&&p.y>19.4&&p.y<27.5};
  const inBay=p=>p.x-OX()>F.stopZ+3.2&&inArena(p);
  // The encounter owns the score from the breach until B.freeze(). Ownership is the default: only the
  // listed quiet states release it, so a new scripted state cannot drop back to the zone music.
  // Returns the action-layer weight 0..1, or -1 when the score is not ours. B.finish() is only a save
  // point halfway through the breakout and must never end it. The box spans catwalk, doorway and arena.
  const inWorks=p=>{const x=p.x-OX(),z=p.z-DZ;return x>70&&x<178&&z>-36&&z<-3&&p.y>17&&p.y<33};
  M.scoreLevel=(p,alive=true)=>{
    const s=M.state,a=arena.state;
    if(w.cleared||B.frozen||s==='idle'||s==='parked'&&a==='off')return -1;
    if(!M.holding&&!inWorks(p))return -1;
    if(a==='freeze')return 0;
    // Defeat screen, or a reloaded crawler still dormant: the same bed, held back.
    if(!alive||s==='parked'&&a==='wait')return .36;
    // Water in the drive: a dip between two real contacts, the cap and the second tear.
    if(s==='breakout'&&B.capOff&&!B.torn)return .58;
    return s==='grab'||s==='breakout'||s==='return'||a==='slam'?1:.72;
  };
  // The leash only arms after Joelbot has actually occupied the room.
  // Store the crossing even during the second tear and the entry haul.
  function watchExit(){
    if(!B.done||B.frozen||w.cleared||M.leash||!env.health())return;
    if(inArena(real)){M.inside=true;M.crossed=false}
    if(M.inside&&P.z<143&&P.z>141&&P.y>=H-.2&&P.y<26&&
       ZC-P.x>A.tear.z0&&ZC-P.x<A.tear.z1)M.crossed=true;
  }
  const gripLane=ZC-S.gateZ;
  function gripLocal(){
    const c=Math.cos(boss.yaw),s=Math.sin(boss.yaw);
    const dx=P.x-boss.x,dz=P.z-boss.z;
    return {x:c*dx-s*dz,y:P.y-H,z:s*dx+c*dz};
  }
  function bringBack(){
    // Turn the hoist toward the open fighting floor. Keep the release
    // on the player's side of the hull and clear of the truss at (152,-21.8).
    const x=boss.x,z=boss.z;
    // Evaluate an unobstructed landing and a clear line past the truss.
    // Prefer the central lanes and keep the camera beyond the same side.
    let dir=0,best=Infinity;
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24,s=Math.sin(a),c=Math.cos(a);
      const tx=x+s*8.87,tz=z+c*8.87;
      if(tx<ZC+11||tx>ZC+28||tz<151.6||tz>171)continue;
      const dx=ZC+21.8-x,dz=152-z;
      const k=clamp(dx*s+dz*c,0,11);
      if(Math.hypot(dx-k*s,dz-k*c)<2.35)continue;
      const score=Math.hypot(tx-ZC-19.4,tz-162);
      if(score<best){best=score;dir=a}
    }
    const yaw=dir-Math.atan2(lift.x-gripLane,lift.z);
    M.leash={yaw,from:boss.yaw,dir,pose:{arms:arms.map(a=>({...a})),lean:boss.lean||0,twist:boss.twist||0,
      bank:boss.bank||0,heave:boss.heave||0,surge:arena.surge||0}};
    M.inside=M.crossed=false;
    resetRoute();
    arena.state='retrieve';arena.spin=arena.surge=0;arena.turning=boss.turning=false;s2.state='off';s2.active=false;
    end2.mark=false;end2.bait=false;end2.struck=false;
    // Control, momentum and gravity stay Joelbot's until the claw closes on him (snatch).
    startGrab();snatch(0);
  }
  function returnThrow(){
    const t=M.t,r=M.leash,k=M.cast;
    const recoil=span(t,0,.12)*(1-span(t,.13,.3));
    boss.lean=-.28*recoil+.18*span(t,.12,.2)*(1-span(t,.34,.52));
    boss.bank=.1*recoil;boss.heave=.22*recoil;
    const c=Math.cos(r.dir),s=Math.sin(r.dir),a=arms[1];
    const u=span(t,0,.25),reach=4.1+1.12*u;
    const x=boss.x+reach*s,z=boss.z+reach*c;
    const h=mix(k.y,2.64,u)+.21*recoil;
    if(t<.25)carry(mix(k.x,x,u),h,mix(k.z,z,u));
    else{
      const flight=.71,v=Math.min(t-.25,flight),g=env.gravity;
      const up=g*flight/2-2.64/flight;
      const travel=3.65*v/flight;
      carry(x+travel*s,Math.max(0,2.64+v*(up-g*v/2)),z+travel*c);
      P.vy=v<flight?up-g*v:0;
      if(v===flight&&!M.landed){M.landed=t;env.deckHit();env.sound('impact');musicHit('return-land')}
    }
    const q=gripLocal();
    if(t<=.25)clasp(a,q.x,q.y,q.z,1,.075+.25*u);
    else restArms(.065);
    a.grip=1-span(t,.24,.26);
    if(t>=1.16){
      arena.yaw=boss.yaw;arena.state='prowl';arena.t=0;arena.slamCd=1.5;arena.spin=arena.surge=0;
      arms.forEach((a,i)=>{for(const k of keys)arms2[i][k]=a[k]});ease2();
      b2.mode='drag';b2.gait=0;b2.pulling=false;
      M.state='parked';M.holding=B.lock=st.worksGrip=false;
      M.leash=null;M.cast=null;M.landed=false;
      env.land(true);
    }
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Heading and angular rate of the live player as seen from the hull.
  function sight(){
    const x=P2.x-b2.x,z=P2.z-b2.z,r=Math.hypot(x,z);
    return {x,z,r,h:Math.atan2(x,z),rate:r>1?clamp((P2.vx*z-P2.vz*x)/(r*r),-3.6,3.6):0};
  }
  // Torque-limited turn. Leading by the target's own rate keeps the visor on a sprinting circle without a
  // standing lag, while the ramp and the soft arrival leave the hull its weight.
  function turnTo(h,dt,max=4.4,lead=0){
    const off=wrap(h-arena.yaw);
    const want=clamp(off*6.5+lead,-max,max),kick=24*dt;
    arena.spin+=clamp(want-arena.spin,-kick,kick);
    arena.yaw=wrap(arena.yaw+arena.spin*dt);
    arena.turning=Math.abs(arena.spin)>.12;
    boss.stride=(boss.stride||0)+Math.abs(arena.spin)*dt*2.1;
    return Math.abs(wrap(h-arena.yaw));
  }
  // Blend out of any pose. The offsets are hull-local, so a turn underneath cannot swing the claws.
  function ease2(){
    arena.settle=0;
    for(const a of arms2){a.from=a.from||{};for(const k of keys)a.from[k]=a[k]}
    arena.was=[b2.lean,b2.twist,b2.bank,b2.heave].map(v=>v||0);
  }
  function settle2(dt,length){
    if(arena.settle>=1)return;
    arena.settle=Math.min(1,arena.settle+dt/length);
    const k=ease(arena.settle);
    for(const a of arms2)for(const key of keys)a[key]=mix(a.from[key],a[key],k);
    ['lean','twist','bank','heave'].forEach((key,i)=>{b2[key]=mix(arena.was[i],b2[key],k)});
  }
  // Working floor for the hull. Off the coolant window's lane it may follow Joelbot into the far corners,
  // short of the wall fittings. The window and its pipe always keep their clearance.
  function keepIn(){
    b2.z=clamp(b2.z,150.2+2.9*span(b2.x,-5,3),F.stopZ+5*span(Math.abs(b2.x-1),.5,5));
    const far=2.4*span(b2.z,F.stopZ-2,3);
    b2.x=clamp(b2.x,-8.4,8.4-far);
  }
  function crawl(dt,tx,tz,speed,look){
    // Planted haul toward a pad point. Arms use the same planted gait as the chase.
    const dx=tx-b2.x,dz=tz-b2.z,dist=Math.hypot(dx,dz);
    const oldX=b2.x,oldZ=b2.z,cyc=s2.t.PULL+s2.t.REST;
    turnTo(look.h,dt,4.4,look.rate);
    const moving=dist>.01;
    // Hauling is strongest straight ahead. A sideways or backing correction stays slow and heavy.
    const drive=moving?.45+.55*Math.max(0,Math.cos(Math.atan2(dx,dz)-arena.yaw)):0;
    const pace=(1+.65*span(dist,2.5,8))*drive;
    b2.pulling=moving&&(b2.gait%cyc)<s2.t.PULL;b2.mode='drag';
    if(moving){const v=Math.min(dist,dt*speed*pace*(b2.pulling?1.6:.35));b2.x+=dx/dist*v;b2.z+=dz/dist*v}
    keepIn();
    const travel=Math.hypot(b2.x-oldX,b2.z-oldZ);
    b2.gait+=travel/3.85+Math.abs(arena.spin)*dt*.16;
    if(travel<1e-6)b2.pulling=false;
    const g=b2.gait%cyc,load=b2.pulling?Math.sin(Math.PI*g/s2.t.PULL):0;
    b2.lean=.1*load;b2.heave=-.1*load;b2.twist=.03*arena.spin;b2.bank=-.022*arena.spin;arena.surge=0;
    for(const a of arms2){const s3=a.side,on=(Math.floor(b2.gait/cyc)%2?1:-1)===s3;
      Object.assign(a,{x:s3*3.45,y:on?1.62:1.62+1.57*Math.sin(Math.PI*g/cyc),z:on?4.35-3.85*g/cyc:.5+3.85*g/cyc,pitch:on?0:-.76*Math.sin(Math.PI*g/cyc),yaw:s3*.9,open:.1,ex:s3*3.6,ey:3.1,ez:1.6})}
    settle2(dt,.26);
    if(b2.pulling&&!arena.planted){arena.planted=true;const a=arms2[Math.floor(b2.gait/cyc)%2?1:0];
      M.scrapes.push({x:b2.x+(ZC-ZC2)+Math.cos(arena.yaw)*a.x+Math.sin(arena.yaw)*a.z,z:b2.z+Math.sin(arena.yaw)*-a.x+Math.cos(arena.yaw)*a.z,age:0})}
    if(M.scrapes.length>14)M.scrapes.shift();
    if(!b2.pulling)arena.planted=false;
    // Keep the ambient prowl quiet if the body is turning, stalled or distant.
    if(b2.pulling&&travel>.0001&&nearCrawler(b2,ZC2)){
      const serial=Math.floor(b2.gait/cyc);
      if(arena.audioPlantCycle!==serial){arena.audioPlantCycle=serial;env.sound('crawlerPlant')}
      if(g>=.09&&arena.audioRipCycle!==serial){arena.audioRipCycle=serial;env.sound('crawlerDrag')}
    }
    return dist;
  }
  // One stored world point (end2.x/z, pad axes) feeds the ring, the damage test and this pose. The claw is
  // solved back through the hull's live yaw every tick, so finishing a turn never slides it off the mark.
  function markLocal(){
    const c=Math.cos(arena.yaw),s=Math.sin(arena.yaw),dx=end2.x-b2.x,dz=end2.z-b2.z;
    return {x:c*dx-s*dz,z:s*dx+c*dz};
  }
  function reach2(a,x,y,z,pitch,yaw,open,height){
    const s=a.side;
    Object.assign(a,{x,y,z,pitch,yaw,open,ex:mix(2.87*s,x,.43)+s*.62,ey:height,ez:.35+z*.44});
  }
  function slamArms(dt){
    const T=.98,side=b2.side;
    // Compress the lifting phase on the ratchets. Keep a full readable hang
    // and a short accelerating final stroke, even on the third mark.
    const t=end2.time<0?end2.time:end2.time<end2.lock?T*end2.time/end2.lock:T+end2.time-end2.lock;
    // Coil (-.42), hoist, hang a beat at the top, then drive down on a steep ramp that is fastest at contact.
    const raise=ease((t+WIND)/.90),hang=ease((t-.30)/.40);
    const fall=clamp((t-T+.21)/.21,0,1)**2.7;
    const after=Math.max(0,t-T),up=ease((after-.22)/.26),back=ease((after-.32)/.38);
    const high=raise-fall+.42*up*(1-back),cock=hang*(1-fall),load=fall*(1-up);
    const ring=after?Math.exp(-13*after)*Math.sin(58*after):0;
    b2.lean=-.17*high-.07*cock+.30*load+.035*ring;b2.twist=side*(-.17*high+.23*load);
    b2.bank=side*(.12*high-.16*load)+.03*ring;b2.heave=.14*high+.07*cock-.31*load+.07*ring;
    arena.surge=-.30*high-.14*cock+.58*load;
    // Once the claw has torn free it travels home with the hull instead of trailing the old mark.
    const m=end2.mark?arena.free||markLocal():null,far=m?Math.hypot(m.x,m.z)||1:1;
    for(const a of arms2){
      const s=a.side;
      if(s!==side){
        const ready=arena.repeat?raise:0;
        reach2(a,s*(3.47+.12*load),1.76-.14*load+2.65*ready,1.65+.64*raise*(1-back),-.47*ready,s*1.23,.12+.18*ready,3.58-.61*load+1.3*ready);
        continue;
      }
      const aim=m?(.84*ease(t/.66)+.16*fall)*(1-back):0,pull=.85*cock*aim/far;
      reach2(a,m?mix(s*3.47,m.x-m.x*pull,aim):s*3.47,1.76+4.41*high+.42*cock-.17*load+.06*Math.abs(ring),
        m?mix(1.65,m.z-m.z*pull,aim):1.65,
        -.77*high-.18*cock,mix(s*1.23,m?.24*m.x:0,aim),.12+.22*high-.11*load,3.58+2.27*high+.3*cock-1.16*load);
    }
    settle2(dt,.24);
  }
  const atStop=()=>Math.abs(b2.x)<.4&&Math.abs(b2.z-F.stopZ)<.4;
  const portGap=()=>Math.hypot(P2.x-end2.pipeX,P2.z-end2.pipeZ);
  function beginAttack(q){
    // The exposed vent always gets the original baitable attack.
    const move=B.access?0:arena.pattern++%3;
    if(move===1){
      arena.state='sweep';arena.t=0;arena.spin=0;arena.turning=false;
      arena.sweep={radius:clamp(q.r,3.65,7.3),angle:q.h,arc:.96,hit:false};
      b2.pulling=false;b2.mode='tele';ease2();
      return;
    }
    arena.repeat=move===2?2:0;
    end2.lock=arena.repeat?.84:.98;end2.cycle=end2.lock+(arena.repeat?.19:.70);
    const x=Math.cos(arena.yaw)*q.x-Math.sin(arena.yaw)*q.z;
    s2.active=true;s2.state='slam';s2.stateT=0;
    Object.assign(end2,{time:-WIND,mark:false,struck:false,bait:false});
    // Nearer claw first. Straight ahead they alternate; the coolant window always belongs to the right one.
    b2.side=portGap()<end2.port+1.2?1:Math.abs(x)<.7?-(b2.side||1):Math.sign(x);
    arena.state='slam';arena.t=0;arena.free=null;arena.hold=0;arena.whoosh=false;
    b2.mode='brace';b2.pulling=false;ease2();env.sound('grab');musicHit('slam-wind');
  }
  function endSlam(cool){
    s2.state='off';s2.active=false;end2.mark=false;arena.surge=0;
    arena.sweep=null;arena.repeat=0;
    arena.state=atStop()?'bay':'prowl';arena.t=0;arena.slamCd=cool;b2.mode='drag';ease2();
  }
  function slam(dt){
    if(!end2.mark){
      const q=sight();
      // Keep turning with him through the coil. The ring waits until the claw could honestly get there.
      const off=turnTo(q.h,dt,4.4,q.rate);
      if(end2.time+dt>=0&&off>.8&&(arena.hold+=dt)<.7){end2.time=-1e-4;slamArms(dt);return}
      end2.time+=dt;
      if(end2.time>=0){
        const port=B.access&&env.grounded&&Math.abs(real.y-H)<.06&&portGap()<=end2.port;
        // Out of reach, or the coolant window before the hull is set at its stop: haul closer, no false ring.
        if(q.r>REACH+.4||q.r<3.2||port&&!atStop()){endSlam(.2);return}
        if(port&&b2.side<0){b2.side=1;end2.time=-WIND;ease2();slamArms(dt);return}
        Object.assign(end2,{x:P2.x,z:P2.z,mark:true,bait:port});
        b2.mode='aim';env.sound('crawlerRiser');
      }
      slamArms(dt);return;
    }
    end2.time+=dt;
    // Only the hull finishes its turn now, toward the stored point, and it is home well before contact.
    if(end2.time<end2.lock)turnTo(Math.atan2(end2.x-b2.x,end2.z-b2.z),dt,5);
    else if(end2.time<end2.lock+.24||end2.bait){arena.spin=0;arena.turning=false}
    else{arena.free??=markLocal();const q=sight();turnTo(q.h,dt,4.4,q.rate)}
    if(!arena.whoosh&&end2.time>=end2.lock-.21){arena.whoosh=true;env.sound('crawlerSweep')}
    slamArms(dt);
    if(!end2.struck&&end2.time>=end2.lock){
      end2.struck=true;b2.mode='impact';env.sound('crawlerSlam');musicHit('slam-hit');
      const gap=Math.hypot(P2.x-end2.x,P2.z-end2.z);
      thud(end2.x+(ZC-ZC2),end2.z,1.5);env.rumble?.(.95/(1+(gap/6)**2));
      if(end2.bait&&B.access&&atStop()){
        rotateArms(-arena.yaw);ease2();
        arena.ice={yaw:arena.yaw,x:b2.x,z:b2.z,surge:arena.surge};
        s2.rupture(P2,penv2);arena.state='freeze';arena.t=0;musicHit('freeze');
        for(const a of arms2)for(const k of keys)a[k]=a.from[k];
        rotateArms(arena.yaw);return;
      }
      if(gap<end2.radius&&P2.y<H+1.04&&P2.y>=H-.25)penv2.damage(end2.x,end2.z);
    }
    if(end2.time>end2.lock+.22)b2.mode='recover';
    if(end2.time>=end2.cycle){
      const q=sight();
      if(arena.repeat&&inArena(real)&&q.r<=REACH&&q.r>=3.2&&Math.abs(wrap(q.h-arena.yaw))<1.34){
        arena.repeat--;b2.side*=-1;ease2();arena.free=null;arena.whoosh=false;
        // One new, immutable mark per stroke. Never pursue into a dodge.
        Object.assign(end2,{x:P2.x,z:P2.z,time:0,lock:.56,cycle:.56+(arena.repeat?.19:.65),struck:false,bait:false});
        b2.mode='aim';
      }else endSlam(.8);
    }
  }
  function sweep(dt){
    const t=arena.t,j=arena.sweep;
    const coil=span(t,0,.66),drive=span(t,.92,.53),back=span(t,1.56,.46);
    // Clockwise in pad space. The wrist, warning band and swept test
    // all use the same sector, locked at the start of the wind-up.
    const h=j.angle+j.arc*(1-2*drive),u=h-arena.yaw;
    const x=j.radius*Math.sin(u),z=j.radius*Math.cos(u);
    b2.twist=(.43*coil-.84*drive)*(1-back);b2.bank=-.1*b2.twist;
    b2.lean=-.13*coil+.39*Math.sin(Math.PI*drive);b2.heave=-.34*coil*(1-back);
    reach2(arms2[0],-3.65,1.65,.7,0,-1,.06,3.1);
    reach2(arms2[1],mix(x,3.4,back),1.61+1.35*(1-coil+back),mix(z,2,back),
      -.2-.54*(1-coil),u,.17,2.8+.85*(1-coil+back));
    settle2(dt,.56);
    if(t>=.92&&t-dt<=1.45){
      b2.mode='swing';
      const q=sight(),before=j.angle+j.arc*(1-2*span(t-dt,.92,.53));
      const near=h+clamp(wrap(q.h-h),0,before-h);
      const hx=b2.x+j.radius*Math.sin(near),hz=b2.z+j.radius*Math.cos(near);
      if(!j.hit&&Math.hypot(P2.x-hx,P2.z-hz)<1.04&&P2.y>=H-.25&&P2.y<H+.92){
        j.hit=true;penv2.damage(hx,hz);
      }
    }
    if(t>=2.02)endSlam(.86);
  }

  // The rail camera and controls share this simulation weight. A landing
  // starts it, never a jump passing the deck's height from below.
  arena.canUse=p=>rail.on&&arena.state==='rail'&&B.upper&&!B.access&&
    R.span.broken&&R.coupledOut&&!B.encounter.waiting&&Math.abs(p.y-R.y)<.045&&Math.abs(p.x-OX()-R.east)<.88&&
    Math.abs(p.z-DZ-R.button)<1.48;
  arena.use=p=>{
    if(!env||!env.health()||!env.grounded||!arena.canUse(p))return false;
    arena.state='unlock';arena.t=0;B.lock=true;
    rail.fromX=p.x-OX();rail.fromZ=p.z-DZ;rail.face=p.face;
    // Give the standard palm solver a world-space contact. This pose never
    // enters the park breaker queue, which would fire the control-room switch.
    rail.press={button:{x:OX()+R.outer-1.08,y:R.y+.91,z:DZ+R.button,yaw:-Math.PI/2},
      age:0,since:0,contact:.23,fired:false,live:true,lift:0,lunge:.08};
    // A fast crossing can reach the switch during the final recoil.
    rail.jam=null;rail.busView=0;R.arm.solid(false);
    rail.hit=null;ease2();env.capture();
    return true;
  };
  function unlock(dt){
    const t=arena.t,align=span(t,0,.23),turn=span(t,.38,.48);
    if(rail.press){
      const h=rail.press;
      h.age=t;h.fired=t>=h.contact;h.since=Math.max(0,t-h.contact);
      if(h.since>.36)rail.press=null;
    }
    const air=1.17,elapsed=clamp(t-2.21,0,air),u=elapsed/air;
    const x=mix(rail.fromX,R.east,align)-.65*turn,z=mix(rail.fromZ,R.button-.28,align)-.41*turn;
    // Move in beside the press, look down to the visor, follow the shutter.
    real.x=OX()+mix(x,R.landX,u);real.z=DZ+mix(z,R.landZ,u);
    const up=(H-R.y)/air+env.gravity*air/2;
    real.y=R.y+elapsed*(up-env.gravity*elapsed/2);
    real.vy=u>0&&u<1?up-env.gravity*elapsed:0;
    rail.air=u>0&&u<1;
    const q=sight();
    const face=rail.face+wrap(2.58-Math.PI/2-rail.face)*align;
    real.face=face+wrap(Math.atan2(b2.z-x,ZC2-b2.x-z)-face)*turn;
    real.face+=wrap(-Math.PI/2-real.face)*span(t,2.79,.68);
    rail.look=turn*(1-span(t,1.86,.44));
    rail.grate=span(t,1.29,.69);
    A.shutter.broken=rail.grate===1;
    rail.blend=1-span(t,2.84,.79);
    crawl(dt,0,F.stopZ,6.4,q);
    if(t>=3.64){
      rail.on=rail.air=B.lock=false;B.access=true;
      arena.t=0;arena.state='prowl';arena.slamCd=1.48;
      env.land(true);d.parkSave.save();
    }
  }

  function counterClaw(j,a,east){
    if(j.hurt||!rail.on||arena.state!=='rail'||real.y<R.y)return false;
    const x=P2.z,z=real.z-DZ;
    if(x>=R.outer-.12||z<=R.wall||(east?x<R.inner||z>R.end:z>R.front))return false;
    if(j===rail.jam&&z>=R.arm.z)return false;
    // Both strikes seat at pitch -pi/2. Transform the hinge and project
    // onto the exposed jaw, leaving the embedded tips inside the lining.
    const c=Math.cos(arena.yaw),s=Math.sin(arena.yaw);
    const wx=b2.z-s*a.x+c*a.z,wz=ZC2-b2.x-c*a.x-s*a.z;
    const h=arena.yaw+a.yaw,ux=Math.cos(h),uz=-Math.sin(h);
    const along=clamp((x-wx)*ux+(z-wz)*uz,0,tip-.22);
    if(!env.clawSpin?.(OX()+wx+along*ux,H+a.y,DZ+wz+along*uz))return false;
    j.hurt=j.t;
    globalThis.joelAudio?.reaction?.('pain',Math.hypot(P2.x-b2.x,P2.z-b2.z));
    env.rumble?.(.79);
    return true;
  }
  function wallPunch(dt){
    const j=rail.hit,t=j.t+=dt;
    // Hoist, draw across the screen, then let the shoulder lead the hook.
    // Resolve the swipe along the marked wall, even while the lens rounds the bend.
    const lift=span(t,0,.46)*(1-span(t,1.66,.40));
    const coil=span(t,.26,.40),cut=clamp((t-.76)/.18,0,1);
    // On a counter, break the pin immediately and flinch into the
    // existing recovery. The next attack still runs on the same clock.
    const flinch=j.hurt?span(t,j.hurt,.10)*(1-span(t,j.hurt+.13,.31)):0;
    const fire=cut*cut,stick=fire*(1-span(t,j.hurt||1.13,j.hurt?.15:.20));
    const draw=coil*(1-fire),rip=span(t,1.14,.21)*(1-span(t,1.50,.40));
    const drive=span(t,.72,.27)*(1-span(t,1.10,.26));
    // Skid along the lining, folding the elbow past the pinned claw.
    const skid=1-(1-clamp(((j.hurt||t)-.94)/.12,0,1))**3;
    const shock=skid*(1-span(t,1.06,.19));
    const side=j.side,arm=arms2[side>0?1:0];
    // Closed tips embed 65 mm. Keep depth constant through the lateral gouge.
    const dx=ZC2-(j.east?j.z:R.wall+tip-.065)-b2.x;
    const dz=(j.east?R.outer-.12-tip+.065:j.x)-b2.z;
    const c=Math.cos(arena.yaw),s=Math.sin(arena.yaw);
    // Draw into the visible lane on entry, away from the inside corner.
    const across=j.east?(j.z< -18?-side:side):j.x>R.far?-.82:1;
    const rake=across*(2.85*draw-.88*rip-(j.east?1.58:.62)*skid*(1-span(t,1.22,.17)));
    const advance=4.61*(1-stick)+2.6*lift*(1-lift);
    const ax=dx-(j.east?rake:advance),az=dz+(j.east?-advance:rake);
    b2.mode=fire===1?'impact':'aim';b2.pulling=false;
    b2.lean=-.22*lift-.12*draw+.36*drive+.07*shock;
    b2.twist=side*(.14*lift+.22*draw-.45*drive-.18*shock);
    b2.heave=.22*lift+.18*draw-.26*drive-.095*shock;
    b2.bank=side*(-.13*lift+.20*drive+.035*shock);
    arena.surge=-.30*draw+.46*drive+.24*shock-.18*rip;
    reach2(arm,mix(3.45*side,c*ax-s*az,lift),1.68+7.65*lift+.96*draw-.90*stick-1.76*fire*(1-fire)+.44*rip-.015*shock,
      mix(2,s*ax+c*az,lift),-Math.PI/2*lift,wrap((j.east?0:Math.PI/2)-arena.yaw)*lift,
      .18*(1-stick)+.18*draw,3.1+5.30*lift+.44*draw-.35*shock);
    const fold=1.26*draw+.55*rip-.10*stick-.14*shock;
    const elbowX=j.east?dx+side*1.1-.45*rake:ZC2-(R.front+1.34+fold)-b2.x;
    const elbowZ=j.east?R.inner-1.34-fold-b2.z:dz-1.1+.45*rake;
    arm.ex=mix(arm.ex,c*elbowX-s*elbowZ,lift);
    arm.ez=mix(arm.ez,s*elbowX+c*elbowZ,lift);
    // Tuck the elbow back as the hinge passes shoulder height.
    const tuck=4*lift*(1-lift);
    arm.ex+=side*.88*tuck;arm.ez-=1.22*tuck;
    if(flinch){
      arm.y+=1.08*flinch;arm.ey+=1.42*flinch;
      arm.open+=.56*flinch;arm.pitch+=.46*flinch;
      b2.lean-=.64*flinch;b2.twist+=side*.39*flinch;arena.surge-=.92*flinch;
    }
    settle2(dt,.22);
    const counter=t>=.94&&t<=1.13&&counterClaw(j,arm,j.east);
    if(!j.struck&&t>=.94){
      j.struck=true;env.sound('crawlerWallHit');if(!counter)env.rumble?.(.53);
      if(!counter&&Math.hypot(P2.z-j.x,real.z-DZ-j.z)<j.radius&&P2.y>=R.y-.12&&P2.y<R.y+1.12)
        penv2.damage(ZC2-j.z,j.x);
    }
    if(t>=2.06){rail.hit=null;rail.cool=.68;ease2()}
  }
  // The closed jaws on both arms of Crawler.glb reach this far below
  // the hinge. Hoist inside the room, traverse above the lip, then drive
  // straight down. The pose and support transition share one simulation tick.
  function breakDeck(dt){
    const j=rail.smash;
    // Keep the windup at real time on foot or when backing off. Sprint
    // and dash can accelerate the stroke, never cross intact on a late kick.
    const rate=clamp(real.vx/6.2,1,3);
    j.t=R.span.broken?j.t+dt:Math.min(R.impact,j.t+dt*rate);
    const t=j.t,after=Math.max(0,t-R.impact);
    const load=span(t,0,.34),extend=span(t,.26,.25);
    // Hold high over the seam. Drive the chassis first, then snap the
    // jaws down and compress against the planted boots on the break.
    const drive=clamp((t-(R.impact-.16))/.16,0,1)**2.8;
    const cock=span(t,.22,.27)*(1-drive);
    // Carry nearly the contact velocity into the hole, then brake over
    // 160 ms. The shoulder bottoms later and snaps the tool back out.
    const plunge=1-(1-clamp(after/.16,0,1))**2.45;
    const kick=span(after,.165,.18),withdraw=span(after,.255,.18);
    const through=plunge*(1-kick);
    const brace=span(t,R.impact-.20,.28)*(1-span(after,.175,.20));
    const crush=span(after,0,.17)*(1-span(after,.17,.14));
    const yank=span(after,.18,.145)*(1-span(after,.325,.13));
    const raise=load*(1-span(after,.34,.29)),over=extend*(1-withdraw);
    const force=drive*(1-kick);
    const c=Math.cos(arena.yaw),s=Math.sin(arena.yaw);
    // Peel out toward the far support, leaving the takeoff silhouette clear.
    const dx=ZC2-mix(R.front+2.05,R.z,over)-b2.x;
    const dz=(R.lip+R.far)/2+3.15*span(after,.255,.19)-b2.z;
    const arm=arms2[j.side>0?1:0],up=R.y-H+1.72231853;
    b2.mode=drive===1?'impact':'aim';b2.pulling=false;
    b2.lean=-.27*raise+.39*force+.09*crush-.035*yank;
    b2.heave=.34*raise-.33*force-.14*crush+.14*yank;
    b2.twist=j.side*(.26*raise-.52*force-.16*crush);
    b2.bank=j.side*(-.15*raise+.22*force+.025*crush);
    arena.surge=-.26*cock+.48*brace+.26*crush-.18*yank;
    b2.twist+=j.side*(.09*cock-.08*brace);
    b2.heave+=.11*cock-.05*brace;
    const h=mix(1.72,up+2.02*(1-force)+.90*cock-2.56*through+.46*yank,raise);
    reach2(arm,mix(3.45*j.side,c*dx-s*dz,raise),h,mix(2,s*dx+c*dz,raise),
      -.54*raise*(1-over),wrap(Math.PI/2-arena.yaw)*raise,.28*(1-over),3.1+6.52*raise+.90*cock-1.08*force-1.83*through-.44*crush+.31*yank);
    const ex=ZC2-R.front-1.42-b2.x,ez=dz+1.65-.95*through;
    arm.ex=mix(arm.ex,c*ex-s*ez,raise);arm.ez=mix(arm.ez,s*ex+c*ez,raise);
    settle2(dt,.19);
    if(!R.span.broken&&t>=R.impact){
      R.span.broken=true;rail.debris=0;env.sound('crawlerDeckBreak');
      env.rumble?.(.77);d.parkSave.save();
    }
    if(after>=.63){rail.smash=null;rail.cool=.96;ease2()}
  }
  // The coupler sits between the two east patrols. Bring the near hand
  // across on the turn out of the north punch, in room coordinates.
  function catchBus(z){
    const side=-1,a=arms2[0],c=Math.cos(arena.yaw),s=Math.sin(arena.yaw);
    rail.jam={side,start:z-R.arm.z,t:0,age:0,pull:0,stuck:false,flashAt:.94,heading:arena.yaw,
      bx:b2.x,bz:b2.z,x:b2.z-s*a.x+c*a.z,z:ZC2-b2.x-c*a.x-s*a.z,
      ex:b2.z-s*a.ex+c*a.ez,ez:ZC2-b2.x-c*a.ex-s*a.ez};
    arena.spin=0;arena.turning=false;
    rail.busView=1;rail.hit=null;ease2();
  }
  function shortCircuit(){
    rail.arc=0;rail.flash++;
    env.sound('crawlerArc');
  }
  function snag(dt,z){
    const j=rail.jam,gate=R.arm,delta=z-gate.z;
    // A sprint compresses the anticipation. Always seat the tool before
    // the leading boot, even on a dash or an already airborne approach.
    const t=j.t=Math.max(j.t+dt,.62*clamp((delta-j.start)/Math.max(.1,-j.start-2.2),0,1));
    if(!j.stuck&&t>=.62){
      j.stuck=true;gate.solid(true);
      env.sound('crawlerWallHit');env.rumble?.(.61);shortCircuit();
    }else if(j.stuck)j.age+=dt;
    if(j.hurt||R.coupledOut)j.pull+=dt;
    else if(j.stuck){
      if(j.age>=j.flashAt&&!j.pull){
        j.flashAt+=rail.flash%2?2.83:1.64;
        if(rail.on&&Math.abs(delta)<8)shortCircuit();
      }
      // Returning onto the tool interrupts the final heave. A boot on
      // the flat top isn't clear yet, even if the player is grounded.
      if(rail.on&&rail.path.s>=R.south&&delta<0&&real.y>R.y+1.18)j.above=true;
      if(!rail.on||delta< -1.24&&env.grounded)j.above=false;
      j.pull=j.above&&delta>1.64&&env.health()?j.pull+dt:0;
    }
    // A hit compresses the heave. Keep both gate colliders and the save
    // locked until even the tips have crossed the inner edge of the deck.
    const p=j.hurt?j.pull+.23*span(j.pull,0,.065):j.pull,age=j.age;
    const load=span(t,0,.45),fire=clamp((t-.455)/.165,0,1)**2.6;
    const shock=span(age,0,.09)*(1-span(age,.09,.23));
    // Two failed hydraulic pulls, long then short. The shoulder buckles
    // on each slip while the tips stay planted in exactly the same slot.
    const phase=age%1.92;
    const strain=Math.max(span(phase,.24,.49)*(1-span(phase,.73,.14)),
      .72*span(phase,.96,.31)*(1-span(phase,1.27,.11)),span(p,0,.23));
    const yank=span(p,.23,.19),drop=span(p,.48,.42),hold=1-drop;
    const pull=(strain*(1-yank)+1.32*yank)*hold;
    const tremor=.038*pull*Math.sin(age*53);
    const brace=span(t,.39,.24)*hold;
    const punch=brace*(1-span(age,.07,.24));
    const u=span(t,0,.42);
    arena.yaw=j.heading+wrap(-.16-j.heading)*u;
    b2.x=mix(j.bx,1.58,u);
    b2.z=mix(j.bz,164.4,u)-.42*pull;
    b2.mode=j.stuck?'impact':'aim';b2.pulling=false;
    b2.lean=-.16*load*hold+.38*punch-.21*pull+tremor;
    b2.twist=-.18*load*hold+.31*punch+.13*pull;
    b2.heave=.23*load*hold-.31*punch-.08*shock+.13*pull;
    b2.bank=.11*load*hold-.18*punch-.13*pull;
    arena.surge=-.31*load*hold+.85*punch+.15*shock-.47*pull;
    const c=Math.cos(arena.yaw),s=Math.sin(arena.yaw),a=arms2[0];
    const draw=load*(1-fire);
    // Retract parallel to the deck first. Only lift after the hooks
    // have cleared the player lane, then tuck beside the chassis.
    // Duck under the sightline on the cross-body sweep. Stay above
    // the north steel until the entire wrist is in the open room.
    const fold=span(t,.025,.156)*(1-span(t,.26,.17));
    const wx=mix(j.x,168.34,u)+4.20*fire-4.72*yank-1.28*fold;
    const clear=j.hurt?wx+tip+.03<R.inner:p>=.33;
    if(clear)gate.solid(false);
    if(!R.coupledOut&&(j.hurt?clear:p>=.23)){
      R.coupledOut=true;
      env.sound('crawlerDrag');env.rumble?.(.34);shortCircuit();
      d.parkSave.save();
    }
    const wz=mix(j.z,gate.z,u)+1.52*draw-.58*span(p,.4,.22);
    const ex=mix(j.ex,166.15,u)+3.35*fire-.68*pull+.28*shock-1.6*yank-1.23*fold;
    const ez=mix(j.ez,gate.z-.31,u)+.77*draw-.48*pull;
    const local=(x,z)=>c*(ZC2-z-b2.x)-s*(x-b2.z);
    const ahead=(x,z)=>s*(ZC2-z-b2.x)+c*(x-b2.z);
    const lift=span(p,.32,.16);
    const high=mix(a.from.y,10.16,load);
    const y=mix(high,Math.min(high,7.35),fold*span(wz,R.front+.48,1.17))-1.81*fire+1.31*lift;
    reach2(a,mix(local(wx,wz),-3.45,drop),mix(y,1.82,drop),mix(ahead(wx,wz),2.2,drop),
      mix(a.from.pitch,-Math.PI/2,load)*hold,mix(a.from.yaw,-arena.yaw,load)*hold,
      mix(mix(a.from.open,.24,load)-.47*fire,.1,drop),
      mix(mix(a.from.ey,9.19,load)-.86*fire+.27*pull+2.19*yank-.11*shock+tremor,3.1,drop));
    a.ex=mix(local(ex,ez),-3.8,drop);a.ez=mix(ahead(ex,ez),1.46,drop);
    if(j.hurt){
      const kick=span(p,.18,.16)*(1-span(p,.38,.32));
      a.open+=.69*kick;a.ey+=.95*kick;a.pitch+=.44*lift*kick;
      b2.lean-=.41*kick;b2.bank+=.28*kick;arena.surge-=.73*kick;
    }else if(j.stuck&&!R.coupledOut)counterClaw(j,a,true);
    reach2(arms2[1],3.56,1.78,2.38,0,.79,.09,3.56);
    // Only the unused arm and chassis need a pose blend.
    const k=span(t,0,.36);
    for(const key of keys)arms2[1][key]=mix(arms2[1].from[key],arms2[1][key],k);
    ['lean','twist','bank','heave'].forEach((key,i)=>{b2[key]=mix(arena.was[i],b2[key],k)});
    if(p>=.9){rail.jam=null;rail.cool=.44;ease2()}
  }
  function upperRoute(dt){
    rail.arc+=dt;
    if(!rail.jam)rail.busView=Math.max(0,rail.busView-dt);
    if(R.coupledOut&&rail.on&&!rail.jam&&arena.state==='rail'&&rail.flash&&
       rail.arc>(rail.flash%2?3.75:2.38)&&Math.abs(real.z-DZ-R.arm.z)<5.5)shortCircuit();
    if(arena.state==='unlock'){unlock(dt);return true}
    const x=P2.z,z=real.z-DZ;
    const top=x>145.45&&x<R.outer&&z>=R.wall-.1&&
      (z<R.front+.16||x>=R.inner-.16&&z<R.end+.16);
    if(!rail.on&&!B.access&&top&&env.grounded&&Math.abs(real.y-R.y)<.045){
      rail.on=true;rail.cool=.7;rail.exit=0;rail.canExit=false;
      endSlam(1);arena.state='rail';arena.spin=0;B.startArrivals();
    }
    if(rail.on&&(!top||real.y<R.y-.15)){
      rail.on=false;rail.hit=rail.smash=null;endSlam(1.55);
    }
    rail.blend=clamp(rail.blend+dt*(rail.on?1.45:-1.9),0,1);
    rail.debris+=dt;
    if(rail.on){
      if(!B.upper){B.upper=true;d.parkSave.save()}
      const q=rail.path=R.at(R.distance(x,z));
      if(!rail.exit){
        const k=1-Math.exp(-10*dt),v=real.vx*q.tx+real.vz*q.tz;
        real.x+=(q.x-x)*k;real.z+=(q.z-z)*k;
        real.vx=v*q.tx;real.vz=v*q.tz;
      }
      rail.cool=Math.max(0,rail.cool-dt);
      // Reserve both lips for the jump. Commit once at the same deck seam.
      if(!R.span.broken&&!rail.smash&&x>=R.trigger){
        rail.smash={t:0,side:b2.z<(R.lip+R.far)/2?-1:1};
        arena.spin=0;arena.turning=false;ease2();
      }
      // Reserve the approach for this one strike, including fast
      // entries during recovery from the preceding north-wall hit.
      if(!R.coupledOut&&!rail.jam&&R.span.broken&&q.s>=R.south&&z>=R.arm.z-5.7&&
         (!rail.hit||rail.hit.t>=1.23||z>=R.arm.z-4.1))catchBus(z);
      if(rail.jam)snag(dt,z);
      else if(rail.smash)breakDeck(dt);
      else if(rail.hit){
        // An early sprint may still have the north claw buried. Keep
        // its hit frame, then quicken the recoil on the straight.
        const hurry=!R.coupledOut&&q.s>=R.south&&rail.hit.struck&&rail.hit.t<1.23;
        wallPunch(hurry?dt*3:dt);
      }
      else{
        const east=q.s>=R.south,look=sight();
        const targetX=east?clamp(ZC2-z,-5.7,4.85):4.85;
        crawl(dt,targetX,clamp(x,157.5,166.8),6.25,look);
        const lane=east?R.coupledOut&&z> -23.65&&z< -13.1&&Math.abs(z-R.arm.z)>3.4:x>150.6&&x<155.3||x>165.6&&x<R.turn;
        if(R.span.broken&&lane&&!rail.exit&&!rail.cool&&look.r<10.5&&
           Math.abs(wrap(arena.yaw-(east?0:Math.PI/2)))<1.38){
          let aim=east?clamp(z+real.vz*.36,-23.75,-13.3):
            x<R.lip?clamp(x+real.vx*.36,150,155.4):clamp(x+real.vx*.36,165.6,169.15);
          if(east)aim=aim<R.arm.z?Math.min(aim,R.arm.z-3.8):Math.max(aim,R.arm.z+3.8);
          if(!east&&Math.abs(aim-152.6)<.84)aim=aim<152.6?151.76:153.44;
          rail.hit={t:0,east,x:east?R.east:aim,z:east?aim:R.z,radius:1.16,
            side:east?(ZC2-aim>b2.x?1:-1):aim>b2.z?-1:1,struck:false};
          arena.turning=false;arena.spin=0;ease2();
        }
      }
      return true;
    }
    if(rail.jam){snag(dt,z);return true}
    // Back off the stair as soon as a boot lands on it. A failed climb
    // leaves a short recovery window and never consumes the entrance.
    if(!B.access&&x<149.55&&x>145.6&&z< -18.6&&z>R.front-.2&&real.y>20.86){
      if(arena.state!=='climb'){endSlam(1.4);arena.state='climb'}
      crawl(dt,3.1,155,4,sight());return true;
    }
    if(arena.state==='climb')endSlam(1.4);
    return false;
  }
  function solid2(){
    if(arena.state==='frozen')return;
    const dx=P2.x-b2.x,dz=P2.z-b2.z,dd=Math.hypot(dx,dz),r=b2.r+.35;
    if(dd<r&&P2.y<H+b2.height){const k=r/Math.max(.001,dd);P2.x=b2.x+dx*k;P2.z=b2.z+dz*k}
  }
  arena.tick=dt=>{
    if(arena.state==='off'||!dt)return false;
    arena.t+=dt;arena.slamCd=Math.max(0,arena.slamCd-dt);
    const A2=arena;
    if(A2.state==='frozen'){mirror();return true}
    if(A2.state!=='freeze'&&upperRoute(dt)){mirror();return true}
    if(A2.state==='wait'){
      if(!inArena(real)){mirror();return true}
      A2.state='wake';A2.t=0;B.startArrivals();env.sound('rail');musicHit('wake');say('It wakes!',3.6);
    }
    if(A2.state==='wake'){
      const q=sight();turnTo(q.h,dt,2.8,q.rate);
      b2.mode='drag';b2.heave=-.12*(1-Math.min(1,A2.t/1.2));
      if(A2.t>=1.4){A2.state='prowl';A2.t=0;ease2()}
      mirror();solid2();return true;
    }
    if(A2.state==='prowl'||A2.state==='tobay'||A2.state==='bay'){
      const q=sight(),here=inArena(real),port=portGap(),home=Math.hypot(P2.x,P2.z-F.stopZ);
      // Hold the stop while the coolant bay is in play. Joelbot can circle the parked hull or leave it freely.
      const hold=here&&(port<end2.port+1.1||(A2.state==='prowl'?inBay(real)&&home<8.6:home<9.3));
      if(hold){
        const d=Math.hypot(b2.x,b2.z-F.stopZ);
        if(d<.03&&A2.state!=='bay'){A2.state='bay';A2.t=0;}
        else if(d>=.03)A2.state='tobay';
        // Drag most of the way nose first, then swing round to him for the last couple of metres.
        const go=Math.atan2(-b2.x,F.stopZ-b2.z);
        crawl(dt,0,F.stopZ,4.4,d>3.4&&q.r>5?{h:go,rate:0}:q);
      }else{
        A2.state='prowl';
        // Close to slam range (about 5.4) rather than onto Joelbot: the grounded slam is the threat, not a body press.
        const stand=Math.max(0,q.r-5.4)/(q.r||1);
        crawl(dt,b2.x+q.x*stand,b2.z+q.z*stand,4.2,q);
      }
      const range=atStop()?REACH:7.4;
      if(A2.slamCd<=0&&here&&q.r<range&&q.r>3.25&&P2.y<H+2.6&&env.health()&&
         Math.abs(wrap(q.h-A2.yaw))<1.3&&(port>end2.port+.5||atStop()))beginAttack(q);
      mirror();solid2();return true;
    }
    if(A2.state==='sweep'){sweep(dt);mirror();solid2();return true}
    if(A2.state==='slam'){
      slam(dt);mirror();solid2();return true;
    }
    if(A2.state==='freeze'){
      // The seizure is authored square on at the stop. Unwind into it with the claw pinned to the port.
      const from=A2.ice;
      s2.update(dt,penv2);settle2(dt,.34);
      const k=1-ease(end2.time/1.2);
      A2.yaw=from.yaw*k;b2.x=from.x*k;b2.z=F.stopZ+(from.z-F.stopZ)*k;A2.surge=from.surge*k;A2.spin=0;A2.turning=false;
      rotateArms(A2.yaw);
      if(s2.state==='frozen'){A2.state='frozen';A2.yaw=A2.surge=0;B.freeze();musicHit('frozen');say('Frozen solid · Control room unlocked',3.6);env.sound('boost')}
      mirror();return true;
    }
    return false;
  };
  arena.reset();
  M.state='idle';
  if(B.done)parked();
  return M;
};
