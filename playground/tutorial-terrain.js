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

  // West along the south arm. Full-width catch pools allow a retry from
  // either lip. Two stones keep the long gap accessible to single jumps.
  const spawn=point(184,131);
  slab(171,194,124,138);
  pool(168.2,171,124,138,5.8);
  slab(158,168.2,124,138);
  pool(151.8,158,124,138,5.8);
  slab(140,151.8,124,138);
  pool(131,140,124,138,5.8);
  for(const x of [137,133.5]){
    slab(x-1.35,x+1.35,132.8,135.8,8,'tutorialStone');
    coin(x,134.3);
  }
  for(const x of [181,178,175,164,148,143,123,119,115])coin(x,131);
  coin(134.4,134.3,11.35); // High line off a chained stone jump.
  coin(169.4,131,10);coin(154.6,131,10.5);coin(135.5,131,11.7);

  // North through the mesh. Keep dry landings on both sides for swim-jump exits.
  slab(116,131,124,138);
  slab(102,116,127,138);
  // Low training grille on the dry approach, before the underwater screen.
  const slideFence=slab(102,116,129.28,129.72,11.2,'tutorialSlideFence',11.2-8.76);
  slideFence.base=8.76;slideFence.bottomAt=()=>slideFence.base;
  pool(102,116,113,127,4);
  const fence=slab(102,116,119.7,120.3,30,'tutorialFence',30-7.45);
  fence.base=7.45;
  coin(109,128.5);coin(109,120,5.8);coin(109,111);
  slab(74,116,102,113);
  for(const x of [104,97,90,83])coin(x,108);

  const bowl=tutorialBowl();
  const {arena}=bowlBeds(bowl,slab,origin);
  slab(40,42,104,114);
  const gate=slab(40,42,104,114,30,'tutorialGate');
  // Solid jambs on both ends of the fence and gate, no ledge skirting the pools.
  for(const bounds of [
    [100,196,138,140],[194,196,122,138],[116,194,122,124],
    [116,118,100,122],[100,102,113,138],[74,100,113,115],
    [74,116,100,102],[40,42,100,104],[40,42,114,118],
    [40,42,118,131], // Ends the south seats in the plane of the gate wall.
    // Gate pylons and the two ends of the approach. They cap the seating.
    ...bowl.pylons
  ])slab(...bounds,30,'tutorialWall');
  return {beds,pools,spawn,arena,gate,fence,slideFence,coins,bowl};
}

// Training amphitheatre. One set of dimensions for collision, the procedural
// fallback, the sun silhouette and the enemy perches. The authored art
// (art/TutorialEntry.blend, TutorialBowl_*) is built to the same numbers.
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
  return {x,z,pitch,half,rise:1.55,lower,upper,bays,opening,east,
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
  const polar=test=>(X,z)=>{
    const x=X-origin,dx=x-cx,dz=z-cz;
    return x>=42&&!(x>cx?z>100&&z<115:z>104&&z<114)&&test(Math.hypot(dx,dz),Math.atan2(dz,dx));
  };
  const arena=slab(42,74,92.5,125.5);
  arena.contains=(X,z)=>{
    const x=X-origin;
    return x>=42&&x<=74&&(Math.hypot(x-cx,z-cz)<=bowl.floor+.4||lane(x,z));
  };
  const ring=(h,kind,test,thickness)=>{
    const r=bowl.back,b=slab(42,cx+r,cz-r,cz+r,h,kind,thickness);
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
  drum.bottomAt=(X,z)=>{
    const dx=X-origin-cx,dz=z-cz;
    return Math.hypot(dx,dz)<lower.back-pad?bowl.soffit(Math.atan2(dz,dx),lower)??-8:-8;
  };
  ring(upper.top,'tutorialArcade',(q,a)=>q>=upper.front-pad&&q<=upper.back+pad&&bowl.opening(a)===null,9);
  const lintel=ring(upper.top,'tutorialArcade',(q,a)=>q>=upper.front-pad&&q<=upper.back+pad&&bowl.opening(a)!==null,upper.top-upper.spring);
  lintel.bottomAt=(X,z)=>bowl.soffit(Math.atan2(z-cz,X-origin-cx),upper)??upper.spring;
  // Arch over the approach, well above the follow camera.
  const e=bowl.east,arch=slab(e.x0,e.x1,e.z0,e.z1,e.top,'tutorialArcade',e.top-e.spring);
  arch.bottomAt=(X,z)=>e.spring+e.rise*Math.sqrt(Math.max(0,1-((z-(e.z0+e.z1)/2)/((e.z1-e.z0)/2))**2));
  return {arena};
}

