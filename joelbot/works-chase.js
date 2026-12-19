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
  const S={door:74,trigger:92,emerge:77.2,barrelX:99,barrelZ:-13.6,hold:5.8,stop:132.6,finaleAt:133,
    gateX:140.6,gateZ:A.gate.z,park:[160.5,-20.6],grabGap:15.5,grabReach:23,grabCd:5.5};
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
  // Cues use the gallery's existing notice line; the demo banner stays quiet.
  const say=(m,t=2.6)=>{d.message=m;d.notice=t};
  const penv={get player(){return P},get time(){return env.time},
    damage:(x,z)=>env.damage(OX()+z,DZ+ZC-x),sound:k=>env.sound(k),health:()=>env.health()};
  const M={st,state:'idle',t:0,last:null,grab:null,grabCd:0,scrapes:[],burst:null,knock:null,strike:null,
    cap:null,tear:null,wet:0,holding:false,stations:S,frame:{ZC,H},toPad};
  function placeBoss(z,x=0){boss.z=z;boss.x=x;boss.y=H}
  function hideAll(){
    st.active=false;M.state='idle';M.t=0;M.grab=null;M.holding=false;M.burst=M.knock=M.strike=M.cap=M.tear=null;M.wet=0;
    M.scrapes.length=0;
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
  M.reset=()=>{hideAll();if(B.done)parked()};
  M.spin=p=>{
    if(!env||!st.active||M.state!=='chase')return false;
    const before=oil.phase;real=p;st.spin(P,penv);
    return oil.phase!==before;
  };
  M.hint=p=>{
    if(B.done||M.state==='idle')return null;
    if(M.state==='breach')return ['The crawler breaks out!',null];
    if(M.state==='grab')return ['Caught!',null];
    if(M.state==='finale')return B.gateOpen?['Gate open · Into the arena!',null]:['Keep going · past the pipe',null];
    if(M.state==='tear'||M.state==='enter')return ['It is tearing the gate open…',null];
    if(oil.phase==='ready'){
      const [ox,oz]=[oil.x,oil.z];real=p;
      if(Math.hypot(P.x-ox,P.z-oz)<3)return ['F · Spin to break the oil barrel',null];
      return boss.z>oil.z-S.hold-.4?['It will not pass the oil barrel · Spin it at Coolant 2',null]:['RUN! · Jump the claw swing · Oil barrel at Coolant 2',null];
    }
    if(boss.mode==='blind')return ['Blinded · Run for the transfer pipe',null];
    return ['RUN! · Jump the claw swing · Head for the drain',null];
  };
  // ---------- scripted beats ----------
  function breach(dt){
    const t=M.t;
    if(!M.burst){
      M.burst={t:0};B.doorOpen=true;w.arena.broken=true;B.lock=true;st.active=true;say('The crawler breaks out!',2.4);
      env.sound('slam');env.sound('splash');
    }
    // Claw out of the doorway, both arms reaching through and planting on the deck.
    const out=ease(t/.62);
    placeBoss(mix(S.door-3.2,S.emerge,out));
    boss.mode=t<.9?'burst':t<2.3?'strike':'drag';
    if(t>=.15&&!M.knock){
      M.knock={t:0};
      const dx=real.x-(OX()+S.door),dist=Math.max(1,Math.abs(dx));
      env.knock(clamp(9-dist*.18,4.5,8),real.vz*.2,3.6);
    }
    // Rear up and strike the ceiling while Joelbot is down.
    if(t>=.9&&!M.strike){M.strike={t:0};}
    if(M.strike){
      M.strike.t+=dt;
      if(M.strike.t>=.42&&!M.strike.hit){M.strike.hit=true;env.sound('slam')}
    }
    poseBreach(t);
    // Panels fall in a wave from the guard room east; the riser grate comes up last.
    for(const [i,b] of B.panels.entries()){
      const start=1.32+.17*i,dur=b.kind2==='riser'?.7:.58;
      B.setPanel(b,ease((t-start)/dur));
      if(b.t===1&&!b.rang){b.rang=true;env.sound('rail')}
    }
    if(t>=3.15){
      B.lock=false;M.state='chase';M.t=0;boss.mode='drag';
      st.state='chasing';
      // Enter the chase on the recovery beat of a normal pull.
      boss.planted=1;boss.gait=st.t.PULL;boss.rear=.43;boss.pin=boss.z+.43;boss.age=0;boss.blend=true;
      for(const a of arms)for(const k of ['x','y','z','pitch','yaw','open','ex','ey','ez'])a.from[k]=a[k];
      boss.cd=1.6;M.grabCd=4.5;say('RUN! · Jump the claw swing · Spin the oil barrel at Coolant 2',3.4);  // a fair start: no catch straight out of the knockdown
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
  function startGrab(){
    const side=P.x>=boss.x?1:-1;
    M.state='grab';M.t=0;M.grab={side,stage:0,caught:false,slammed:false,from:null};
    boss.mode='grab';boss.zone=null;boss.pulling=false;env.sound('rail');
  }
  function grab(dt){
    const g=M.grab,t=M.t,a=arms[g.side>0?1:0];
    const shoulder={x:g.side*2.74,y:2.67,z:.52};
    boss.lean=-.12*ease(t/.3);boss.heave=.08;
    let wx,wy,wz;
    if(!g.caught){
      // Telescope out, homing on the live player: four mechanical stages extend in turn. Unavoidable.
      const ext=ease((t-.25)/.5);
      const tx=P.x-boss.x,ty=P.y-H+.55,tz=P.z-boss.z;
      wx=mix(shoulder.x+g.side*.8,tx,ext);wy=mix(4.2,ty,ext);wz=mix(2.2,tz,ext);
      g.ext=Math.hypot(wx-shoulder.x,wz-shoulder.z);
      if(t>=.75){g.caught=true;M.holding=true;B.lock=true;g.from={x:P.x,y:P.y,z:P.z};env.sound('pop');say('Caught!',1.6)}
    }else if(!g.slammed){
      // Haul Joelbot back and pin him to a clear point of catwalk in front of the crawler.
      const u=ease((t-.75)/.75);
      const land={x:clamp(g.from.x*.25,-2.4,2.4),z:boss.z+6.4};
      const lift=Math.sin(Math.PI*u)*2.2;
      P.x=mix(g.from.x,land.x,u);P.z=mix(g.from.z,land.z,u);P.y=mix(g.from.y,H,u)+lift;
      P.vx=P.vy=P.vz=0;
      wx=P.x-boss.x;wy=P.y-H+.55;wz=P.z-boss.z;g.ext=Math.hypot(wx-shoulder.x,wz-shoulder.z);
      if(t>=1.5){
        g.slammed=true;M.holding=false;P.y=H;env.sound('slam');
        // One hit, then the game's own knockback, protection and recovery. Never a stun lock.
        env.pain(OX()+boss.z,DZ+ZC-boss.x);
        M.scrapes.push({x:P.x,z:P.z,age:0,big:true});
      }
    }else{
      const u=ease((t-1.5)/.6);
      wx=mix(P.x-boss.x,g.side*3.42,u);wy=mix(.55,1.7,u);wz=mix(P.z-boss.z,1.9,u);
      g.ext=Math.hypot(wx-shoulder.x,wz-shoulder.z);
      if(t>=1.62)B.lock=false;
      if(t>=2.15){M.state='chase';M.t=0;M.grab=null;M.grabCd=S.grabCd;boss.cd=1.2;boss.mode='drag';boss.blend=true;boss.age=0;
        for(const q of arms)for(const k of ['x','y','z','pitch','yaw','open','ex','ey','ez'])q.from[k]=q[k];return}
    }
    const len=Math.hypot(wx-shoulder.x,wy-shoulder.y,wz-shoulder.z)||1;
    Object.assign(a,{x:wx,y:wy,z:wz,pitch:-Math.PI/2+.25,yaw:Math.atan2(wx-shoulder.x,wz-shoulder.z)*.6,open:g.caught&&!g.slammed?.02:.32,
      ex:shoulder.x+(wx-shoulder.x)*1.6/len,ey:shoulder.y+(wy-shoulder.y)*1.6/len+.3,ez:shoulder.z+(wz-shoulder.z)*1.6/len});
    const o=arms[g.side>0?0:1];Object.assign(o,{x:-g.side*3.4,y:1.72,z:1.6,pitch:-.2,yaw:-g.side*1.1,open:.08,ex:-g.side*3.7,ey:3.1,ez:1.2});
    M.grab.wrist={x:wx,y:wy,z:wz};
  }
  function finale(dt){
    const t=M.t,c=M.cap||(M.cap={t:0,hit:false});
    // Haul to the stop in front of the pipe, then one scripted high swing on the OUT end cap only.
    if(boss.z<S.stop){
      boss.mode='drag';boss.gait+=dt;boss.pulling=(boss.gait%(st.t.PULL+st.t.REST))<st.t.PULL;
      boss.z=Math.min(S.stop,boss.z+dt*(boss.pulling?11:2.4));
      poseHaul();return;
    }
    c.t+=dt;
    const [cx,cz]=toPad(OX()+140,DZ-13);
    const rel={x:cx-boss.x,y:24.7-H,z:cz-boss.z};
    const wind=ease(c.t/.5),hit=ease((c.t-.5)/.28),back=ease((c.t-1.05)/.6);
    boss.mode=c.t<.5?'tele':c.t<1.05?'swing':'stagger';
    boss.lean=-.12*wind+.18*hit*(1-back);boss.twist=.2*wind-.35*hit*(1-back);boss.heave=.1*wind;
    const a=arms[1],o=arms[0];
    const x=mix(3.1,rel.x+.4,hit*(1-back)),y=mix(5.4,rel.y,hit*(1-back))+1.2*back,z=mix(2.6,rel.z-.9,hit*(1-back));
    Object.assign(a,{x,y,z,pitch:-1.9+.4*hit,yaw:.3,open:.25,ex:3.4,ey:(2.7+y)*.5+.9,ez:(.6+z)*.5});
    Object.assign(o,{x:-3.42,y:1.72,z:2.1,pitch:-.2,yaw:-1.1,open:.08,ex:-3.7,ey:3.1,ez:1.3});
    if(c.t>=.78&&!c.hit){
      // Only the end cap is struck; the pipe body is untouched. Water keeps the same axis and drain.
      c.hit=true;B.capOff=true;M.capFall={t:0};env.sound('slam');env.sound('splash');M.wet=1;
    }
    if(c.t>=1.12&&!B.gateOpen){B.openGate();env.sound('boost');say('Gate open · Into the arena!',3)}
    if(c.t>=1.05){amber.bind=Math.max(amber.bind,.55*(1-ease((c.t-2.6)/1.2)))}
    const inside=real.x-OX()>146.4;
    if(c.t>=2.4&&(inside||c.t>=7.5)){M.state='tear';M.t=0;M.tear={t:0}}
  }
  function poseHaul(){
    const cyc=st.t.PULL+st.t.REST,g=boss.gait%cyc,load=boss.pulling?Math.sin(Math.PI*g/st.t.PULL):0;
    boss.lean=.1*load;boss.heave=-.1*load;boss.twist=0;boss.bank=0;
    for(const a of arms){const s=a.side,on=(Math.floor(boss.gait/cyc)%2?1:-1)===s;
      Object.assign(a,{x:s*3.45,y:on?1.6:2.4+.8*Math.sin(Math.PI*g/cyc),z:on?3.4-2.4*(g/cyc):1.4+3.6*(g/cyc),pitch:-.4,yaw:s*.9,open:.1,ex:s*3.6,ey:3.1,ez:1.6})}
  }
  function tear(dt){
    const T0=M.tear,t=T0.t+=dt;
    const [gx,gz]=toPad(OX()+S.gateX,DZ+S.gateZ);
    // Sidle across to the gate, then grip both jambs and wrench them wider.
    const go=ease(t/1.5);
    boss.x=mix(0,gx,go);boss.z=mix(S.stop,gz,go);boss.gait+=dt*(1-go);boss.mode=t<1.5?'drag':'tear';
    const [jx0]=toPad(0,DZ+A.gate.z-A.gate.width/2-.2),[jx1]=toPad(0,DZ+A.gate.z+A.gate.width/2+.2);
    const [wx0]=toPad(0,DZ+A.tear.z0),[wx1]=toPad(0,DZ+A.tear.z1);
    const grip=ease((t-1.5)/.4),pull=ease((t-2.0)/.9);
    boss.lean=.12*grip-.08*pull;boss.heave=.06*grip;boss.twist=.06*Math.sin(t*22)*pull*(1-pull);
    const front=toPad(OX()+143.2,0)[1]-boss.z;
    for(const a of arms){
      const s=a.side,jaw=s>0?mix(jx0,wx0,pull):mix(jx1,wx1,pull);
      const x=mix(s*3.4,jaw-boss.x,grip),y=mix(1.8,2.3+.8*(s>0?1:0),grip),z=mix(1.8,front,grip);
      Object.assign(a,{x,y,z,pitch:-1.2*grip,yaw:s*mix(1.1,.2,grip),open:mix(.1,.03,grip),ex:s*3.6,ey:3.3,ez:(.6+z)*.5});
    }
    if(t>=2.35&&!B.torn){B.tearFrame();env.sound('slam');M.scrapes.push({x:boss.x,z:boss.z+2.6,age:0,big:true})}
    if(t>=3.1){M.state='enter';M.t=0;M.enter={from:{x:boss.x,z:boss.z}}}
  }
  function enter(dt){
    const t=M.t,[px,pz]=toPad(OX()+S.park[0],DZ+S.park[1]),f=M.enter.from;
    const u=ease(t/4.2);
    boss.x=mix(f.x,px,u);boss.z=mix(f.z,pz,u);boss.gait+=dt;boss.mode='drag';
    boss.pulling=(boss.gait%(st.t.PULL+st.t.REST))<st.t.PULL;
    poseHaul();
    // Save boundary: the crawler's hull is through the torn gate (room x > 146.8).
    if(!B.done&&boss.z>146.8){B.finish();env.sound('rail');say('The crawler is through · Back to the guard room',3.4)}
    if(t>=4.2){
      // Turn to face the torn gate and go dormant until milestone 3 takes over.
      const yaw=ease((t-4.2)/1.2)*Math.PI;boss.yaw=yaw;
      if(t>=5.4)parked();
    }
  }
  // Player body pushes off the crawler hull in every scripted state (never through it).
  function solid(){
    const dx=P.x-boss.x,dz=P.z-boss.z,dd=Math.hypot(dx,dz),r=boss.r+.35;
    if(dd<r&&P.y<H+boss.height){const k=r/Math.max(.001,dd);P.x=boss.x+dx*k;P.z=boss.z+dz*k}
  }
  function onDeck(p){
    const x=p.x-OX(),z=p.z-DZ;
    return x>74.6&&x<143.2&&z>-22&&z<-6.1&&p.y>19.4&&p.y<27.6;
  }
  M.tick=(dt,e)=>{
    env=e;real=e.player;
    if(!dt)return;
    if(B.done){if(M.state!=='parked'&&M.state!=='enter')parked();if(M.state==='enter'){M.t+=dt;enter(dt);if(M.state==='enter')solid()}return}
    M.grabCd=Math.max(0,M.grabCd-dt);
    for(const s of M.scrapes)s.age+=dt;
    while(M.scrapes.length&&M.scrapes[0].age>7)M.scrapes.shift();
    if(M.capFall)M.capFall.t+=dt;
    if(M.state==='idle'){
      const x=real.x-OX(),last=M.last;M.last={x,y:real.y,z:real.z-DZ};
      const crossed=last&&last.x>=S.trigger&&x<S.trigger,inside=x<S.trigger&&x>75;
      if(onDeck(real)&&(crossed||inside)&&w.tripped&&!w.cleared&&env.health()){
        arm();M.state='breach';M.t=0;st.active=true;
      }else{st.active=false;return}
    }
    M.t+=dt;
    if(M.state==='breach'){breach(dt);solid();return}
    if(M.state==='grab'){grab(dt);solid();return}
    if(M.state==='finale'){finale(dt);solid();return}
    if(M.state==='tear'){tear(dt);solid();return}
    if(M.state==='enter'){enter(dt);solid();return}
    // ---------- chasing: the verified demo logic ----------
    const planted=boss.planted;
    st.update(dt,penv);
    if(boss.planted!==planted&&boss.mode==='drag'){
      const a=arms[boss.planted%2];M.scrapes.push({x:boss.x+a.x,z:boss.pin,age:0});
      if(M.scrapes.length>14)M.scrapes.shift();
    }
    // The crawler cannot drag itself past an unbroken oil barrel.
    if(oil.phase==='ready'&&boss.z>oil.z-S.hold){boss.z=oil.z-S.hold;boss.pin=Math.min(boss.pin,boss.z+st.t.PULL)}
    if(boss.z>S.stop)boss.z=S.stop;
    const gap=P.z-boss.z;
    if(oil.phase==='ready'&&!M.barrelCue&&Math.hypot(P.x-oil.x,P.z-oil.z)<3.2){M.barrelCue=true;say('F · Spin to break the oil barrel',2.6)}
    const free=!B.lock&&onDeck(real)&&env.health()&&real.x-OX()<143.2;
    if(free&&M.grabCd<=0&&gap>S.grabGap&&gap<S.grabReach+8&&!['blind','stagger','swing','tele'].includes(boss.mode))startGrab();
    else if(oil.phase==='spent'&&boss.mode!=='blind'&&real.x-OX()>S.finaleAt&&boss.z>S.barrelX+6){M.state='finale';M.t=0;boss.zone=null}
  };
  M.state='idle';
  if(B.done)parked();
  return M;
};
