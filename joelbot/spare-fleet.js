// The empty hulls are distinct from NPC seats and the Palm service belt.
// Positions are local to the greybox. Only a carried hull follows the player.
function spareFleet(d,reachCandidates){
  const wave=waveSpares(d),lazy=lazySpares(d),boats=[];
  // NPC follow-up: a reserved hull for every guest ring whose rider was spun off (Lazy River d.canopy.vacancies, Wave Pool
  // d.pools.wave.waves.vacancies). Each is that same ring: it keeps its lane or mooring, boards like any spare and is
  // only active while its rider is off it. The rider reclaims it only when it is free (d.crowd.contact recycle).
  const C=d.canopy,W=d.pools.wave.waves,riders=d.crowd?.contact?.riders||[];
  const vacRiver={count:Math.max(0,...riders.filter(a=>a.zone==='canopy').map(a=>a.ringIndex+1)),vacated:'river',
    active:i=>!!C.vacancies?.has(i),color:()=>0xffd84a,
    at:(i,t)=>{const q=C.guestAt(i,t);return {x:q.x,y:C.river.surface+.08,z:q.z}},contains:(x,z,m)=>lazy.contains(x,z,m)};
  const vacWave={count:Math.max(0,...riders.filter(a=>a.fate==='ring').map(a=>a.ringIndex+1)),vacated:'wave',
    active:i=>!!W.vacancies?.has(i),color:i=>W.rings[i]?.color??0xffd84a,
    at:(i,t,p,dist)=>W.ringAt(i,t,p,dist),contains:(x,z,m)=>wave.contains(x,z,m)};
  for(const zone of [wave,lazy,vacRiver,vacWave]){
    for(let i=0;i<zone.count;i++)boats.push({zone,i,color:zone.color(i),ringFit:1,mounted:false,parked:false,seat:0});
  }
  // A dispatched tube changes owners, never becomes a second stock item.
  // Append slots lazily. Only reclaim a distant, unoccupied drop after
  // a whole guest circuit of loose hulls has accumulated.
  const firstPalm=boats.length,palm={vacated:'palm',active:i=>{
    const b=boats[firstPalm+i];return b.mounted||b.parked;
  }};
  // Only the lower torus bears on a roller. The larger decorative seam
  // can overhang without enough purchase to pull a hull off the paving.
  function lipContact(b){
    const belt=d.palm.queue.belt;
    if(b.afloat||!b.parked||Math.abs(b.y+.06-belt.height)>.16||
       belt.onDrums(b.x+d.origin,b.z))return null;
    const scale=d.palm.ringScale(b.kid),radius=.73*scale;
    const dx=Math.max(0,b.x-belt.start),side=b.z-belt.z,
      dz=Math.sign(side)*Math.max(0,Math.abs(side)-belt.halfWidth);
    const gap=Math.hypot(dx,dz);
    // The closed cheeks extend out from the hood. Never draw a hull
    // sideways around a post, or through an intervening collision face.
    if(!gap||gap>=radius||b.x<=belt.hood+.44+.988*scale)return null;
    const to={x:Math.min(b.x,belt.start),y:belt.height,z:belt.z};
    if(!clearReach({x:b.x+d.origin,y:b.y+.06,z:b.z},to))return null;
    return {age:0,side,dx:dx/gap,dz:dz/gap,base:b.y,
      rise:belt.height-.06-b.y,tilt:Math.atan2(.21,2*radius)};
  }
  function releasePalm(b,x,y,z,face,pool,ground,sx=x,sz=z){
    let slot=boats.findIndex((a,i)=>i>=firstPalm&&!a.mounted&&!a.parked);
    if(slot<0&&boats.length-firstPalm>=d.palm.queue.guests.length)
      slot=boats.findIndex((a,i)=>i>=firstPalm&&!a.mounted&&!a.inside&&Math.hypot(a.x-x,a.z-z)>36);
    if(slot<0)slot=boats.length;
    const rest=pool?Math.max(pool.surface-.16,pool.floorAt?.(x+d.origin,z)??-Infinity):ground-.06;
    Object.assign(b,{zone:palm,i:slot-firstPalm,x,y:rest,z,face,ringFit:1,pool,
      afloat:!!pool,seat:Number(!!pool),mounted:false,parked:true,settle:Math.max(0,y-rest),fallSpeed:0,dx:sx-x,dz:sz-z,drift:1});
    b.lip=lipContact(b);
    boats[slot]=b;
    if(!b.ticket)exiting=true;
  }
  // The runout rollers share the player conveyor footprint and the guest
  // shutter. A ring stays a world pickup until it enters the hood.
  const rolling=[];
  function rollPalm(dt,belt,dispatch,guestX){
    rolling.length=0;
    for(let i=firstPalm;i<boats.length;i++){
      const b=boats[i];
      if(!b.parked||b.afloat||b.settle>0||b.drift>0||Math.abs(b.y+.06-belt.height)>.16)continue;
      if(!b.inside&&!b.lip&&!belt.onDrums(b.x+d.origin,b.z))continue;
      rolling.push(b);
    }
    if(!rolling.length)return 0;
    rolling.sort((a,b)=>a.x-b.x);
    let limit=-Infinity,opening=0;
    for(const b of rolling){
      // Leave a tube diameter between loads, including normal guest returns.
      if(guestX<b.x)limit=Math.max(limit,guestX+1.78);
      if(b.lip){
        // The inside edge grips first. Ease across the rail, pick up
        // belt speed and let the trailing tube lower onto the drums.
        const e=b.lip;
        e.age+=dt;
        const u=Math.min(1,e.age/.78),pull=u*u*(3-2*u);
        b.z=belt.z+e.side*(1-pull);
        const load=Math.sin(Math.PI*pull);
        b.y=e.base+e.rise*pull+.089*load;
        // Keep the bow clear of the side post until aligned.
        const stop=belt.hood+1.3*(1-pull);
        b.x=Math.min(b.x,Math.max(limit,stop,b.x-belt.speed*pull*dt));
        if(u===1&&b.x<=belt.start)b.lip=null;
      }else{
        b.x=Math.min(b.x,Math.max(limit,b.x-belt.speed*dt));
        b.z+=(belt.z-b.z)*(1-Math.exp(-10*dt));
        b.y=belt.height-.06;
      }
      limit=b.x+1.78;
      b.inside=b.x<=belt.hood;
      // Lower the shutter over the final .52 of travel, clearing the
      // grips and trailing tube before the hull leaves its pickup slot.
      const remaining=b.x-(belt.hood-1.18);
      const u=Math.max(0,Math.min(1,remaining/.52));
      opening=Math.max(opening,Math.min(u*u*(3-2*u),(belt.hood+2.65-b.x)/1.5));
      if(remaining>0)continue;
      // Detach the slot, not just its visibility. The same object can then
      // leave a top tray with a rider without waking a second spare.
      boats[firstPalm+b.i]={zone:palm,i:b.i,mounted:false,parked:false};
      b.parked=b.inside=false;
      delete b.zone;delete b.pool;
      dispatch.enqueue(b);
    }
    return opening;
  }
  let rider=null,exiting=false;
  function reset(){rider=null;exiting=false;for(const b of boats)b.mounted=b.parked=false;C.restoreRing?.()}
  // The side rail bears weight even when the hood blocks the pickup.
  // Resolve the pose used for both reaching and drawing, leaving the
  // conveyor's ground datum and the separate end-on approach intact.
  function supportRail(b,q){
    const belt=d.palm.queue.belt;
    if(q.x>belt.start||q.x<=belt.hood||Math.abs(b.y+.06-belt.height)>.16)return;
    // runoutReturn: cap and wear plates span 1.02..1.15, up to .0905
    // above the drums. The dry lower tube rests .06 above the pose.
    const side=q.z-belt.z,offset=Math.abs(side)-1.085,arm=Math.abs(offset)-.065;
    const radius=.73*d.palm.ringScale(b.kid);
    // As the rounded .20 section leaves the rail, let it settle onto
    // the nearer surface. The tangent parabola bounds the circular arc.
    const cap=.091-Math.max(0,arm-radius)**2/.4;
    const rise=cap+(offset>0 ? .14 : 0); // paving is .14 below the drums
    if(rise<=0)return;
    // Rock across the cap from paving to drums. Blend through level
    // while the centre passes over it, independent of handle heading.
    const lean=Math.max(-1,Math.min(1,offset/.32))*rise/(radius+Math.abs(offset))*
      Math.max(0,1-b.settle/.23);
    q.pitch=Math.sign(side)*Math.atan(lean);
    q.y=Math.max(q.y,belt.height-.06+cap-arm*Math.abs(lean));
  }
  function position(b,t,p,dist){
    if(!b.parked&&!b.mounted){
      const q=b.zone.at(b.i,t,p,dist);
      if(!q)return null;
      return {x:q.x,y:q.y-.30,z:q.z,face:0};
    }
    const o=d.pools.wave;
    const y=b.parked&&b.afloat&&(b.zone===lazy||b.zone===vacRiver)?d.canopy.river.surface-.22:b.y;
    const crest=b.afloat&&(b.zone===wave||b.zone===vacWave) ? o.waves.hullY(b.x,b.z,t)-b.y:0;
    if(b.zone===palm){
      // Keep the dismounted slide's gentle bob. Do not slide a grounded
      // tube along the bank or pull a worn one away from the player.
      const free=b.parked&&b.afloat&&b.pool===d.runout;
      const bob=free?.025*Math.sin(t*3+b.i):0;
      const sway=free&&b.x<d.pools.runout.rim-1&&b.x>d.pools.runout.lip+1?.09*Math.sin(t*1.2+b.i):0;
      const q={x:b.x+b.dx*b.drift+sway,y:y+b.settle+bob,z:b.z+b.dz*b.drift,face:b.face};
      if(b.lip?.dx){
        const e=b.lip,u=Math.min(1,e.age/.78),rest=1-u*u*(3-2*u);
        const rock=rest*Math.max(0,1-b.settle/.23)*(b.dx||b.dz?1-b.drift:1);
        q.y+=.105*rock;
        q.pitch=e.tilt*e.dz*rock;q.bank=-e.tilt*e.dx*rock;
      }else if(b.parked&&!b.afloat)supportRail(b,q);
      return q;
    }
    return {x:b.x,y:y+crest*b.seat,z:b.z,face:b.face};
  }
  // Test the short reach only for nearby tubes. Do not reach through a
  // railing, a rock face or the deck of a bridge above the river.
  function clearReach(p,q){
    const dx=q.x+d.origin-p.x,dz=q.z-p.z,n=Math.ceil(Math.hypot(dx,dz)/.15);
    const cx=p.x+dx/2,cz=p.z+dz/2,rx=Math.abs(dx)/2+.1,rz=Math.abs(dz)/2+.1;
    // Only the broadphase changes. Keep the old ordered reach and surface tests.
    const candidates=reachCandidates?reachCandidates(cx,cz,rx,rz):d.platforms;
    for(const b of candidates){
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
      const water=b.zone===palm?b.pool:b.zone===wave||b.zone===vacWave?d.wave:d.canopy.river;
      const floating=!b.parked||b.afloat;
      if(b.inside||!b.zone.active(b.i)||(floating&&pool!==water))continue;
      const q=position(b,t,p,dist);
      if(!q)continue;
      const r=Math.hypot(p.x-d.origin-q.x,p.z-q.z);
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
    if(b.zone===palm){
      b.settle=b.drift=0;b.lip=null;b.pool=d.waterAt(p);
      b.afloat=!!b.pool&&(wet||b.pool===d.runout&&p.y<b.pool.surface);
      b.y=b.afloat?Math.max(b.pool.surface-.16,b.pool.floorAt?.(p.x,p.z)??-Infinity):p.y+(b.mounted?.28:-.06);
      if(b.parked)b.lip=lipContact(b);
      return;
    }
    const water=b.zone===wave||b.zone===vacWave?d.wave:d.canopy.river;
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
    place(rider,p,wet||(rider.zone===lazy||rider.zone===vacRiver)&&d.waterAt(p)===d.canopy.river);
    rider=null;
  }
  function tick(p,dt,wet,inAir){
    // A jump off the ring must finish before any fresh automatic catch.
    if(!inAir)exiting=false;
    for(const b of boats){
      if(!b.mounted&&!b.parked)continue;
      // Once removed from circulation, a hull only returns after the player
      // crosses the outer apron, well beyond the boarding boundary.
      if(b.zone===palm&&b.parked&&(b.settle>0||b.drift>0)){
        b.drift=Math.max(0,b.drift-3.5*dt);
        b.fallSpeed+=18*dt;b.settle=Math.max(0,b.settle-dt*b.fallSpeed);
      }
      const outside=b.zone!==palm&&!b.zone.contains(p.x-d.origin,p.z,5);
      const nearby=b.parked&&Math.hypot(p.x-d.origin-b.x,p.z-b.z)<9;
      if(!b.zone.active(b.i)||(outside&&!nearby)){
        if(b===rider)rider=null;
        b.mounted=b.parked=false;
      }else if(b.mounted){
        b.seat+=(Number(wet)-b.seat)*(1-Math.exp(-12*dt));
        place(b,p,wet);
      }
    }
  }
  return {boats,releasePalm,rollPalm,position,nearest,reset,board,catchLanding,leave,tick,get rider(){return rider}};
}
