// v0.414 Filter Works campaign milestone 2: guard-room breach and catwalk chase. Classic script, global
// createWorksChase(d,w). Reuses chase.js (the verified demo crawler: planted pulls, swipe, oil drum, blind
// flails and head spin, hit volumes) in a pad frame laid along the coolant catwalk:
//   pad x (across) = ZC - room z,   pad z (along) = room x,   pad y = world y.
// Room = works-local (gallery) space. Greybox owns the colliders and the saved `breach` bit (worksBreach);
// this module owns the crawler, scripted beats and control lock. Nothing here is saved except via
// w.breach.finish(), called when the crawler enters the arena (the bridge to milestone 3).
globalThis.createWorksChase=function(d,w){
  if(!globalThis.createChase)return null;
  const B=w.breach,A=w.arena413,H=20,ZC=-10.65;
  const OX=()=>d.origin+w.site.dx,DZ=w.site.dz;
  const pad={x:0,z:200,w:8.6,d:400,h:H,quiet:true};
  const st=globalThis.createChase(pad);
  const {boss,arms,oil,amber}=st;
  const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Stations along the catwalk (room x unless noted).
  const S={door:74,decoyX:75.65,decoyZ:-7.89,reach:3.28,emerge:77.2,barrelX:99,barrelZ:-12.3,
    hold:5.8,stop:135.7,gateZ:A.gate.z,park:[160.5,-20.6]};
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
  // Cues use the gallery's existing notice line; the demo banner stays quiet.
  const say=(m,t=2.6)=>{d.message=m;d.notice=t};
  const penv={get player(){return P},get time(){return env.time},
    damage:(x,z)=>env.damage(OX()+z,DZ+ZC-x),sound:k=>{
      if(!k.startsWith('crawler')||nearCrawler(boss,ZC)&&
        !(k==='crawlerDrag'&&oil.phase==='ready'&&boss.z>=oil.z-S.hold-.025))env.sound(k);
    },health:()=>env.health()};
  const M={st,state:'idle',t:0,grab:null,scrapes:[],burst:null,knock:null,strike:null,
    cap:null,tear:null,wet:0,holding:false,stations:S,frame:{ZC,H},toPad};
  function placeBoss(z,x=0){boss.z=z;boss.x=x;boss.y=H}
  function hideAll(){
    st.active=false;M.state='idle';M.t=0;M.grab=null;M.holding=false;M.burst=M.knock=M.strike=M.cap=M.tear=null;M.wet=0;
    st.worksGrip=false;M.capFall=null;M.hit=M.landed=false;M.scrapes.length=0;
    Object.assign(oil,{x:ZC-S.barrelZ,z:S.barrelX,phase:'ready',age:0,flight:0});
  }
  // Fresh chase objects every attempt: oil drum ready at Coolant 2, no amber drum in the campaign.
  function arm(){
    st.reset();st.state='chasing';M.barrelCue=false;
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
  M.reset=()=>{hideAll();if(B.done)parked();arena.reset()};
  M.spin=p=>{
    if(!env||!st.active||M.state!=='chase')return false;
    const before=oil.phase;real=p;st.spin(P,penv);
    return oil.phase!==before;
  };
  M.hint=p=>{
    if(B.done||M.state==='idle')return null;
    if(M.state==='breach')return ['The crawler breaks out!',null];
    if(M.state==='grab'){
      if(M.grab.stage==='hold')return ['SPIN NOW · Strike the visor!',null];
      return [M.grab.stage==='floor'?'Spin when lifted again!':'Caught · Get ready to Spin',null];
    }
    if(M.state==='breakout')return [M.t<1.34?'Visor hit!':M.t<2.76?'Brace for impact!':'Water in the drive!',null];
    if(oil.phase==='ready'){
      const [ox,oz]=[oil.x,oil.z];real=p;
      if(Math.hypot(P.x-ox,P.z-oz)<3)return ['Spin to break the oil barrel',null];
      return boss.z>oil.z-S.hold-.4?['It will not pass the oil barrel · Spin it at Coolant 2',null]:['RUN! · Jump the claw swing · Oil barrel at Coolant 2',null];
    }
    if(boss.mode==='blind')return ['Blinded · Run for the transfer pipe',null];
    return ['RUN! · Jump the claw swing · Head for the drain',null];
  };
  // ---------- scripted beats ----------
  function breach(dt){
    const t=M.t;
    if(!M.burst){
      M.burst={};M.holding=true;env.capture();B.doorOpen=true;w.arena.broken=true;B.lock=true;st.active=true;say('The crawler breaks out!',2.4);
      env.sound('breach');env.sound('splash');
    }
    // Claw out of the doorway, both arms reaching through and planting on the deck.
    const out=ease(t/.62);
    placeBoss(mix(S.door-3.2,S.emerge,out));
    boss.mode=t<.9?'burst':t<2.3?'strike':'drag';
    if(t>=.15&&!M.knock){
      M.knock={x:P.x,z:P.z,y:P.y};
      env.knock(13,0,5);
    }
    if(M.knock){
      const k=M.knock,u=clamp((t-.15)/1.45,0,1),v=1-(1-u)**2.2;
      P.z=mix(k.z,89.5,v);P.x=mix(k.x,.12,v);
      P.y=mix(k.y,H,v)+1.48*4*u*(1-u);
      P.vx=P.vz=P.vy=0;
    }
    // Rear up and strike the ceiling while Joelbot is down.
    if(t>=.9&&!M.strike){M.strike={t:0};}
    if(M.strike){
      M.strike.t+=dt;
      if(M.strike.t>=.42&&!M.strike.hit){M.strike.hit=true;env.sound('impact')}
    }
    poseBreach(t);
    // Panels fall in a wave from the guard room east; the riser grate comes up last.
    for(const [i,b] of B.panels.entries()){
      const start=1.32+.17*i,dur=b.kind2==='riser'?.7:.58;
      const was=b.t;B.setPanel(b,ease((t-start)/dur));
      if(was<1&&b.t===1)env.sound(b.kind2==='riser'?'crawlerRiser':'crawlerRoof');
    }
    if(t>=3.15){
      B.lock=M.holding=false;env.land(false);M.state='chase';M.t=0;boss.mode='drag';
      st.state='chasing';
      // Enter the chase on the recovery beat of a normal pull.
      boss.planted=1;boss.gait=st.t.PULL;boss.rear=.43;boss.pin=boss.z+.43;boss.age=0;boss.blend=true;
      for(const a of arms)for(const k of ['x','y','z','pitch','yaw','open','ex','ey','ez'])a.from[k]=a[k];
      boss.cd=1.6;say('RUN! · Jump the claw swing · Spin the oil barrel at Coolant 2',3.4);  // a fair start: no catch straight out of the knockdown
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
  const lift={x:.36,y:3.1,z:3.83},ground={x:.32,y:0,z:4.74};
  const span=(t,start,length)=>ease((t-start)/length);
  function carry(x,y,z){
    P.x=x;P.y=H+y;P.z=z;
    P.vx=P.vy=P.vz=0;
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
    M.state='grab';M.t=0;M.grab={side:1,age:0,stage:'reach',slams:0};
    boss.mode='grab';boss.zone=null;boss.pulling=false;boss.lean=boss.twist=boss.bank=0;
    st.worksGrip=true;env.sound('rail');restArms();
  }
  M.escape=()=>{
    if(!M.holding||M.state!=='grab'||M.grab?.stage!=='hold'||!env.health())return false;
    M.state='breakout';M.t=0;M.grab=null;M.hit=true;
    env.spinFree();env.sound('impact');say('Visor hit!',.8);
    return true;
  };
  function grab(dt){
    const g=M.grab,t=g.age+=dt,a=arms[1];
    let wx,wy,wz,open=.075;
    boss.heave=.06*Math.sin(t*4);boss.lean=-.065;
    if(g.stage==='reach'){
      const u=span(t,.09,.49);
      wx=mix(3.42,P.x-boss.x,u);wy=mix(1.7,P.y-H+1.65,u);wz=mix(1.9,P.z-boss.z,u);
      open=.41-.34*span(t,.48,.10);
      if(t>=.58){
        g.from={x:P.x,y:P.y-H,z:P.z};B.lock=M.holding=true;env.capture();
        env.sound('grab');stage('hoist');
      }
    }else{
      const from=g.from;
      if(g.stage==='hoist'){
        const u=span(t,0,.73);
        carry(mix(from.x,lift.x,u),mix(from.y,lift.y,u)+.59*Math.sin(u*Math.PI),mix(from.z,boss.z+lift.z,u));
        if(t>=.73){stage('hold');env.sound('rail');say('Spin to hit the visor!',1.7)}
      }else if(g.stage==='hold'){
        const u=span(t,1.4,.26);
        carry(lift.x,lift.y+.045*Math.sin(7*t)+.54*u,boss.z+lift.z+.27*u);
        boss.lean=-.065-.11*u;
        if(t>=1.66)stage('slam');
      }else if(g.stage==='slam'){
        const u=Math.min(1,t/.265)**2;
        carry(mix(lift.x,ground.x,u),mix(lift.y+.54,0,u),boss.z+mix(lift.z+.27,ground.z,u));
        boss.lean=mix(-.175,.19,u);
        if(u===1){
          g.slams++;stage('floor');env.sound('impact');env.pain(OX()+boss.z,DZ+ZC-boss.x);
          M.scrapes.push({x:P.x,z:P.z,age:0,big:true});
          if(!env.health()){M.holding=B.lock=st.worksGrip=false;M.grab=null;M.state='defeat';return}
          carry(ground.x,0,boss.z+ground.z);env.capture();say('Caught again · Spin when lifted',1.2);
        }
      }else{
        carry(ground.x,0,boss.z+ground.z);boss.lean=.19-.255*span(t,0,.4);
        if(t>=.47){g.from={x:P.x,y:0,z:P.z};stage('hoist');env.sound('grab')}
      }
      real.face=-Math.PI/2;
      wx=P.x-boss.x;wy=P.y-H+1.65;wz=P.z-boss.z;
    }
    g.ext=Math.hypot(wx-2.74,wy-2.67,wz-.52);
    hand(a,wx,wy,wz,0,open,Math.max(3.3,wy-.05));a.yaw=1.33;
  }
  // One shot from the counter through the tear, throw, water strike and
  // crawl into the room. Only finish() commits the arena checkpoint.
  function breakout(dt){
    const t=M.t;
    const recoil=Math.sin(Math.PI*span(t,0,.58)),wind=span(t,.34,.59),rush=span(t,.94,.4);
    const hit=span(t,1.115,.225),cast=span(t,1.34,.22),follow=span(t,1.56,.55);
    const turn=span(t,1.65,.88),load=span(t,1.96,.57),strike=span(t,2.54,.22),retract=span(t,2.94,.7);
    const shock=span(t,2.78,.27)*(1-span(t,3.38,.42));
    const align=span(t,3.48,.78),through=span(t,4.06,2.21);
    const lane=ZC-S.gateZ;
    boss.x=lane*wind-3.24*turn+3.24*align;
    boss.z=S.stop+3.76*rush-.26*recoil+.43*turn;
    boss.mode='breakout';boss.lean=-.21*recoil-.165*wind+.32*rush-.155*follow+.09*shock;
    boss.heave=.16*recoil-.22*hit+.22*follow+.065*shock*Math.sin(t*58);
    boss.twist=.09*recoil+.18*wind-.3*rush+.12*follow;
    boss.bank=.09*Math.sin(t*45)*shock;
    const L=arms[1],R=arms[0];
    // The left hook breaks the jamb first. The right hook only releases
    // once both the gate panel and its actual cheeks have lost collision.
    hand(R,-3.42+2.06*hit-1.91*follow,1.7+2.48*wind-1.55*hit-.91*follow,
      1.9-.99*wind+3.31*hit-2.5*follow,-.2-1.25*hit+1.26*follow,.1,3.6+wind-hit);
    if(t>=1.34&&!B.torn){
      B.openGate();B.tearFrame();env.sound('tear');env.sound('breach');
      M.tear={at:t};
    }
    const wristX=lift.x-1.32*wind+1.81*cast-.7*follow;
    const wristY=lift.y+1.65-1.3*wind+.31*cast-.88*follow;
    const wristZ=lift.z-1.72*wind+3.29*cast-3.45*follow;

    const k=strike*(1-retract);
    // Drive the jaw tips toward the orange flange at (140,24.4,-13).
    hand(L,mix(wristX,3.35,turn),mix(wristY,1.7,turn),
      mix(wristZ,1.98,turn),0,.075+.34*(cast-follow),4.7-1.27*follow);
    L.yaw=mix(1.33,.08,follow);
    if(t>=1.65)hand(R,mix(R.x,-3.35,turn)+1.19*k,mix(R.y,2.23,turn)-.8*load*(1-retract)+2.21*k,mix(R.z,1.98,turn)-1.51*k,-.35*load*(1-strike),.17,3.3+.42*load*(1-retract));
    if(t<1.56){
      carry(boss.x+wristX,wristY-1.65,boss.z+wristZ);real.face=-Math.PI/2;
    }else{
      const u=clamp((t-1.56)/.91,0,1);
      carry(lane+.85-5.75*u,2.11*(1-u)+2.93*u*(1-u)*4,mix(S.stop+3.76+5.4,154.7,1-(1-u)**1.24));
      if(u===1&&!M.landed){M.landed=true;env.down();env.sound('impact')}
    }
    if(t>=2.76&&!B.capOff){
      B.capOff=true;M.capFall={t:0};M.wet=1;env.sound('cap');env.sound('splash');
    }
    if(t>=3.74){
      boss.bank=0;boss.mode='drag';boss.gait+=dt;
      boss.pulling=(boss.gait%(st.t.PULL+st.t.REST))<st.t.PULL;
      // Pass between the truss at (152,-21.8) and the landing, then turn.
      const [px,pz]=toPad(OX()+S.park[0],DZ+S.park[1]);
      boss.x+= (px-lane)*span(t,5.52,.76)-.49*Math.sin(Math.PI*span(t,4.86,.82));
      boss.z=mix(boss.z,pz,through);
      boss.yaw=(Math.PI+.88)*span(t,5.87,.91);
      const prev=arms.map(a=>({...a}));poseHaul();const u=span(t,3.74,.42);
      arms.forEach((a,i)=>{for(const key of keys)a[key]=mix(prev[i][key],a[key],u)});
      restArms(span(t,5.89,.72));
    }
    if(t>=6.86){
      B.finish();M.holding=st.worksGrip=false;env.land(true);parked();arena.reset();arena.yaw=-Math.PI+.88;boss.yaw=arena.yaw;
    }
  }
  function poseHaul(){
    const cyc=st.t.PULL+st.t.REST,g=boss.gait%cyc,load=boss.pulling?Math.sin(Math.PI*g/st.t.PULL):0;
    boss.lean=.1*load;boss.heave=-.1*load;boss.twist=0;boss.bank=0;
    for(const a of arms){const s=a.side,on=(Math.floor(boss.gait/cyc)%2?1:-1)===s;
      Object.assign(a,{x:s*3.45,y:on?1.6:2.4+.8*Math.sin(Math.PI*g/cyc),z:on?3.4-2.4*(g/cyc):1.4+3.6*(g/cyc),pitch:-.4,yaw:s*.9,open:.1,ex:s*3.6,ey:3.1,ez:1.6})}
  }
  function onDeck(p){
    const x=p.x-OX(),z=p.z-DZ;
    return x>74.6&&x<143.2&&z>-22&&z<-6.1&&p.y>19.4&&p.y<27.6;
  }
  M.tick=(dt,e)=>{
    env=e;real=e.player;
    if(!dt)return;
    if(!w.cleared&&w.tripped&&(onDeck(real)||B.done&&inArena(real)))globalThis.joelAudio?.warmCrawler?.();
    if(B.done){
      if(M.state!=='parked')parked();
      if(arena.state==='off'&&!w.cleared||arena.state==='off'&&B.frozen)arena.reset();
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
    M.t+=dt;
    if(M.state==='breach'){breach(dt);return}
    if(M.state==='grab'){grab(dt);return}
    if(M.state==='breakout'){breakout(dt);return}
    if(M.state==='defeat')return;
    // ---------- chasing: the verified demo logic ----------
    // The last pull under the pipe is committed. Avoid repeating the
    // ordinary short-range catch while Joelbot waits at the closed wall.
    if(oil.phase==='spent'&&boss.z>=S.stop-10){
      boss.zone=null;boss.mode='drag';boss.gait+=dt;
      boss.pulling=(boss.gait%(st.t.PULL+st.t.REST))<st.t.PULL;
      boss.z=Math.min(S.stop,boss.z+dt*(boss.pulling?10.2:1.45));
      poseHaul();
      if(boss.z>=S.stop&&env.health())startGrab();
      return;
    }
    const planted=boss.planted;
    st.update(dt,penv);
    if(boss.planted!==planted&&boss.mode==='drag'){
      const a=arms[boss.planted%2];M.scrapes.push({x:boss.x+a.x,z:boss.pin,age:0});
      if(M.scrapes.length>14)M.scrapes.shift();
    }
    // The crawler cannot drag itself past an unbroken oil barrel.
    if(oil.phase==='ready'&&boss.z>oil.z-S.hold){boss.z=oil.z-S.hold;boss.pin=Math.min(boss.pin,boss.z+st.t.PULL)}
    if(boss.z>S.stop)boss.z=S.stop;

    if(oil.phase==='ready'&&!M.barrelCue&&Math.hypot(P.x-oil.x,P.z-oil.z)<3.2){M.barrelCue=true;say('Spin to break the oil barrel',2.6)}
    
  };
  // ================= v0.415 milestone 3: arena fight and freeze finale =================
  // A second demo station laid on the arena: its service bay (port, marked slams, burst, spray, frost,
  // 7.25 s freeze with the visor tap and the demo camera) is reused as is. Its crawler state is mirrored
  // into the campaign crawler every tick, so there is only ever one rig.
  const F=B.finale,ZC2=F.ZC;
  const pad2={x:0,z:(146+F.botZ)/2,w:24,d:F.botZ-146,h:H,quiet:true,saveKey:null};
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
  const arena={st:s2,state:'off',t:0,slamCd:1.5,yaw:Math.PI,
    get active(){return B.done&&!w.cleared||B.frozen}};
  M.arena=arena;
  function mirror(){
    const o=st.boss;
    o.x=b2.x+(ZC-ZC2);o.z=b2.z;o.y=H;o.yaw=arena.yaw;
    for(const k of ['lean','twist','bank','heave','mode','gait','planted','pulling','swingT'])o[k]=b2[k];
    o.pin=b2.pin;o.zone=null;st.end.time=end2.time;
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
    s2.reset();s2.state='off';s2.active=false;arena.t=0;arena.slamCd=1.5;arena.audioPlantCycle=-1;arena.audioRipCycle=-1;
    // No demo drums in the arena: the oil barrel belongs to the catwalk chase only.
    Object.assign(s2.oil,{phase:'spent',age:10,z:-999});Object.assign(s2.amber,{phase:'spent',age:10,bind:0,z:-999});
    if(B.frozen){s2.freezeNow();arena.yaw=0;arena.state='frozen';mirror();return}
    const [px,pz]=toPad2(OX()+S.park[0],DZ+S.park[1]);
    b2.x=px;b2.z=pz;b2.mode='dormant';b2.heave=-.12;arena.yaw=Math.PI;arena.state=B.done&&!w.cleared?'wait':'off';
    arms.forEach((a,i)=>{for(const k of keys)arms2[i][k]=a[k];arms2[i].from=arms2[i].from||{}});
  };
  const inArena=p=>{const x=p.x-OX(),z=p.z-DZ;return x>146.6&&x<175.2&&z>-32.3&&z<-7.7&&p.y>19.4&&p.y<27.5};
  const inBay=p=>p.x-OX()>F.stopZ+3.2&&inArena(p);
  const turnTo=(h,dt,rate=1.9)=>{const d0=Math.atan2(Math.sin(h-arena.yaw),Math.cos(h-arena.yaw));arena.yaw+=Math.sign(d0)*Math.min(Math.abs(d0),rate*dt);arena.yaw=Math.atan2(Math.sin(arena.yaw),Math.cos(arena.yaw));return Math.abs(d0)};
  function crawl(dt,tx,tz,speed){
    // Planted haul toward a pad point, turning first. Arms use the same planted gait as the chase.
    const dx=tx-b2.x,dz=tz-b2.z,dist=Math.hypot(dx,dz),h=Math.atan2(dx,dz),off=turnTo(h,dt);
    const oldX=b2.x,oldZ=b2.z;
    b2.gait+=dt;const cyc=s2.t.PULL+s2.t.REST;b2.pulling=(b2.gait%cyc)<s2.t.PULL;b2.mode='drag';
    if(off<.7&&dist>.05){const v=Math.min(dist,dt*speed*(b2.pulling?1.6:.35));b2.x+=Math.sin(arena.yaw)*v;b2.z+=Math.cos(arena.yaw)*v}
    // Stay inside the room and out of the coolant bay unless heading for the stop.
    b2.x=Math.max(-8.4,Math.min(8.4,b2.x));b2.z=Math.max(150.2,Math.min(F.stopZ,b2.z));
    const g=b2.gait%cyc,load=b2.pulling?Math.sin(Math.PI*g/s2.t.PULL):0;
    b2.lean=.1*load;b2.heave=-.1*load;b2.twist=0;b2.bank=0;
    for(const a of arms2){const s3=a.side,on=(Math.floor(b2.gait/cyc)%2?1:-1)===s3;
      Object.assign(a,{x:s3*3.45,y:on?1.6:2.4+.8*Math.sin(Math.PI*g/cyc),z:on?3.4-2.4*(g/cyc):1.4+3.6*(g/cyc),pitch:-.4,yaw:s3*.9,open:.1,ex:s3*3.6,ey:3.1,ez:1.6})}
    if(b2.pulling&&!arena.planted){arena.planted=true;const a=arms2[Math.floor(b2.gait/cyc)%2?1:0];
      M.scrapes.push({x:b2.x+(ZC-ZC2)+Math.cos(arena.yaw)*a.x,z:b2.z+Math.sin(arena.yaw)*-a.x+Math.cos(arena.yaw)*a.z,age:0})}
    if(!b2.pulling)arena.planted=false;
    // Keep the ambient prowl quiet if the body is turning, stalled or distant.
    if(b2.pulling&&Math.hypot(b2.x-oldX,b2.z-oldZ)>.0001&&nearCrawler(b2,ZC2)){
      const serial=Math.floor(b2.gait/cyc);
      if(arena.audioPlantCycle!==serial){arena.audioPlantCycle=serial;env.sound('crawlerPlant')}
      if(g>=.09&&arena.audioRipCycle!==serial){arena.audioRipCycle=serial;env.sound('crawlerDrag')}
    }
    return dist;
  }
  function beginSlam(){
    s2.active=true;s2.state='slam';s2.stateT=0;end2.time=-.64;end2.mark=false;end2.struck=false;
    b2.mode='brace';b2.pulling=false;
    for(const a of arms2){a.from=a.from||{};for(const k of keys)a.from[k]=a[k]}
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
    if(A2.state==='wait'){
      if(!inArena(real)){mirror();return true}
      A2.state='wake';A2.t=0;B.startArrivals();env.sound('rail');say('It wakes! · Bait a slam on the blue coolant window',3.6);
    }
    if(A2.state==='wake'){
      const [px,pz]=[P2.x,P2.z];turnTo(Math.atan2(px-b2.x,pz-b2.z),dt,2.6);
      b2.mode='drag';b2.heave=-.12*(1-Math.min(1,A2.t/1.2));
      if(A2.t>=1.4){A2.state='prowl';A2.t=0}
      mirror();solid2();return true;
    }
    if(A2.state==='prowl'){
      if(inBay(real)){A2.state='tobay';A2.t=0}
      else{
        // Close to slam range (about 5.4) rather than onto Joelbot: the grounded slam is the threat, not a body press.
        const gx=P2.x-b2.x,gz=P2.z-b2.z,gd=Math.hypot(gx,gz)||1,stand=Math.max(0,gd-5.4);
        crawl(dt,b2.x+gx/gd*stand,b2.z+gz/gd*stand,3.2);
        const dist=Math.hypot(P2.x-b2.x,P2.z-b2.z);
        const h=Math.atan2(P2.x-b2.x,P2.z-b2.z),off=Math.abs(Math.atan2(Math.sin(h-A2.yaw),Math.cos(h-A2.yaw)));
        if(A2.slamCd<=0&&dist<7.4&&dist>3.6&&off<.35&&env.health()){A2.state='slam';A2.t=0;beginSlam()}
        mirror();solid2();return true;
      }
    }
    if(A2.state==='slam'){
      // A heavily marked grounded claw slam at Joelbot's spot (demo timing). Never a port bait off the stop.
      s2.update(dt,penv2);
      if(end2.mark&&end2.bait&&(Math.abs(b2.z-F.stopZ)>.3||Math.abs(b2.x)>.3))end2.bait=false;
      if(s2.state==='freeze'){A2.state='freeze';A2.yaw=0}
      else{rotateArms(A2.yaw);
        if(end2.time>=1.95){s2.state='off';A2.state=inBay(real)?'tobay':'prowl';A2.t=0;A2.slamCd=2.1;b2.mode='drag';
          for(const a of arms2)for(const k of keys)a.from[k]=a[k]}}
      mirror();solid2();return true;
    }
    if(A2.state==='tobay'){
      let d=Math.hypot(b2.x,b2.z-F.stopZ);
      if(d>.6)d=crawl(dt,0,F.stopZ,3.6);
      else{const k=Math.min(1,dt*3);b2.x+=(0-b2.x)*k;b2.z+=(F.stopZ-b2.z)*k;d=Math.hypot(b2.x,b2.z-F.stopZ);if(d<.08){b2.x=0;b2.z=F.stopZ;d=0}}
      if(d<.12&&Math.abs(A2.yaw)>.02){turnTo(0,dt,2.2)}
      if(d<.12&&Math.abs(A2.yaw)<=.02){A2.yaw=0;b2.x=0;b2.z=F.stopZ;A2.state='bay';A2.t=0;
        s2.active=true;s2.state='closing';s2.stateT=0;for(const a of arms2)for(const k of keys)a.from[k]=a[k];
        say('Bait a slam on the blue window · dodge the ring!',3.6)}
      mirror();solid2();return true;
    }
    if(A2.state==='bay'){
      s2.update(dt,penv2);s2.contain(P2);
      if(s2.state==='freeze'){A2.state='freeze';A2.t=0}
      mirror();solid2();return true;
    }
    if(A2.state==='freeze'){
      s2.update(dt,penv2);
      if(s2.state==='frozen'){A2.state='frozen';B.freeze();say('Frozen solid · Control room unlocked',3.6);env.sound('boost')}
      mirror();return true;
    }
    return false;
  };
  arena.reset();
  M.state='idle';
  if(B.done)parked();
  return M;
};
