'use strict';
// The existing pool has four guest seats and two empty tubes. Move only those
// last two closer to the beach and let the shared raft rig draw them instead.
function waveSpares(d){
  const o=d.pools.wave,W=o.waves;
  Object.assign(W.rings[4],{x:30,z:-14});
  Object.assign(W.rings[5],{x:41,z:11});
  return {
    count:2,
    active:W.on,
    at:(i,t)=>W.ringAt(4+i,t),
    contains(x,z,margin=0){
      const apron=7+margin;
      return Math.abs(x-o.cx)<=o.w/2+apron&&Math.abs(z-o.cz)<=o.d/2+apron;
    }
  };
}
