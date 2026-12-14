'use strict';
// Splash Heights (Greybox) v2 · Basin Plaza crossing and Palm River slice.
// Seed coordinates are local (north is -z). The shell sits clear of both existing maps.
// Two pumps fill the gap in two stages. Floats ride the water. Stage one is visibly
// part-full but leaves the far bank out of reach; stage two lines the floats up.
function createGreybox(){
  const key='joelbot.greybox-v2.splash.v1',origin=320;
  const platforms=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function bed(x,z,w,d,h,kind,thickness=h+8){
    const b={x:x+origin,z,w,d,h,kind,thickness,noClimb:true,demo:true};
    platforms.push(b);return b;
  }
  // Heights. The plaza walk is 8. Max controller reach is about 5.04 up (double jump,
  // dash, jump), so the bank lip at 9 is 6 above part-full floats and unreachable.
  const PLAZA=8,BANK=9,FLOAT=1.2;
  const LEVELS=[0,2.9,7.9]; // dry, pump 1, pump 2 water surface over the gap floor (0)
  // Round helpers. game.js's inBounds honours b.contains(x,z) for any platform, so the
  // plaza paving and pool edges follow their rendered footprints.
  const hyp=Math.hypot;
  function shaped(x,z,w,d,h,kind,contains,thickness){
    const b=bed(x,z,w,d,h,kind,thickness);b.contains=(X,Z)=>contains(X-origin,Z);return b;
  }
  // Basin Plaza: a ground-supported circle. Radius is a greybox hypothesis (90–100 across).
  // The north chord at z -22 is the unchanged gap seam with its recovery steps.
  const R=48,CX=0,CZ=8,SEAM=-22;
  const circle=(x,z,cx,cz,r)=>hyp(x-cx,z-cz)<r;
  const pools={
    // West: Palm River runout, against the berm where the short slide comes through.
    // v0.42: moved OUT to the west of v0.40 (x -45..-15, lip -41): x -49..-19, lip -46, 30 x 9. The
    // west end butts the bay's back wall (v0.43 bay). Floor shelves from the lip (deepest) to the paving.
    // v0.44: shortened lengthwise only. West end, lip, width and mouths fixed; the hub-facing end moves
    // from -19 to -24.5 (24.5 long) and the trimmed strip is plaza paving again.
    runout:{cx:-36.75,cz:14,w:24.5,d:9,lip:-46,deep:4},
    // East: walk-in wave pool with a beach on its south-east side.
    wave:{cx:28,cz:22,r:10,beach:[.6,.8]}
  };
  const poolContains=(o,x,z)=>o.r?circle(x,z,o.cx,o.cz,o.r):
    Math.abs(x-o.cx)<o.w/2&&Math.abs(z-o.cz)<o.d/2;
  const inPool=(x,z)=>Object.values(pools).some(o=>poolContains(o,x,z));
  // Bay (v0.43): the round rim bends outward WEST into a broad slide-exit bay. The pool itself is
  // unchanged; the bay adds a dry apron either side (north flows into the Palm River path mouth) for
  // later scenery, and its shoulders blend into the circle with a smooth union of the two shapes.
  // Behind the pool a back wall (x back..wall) carries three flume mouths: the teal ride in the
  // middle lane and two inactive stubs (visual only). x0 = apron west edge.
  const RO=pools.runout;
  const bay={x0:-52,z0:4,z1:26,corner:3,blend:6,back:-54.3,wall:RO.cx-RO.w/2,depth:3.2,
    lanes:[RO.cz-3.1,RO.cz,RO.cz+3.1]};
  const circleSdf=(x,z)=>hyp(x-CX,z-CZ)-R;
  const rectSdf=(x,z)=>{
    // Rounded box from the apron west edge to well inside the circle.
    const cx=(bay.x0+(-20))/2,hw=(-20-bay.x0)/2,cz=(bay.z0+bay.z1)/2,hd=(bay.z1-bay.z0)/2,r=bay.corner;
    const qx=Math.abs(x-cx)-hw+r,qz=Math.abs(z-cz)-hd+r;
    return hyp(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r;
  };
  // Smooth union: identical to the circle away from the bay, a fillet of radius ~blend at the shoulders.
  const hubSdf=(x,z)=>{
    const a=circleSdf(x,z),b=rectSdf(x,z),k=bay.blend,h=Math.max(k-Math.abs(a-b),0)/k;
    return Math.min(a,b)-h*h*k/4;
  };
  // The back wall keeps v0.42's 3.2 depth, so the chase camera behind the rider stays outside it.
  const inWall=(x,z)=>x<bay.wall&&x>=bay.wall-bay.depth-.01&&Math.abs(z-RO.cz)<RO.d/2;
  const inTunnel=(x,z)=>x<bay.wall-bay.depth&&Math.abs(z-RO.cz)<RO.d/2;
  const inCircle=(x,z)=>circle(x,z,CX,CZ,R)&&z>SEAM;
  const inBay=(x,z)=>hubSdf(x,z)<0&&!inCircle(x,z)&&z>SEAM&&!inWall(x,z);
  const inHub=(x,z)=>(inCircle(x,z)||inBay(x,z))&&!inWall(x,z);
  Object.assign(bay,{sdf:hubSdf,inBay,inWall});
  const plaza=shaped(CX,CZ,2*R,2*R,PLAZA,'hub',(x,z)=>inCircle(x,z)&&!inPool(x,z));
  // The bay paving: only what lies outside the circle (the rest is the plaza platform).
  const bayPaving=shaped((bay.x0-40)/2,(bay.z0+bay.z1)/2+1,-40-bay.x0+6,bay.z1-bay.z0+12,PLAZA,'hub',(x,z)=>inBay(x,z)&&!inPool(x,z));
  // Berm: a grassy ring wall (12 above the paving) with openings for the arrival (south),
  // Palm River (west) and Filter Works (east). The gap edge is the north opening. Round the bay it
  // follows the bay outline, thinned at the back so it stays clear of the reserved flume corridor,
  // and it includes the back wall behind the pool (open behind that wall where the slide comes in, as in v0.42).
  const openings={south:(x,z)=>Math.abs(x)<7&&z>40,west:(x,z)=>x< -40&&Math.abs(z-1)<4,east:(x,z)=>x>40&&Math.abs(z-9)<5,canopy:(x,z)=>x>36&&x<47&&z>-24&&z<-13};
  const berm=shaped(CX,CZ,2*R+12,2*R+12,20,'berm',(x,z)=>{
    if(inWall(x,z))return true;
    const s=hubSdf(x,z);
    return s>=0&&s<4&&x>=bay.back&&!inTunnel(x,z)&&!(z<SEAM&&Math.abs(x)<39)&&!Object.values(openings).some(f=>f(x,z));
  });
  // Pool floors. The runout is flat; the wave pool shelves up to a walk-in beach.
  const pool=(o,kind)=>shaped(o.cx,o.cz,o.w??2*o.r,o.d??2*o.r,PLAZA,kind,(x,z)=>poolContains(o,x,z),PLAZA+8);
  const runoutFloor=pool(pools.runout,'runoutFloor');runoutFloor.h=4;runoutFloor.thickness=12;
  {
    // One shared floor profile for collision, swimming/wading and the view (v0.44, Joel's side sketch):
    // a flat deep basin under the exit (first third), a distinct smooth ramp, a near-level waist-deep
    // wading shelf, then a short eased rise to the dry rim. Tuned against the measured skim (17.33 units
    // past the lip in 1.96 s; feet ease from the surface to float depth 7.32 and never go lower): the
    // shelf starts 14.5 past the lip, once the skim is below about 7 u/s with 0.5 clearance, and stays at
    // or under float depth until the skim has settled, so the skim never touches the floor and the
    // rider stands up on the shelf a step after it ends. Distances are measured from the lip.
    const o=pools.runout,rim=o.cx+o.w/2,float=PLAZA-.1-.58;
    const P={basin:5.5,ramp:14.5,shelf:rim-2-o.lip,rim:rim-o.lip,shelfStart:float-.1,settle:17.4};
    P.shelfSlope=(float-P.shelfStart)/(P.settle-P.ramp);P.shelfEnd=P.shelfStart+P.shelfSlope*(P.shelf-P.ramp);
    const smooth=t=>t*t*(3-2*t);
    o.rim=rim;o.profile=P;
    o.floorAt=x=>{
      const u=x-o.lip;
      if(u<=P.basin)return o.deep;
      if(u<=P.ramp)return o.deep+(P.shelfStart-o.deep)*smooth((u-P.basin)/(P.ramp-P.basin));
      if(u<=P.shelf)return P.shelfStart+P.shelfSlope*(u-P.ramp);
      if(u<P.rim)return P.shelfEnd+(PLAZA-P.shelfEnd)*(1-Math.cos(Math.PI*(u-P.shelf)/(P.rim-P.shelf)))/2;
      return PLAZA;
    };
    runoutFloor.topAt=(X,Z)=>o.floorAt(X-origin);
  }
  const waveFloor=pool(pools.wave,'waveFloor');
  {
    const o=pools.wave,[bx,bz]=o.beach;
    // 4 deep, then a beach over the outer 8 units of its south-east radius back to the paving.
    o.depth=(x,z)=>4+4*clamp(((x-o.cx)*bx+(z-o.cz)*bz-2)/8);
    waveFloor.topAt=(X,Z)=>o.depth(X-origin,Z);
  }
  // Surfaces 0.1 below the paving: the same hop-out as full gap water onto the floats.
  const water2=(o,kind)=>({x:origin+o.cx,z:o.cz,w:o.w??2*o.r,d:o.d??2*o.r,h:4,surface:PLAZA-.1,kind,contains:(X,Z)=>poolContains(o,X-origin,Z)});
  const runout=water2(pools.runout,'runout'),wave=water2(pools.wave,'wave');
  runout.floorAt=(X,Z)=>pools.runout.floorAt(X-origin);
  // Open central fountain: a low round rim the controller steps onto, so the direct
  // route across the plaza is a straight line.
  const fountain=bed(CX,CZ,7,7,PLAZA+.8,'fountain',1.2);fountain.radius=3.5;
  // Arrival from the south, with the flume channel alongside behind a low parapet.
  const arrival=bed(0,66,14,28,PLAZA,'entry');
  bed(-7.6,66,1.2,28,9.2,'parapet');bed(-11,66,5.6,28,PLAZA,'channel');
  bed(-16,66,4.4,30,21,'wall');bed(10,66,6,30,21,'wall');bed(0,82,36,4,23,'wall');
  // Kids' movement corner near the arrival, off the direct route: low stepping stones
  // (round, so walking onto them steps up), a tiny slide into a splash pad. No gate.
  const kids={pad:{cx:-17,cz:38,r:4}};
  kids.stones=[[-11,30,8.4],[-13.5,27.5,8.8],[-17,26.5,9.2],[-20.5,28,8.8],[-23,31,8.4]].map(([x,z,h])=>{
    const s=bed(x,z,2.4,2.4,h,'stone',h-PLAZA+1);s.radius=1.2;return s;
  });
  kids.tower=bed(-24,36,3,3,9.6,'kidsTower',2.6);kids.tower.radius=1.5;
  kids.slide=bed(-20.5,37.5,4.6,2,9.6,'kidsSlide',2.6);
  kids.slide.topAt=(X,Z)=>PLAZA+1.6*clamp((-(X-origin)-18.2)/4.6);
  // Reserved footprints (placeholders only): stalls, mini rides, little fountains,
  // scenery, robot NPC circulation, and the elevator foot plus bridge line to Canopy.
  const reserves=[
    {kind:'stalls',x:-24,z:-8,r:5,label:'STALLS'},
    {kind:'fountains',x:22,z:-6,r:4.5,label:'LITTLE FOUNTAINS'},
    {kind:'ride',x:24,z:40,r:4,label:'MINI RIDE'},
    {kind:'scenery',x:-30,z:30,r:4,label:'SCENERY'},
    {kind:'elevator',x:12,z:46,r:3,label:'ELEVATOR'}
  ];
  // game.js lands on the first platform that matches, so the round step-up pieces
  // must come before the plaza paving in the list.
  for(const b of [fountain,kids.tower,...kids.stones,kids.slide]){platforms.splice(platforms.indexOf(b),1);platforms.unshift(b)}
  const bridge=[[12,46],[24,22],[36,2],[45,-12]];
  const npcLoop={r:43};
  const floor=bed(0,-36.25,66,28.5,0,'gap');
  // The last gap is 1.5 so a single jump climbs the 1.0 lip at full water.
  const bank=bed(0,-68.25,66,35.5,BANK,'bank');
  // Recovery steps along the near edge, far from the bank. Flat tops only: one sits just
  // above the part-full waterline (3.0) and the plaza edge sits just above full water (8),
  // so a swimmer always has a hop-out. Each rise is an ordinary jump.
  const steps=[1.2,2.1,3,4.25,5.5,6.75].map((h,i)=>bed(15.3+2.6*i,-24,2.6,4,h,'step'));
  // The top step runs to the side wall so an overshoot can't drop into a corner.
  steps.push(bed(31.5,-24,3,4,PLAZA,'step'));
  // Gap side walls run north from the seam; the berm closes the plaza around them.
  bed(-36,-54,6,64,24,'wall');bed(36,-54,6,64,24,'wall');
  const mouths=[bed(-48,1,4,8,PLAZA,'mouth'),bed(48.5,9,5,10,PLAZA,'mouth')];
  const shutters=[bed(50.5,9,1,10,PLAZA+8,'shutter')];
  // Palm River route (topology from the redrawn hub map, not its scale): west under the
  // flume, north up a slope, onto the Palm River deck. A hill holds the flume tunnel.
  // The southern dock is beyond a full chained sprint/hover from either
  // parked car. Keep the checkpoint, gate and slide attached to the dock.
  const dockZ=0,dockX=-140;
  const palm={
    path:bed(-56,1,18,8,PLAZA,'path'),
    ramp:bed(-69,-6,8,22,12,'path'),
    deck:bed(-70,-27,20,20,12,'palm'),
    hill:bed(-54.5,-26,11,36,24,'hill'),
    pad:bed(dockX+4,dockZ+11,3.8,3,22,'slidepad',1)
  };
  palm.ramp.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/12);
  // While the slide is dry a frame covers its start pad.
  palm.gate=bed(dockX+4,dockZ+11,4,3,25.5,'gate',3.5);
  // The old lower deck remains safe for older checkpoints. The pump is upstairs.
  // Extend the west bank and move the entire feed upstream together.
  const intake=-130,flatStart=intake+6.5,east=-100,span=east-intake,mid=(intake+east)/2;
  // Keep the approach and both cable terminals fixed. Take the extra
  // width from the far apron so the raft lanes have room for guard rails.
  const pitch=3.4,nearZ=-27,farZ=nearZ-3*pitch,centerZ=(nearZ+farZ)/2;
  const hillside={
    trail:bed(-86.5,1,27,8,PLAZA,'trail'),
    slope:bed(-104,-8,8,26,12,'trail'),
    // Start side: a broad meadow wing with the patrol and the cable reel, and the near bank.
    meadow:bed(-116,-16,16,10,12,'meadow'),
    near:bed(mid,-24,span,6,12,'meadow'),
    far:bed(mid,(farZ-45)/2,span,45+farZ,12,'meadow'),
    terrace:bed(-112,-57,24,16,22,'terrace'),
    // v0.46: the rock's southern end (x -95..-84, z -18..-9) is lowered to trail grade as the
    // service nook (the gully is its floor). A 2-wide west wall stays and returns south to the
    // staff gate, and a 1-wide east lip stays, so the nook opens only south onto the approach.
    // Its remaining north part stands 22.5: from the ledge (16.4, a 4.4 climb from the landing) a
    // chain peaks near 21.4, which cleared the old 20 into the meadow once the gate made it backstage.
    rock:bed(-90,-31.5,14,27,22.5,'rock'),
    rockWest:bed(-96,-12.2,2,11.6,20,'rock'),
    rockEast:bed(-83.5,-13.5,1,9,20,'rock'),
    landing:bed(-70.1,-50,20.2,26,12,'palm'),
    // Low gully at trail height inside the switchback: a slip off the slope, rock or deck
    // lands back on walkable ground, not in the void. It stops short of the slide line.
    gully:bed(-89.75,-20,20.5,34,PLAZA,'trail'),
    parapet:bed(-86.5,5.4,27,.8,PLAZA+1.1,'parapet'),
    // Service chute bed (v0.31: deeper under the flat crossing) and the grates at each end:
    // the intake the rafts rise from and the run-off they leave by. The grates stand 6
    // above the rafts, past the 5.04 jump chain, so nobody walks along them to skip it.
    chuteBed:bed(mid,centerZ,span,3*pitch,6.5,'chuteBed'),
    grates:[bed(intake-1.7,centerZ,3.4,3*pitch,18,'grate'),bed(-98.3,centerZ,3.4,3*pitch,18,'grate')],
    // v0.31 raft-only outlet: a heavy housing over the chute's east end whose underside
    // sits 0.35 above the rafts. Joelbot's body is 1 tall walking, sliding or diving, so
    // its face stops him while the raft slips through beneath.
    housing:bed(-102,centerZ,4,3*pitch,18,'housing',18-12.35),
    // Railings along both banks beside the roller feed and the outlet, low enough to hop.
    railings:[[(intake+flatStart)/2,6.5],[-102,4]].flatMap(([x,w])=>[nearZ+.15,farZ-.15].map(z=>bed(x,z,w,.3,13,'railing',1)))
  };
  hillside.slope.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/14);
  // Invisible ceiling where the trail passes under the slide, so a jump can't reach it.
  hillside.underSlide=bed(-77,1,4,8,12.6,'ceiling',2.2);hillside.underSlide.riverPart=true;hillside.underSlide.base=10.4;
  // One-way drops from the terrace to the old deck's landing: 5.6 then 4.4. The first is
  // past the 5.04 jump chain, so the lift stays the only way up.
  hillside.ledge=bed(-90.1,-59.5,19.8,9,16.4,'ledge');
  // The lift rises from the far bank's south edge to the terrace once the cable is plugged in.
  const lift=bed(-112,-47,4,4,12,'lift',1);Object.assign(lift,{low:12,high:22,goal:12,dwell:0,idle:0,armed:true});
  hillside.lift=lift;
  // v0.47 Palm River guest area and Staff Only route (Joel's revision of the v0.46 layout).
  // The meadow is split by a wall in line with the staff gate (z -6.2): south is the guest area
  // (steps up from the trail, a wide winding path, the slide stairs), north is staff only (the
  // raft-cable reel by the chute). Approach side: trail, slope foot, gully, nook, Palm deck and
  // the guest meadow. Every edge where a jump chain (5.04 up, ~35 across) from there could reach
  // staff ground is a no-climb wall above the chain; 18 also passes under the gondola (cabin ~21.5).
  const staff={open:false};
  // Blue: the staff gate across the slope's throat, the same height as the dividing wall it lines up with.
  staff.gate=bed(-103,-6.2,16,.4,18,'staffGate');
  staff.walls=[
    bed(-130.7,-6.2,39.4,.4,18,'fence'),    // dividing wall: guest meadow | staff meadow, in line with the gate
    bed(-150.2,-13.7,.4,15.4,18,'fence'),   // staff meadow's open west edge
    bed(-140.2,-21.2,20.4,.4,18,'fence'),   // and its open north edge to the near bank
    bed(-130.2,-24,.4,6,18,'fence'),        // near bank's west end, to the intake grate
    bed(-100.2,-47,.4,4,22.5,'fence'),      // far terrace corner to the rock's line (above a ledge chain)
    bed(-98.7,-45.2,3.4,.4,22.5,'fence')    // to the rock's north-west corner
  ];
  // Guest steps up from the trail where the v0.46 hoarding stood (8 to 12 over 6, z -6..5).
  staff.steps=bed(-111,-.5,6,11,12,'guestSteps');
  // Level for 0.3 at each end so it meets the trail and the meadow flush (collision edges reach
  // 0.16 past a footprint; a ramp starting right at the edge would read as a wall).
  staff.steps.topAt=(X,Z)=>PLAZA+4*clamp((-108.3-(X-origin))/5.4);
  // Red: switchback stair tower up to the slide entrance beside the pad. Thin flights and landings
  // (walkable, with headroom under each), wire-fenced all round to 18, entered by a gate at the
  // bottom that stays shut (CLOSED) until the slide is running.
  {
    const E=[-131.4,-128.6],W=[-134,-131.4],th=.4;
    // Each flight has a 0.3 level step at both ends, flush with the ground or landing it meets: an
    // edge reaches 0.16 past its footprint in collision, so a slope starting right at it reads as a
    // wall going up and drops Joelbot through the flight going down.
    const flight=(xs,z0,z1,y0,y1)=>{
      const b=bed((xs[0]+xs[1])/2,(z0+z1)/2,xs[1]-xs[0],z1-z0,Math.max(y0,y1),'stairs',th);
      b.topAt=(X,Z)=>y0+(y1-y0)*clamp((Z-z0-.3)/(z1-z0-.6));b.flight=true;return b;
    };
    staff.stairs=[
      flight(E,1,6.5,12,15.33),
      bed(-131.3,7.75,5.4,2.5,15.33,'stairs',th),
      flight(W,1,6.5,18.67,15.33),
      bed(-131.3,-.3,5.4,2.6,18.67,'stairs',th),
      flight(E,1,6.5,18.67,22),
      bed(-131.3,9.45,5.4,5.9,22,'stairs',th)
    ];
    staff.top=staff.stairs[5];
    staff.tower=[
      bed(-131.3,-3.2,6.2,.4,18,'wireFence'),   // north
      bed(-128.4,6.9,.4,11.8,18,'wireFence'),   // east, beside flight A and the landings
      bed(-131.1,12.6,6.2,.4,18,'wireFence'),   // south
      bed(-134.2,4.6,.4,16,18,'wireFence')      // west, under the pump deck's edge
    ];
    staff.stairGate=bed(-128.4,-1,.4,4,18,'stairGate');
  }
  // Purple: the service nook's short cable (its own supply, separate from the raft cable) and the
  // switch it powers. Plugging in only powers the switch; using the powered switch opens the gate.
  staff.reel={x:origin-86.4,y:PLAZA,z:-10.8};
  staff.socket={x:origin-93.6,y:PLAZA,z:-16.6};
  staff.switch={x:origin-90.2,y:PLAZA,z:-16.9,reject:0};
  // A solid base for the rocker housing, as slide-park.js gives its rockers.
  {const b=bed(-90.2,-16.9,1.94,1.94,PLAZA+2.42,'rocker',2.42);b.radius=.97;staff.rocker=b}
  staff.nook={x:origin-90,z:-12};
  // Chute (v0.31, ride-maintenance layout): rafts rise out of the west intake up an incline
  // of big metal rollers, float east through a flat, deeper transfer section (the only
  // crossing, bank to bank) and slip out under the low outlet housing. Three lanes run at
  // different speeds; the water itself runs faster. Rafts are only platforms on the flat.
  const chute={x0:intake,x1:east,z0:farZ,z1:nearZ,pitch,top:12,surface:11.55,span:span+3,
    feed:{x0:intake,x1:flatStart,low:7,high:10.6},flat:{x0:flatStart,x1:-104},outlet:{x0:-104,x1:-100,clear:12.35},
    lanes:[{z:centerZ+pitch,v:1.6,flow:4.4},{z:centerZ,v:1.1,flow:3.6},{z:centerZ-pitch,v:1.8,flow:4.8}],rafts:[],clock:0};
  // The cover slopes down towards the water, opposite the roller bed.
  // The metal deck is walkable from the open end. Only the bank sides have rails.
  chute.coverAt=x=>13.05+1.15*clamp((flatStart-x)/(flatStart-intake));
  const cover=chute.cover=bed((intake+flatStart)/2,centerZ,flatStart-intake,
    nearZ-farZ,chute.coverAt(intake),'rollerCover',chute.coverAt(intake)-chute.surface);
  cover.topAt=X=>chute.coverAt(X-origin);
  for(const r of hillside.railings)if(r.x-origin<flatStart){
    r.extraRail=.85;
    r.topAt=X=>cover.topAt(X)+r.extraRail;
    r.h=r.topAt(origin+intake);r.thickness=r.h-chute.top;
  }
  chute.dividers=[-1,1].map(side=>bed((flatStart+chute.outlet.x0)/2,
    centerZ+side*pitch/2,chute.outlet.x0-flatStart,.15,12.22,'railing',1.55));
  // Height of a raft's underside on the incline (the roller line).
  chute.ramp=x=>{const f=chute.feed;return f.low+(f.high-f.low)*clamp((x-f.x0)/(f.x1-f.x0))};
  chute.tilt=Math.atan2(chute.feed.high-chute.feed.low,chute.feed.x1-chute.feed.x0);
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  // The mesh pivots at deck height. Offset the sloping deck so its
  // underside stays tangent to the rollers, then round both ends of the
  // path. Integrating the eased slope keeps pitch and rise in sync.
  const slope=Math.tan(chute.tilt),rollerRadius=.42;
  const roundedRamp=(x,width)=>{
    const t=clamp(x/width+.5);
    return x>=width/2?x:width*t*t*t*(1-t/2);
  };
  chute.lanes.forEach((lane,i)=>{
    // Keep the wait between rafts short even on the wider transfer stretch.
    for(const phase of [0,.25,.5,.75]){
      const raft=bed(0,lane.z,2.8,2.8,chute.top,'raft',1.4);
      raft.radius=raft.w/2;
      raft.lead=(raft.thickness+rollerRadius)*Math.tan(chute.tilt/2);
      raft.heave=raft.heaveSpeed=0;raft.loaded=false;
      // Apply the impact immediately, even if a rebound leaves the raft
      // before the next support tick. Avoid a second ordinary landing kick.
      raft.pound=()=>{raft.heaveSpeed=-6.6;raft.loaded=true};
      raft.lane=lane;raft.phase=(phase+i*.31)%1;chute.rafts.push(raft);
    }
  });
  chute.place=(dt=0,rider=null)=>chute.rafts.forEach(r=>{
    const u=(r.phase*chute.span+r.lane.v*chute.clock)%chute.span,local=chute.x0-1.5+u,f=chute.feed;
    r.x=origin+local;
    // Fade out vertical motion over the hull radius where the rollers
    // or outlet constrain the raft. The horizontal lane clock never changes.
    const width=1.2*r.radius,foot=local+r.lead-f.x0,crest=local+r.lead-f.x1;
    const afloat=crest-width/2;
    // Start damping early enough for the leading handles to clear the lintel.
    const free=ease(Math.min(afloat/(r.radius+r.lead-width/2),(chute.outlet.x0-local)/(r.radius+.5)));
    const load=r===rider;
    if(!free)r.heave=r.heaveSpeed=0;
    else{
      // One downward impulse at touchdown. Removing the weight lets
      // the same damped spring overshoot and settle back at water level.
      if(load&&!r.loaded)r.heaveSpeed-=1.5;
      const rest=load?-.15:0;
      r.heaveSpeed+=((rest-r.heave)*135-10*r.heaveSpeed)*dt;
      r.heave+=r.heaveSpeed*dt;
    }
    r.loaded=load;
    const wave=.175*Math.sin(chute.clock*3.2+r.phase*2*Math.PI);
    r.previousH=r.h;
    if(afloat<0){
      r.h=f.low+r.thickness+slope*(roundedRamp(foot,width)-roundedRamp(crest,width));
      r.tilt=Math.atan(slope*(ease(foot/width+.5)-ease(crest/width+.5)));
    }else{
      r.h=chute.top+free*(wave+r.heave);
      r.tilt=0;
    }
    // Standable only once it is wholly off the rollers, and until it is under the housing.
    r.broken=local<chute.flat.x0+r.radius||local>chute.outlet.x0+r.w/2+.16;
  });
  chute.place();
  hillside.chute=chute;
  // Upper pond. Keep the clear water lane along the west wall for swimming
  // out, and a dry line of short jumps home with the battery.
  const pondStart=-65,depth=49,center=pondStart-depth/2;
  const dry=[
    [-110.5,-67.8],[-112.5,-70.4],[-114,-73],
    [-114,-78.3,3.5],
    [-113.5,-83.6],[-111,-86],[-109,-88.7],
    [-109,-94.2,3.8],
    [-110.5,-99.55],[-112.5,-102.3],
    [-113,-107.8,3.7]
  ].map(([x,z,radius=1.08])=>{
    const island=radius>2;
    return {x:origin+x,z,radius,w:2*radius,d:2*radius,h:22,thickness:island?3.5:1.6,
      kind:island?'isle':'stone',noClimb:true,demo:true};
  });
  const reeds={
    floor:bed(-112,center,24,depth,18.5,'poolFloor'),
    walls:[bed(-124.6,center-5,1.2,depth-10,28,'reeds'),
      bed(-124.6,pondStart-5,1.2,10,25.5,'reeds'),bed(-99.4,center,1.2,depth,28,'reeds'),
      bed(-112,pondStart-depth-.6,26.4,1.2,28,'reeds')],
    route:dry,stones:dry.filter(s=>s.kind==='stone'),islands:dry.filter(s=>s.kind==='isle'),isle:dry.at(-1)
  };
  platforms.unshift(...dry);
  reeds.water={x:origin-112,z:center,w:24,d:depth,surface:21.9,h:18.5,
    contains:(x,z)=>Math.abs(x-(origin-112))<=12&&Math.abs(z-center)<=depth/2&&!dry.some(s=>Math.hypot(x-s.x,z-s.z)<s.radius)};
  reeds.pedestal={x:reeds.isle.x,y:22,z:reeds.isle.z-.4};
  // The first guard patrols the approach. Two reinforcements land on the
  // other islands. Both leave a walkable line on the west side of the pad.
  const chuteWave=reeds.encounter=patrolEntrance(
    {x:origin-108,y:23.5,z:pondStart-depth+1.5},
    [{home:reeds.islands[0],range:1.7,dx:-1.25,phase:0},
     {home:reeds.isle,range:1.05,dx:1.96,phase:.5,delay:.55,duration:.85},
     {home:reeds.islands[1],range:1.7,dx:1.14,phase:1,delay:1.22,duration:1.4}],
    ()=>parkSave.save()
  );
  hillside.reeds=reeds;
  // A platform over the meadow, tied into a solid hillside at its south end.
  // Leave the reel at the open west edge and the patrol and trail clear below.
  // Low ground under the extended span leads back to the meadow. No
  // intermediate rooftops between the chute and the pump.
  hillside.grove=bed((dockX-10-114)/2,(dockZ+17-11)/2,-114-dockX+10,dockZ+28,12,'meadow');
  // v0.47: the 4-wide strip beside the guest steps, either side of them.
  bed(-112,-8.5,4,5,12,'meadow');bed(-112,11,4,12,12,'meadow');
  bed((dockX-10-124)/2,-16,-124-dockX+10,10,12,'meadow');
  const overlook=bed(dockX,dockZ+6.5,12,13,22,'terrace',1);
  Object.assign(overlook,{riverPart:true,base:21});
  bed(dockX,dockZ+15,12,4,22,'rock');
  const car=bed(-117.5,-46,5,6,22,'gondola',.5);
  Object.assign(car,{oneWay:true,goal:car.z,dwell:0,idle:0,armed:true});
  const station={seat:{x:origin-121.5,y:22,z:-53},pad:{x:car.x,z:-51,w:5,d:4,h:22},
    car,overlook,start:car.z,end:overlook.z-overlook.d/2-car.d/2,
    startX:car.x,endX:overlook.x+3.5,duration:4.5,rampTime:1.15};
  hillside.station=station;
  // A forgiving patrol on the broad meadow wing: no hunting. After a defeat it is back once
  // the player has left the area (game.js revives patrols more than 24 away).
  hillside.sentry={home:hillside.meadow,range:3.2,phase:.4,dx:2,lane:0};
  const works={hall:bed(58,9,14,10,PLAZA,'works'),shutter:shutters[0]};
  bed(0,-89,78,6,28,'wall');
  // Floats: zig-zag pontoons, 3 apart (an ordinary single jump), level with the plaza at full water.
  const floats=[[-2,-28],[2,-37],[-2,-46]].map(([x,z])=>{
    const b=bed(x,z,6,6,FLOAT,'float',FLOAT);b.rest=FLOAT;return b;
  });
  const water={x:origin,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater'};
  // Pump 1 is the real Palm River pump; pump 2 (v0.58) is in Canopy Court and must be primed first.
  const valves=[{x:origin+dockX-3,y:22,z:dockZ+7,n:1,name:'Pump 1 · Palm River'},{x:origin+137,y:10,z:-76,n:2,name:'Pump 2 · Canopy Court'}];
  // Pump 1's feed: over the hill, down the gap's west wall, out of a spout.
  const feed={spout:{x:-32.4,y:6,z:-31}};
  // Turbine on the gap's east wall. Stage-one water turns it; it lifts the Filter Works shutter.
  const turbine={x:30.8,y:5,z:-33,r:4,spin:0}; // top above the plaza lip; stage-one water wets the lower paddles
  // Keep the last span tangent to the long axis of the splashdown pool.
  const route=[[dockX+4,palm.pad.z,22.12],[dockX+9,dockZ+16,21.6],[-126,dockZ+24,20.8],
    [-121,31,20],[-105,34,19],[-94,25,17.8],
    [-90,10,16.7],[-93,-2,16],[-85,-6,15.1],
    [-79,-5,12.8],[-77,1,11.95],[-75,8,11.1],[-69,12.6,10.8],
    [-60,14,10.4],[-56,14,9.55],[-51,14,8.65],[-48,14,8.04],[-46,14,runout.surface+.05]];
  const slide={...shortFlumePath(route.map(([x,z,y])=>[x+origin,z,y])),
    short:true,widthScale:.72,shellColor:0x009688,waterColor:0x42e2e3,
    speed:15,skimTime:1.95,ready:()=>d.pumps>=1,
    get ride(){return d.sliding?d.sliding.s/this.length:0}};
  // Two inactive flume-end stubs (v0.43) in the outer lanes of the same pool: the shared short-flume
  // sampler and mesh only, dry and capped. They carry no ride: no speed, pad or conduit, and ready()
  // is always false, so only the teal slide (palm.pad) can start a ride.
  const stubs=[bay.lanes[0],bay.lanes[2]].map(z=>({...shortFlumePath([[-52.4,z,9.1],[-51,z,8.9],[-49.5,z,8.7],[-47.8,z,8.5]].map(([x,zz,y])=>[x+origin,zz,y])),
    short:true,stub:true,widthScale:.55,shellColor:0xa9b0b5,ready:()=>false,lane:z}));
  // Flume corridor reserved in the blockout (no ride yet). Local points, tube radius 1.75.
  // Lit tunnel → under the Palm River path → over the Palm slide → round outside the berm
  // → alongside the arrival path. The over-crossing toward Canopy stays reserved.
  const flume={radius:1.75,
    tunnel:{x:-55,y:19.5,z:-8},
    under:[[-55,21,-20],[-55,19.5,-8],[-55,16.5,0],[-57,15.5,10],[-58,14.8,28],[-46,14,48],[-28,13.2,62]],
    posts:[[-55,-4.6],[-57.5,6],[-58,20],[-52,40],[-36,57]],
    alongside:[[-28,13.2,62],[-14,12.4,62.5],[-11,12,68],[-11,11.6,76],[-10,11.2,84]]};
  // The alongside run is in a closed channel, so it gets collision. Sample its centreline.
  const curve=pts=>{
    const out=[];
    for(let i=0;i<pts.length-1;i++)for(let t=0;t<1;t+=.125){
      const [a,b]=[pts[i],pts[i+1]];out.push(a.map((v,k)=>v+(b[k]-v)*t));
    }
    out.push(pts[pts.length-1]);return out;
  };
  flume.samples={under:curve(flume.under),alongside:curve(flume.alongside)};
  for(const [x,y,z] of flume.samples.alongside)if(z>53&&z<80)bed(x,z,3.4,2.2,y+flume.radius,'flume',3.4);

  const d={greybox:true,land:true,origin,bay,bayPaving,stubs,staff,platforms,floats,water,runout,wave,pools,berm,fountain,kids,reserves,bridge,npcLoop,openings,
    round:{x:CX,z:CZ,r:R,seam:SEAM},valves,flume,steps,bank,plaza,floor,mouths,shutters,
    palm,works,feed,turbine,slide,transit:null,sliding:null,washing:null,zapping:null,zap:0,hillside,sentries:[hillside.sentry,...chuteWave.guards],
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK,float:FLOAT},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:'',reject:0};
  // The cable reel, outlet and rope reuse slide-park.js's attachSupply: the reel is its
  // powered bank (installed from the start), so E takes the cable straight away.
  // attachSupply reads park.bank once; d.bank stays the gap's far-bank platform.
  // v0.47: beside the chute, straight across the flat crossing from the lift outlet (same 0.65 slack).
  const reel={x:origin-116.5,y:12,z:-23.4};
  const outlet={x:origin-116.5,y:12,z:-43.4};
  const cableLength=Math.hypot(outlet.x-reel.x,outlet.z-reel.z)+.65;
  Object.assign(d,{cableFloor:12,cableLength,cablePosts:[],reel,bank:reel,outlet,
    installed:true,connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false});
  d.battery={x:reel.x,y:12,z:reel.z};
  attachSupply(d);
  d.bank=bank;
  const supplyInteract=d.interact;
  // The gondola battery reuses attachSupply's battery path through a second supply: its
  // own pedestal battery and seat, but the hands are Joelbot's, so carrying and transfer
  // are shared with d (one thing held at a time, one pickup/seat animation, which the
  // cable supply's updateSupply plays).
  const cell=d.cell=Object.create(d,{
    carrying:{get:()=>d.carrying,set:v=>{d.carrying=v}},
    transfer:{get:()=>d.transfer,set:v=>{d.transfer=v}},
    queuePlug:{get:()=>d.queuePlug,set:v=>{d.queuePlug=v}},
    notice:{get:()=>d.notice,set:v=>{d.notice=v}},
    message:{get:()=>d.message,set:v=>{d.message=v}}
  });
  Object.assign(cell,{cableFloor:22,cableLength:4,cablePosts:[],bank:station.seat,outlet:station.seat,
    battery:{...reeds.pedestal},installed:false,connected:false,rope:[],slack:4,taut:false,
    // A dropped battery stays where Joelbot stands; game.js only allows E on the ground.
    district:{drop:p=>({x:p.x,y:p.y,z:p.z})}});
  attachSupply(cell);
  function batteryHome(){Object.assign(cell.battery,reeds.pedestal);d.toss=null}
  // The service nook's short cable reuses attachSupply a third time with its own reel, socket,
  // length, rope and plugged-in state. Only the hands (what Joelbot carries) and the on-screen
  // message are shared with d; d.plugFrom says which cable a held plug belongs to.
  const service=d.service=Object.create(d,{
    carrying:{get:()=>d.plugFrom==='staff'?d.carrying:null,set:v=>{d.carrying=v;d.plugFrom=v==='plug'?'staff':null}},
    notice:{get:()=>d.notice,set:v=>{d.notice=v}},
    message:{get:()=>d.message,set:v=>{d.message=v}}
  });
  Object.assign(service,{cableFloor:PLAZA,cableLength:Math.hypot(staff.socket.x-staff.reel.x,staff.socket.z-staff.reel.z)+1.4,cablePosts:[],
    bank:staff.reel,outlet:staff.socket,battery:{...staff.reel},installed:true,connected:false,rope:[],slack:0,taut:false,transfer:null,queuePlug:false,
    land:true,progress:[1]});
  attachSupply(service);
  d.plugFrom=null;
  function staffOpen(announce){
    staff.open=true;staff.gate.broken=true;
    if(announce){d.notice=3;d.message='Staff gate open · Backstage route to the meadow';globalThis.sound?.('heart');parkSave.save()}
  }
  function staffReset(){
    staff.open=false;staff.gate.broken=undefined;
    Object.assign(service,{connected:false,rope:[],taut:false});
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null}
  }
  // The switch is slide-park.js's power rocker: spin into it. Dead (no short cable plugged in) it
  // shakes yellow and says why; powered, the spin switches it on and opens the gate.
  function spinSwitch(p){
    const sw=staff.switch;
    if(Math.hypot(p.x-sw.x,p.z-sw.z)>2.35||Math.abs(p.y-sw.y)>1.2||d.carrying)return false;
    if(staff.open)return true;
    if(!service.connected){
      if(!sw.reject){sw.reject=.46;d.notice=2.5;d.message='Switch is dead · Plug the short cable into its socket';globalThis.sound?.('rail')}
      return true;
    }
    staffOpen(true);return true;
  }
  // E in the nook: the switch, the held short-cable plug, or taking the plug from its reel.
  function serviceInteract(p){
    if(d.carrying==='plug'&&d.plugFrom==='staff'){
      const was=service.connected;service.interact(p);
      if(service.connected&&!was){d.notice=3;d.message='Switch powered · Spin it to open the staff gate';parkSave.save()}
      return true;
    }
    if(d.carrying)return false;
    if(!service.connected&&Math.abs(p.y-PLAZA)<.65&&Math.hypot(p.x-staff.reel.x,p.z-staff.reel.z)<2.75){
      service.interact(p);
      if(d.carrying==='plug'){d.notice=2.2;d.message='Short cable · Plug it into the switch socket'}
      return true;
    }
    return false;
  }
  let stop='entry',available=true;
  const spawns={canopy:{x:origin+62,y:10,z:-76},coolant:{x:origin+133,y:20,z:-10},works:{x:origin+58,y:8,z:9},entry:{x:origin,y:PLAZA,z:74},hub:{x:origin,y:PLAZA,z:20},palm:{x:origin-70,y:12,z:-24},meadow:{x:origin-106,y:12,z:-25},outlet:{x:origin-108,y:12,z:-40},overlook:{x:station.endX,y:22,z:dockZ+3},terrace:{x:origin-112,y:22,z:-60},bank:{x:origin,y:BANK,z:-60}};
  // Test starts seed the same state as a played checkpoint. Keep the real
  // checkpoint in memory as well, including when browser storage is disabled.
  let savedRun=null,testing=null;
  const connected={cable:true},seated={...connected,gondola:true};
  const pumped={...seated,pumps:1},trip={...pumped,repairs:{mask:63}};
  const restored={...pumped,repairs:{mask:63,cleared:true,online:true}};
  // [recovery stop, progress, optional local position, camera yaw]
  const starts={
    entrance:['entry',{}],plaza:['hub',{}],
    staff:['hub',{},[-87,8,1]],rafts:['meadow',{},[-116.5,12,-21.6]],
    lift:['outlet',connected,null,.52],pond:['terrace',connected],
    gondola:['terrace',seated,[-117.5,22,-52],Math.PI],
    pump:['overlook',seated,null,2.14],
    slide:['overlook',pumped,[-136,22,7],Math.PI],
    works:['works',pumped,null,-Math.PI/2],
    climb:['works',trip,[134,8,15]],gallery:['coolant',trip,[133,20,-10],Math.PI/2],
    guard:['coolant',trip,[77,20,-11],Math.PI/2],
    control:['coolant',{...pumped,repairs:{mask:63,cleared:true}},[62,20,0],-Math.PI/2],
    powered:['hub',restored,[12,8,39],Math.PI],
    canopy:['canopy',restored,null,Math.PI],
    floats:['hub',{...restored,pumps:2},[0,8,-17]],bank:['bank',{...restored,pumps:2}]
  };
  d.inPlaza=p=>inHub(p.x-origin,p.z);
  d.aboard=(p,b)=>(b.contains?b.contains(p.x,p.z):b.radius?Math.hypot(p.x-b.x,p.z-b.z)<b.radius+.16:Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16)&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  pumpGallery(d,bed);
  // The turbine turns only once stage-one water has actually reached it.
  Object.defineProperty(d,'turbineOn',{get:()=>d.pumps>=1&&d.level>=LEVELS[1]-.01});
  function settle(level){
    d.level=level;water.surface=level;
    for(const b of floats)b.h=Math.max(b.rest,level+.1);
    palm.gate.broken=d.pumps<1?undefined:true;
    if(staff.stairGate)staff.stairGate.broken=palm.gate.broken;
    works.shutter.broken=d.turbineOn?true:undefined;
  }
  // Preserve the final Canopy crossing. The intermediate lip still
  // stands above the best unassisted jump chain from the pontoons.
  d.target=()=>d.pumps===1&&works.online?(works.shot>3.25?LEVELS[1]:3.75):LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,repairs:works.snapshot(),pumps:d.pumps,cable:d.connected,gondola:cell.installed,pond:chuteWave.snapshot(),staffCable:service.connected,staffGate:staff.open,canopy:{open:canopy.open}})}
  const parkSave=d.parkSave={
    get testing(){return testing},
    skip(id){
      if(!Object.hasOwn(starts,id))return;
      if(!testing)savedRun=snapshot();
      testing=id;
      const [stop,state]=starts[id];
      this.load(JSON.stringify({stop,pumps:0,...state}));
    },
    resumeSave(){
      if(!testing)return;
      testing=null;this.load(savedRun);savedRun=null;
    },
    load(raw){
      if(raw===undefined)try{raw=localStorage.getItem(key)}catch{available=false;return}
      chuteWave.restore();
      works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();canopyReset();
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry')stop=raw;
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2)){
          stop=s.stop;d.pumps=s.pumps;
          if(d.pumps)works.restore(s.repairs);
          else if(stop==='works')stop='hub';
          if(stop==='coolant'&&!works.tripped)stop=d.pumps?'works':'hub';
          // v0.28 saves stored a fitted battery; it powered the same lift the cable powers now.
          if(s.cable===true||s.battery===true){d.connected=true;d.restoreCable()}
          // The gondola battery sits above the cable-powered lift, so it needs the cable too.
          if(d.connected&&s.gondola===true)cell.installed=true;
          chuteWave.restore(s.pond,cell.installed);
          // The terrace and the outlet bank are only reachable by the powered route.
          if(stop==='overlook'&&!cell.installed)stop=d.connected?'terrace':'meadow';
          if((stop==='terrace'||stop==='outlet')&&!d.connected)stop='meadow';
          // v0.46 staff gate. Saves from before it that are already backstage or further (a
          // backstage checkpoint, a pump, the lift cable or the battery) get it open, so nobody is
          // locked out of progress they made; earlier saves meet the service-nook puzzle.
          const beyond=['meadow','outlet','terrace','overlook','bank'].includes(stop)||d.pumps>0||d.connected||cell.installed;
          if(s.staffCable===true||beyond)service.connected=true;
          if(s.staffGate===true||beyond)staffOpen(false);
          // v0.58 Canopy Court: only reachable once Filter Works is restored. A Pump 2 save (the old
          // plaza test valve, or the real one) has Canopy done: sluice open, basin full.
          if(stop==='canopy'&&!works.online)stop='hub';
          if(d.pumps>=2||s.canopy?.open===true){canopy.open=true;canopy.fill=1}
        }
      }
      settle(d.target());canopySettle();
    },
    save(){if(testing)return;try{localStorage.setItem(key,snapshot())}catch{available=false}},
    mark(id){if(stop!==id){stop=id;this.save()}},
    tick(p){
      if(p.vy!==0)return;
      if(stop!=='hub'&&p.y===PLAZA&&d.inPlaza(p))this.mark('hub');
      if(d.aboard(p,palm.deck))this.mark('palm');
      if(d.aboard(p,hillside.meadow)||d.aboard(p,hillside.near))this.mark('meadow');
      if(d.connected&&d.aboard(p,hillside.far))this.mark('outlet');
      if(d.connected&&d.aboard(p,hillside.terrace))this.mark('terrace');
      if(cell.installed&&d.aboard(p,overlook))this.mark('overlook');
      if(works.tripped&&d.aboard(p,works.deck))this.mark('coolant');
      if(d.turbineOn&&d.aboard(p,works.hall))this.mark('works');
      if(d.aboard(p,bank))this.mark('bank');
      if(works.online&&d.aboard(p,canopy.deck))this.mark('canopy');
    },
    get stop(){return stop},
    get label(){return {canopy:'Canopy Court',coolant:'Coolant gallery',works:'Filter Works',entry:'Greybox entrance',hub:'Greybox plaza',palm:'Greybox Palm River',meadow:'Greybox chute meadow',outlet:'Greybox chute far bank',overlook:'Greybox pump deck',terrace:'Greybox upper terrace',bank:'Greybox far bank'}[stop]+(available?'':' · Session only')}
  };
  // A cable in hand is never saved: a reset or reload reels it back in. A plugged-in
  // cable stays plugged.
  function unplug(){Object.assign(d,{connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false})}
  function reelIn(){
    if(d.plugFrom==='staff'){d.carrying=null;d.plugFrom=null;if(!service.connected)service.rope=[]}
    if(d.carrying==='battery'||d.toss)batteryHome();
    if(!d.connected)unplug();else{d.carrying=d.transfer=null}
  }
  function parkLift(){
    car.x=stop==='overlook'?station.endX:station.startX;
    car.z=car.goal=stop==='overlook'?station.end:station.start;
    car.elapsed=car.dwell=car.idle=0;car.armed=true;car.passenger=false;
    lift.h=lift.goal=lift.low;lift.dwell=lift.idle=0;lift.armed=true}
  d.clear=()=>{canopyReset();chuteWave.restore();works.restore();stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();staffReset();d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;settle(0);parkLift();parkSave.save()};
  d.placeTestStart=p=>{
    const [,,position,yaw=0]=starts[testing];
    if(position){const [x,y,z]=position;Object.assign(p,{x:origin+x,y,z})}
    return yaw;
  };
  d.reset=function(p,active){
    works.release();chuteWave.settle();
    this.active=active;d.pumps=Math.min(d.pumps,2);settle(d.target());d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.transit=null;reelIn();parkLift();
    if(active)Object.assign(p,spawns[stop]);
  };
  // Pumps fill in order. Pump 2 before pump 1 is refused with a readable message.
  d.pump=n=>{
    if(n<=d.pumps)return false;
    if(n===1&&(!d.connected||!cell.installed)){
      d.notice=2;d.message=d.connected?'Power the gondola with the reed battery':'Connect the lift cable first';return false;
    }
    if(n===2&&d.pumps<1){d.reject=1.2;d.notice=2;d.message='Pump 1 at Palm River first';return false}
    if(n===2&&canopy.fill<1){d.reject=1.2;d.notice=2.4;d.message=canopy.open?'Pump 2 priming · Wait for the basin to fill':'Pump 2 dry · Open the creek sluice to prime it';return false}
    d.pumps=n;d.notice=3;
    d.message=n===1?'Pump 1 on · Slide running · Gap part-filling':'Pump 2 on · Floats rising · Cross the gap';
    palm.gate.broken=true;staff.stairGate.broken=true;
    globalThis.sound?.('heart');parkSave.save();return true;
  };
  function useValve(p){
    const v=valves.find(v=>Math.hypot(p.x-v.x,p.z-v.z)<2.4&&Math.abs(p.y-v.y)<1.2);
    if(v)d.pump(v.n);
  }
  const near=(p,o,r)=>Math.hypot(p.x-o.x,p.z-o.z)<r&&Math.abs(p.y-o.y)<1.2;
  // E: the shared supply first (take the cable, plug it in, or let it reel back), then
  // the pump valves.
  d.interact=p=>{
    if(d.toss||works.shot)return;
    if(works.interact(p)||serviceInteract(p))return;
    // The gondola battery first: seat or set it down while held, or pick it up.
    if(d.carrying==='battery'||!cell.installed&&!d.carrying&&Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55){
      const seated=cell.installed;cell.interact(p);
      if(d.carrying==='battery'&&chuteWave.release())globalThis.sound?.('rail');
      if(cell.installed&&!seated){d.notice=3;d.message='Battery seated · Gondola powered';parkSave.save()}
      return;
    }
    const was=[d.carrying,d.connected,d.notice];
    supplyInteract(p);
    if(d.connected&&!was[1]){
      d.notice=3;d.message='Cable plugged in · Lift powered';parkSave.save();return;
    }
    if(d.carrying===was[0]&&d.connected===was[1]&&d.notice===was[2])useValve(p);
  };
  d.spin=p=>{if(!works.spin(p)&&!spinSwitch(p))useValve(p)};
  {
    const raftLimit=d.limitCable;
    d.limitCable=(p,dt)=>works.held?works.held.limitCable(p,dt):d.plugFrom==='staff'?service.limitCable(p,dt):raftLimit(p,dt);
  }
  const inside=(w,p)=>(w.contains?w.contains(p.x,p.z):Math.abs(p.x-w.x)<=w.w/2&&Math.abs(p.z-w.z)<=w.d/2)&&p.y>=w.h-.001;
  d.waterAt=p=>water.surface>.05&&inside(water,p)?water:inside(runout,p)?runout:inside(wave,p)?wave:inside(reeds.water,p)?reeds.water:null;
  // Let the current carry the player downstream before the reel takes up slack.
  const mix=(a,b,t)=>a+(b-a)*t;
  const ch=hillside.chute;
  function inChute(p){const x=p.x-origin;return x>ch.flat.x0&&x<ch.x1&&p.z>ch.z0&&p.z<ch.z1&&p.y<ch.top-.5&&
    !ch.rafts.some(r=>r.loaded&&!r.broken&&d.aboard(p,r))}
  function wash(p,dt){
    if(!d.washing){
      const x=p.x-origin,lane=ch.lanes.reduce((a,l)=>Math.abs(l.z-p.z)<Math.abs(a.z-p.z)?l:a);
      const tether=d.carrying==='plug';
      const drift=.68;
      const downstream=Math.min(ch.outlet.x0-.55,x+lane.flow*drift);
      const shore=ch.z1+1.9;
      const towardReel=(shore-p.z)/(reel.z-p.z);
      const land=tether?mix(downstream,reel.x-origin,towardReel):downstream;
      d.washing={x:p.x,y:p.y,z:p.z,t:0,tether,drift,duration:drift+.64,
        downstream:origin+downstream,land:origin+Math.min(ch.flat.x1-1.5,land),shore};
      globalThis.sound?.('splash');
    }
    const w=d.washing;
    w.t=Math.min(w.duration,w.t+dt);
    ch.clock+=dt;ch.place(dt);
    if(w.t<w.drift){
      p.x=mix(w.x,w.downstream,w.t/w.drift);
      p.y=mix(w.y,ch.surface-.32,ease(w.t/.2));
    }else{
      if(w.t-dt<w.drift&&w.tether)globalThis.sound?.('rail');
      const t=(w.t-w.drift)/(w.duration-w.drift);
      const pull=w.tether?1-(1-t)**3:ease(t);
      p.x=mix(w.downstream,w.land,pull);
      p.z=mix(w.z,w.shore,pull);
      p.y=mix(ch.surface-.32,ch.top,pull)+4*2.55*t*(1-t);
      p.face=Math.atan2(w.land-(w.downstream),w.shore-w.z);
    }
    if(w.tether){
      d.limitCable(p,dt);
      // Reel in the loose loops for the tug, then pay them out again on shore.
      const tension=ease((w.t-.38)/.3)*ease((w.duration-w.t)/.22);
      if(tension)for(let i=1;i<d.rope.length-1;i++){
        const n=d.rope[i],u=i/(d.rope.length-1);
        n.px=n.x=mix(n.x,mix(reel.x,p.x,u),tension);
        n.py=n.y=mix(n.y,mix(reel.y+.82,p.y+.8,u),tension);
        n.pz=n.z=mix(n.z,mix(reel.z,p.z,u),tension);
      }
    }
    if(w.t>=w.duration)d.washing=null;
    return 'rescue';
  }
  // Measure distance to the edge, then aim far enough inside to land safely.
  const inReeds=p=>reeds.water.contains(p.x,p.z)&&p.y<reeds.water.surface+.05;
  function closestDry(p){
    const terrace=hillside.terrace,edge=terrace.z-terrace.d/2;
    const x=Math.max(terrace.x-terrace.w/2+1,Math.min(terrace.x+terrace.w/2-1,p.x));
    let best={x,z:edge+1.15},gap=Math.hypot(x-p.x,edge-p.z);
    for(const s of dry){
      const dx=p.x-s.x,dz=p.z-s.z,dist=Math.hypot(dx,dz);
      if(dist-s.radius>=gap)continue;
      const k=(s.radius-1)/Math.max(.01,dist);
      best={x:s.x+k*dx,z:s.z+k*dz};gap=dist-s.radius;
    }
    return best;
  }
  function tossBattery(dt){
    const t=d.toss;if(!t)return;
    t.age+=dt;
    const b=cell.battery,h=reeds.pedestal,low=reeds.water.surface-.77;
    if(t.age<.18){
      b.y=mix(t.y,low,ease(t.age/.18));b.x=t.x;b.z=t.z;
    }else if(t.age<.52){
      b.x=t.x+.105*Math.sin(t.age*104);b.z=t.z+.08*Math.sin(t.age*86);
      b.y=low+.07*Math.sin(t.age*96);
    }else{
      const u=clamp((t.age-.52)/.82);
      b.x=mix(t.x,h.x,ease(u));b.z=mix(t.z,h.z,ease(u));
      b.y=mix(low,h.y,u)+4.7*4*u*(1-u);
      if(u===1)batteryHome();
    }
    d.zap=ease((t.age-.1)/.1)*ease((.82-t.age)/.36);
  }
  function zap(p,dt){
    if(!d.zapping){
      d.zapping={t:0,x:p.x,y:p.y,z:p.z,to:closestDry(p)};
      d.toss={x:p.x,y:p.y+.32,z:p.z,age:0};
      d.carrying=d.transfer=null;d.notice=2.3;d.message='Zap! Battery returning · Keep it dry';
      globalThis.sound?.('splash');
    }
    const z=d.zapping;
    if(z.t<.18&&z.t+dt>=.18)globalThis.sound?.('slam');
    z.t+=dt;tossBattery(dt);
    const u=clamp((z.t-.18)/.72);
    p.x=mix(z.x,z.to.x,ease(u));p.z=mix(z.z,z.to.z,ease(u));
    p.y=mix(z.y,hillside.terrace.h,u)+2.55*4*u*(1-u);
    if(u===1)d.zapping=null;
    return 'rescue';
  }
  // Horizontal lift. Board from a grounded stance. The cabin stays
  // at arrival until the passenger leaves. An empty cabin can be called from either bank.
  // Integrate near-constant acceleration, rounding off the first and
  // last 20% so there is no sudden kick at departure or cruise speed.
  // Units are seconds at cruise speed. Mirror the ramp for braking.
  function cabinDistance(t,ramp){
    if(t>=ramp)return t-ramp/2;
    const edge=.20*ramp,accel=1/(ramp-edge);
    const u=Math.min(t,ramp-t);
    const d=u<edge?accel*u*u*u/(6*edge):accel*(u*(u-edge)/2+edge*edge/6);
    return t<=ramp/2?d:t-ramp/2+d;
  }
  function moveCabin(p,dt){
    if(!cell.installed||!d.connected)return;
    const {start,end,duration,rampTime}=station;
    const far=d.aboard(p,hillside.terrace),home=d.aboard(p,overlook);
    const aboard=d.aboard(p,car)&&!far&&!home;
    if(aboard){car.idle=0;car.dwell+=dt}
    else{car.dwell=0;car.idle+=dt;if(car.idle>.25&&car.z===car.goal)car.armed=true}
    if(car.z===car.goal){
      car.elapsed=0;
      if(aboard&&car.armed&&car.dwell>.65){
        car.goal=car.z===start?end:start;car.armed=false;globalThis.sound?.('rail');
      }else if(!aboard&&car.idle>2){
        if(far)car.goal=start;
        if(home)car.goal=end;
      }
    }
    const before=car.z,beforeX=car.x;
    if(before!==car.goal){
      car.elapsed=Math.min(duration,car.elapsed+dt);
      const t=Math.min(car.elapsed,duration-car.elapsed);
      const fraction=cabinDistance(t,rampTime)/(duration-rampTime);
      const from=car.goal===end?start:end;
      car.z=car.elapsed<=duration/2?from+(car.goal-from)*fraction:car.goal+(from-car.goal)*fraction;
      car.x=station.startX+(station.endX-station.startX)*(car.z-start)/(end-start);
    }
    // Preserve takeoff momentum over the car, never steer a fall back onto it.
    car.passenger=aboard||(car.passenger&&p.y>car.h&&Math.abs(p.x-beforeX)<car.w/2&&Math.abs(p.z-before)<car.d/2);
    if(car.passenger){p.x+=car.x-beforeX;p.z+=car.z-before}
  }
  d.conduit=(p,dt)=>{
    const transport=works.transport(p,dt);
    if(transport)return transport;
    if(d.zapping||!d.sliding&&!d.washing&&d.active&&d.carrying==='battery'&&inReeds(p))return zap(p,dt);

    if(d.washing||!d.sliding&&d.active&&inChute(p))return wash(p,dt);
    if(!d.sliding){
      if(!(d.active&&d.pumps>=1&&d.aboard(p,palm.pad)))return false;
      // The original plunge owns demo.ride. Palm exposes its own ride to the same camera.
      globalThis.sound?.('skim');
      d.sliding={s:0,x:p.x,y:p.y,z:p.z};d.transit={slide:true,arrived:true,spill:true,age:5};
    }
    const r=d.sliding;
    const speed=slide.speed*(.42+.58*clamp(r.s/22));
    r.s=Math.min(slide.length,r.s+speed*dt);
    const at=slide.path(slide.ride);
    // Ease from the actual point of contact to the middle of the trough.
    const blend=clamp(r.s/3);
    const entry=1-blend*blend*(3-2*blend);
    const start=slide.track[0];
    p.x=at.x+(r.x-start.x)*entry;p.y=at.y+(r.y-start.y)*entry;p.z=at.z+(r.z-start.z)*entry;
    p.face=at.face;
    if(r.s>=slide.length){d.sliding=d.transit=null;return 'skim'}
    return true;
  };
  d.liftLock=()=>true;
  d.advance=(p,dt)=>{
    d.notice=Math.max(0,d.notice-dt);d.reject=Math.max(0,d.reject-dt);
    const goal=d.target(),wasOn=d.turbineOn;
    if(d.level!==goal){
      const next=d.level<goal?Math.min(goal,d.level+dt*(works.shot ? .38 : 1.6)):Math.max(goal,d.level-dt*1.6);
      const carried=floats.filter(b=>d.aboard(p,b));
      settle(next);
      for(const b of carried)p.y=b.h;
    }
    if(!wasOn&&d.turbineOn){
      d.notice=3;d.message='Turbine spinning · Filter Works open (east)';globalThis.sound?.('heart');
    }
    if(d.turbineOn)turbine.spin+=dt*1.8;
    if(d.turbineOn){
      works.advance(p,dt);
      if(works.moveLine(p,dt)==='crush')return 'crush';
    }
    chuteWave.tick(dt);
    tossBattery(dt);
    d.updateSupply(p,dt);
    if(service.connected)service.updateSupply(p,dt);
    staff.switch.reject=Math.max(0,staff.switch.reject-dt);
    // Rafts drift in their lanes; a rider moves with the raft under them.
    const raft=ch.rafts.find(r=>!r.broken&&d.aboard(p,r)),before=raft?.x;
    ch.clock+=dt;ch.place(dt,raft);
    // The outlet housing stops a rider at its face: the raft slips on beneath it and out
    // from under him, and the fall washes him back. A raft that just wrapped carries no one.
    if(raft){
      const step=raft.x-before,next=p.x+step-origin;
      if(!raft.broken)p.y=raft.h;
      if(Math.abs(step)<1&&next>ch.flat.x0+.4&&next<ch.outlet.x0-.5)p.x+=step;
    }
    moveCabin(p,dt);
    // Lift: powered, it travels to the other end half a second after someone steps on.
    // A rider must step off before it will travel again; left at the top for two seconds,
    // it comes home to the meadow. Riders are carried.
    // The lift shares a thin seam with the meadow and terrace; a player on the terrace
    // edge is not a rider, so it can't be pulled down with the lift.
    const riding=d.aboard(p,lift)&&!(p.y>=hillside.terrace.h-.01&&d.aboard(p,hillside.terrace));
    runLift(lift,p,dt,d.connected,riding);
    // v0.58 hub lift: the same routine, powered once Filter Works is back online.
    runLift(canopy.lift,p,dt,works.online,d.aboard(p,canopy.lift),8);
    canopyTick(p,dt);
  };
  // Powered lifts: a rider standing still for half a second sends it to the other end; it won't
  // travel again until the rider steps off; left empty at the top it comes home. Riders are carried.
  function runLift(L,p,dt,powered,riding,speed=3.2){
    if(!powered)return;
    if(riding){L.dwell+=dt;L.idle=0}else{L.dwell=0;L.idle+=dt;L.armed=true}
    if(L.h===L.goal){
      if(riding&&L.armed&&L.dwell>.5){L.goal=L.h<=L.low?L.high:L.low;L.armed=false}
      else if(!riding&&L.h>=L.high&&L.idle>2)L.goal=L.low;
    }
    const next=L.goal>L.h?Math.min(L.goal,L.h+dt*speed):Math.max(L.goal,L.h-dt*speed);
    if(next!==L.h){L.h=next;if(riding)p.y=L.h}
  }
  d.objective=p=>{
    if(d.notice)return [d.message,null];
    {
      // v0.58 Canopy Court and its lift and bridge.
      const C=canopy,lx=p.x-origin;
      if(d.aboard(p,C.lift))return works.online?[C.lift.h>=C.lift.high-.01?'Step onto the Canopy bridge':'Hub lift · Stand still to ride',null]:['Hub lift · No power · Restore Filter Works',works.hall];
      if(p.y>20.5&&C.bridges.some(b=>d.aboard(p,b)))return ['Canopy bridge · Over the plaza to the tower',C.tower];
      if(lx>36&&lx<48&&p.z<-13&&p.z>-80&&p.y>9.5&&p.y<15)return ['Canopy return · Drop to the plaza',null];
      if(lx>47&&lx<151&&p.z<-34&&p.z>-129){
        if(d.pumps>=2)return ['Pump 2 on · Hub gap filling · Return gate open (west)',C.returnGate];
        if(C.fill>=1)return [Math.hypot(p.x-valves[1].x,p.z-valves[1].z)<2.4?'Spin · Pump 2':'Basin full · Cross the floats to Pump 2',valves[1]];
        if(C.open)return ['Creek running · Basin filling…',C.basin];
        if(Math.hypot(p.x-C.sluice.x,p.z-C.sluice.z)<2.4)return ['Spin · Open the creek sluice',C.sluice];
        if(p.y>20.5)return ['Canopy Court · Down the stairs',C.deck];
        return ['Pump 2 is dry · Open the creek sluice (north)',C.sluice];
      }
    }
    if(d.sliding)return ['Palm River · Splashdown ahead',null];
    const inGap=p.y<PLAZA-.5&&p.z< -22&&p.z> -50.5&&Math.abs(p.x-origin)<40;
    if(inGap){
      if(d.pumps===2)return ['Hop onto a float',floats[0]];
      const riding=floats.some(b=>d.aboard(p,b));
      const text=riding?'Floats too low · Back via the yellow steps':d.level>.05?'Swim to the yellow steps · Hop out':'Climb the yellow steps';
      return [text,{x:origin+20.5,z:-24}];
    }
    if(d.aboard(p,bank)||p.z< -50.5&&Math.abs(p.x-origin)<40)return ['Far bank · Aqueduct path is the next slice',null];
    const local=p.x-origin;
    if(local>50)return works.hint(p);
    if(inside(runout,p)&&p.y<PLAZA-.2)return [p.y>6.5?'Wade up the shallows to the plaza':'Swim to the shallows · Wade out or hop out',null];
    if(inside(wave,p)&&p.y<PLAZA-.2)return ['Wave pool · Swim to the beach or hop out',null];
    // Lower Palm River ascent, west of the short path.
    const H=hillside,onRaft=ch.rafts.some(r=>!r.broken&&d.aboard(p,r));
    if(d.washing)return [d.washing.tether?'Cable reeling in · Hold on!':'Washed back to the start bank',null];
    if(d.aboard(p,car)&&!d.aboard(p,overlook)&&!d.aboard(p,H.terrace)){
      if(!cell.installed)return ['Gondola needs a battery · Return to the terrace',station.pad];
      if(car.z!==car.goal)return ['Gondola · Cross above the rafts',null];
      if(!car.armed)return car.z===station.end?['Step off toward Pump 1',valves[0]]:['Step off onto the terrace',station.pad];
      return ['Gondola · Stand to ride',null];
    }
    if(onRaft&&p.x-origin>ch.flat.x1-3.5)return ['Low clearance ahead · Hop off the raft',null];
    if(d.carrying==='battery'){
      if(Math.hypot(p.x-station.seat.x,p.z-station.seat.z)<2.6&&p.y>21.5)return ['E · Seat the battery',station.seat];
      return [(reeds.water.contains(p.x,p.z)||p.z< -65?'Keep it dry · Stones back to the terrace':'Carry the battery to the gondola')+' · Single jump while carrying',station.seat];
    }
    if(p.y>17&&p.z< -64.6&&local< -99){
      if(cell.installed)return ['Gondola powered · Back to the terrace',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55)return ['E · Pick up the battery',cell.battery];
      return [p.y<21.9?'Reed pool · Swim or hop to the battery':'Reed pool · Hop the stones to the battery',cell.battery];
    }
    if(d.carrying==='plug'&&d.plugFrom!=='staff'){
      if(Math.hypot(p.x-d.outlet.x,p.z-d.outlet.z)<1.85)return ['E · Plug in the cable',d.outlet];
      if(d.taut)return ['Cable taut · Not that way',d.outlet];
      return [(onRaft?'Raft to raft · Lift outlet on the far bank':'Carry the cable across the flat section')+' · Single jump while carrying',d.outlet];
    }
    if(d.aboard(p,lift))return d.connected?['Lift · Hold still to ride',null]:['Lift needs power · Bring the cable across',d.reel];
    if(d.aboard(p,overlook)||local< -108&&p.y>=22&&p.z>dockZ-1){
      return d.pumps?['Slide running · Ride back to the plaza',palm.pad]:['Palm River · Spin the pump',valves[0]];
    }
    if(local< -96&&p.y>21.5){
      if(cell.installed)return car.z===station.start?['Gondola powered · Step aboard',car]:['Gondola returning · Wait at the edge',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96)return ['E · Pick up the battery',cell.battery];
      return [cell.battery.z< -64?'Gondola needs a battery · Reed pool to the south':'Gondola needs a battery · Bring it back',cell.battery];
    }
    // Guest meadow (south of the dividing wall): the slide stairs and, before them, the staff route.
    if(local< -108&&p.z>-6&&p.y>11.9&&p.y<18){
      if(d.pumps>=1)return ['Palm Slide stairs open · Up to the slide',staff.stairGate];
      return staff.open?['Slide stairs closed · Staff route up the slope',H.slope]:['Slide stairs closed · Staff Only route via the service nook',staff.nook];
    }
    if(d.aboard(p,H.grove))return ['Back to the rafts · Return to checkpoint to retry',H.meadow];
    if(local< -98&&p.y>11.9&&p.y<12.5&&p.z< -10){
      if(d.connected)return [p.z<ch.z0?'Lift powered · Ride up':'Lift powered · Cross the chute to the lift',lift];
      if(Math.hypot(p.x-d.reel.x,p.z-d.reel.z)<2.75)return ['E · Take the cable',d.reel];
      return [onRaft||p.z<ch.z1?'Bring the cable from the reel':'Service chute · Take the cable from the reel',d.reel];
    }
    if(d.carrying==='plug'&&d.plugFrom==='staff'){
      if(Math.hypot(p.x-staff.socket.x,p.z-staff.socket.z)<1.85)return ['E · Plug in the short cable',staff.socket];
      return [(service.taut?'Short cable taut · ':'')+'Plug it into the switch socket',staff.socket];
    }
    if(!staff.open&&local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z<ch.z0)){
      if(Math.hypot(p.x-staff.switch.x,p.z-staff.switch.z)<2.35)return service.connected?['Spin · Switch on the staff gate',staff.switch]:['Switch is dead · Power it from the reel',staff.reel];
      if(service.connected)return ['Switch powered · Spin it to open the staff gate',staff.switch];
      if(local< -84&&local> -96&&p.z< -8.5)return Math.hypot(p.x-staff.reel.x,p.z-staff.reel.z)<2.75?['E · Take the short cable',staff.reel]:['Service nook · Take the short cable',staff.reel];
      return ['Staff Only · Power the gate from the service nook',staff.nook];
    }
    if(local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z<ch.z0))return ['Palm River trail · Follow the hillside',p.z>-3?H.slope:H.meadow];
    if(local< -50&&p.y>11.9){
      return ['Back down the slope · Follow the trail west',{x:origin-69,z:1}];
    }
    if(d.pumps===0)return ['Dry gap · Pump 1 is west at Palm River',local< -50?H.slope:{x:origin-48,z:1}];
    if(d.pumps===1){
      if(!d.turbineOn)return ['Gap filling…',null];
      if(works.online)return d.pumps>=2?['Hub gap full · Cross on the floats',floats[0]]:['Hub lift powered · Ride up to Canopy Court',canopy.lift];
      return ['Part full · Floats too low · Filter Works open (east)',{x:origin+48,z:9}];
    }
    return ['Floats up · Cross the gap',floats[0]];
  };
  function idle(){}
  Object.assign(d,{press:idle,landedInWater:idle});
  d.constrain=(p,startZ,dt)=>{if(d.active)d.limitCable(p,dt)};
  // v0.58 Canopy Court (loop 3, first playable). Local coordinates. The hub lift rises at its reserved
  // foot (12,46); a railed bridge crosses over the plaza and the north-east rim, clear of Filter
  // Works, to a tower; stairs come down to low shade decks, timber bridges and rock landforms over
  // shallow water. The creek sluice fills a walled basin, lifting its floats into a path to Pump 2,
  // which only runs primed. Pump 2 raises the hub gap; a return boardwalk then opens to an overlook
  // ledge through the plaza's north-east rim (a one-way drop). Everything else around is void; the
  // reserve east of x 150 stays closed for the future Canopy arena.
  const canopy=d.canopy={open:false,fill:0,bridges:[],rails:[]};
  const lift2=canopy.lift=bed(12,46,5,5,PLAZA,'hubLift',1);
  Object.assign(lift2,{low:PLAZA,high:36,goal:PLAZA,dwell:0,idle:0,armed:true});
  // Sloped bridge strip from a to b (local [x,z]) at heights h0..h1, level for 0.8 at each end.
  function strip(a,b,half,h0,h1,kind){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz,across=(x,z)=>-(x-a[0])*uz+(z-a[1])*ux;
    const x0=Math.min(a[0],b[0])-half-1,x1=Math.max(a[0],b[0])+half+1,z0=Math.min(a[1],b[1])-half-1,z1=Math.max(a[1],b[1])+half+1;
    const deck=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1),kind,(x,z)=>{const u=along(x,z);return u>=0&&u<=L&&Math.abs(across(x,z))<half},.6);
    // Level for 0.8 at each end: flat before any neighbour's 0.16 collision edge starts.
    deck.topAt=(X,Z)=>h0+(h1-h0)*clamp((along(X-origin,Z)-.8)/(L-1.6));
    for(const side of [-1,1]){
      const rail=shaped((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,Math.max(h0,h1)+1.2,'bridgeRail',(x,z)=>{const u=along(x,z),v=across(x,z)*side;return u>=.8&&u<=L-.8&&v>=half&&v<half+.25},Math.abs(h0-h1)+1.6);
      // Solid only over the rail's own height band along the slope, so nothing below is walled off.
      rail.topAt=(X,Z)=>deck.topAt(X,Z)+1.2;rail.noClimb=true;canopy.rails.push(rail);
    }
    Object.assign(deck,{a,b,half,h0,h1,L});return deck;
  }
  canopy.bridges=[strip([12,43.4],[36,-2],1.5,36,30,'hubBridge'),strip([36,-2],[60.5,-40],1.5,30,22,'hubBridge')];
  canopy.tower=bed(62,-44,8,8,22,'canopyTower');
  canopy.stairs=bed(62,-59,6,22,22,'canopyStairs');
  canopy.stairs.topAt=(X,Z)=>22-12*clamp((-48-Z-.3)/21.4);
  canopy.floor=bed(99,-82,102,92,6,'canopyFloor');
  canopy.deck=bed(62,-76,12,12,10,'canopyDeck',1.2);
  canopy.landform=bed(93.5,-83,17,26,10,'canopyRock');
  canopy.walk=[bed(76.5,-76,17,4,10,'canopyBridge',.8),bed(102.5,-93.5,3,3,10,'canopyBridge',.8)];
  canopy.sluiceDeck=bed(108,-94.5,8,6,10,'canopyDeck',1.2);
  canopy.hill=bed(118,-112,28,24,16,'canopyRock');
  canopy.island=bed(136,-76,14,16,10,'canopyRock');
  canopy.sluice={x:origin+111,y:10,z:-94.5,spin:0};
  // Walled basin: water from 3 (unprimed) to 9.2 (primed); four floats rise from 3.1 to 9.3.
  canopy.basin={x:origin+115,z:-76,w:24,d:22,h:2,surface:3,kind:'canopyBasin',contains:(X,Z)=>Math.abs(X-origin-115)<12&&Math.abs(Z+76)<11};
  bed(115,-76,24,22,2,'canopyBasinFloor');
  canopy.walls=[bed(102.5,-76,1,24,9.8,'canopyWall'),bed(127.5,-76,1,24,9.8,'canopyWall'),bed(115,-87.5,26,1,9.8,'canopyWall'),bed(115,-64.5,26,1,9.8,'canopyWall')];
  canopy.floats=[106,112.4,118.8,125.2].map(x=>Object.assign(bed(x,-76,3.4,3.4,3.1,'canopyFloat',.9),{rest:3.1}));
  // A ladder out of the basin up its west wall (the v0.57 ladder routine).
  d.ladders=[...(d.ladders||[]),{x:origin+103,z:-70,nx:1,nz:0,half:.8,y0:2,y1:9.8}];
  // Shallow-water rim, a closed arena boundary to the east, and the return route.
  canopy.rim=[bed(47.8,-54.9,.4,37.8,13,'canopyRim'),bed(47.8,-103.1,.4,49.8,13,'canopyRim'),bed(99,-127.8,102,.4,13,'canopyRim'),
    bed(150.2,-82,.4,92,18,'canopyRim'),bed(76,-35.8,56,.4,13,'canopyRim'),bed(127,-35.8,46,.4,13,'canopyRim')];
  canopy.returnGate=bed(55.2,-76,.4,4,16,'returnGate');
  canopy.boardwalk=[bed(51.5,-76,9,4,10,'canopyBoardwalk',.8),strip([45,-74.2],[45,-23.6],2,10,14,'canopyBoardwalk')];
  canopy.boardwalk.push(bed(45,-76,4,4,10,'canopyBoardwalk',.8));
  canopy.overlook=bed(41.5,-18.5,11,11,14,'canopyOverlook');
  // Low guard rails on the first boardwalk piece.
  for(const z of [-78.2,-73.8])canopy.rails.push(bed(51.5,z,8,.3,11.2,'bridgeRail',2));
  function canopyReset(){canopy.open=false;canopy.fill=0;canopy.sluice.spin=0;canopySettle()}
  function canopySettle(){
    const B=canopy.basin;B.surface=3+(9.2-3)*canopy.fill;
    for(const f of canopy.floats)f.h=Math.max(f.rest,B.surface+.1);
    canopy.returnGate.broken=d.pumps>=2?true:undefined;
  }
  function canopyTick(p,dt){
    canopy.sluice.spin+=canopy.open?dt*1.6:0;
    const carried=canopy.floats.filter(f=>d.aboard(p,f));
    if(canopy.open&&canopy.fill<1){
      canopy.fill=Math.min(1,canopy.fill+dt/6);canopySettle();for(const f of carried)p.y=f.h;
      if(canopy.fill===1){d.notice=3;d.message='Basin full · Pump 2 primed';globalThis.sound?.('heart');parkSave.save()}
    }else canopySettle();
  }
  // Spin the sluice wheel (like the pump valves) to open the creek.
  {
    const spinValve=d.spin;
    d.spin=p=>{
      const S=canopy.sluice;
      if(!canopy.open&&Math.hypot(p.x-S.x,p.z-S.z)<2.4&&Math.abs(p.y-S.y)<1.2){
        canopy.open=true;d.notice=3;d.message='Sluice open · Creek running into the basin';globalThis.sound?.('heart');parkSave.save();return;
      }
      spinValve(p);
    };
  }
  {
    const baseWater=d.waterAt,inBasin=p=>canopy.basin.contains(p.x,p.z)&&p.y>=canopy.basin.h-.001;
    d.waterAt=p=>inBasin(p)?canopy.basin:baseWater(p);
  }
  {
    const baseReset=d.reset;
    d.reset=function(p,active){baseReset.call(this,p,active);canopySettle();lift2.h=lift2.goal=lift2.low;lift2.dwell=lift2.idle=0;lift2.armed=true};
  }
  settle(0);canopySettle();
  return d;
}

// The level supplies the mouth, patrol routes and entrance timings. Allocate
// each enemy once so reloads and retries cannot add a second wave.
function patrolEntrance(mouth,guards,save){
  let released=false,clock=0;
  const entrance={mouth,guards,
    get released(){return released},
    get age(){return clock},
    snapshot(){return {released,cleared:guards.map(e=>!!e.cleared)}},
    restore(state,complete=false){
      released=complete||state?.released===true;
      guards.forEach((e,i)=>{e.cleared=state?.cleared?.[i]===true||(!state&&complete)});
      this.settle();
    },
    settle(){
      clock=released?Infinity:0;
      for(const e of guards){
        e.dead=e.cleared||!!e.delay&&!released;
        e.defeatedAt=-Infinity;e.entering=false;e.safeUntil=0;
        e.launchX=e.launchZ=0;
      }
    },
    release(){
      if(released)return false;
      released=true;clock=0;save();return true;
    },
    tick(dt){
      if(!released||!Number.isFinite(clock))return;
      clock+=dt;
      for(const e of guards){
        if(!e.delay||e.cleared||!e.dead||clock<e.delay)continue;
        e.dead=false;e.entering=true;e.path=e.phase;e.travel=0;e.generation=(e.generation||0)+1;
        globalThis.sound?.('jet');
      }
    },
    // The patrol is already posed at its first step. Blend it out of the
    // chute to that exact spot, then let normal movement take over.
    launch(e){
      const u=Math.min(1,(clock-e.delay)/e.duration);
      e.x=mouth.x+(e.x-mouth.x)*u;
      e.z=mouth.z+(e.z-mouth.z)*u;
      e.y=mouth.y+(e.y-mouth.y)*u+12*u*(1-u);
      e.heading=Math.atan2(e.home.x-mouth.x,e.home.z-mouth.z);
      if(u===1){e.entering=false;e.generation++;return true}
      return false;
    }
  };
  for(const e of guards){
    e.entrance=entrance;
    e.onDefeat=()=>{e.cleared=true;save()};
  }
  entrance.restore();
  return entrance;
}


// Pump gallery. Coordinates here are relative to the plaza, except for supply
// anchors and enemies, which use the controller's world coordinates.
function pumpGallery(d,bed){
  const w=d.works,O=d.origin;
  const block=(x,z,width,depth,h,kind='pumpWall',base=0)=>bed(x,z,width,depth,h,kind,h-base);
  const notice=(message,sfx='heart')=>{
    d.message=message;d.notice=2.6;globalThis.sound?.(sfx);
  };
  const glass=(...args)=>block(...args,31,'pumpGlass',20);
  const gate=(...args)=>block(...args,31,'pumpGate',20);
  // Hall, pump floor, retaining plinth and upper maintenance gallery.
  block(58,1,14,6,19.5);block(58,17,14,6,25);
  block(104,9,78,10,8,'works');
  block(104,22,78,16,8,'works');block(104,-1,78,10,8,'works');
  block(104,31,82,2,33);
  block(104,-23,82,2,33);block(59,-23,12,2,33);
  block(54,-9,2,26,32);block(64,22,2,16,29);block(64,1,2,6,19.5);
  w.deck=block(99,-14,88,16,20,'pumpDeck');
  block(69.5,-1,9,10,20,'pumpDeck');
  block(60,-1,10,10,20,'pumpDeck');
  // A glass-walled control cabin looks down the line. Its south door
  // opens over the original entry hall for a short one-way drop.
  glass(74,-1,1,10);glass(69,4,10,1);glass(56,4,2,1);
  w.exit=gate(60.5,4,7,1);
  block(69.5,-6,10,1,31);block(57,-6,4,1,31);
  w.control=gate(61.75,-6,5.5,1);
  block(74,-18,1,8,31);block(74,-7,1,2,31);
  w.arena=gate(74,-11,1,6);
  w.tank=block(80,-17.5,7,7,28,'tank');
  w.switch=block(70,-2,2.6,1.65,23.5,'rocker',20);
  w.switch.reject=0;
  pressureLine(w,d,block);
  w.guard={home:{x:O+64,z:-15,h:20,w:12,d:10},phase:.4,range:3,hunts:true};
  d.sentries.push(w.guard);
  w.units=Array.from({length:6},(_,i)=>{
    const x=87+8*i;
    block(x,0,4.6,7,10.75,'motor',8);
    block(x,-3.5,2,2,19.9,'feedTube',8);
    block(x,-18,5,6,24,'cooler',20);
    const bank={x:O+x,y:8,z:15},outlet={x:O+x,y:8,z:5.4};
    for(const a of [bank,outlet])block(x,a.z,1.54,1.32,9.18,'terminal',8);
    const unit={x,id:i+1,bank,outlet,cableLength:11,cableFloor:8,cablePosts:[],
      battery:{...bank},installed:true,land:true,rope:[],transfer:null,
      get carrying(){return w.held===unit?d.carrying:null},
      set carrying(value){w.held=value?unit:null;d.carrying=value;d.plugFrom=value?'pump':null},
      set message(value){d.message=value},set notice(value){d.notice=value}};
    attachSupply(unit);
    return unit;
  });
  const count=()=>w.units.filter(u=>u.connected).length;
  function sync(){
    w.arena.broken=w.tripped;
    w.control.broken=w.cleared;w.exit.broken=w.online&&!w.shot;
    w.guard.cleared=w.cleared;
    for(const u of w.units)u.running=u.connected&&(!w.tripped||w.online);
  }
  w.release=()=>{
    if(w.held){w.held.rope=[];w.held.carrying=null}
    w.resetLine();w.shot=w.fault=0;w.fill=w.online?1:0;sync();
  };
  w.snapshot=()=>({mask:w.units.reduce((m,u,i)=>m|(Number(u.connected)<<i),0),cleared:w.cleared,online:w.online});
  w.restore=save=>{
    const legacy=save?.pressure&&save.fuse;
    const mask=legacy?63:Number.isInteger(save?.mask)?save.mask:0;
    for(const [i,u] of w.units.entries()){
      u.connected=i%2===0||!!(mask&(1<<i));u.rope=[];u.taut=false;
      if(u.connected)u.restoreCable();
    }
    w.tripped=count()===6;
    w.cleared=w.tripped&&(!!legacy||save?.cleared===true);
    w.online=w.cleared&&(!!legacy||save?.online===true);
    w.guard.dead=w.cleared;w.switch.reject=0;w.release();
  };
  w.restore();
  w.interact=p=>{
    if(!d.turbineOn||w.tripped||d.carrying&&!w.held)return false;
    if(w.held&&Math.abs(p.y-8)>.65){
      w.held.rope=[];w.held.carrying=null;return true;
    }
    const u=w.held||w.units.find(a=>!a.connected&&Math.hypot(p.x-a.bank.x,p.z-a.bank.z)<2.75);
    if(!u)return false;
    u.interact(p);
    if(u.connected){
      if(count()===6){
        w.tripped=true;w.fault=1.45;
        notice('Overload! Coolant empty · Ride the pistons','overload');
      }else notice('Pump '+u.id+' online · '+count()+' / 6');
      sync();d.parkSave.save();
    }
    return true;
  };
  w.guard.onDefeat=()=>{
    if(!w.tripped||!d.turbineOn)return;
    w.cleared=true;sync();d.parkSave.save();notice('Control room unlocked');
  };
  w.spin=p=>{
    if(Math.abs(p.y-20)>1.5||Math.hypot(p.x-w.switch.x,p.z-w.switch.z)>3.1)return false;
    if(!w.cleared||!d.turbineOn){w.switch.reject=.46;return true}
    if(!w.online){
      w.online=true;w.shot=5.6;w.fill=0;
      d.notice=0;d.parkSave.save();globalThis.sound?.('boost');
    }
    return true;
  };
  w.advance=(p,dt)=>{
    w.fault=Math.max(0,w.fault-dt);w.switch.reject=Math.max(0,w.switch.reject-dt);
    if(w.shot>0){
      w.shot=Math.max(0,w.shot-dt);w.fill=Math.min(1,(5.6-w.shot)/1.65);
      if(w.fill===1&&!w.units[0].running){sync();globalThis.sound?.('boost')}
      if(!w.shot){sync();notice('Pumps running · Take the green exit to Basin Plaza')}
    }
  };
  w.hint=p=>{
    if(!d.turbineOn)return ['Restore Palm River first',w.shutter];
    if(w.online)return [p.y>17?'Pumps running · Green exit':'Return to Basin Plaza',p.y>17?w.exit:w.hall];
    if(w.held)return ['E · Connect pump '+w.held.id,w.held.outlet];
    if(!w.tripped){
      const nearest=w.units.filter(u=>!u.connected).sort((a,b)=>Math.abs(p.x-a.bank.x)-Math.abs(p.x-b.bank.x))[0];
      return ['Filter Works · '+count()+' / 6 · E to take cable '+nearest.id,nearest.bank];
    }
    if(w.pipe)return ['Transfer pipe · Drain to the coolant gallery',w.drain];
    if(p.z> -6&&p.x>O+130){
      if(!d.aboard(p,w.mouth)&&p.y<8.2)return ['Board piston 1 when it lowers',w.pistons[0]];
      if(p.y<10)return ['Ride the first piston up',w.pistons[0]];
      if(p.x<O+146)return ['Jump across the piston heads',w.runway];
      if(p.x>O+159.3&&p.y>27)return ['Run the ledge between the slams · Hop onto the IN branch',w.mouth];
      if(p.x>O+159.3&&p.y>24)return ['Climb the ladder · Push toward it',d.ladders[0]];
      if(p.z<=16.4&&p.y<15)return [w.warning?'Press closing · Stand clear':'Cross on green',w.runway];
      if(p.y>19.5)return ['Ride piston 4 up · Step onto the wall landing',w.landing];
      return ['Ride piston 3 up · Hop across to piston 4',w.pistons[2]];
    }
    if(p.y<19)return ['Coolant offline · Ride the pistons',w.pistons[0]];
    if(p.x>O+74)return ['Follow the coolant line to the tank',w.arena];
    return w.cleared?['Spin the coolant switch',w.switch]:['Clear the guard to unlock control',w.guard.home];
  };
}

// Maintenance line. The low and high dwells leave time to board and
// dismount. The striped heads close quickly after a lit warning.
function pressureLine(w,d,block){
  const O=d.origin;
  block(153,12,20,36,8,'works');
  block(153,31,20,2,33);block(164,12,2,40,33);
  block(153,-7,20,2,33);block(144,-15,2,14,33);
  const piston=(x,z,lo,hi,delay)=>{
    const b=block(x,z,5.6,5.6,lo,'piston',8);
    return Object.assign(b,{lo,hi,delay,previousH:lo});
  };
  // v0.57 route (Joel's flip): pistons 1 and 2 up on the north side, onto the press runway's north
  // end, south through the jaws, pistons 3 and 4 up at the south end onto a landing in the back
  // (east) wall, a short ladder to the inset ledge above, north along it past slamming rams, and
  // a hop onto the pipe's IN branch. Piston 4 is low while piston 3 is high (a 1.5 step across);
  // its low top (20) is 5.4 over the runway, past the 5.04 chain. A grounded crank drives it.
  w.pistons=[piston(134,8,8.65,11.8,0),piston(141,8,11.4,14.6,2.5),piston(150,25.5,14.55,18.5,1),piston(156.5,25.5,20,24.5,4.3)];
  w.crank=block(156.5,19.4,2.4,6.4,14,'crank',8);
  // Back-wall inset: a thick lower wall whose top is the ledge, the wall above set back. A landing
  // at piston 4's top height at the south end, a 3-high ladder up to the ledge (27.5).
  w.landing=block(161.25,26.45,3.5,6.9,24.5,'pumpWall');
  w.ledge=block(161.25,11.5,3.5,23,27.5,'pumpWall');
  d.ladders=[{x:O+161.25,z:23,nx:0,nz:1,half:.8,y0:24.5,y1:27.5}];
  // Rams slam down onto the ledge in turn, each lit amber before it drops. Run between them.
  w.rams=[18.5,11.5,4.5].map((z,i)=>Object.assign(block(161.25,z,3.5,3,33.5,'ram',31.5),{lo:27.5,hi:31.5,offset:i*1.1,warn:false}));
  const runway=w.runway=block(150,14.5,6,16,14.6,'pumpWalk',8);
  for(const x of [139,161])block(x,14,3.9,4.8,18.8,'pressBase',8);
  w.jaws=[-1,1].map(side=>Object.assign(block(150+side*6,14,6,3.8,18.6,'press',14.6),{side}));
  // Transfer pipe (Joel's 21:21 sketch): a water-filled trunk comes out of the bay's east wall and
  // runs west past a short TOP-mounted IN branch; Joelbot drops in there. The trunk rises, crosses
  // over the gallery edge and elbows down into an OUT nozzle above a grated drain on the deck.
  // The horizontal trunk and the riser are solid; the IN rim is a landing ring like the old inlet.
  w.trunk=block(152,-2.5,22,2.6,24.2,'pipeRun',21.6);
  w.riser=block(140,-2.5,2.6,2.6,31.3,'pipeRun',21.6);
  w.mouth=block(157.5,-2.5,4.4,4.4,26,'intake',24.2);
  {const b=w.mouth,radius=b.w/2;b.contains=(x,z)=>Math.hypot(x-b.x,z-b.z)<radius+.15}
  // The drain sits flush in the gallery deck under the nozzle; the deck stays solid under its grate.
  w.drain={x:O+140,y:20,z:-13,w:7,d:7};
  // One route for the ride and the view, sampled like the slide (lands.js shortFlumePath).
  w.route=[[157.5,-2.5,26.6],[157.5,-2.5,22.9],[153,-2.5,22.9],[146,-2.5,22.9],[141.6,-2.5,23.6],[140.2,-2.5,26.6],
    [140,-3.8,29.4],[140,-7,30],[140,-10.4,29.4],[140,-12.6,27.2],[140,-13,25.2]];
  w.flow=shortFlumePath(w.route.map(([x,z,y])=>[x+O,z,y]));
  const ease=t=>t*t*(3-2*t);
  const stroke=t=>t<1.1?0:t<3.1?ease((t-1.1)/2):t<4.65?1:t<5?1-((t-4.65)/.35)**2:0;
  w.resetLine=()=>{
    w.clock=0;w.pipe=null;w.warning=false;
    for(const b of w.pistons){b.h=b.previousH=b.lo;b.thickness=b.h-8;b.warn=false}
    for(const b of w.jaws)b.x=runway.x+b.side*6;
    for(const b of w.rams){b.h=b.hi+b.thickness;b.warn=false}
  };
  w.moveLine=(p,dt)=>{
    if(!w.tripped)return;
    w.clock+=dt;
    for(const b of w.pistons){
      const rider=d.aboard(p,b),t=(w.clock+5-b.delay)%5;
      b.previousH=b.h;b.warn=t>=4&&t<4.65;
      b.h=b.lo+(b.hi-b.lo)*stroke(t);b.thickness=b.h-8;
      if(rider)p.y=b.h;
      if(b.h===b.lo&&b.previousH>b.lo&&Math.hypot(p.x-b.x,p.z-b.z)<10)globalThis.sound?.('slam');
    }
    for(const b of w.rams){
      const t=(w.clock+b.offset)%3.4,ease2=u=>u*u*(3-2*u);
      const bottom=t<1.9?b.hi:t<2.4?b.hi+.12*Math.sin((t-1.9)*40):t<2.55?b.hi-(b.hi-b.lo)*((t-2.4)/.15)**2:t<2.9?b.lo:b.lo+(b.hi-b.lo)*ease2((t-2.9)/.5);
      b.warn=t>=1.9&&t<2.55;
      const before=b.h-b.thickness,riding=d.aboard(p,b);b.h=bottom+b.thickness;if(riding)p.y=b.h;
      if(bottom<before&&Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16&&p.y>=b.lo-.05&&p.y<bottom+.05&&p.y+1.6>bottom){
        w.crushAt={x:b.x,y:b.lo,z:b.z+b.d/2+1.6};return 'crush';
      }
      if(bottom===b.lo&&before>b.lo&&Math.hypot(p.x-b.x,p.z-b.z)<12)globalThis.sound?.('slam');
    }
    const t=w.clock%4,old=w.jaws[1].x-runway.x-3;
    w.warning=t>=2.35&&t<3.05;
    const gap=t<3.05?3:t<3.35?3*(1-((t-3.05)/.3)**2):t<3.6?0:3*ease((t-3.6)/.4);
    const x=p.x-runway.x,z=p.z-14;
    if(old>0&&!gap&&Math.hypot(x,z)<14)globalThis.sound?.('slam');
    for(const b of w.jaws){
      const riding=d.aboard(p,b),next=runway.x+b.side*(gap+3);
      if(riding)p.x+=next-b.x;
      b.x=next;
    }
    if(Math.abs(z)<2.06&&p.y>=runway.h-.01&&p.y<18.6&&Math.abs(x)<=old+.17&&gap<old){
      if(gap<.32){w.crushAt={x:runway.x,y:runway.h,z:8.2};return 'crush'}
      p.x=runway.x+Math.sign(x)*Math.min(Math.abs(x),gap-.17);
    }
  };
  // Ride the pipe's route at the water's pace, easing in from the point of contact, and leave the
  // OUT nozzle falling straight down onto the drain grate ('pour').
  w.transport=(p,dt)=>{
    const m=w.mouth;
    if(!w.pipe){
      if(!w.tripped||d.carrying||p.vy>0||p.y<m.h-.01||p.y>m.h+.1||Math.hypot(p.x-m.x,p.z-m.z)>1.9)return false;
      w.pipe={age:0,x:p.x,y:p.y,z:p.z};globalThis.sound?.('splash');
    }
    const r=w.pipe,duration=2.4,t=r.age=Math.min(duration,r.age+dt);
    const u=ease(t/duration),at=w.flow.path(u),blend=ease(Math.min(1,t/.3));
    p.x=at.x+(r.x-w.flow.track[0].x)*(1-blend);p.z=at.z+(r.z-w.flow.track[0].z)*(1-blend);p.y=at.y+(r.y-w.flow.track[0].y)*(1-blend);
    p.face=at.face;
    if(t>=duration){w.pipe=null;return 'pour'}
    return 'pipe';
  };
}
