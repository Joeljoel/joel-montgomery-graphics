'use strict';
// Only the private climb loads this script. All coordinates except platform.x
// are local to the park. The view samples these same clocks, including in a cut.
globalThis.createSummitRooftop=(w,solid)=>{
  const {d,mouth,boss}=w,{combatDeck,flights,roof}=d.summitLayout;
  const [west,east,north,south,floor]=combatDeck,flight=flights[3],cx=flight.x-d.origin;
  const lip=south-.06,head=roof.eave-floor-.18,half=flight.w/2;
  const clamp=u=>Math.max(0,Math.min(1,u));
  const r=w.rooftop={panels:[],head,events:[],eventId:0,epoch:0,fallDuration:1.24};
  const cap=d.summitLayout.vaultRails[2];
  // Victory precedes the chip close-up. A completed restore can have no
  // burst schedule at all. Only the wide film owns these two releases.
  r.ruptured=()=>{
    const c=w.cinematic;
    return c.exploded&&c.blastAt>0&&c.t>=c.blastAt||!c.active&&c.done&&w.cleared;
  };
  r.capRelease=()=>Math.max(w.cinematic.vaultAt+w.finaleStaging.vaultHalf,w.cinematic.burstAt.chain3);
  const rail={kind:'wardenRail',camera:false};
  // Fixed footprints. Each hanging section has its own underside and can
  // release independently. Only the final two leaves share the exit lock.
  function bank(side,x,z,nx,nz,len,beats){
    const span=len/beats.length,exit=side==='exit';
    for(let i=0;i<beats.length;i++){
      const along=(i+.5)*span-len/2,X=x+nz*along,Z=z-nx*along;
      const body=exit?mouth.solid:solid(X,Z,nx ? .36 : span,nx ? span : .36,floor,head,rail);
      Object.assign(body,rail,{bottomAt:()=>body.h-body.thickness});
      r.panels.push({id:r.panels.length,side,x:X,z:Z,nx,nz,span,body,
        yaw:Math.atan2(nx,nz),beat:beats[i],delay:side==='entry'?0:.018+.088*Math.hypot(x-cx,z-lip)/34,
        split:exit?Math.sign(along):0});
    }
  }
  const ns=(side,x,a,b,dir,beats)=>bank(side,x,(a+b)/2,dir,0,b-a,beats);
  const ew=(side,z,a,b,dir,beats)=>bank(side,(a+b)/2,z,0,dir,b-a,beats);
  // The low guard leaves sky above the pedestal. These two leaves descend
  // behind the supply manifold and shear with the last two quenching hits.
  const l=boss.x-boss.screen,h=boss.x+boss.screen;
  ew('north',north+.06,west,l,-1,['panel0','panel0','sever']);
  // The outward normals reverse panel order here. Start the first tear
  // beside the stuck arm, in sight from F4, then down the east bank.
  ew('north',north+.06,l,h,-1,['quench1','quench2']);
  ew('north',north+.06,h,east,-1,['panel1','panel2','crash']);
  ns('east',east-.06,north,south,1,['sever','supply2','panel2','crash','crash']);
  // Leave the full F4 tread accessible until both shoes come down.
  function flank(a,b){
    const n=Math.max(1,Math.round((b-a)/3.65));
    ew('south',lip,a,b,1,Array.from({length:n},(_,i)=>{
      const x=a+(i+.5)*(b-a)/n;
      return x<boss.x-6?'supply0':x>boss.x+6?'supply2':'supply1';
    }));
  }
  flank(west,cx-half);flank(cx+half,east);
  ew('entry',lip,cx-half,cx+half,1,['quench2','quench1']);
  const a=mouth.z-mouth.d/2,b=mouth.z+mouth.d/2;
  ns('west',mouth.x,north,a,-1,['west','west']);
  ns('west',mouth.x,b,south,-1,['west','west']);
  ns('exit',mouth.x,a,b,-1,['exit','exit']);
  // Follow the real pitch under the canopy, and the steel tie at
  // the perimeter. No suspended net or new surface to land on inside.
  const mid=(roof.z0+roof.z1)/2,run=(roof.z1-roof.z0)/2;
  const under=(x,z)=>Math.min(roof.ridge-(roof.ridge-roof.eave)*Math.abs(z-mid)/run,
    floor+head+Math.max(0,Math.min(x-d.origin-west,east-x+d.origin,z-north,south-z)-.55)*4);
  solid((west+east)/2,(north+south)/2,east-west,south-north,roof.ridge,.2,
    {...rail,bottomAt:under,topAt:(x,z)=>under(x,z)+.2});

  // One record per mechanical beat, not per slat or render frame. An
  // optional audio consumer can read ids after its cursor. No sound fallback.
  function emit(cue,beat,panel,count=1){
    const e={id:++r.eventId,epoch:r.epoch,t:w.clock,cue,beat,count,
      x:panel?.x??cx,y:floor,z:panel?.z??lip};
    r.events.push(e);if(r.events.length>32)r.events.shift();
  }
  const pending=[];
  function rattle(beat,force){
    r.shock=w.clock;r.force=force;
    if(force>=.42||w.clock-r.impact>.28){r.impact=w.clock;r.strength=force}
    r.movingUntil=Math.max(r.movingUntil,w.clock+.56);
    if(w.clock-r.lastRattle>.25){emit('roof_gate_rattle',beat);r.lastRattle=w.clock}
  }
  // A missed opening can produce another impact but never duplicate
  // destruction. A burst travels from the first loose mount to its neighbours.
  function hit(beat,force=1){
    if(!r.arrived||mouth.solid.broken)return;
    const release=beat==='exit'||beat==='west';
    if(release&&!w.cinematic.exploded)return;
    rattle(beat,force);
    let n=0,first;
    for(const p of r.panels)if(p.beat===beat&&p.fallAt===Infinity){
      first??=p;
      p.fallAt=w.clock+(release?0:.095+.065*n);
      n++;
    }
    if(!n)return;
    r.broken+=n;r.movingUntil=Math.max(r.movingUntil,first.fallAt+.065*(n-1)+r.fallDuration);
    emit(beat==='exit'?'roof_gate_exit':'roof_gate_tear',beat,first,n);
    pending.push({at:first.fallAt+.49,first,n});
  }
  r.hit=hit;
  function drops(){
    for(let i=pending.length-1;i>=0;i--)if(w.clock>=pending[i].at){
      const {first,n}=pending.splice(i,1)[0];emit('roof_gate_drop',first.beat,first,n);
    }
  }
  // The shoe accelerates down from the housing to the common .56 s
  // slam. Both the view and the stock collision query use this same edge.
  function seat(p,t){
    const u=clamp((t-p.delay)/(.56-p.delay));
    p.bottom=(head-.46)*(1-u*(.43+.57*u));
    p.body.h=floor+head;p.body.thickness=head-p.bottom;p.body.broken=false;
  }
  function clearFallen(){
    const burst=r.ruptured();
    cap.broken=burst&&(w.cinematic.done||w.cinematic.t>=r.capRelease());
    for(const p of r.panels){
      if(burst&&p.side==='entry'){p.body.broken=true;continue}
      if(p.split||w.clock-p.fallAt<.43)continue;
      // The last stair has no stock lip. Its bottom three links remain
      // bolted down as a kerb. Other banks already have a real 1.08 m rail.
      if(p.side==='entry')p.body.h=floor+(p.body.thickness=1.08);
      else p.body.broken=true;
    }
  }
  function unlock(){
    mouth.open=1;mouth.solid.broken=true;
    mouth.solid.h=floor;mouth.solid.thickness=0;
  }
  // A retry retains earned damage exactly as the roof mask, panel and
  // supply flags do. Settle loose fragments without replaying any cues.
  r.restore=full=>{
    pending.length=r.events.length=0;r.epoch++;r.force=0;r.shock=r.lastRattle=r.impact=-Infinity;r.strength=0;
    r.arrived=r.sealed=!full&&w.reached===4;r.start=r.arrived?-Infinity:Infinity;
    r.broken=0;r.movingUntil=-Infinity;
    for(const p of r.panels){
      const gone=p.beat&&!full&&(w.cleared||p.fallAt<Infinity);
      p.fallAt=gone?-Infinity:Infinity;if(gone)r.broken++;
      seat(p,r.arrived?1:0);
    }
    mouth.open=0;clearFallen();if(w.cleared)unlock();
  };
  // A real fall or hop over a broken lip uses the existing safe retry,
  // retaining all earned breaks. The intact west bank still blocks the slide.
  r.step=(p,env)=>{
    if(w.cleared)return;
    const x=p.x-d.origin,z=p.z;
    if(!r.arrived){
      if(env.airborne||z>lip-1.42||z<north+.86||x<west+.86||x>east-.86||
         !d.aboard(p,d.orange.summit.deck)||!w.cannons.every(c=>c.gate.broken))return;
      r.arrived=true;r.start=w.clock;r.movingUntil=w.clock+1.15;emit('roof_gate_drive','arrival');
    }
    if(x<west-.32||x>east+.32||z<north-.32||z>south+.32){
      env.recover(()=>w.place(p));return true;
    }
    if(!r.sealed){
      const t=w.clock-r.start;
      // Brake only motion back under a travelling shutter, including a
      // dash on the commit tick. Keep lateral motion, jumping and aim live.
      if(z>lip-.83)p.vz=Math.min(0,p.vz);
      if(z<north+.83)p.vz=Math.max(0,p.vz);
      if(x>east-.83)p.vx=Math.min(0,p.vx);
      if(x<west+.83)p.vx=Math.max(0,p.vx);
      for(const panel of r.panels)seat(panel,t);
      if(t>=.56){
        r.sealed=true;r.strength=r.force=.8;r.impact=r.shock=w.clock;
        emit('roof_gate_slam','arrival');env.impact();
      }
    }
    if(pending.length||w.clock<r.movingUntil&&r.broken)clearFallen();
    if(pending.length)drops();
  };
  // Only the actual rupture shears the west pins. The solid stays put
  // through the first kick, until both leaves have cleared the opening.
  r.cinema=(was,t)=>{
    const {exploded,blastAt}=w.cinematic;
    if(exploded&&!mouth.solid.broken){
      if(was<blastAt){hit('west');hit('exit')}
      mouth.open=1-(1-clamp((t-blastAt)/.32))**3;
      if(mouth.open===1){unlock();emit('roof_gate_clear','exit',mouth)}
    }
    clearFallen();
    drops();
  };
  return r;
};
