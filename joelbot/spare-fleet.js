// The empty hulls are distinct from NPC seats and the Palm service belt.
// Positions are local to the greybox. Only a carried hull follows the player.
function spareFleet(d){
  const wave=waveSpares(d),lazy=lazySpares(d),boats=[];
  for(const zone of [wave,lazy]){
    for(let i=0;i<zone.count;i++)boats.push({zone,i,color:zone.color(i),ringFit:1,mounted:false,parked:false,seat:0});
  }
  let rider=null,exiting=false;
  function reset(){rider=null;exiting=false;for(const b of boats)b.mounted=b.parked=false}
  function position(b,t){
    if(!b.parked&&!b.mounted){
      const q=b.zone.at(b.i,t);
      return {x:q.x,y:q.y-.30,z:q.z,face:0};
    }
    const o=d.pools.wave;
    const y=b.parked&&b.afloat&&b.zone===lazy?d.canopy.river.surface-.22:b.y;
    const crest=b.afloat&&b.zone===wave ? o.waves.hullY(b.x,b.z,t)-b.y:0;
    return {x:b.x,y:y+crest*b.seat,z:b.z,face:b.face};
  }
  // Test the short reach only for nearby tubes. Do not reach through a
  // railing, a rock face or the deck of a bridge above the river.
  function clearReach(p,q){
    const dx=q.x+d.origin-p.x,dz=q.z-p.z,n=Math.ceil(Math.hypot(dx,dz)/.15);
    const cx=p.x+dx/2,cz=p.z+dz/2,rx=Math.abs(dx)/2+.1,rz=Math.abs(dz)/2+.1;
    for(const b of d.platforms){
      if(b.broken||b.oneWay||Math.abs(b.x-cx)>b.w/2+rx||Math.abs(b.z-cz)>b.d/2+rz)continue;
      for(let j=1;j<=n;j++){
        const f=j/n,x=p.x+f*dx,z=p.z+f*dz,y=p.y+.58+(q.y+.36-p.y-.58)*f;
        if(inBounds(b,x,z,.07)&&y>undersideAt(b,x,z)&&y<(b.topAt?b.topAt(x,z):b.h))return false;
      }
    }
    return true;
  }
  function nearest(p,t,wet=false,landing=null){
    if(rider||d.carrying||d.transfer||d.sliding||d.palm.raft?.mounted)return null;
    const pool=d.waterAt(p);
    let best=null,dist=landing?.radius??1.65;
    for(const b of boats){
      const water=b.zone===wave?d.wave:d.canopy.river;
      const floating=!b.parked||b.afloat;
      if(!b.zone.active()||(floating&&pool!==water))continue;
      const q=position(b,t),r=Math.hypot(p.x-d.origin-q.x,p.z-q.z);
      // Two surface swimmers can be on opposite slopes of a tall crest.
      // Keep the vertical reach limit for a player on a deck or bank.
      if(r>=dist||(!(wet&&floating)&&Math.abs(p.y-q.y)>=1.75))continue;
      if(landing){
        if(!floating)continue;
        // Boots cross the upper vinyl, even when the surface is moving.
        const last=position(b,t-landing.dt);
        if(landing.y<last.y+.55||p.y>q.y+.55)continue;
      }
      if(clearReach(p,q)){best=b;dist=r}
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
  function board(p,t,wet,landing){
    const b=nearest(p,t,wet,landing);
    if(!b)return false;
    exiting=false;rider=b;b.rest=b.doze=0;b.parked=false;b.mounted=true;b.seat=Number(wet);
    place(b,p,wet);
    return true;
  }
  function catchLanding(p,t,dt,y,wet){
    if(exiting||p.vy>=0||p.y>=y)return false;
    return board(p,t,wet,{y,dt,radius:.8*d.palm.ringScale(false)});
  }
  function leave(p,wet){
    if(!rider)return;
    exiting=true;
    rider.mounted=false;rider.parked=true;rider.seat=Number(wet);
    place(rider,p,wet||rider.zone===lazy&&d.waterAt(p)===d.canopy.river);
    rider=null;
  }
  function tick(p,dt,wet,inAir){
    // A jump off the ring must finish before any fresh automatic catch.
    if(!inAir)exiting=false;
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
  return {boats,position,nearest,reset,board,catchLanding,leave,tick,get rider(){return rider}};
}
