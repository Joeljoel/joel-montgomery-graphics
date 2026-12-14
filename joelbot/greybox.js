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
  // plaza, berm and pools are true circles rather than box staircases.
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
    runout:{cx:-38,cz:14,r:8}, // wholly inside the paving so its hole renders
    // East: walk-in wave pool with a beach on its south-east side.
    wave:{cx:28,cz:22,r:10,beach:[.6,.8]}
  };
  const inPool=(x,z)=>Object.values(pools).some(o=>circle(x,z,o.cx,o.cz,o.r));
  const inCircle=(x,z)=>circle(x,z,CX,CZ,R)&&z>SEAM;
  const plaza=shaped(CX,CZ,2*R,2*R,PLAZA,'hub',(x,z)=>inCircle(x,z)&&!inPool(x,z));
  // Berm: a grassy ring wall (12 above the paving) with openings for the arrival (south),
  // Palm River (west) and Filter Works (east). The gap edge is the north opening.
  const openings={south:(x,z)=>Math.abs(x)<7&&z>40,west:(x,z)=>x< -40&&Math.abs(z-1)<4,east:(x,z)=>x>40&&Math.abs(z-9)<5};
  const berm=shaped(CX,CZ,2*R+8,2*R+8,20,'berm',(x,z)=>{
    const r=hyp(x-CX,z-CZ);
    return r>=R&&r<R+4&&!(z<SEAM&&Math.abs(x)<39)&&!Object.values(openings).some(f=>f(x,z));
  });
  // Pool floors. The runout is flat; the wave pool shelves up to a walk-in beach.
  const pool=(o,kind)=>shaped(o.cx,o.cz,2*o.r,2*o.r,PLAZA,kind,(x,z)=>circle(x,z,o.cx,o.cz,o.r),PLAZA+8);
  const runoutFloor=pool(pools.runout,'runoutFloor');runoutFloor.h=4;runoutFloor.thickness=12;
  const waveFloor=pool(pools.wave,'waveFloor');
  {
    const o=pools.wave,[bx,bz]=o.beach;
    // 4 deep, then a beach over the outer 8 units of its south-east radius back to the paving.
    o.depth=(x,z)=>4+4*clamp(((x-o.cx)*bx+(z-o.cz)*bz-2)/8);
    waveFloor.topAt=(X,Z)=>o.depth(X-origin,Z);
  }
  // Surfaces 0.1 below the paving: the same hop-out as full gap water onto the floats.
  const water2=(o,kind)=>({x:origin+o.cx,z:o.cz,w:2*o.r,d:2*o.r,h:4,surface:PLAZA-.1,kind,contains:(X,Z)=>circle(X-origin,Z,o.cx,o.cz,o.r)});
  const runout=water2(pools.runout,'runout'),wave=water2(pools.wave,'wave');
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
  const palm={
    path:bed(-56,1,18,8,PLAZA,'path'),
    ramp:bed(-69,-6,8,22,12,'path'),
    deck:bed(-70,-27,20,20,12,'palm'),
    hill:bed(-54.5,-26,11,36,24,'hill'),
    pad:bed(-77,-15.5,4,3,12,'slidepad')
  };
  palm.ramp.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/12);
  // While the slide is dry a frame covers its start pad.
  palm.gate=bed(-77,-15.5,4.6,3.6,18,'gate',6.5);
  // Lower Palm River ascent. v0.28 scaffolding: trail under the Palm slide, a switchback
  // slope, a lift to the upper terrace (future gondola station) and one-way drops to the
  // existing pump deck. v0.29: the lift is powered by carrying the reel's cable across the
  // fast service chute on rafts and plugging it in on the far bank. The short path stays
  // until Joel has verified this replacement.
  const hillside={
    trail:bed(-86.5,1,27,8,PLAZA,'trail'),
    slope:bed(-104,-8,8,26,12,'trail'),
    // Start side: a broad meadow wing with the patrol and the cable reel, and the near bank.
    meadow:bed(-116,-16,16,10,12,'meadow'),
    near:bed(-112,-24,24,6,12,'meadow'),
    far:bed(-112,-40.5,24,9,12,'meadow'),
    terrace:bed(-112,-57,24,16,22,'terrace'),
    rock:bed(-90,-27,14,36,20,'rock'),
    landing:bed(-70.1,-50,20.2,26,12,'palm'),
    // Low gully at trail height inside the switchback: a slip off the slope, rock or deck
    // lands back on walkable ground, not in the void. It stops short of the slide line.
    gully:bed(-89.75,-20,20.5,34,PLAZA,'trail'),
    parapet:bed(-86.5,5.4,27,.8,PLAZA+1.1,'parapet'),
    // Service chute bed (v0.31: deeper under the flat crossing) and the grates at each end:
    // the intake the rafts rise from and the run-off they leave by. The grates stand 6
    // above the rafts, past the 5.04 jump chain, so nobody walks along them to skip it.
    chuteBed:bed(-112,-31.5,24,9,6.5,'chuteBed'),
    grates:[bed(-125.7,-31.5,3.4,9,18,'grate'),bed(-98.3,-31.5,3.4,9,18,'grate')],
    // v0.31 raft-only outlet: a heavy housing over the chute's east end whose underside
    // sits 0.35 above the rafts. Joelbot's body is 1 tall walking, sliding or diving, so
    // its face stops him while the raft slips through beneath.
    housing:bed(-102,-31.5,4,9,18,'housing',18-12.35),
    // Railings along both banks beside the roller feed and the outlet, low enough to hop.
    railings:[[-120.75,6.5],[-102,4]].flatMap(([x,w])=>[-26.85,-36.15].map(z=>bed(x,z,w,.3,13,'railing',1)))
  };
  hillside.slope.topAt=(x,z)=>PLAZA+4*clamp((-3-z)/14);
  // Invisible ceiling where the trail passes under the slide, so a jump can't reach it.
  hillside.underSlide=bed(-77,1,4,8,12.6,'ceiling',2.2);hillside.underSlide.riverPart=true;hillside.underSlide.base=10.4;
  // One-way drops from the terrace to the pump deck's landing: 5.6 then 4.4. The first is
  // past the 5.04 jump chain, so the lift stays the only way up.
  hillside.ledge=bed(-90.1,-59.5,19.8,9,16.4,'ledge');
  // The lift rises from the far bank's south edge to the terrace once the cable is plugged in.
  const lift=bed(-112,-47,4,4,12,'lift',1);Object.assign(lift,{low:12,high:22,goal:12,dwell:0,idle:0,armed:true});
  hillside.lift=lift;
  // Chute (v0.31, ride-maintenance layout): rafts rise out of the west intake up an incline
  // of big metal rollers, float east through a flat, deeper transfer section (the only
  // crossing, bank to bank) and slip out under the low outlet housing. Three lanes run at
  // different speeds; the water itself runs faster. Rafts are only platforms on the flat.
  const chute={x0:-124,x1:-100,z0:-36,z1:-27,top:12,surface:10.8,span:27.2,
    feed:{x0:-124,x1:-117.5,low:7,high:10.6},flat:{x0:-117.5,x1:-104},outlet:{x0:-104,x1:-100,clear:12.35},
    lanes:[{z:-28.5,v:1.6,flow:4.4},{z:-31.5,v:1.1,flow:3.6},{z:-34.5,v:1.8,flow:4.8}],rafts:[],clock:0};
  // Height of a raft's underside on the incline (the roller line).
  chute.ramp=x=>{const f=chute.feed;return f.low+(f.high-f.low)*clamp((x-f.x0)/(f.x1-f.x0))};
  chute.tilt=Math.atan2(chute.feed.high-chute.feed.low,chute.feed.x1-chute.feed.x0);
  chute.lanes.forEach((lane,i)=>{
    // Three rafts a lane: the flat is short, so there is always a raft to wait for.
    for(const phase of [0,1/3,2/3]){
      const raft=bed(0,lane.z,3.2,2.4,chute.top,'raft',1.4);
      raft.lane=lane;raft.phase=(phase+i*.31)%1;chute.rafts.push(raft);
    }
  });
  chute.place=()=>chute.rafts.forEach(r=>{
    const u=(r.phase*chute.span+r.lane.v*chute.clock)%chute.span,local=chute.x0-1.6+u,f=chute.feed;
    r.x=origin+local;
    // On the incline a raft climbs the rollers, tilted; on the flat and under the housing
    // it floats level with the banks.
    const climbing=local<f.x1;
    r.top=climbing?chute.ramp(local)+r.thickness:chute.top;r.tilt=climbing&&local>f.x0?chute.tilt:0;
    // Standable only once it is wholly off the rollers, and until it is under the housing.
    r.broken=local<chute.flat.x0+1.3||local>chute.outlet.x0+r.w/2+.16;
  });
  chute.place();
  hillside.chute=chute;
  // Upper level (v0.30): south of the terrace, a reed-lined pool. Stones zig-zag to a
  // pedestal island with the gondola battery. Swimming is fine without it; carried into
  // the water, the battery zaps Joelbot back to the terrace and flies home. Tall reed
  // banks close the pool's sides, past the jump chain, so the stones are the dry way back.
  // Carried running jumps reach about 3.7; stones are 2.8 across with 0.7-1.4 gaps, so a
  // hop is needed but landings are roomy.
  const reeds={
    floor:bed(-112,-75.5,24,21,18.5,'poolFloor'),
    walls:[bed(-124.6,-75.5,1.2,21,28,'reeds'),bed(-99.4,-75.5,1.2,21,28,'reeds'),bed(-112,-86.6,26.4,1.2,28,'reeds')],
    stones:[[-110.5,-67.8],[-114,-69.9],[-110.6,-72.3],[-114.2,-74.4],[-110.8,-76.8]],
    island:{x:origin-112,z:-81.2,r:2.2}
  };
  reeds.stones=reeds.stones.map(([x,z])=>({x:origin+x,z,w:2.8,d:2.8,h:22,radius:1.4,thickness:1.6,kind:'stone',noClimb:true,demo:true}));
  reeds.isle={...reeds.island,w:4.4,d:4.4,h:22,radius:2.2,thickness:3.5,kind:'isle',noClimb:true,demo:true};
  // Round step-up pieces go first so game.js lands on them, not the pool floor.
  platforms.unshift(...reeds.stones,reeds.isle);
  const dry=[...reeds.stones,reeds.isle];
  reeds.water={x:origin-112,z:-75.5,w:24,d:21,surface:21.9,h:18.5,
    contains:(x,z)=>Math.abs(x-(origin-112))<=12&&Math.abs(z+75.5)<=10.5&&!dry.some(s=>Math.hypot(x-s.x,z-s.z)<s.radius)};
  reeds.pedestal={x:origin-112,y:22,z:-81.6};
  hillside.reeds=reeds;
  // Gondola station on the terrace's north-east corner: the battery seat beside a boarding
  // pad. The cabin runs down a cable over the rock to the pump deck's landing.
  const station={seat:{x:origin-106.6,y:22,z:-51.5},pad:{x:origin-103,z:-51.5,w:4,d:4,h:22},speed:7};
  station.points=[[-103,22.4,-51.5],[-99,25,-50],[-90,23,-46.5],[-80,17.5,-41.5],[-72,13.6,-39],[-70,12.7,-38.2]].map(([x,y,z])=>[origin+x,y,z]);
  {
    const pts=station.points,len=[0];
    for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]));
    station.length=len.at(-1);
    station.at=s=>{
      let i=1;while(i<pts.length-1&&len[i]<s)i++;
      const a=pts[i-1],b=pts[i],f=Math.max(0,Math.min(1,(s-len[i-1])/(len[i]-len[i-1])));
      return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f,face:Math.atan2(b[0]-a[0],b[2]-a[2])};
    };
  }
  hillside.station=station;
  // A forgiving patrol on the broad meadow wing: no hunting. After a defeat it is back once
  // the player has left the area (game.js revives patrols more than 24 away).
  hillside.sentry={home:hillside.meadow,range:3.2,phase:.4,dx:2,lane:0};
  // Filter Works entrance stub only: the phase itself is the next chunk.
  const works={hall:bed(58,9,14,10,PLAZA,'works'),shutter:shutters[0]};
  bed(58,2,14,4,20,'wall');bed(58,16,14,4,20,'wall');bed(67,9,4,18,20,'wall');
  bed(0,-89,78,6,28,'wall');
  // Floats: zig-zag pontoons, 3 apart (an ordinary single jump), level with the plaza at full water.
  const floats=[[-2,-28],[2,-37],[-2,-46]].map(([x,z])=>{
    const b=bed(x,z,6,6,FLOAT,'float',FLOAT);b.rest=FLOAT;return b;
  });
  const water={x:origin,z:floor.z,w:floor.w,d:floor.d,h:0,surface:0,kind:'gapWater'};
  // Pump 1 is the real Palm River pump; pump 2 stays a plaza test valve until Canopy is built.
  const valves=[{x:origin-64,y:12,z:-31,n:1,name:'Pump 1 · Palm River'},{x:origin-16,y:PLAZA,z:-17,n:2,name:'Pump 2 · Canopy (test valve)'}];
  // Pump 1's feed: over the hill, down the gap's west wall, out of a spout.
  const feed={spout:{x:-32.4,y:6,z:-31}};
  // Turbine on the gap's east wall. Stage-one water turns it; it lifts the Filter Works shutter.
  const turbine={x:30.8,y:5,z:-33,r:4,spin:0}; // top above the plaza lip; stage-one water wets the lower paddles
  // Short Palm River return slide: deck pad, south past the slope, through the berm into the runout.
  const slide={points:[[-77,12.4,-15],[-77.5,11.8,-6],[-77,11.2,4],[-73,10.8,10.5],[-64,10.5,13],[-54,10.2,13.5],[-48,9.8,13.2],[-44.5,9.4,13]],speed:11};
  slide.lengths=[0];
  for(let i=1;i<slide.points.length;i++){
    const [a,b]=[slide.points[i-1],slide.points[i]];
    slide.lengths.push(slide.lengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
  }
  slide.length=slide.lengths[slide.lengths.length-1];
  slide.at=s=>{
    const L=slide.lengths;let i=1;while(i<L.length-1&&L[i]<s)i++;
    const [a,b]=[slide.points[i-1],slide.points[i]],t=clamp((s-L[i-1])/(L[i]-L[i-1]));
    return {x:a[0]+(b[0]-a[0])*t+origin,y:a[1]+(b[1]-a[1])*t,z:a[2]+(b[2]-a[2])*t,face:Math.atan2(b[0]-a[0],b[2]-a[2])};
  };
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

  const d={greybox:true,land:true,origin,platforms,floats,water,runout,wave,pools,berm,fountain,kids,reserves,bridge,npcLoop,openings,
    round:{x:CX,z:CZ,r:R,seam:SEAM},valves,flume,steps,bank,plaza,floor,mouths,shutters,
    palm,works,feed,turbine,slide,transit:null,sliding:null,washing:null,zapping:null,riding:null,zap:0,hillside,sentries:[hillside.sentry],
    levels:LEVELS,heights:{plaza:PLAZA,bank:BANK,float:FLOAT},posts:[],tokens:[],count:0,total:0,
    pumps:0,level:0,notice:0,message:'',reject:0};
  // The cable reel, outlet and rope reuse slide-park.js's attachSupply: the reel is its
  // powered bank (installed from the start), so E takes the cable straight away.
  // attachSupply reads park.bank once; d.bank stays the gap's far-bank platform.
  const reel={x:origin-121,y:12,z:-13};
  Object.assign(d,{cableFloor:12,cableLength:36,cablePosts:[],reel,bank:reel,outlet:{x:origin-116.5,y:12,z:-43.4},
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
  let stop='entry',available=true;
  const spawns={entry:{x:origin,y:PLAZA,z:74},hub:{x:origin,y:PLAZA,z:20},palm:{x:origin-70,y:12,z:-24},meadow:{x:origin-106,y:12,z:-25},outlet:{x:origin-108,y:12,z:-40},terrace:{x:origin-112,y:22,z:-60},bank:{x:origin,y:BANK,z:-60}};
  d.inPlaza=p=>inCircle(p.x-origin,p.z);
  d.aboard=(p,b)=>(b.contains?b.contains(p.x,p.z):b.radius?Math.hypot(p.x-b.x,p.z-b.z)<b.radius+.16:Math.abs(p.x-b.x)<b.w/2+.16&&Math.abs(p.z-b.z)<b.d/2+.16)&&
    Math.abs(p.y-(b.topAt?b.topAt(p.x,p.z):b.h))<.012&&p.vy===0;
  // The turbine turns only once stage-one water has actually reached it.
  Object.defineProperty(d,'turbineOn',{get:()=>d.pumps>=1&&d.level>=LEVELS[1]-.01});
  function settle(level){
    d.level=level;water.surface=level;
    for(const b of floats)b.h=Math.max(b.rest,level+.1);
    palm.gate.broken=d.pumps<1?undefined:true;
    works.shutter.broken=d.turbineOn?true:undefined;
  }
  d.target=()=>LEVELS[d.pumps];
  function snapshot(){return JSON.stringify({stop,pumps:d.pumps,cable:d.connected,gondola:cell.installed})}
  const parkSave=d.parkSave={
    load(){
      let raw;
      try{raw=localStorage.getItem(key)}catch{available=false;return}
      stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();
      // Earlier selector checkpoints stored a bare string.
      if(raw==='hub'||raw==='entry')stop=raw;
      else{
        let s;try{s=JSON.parse(raw)}catch{s=null}
        if(s&&spawns[s.stop]&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2)){
          stop=s.stop;d.pumps=s.pumps;
          // v0.28 saves stored a fitted battery; it powered the same lift the cable powers now.
          if(s.cable===true||s.battery===true){d.connected=true;d.restoreCable()}
          // The gondola battery sits above the cable-powered lift, so it needs the cable too.
          if(d.connected&&s.gondola===true)cell.installed=true;
          // The terrace and the outlet bank are only reachable by the powered route.
          if((stop==='terrace'||stop==='outlet')&&!d.connected)stop='meadow';
        }
      }
      settle(d.target());
    },
    save(){try{localStorage.setItem(key,snapshot())}catch{available=false}},
    mark(id){if(stop!==id){stop=id;this.save()}},
    tick(p){
      if(p.vy!==0)return;
      if(stop!=='hub'&&p.y===PLAZA&&d.inPlaza(p))this.mark('hub');
      if(d.aboard(p,palm.deck))this.mark('palm');
      if(d.aboard(p,hillside.meadow)||d.aboard(p,hillside.near))this.mark('meadow');
      if(d.connected&&d.aboard(p,hillside.far))this.mark('outlet');
      if(d.connected&&d.aboard(p,hillside.terrace))this.mark('terrace');
      if(d.aboard(p,bank))this.mark('bank');
    },
    get stop(){return stop},
    get label(){return {entry:'Greybox entrance',hub:'Greybox plaza',palm:'Greybox Palm River',meadow:'Greybox chute meadow',outlet:'Greybox chute far bank',terrace:'Greybox upper terrace',bank:'Greybox far bank'}[stop]+(available?'':' · Session only')}
  };
  // A cable in hand is never saved: a reset or reload reels it back in. A plugged-in
  // cable stays plugged.
  function unplug(){Object.assign(d,{connected:false,rope:[],carrying:null,transfer:null,queuePlug:false,taut:false})}
  function reelIn(){
    if(d.carrying==='battery'||d.toss)batteryHome();
    if(!d.connected)unplug();else{d.carrying=d.transfer=null}
  }
  function parkLift(){lift.h=lift.goal=lift.low;lift.dwell=lift.idle=0;lift.armed=true}
  d.clear=()=>{stop='entry';d.pumps=0;unplug();cell.installed=false;batteryHome();d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.riding=d.transit=null;settle(0);parkLift();parkSave.save()};
  d.reset=function(p,active){
    this.active=active;d.pumps=Math.min(d.pumps,2);settle(d.target());d.notice=d.zap=0;d.sliding=d.washing=d.zapping=d.riding=d.transit=null;reelIn();parkLift();
    if(active)Object.assign(p,spawns[stop]);
  };
  // Pumps fill in order. Pump 2 before pump 1 is refused with a readable message.
  d.pump=n=>{
    if(n<=d.pumps)return false;
    if(n===2&&d.pumps<1){d.reject=1.2;d.notice=2;d.message='Pump 1 at Palm River first';return false}
    d.pumps=n;d.notice=3;
    d.message=n===1?'Pump 1 on · Slide running · Gap part-filling':'Pump 2 on · Floats rising · Cross the gap';
    palm.gate.broken=true;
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
    // The gondola battery first: seat or set it down while held, or pick it up.
    if(d.carrying==='battery'||!cell.installed&&!d.carrying&&Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96&&Math.abs(p.y-cell.battery.y)<.55){
      const seated=cell.installed;cell.interact(p);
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
  d.spin=useValve;
  const inside=(w,p)=>(w.contains?w.contains(p.x,p.z):Math.abs(p.x-w.x)<=w.w/2&&Math.abs(p.z-w.z)<=w.d/2)&&p.y>=w.h-.001;
  d.waterAt=p=>water.surface>.05&&inside(water,p)?water:inside(runout,p)?runout:inside(wave,p)?wave:inside(reeds.water,p)?reeds.water:null;
  // The return slide carries the player from its pad to the runout pool. While riding,
  // game.js holds the controller still. On the last frame transit clears and game.js
  // hops the player off the lip into the pool.
  // A fall into the chute: the fast water carries Joelbot back to the start side and
  // game.js's conduit exit hops him (+z) onto the near bank. A cable in hand comes too.
  const ch=hillside.chute;
  function inChute(p){const x=p.x-origin;return x>ch.flat.x0&&x<ch.x1&&p.z>ch.z0&&p.z<ch.z1&&p.y<ch.top-.5}
  // The roller incline is raft-only: touching the rollers, or a raft still on them, kicks
  // Joelbot back up and over to the near bank by the same path as the wash-back.
  function onRollers(p){const x=p.x-origin;return x>ch.x0&&x<=ch.flat.x0&&p.z>ch.z0&&p.z<ch.z1&&p.y<ch.ramp(x)+1.65}
  function wash(p,dt){
    if(!d.washing){
      const x=p.x-origin,kick=onRollers(p),lane=ch.lanes.reduce((a,l)=>Math.abs(l.z-p.z)<Math.abs(a.z-p.z)?l:a);
      const land=kick?ch.flat.x0+2:Math.max(ch.flat.x0+2,Math.min(ch.flat.x1-2,x+lane.flow*.35));
      const points=(kick
        ?[[x,p.y,p.z],[x+.8,Math.max(p.y,ch.top)+2.4,(p.z+ch.z1)/2],[land,ch.top+1.4,ch.z1-1.2],[land,ch.top+.6,ch.z1-.4]]
        :[[x,p.y,p.z],[Math.min(x+lane.flow*.2,Math.max(x,ch.outlet.x0-.6)),ch.surface,p.z],[land,ch.surface+.2,ch.z1-1.2],[land,ch.top+.6,ch.z1-.4]])
        .map(([x,y,z])=>({x:origin+x,y,z}));
      d.washing={points,t:0,duration:kick?.9:1.1,kick};d.transit={slide:true,arrived:true,spill:true,age:5};
      if(kick){d.notice=2.4;d.message='Rollers are raft-only · Cross on the flat'}
      globalThis.sound?.(kick?'slam':'splash');
    }
    const w=d.washing;w.t=Math.min(w.duration,w.t+dt);
    const u=w.t/w.duration*(w.points.length-1),i=Math.min(w.points.length-2,Math.floor(u)),f=u-i;
    const a=w.points[i],b=w.points[i+1];
    p.x=a.x+(b.x-a.x)*f;p.y=a.y+(b.y-a.y)*f;p.z=a.z+(b.z-a.z)*f;p.face=0;
    if(w.t>=w.duration){d.washing=d.transit=null}
    return true;
  }
  // Into the reed pool with the battery: a zap lifts Joelbot back to the terrace edge
  // (game.js's conduit exit hops him +z onto it) while the battery arcs home to the
  // pedestal. Nothing is lost and no health is taken; he can go again at once.
  const inReeds=p=>reeds.water.contains(p.x,p.z)&&p.y<reeds.water.surface+.05;
  function zap(p,dt){
    if(!d.zapping){
      const x=Math.max(-122,Math.min(-102,p.x-origin));
      const from={x:p.x,y:p.y+1.1,z:p.z};
      d.zapping={t:0,duration:1,points:[[p.x,p.y,p.z],[p.x,p.y+2.6,(p.z-65)/2],[origin+x,22.8,-64.6]].map(([x,y,z])=>({x,y,z}))};
      d.toss={from,t:0};d.carrying=d.transfer=null;d.zap=.8;
      d.transit={arrived:true,age:5};d.notice=2.6;d.message='Zap! Keep the battery dry · Use the stones';
      globalThis.sound?.('slam');
    }
    const z=d.zapping;z.t=Math.min(z.duration,z.t+dt);d.zap=Math.max(0,d.zap-dt);
    const u=z.t/z.duration*(z.points.length-1),i=Math.min(z.points.length-2,Math.floor(u)),f=u-i,a=z.points[i],b=z.points[i+1];
    p.x=a.x+(b.x-a.x)*f;p.y=a.y+(b.y-a.y)*f;p.z=a.z+(b.z-a.z)*f;p.face=0;
    // The battery's arc back to its pedestal, drawn by the shared supply view.
    const k=z.t/z.duration,h=reeds.pedestal,from=d.toss.from;
    Object.assign(cell.battery,{x:from.x+(h.x-from.x)*k,y:from.y+(h.y-from.y)*k+5*k*(1-k),z:from.z+(h.z-from.z)*k});
    if(z.t>=z.duration){batteryHome();d.zapping=d.transit=null}
    return true;
  }
  // The gondola: stepping onto the powered pad rides the cabin down to the pump landing.
  function gondola(p,dt){
    if(!d.riding){d.riding={s:0};d.transit={arrived:true,age:5};globalThis.sound?.('rail')}
    d.riding.s=Math.min(station.length,d.riding.s+station.speed*dt);
    const at=station.at(d.riding.s);p.x=at.x;p.y=at.y;p.z=at.z;p.face=at.face;
    if(d.riding.s>=station.length){d.riding=d.transit=null}
    return true;
  }
  d.conduit=(p,dt)=>{
    if(d.zapping||!d.sliding&&!d.washing&&!d.riding&&d.active&&d.carrying==='battery'&&inReeds(p))return zap(p,dt);
    if(d.riding||!d.sliding&&!d.washing&&d.active&&cell.installed&&!d.carrying&&d.aboard(p,station.pad))return gondola(p,dt);
    if(d.washing||!d.sliding&&d.active&&(inChute(p)||onRollers(p)))return wash(p,dt);
    if(!d.sliding){
      if(!(d.active&&d.pumps>=1&&d.aboard(p,palm.pad)))return false;
      // Not 'ride': game.js reserves demo.ride/demo.path for the original plunge.
      // arrived+spill makes game.js follow the rider with the camera and use the flume
      // pose; a settled age keeps view.js's cut fade at zero.
      d.sliding={s:0};d.transit={slide:true,arrived:true,spill:true,age:5};
    }
    d.sliding.s=Math.min(slide.length,d.sliding.s+slide.speed*dt);
    const at=slide.at(d.sliding.s);
    p.x=at.x;p.y=at.y;p.z=at.z;p.face=at.face;
    if(d.sliding.s>=slide.length){d.sliding=d.transit=null}
    return true;
  };
  d.liftLock=()=>true;
  d.advance=(p,dt)=>{
    d.notice=Math.max(0,d.notice-dt);d.reject=Math.max(0,d.reject-dt);
    const goal=d.target(),wasOn=d.turbineOn;
    if(d.level!==goal){
      const next=d.level<goal?Math.min(goal,d.level+dt*1.6):Math.max(goal,d.level-dt*1.6);
      const carried=floats.filter(b=>d.aboard(p,b));
      settle(next);
      for(const b of carried)p.y=b.h;
    }
    if(!wasOn&&d.turbineOn){
      d.notice=3;d.message='Turbine spinning · Filter Works open (east)';globalThis.sound?.('heart');
    }
    if(d.turbineOn)turbine.spin+=dt*1.8;
    d.updateSupply(p,dt);
    // Rafts drift in their lanes; a rider moves with the raft under them.
    const raft=ch.rafts.find(r=>!r.broken&&d.aboard(p,r)),before=raft?.x;
    ch.clock+=dt;ch.place();
    // The outlet housing stops a rider at its face: the raft slips on beneath it and out
    // from under him, and the fall washes him back. A raft that just wrapped carries no one.
    if(raft){
      const step=raft.x-before,next=p.x+step-origin;
      if(Math.abs(step)<1&&next>ch.flat.x0+.4&&next<ch.outlet.x0-.5)p.x+=step;
    }
    // Lift: powered, it travels to the other end half a second after someone steps on.
    // A rider must step off before it will travel again; left at the top for two seconds,
    // it comes home to the meadow. Riders are carried.
    // The lift shares a thin seam with the meadow and terrace; a player on the terrace
    // edge is not a rider, so it can't be pulled down with the lift.
    const riding=d.aboard(p,lift)&&!(p.y>=hillside.terrace.h-.01&&d.aboard(p,hillside.terrace));
    if(d.connected){
      if(riding){lift.dwell+=dt;lift.idle=0}else{lift.dwell=0;lift.idle+=dt;lift.armed=true}
      if(lift.h===lift.goal){
        if(riding&&lift.armed&&lift.dwell>.5){lift.goal=lift.h<=lift.low?lift.high:lift.low;lift.armed=false}
        else if(!riding&&lift.h>=lift.high&&lift.idle>2)lift.goal=lift.low;
      }
      const next=lift.goal>lift.h?Math.min(lift.goal,lift.h+dt*3.2):Math.max(lift.goal,lift.h-dt*3.2);
      if(next!==lift.h){lift.h=next;if(riding)p.y=lift.h}
    }
  };
  d.objective=p=>{
    if(d.notice)return [d.message,null];
    if(d.sliding)return ['Palm slide',null];
    const inGap=p.y<PLAZA-.5&&p.z< -22&&p.z> -50.5&&Math.abs(p.x-origin)<40;
    if(inGap){
      if(d.pumps===2)return ['Hop onto a float',floats[0]];
      const riding=floats.some(b=>d.aboard(p,b));
      const text=riding?'Floats too low · Back via the yellow steps':d.level>.05?'Swim to the yellow steps · Hop out':'Climb the yellow steps';
      return [text,{x:origin+20.5,z:-24}];
    }
    if(d.aboard(p,bank)||p.z< -50.5&&Math.abs(p.x-origin)<40)return ['Far bank · Aqueduct path is the next slice',null];
    const local=p.x-origin;
    if(local>50)return ['Filter Works · Next slice',null];
    if(inside(runout,p)&&p.y<PLAZA-.2)return ['Hop out onto the plaza',null];
    if(inside(wave,p)&&p.y<PLAZA-.2)return ['Wave pool · Swim to the beach or hop out',null];
    // Lower Palm River ascent, west of the short path.
    const H=hillside,onRaft=ch.rafts.some(r=>!r.broken&&d.aboard(p,r));
    if(d.washing)return [d.washing.kick?'Rollers are raft-only · Cross on the flat':'Washed back to the start bank',null];
    if(d.riding)return ['Gondola · Down to the pump',null];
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
    if(d.carrying==='plug'){
      if(Math.hypot(p.x-d.outlet.x,p.z-d.outlet.z)<1.85)return ['E · Plug in the cable',d.outlet];
      if(d.taut)return ['Cable taut · Not that way',d.outlet];
      return [(onRaft?'Raft to raft · Lift outlet on the far bank':'Carry the cable across the flat section')+' · Single jump while carrying',d.outlet];
    }
    if(d.aboard(p,lift))return d.connected?['Lift · Hold still to ride',null]:['Lift needs power · Bring the cable across',d.reel];
    if(local< -96&&p.y>21.5){
      if(cell.installed)return ['Gondola powered · Step on to ride down',station.pad];
      if(Math.hypot(p.x-cell.battery.x,p.z-cell.battery.z)<1.96)return ['E · Pick up the battery',cell.battery];
      return [cell.battery.z< -64?'Gondola needs a battery · Reed pool to the south':'Gondola needs a battery · Bring it back',cell.battery];
    }
    if(local< -98&&p.y>11.9&&p.y<12.5&&p.z< -10){
      if(d.connected)return [p.z< -36?'Lift powered · Ride up':'Lift powered · Cross the chute to the lift',lift];
      if(Math.hypot(p.x-d.reel.x,p.z-d.reel.z)<2.75)return ['E · Take the cable',d.reel];
      return [onRaft||p.z< -27?'Bring the cable from the reel':'Service chute · Take the cable from the reel',d.reel];
    }
    if(local< -73&&p.y<12.5&&!d.aboard(p,palm.deck)&&!(p.z< -36))return ['Palm River trail · Follow the hillside',p.z>-3?H.slope:H.meadow];
    if(local< -50&&p.y>11.9){
      if(d.pumps===0)return ['Palm River · Spin the pump',valves[0]];
      return ['Slide running · Ride back to the plaza',palm.pad];
    }
    if(d.pumps===0)return ['Dry gap · Pump 1 is west at Palm River',local< -50?palm.ramp:{x:origin-48,z:1}];
    if(d.pumps===1){
      if(!d.turbineOn)return ['Gap filling…',null];
      return ['Part full · Floats too low · Filter Works open (east)',{x:origin+48,z:9}];
    }
    return ['Floats up · Cross the gap',floats[0]];
  };
  function idle(){}
  Object.assign(d,{press:idle,landedInWater:idle});
  d.constrain=(p,startZ,dt)=>{if(d.active)d.limitCable(p,dt)};
  settle(0);
  return d;
}
