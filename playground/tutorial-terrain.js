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

  const arena=slab(42,74,100,118);
  slab(40,42,104,114);
  const gate=slab(40,42,104,114,30,'tutorialGate');
  // Solid jambs on both ends of the fence and gate, no ledge skirting the pools.
  for(const bounds of [
    [100,196,138,140],[194,196,122,138],[116,194,122,124],
    [116,118,100,122],[100,102,113,138],[74,100,113,115],
    [74,116,100,102],[74,76,115,118],
    [40,74,98,100],[40,76,118,120],
    [40,42,100,104],[40,42,114,118]
  ])slab(...bounds,30,'tutorialWall');
  return {beds,pools,spawn,arena,gate,fence,slideFence,coins};
}

