'use strict';
// Local authoring coordinates. All returned beds and waypoints are absolute.
function tutorialTerrain({origin,bed}){
  const beds=[],pools=[],coins=[];
  function slab(l,r,n,s,h=8,kind='tutorialFloor',thickness){
    const b=bed((l+r)/2,(n+s)/2,r-l,s-n,h,kind,thickness);
    beds.push(b);
    return b;
  }
  function pool(l,r,n,s,h){
    const {x,z,w,d}=slab(l,r,n,s,h,'tutorialPool');
    pools.push({x,z,w,d,h,surface:7.9,kind:'tutorialWater',
      contains:(X,Z)=>Math.abs(X-x)<w/2&&Math.abs(Z-z)<d/2,
      floorAt:()=>h});
  }
  const point=(x,z,y=8)=>({x:origin+x,y,z});
  const coin=(x,z,y=8.9)=>coins.push(point(x,z,y));

  // West along the training arm. Full-width catch pools allow a retry from
  // either lip. Two stones keep the long gap accessible to single jumps.
  const spawn=point(75,159);
  slab(62,85,152,166);
  pool(59.2,62,152,166,5.8);
  slab(49,59.2,152,166);
  pool(42.8,49,152,166,5.8);
  slab(31,42.8,152,166);
  pool(22,31,152,166,5.8);
  for(const x of [28,24.5]){
    slab(x-1.35,x+1.35,160.8,163.8,8,'tutorialStone');
    coin(x,162.3);
  }
  for(const x of [72,69,66,55,39,34,14,10,6])coin(x,159);
  coin(25.4,162.3,11.35); // High line off a chained stone jump.
  coin(60.4,159,10);coin(45.6,159,10.5);coin(26.5,159,11.7);

  // North through the mesh. Keep dry landings on both sides for swim-jump exits.
  slab(7,22,152,166);
  slab(-7,7,155,166);
  // Low training grille on the dry approach, before the underwater screen.
  const slideFence=slab(-7,7,157.28,157.72,11.2,'tutorialSlideFence',11.2-8.76);
  slideFence.base=8.76;slideFence.bottomAt=()=>slideFence.base;
  pool(-7,7,141,155,4);
  const fence=slab(-7,7,147.7,148.3,30,'tutorialFence',30-7.45);
  fence.base=7.45;
  coin(0,156.5);coin(0,148,5.8);coin(0,139);
  // Straight on to the arena, in line with the gate and the park entrance.
  slab(-4,7,125,141);
  for(const z of [136.4,133.8,131.2,128.6])coin(0,z);

  const bowl=tutorialBowl();
  const {arena}=bowlBeds(bowl,slab,origin);
  slab(-5,5,91,93);
  // Solid jambs on both ends of the fence and gate, no ledge skirting the pools.
  for(const bounds of [
    [-9,87,166,168],[85,87,150,166],[7,85,150,152],
    [7,9,125,150],[-9,-7,141,166],[-6,-4,125,141],
    [-9,-6,139,141], // Shoulder where the corridor narrows to the arena approach.
    [5,9,91,93],[-9,-5,91,93],
    [-22,-9,91,93], // Ends the west seats in the plane of the gate wall.
    // Gate pylons and the two ends of the approach. They cap the seating.
    ...bowl.pylons.map(bowl.turn)
  ])slab(...bounds,30,'tutorialWall');
  const gate=tutorialGate(slab,origin,beds);
  return {beds,pools,spawn,arena,gate,fence,slideFence,coins,bowl};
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

