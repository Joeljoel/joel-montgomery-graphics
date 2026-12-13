'use strict';

// All dimensions are world units. The same decks drive rendering, ground
// contact, side collision and camera clearance. h is the top at the high end.
function arrivalDistrict(){
  const blocks=[];
  function deck(kind,x,z,w,d,h,base=0){
    const b={kind,name:kind,x,z,w,d,h,base,thickness:h-base,demo:true,noClimb:true,arrival:true};
    blocks.push(b);
    return b;
  }
  const booths=[],readers=[];
  for(const side of [-1,1]){
    booths.push(deck('ticket booth',-80+side*8,229,8,4.4,5.2));
    for(const offset of [1.45,4])readers.push(deck('reader',-80+side*offset,229,.53,1.8,1.3));
    deck('garden wall',-80+side*15,27,6,38,9);
    deck('gatehouse',-80+side*9.25,10,5.5,6,8);
    deck('arch post',-80+side*6,10,.52,.52,8,1.76);
  }
  const clockBeam=deck('lintel',-80,229,8.3,1.3,5.46,4.54);
  deck('lintel',-80,10,12.58,.4,8.0,6.4);

  deck('garden wall',-95,9,10,2,9);
  deck('step',-80,19,24,6,.88);
  deck('step',-80,12,24,8,1.76);
  // East wing. The shop divides a service alley from the poolside route.
  deck('garden wall',-44,-16.5,32,3,15);
  deck('garden wall',-27,0,4,36,15);
  deck('garden wall',-46,17,32,4,14);
  deck('garden wall',-61,12,2,10,12);
  deck('towels',-48,0,10,7,6.4);
  deck('planter',-63,-5,4,4,1.25);
  deck('planter',-58,13,3,2.6,1.25);
  const crates=[0,1,2].map(i=>deck('crate',-54+i*5,-7.5,3.6,3.6,.95*(i+1)));
  const slope=deck('ramp',-49,10,10,4,2.4);
  slope.topAt=x=>slope.h*Math.min(1,Math.max(0,(x-slope.x)/(slope.w-.36)+.5));
  const roofs=[deck('cabana',-42,10,4,5,2.4),deck('cabana',-36,8,5,5,3.55),
    deck('cabana',-36,1,5,5,3.55)];
  const shelf=deck('service shelf',-37,-7.5,8,6,3.65);
  const floor=deck('court',-44.5,0,31,30,0,-2);
  const walk=deck('walk',-80,27,24,38,0,-2);
  const plaza=deck('plaza',-80,-5,40,26,0,-2);
  // Higher surfaces win when a foot overlaps a seam.
  blocks.sort((a,b)=>b.h-a.h);
  const battery={x:shelf.x,y:shelf.h,z:shelf.z};
  function drop(p){
    // A dropped battery must stay on the player's side of walls and ledges.
    const x=p.x+.65*Math.sin(p.face),z=p.z+.65*Math.cos(p.face);
    const support=blocks.find(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2);
    if(support&&Math.abs((support.topAt?.(x)??support.h)-p.y)<.25)
      return {x,y:support.topAt?.(x)??support.h,z};
    return {x:p.x,y:p.y,z:p.z};
  }
  return {blocks,clockBeam,booths,readers,crates,roofs,shelf,floor,walk,plaza,battery,drop};
}
