'use strict';
// Keep indices 0–3 for the guest route. These extra positions use the
// same contact sampler and gentle drift, including while the pump is off.
function waveSpares(d){
  const o=d.pools.wave,W=o.waves;
  const slots=[
    [30,-14,0xffad16],[41,11,0xf04b69],[38,-15,0x21b891],
    [46,-11,0x9e70ef],[49,6,0x258bff],[53,-3,0xff6a2e],[59,-10,0xffdc2e]
  ];
  W.rings.length=4;
  for(const [x,z,color] of slots)W.rings.push({x,z,color,seed:W.rings.length*1.7});
  return {
    count:slots.length,
    active:()=>true,
    color:i=>W.rings[4+i].color,
    at:(i,t,p,dist)=>W.ringAt(4+i,t,p,dist),
    contains(x,z,margin=0){
      const apron=7+margin;
      return Math.abs(x-o.cx)<=o.w/2+apron&&Math.abs(z-o.cz)<=o.d/2+apron;
    }
  };
}
