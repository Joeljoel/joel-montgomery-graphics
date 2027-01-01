'use strict';
// Local authoring coordinates. All returned beds and waypoints are absolute.
function tutorialTerrain({origin,bed}){
  const beds=[],pools=[],coins=[];
  function slab(l,r,n,s,h=8,kind='tutorialFloor',thickness){
    const b=bed((l+r)/2,(n+s)/2,r-l,s-n,h,kind,thickness);
    beds.push(b);
    return b;
  }
  const point=(x,z,y)=>({x:origin+x,y,z});
  const coin=(x,z,y)=>coins.push(point(x,z,y));
  // Everything up to the apron has its own permanent renderer. The remaining
  // beds are the original authored yard, including its separate depth shell.
  const route=[];
  function build(l,r,n,s,h,kind='tutorialFloor',base=-8){
    const b=slab(l,r,n,s,h,kind,h-base);
    route.push(b);return b;
  }
  function pool(l,r,n,s,surface,depth){
    const h=surface-depth,b=build(l,r,n,s,h,'tutorialPool'),{x,z,w,d}=b;
    b.surface=surface;
    pools.push({x,z,w,d,h,surface,kind:'tutorialWater',
      contains:(X,Z)=>Math.abs(X-x)<w/2&&Math.abs(Z-z)<d/2,
      floorAt:()=>h});
  }
  // Use the park's walkable stair tolerance. One height sampler per flight
  // keeps the padded foot tests from fighting at adjacent nosings.
  function steps(l,r,n,s,lo,hi,count,west){
    const b=build(l,r,n,s,hi,'tutorialStairs'),run=(west?r-l:s-n)/count;
    const rise=(hi-lo)/count;
    Object.assign(b,{timberStair:true,count,run,rise,west,lo,
      topAt:(X,Z)=>lo+rise*Math.max(0,Math.min(count,Math.ceil((west?r-(X-origin):s-Z)/run)))});
  }

  // Low ticket court. Leave room for the full admission walk, including
  // the reverse angle and the boom at its longest ordinary setting.
  const spawn=point(84,159,-2.4);
  steps(77.4,81,152,170,-2.4,-1.2,6,true);
  for(const z of [154.25,163.75]){
    const rail=build(77.4,81,z-.095,z+.095,-.17,'tutorialRail');
    rail.topAt=X=>-2.4+1.03+1.2*Math.min(1,Math.max(0,(origin+81-X)/3.6));
  }
  build(81,96,152,170,-2.4);
  build(74,77.4,152,170,-1.2);
  pool(71.5,74,152,170,-1.3,2.65);
  build(64.5,71.5,152,170,-.9);
  pool(59.4,64.5,152,170,-1,2.85);

  // Cross the spillway high, or use the two drum piers round its outer bend.
  build(51.4,59.4,155,175,.65);
  for(const [x,z,h] of [[49.15,166.5,.55],[46.15,169,.35]]){
    const b=build(x-1.25,x+1.25,z-1.5,z+1.5,h,'tutorialStone');
    b.footprintBox=true;
    b.contains=(X,Z)=>((X-b.x)/1.41)**2+((Z-b.z)/1.66)**2<1;
  }
  pool(44,51.4,155,175,0,2.8);
  build(32,44,157,182,.1);

  // Rounded planting bays break up the two long sight lines. Their noses
  // leave a broad central launch and bend the spillway landing outwards.
  function garden(x,z,r,h){
    const b=build(x-r,x+r,z-r,z+r,h,'tutorialPlanter');
    b.planterRadius=r;b.footprintBox=true;
    b.contains=(X,Z)=>(X-b.x)**2+(Z-b.z)**2<(r+.16)**2;
  }
  garden(68,167.2,3.38,2.1);
  garden(56.6,155.15,2.28,2.5);
  garden(39.7,157.8,3.75,3.35);

  // In profile the wheel race is open at the front. Its short drop is
  // swimmable both ways. The hanging return shoe has a real walk-under.
  const shaft={west:12,east:15.6,z:168,low:.1,high:6.7};
  const runIn=build(29.6,32,165,171,.1);
  pool(23.4,29.6,165,171,0,2.8);
  build(shaft.west,23.4,165,171,shaft.low);
  const face=(b,nx)=>Object.assign(b,{noClimb:false,wallGripNX:nx,
    wallGripGroup:nx===1?'millWest':'millEast'});
  shaft.return=face(build(shaft.east,16.55,165,171,18,'tutorialCounterweight',2.35),-1);
  shaft.return.bottomAt=()=>2.35;
  shaft.pier=face(build(7,shaft.west,165,171,shaft.high,'tutorialPier'),1);
  build(7,shaft.west,171,182,shaft.high,'tutorialBalcony');
  // Keep a real return on both decks for a fast, very wide entry. The
  // camera can look through the near wall of the gallery in profile.
  shaft.front=build(shaft.west,32,171,184,18,'tutorialFront');

  // The pressure line on the roof feeds the wheel below. Follow the
  // reservoir north, ducking the dry gate before the submerged one.
  build(-7,7,158,182,shaft.high);
  const screen=(z,d,low,top,kind)=>{
    const b=build(-7,7,z-d/2,z+d/2,top,kind,low);
    b.base=low;b.bottomAt=()=>low;return b;
  };
  const slideFence=screen(161.6,.44,shaft.high+.76,16.4,'tutorialSlideFence');
  pool(-7,7,146,158,shaft.high-.1,3.9);
  const fence=screen(152,.6,shaft.high-.55,23,'tutorialFence');
  steps(-7,7,141,144.85,shaft.high,8,7,false);
  build(-7,7,144.85,146,shaft.high);

  // Retaining walls are also the visual footprint. The side-on section
  // has a deep backdrop, leaving the near side clear for its moving lens.
  for(const [l,r,n,s,h] of [
    [96,98,150,158,14],[59.4,81,150,152,12],[90,96,150,152,12],[57.4,59.4,150,155,12],
    [44,59.4,153,155,13],[42,44,153,157,13],[7,44,155,157,15],
    [59.4,96,170,172,13],[59.4,61.4,172,177,13],[44,59.4,175,177,13],
    [44,46,177,184,13],[32,44,182,184,14],
    [9,32,157,165,18],[7,9,157,165,19],[-7,12,182,184,19],
    [-9,-7,141,184,23],[7,9,146,155,23]
  ])build(l,r,n,s,h,'tutorialRetaining');

  // The ticket reader stands in the end wall, 13.2 behind the spawn mark
  // (READER in robotopia-arrival.js). Its lane is a real opening as far as
  // the shut paddles. The gatehouse piers step into the court on both sides.
  const reader=[slab(96,98,160,172,14,'tutorialReader'),slab(97.05,98,158,160,14,'tutorialReader'),
    slab(95.05,96,152,153.45,14,'tutorialReader'),slab(95.05,96,164.55,166.72,14,'tutorialReader'),
    slab(96,97.05,158,160,-2.4)];

  const village=ticketVillage(slab,origin);

  // Keep the registry at 22, including the first two optional pier slots
  // and four apron slots. Later parks use the subsequent bits in the save.
  coin(49.15,166.5,1.45);coin(46.15,169,1.25);
  coin(80,159,-1.1);coin(75.6,159,-.3);coin(68.3,159,0);
  coin(56.4,160,1.55);coin(52.7,161,1.55);
  coin(40.8,163.3,1);coin(34.3,168,1);coin(21.7,168,1);coin(9,168,7.6);
  coin(26.5,168,2.25);
  coin(72.75,159,.95);coin(61.9,159,2.1);coin(47.7,161,2.75);
  coin(0,164,7.6);coin(0,152,4.5);coin(0,145.5,7.6);
  for(const z of [136.4,133.8,131.2,128.6])coin(0,z,8.9);

  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  // The entire landing is free ground. Start inside the gap between the
  // two returns, settle steering by takeoff and finish framing on landing.
  function gallery(p){
    const x=p.x-origin;
    const depth=runIn.x+runIn.w/2-p.x;
    if(depth<=0||x<=6.7||p.z<=157||p.z>=182)return null;
    if(x>=shaft.west&&Math.abs(p.z-runIn.z)>=runIn.d/2)return null;
    // Start widening the shot after the orbit is underway. Blending
    // both camera positions too early cuts across a reverse look.
    const turn=Math.min(1,depth/5.5),exit=ease((x-6.7)/4.9)*ease((p.z-157)/7);
    const blend=ease((28-x)/7)*exit,climb=ease((21-x)/5)*ease((x-8)/4);
    return {blend,climb,turn,yaw:0,error:shaft.z-p.z,
      centre:origin+(shaft.west+shaft.east)/2,lock:ease(depth/runIn.w)*exit};
  }
  function overlook(p){
    const x=p.x-origin;
    // Keep the normal steering basis. Carry the elevated takeoff view
    // across the landings, easing out on the approach to the reservoir.
    const court=ease((spawn.x-p.x)/6)*ease((x-43)/7)*ease((p.z-146)/4);
    const street=ease((155-p.z)/5)*ease((p.z-129)/5)*ease((x-7)/6)*ease((90-x)/6);
    return p.z<182?Math.max(court,street):0;
  }
  const yardStart=beds.length;
  slab(-4,7,125,141);
  const bowl=tutorialBowl();
  const {arena}=bowlBeds(bowl,slab,origin);
  slab(-5,5,91,93);
  for(const bounds of [
    [7,9,125,141],[-6,-4,125,141],[-9,-6,139,141],
    [5,9,91,93],[-9,-5,91,93],[-22,-9,91,93],...bowl.pylons.map(bowl.turn)
  ])slab(...bounds,30,'tutorialWall');
  const gate=tutorialGate(slab,origin,beds);
  return {beds,route,village,reader,yardBeds:beds.slice(yardStart),pools,spawn,arena,gate,fence,slideFence,coins,bowl,shaft,gallery,overlook};
}

// The old north returns separate the water from a sequence of dry courts.
// No guest floor enters gallery() or reaches the bowl's approach behind
// the apron. Keep these in the ordinary obstacle list, outside the baked yard.
function ticketVillage(slab,origin){
  const paving=[],houses=[],shops=[],furniture=[],boxes=[];
  const piece=(l,r,n,s,h,low=-8)=>slab(l,r,n,s,h,'tutorialVillage',h-low);
  const floor=(...a)=>{const b=piece(...a);paving.push(b);return b};
  const house=(...a)=>houses.push(piece(...a));
  function flight(l,r,n,s,lo,h,count){
    const b=floor(l,r,n,s,h),run=(r-l)/count,rise=(h-lo)/count;
    Object.assign(b,{timberStair:true,west:true,count,run,rise,lo,
      topAt:X=>lo+rise*Math.max(0,Math.min(count,Math.ceil((origin+r-X)/run)))});
  }
  // Sample nosings before the padded lower decks on the way up.
  flight(70,77,137,144,-2.4,.1,13);
  flight(40,48,146,153,.1,3.3,16);
  flight(19.5,28,139,146,3.3,6.7,17);
  // Return the existing seven nosings east at 45 degrees. At x=7
  // every height matches the original flight, including the dry toe.
  const turn=floor(7,10.85,141,146,8);
  Object.assign(turn,{timberStair:true,count:7,run:.55,rise:1.3/7,lo:6.7,
    topAt:(X,Z)=>6.7+turn.rise*Math.max(0,Math.min(7,Math.ceil(Math.min(origin+10.85-X,144.85-Z)/turn.run)))});

  floor(81,90,150,152,-2.4);
  floor(77,90,137,150,-2.4);
  floor(48,70,137,150,.1);
  // The two original palm tubs bulge past the old wall planes. Bring
  // the planting forward here instead of paving through their backs.
  floor(48,57.4,150,152.26,.1);
  boxes.push(piece(48,54,152.26,153,1.04),piece(54,57.4,152.26,153,2.58));
  floor(28,40,139,153.55,3.3);
  boxes.push(piece(28,40,153.55,155,4.32));
  floor(10.85,19.5,139,146,6.7);

  // Solid returns between flights. The long sides of each court have a
  // through view across the next landing from both ends of its stairs.
  house(90,96,135,150,11);
  house(70,81,144,150,12);
  house(70,77,133,137,10);
  house(40,48,134,146,15);
  house(40,42,153,155,13);
  house(28,40,134,139,14);
  house(9,28,146,155,18);
  house(9,28,136,139,17);
  house(9,10.85,139,141,30);

  // Recessed stores. Full-height shopfront wings are separated by a
  // wide clear threshold. A box under each canopy also stops the boom.
  function shop(l,r,h,eaves,trade){
    const x=(l+r)/2,door=2.25,roof=h+4.35;
    const walls=[piece(l,r,131,132,eaves),piece(l,l+.42,132,137,eaves),
      piece(r-.42,r,132,137,eaves),piece(l,x-door,136.66,137,roof),
      piece(x+door,r,136.66,137,roof)];
    const upper=piece(l,r,132,137,eaves,roof);
    upper.bottomAt=()=>roof;
    const shade=piece(l+.34,r-.34,137,138.45,h+4.15,h+3.32);
    shade.bottomAt=()=>h+3.32;
    piece(l+.5,r-.5,132,133.85,h+1.05);
    piece(l+.62,r-.62,132,132.57,h+3.76);
    floor(l,r,132,137,h);
    shops.push({x,l,r,h,eaves,trade,door,walls,upper});
  }
  shop(77,90,-2.4,6.4,'toys');
  shop(60,70,.1,10.6,'gifts');
  shop(48,60,.1,8.6,'bakery');

  function round(type,x,z,h,r,height){
    const b=piece(x-r,x+r,z-r,z+r,h+height,h);
    b.footprintBox=true;b.camera=true;
    b.contains=(X,Z)=>(X-b.x)**2+(Z-z)**2<(r+.16)**2;
    furniture.push({type,x,z,h,r});
  }
  round('fountain',60,143.65,.1,2.05,.66);
  piece(59.55,60.45,143.2,144.1,2.56);
  for(const x of [50.1,57.9]){
    const canopy=piece(x-1.47,x+1.47,138.08,141.02,3.48,2.66);
    canopy.bottomAt=()=>2.66;
    piece(x-.045,x+.045,139.505,139.595,3.3);
    round('table',x,139.55,.1,1.36,.97);
  }

  for(const [x,z,h] of [[88.8,146,-2.4],[81.88,148.55,-2.4],[68.5,148.65,.1],
    [49.4,144.35,.1],[29.6,152.28,3.3],[38.55,140.6,3.3],[17.65,144.82,6.7]])
    round('pot',x,z,h,.84,1.12);
  return {paving,turn,houses,shops,furniture,boxes};
}

// Arched double timber gate between the arena and the ticket lane. Each leaf
// turns about a pin on the arena face of its jamb, so it swings south, toward
// the player. Its collision is the leaf itself at the current angle.
function tutorialGate(slab,origin,beds){
  const half=3.9,z=94.05,back=91,sill=8,spring=15,thick=.32,wide=Math.PI/2;
  const HOLD=.5,SWING=4.2,PAD=.2;
  // Stone surround: two jambs and the masonry over the arch.
  for(const s of [-1,1])slab(Math.min(s*half,s*5),Math.max(s*half,s*5),back,z,30,'tutorialArcade');
  const lintel=slab(-half,half,back,z,30,'tutorialArcade',30-spring);
  lintel.bottomAt=X=>spring+Math.sqrt(Math.max(0,half*half-(X-origin)**2));
  const leaves=[],gate={half,z,back,sill,spring,thick,wide,hold:HOLD,swing:SWING,leaves,
    angle:0,age:null,speed:0,
    get shut(){return gate.angle===0&&gate.age===null},
    get moving(){return gate.age!==null},
    // Enough of a gap at the tips for Joelbot to run through the middle.
    get passable(){return gate.angle>.9}};
  // u runs from the pin toward the tip, q out of the arena face, the way it swings.
  const place=(side,x,Z,a)=>{
    const dx=side*(x-side*half),dz=Z-z,c=Math.cos(a),s=Math.sin(a);
    return [-c*dx+s*dz,s*dx+c*dz];
  };
  const within=(side,x,Z,a)=>{
    const [u,q]=place(side,x,Z,a);
    return u>-.02&&u<half+PAD&&q>-thick-PAD&&q<PAD;
  };
  for(const side of [-1,1]){
    // Bounds of the whole sweep. The test inside is exact.
    const tip=half+half*Math.abs(Math.cos(wide))+.3;
    const b=slab(side<0?-tip:-.3,side<0?.3:tip,z-thick-.3,z+half+.35,spring+half,'tutorialGate',spring+half-sill);
    b.contains=(X,Z)=>within(side,X-origin,Z,gate.angle);
    b.side=side;leaves.push(b);
  }
  // Is there standing room here? Only asked beside a moving leaf.
  const solid=(X,Z,y)=>beds.some(b=>!leaves.includes(b)&&b.h>y+.25&&
    (b.contains?b.contains(X,Z):Math.abs(X-b.x)<b.w/2+.16&&Math.abs(Z-b.z)<b.d/2+.16)&&
    (b.bottomAt?b.bottomAt(X,Z):b.h-b.thickness)<y+1);
  // Gather speed out of the latch, then a long settle against the stop.
  const travel=t=>wide*(1-(1-Math.max(0,Math.min(1,t)))**2.4)**2;
  gate.settle=open=>{gate.age=null;gate.speed=0;gate.angle=open?wide:0};
  gate.start=()=>{
    if(gate.age!==null||gate.angle>0)return;
    gate.age=0;globalThis.sound?.('land');
  };
  gate.tick=(p,dt)=>{
    if(gate.age===null)return;
    const age=gate.age+dt,next=travel((age-HOLD)/SWING);
    if(p&&p.y<spring+half&&p.y>sill-1.2){
      // Ease anyone in the way along with the timber. If there is no room
      // behind them the leaves wait, rather than pin or relocate them.
      const x=p.x-origin;
      for(const side of [-1,1]){
        if(!within(side,x,p.z,next))continue;
        const [u,q]=place(side,x,p.z,next),c=Math.cos(next),s=Math.sin(next);
        let out=PAD+.002-q,nx=side*s,nz=c;
        if(q<-thick/2){
          if(u<half)continue; // Already through. This leaf is moving away.
          out=half+PAD+.002-u;nx=-side*c;nz=s; // Only the trailing corner of the tip.
        }
        const X=p.x+nx*out,Z=p.z+nz*out;
        if(solid(X,Z,p.y)){gate.speed=0;return}
        p.x=X;p.z=Z;
        const into=(p.vx||0)*nx+(p.vz||0)*nz;
        if(into<0){p.vx-=into*nx;p.vz-=into*nz}
        break;
      }
    }
    if(gate.age<HOLD&&age>=HOLD)globalThis.sound?.('rail');
    gate.speed=dt>0?(next-gate.angle)/dt:0;gate.angle=next;gate.age=age;
    if(age>=HOLD+SWING){gate.settle(true);globalThis.sound?.('slam')}
  };
  return gate;
}

// Training amphitheatre. One set of dimensions for collision, the procedural
// fallback, the sun silhouette and the enemy perches. The authored art
// (art/TutorialEntry.blend, TutorialBowl_*) is built to the same numbers.
// These are its authored axes: gate to the west, approach from the east. The
// park stands it a quarter turn round, gate north and approach south, centred
// on the ticket lane. world, local and turn are the only way between the two.
function tutorialBowl(){
  const x=58,z=109,pitch=Math.PI/16,half=3.8*Math.PI/180;
  const lower={front:23.4,back:25.2,sill:14.4,spring:17.6,top:21};
  const upper={front:23.8,back:25.6,sill:21,spring:24.4,top:30};
  // Openings sit on sixteenths of a half turn. The approach and gate stay solid.
  const bays=[[-11,-3],[2,11]];
  // Radial offset from the middle of an opening, or null at a pier.
  function opening(a){
    const k=Math.round(a/pitch),u=(a-k*pitch)/half;
    return Math.abs(u)<1&&bays.some(([lo,hi])=>k>=lo&&k<=hi)?u:null;
  }
  const east={x0:72.6,x1:74,z0:102,z1:113,spring:15.5,rise:3.2,top:21.6};
  const CX=0,CZ=109;
  return {x,z,centre:{x:CX,z:CZ},
    world:(X,Z)=>[CX-(Z-z),CZ+(X-x)],
    local:(X,Z)=>[x+(Z-CZ),z-(X-CX)],
    turn:([l,r,n,s])=>[CX+z-s,CX+z-n,CZ+l-x,CZ+r-x], // An authored rectangle.
    pitch,half,rise:1.55,lower,upper,bays,opening,east,
    floor:16,rings:[16,17.85,19.7,21.55],tops:[11.1,12.2,13.3,14.4],back:26.2,
    // Half-height steps up each seat, in front of every third opening.
    stairs:{at:[-10,-7,-4,4,7,10],half:.034,run:.85,rise:.55},
    pylons:[[42,43.3,102,104],[42,43.3,114,116],[71.2,74,100,102],[72.6,74,113,115]],
    // Angle at which a ring disappears into the gate wall and the approach.
    ends(r,side){
      const wide=Math.min(r>16.1?Math.PI-Math.acos(16.1/r):Math.PI,Math.PI-Math.asin(5.7/r));
      return side<0?[-wide,-Math.asin(8.7/r)]:[Math.asin(5.7/r),wide];
    },
    soffit:(a,storey)=>{const u=opening(a);return u===null?null:storey.spring+1.55*Math.sqrt(1-u*u)}
  };
}

function bowlBeds(bowl,slab,origin){
  const {x:cx,z:cz}=bowl,pad=.16; // The same foot clearance as a box wall.
  const lane=(x,z)=>x>cx?z>102&&z<113:z>104&&z<114;
  const block=(l,r,n,s,...rest)=>slab(...bowl.turn([l,r,n,s]),...rest);
  const polar=test=>(X,Z)=>{
    const [x,z]=bowl.local(X-origin,Z),dx=x-cx,dz=z-cz;
    return x>=42&&!(x>cx?z>100&&z<115:z>104&&z<114)&&test(Math.hypot(dx,dz),Math.atan2(dz,dx));
  };
  const arena=block(42,74,92.5,125.5);
  arena.contains=(X,Z)=>{
    const [x,z]=bowl.local(X-origin,Z);
    return x>=42&&x<=74&&(Math.hypot(x-cx,z-cz)<=bowl.floor+.4||lane(x,z));
  };
  const ring=(h,kind,test,thickness)=>{
    const r=bowl.back,b=block(42,cx+r,cz-r,cz+r,h,kind,thickness);
    b.contains=polar(test);return b;
  };
  // Four seats. Each is solid down to the ground, so nothing hides underneath.
  bowl.rings.forEach((r,i)=>ring(bowl.tops[i],'tutorialTier',q=>q>=r-pad&&q<=bowl.back));
  const {at,half,run,rise}=bowl.stairs;
  bowl.rings.slice(1).forEach((r,i)=>ring(bowl.tops[i]+rise,'tutorialTier',(q,a)=>q>=r-run-pad&&q<=r&&
    at.some(k=>Math.abs(a-k*bowl.pitch)<half+.004)));
  // Entries are real recesses. The upper openings are really open.
  const {lower,upper}=bowl;
  const drum=ring(lower.top,'tutorialArcade',q=>q>=lower.front-pad&&q<=bowl.back);
  drum.bottomAt=(X,Z)=>{
    const [x,z]=bowl.local(X-origin,Z),dx=x-cx,dz=z-cz;
    return Math.hypot(dx,dz)<lower.back-pad?bowl.soffit(Math.atan2(dz,dx),lower)??-8:-8;
  };
  ring(upper.top,'tutorialArcade',(q,a)=>q>=upper.front-pad&&q<=upper.back+pad&&bowl.opening(a)===null,9);
  const lintel=ring(upper.top,'tutorialArcade',(q,a)=>q>=upper.front-pad&&q<=upper.back+pad&&bowl.opening(a)!==null,upper.top-upper.spring);
  lintel.bottomAt=(X,Z)=>{
    const [x,z]=bowl.local(X-origin,Z);
    return bowl.soffit(Math.atan2(z-cz,x-cx),upper)??upper.spring;
  };
  // Arch over the approach, well above the follow camera.
  const e=bowl.east,arch=block(e.x0,e.x1,e.z0,e.z1,e.top,'tutorialArcade',e.top-e.spring);
  arch.bottomAt=(X,Z,z=bowl.local(X-origin,Z)[1])=>e.spring+e.rise*Math.sqrt(Math.max(0,1-((z-(e.z0+e.z1)/2)/((e.z1-e.z0)/2))**2));
  return {arena};
}

