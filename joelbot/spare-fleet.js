// The five empty hulls are distinct from NPC seats and the Palm service belt.
// Positions are local to the greybox. Only a carried hull follows the player.
function spareFleet(d){
  const wave=waveSpares(d),lazy=lazySpares(d),boats=[];
  for(const zone of [wave,lazy]){
    for(let i=0;i<zone.count;i++)boats.push({zone,i,ringFit:1,mounted:false,parked:false,seat:0});
  }
  let rider=null;
  function reset(){rider=null;for(const b of boats)b.mounted=b.parked=false}
  function position(b,t){
    if(!b.parked&&!b.mounted){
      const q=b.zone.at(b.i,t);
      return {x:q.x,y:q.y-.30,z:q.z,face:0};
    }
    const o=d.pools.wave;
    const crest=b.afloat&&b.zone===wave ? o.waves.hullY(b.x,b.z,t)-b.y:0;
    return {x:b.x,y:b.y+crest*b.seat,z:b.z,face:b.face};
  }
  function nearest(p,t){
    if(rider||d.carrying||d.transfer||d.sliding||d.palm.raft?.mounted)return null;
    let best=null,dist=1.65;
    for(const b of boats){
      if(!b.zone.active())continue;
      const q=position(b,t),r=Math.hypot(p.x-d.origin-q.x,p.z-q.z);
      if(r<dist&&Math.abs(p.y-q.y)<1.75){best=b;dist=r}
    }
    return best;
  }
  function place(b,p,wet){
    b.x=p.x-d.origin;b.z=p.z;b.face=p.face;b.afloat=wet;
    const water=b.zone===wave?d.wave:d.canopy.river;
    const dryY=p.y+(b.mounted ? .28 : -.06);
    const floatY=water.surface-.22;
    b.y=wet?floatY:dryY;
  }
  function board(p,t,wet){
    const b=nearest(p,t);
    if(!b)return false;
    rider=b;b.rest=b.doze=0;b.parked=false;b.mounted=true;b.seat=Number(wet);
    place(b,p,wet);
    return true;
  }
  function leave(p,wet){
    if(!rider)return;
    rider.mounted=false;rider.parked=true;rider.seat=Number(wet);
    place(rider,p,wet);
    rider=null;
  }
  function tick(p,dt,wet){
    for(const b of boats){
      if(!b.mounted&&!b.parked)continue;
      // Once removed from circulation, a hull only returns after the player
      // crosses the outer apron, well beyond the boarding boundary.
      const outside=!b.zone.contains(p.x-d.origin,p.z,5);
      const nearby=b.parked&&Math.hypot(p.x-d.origin-b.x,p.z-b.z)<9;
      if(!b.zone.active()||(outside&&!nearby)){
        if(b===rider)rider=null;
        b.mounted=b.parked=false;
      }else if(b.mounted){
        b.seat+=(Number(wet)-b.seat)*(1-Math.exp(-12*dt));
        place(b,p,wet);
      }
    }
  }
  return {boats,position,nearest,reset,board,leave,tick,get rider(){return rider}};
}
