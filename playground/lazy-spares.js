'use strict';
// Interleave empty tubes between regular riders. The fractional indices
// keep their phases attached to the same clock, current and channel as guests.
function lazySpares(d){
  const C=d.canopy,G=C.geom,P=G.plateau,slots=[.5,3.5,7.5];
  // Park clear of the west bridge, log pile and south encounter. Before
  // release the tube underside sits .21 below the fleet reference point.
  const beds=slots.map(i=>C.ringAt(i-.2,0));
  for(const b of beds)b.y=G.groundAt(b.x,b.z)+.21;
  let epoch,shift=0,releasing=false;
  return {
    count:slots.length,
    // The parked tubes already float during partial restoration.
    active:()=>C.fill>0,
    color:i=>[0xffad16,0x21b891,0xf04b69][i],
    at(i,t){
      if(epoch!==C.waveEpoch){epoch=C.waveEpoch;shift=0;releasing=false}
      const b=beds[i],y=C.river.surface+.08;
      if(C.fill<1&&!C.open)return {x:b.x,y:Math.max(b.y,y),z:b.z};
      // On a live final fill, start the orbit here instead of teleporting
      // across the park. Leave at least .15 of a guest interval either side.
      // Already restored saves use their original half slots.
      if(C.fill<1&&!releasing){
        // Aim ahead to the midpoint of the five-second rise so the
        // launch eases into the current even near a guest slot.
        const phase=.3-(t+2.5)*.6*C.ringCount/G.loopLen,whole=Math.floor(phase);
        shift=whole+Math.max(.15,Math.min(.85,phase-whole))-.5;
        releasing=true;
      }
      const q=C.ringAt(slots[i]+shift,t);
      if(C.fill>=1)return {x:q.x,y,z:q.z};
      const u=Math.max(0,(C.fill-.27)/.73),f=u*u*(3-2*u);
      return {x:b.x+(q.x-b.x)*f,y:Math.max(b.y,y),z:b.z+(q.z-b.z)*f};
    },
    contains(x,z,margin=0){
      // Include dry island paths and an apron around the irregular rim.
      const r=2+margin;
      if(x<P.x0-r||x>P.x1+r||z<P.z0-r||z>P.z1+r)return false;
      if(G.onPlateau(x,z))return true;
      const p=P.poly;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const dx=p[i][0]-p[j][0],dz=p[i][1]-p[j][1],u=x-p[j][0],v=z-p[j][1];
        const f=Math.max(0,Math.min(1,(dx*u+dz*v)/(dx*dx+dz*dz||1)));
        if((u-f*dx)**2+(v-f*dz)**2<=r*r)return true;
      }
      return false;
    }
  };
}
