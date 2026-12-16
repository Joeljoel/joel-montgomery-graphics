'use strict';
// Interleave empty tubes halfway between regular riders. The fractional indices
// keep their phases attached to the same clock, current and channel as guests.
function lazySpares(d){
  const C=d.canopy,G=C.geom,P=G.plateau,slots=[.5,3.5,7.5];
  return {
    count:slots.length,
    active:()=>C.fill>.98,
    at(i,t){
      const q=C.ringAt(slots[i],t);
      return {x:q.x,y:q.y+.08,z:q.z};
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
