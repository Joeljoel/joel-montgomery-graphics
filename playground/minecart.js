// Classic script, like the other park controllers. Distances are metres along
// the plan centreline. Positive lateral offsets are always rider's right.
(()=>{
  'use strict';
  const {abs,min,max,sin,cos,atan2,hypot}=Math;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const station=3132,end=station+globalThis.CanyonCrash.stationBack,approach=3068,paint=50,grace=4,hop=.72,load=.1;
  // Horizontal bearings and the vertical survey are independent. Long
  // sightlines over broken rails, reversing curves under the timber.
  const bends=[
    [0,0],[70,-.38],[154,.24],[222,.27],[320,-.66],[361,-.66],
    [462,.72],[538,.36],[580,.36],[666,-.51],[740,-.88],
    // Out and back around the sump. Bearings close the old 740–942
    // displacement under the one-metre midpoint integration below.
    [820,-1.915870081862],[886,-1.435870081862],[942,-1.965870081862],
    [1010,-1.365870081862],[1110,-1.965870081862],[1180,-.915870081862],
    [1250,.645054758289],[1320,1.73],[1370,1.3],[1450,2.04],
    [1520,1.53],[1600,1.1],[1660,.2],[1710,-.44],[1806,-.12],[1892,.86],[1964,.49],
    [2116,-.97],[2182,-.83],[2268,-.33],[2378,.58],[2504,.32],
    [2578,-.18],[2668,-1.22],[2728,-.85],[2758,-.85],[2840,.43],
    [2932,.84],[3018,0],[end,0]
  ];
  // Chainage, rise/run, drive setpoint (m/s along the graded centreline).
  const survey=[
    [0,0,29],[52,-.26,30],[124,.16,32],[168,-.14,32],[204,-.14,33],
    [276,-.32,34],[310,.17,33],[340,.57,30],[359,.44,26],[379,-.18,34],
    [409,-.89,40],[446,-.76,39],[493,.39,34],[514,.23,32],[540,-.15,34],
    [580,-.15,36],[642,-.56,37],[696,.08,33],[736,.52,31],[762,.06,32],
    [800,.06,34],[838,-.57,38],[878,-.44,38],[926,.62,32],[950,.37,27],
    // Zero net rise over the extra 768 m. Nearly level takeoffs and
    // landings either side of the sump, lift hill and final plunge.
    [980,-.18,34],[1030,-.18,36],[1066,-.12,36],[1106,-.12,36],
    [1140,-.58,40],[1174,-.33,38],[1216,.72,32],[1250,.62,29],
    [1280,.04,34],[1360,.04,36],[1396,.590625,30],[1424,.38,32],
    [1468,-.36,39],[1518,-.12,36],[1556,-.12,37],[1596,.16,33],
    [1650,.16,34],[1688,-.8,41],[1718,.37,27],
    [1774,-.48,37],[1830,-.26,36],[1878,-.17,35],[1930,-.13,34],[1980,.08,34],
    [2038,.56,32],[2070,.46,28],[2112,-.06,35],[2145,-.78,39],
    [2179,-.52,36],[2228,-.22,36],[2274,-.17,37],[2316,.28,34],
    [2349,.32,34],[2382,.62,31],[2404,.34,28],[2433,-.42,37],
    [2465,-.56,37],[2510,-.49,37],[2545,.21,34],[2576,.45,30],
    [2612,-.23,37],[2644,-.84,40],[2678,-.66,39],[2712,-.13,38],
    [2748,-.13,38],[2780,.48,32],[2808,.27,31],[2844,-.82,41],
    [2880,-.74,40],[2926,-.36,39],[2970,.33,36],[3000,.14,36],
    [3020,-.21,39],[3056,-.21,39],
    // Run out the last descent before the bay. Symmetric easing on
    // each interval preserves the original 44*.18 + 25*.075 m drop.
    [3076,-(9.795-10*.21)/22,38],[3100,0,38],[3125,0,32],[end,0,0]
  ];
  function span(table,s){
    let i=1;
    while(i<table.length-1&&s>table[i][0])i++;
    return i;
  }
  function gauge(s){
    const i=span(survey,s),a=survey[i-1],b=survey[i],k=ease((s-a[0])/(b[0]-a[0]));
    const j=span(bends,s),c=bends[j-1],d=bends[j],ds=d[0]-c[0],t=clamp((s-c[0])/ds);
    const curvature=(d[1]-c[1])*6*t*(1-t)/ds;
    return {heading:mix(c[1],d[1],ease(t)),bank:-17*curvature,
      grade:mix(a[1],b[1],k),drive:mix(a[2],b[2],k)};
  }
  // Cyan side track = a real transfer. Rejoin tangent to the through line.
  const turnouts=[
    {at:276,side:1,join:332,kind:'gap'},
    {at:634,side:-1,join:688,kind:'gap'},
    {at:1804,side:1,join:1860,kind:'gap'},
    {at:1932,side:-1,join:2118,kind:'fork'},
    {at:2820,side:-1,join:2876,kind:'gap'},
    {at:2948,side:1,join:3002,kind:'gap'}
  ];
  // Both abutments fall on even metres so no stringer bridges the void.
  const breaks=[[182,190],[550,560],[774,784],
    [1084,1092],[1296,1306],[1340,1348],[1534,1544],[1628,1636],
    [2738,2748],[3032,3044]]
    .map(([at,resume])=>({at,resume}));
  const controlsEnd=breaks[breaks.length-1].at+2;
  const booms=[
    [66,-1],[126,1],[414,-1],[472,1],[850,-1],[916,1],
    [994,-1],[1022,1],[1050,-1],[1186,1],
    [1442,-1],[1472,1],[1502,-1],[1568,1],[1596,-1],
    [1980,1,'low'],[2048,-1,'low'],[2300,-1],[2410,-1],[2612,1],[2666,-1]
  ].map(([at,side,path='both'])=>({at,side,path}));
  // Full-width timbers at head height. Each has a clear second of plain
  // track on both sides: no jump, switch, boarder or lean set shares it.
  const beams=[510,955,1242,1708,1874,2702,2888].map(at=>({at}));
  // Condemned roads closed by a rail buffer just short of the torn end.
  const buffers=[634,2948].map(at=>at-1.2);
  // Radians of cart roll at full stick, the least roll that clears a lean
  // set, the crouch that clears a beam, and the outer shoulder of the rail
  // head where a tipped wheel actually bears.
  // Past this level the raised rim itself is above the underside of a beam.
  const tilt=.42,clears=.3,low=.72,level=.15,contact=.68,riderLean=.3;
  const heel=x=>Math.sign(x)*tilt*(1-(1-min(1,abs(x)))**2.9);
  const convoy={from:2160,to:2520,side:-1,panIn:2192,panOut:2546,clear:2584};
  const boarders=[
    [346,1,1.68],[698,-1,1.54],[1150,-1,1.45],[1998,1,1.5,'high'],
    [2136,1,1.4],[2268,-1,1.6,'both',0],[2360,-1,1.25,'both',1],
    [2448,-1,1.16,'both',2],[2534,-1,1.14,'both',3]
  ].map(([at,side,hold,path='both',seat])=>({at,side,hold,path,seat}));
  const tunnels=[[0,88],[372,504],[724,1716],[2584,2700]];
  // Checkpoints always stand on continuous main rail with a clear run-up.
  const refuges=[0,138,210,358,486,566,710,800,928,978,1056,1108,1252,1310,1362,1506,1550,1600,1716,
    1868,2148,2368,2564,2680,2750,2882,3004];
  function refuge(e){
    for(let i=refuges.length-1;i>0;i--)if(refuges[i]<=e.at-28)return refuges[i];
    return 0;
  }
  function aperture(s){
    let k=1;
    for(const [a,b] of tunnels)k=min(k,ease(max(a-s,s-b,0)/20));
    return k;
  }
  function turnout(s){return turnouts.find(e=>s>=e.at-64&&s<e.join)}
  function offset(e,s){
    if(!e)return [0,0];
    const merge=ease((e.join-s)/43);
    const high=e.kind==='fork'?ease((s-e.at-6)/63)*ease((e.join-s)/78):0;
    return [e.side*(3.9*merge+8*high),7*high];
  }
  function rails(s){
    if(breaks.some(e=>s>=e.at&&s<e.resume))return [];
    const e=turnout(s);
    if(!e)return [0];
    return e.kind==='gap'&&s>=e.at?[1]:[0,1];
  }
  // The long truck rounds three remnants of the dividing wall. Leave
  // straight, parallel windows for each leap, even with the rear axle still
  // on the curve. The last spur slews outwards over the open winze.
  const loops=[[2265,2335,6.2],[2361,2424,5.4],[2447,2505,5.1]];
  function siding(s){
    const climb=1-ease((s-convoy.from)/72);
    let out=13*climb;
    for(const [a,b,width] of loops)if(s>a&&s<b){
      out+=width*sin(Math.PI*(s-a)/(b-a))**2;
      break;
    }
    out+=.0065*max(0,s-2510)**2;
    return [convoy.side*(3.45+out),-18*climb];
  }
  function pursuit(s){
    if(s<2188||s>=2548)return;
    return s-21+23*ease((s-2188)/46)+.84*sin((s-2234)*.046);
  }
  // +X across the wagon points north. Integrate west from the actual
  // wheel contact, including the grade, with no separate mine origin.
  function alignment(cart){
    const points=[{x:cart.x,y:cart.y+.145,z:cart.z}];
    for(let i=0;i<end;i++){
      const g=gauge(i+.5),a=points[i];
      points.push({x:a.x-cos(g.heading),y:a.y+g.grade,z:a.z-sin(g.heading)});
    }
    function point(s,u=0,h=0){
      const i=clamp(Math.floor(s),0,end-1),a=points[i],b=points[i+1],{heading}=gauge(s);
      return {x:mix(a.x,b.x,s-i)+u*sin(heading),y:mix(a.y,b.y,s-i)+h,z:mix(a.z,b.z,s-i)-u*cos(heading)};
    }
    function track(s,lane=0,u=0,h=0){
      if(lane===2){const [x,y]=siding(s);return point(s,x+u,y+h)}
      const [x,y]=offset(turnout(s),s);
      return point(s,x*lane+u,y*lane+h);
    }
    function frame(s,lane=0){
      const e=turnout(s),k=e?lane:0;
      function sample(t){
        if(lane===2)return track(t,2);
        const [x,y]=offset(e,t);
        return point(t,x*k,y*k);
      }
      const a=sample(s-.6),b=sample(s+.6);
      return {...sample(s),bank:gauge(s).bank,yaw:atan2(a.x-b.x,a.z-b.z),
        pitch:atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))};
    }
    // Sweep ties and rail heads in the same YXZ frame as the wheelsets.
    function bed(s,lane){
      const f=frame(s,lane),cy=cos(f.yaw),sy=sin(f.yaw),cb=cos(f.bank),sb=sin(f.bank);
      return (x,y)=>{
        const u=x*cb-y*sb,v=x*sb+y*cb,w=v*sin(f.pitch);
        return {x:f.x+cy*u+sy*w,y:f.y+v*cos(f.pitch),z:f.z-sy*u+cy*w};
      };
    }
    return {point,track,frame,bed,siding};
  }
  const eligible=(e,r)=>e.path==='both'||(e.path==='high')===!!r.lane;
  function start(s=0){
    // Faults carry neither buffered jumps nor accumulated sway forward.
    return {s,phase:'run',elapsed:0,speed:s?18:0,age:0,lean:0,velocity:0,lane:rails(s)[0]??0,
      held:0,steer:0,saveRock:null,tip:0,tipV:0,duck:0,duckHold:0,dip:false,ducks:0,hitKind:null,brace:0,dodged:0,spans:0,
      target:0,air:0,lift:0,land:0,buffer:0,bump:0,enemy:null,next:boarders.findIndex(e=>e.at>=s),
      faults:0,cleared:0,transfers:0,misses:0,high:false};
  }
  // Integrate along the slope, then convert back to plan metres. Traction
  // pulls through the climbs. The governor only clips the deepest plunges.
  function coast(r,dt){
    const {grade,drive}=gauge(r.s),length=hypot(1,grade);
    const accel=clamp(.94*(drive-r.speed)-23*grade/length,-16,
      r.s<30 ? 20*ease(r.age/.28) : 20);
    const brake=Math.sqrt(22*(end-r.s));
    r.speed=min(brake,clamp(r.speed+dt*accel,17*ease(r.s<30?r.age/1.4:r.age),47));
    r.s=min(end,r.s+dt*r.speed/length);
    if(r.s===end)r.speed=0;
  }
  const flight=.45,ledge=5;
  function raider(r,dt,spinning){
    const a=boarders[r.next];
    if(a&&r.s>=a.at-46&&!r.enemy){
      r.next++;
      if(eligible(a,r))r.enemy={event:a,air:0,held:0,out:0};
    }
    const m=r.enemy;
    if(!m)return;
    if(m.out){
      m.out+=dt;
      if(m.out>.48)r.enemy=null;
      return;
    }
    if(!m.air){
      if(m.event.at-r.s>flight*r.speed/hypot(1,gauge(r.s).grade))return;
      // Freeze both ends, including the moving wagon at push-off.
      m.launch=m.event.seat==null?m.event.at-ledge:pursuit(r.s);
      const ahead={s:r.s,speed:r.speed,age:r.age};
      for(let i=1;i<Math.ceil(flight/dt-1e-8);i++)coast(ahead,dt);
      m.landing=ahead.s;
    }
    if(m.air<flight){
      m.air=min(flight,m.air+dt);
      if(flight-m.air<1e-8)m.air=flight;
      if(m.air===flight&&r.lift>.42){
        m.out=dt;m.evaded=true;r.dodged++;
        return;
      }
    }else m.held+=dt;
    if(spinning&&m.air>=flight-.055){m.out=dt;m.spun=true;r.cleared++}
    else if(m.held>=m.event.hold){
      m.out=dt;
      // A late yank can shake off a striking passenger too. Never queue
      // deferred damage for the first grounded tick.
      if(r.air||r.brace){m.evaded=true;r.dodged++;return}
      return m.event.side;
    }
  }
  function fault(r,reason,retry){
    r.phase='fault';r.age=0;r.reason=reason;r.faults++;
    r.retry=retry;
  }
  // Absolute hold time drives the beats. The stick clock is independent
  // of the recovery, including a reversal on the very next tick.
  function balance(r,dt,axis){
    const dir=abs(axis)>=.39?Math.sign(axis):0;
    if(dir!==r.steer&&r.held>1.06){const k=rock(r);r.saveRock={...k,roll:k.heave,time:0}}
    if(r.saveRock&&(r.saveRock.time+=dt)>=.35)r.saveRock=null;
    r.held=dir?(dir===r.steer?r.held:0)+dt:0;
    r.steer=dir;
    return r.held>=2.86;
  }
  function rock(r){
    // The banked cart is its own sprung state. A save or a wobble only adds
    // the excess heave past that balance point.
    if(r.phase==='knockout'){
      const pose={...r.launch.motion},weight=1-ease(r.age/.48);
      for(const key in pose)pose[key]*=weight;
      return pose;
    }
    const normal=-r.tip,a=r.saveRock;
    if(a){
      const t=a.time,hit=clamp(t/.155)**3;
      const rebound=ease((t-.155)/.055)*(1-ease((t-.21)/.14));
      const follow=1-ease((t-.055)/.18);
      const heave=a.roll*(1-hit-.19*rebound);
      return {roll:heave+normal,heave,
        look:a.look*follow,counter:a.counter*follow,slip:a.slip*(1-ease(t/.15)),
        bank:a.bank*(1-ease(t/.31)),slam:abs(a.roll)*2.92*ease((t-.12)/.065)*(1-ease((t-.185)/.165))};
    }
    const t=max(0,r.held-1.06),v=r.steer;
    const start=ease(t/.065),load=ease((t-.46)/.29),hang=ease((t-1.19)/.19);
    // Three short rattles, a false save, a hard second heave and a
    // suspended beat before the last lurch. Keep high frequencies off the lens.
    const chatter=.034*sin(43*t)*start*(1-load);
    const lift=.079*start+.289*load-.205*ease((t-.78)/.19)+.16*ease((t-.97)/.12)
      +.158*hang-.058*ease((t-1.4)/.19)+.115*ease((t-1.66)/.18);
    const heave=-.6*v*(lift+chatter);
    return {roll:normal+heave,heave,look:v*ease(t/.085)*(1-ease((t-.31)/.25)),
      counter:v*(.82*ease((t-.39)/.22)-.54*ease((t-.81)/.24)+.72*hang),
      slip:v*ease((t-1.26)/.105),bank:v*(.019*load+.021*hang),slam:0};
  }
  // Tension builds on the rails. The shoulders then lead the wheels by
  // two ticks. Catch the load on bent knees, rebound once and be still.
  function effort(r){
    const t=r.brace?load-r.brace:r.air?load+hop-r.air:2;
    const h=.22-r.land;
    return {
      duck:ease(r.duck),
      coil:ease(t/.078)*(1-ease((t-.086)/.074)),
      yank:ease((t-.082)/.085)*(1-ease((t-.19)/.24)),
      tuck:ease((t-.19)/.18)*(1-ease((t-.52)/.3)),
      catch:ease(h/.057)*(1-ease((h-.057)/.105)),
      rebound:ease((h-.09)/.065)*(1-ease((h-.155)/.065))
    };
  }
  // Weight thrown at the high side lifts two wheels in under a tenth of a
  // second, rocks slightly past the balance point and settles. Crouching
  // pulls the load back between the rails.
  function heave(r,dt,axis){
    const want=heel(axis)*(1-.94*r.duck)*(r.air?.6:1);
    r.tipV+=dt*(484*(want-r.tip)-26*r.tipV);
    r.tip+=dt*r.tipV;
  }
  // Jump, then spin, then crouch. A tap still completes one readable duck.
  function crouch(r,dt,held){
    const busy=r.air||r.brace;
    if(busy)r.duckHold=0;
    else if(held)r.duckHold=.3;
    else r.duckHold=max(0,r.duckHold-dt);
    r.duck=clamp(r.duck+(r.duckHold?dt/.11:-dt/(busy?.09:.19)));
  }
  function advance(r,dt,axis,jump,spinning,duck=false){
    r.elapsed+=dt;r.age+=dt;
    duck=duck||r.dip;r.dip=false;
    if(r.phase==='board'){
      if(r.age>=r.board.duration){r.phase='run';r.age=0}
      return;
    }
    if(r.phase==='fault'){
      if(r.age>=.96){
        const {faults,elapsed}=r;
        Object.assign(r,start(r.retry),{faults,elapsed,reason:null});
        return 'retry';
      }
      return;
    }
    if(r.phase==='eject'){
      if(r.age>=1.12){r.phase='done';return 'arrived'}
      return;
    }
    if(r.phase!=='run')return;
    const old=r.s;
    r.bump=max(0,r.bump-dt);r.land=max(0,r.land-dt);
    // Last lip plus its late-input grace. Even the latest launch lands
    // before approach. No turn or failure input can leak into the finale.
    if(old>=controlsEnd){axis=0;duck=false}
    r.velocity+=dt*(196*(clamp(axis,-1,1)-r.lean)-26*r.velocity);
    r.lean=clamp(r.lean+dt*r.velocity,-1,1);
    const e=turnout(old);
    r.buffer=old>=controlsEnd?0:jump ? .19 : max(0,r.buffer-dt);
    // Accept a simultaneous direction + button press and lock the lane
    // during preload. The cart will still be airborne over the lip.
    if(!r.air&&!r.brace&&r.buffer){
      const early=e&&old<e.at-paint&&old>=e.at-paint-5;
      if(!early){
        r.buffer=0;r.brace=load;
      }
    }
    if(r.brace){
      const live=e&&old>=e.at-paint&&old<=e.at+grace&&!r.lane;
      if(live&&(axis*e.side>=.38||r.lean*e.side>=.38))r.target=1;
      r.brace=max(0,r.brace-dt);
      if(r.brace<1e-8){
        r.brace=0;r.air=hop;
        if(r.target){r.transfers++;if(e.kind==='fork')r.high=true}
      }
    }else if(r.air){
      r.air=max(0,r.air-dt);
      const f=1-r.air/hop;
      r.lift=6.4*f*(1-f);
      if(!r.air){r.land=.22;if(r.target)r.lane=1;r.target=0;r.lift=0}
    }
    crouch(r,dt,duck&&!spinning);
    heave(r,dt,clamp(axis,-1,1));
    if(r.board?.drive&&!r.faults){
      // Let the released springs lead the governor for the first few
      // metres. The extra travel and its derivative both return to zero
      // at .8 s, on the unmodified survey clock, before any cues.
      const drive=r.board.drive,u=clamp(r.age/.8);
      drive.age=r.age;coast(drive,dt);
      const push=5.6*r.board.weight;
      r.s=drive.s+push*u*u*(1-u)**2;
      r.speed=drive.speed+push*2*u*(1-u)*(1-2*u)/.8;
      if(u===1)r.board.drive=null;
    }else coast(r,dt);
    if(balance(r,dt,r.duck>.5?0:axis)&&r.s<approach)
      return fault(r,'derail',refuge({at:r.s}));
    if(e?.kind==='gap'&&r.s>e.at+grace&&!r.target&&!r.lane)
      return fault(r,'gap',refuge(e));
    if(e&&r.s>=e.join)r.lane=0;
    for(const cut of breaks){
      if(old>=cut.resume||r.s<cut.at)continue;
      // Allow a late button edge up to 1.4 m beyond the lip, then
      // honour its preload. Landing short is still a hard fall.
      if(!r.air&&!r.brace&&r.s>cut.at+1.4&&r.s<cut.resume)
        return fault(r,'break',refuge(cut));
      if(r.s>=cut.resume)r.spans++;
    }
    // An arm is a plane crossing, not a persistent overlap. A failed
    // grip enters its departure state before reporting contact.
    const arm=booms.find(b=>old<b.at&&r.s>=b.at&&eligible(b,r)&&(r.lean*b.side<.39||r.tip*b.side<clears));
    const beam=beams.find(b=>old<b.at&&r.s>=b.at),caught=beam&&(r.duck<low||abs(r.tip)>level);
    if(beam&&!caught)r.ducks++;
    const struck=raider(r,dt,spinning),side=struck||(arm&&-arm.side)||(caught&&1);
    if(side&&!r.bump){
      r.hitKind=struck?'raider':arm?'set':'beam';
      r.bump=.72;r.hitSide=side;r.misses++;
      return 'hit';
    }
    if(r.s===end){r.phase='eject';r.age=0}
  }
  // Last heart only. The hit has already fired its sound and registered
  // damage. Keep this carriage, but leave scoring and hazard logic behind.
  function knockout(r){
    r.launch={tip:r.tip,lean:r.lean,motion:rock(r),lift:r.lift,air:r.air,
      side:r.hitKind==='beam'?(Math.sign(r.lean)||1):-r.hitSide};
    r.phase='knockout';r.age=0;
    // A successful strike normally starts the raider's dismount on this tick.
    if(r.hitKind==='raider'&&r.enemy)r.enemy.out=0;
  }
  function rollOn(r,time){
    // Carry the entry velocity into a short stretch of slow motion. Ease
    // into a held shot as Retry arms, even if the menu stays up indefinitely.
    const t=min(time,1.52);
    if(t<=r.age)return false;
    const travel=x=>.24*x+.038*(1-Math.exp(-20*x))-.12*max(0,x-1.04)**2/.48;
    const step=t-r.age,dt=travel(t)-travel(r.age),a=r.launch,settle=1-ease(t/.48);
    r.elapsed+=dt;r.age=t;
    coast(r,dt);
    r.tip=a.tip*settle;r.lean=a.lean*settle;
    r.bump=max(0,.72-t);r.land=max(0,r.land-dt);
    if(r.air){
      r.air=max(0,a.air-t);
      r.lift=6.4*(1-r.air/hop)*r.air/hop;
      if(!r.air&&r.target){r.lane=1;r.target=0}
    }
    // Release a bystander, but leave a waiting raider on its ledge.
    if(r.enemy?.air&&r.hitKind!=='raider'){
      r.enemy.out+=step;
      if(r.enemy.out>.48)r.enemy=null;
    }
    return true;
  }
  // The owner has already validated the two pumps, the completed land,
  // its own stop and the earned post-showdown flag (also false in tests).
  function restoreStation(stop,earned,saved){
    return stop==='canyon'&&earned===true&&saved===true;
  }
  function boardingLane(e){
    return e.path==='high'?1:rails(e.at-ledge)[0];
  }
  function board(p,landed){
    const r=start();
    r.phase='board';
    // Physical entry crosses the rim already descending. Use includes
    // the takeoff. In both cases the soles hit the floor before release.
    r.board={x:p.x,y:p.y,z:p.z,face:p.face,landed,duration:landed ? .24 : .82,
      contact:landed ? .16 : .74,weight:landed ? clamp(.76-(p.vy||0)*.05,.76,1.12) : 1,
      drive:{s:0,speed:0}};
    return r;
  }
  function boardingLoad(r){
    if(!r?.board||r.faults||r.elapsed>r.board.contact+.72)return;
    const t=r.elapsed-r.board.contact;
    // Load the rear axle, catch the rebound on the front pair and settle.
    const press=ease(t/.074)*(1-ease((t-.074)/.105));
    const spring=ease((t-.085)/.124)*(1-ease((t-.209)/.167));
    const after=ease((t-.23)/.128)*(1-ease((t-.358)/.18));
    const pitch=r.board.weight*(.13*press-.077*spring+.028*after);
    return {t,press,spring,after,pitch};
  }
  // Cart origin, body angles and foot point are computed by the same
  // fixed-step solver used for rendering. The pose solver adds only gestures.
  function carriage(line,r){
    const t=r?.phase==='fault'?r.age:0;
    const jump=r?.air?1-r.air/hop:0;
    const lane=r?.target?ease(jump):r?.lane||0;
    const q=line.frame(r?.s??end,lane);
    const settle=r?.land ? 1-r.land/.22 : 1;
    const bounce=.094*sin(2*Math.PI*settle)*(1-settle)**2;
    const jolt=r?.bump ? sin(43*(.72-r.bump))*Math.exp(-8*(.72-r.bump)) : 0;
    // Overhead blows rock the car back on its rear axle, not sideways.
    const over=r?.hitKind==='beam',shock=jolt*(over?.05:.33)*(r?.hitSide||0);
    const rider=r?.enemy,impulse=t=>sin(32*t)*Math.exp(-13*t);
    const kick=rider?.spun ? .15*impulse(rider.out) : -.11*impulse(rider?.held||0);
    const motion=r?rock(r):{roll:0};
    const roll=motion.roll+shock+(rider?.event.side||0)*kick;
    const pivot=-Math.sign(roll)*contact;
    const origin=transform(q,pivot*(1-cos(roll)),abs(pivot*sin(roll)),0);
    origin.y+=(r?.lift||0)-bounce-.047*(motion.slam||0);
    const body={...origin,yaw:q.yaw,bank:q.bank+roll,pitch:q.pitch+.22*sin(jump*Math.PI*2)+(over?.13*jolt:0)};
    const boarding=boardingLoad(r);
    if(boarding){
      const {pitch,press}=boarding;
      // Pivot over the loaded wheelset. Keep tread compression under 12 mm.
      body.pitch+=pitch;
      body.y+=.65*abs(sin(pitch))-.012*press;
    }
    const seat=transform(body,0,.46,.13);
    let release=0,travel=0;
    if(t){
      // Keep the scored metre frozen. Leave on its tangent at entry speed,
      // braking inside short broken spans before the far abutment.
      const tip=r.reason==='derail'?r.steer:0;
      const reach=tip?8.6:r.reason==='gap'?7:4.35;
      travel=reach*(1-Math.exp(-r.speed*t/reach));
      const side=tip*(.74+1.18*aperture(r.s))*ease(t/.37);
      const drop=17*t*t+.48*ease(t/.21);
      const dx=side*cos(q.yaw)-travel*sin(q.yaw)*cos(q.pitch);
      const dz=-side*sin(q.yaw)-travel*cos(q.yaw)*cos(q.pitch);
      const dy=travel*sin(q.pitch)-drop;
      body.x+=dx;body.y+=dy;body.z+=dz;
      const plunge=ease((t-.08)/.62);
      body.pitch-=tip ? .92*plunge : .22*ease(t/.13)+1.19*plunge;
      body.bank+=tip?-tip*(.51*ease(t/.16)+1.68*plunge):.84*ease((t-.12)/.61);
      // Feet follow the bucket through anticipation, then fly free.
      release=ease((t-.055)/.26);
      const planted=transform(body,0,.46,.13);
      seat.x=mix(planted.x,seat.x+dx-side*.58*cos(q.yaw),release);
      seat.z=mix(planted.z,seat.z+dz+side*.58*sin(q.yaw),release);
      seat.y=mix(planted.y,seat.y+dy+1.27-.54*plunge,release);
    }
    return {q,body,lane,jump,motion,seat,release,travel,boarding};
  }
  function transform(f,x,y,z){
    const u=x*cos(f.bank)-y*sin(f.bank),v=x*sin(f.bank)+y*cos(f.bank);
    const w=v*sin(f.pitch)+z*cos(f.pitch);
    return {x:f.x+u*cos(f.yaw)+w*sin(f.yaw),y:f.y+v*cos(f.pitch)-z*sin(f.pitch),
      z:f.z-u*sin(f.yaw)+w*cos(f.yaw)};
  }
  function rider(m,r){
    const {body,seat:p}=carriage(m.line,r);
    p.face=body.yaw-Math.PI;
    if(r.phase==='knockout'){
      const a=r.launch,beam=r.hitKind==='beam',strike=r.hitKind==='raider';
      // Compress against the hit before clearing the rim. Beams strip the
      // rider backwards, a side blow sends him across the opposite rail.
      const t=max(0,r.age-.055),free=ease(t/.15);
      const back=(beam?4.4:strike?2.4:3.1)*t;
      const across=a.side*(beam?1.8:strike?3.3:2.8)*t;
      const q=m.line.frame(r.s-back,r.lane);
      // The hang ends as the speed ramp releases. Accelerate down past
      // the chase lens even on a steep descent.
      const arc=(beam?6.8:strike?8.1:7.2)*t-10.6*t*t-18*max(0,t-.48)**2;
      const thrown=transform(q,across,.46,.13);
      thrown.y+=a.lift+arc;
      p.x=mix(p.x,thrown.x,free);p.y=mix(p.y,thrown.y,free);p.z=mix(p.z,thrown.z,free);
    }else if(r.phase==='board'){
      const a=r.board,wind=a.landed?0:.08,t=clamp((r.age-wind)/(a.contact-wind));
      // Clear the near rail on the way up. Centre both boots above the
      // opening before dropping through it, without braking at touchdown.
      const travel=a.landed?ease(t/.73):ease((t-.22)/.55);
      p.x=mix(a.x,p.x,travel);p.z=mix(a.z,p.z,travel);
      p.y=a.landed?mix(a.y,p.y,t*(.58+.42*t)):mix(a.y,p.y,t)+7.3*t*(1-t);
      p.face=a.face+atan2(sin(p.face-a.face),cos(p.face-a.face))*ease(t);
    }else if(r.phase==='eject'||r.phase==='done'){
      const k=ease((r.phase==='done'?1:r.age)/(.89*.88));
      for(const key of ['x','y','z'])p[key]=mix(p[key],m.spawn[key],k);
      p.y+=6.8*k*(1-k);
    }
    return p;
  }
  function install(d,bed){
    const y=d.orange.pad.h,z=52,cart={x:d.origin-91.6,y,z};
    const line=alignment(cart),stop=line.point(end),room=globalThis.CanyonCrash.room(d,bed,line,end);
    const {platform,spawn,pad,contain}=room,deck=platform.h;
    const portal=bed(-95.6,z,3.6,8.4,y+6.4,'canyon',6.6);
    const bin=bed(-91.6,z,2.06,1.56,y+1.395,'canyon',1.4);
    portal.camera=bin.camera=true;
    // The ridge shaders share this uniform. W distinguishes a riding eye
    // inside the timberwork from an outside view of the back of the hill.
    const m=d.mine={socket:{value:{x:-1e5,y,z,w:0}},line,cart,stop,room,spawn,platform,portal,bin,run:null,station:false,
      reset(station=false){
        this.station=station;this.run=null;this.socket.value.x=-1e5;
        portal.broken=bin.broken=!d.parkSave.hasPopStar;
      },
      contain,
      accessible(){
        return !this.run&&d.parkSave.hasPopStar&&d.parkSave.stop==='canyon'&&
          d.completion.done&&d.pumps===2&&(this.station||d.canyon.inside);
      },
      landing(p,oldY){
        return !this.station&&!bin.broken&&p.vy<0&&oldY>=bin.h&&p.y<=bin.h&&
          abs(p.x-cart.x)<=.89&&abs(p.z-cart.z)<=.64&&this.accessible();
      },
      offer(p){
        if(!this.accessible())return;
        const a=this.station?pad:cart;
        if(abs(p.y-(this.station?deck:y))>.16||hypot(p.x-a.x,p.z-a.z)>(this.station?1.66:3.25))return;
        return {action:'use',label:this.station?'Return to Canyon':'Board minecart',anchor:{...a,promptLift:this.station?1.28:1.85},ready:true};
      }
    };
    m.reset();
  }
  globalThis.CanyonRail={station,approach,breaks,convoy,pursuit,load,effort,rock,survey,turnouts,booms,beams,buffers,tilt,clears,low,level,contact,riderLean,controlsEnd,boarders,refuge,tunnels,flight,ledge,paint,grace,hop,end,
    board,rider,carriage,gauge,aperture,offset,rails,turnout,alignment,restoreStation,boardingLane,install,start,advance,knockout,rollOn,ease,mix,clamp};
})();
