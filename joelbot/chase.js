// COMBAT-TEST 03 · Filter Works chase prototype (logic only). Classic script, global createChase.
// Testing Playground only and opt-in (Jump to ▸ Playground · Filter Works chase test). A long straight corridor, a large
// lumbering claw-arm robot that drags itself after you in jerky claw-planted bursts, and an exit. There is NO boss health,
// kill or campaign state. Lure a marked slam onto the coolant port. Spin the side drums to blind the crawler or gum up its joints.
// Caught uses the game's normal damage(); at zero health the game's own respawn restarts this test.
globalThis.createChase=function(pad){
  const C={COUNT:3,PULL:.55,REST:.45,VPULL:9,VREST:.6,START_GAP:16,SWING_GAP:7.2,TELE:.5,SWING:.5,CUT_IN:.12,CUT_OUT:.8,SWING_CD:2.8,
    CATCH:3.7,STAGGER:1.4,EXIT:7,BODY_R:3.0,RUBBER:.06};
  const topZ=pad.z-pad.d/2,botZ=pad.z+pad.d/2;
  const boss={x:pad.x,y:pad.h,z:topZ+6,mode:'idle',gait:0,pulling:false,swingT:0,side:1,zone:null,staggerT:0,cd:1.5,
    caughtAt:-99,generation:0,r:C.BODY_R,height:3.8,planted:0};
  const banner=()=>{try{return globalThis.document?.querySelector('#chase-banner')}catch{return null}};
  // v0.414: the campaign reuse (works-chase.js) passes a quiet pad and writes its own hints.
  const say=(t)=>{if(pad.quiet)return;const el=banner();if(!el)return;if(!t){el.hidden=true;return}el.hidden=false;el.textContent=t};
  // The fixed step owns the arm targets, including the fallback rig. All
  // joints are relative to the chassis except the pinned deck coordinate.
  const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  const mix=(a,b,u)=>a+(b-a)*u;
  const arms=[-1,1].map(side=>({side,x:side*3.45,y:1.76,z:2,pitch:0,yaw:0,open:.06,from:{}}));
  const cycle=C.PULL+C.REST,span=pad.w/2-1.28,reach=5.72,socket=1.62;
  const lead=()=>boss.planted%2?1:-1;
  const fields=['x','y','z','pitch','yaw','open'];
  const joints=[...fields,'ex','ey','ez'];
  function change(mode){
    boss.mode=mode;boss.age=0;boss.blend=true;
    for(const a of arms)for(const k of joints)a.from[k]=a[k];
  }
  function recover(){
    // Re-enter on the recovery beat, never snap straight to a pin.
    change('drag');
    boss.planted=Math.max(1,boss.planted); // possible contact during the first step
    boss.gait=(boss.planted-1)*cycle+C.PULL;
    boss.rear=.43;boss.pin=boss.z+.43;
  }
  function pose(){
    const b=boss,g=b.gait%cycle,count=st.state==='countdown',pull=b.mode==='drag',
      tele=b.mode==='tele',sweep=b.mode==='swing',t=b.swingT/C.SWING;
    const wake=count?Math.max(0,(st.stateT/C.COUNT-.61)/.39):1;
    const wind=tele?ease(b.swingT/C.TELE):sweep?1:0;
    const cross=sweep?ease((t-C.CUT_IN)/(C.CUT_OUT-C.CUT_IN)):0;
    const recovery=sweep?ease((t-C.CUT_OUT)/(1-C.CUT_OUT)):0;
    const load=pull?Math.sin(Math.PI*ease(g/C.PULL)):0;
    const attack=wind*(1-recovery);
    b.lean=.102*load+attack*(.21*Math.sin(Math.PI*cross)-.075);
    b.twist=-.058*lead()*load+b.side*attack*(.16-.39*cross);
    b.bank=.05*lead()*load+.055*b.side*attack*(1-2*cross);
    b.heave=-.115*load-.085*(1-wake)+.09*attack;
    for(const a of arms){
      const s=a.side,on=s===lead();
      let x=s*3.49,y=1.84,z=.43,pitch=0,yaw=s*1.16,open=.09;
      if(count){
        if(s>0){
          const lift=1-ease((wake-.62)/.38);
          z=mix(2.1,stride(),ease(wake/.85));y=socket+2.5*lift;
          pitch=-2.44*lift;yaw*=ease(wake/.83);open+=.14*lift;
        }
      }else if(pull){
        if(on){
          z=b.pin-b.z;
          // Do not creep with the chassis. Release only after the haul.
          const up=ease((g-C.PULL)/.27);
          y=socket+.44*up;pitch=-.34*up;
        }else{
          const u=ease(g/.93),arc=Math.sin(Math.PI*u);
          z=mix(b.rear,stride(),u);y=2.06+(1.76-.88*amber.bind)*arc-.44*ease((g-.72)/.28);
          pitch=-.34*(1-u)-(1.58-.77*amber.bind)*arc;open+=.16*arc*(1-amber.bind);
          yaw*=1-.88*arc;
        }
      }else if((tele||sweep)&&s===b.side){
        // Raised backswing, a flat cutting pass, then lift out past the
        // opposite shoulder. Keep the elbow forward of the breastplate.
        const drop=ease(((sweep?1+t:b.swingT/C.TELE)-.60)/.52);
        x=s*mix(3.06,halfSweep(b.zone.bind)*(1-2*cross),drop);
        y=4.37-3.59*drop+1.76*recovery;
        z=mix(2.92,sweepZ(1-2*cross,b.zone.bind),drop)+.23*recovery;
        pitch=mix(-2.58,-Math.PI/2,drop)-.55*recovery;
        yaw=0;open=.24-.18*drop;
      }else if(b.mode==='stagger'){z=1.6;y=2.4;pitch=-.48;open=.2}
      // Turn the raised hand broadside, then align the chisels along
      // the flank before they plant. Keep clearance inside the curbs.
      if(!sweep&&!tele)x=s*(3.49-.48*(1-Math.abs(Math.sin(yaw))));
      a.x=x;a.y=y;a.z=z;a.pitch=pitch;a.yaw=yaw;a.open=open;
      if(!count&&!sweep&&b.blend&&b.age<.27){
        const f=ease(b.age/.27);
        for(const k of fields)a[k]=mix(a.from[k],a[k],f);
        if(pull&&s*a.from.x<0){
          // Uncross the hand in front of the hull before folding it in.
          a.x=mix(a.from.x,x,ease(b.age/.18));
          a.z=mix(a.from.z,z,ease((b.age-.13)/.14));
          a.y+=.66*Math.sin(Math.PI*f);
        }
      }
      const cut=s===b.side?attack:0;
      a.ex=mix(s*3.69,(s*2.74+a.x)*.5+s*.22,cut);
      a.ey=mix((2.67+a.y)*.5+1.45-.75*ease((a.z-1)/4.6),2.18,cut*ease((a.z-3)/2));
      a.ez=mix((.52+a.z)*.5+Math.min(1.56,Math.max(0,1-a.z)),3.85-.71*(b.zone?.bind||0),cut);
    }
  }
  // The warning and the sweep use the same shallow bow across the deck.
  const arcZ=u=>5.52+.4*(1-u*u);
  function contact(p,a){
    const x=p.x-boss.x,y=p.y-pad.h,z=p.z-boss.z;
    // Vertical player capsule vs the telescoping forearm, knuckle and
    // two curved irons. Distance is evaluated at the current arm height.
    function link(ax,ay,az,bx,by,bz,r){
      const dx=bx-ax,dz=bz-az;
      const q=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      const h=dx||dz?mix(ay,by,q):Math.min(by,Math.max(ay,y+.3));
      const dy=Math.max(0,y+.3-h,h-y-1.22);
      return (x-ax-q*dx)**2+(z-az-q*dz)**2+dy*dy<(r+.34)**2;
    }
    if(link(a.ex,a.ey,a.ez,a.x,a.y,a.z,.38)||
       link(a.x,a.y-.3,a.z,a.x,a.y+.3,a.z,.45))return true;
    for(const k of [-1,1]){
      const mid=a.x+k*.68;
      if(link(a.x,a.y,a.z,mid,a.y,a.z+.83,.36)||
         link(mid,a.y,a.z+.83,a.x+k*.26,a.y,a.z+1.52,.31))return true;
    }
    return false;
  }
  // One use per drum per attempt. The clock belongs to the station, so delayed
  // art, pause, frame rate and camera changes cannot restart the spill.
  const drum=side=>({x:pad.x+3.26*side,z:topZ+6+C.START_GAP+1.02,phase:'ready',age:0,flight:0});
  const oil={...drum(1),wild:pad.works?1.26:2.56,whirl:pad.works?1.09:1.42,turns:pad.works?2:3,hit:-1};
  const amber={...drum(-1),duration:6.8,bind:0};
  const drums=[oil,amber];
  const stride=()=>reach-1.82*amber.bind;
  const halfSweep=bind=>span-1.51*bind;
  const sweepZ=(u,bind)=>arcZ(u)-1.72*bind;
  // A warning can tighten after an impact, but cannot widen under a
  // player as the coating wears off. Release on the next attack.
  function restrict(z){
    z.bind=Math.max(z.bind,amber.bind);
    z.width=2*(halfSweep(z.bind)+1.04);
    z.z0=z.end+4.45-.71*z.bind;
    z.z1=z.end+7.86-1.72*z.bind;
  }
  const flails=pad.works?[0,.64,oil.wild]:[0,.63,1.16,1.88,oil.wild],extensions=[.36,-.51,.59,-.2];
  function advanceDrum(d,dt,env){
    if(d.phase==='ready'){
      if(boss.z+2.12>d.z){d.phase='missed';d.age=0;return}
      // Keep a drum-sized footprint clear without touching the central
      // escape lane. Its floor contact disappears on the breaking tick.
      const p=env.player,dx=p.x-d.x,dz=p.z-d.z,dist=Math.hypot(dx,dz);
      if(dist<.86&&p.y>=pad.h-.05&&p.y<pad.h+1.37){
        p.x=d.x+.86*(dist?dx/dist:0);p.z=d.z+.86*(dist?dz/dist:-1);
      }
      return;
    }
    if(d.phase==='spent'||(d.phase==='missed'&&d.age>.8))return;
    d.age+=dt;
    if(d.phase==='missed')return;
    const t=d.age-d.flight;
    if(t<0)return;
    if(d===amber){
      if(d.phase==='flight'){d.phase='stuck';env.sound('splash')}
      d.bind=ease(t/.27)*ease((d.duration-t)/1.08);
      if(t>=d.duration){d.phase='spent';env.sound('rail')}
      return;
    }
    if(oil.phase==='flight'){
      oil.phase='wild';change('blind');boss.zone=null;boss.pulling=false;
      env.sound('splash');env.sound('crawlerOilRoar');
    }
    // Match the beginning of each existing cut arc. Compare both sides of
    // the crossing so a held pose or a fixed-step retry cannot replay a pass.
    if(oil.phase==='wild')for(let i=0;i<flails.length-1;i++){
      const cut=flails[i]+.26*(flails[i+1]-flails[i]);
      if(t>=cut&&t-dt<cut)env.sound('crawlerPanicSweep');
    }
    if(t>=oil.wild&&oil.phase==='wild'){
      oil.phase='whirl';env.sound('crawlerOilShake');
    }
    if(t>=oil.wild+oil.whirl){
      oil.phase='spent';recover();boss.cd=.95;env.sound('rail');
    }
  }
  function panicPose(){
    const b=boss,t=oil.age-oil.flight,turn=oil.phase==='whirl';
    const q=Math.max(0,(t-oil.wild)/oil.whirl),settle=1-ease((q-.64)/.36);
    let n=0;
    while(n<flails.length-2&&t>=flails[n+1])n++;
    const u=Math.min(1,(t-flails[n])/(flails[n+1]-flails[n]));
    const side=n%2? -1:1,cut=ease((u-.26)/.43);
    const reach=ease((u-.06)/.2)*(1-ease((u-.69)/.31));
    const blend=ease(t/.16);
    const spinUp=ease(q/.16);
    b.lean=blend*settle*mix(.083*Math.sin(13*t)-.047,-.095,spinUp);
    b.twist=blend*settle*mix(.12*Math.sin(10*t),-.08*Math.sin(14*q),spinUp);
    b.bank=blend*settle*.099*Math.sin(12*t);
    b.heave=blend*settle*(.05+.09*Math.sin(t*17));
    for(const a of arms){
      const s=a.side,lashing=s===side&&!turn;
      const f=lashing?reach:0,swipe=1-2*cut;
      // The idle hand recoils high at the shoulder. Alternate a long
      // sweep and a shorter scythe, never querying a static danger disc.
      const high=4.24+.55*Math.sin(t*13+s*1.4);
      const x=s*mix(2.99,halfSweep(amber.bind)*swipe,f);
      const z=mix(2.88+.62*Math.sin(t*9+s),sweepZ(swipe,amber.bind)+extensions[n],f);
      const y=mix(high,.8+.16*(n%2)+.10*Math.sin(Math.PI*cut),f);
      a.x=mix(a.from.x,mix(s*3.4,x,settle),blend);
      a.y=mix(a.from.y,mix(1.92,y,settle),blend);
      a.z=mix(a.from.z,mix(.77,z,settle),blend);
      a.pitch=mix(a.from.pitch,mix(-.26,mix(-2.55+.27*Math.sin(t*15+s),-Math.PI/2,f),settle),blend);
      a.yaw=mix(a.from.yaw,s*1.16*(1-settle),blend);
      a.open=mix(a.from.open,mix(.09,mix(.29,.06,f),settle),blend);
      const ext=blend*f;
      a.ex=mix(a.from.ex,mix(s*3.63,(s*2.74+a.x)*.5+s*.22,ext),blend);
      a.ey=mix(a.from.ey,mix(3.6+.5*settle*Math.cos(t*11+s),2.12,ext),blend);
      a.ez=mix(a.from.ez,mix(1.58,3.85-.71*amber.bind,ext),blend);
    }
    return !turn&&u>=.26&&u<=.69?n:-1;
  }
  // The last service bay reuses the existing corridor floor. Local attack
  // targets are captured once from the player's ground projection.
  const line=botZ-C.EXIT,stopZ=line-5.65;
  const end={noClimb:true,pipeX:pad.x+2.04,pipeZ:line+1.21,port:1.27,radius:1.48,stopZ,
    lock:1.26,cycle:2.65,duration:7.25};
  // v0.415: the campaign finale passes saveKey:null and owns its own save (never the demo namespace).
  const saveKey=pad.saveKey===undefined?'joelbot.lab.crawler.ice.1':pad.saveKey;
  function armTo(a,x,y,z,pitch,yaw,open,height){
    const s=a.side;
    Object.assign(a,{x,y,z,pitch,yaw,open,ex:mix(2.87*s,x,.43)+s*.62,
      ey:height,ez:.35+z*.44});
  }
  function slamPose(t){
    const b=boss,f=end,side=b.side;
    const raise=ease(t/.76),aim=ease((t-.38)/.69),fall=ease((t-1.02)/.24);
    const up=ease((t-1.51)/.42),back=ease((t-1.83)/.65);
    const high=raise-fall+.48*up*(1-back),load=fall-up;
    b.lean=-.136*high+.235*load;b.twist=side*(-.13*high+.18*load);
    b.bank=side*(.105*high-.14*load);b.heave=.12*high-.26*load;
    for(const a of arms){
      const s=a.side;
      if(s!==side){
        armTo(a,s*3.47,1.76-.14*load,1.65+.64*raise*(1-back),0,s*1.23,.12,3.58-.61*load);
        continue;
      }
      const reach=aim*(1-back),x=f.x-b.x;
      armTo(a,mix(s*3.47,x,reach),1.76+4.41*high-.17*load,
        mix(1.65,f.z-b.z,reach)+1.12*Math.sin(Math.PI*aim),
        -.77*high,mix(s*1.23,.24*x,reach),.12+.19*high-.11*load,3.58+2.27*high-1.16*load);
    }
  }
  function icePose(t){
    // Pull free of the burst. The other arm winds up, then seizes
    // progressively in three short ratchets just before the visor.
    const lift=ease((t-.1)/.56),retreat=ease((t-.56)/.83);
    const raise=ease((t-2.03)/1.32),aim=ease((t-3)/1.18);
    const drop=.48*ease((t-3.73)/.36)+.31*ease((t-4.2)/.23)+
      .17*ease((t-4.6)/.19)+.04*ease((t-4.93)/.16);
    const recoil=ease((t-5.09)/.26),high=raise-drop;
    boss.lean=.235*(1-lift)-.18*raise+.32*drop;
    boss.heave=-.26*(1-lift)+.19*high-.11*drop;
    boss.twist=.18*(1-retreat)+.14*raise-.26*drop;
    boss.bank=-.14*(1-lift)-.1*high;
    const right=arms[1],left=arms[0];
    armTo(right,mix(end.x-pad.x,3.47,retreat),1.59+.17*lift+1.72*(lift-retreat)+1.69*retreat,
      mix(end.z-stopZ,1.65,retreat),-.58*(lift-retreat),mix(.24*(end.x-pad.x),1.23,retreat),
      .01+.11*lift,2.42+2.16*retreat+1.4*(lift-retreat));
    armTo(left,mix(-3.47,-.31,aim),1.62+.14*lift+4.86*raise-3.813*drop+.37*recoil,
      2.29-.64*lift+1.72*raise+3.52*aim+.154*drop-.4*recoil,-1.01*high,
      -1.23*(1-aim),.12+.22*raise-.32*drop,2.97+.61*lift+2.76*raise-2.96*drop);
  }
  function burst(p,env){
    const f=end;
    st.state='freeze';st.stateT=0;boss.mode='ice';f.time=0;
    f.start={x:p.x,y:p.y,z:p.z,face:p.face};say('');env.sound('burst');
  }
  function finale(dt,env){
    const f=end,p=env.player,t=f.time+=dt,start=f.start;
    const step=ease(t/1.15),dx=pad.x-.65-start.x,dz=stopZ+7.65-start.z;
    const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const heading=Math.hypot(dx,dz)<.22?Math.PI:Math.atan2(dx,dz);
    const velocity=(step-ease((t-dt)/1.15))/dt;
    p.x=mix(start.x,pad.x-.65,step);p.z=mix(start.z,stopZ+7.65,step);
    p.face=start.face+turn(start.face,heading)*ease(t/.32)+turn(heading,Math.PI)*ease((t-.73)/.48);
    p.y=mix(start.y,pad.h,ease(t/.53));
    p.vx=dx*velocity;p.vz=dz*velocity;p.vy=0;
    if(pad.works){
      // The open arena lets Joelbot finish a dodge beside or behind the hull. Walk him around it, never through.
      if(start.round===undefined){
        const ax=start.x-pad.x,az=start.z-stopZ,q=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz||1)));
        start.round=Math.hypot(ax+dx*q,az+dz*q)<4.1;
        start.angle=Math.atan2(ax,az);start.range=Math.max(3.4,Math.hypot(ax,az));
      }
      if(start.round){
        const goal=Math.atan2(-.65,7.65),range=Math.hypot(.65,7.65),sweep=turn(start.angle,goal);
        const at=u=>{const a=start.angle+sweep*u,r=mix(start.range,range,u)+1.1*Math.sin(Math.PI*u);return [pad.x+r*Math.sin(a),stopZ+r*Math.cos(a)]};
        const lo=Math.max(0,step-.02),hi=Math.min(1,step+.02),[x0,z0]=at(lo),[x1,z1]=at(hi);
        [p.x,p.z]=at(step);
        p.vx=(x1-x0)/(hi-lo)*velocity;p.vz=(z1-z0)/(hi-lo)*velocity;
        const face=start.face+turn(start.face,Math.atan2(x1-x0,z1-z0))*ease(t/.2);
        p.face=face+turn(face,Math.PI)*ease((t-.8)/.4);
      }
    }
    icePose(t);
    // Follow the visual ice front, overhead lift, and existing seizure rhythm.
    for(const grow of [.52,2.14,2.76])if(t>=grow&&t-dt<grow)env.sound('crawlerFrostGrow');
    for(const hit of [3.96,4.34,4.69])if(t>=hit&&t-dt<hit)env.sound('crawlerIceRatchet');
    if(t>=5.09&&t-dt<5.09)env.sound('iceTap');
    if(t>=5.58&&t-dt<5.58)env.sound('crawlerIceSettle');
    if(t>=f.duration){
      st.state='frozen';st.stateT=0;boss.mode='frozen';
      if(saveKey)try{localStorage.setItem(saveKey,'1')}catch{}
    }
  }
  function bay(dt,env){
    const b=boss,f=end,p=env.player;
    if(st.state==='frozen'){
      if(st.stateT-dt<=0)say('FROZEN · Reset to replay');else if(st.stateT>=3&&st.stateT-dt<3)say('');
      return;
    }
    if(st.state==='closing'){
      // Continue the actual planted haul to the end stop, including after
      // a boosted run leaves the crawler several strokes behind.
      if(st.stateT===0)say('Lure the claw onto the blue coolant pipe · dodge the ring');
      if(b.z<stopZ){
        b.age+=dt;
        b.z=Math.min(stopZ,b.z+haul(dt,env,Math.min(2,1.12+(stopZ-b.z)*.08)));
        pose();return;
      }
      change('brace');b.pulling=false;
      st.state='slam';st.stateT=0;f.time=-.64;f.mark=f.struck=f.bait=false;
    }
    const t=f.time+=dt;
    if(t<0){
      slamPose(0);
      for(const a of arms)for(const key of joints)a[key]=mix(a.from[key],a[key],ease((t+.64)/.44));
      return;
    }
    if(t>.48&&t-dt<=.48)say('');
    if(!f.mark){
      f.x=p.x;f.z=p.z;f.mark=true;f.struck=false;
      f.bait=Math.hypot(f.x-f.pipeX,f.z-f.pipeZ)<=f.port;
      b.side=f.x===pad.x?-b.side:Math.sign(f.x-pad.x);b.mode='aim';
      env.sound('rail');say(f.bait?'Locked on coolant · move!':'SLAM · dodge the ring');
    }
    slamPose(t);
    if(!f.struck&&t>=f.lock){
      f.struck=true;b.mode='impact';env.sound('impact');
      if(f.bait){burst(p,env);return}
      if(Math.hypot(p.x-f.x,p.z-f.z)<f.radius&&p.y<pad.h+1.04&&(!pad.works||p.y>=pad.h-.25))env.damage(f.x,f.z);
      say('Stand on the blue pipe until the ring locks');
    }
    if(t>1.51)b.mode='recover';
    if(t>=f.cycle){f.time=0;f.mark=false}
  }
  function haul(motion,env,pace){
    // Ease tension on and off without adding distance to the stroke.
    const before=boss.gait;boss.gait+=motion;
    const g=boss.gait%cycle;
    boss.pulling=g<C.PULL;
    if(boss.pulling&&boss.planted<=Math.floor(boss.gait/cycle)){
      if(boss.planted)boss.rear=boss.pin-boss.z;
      boss.pin=boss.z+stride();boss.planted++;env.sound('crawlerPlant');
    }
    // Separation between penetrating plate and the loaded pull, not a second hit.
    const rip=boss.gait-g+.09;
    if(boss.pulling&&before<rip&&boss.gait>=rip)env.sound('crawlerDrag');
    const u=boss.gait-(boss.planted-1)*cycle;
    return pace*(1-.33*amber.bind)*(C.VPULL*C.PULL*(ease(u/C.PULL)-ease((u-motion)/C.PULL))
      +C.VREST*Math.max(0,Math.min(motion,u-C.PULL)));
  }
  const st={end,boss,oil,amber,arms,arcZ,span,pad,t:C,active:false,state:'off',stateT:0,topZ,botZ,exitZ:botZ-C.EXIT,startZ:topZ+6+C.START_GAP,
    spin(p,env){
      if(!this.active||(this.state!=='chasing'&&this.state!=='countdown')||!env.health())return;
      for(const d of drums){
        if(d.phase!=='ready'||Math.abs(p.y-pad.h)>(d.tall||1.16)||Math.hypot(p.x-d.x,p.z-d.z)>(d.strike||1.93))continue;
        d.phase='flight';d.age=0;
        d.flight=Math.min(.83,.36+Math.abs(d.z-boss.z)*.019);
        env.sound('pop');return;
      }
    },
    start(){
      this.active=true;this.reset();
      try{
        if(localStorage.getItem(saveKey)==='1'){
          this.state='frozen';boss.mode='frozen';boss.z=stopZ;
          oil.phase=amber.phase='spent';oil.age=amber.age=10;
          Object.assign(end,{time:end.duration,x:end.pipeX,z:end.pipeZ});
          icePose(end.time);
        }
      }catch{}
    },
    replay(){if(saveKey)try{localStorage.setItem(saveKey,'0')}catch{}},
    // The campaign arena aims and swings its own claw; this breaks the port on that claw's contact.
    rupture(p,env){this.active=true;burst(p,env)},
    // v0.415 campaign: restore the finished frozen pose without any storage.
    freezeNow(){
      this.active=true;this.state='frozen';boss.mode='frozen';boss.z=stopZ;boss.x=pad.x;
      oil.phase=amber.phase='spent';oil.age=amber.age=10;
      Object.assign(end,{time:end.duration,x:end.pipeX,z:end.pipeZ});icePose(end.duration);
    },
    frozenTop(x,z){
      if(this.state!=='frozen')return 0;
      const u=Math.abs(x-pad.x),v=z-stopZ;
      if(u>2.88||v>2.69||v<-2.46)return 0;
      if(u<1.25&&v>.16&&v<2.35)return pad.h+4.37;
      return pad.h+3.06;
    },
    contain(p){
      if(!this.active||p.z<line-3.4||p.z>botZ+.5||Math.abs(p.x-pad.x)>pad.w/2+.4)return;
      const side=pad.w/2-.53;
      if(Math.abs(p.x-pad.x)>side){p.x=pad.x+Math.sign(p.x-pad.x)*side;p.vx=0}
      if(p.z>botZ-.62){p.z=botZ-.62;p.vz=0}
      if((this.state==='closing'||this.state==='slam')&&p.z<stopZ+3.7){
        p.z=stopZ+3.7;p.vz=0;
      }
    },
    stop(){this.active=false;this.state='off';say('')},
    reset(){
      for(const d of drums)Object.assign(d,{phase:'ready',age:0,flight:0});
      Object.assign(end,{time:0,mark:false,struck:false,bait:false,start:null});
      oil.hit=-1;amber.bind=0;
      Object.assign(boss,{x:pad.x,y:pad.h,z:topZ+6,mode:'idle',gait:0,pulling:false,swingT:0,zone:null,staggerT:0,cd:1.5,caughtAt:-99,
        age:0,blend:false,side:1,rear:.43,pin:0,struck:false,generation:boss.generation+1,planted:0});
      this.state='countdown';this.stateT=0;this.msg='';pose();
    },
    onPad(p){return Math.abs(p.x-pad.x)<pad.w/2+.4&&p.z>topZ-.4&&p.z<botZ+.4},
    gap(p){return p.z-boss.z},
    update(dt,env){
      if(!this.active||!dt)return;
      const p=env.player;this.stateT+=dt;
      if(this.state==='freeze'){finale(dt,env);return}
      for(const d of drums)advanceDrum(d,dt,env);
      if(this.state==='countdown'){
        say(oil.phase==='ready'&&amber.phase==='ready'?'GET READY '+Math.max(1,Math.ceil(C.COUNT-this.stateT))+' · it wakes up behind you · hold S to run toward the camera':'');
        if(boss.mode==='blind')panicPose();else pose();
        if(this.stateT>=C.COUNT){this.state='chasing';this.stateT=0;if(boss.mode!=='blind')boss.mode='drag';env.sound('rail')}
        return;
      }
      if(this.state!=='chasing'){bay(dt,env);return}
      // Chasing.
      boss.cd=Math.max(0,boss.cd-dt);
      const gap=this.gap(p);
      if((p.z>this.exitZ||boss.z>=stopZ)&&gap>0&&this.onPad(p)){
        this.state='closing';this.stateT=0;boss.zone=null;
        if(boss.mode!=='drag')recover();
        this.contain(p);bay(dt,env);return;
      }
      // Keep the sightline to the lens free once the drum bursts.
      const incoming=oil.phase==='flight'&&(boss.mode!=='tele'||oil.flight-oil.age<C.TELE-boss.swingT);
      if(boss.mode==='blind'||incoming)say('');
      else if(boss.mode==='tele')say('CLAW SWING! jump it or keep running');
      else if(amber.phase==='ready'&&Math.hypot(p.x-amber.x,p.z-amber.z)<2.8)say('Spin to break the amber drum · gum up the claws!');
      else if(amber.phase==='flight'||amber.phase==='stuck')say('');
      else if(oil.phase==='ready'&&Math.hypot(p.x-oil.x,p.z-oil.z)<2.8)say('Spin to break the oil drum · then run!');
      else say('RUN! hold S (toward the camera) · Shift sprints · jump the claw swing');
      // Only the crawler's haul and normal arm clock slow down.
      // Countdown, cooldown, protection and both spill timers stay real-time.
      const motion=dt*(1-.39*amber.bind);
      if(boss.zone)restrict(boss.zone);
      boss.age+=boss.mode==='drag'?motion:dt;
      const pace=Math.max(.8,Math.min(2,1+(gap-14)*C.RUBBER));
      let travel=0;
      if(boss.mode==='blind'){
        const n=panicPose();
        if(n>=0&&oil.hit!==n){
          const a=arms[n%2?0:1];
          if(env.health()&&contact(p,a)){
            oil.hit=n;env.damage(boss.x+a.x,boss.z+a.z);
          }
        }
      }else if(boss.mode==='tele'){
        travel=1.3*motion;boss.swingT+=motion;
        if(boss.swingT>=C.TELE){change('swing');boss.swingT=0;env.sound('crawlerSweep')}
      }else if(boss.mode==='swing'){
        boss.swingT+=motion;
        if(boss.swingT>=C.SWING){
          recover();boss.zone=null;boss.cd=C.SWING_CD;
        }
      }else if(boss.mode==='stagger'){
        boss.staggerT-=dt;
        if(boss.staggerT<=0)recover();
      }else if(boss.cd<=0&&gap<C.SWING_GAP&&gap>1&&this.onPad(p)){
        change('tele');boss.pulling=false;boss.swingT=0;boss.side=p.x>=pad.x?1:-1;
        const end=boss.z+1.3*C.TELE;
        boss.zone={end,bind:0};restrict(boss.zone);
        boss.struck=false;
      }else{
        // Shorten the interval between plants instead of stretching each pull.
        const pursuit=pad.works?1+1.18*ease((gap-9)/13):1;
        travel=haul(motion*pursuit,env,pad.works?Math.min(1.1,pace):pace);
      }
      boss.z=Math.min(stopZ,boss.z+travel);
      if(boss.mode!=='blind')pose();
      if(boss.mode==='swing'&&!boss.struck&&boss.swingT>=C.CUT_IN*C.SWING&&boss.swingT<=C.CUT_OUT*C.SWING){
        const a=arms[boss.side===1?1:0];
        if(env.health()&&contact(p,a)){
          boss.struck=true;env.damage(boss.x+a.x,boss.z+a.z);env.sound('hurt');
        }
      }
      // Solid body (circle) so you cannot run through it; caught when it reaches you.
      const dx=p.x-boss.x,dz=p.z-boss.z,d=Math.hypot(dx,dz);
      if(d<boss.r+.35&&p.y<pad.h+boss.height){const k=(boss.r+.35)/Math.max(.001,d);p.x=boss.x+dx*k;p.z=boss.z+dz*k}
      if(gap>0&&gap<C.CATCH&&boss.mode!=='blind'&&boss.mode!=='stagger'&&boss.mode!=='swing'&&p.y<pad.h+boss.height){
        change('stagger');boss.pulling=false;boss.staggerT=C.STAGGER;boss.zone=null;boss.caughtAt=env.time;
        if(env.health())env.damage(boss.x,boss.z);
        p.vz=Math.max(p.vz,7);env.sound('hurt');
      }
    }
  };
  return st;
};
