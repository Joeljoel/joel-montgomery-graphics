import {summitImpact,distanceToFlow,distanceToShore,inWorks} from './park-audio-locations.js?v=0.1437.0-dev';
// Acoustic presentation only. No writes to game state, and never tick a secondary sim.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const around=(x,z,y,p,range,rise=.8)=>1-smooth(Math.hypot(p.x-x,p.z-z,(p.y-y)*rise)/range);
// Extended outdoor sources hold a useful middle distance; the tail removes
// inaudible voices gradually instead of imposing the local one-shot radius.
export function outdoorField(distance,near,half,end){
  const r=Math.max(0,distance-near)/(half-near);
  return (1-smooth((distance-half)/(end-half)))/(1+r*r);
}
const exterior=(x,z,y,p,n,h,e,v=.9)=>outdoorField(Math.hypot(p.x-x,p.z-z,(p.y-y)*v),n,h,e);
function waterSide(a,p,tol){
  if(!a||Math.abs(p.y-a.surface)>6||Math.abs(p.x-a.x)>a.w/2+tol||Math.abs(p.z-a.z)>a.d/2+tol)return 0;
  const height=1-smooth((Math.abs(p.y-a.surface)-1)/6);
  if(a.contains(p.x,p.z))return height;
  for(const [x,z] of [[tol,0],[-tol,0],[0,tol],[0,-tol]])if(a.contains(p.x+x,p.z+z))return .36*height;
  return 0;
}
// At most three location buses, separately from the single rider-water layer.
export function parkAmbience(ctx,bus,load,source,fx,warm=()=>{}){
  let ride=null,turn=0,face=0,rideT=0,scan=-1,chatAt=0,breakAt=0,ringAt=0,lastScene=null,listener=null;
  let roster=new WeakMap(),feetAt=0,preflight=0,lastGuest=null;
  // The budget caps mixed footsteps across actors, never the committed player foot.
  function step(actor,beat,time,x,y,z,id){
    if(!listener||!Number.isFinite(beat)||Math.abs(listener.y-y)>4.3)return;
    const dx=x-listener.x,dz=z-listener.z,k=dx*dx+dz*dz;
    if(k>190)return;
    const b=Math.floor(beat);
    let was=roster.get(actor);
    if(!was){roster.set(actor,{b,time,beat});return}
    const gap=time-was.time,cross=(b!==was.b&&!(was.beat-beat>1.2&&was.beat>=2));
    Object.assign(was,{b,time,beat});
    if(gap>.19||gap<0||!cross||now()<feetAt)return;
    const gain=(id==='enemy_contact_step'?.29:id==='water_rev2_wade'?.24:.33)*(1-smooth(Math.sqrt(k)/14));
    if(gain>.045){fx(id,gain);feetAt=now()+.10}
  }
  function at(d,id,x,y,z,range,amp){
    if(!listener||lastScene!==d||!d?.greybox)return;
    if(id.startsWith('works_')&&!inWorks(d,listener))return;
    const g=amp*around(x,z,y,listener,range,id.startsWith('works_')?1.54:1.20);
    if(g>.055)fx(id,g);
  }
  let riderBed=null,riderWanted=false,riderVersion=0;
  const active=new Map();
  let liveLocationVoices=0;
  const now=()=>ctx.currentTime;
  const tone=(g,x,ms)=>g.setTargetAtTime(x,now(),ms);
  function mount(b,id){
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=2350;f.Q.value=.25;f.connect(bus);
    const start=b.duration ? (Math.round(now()*3)*.267)%b.duration : 0;
    const s=source(b,f,0,now(),true,start);
    s.s.addEventListener('ended',()=>f.disconnect(),{once:true});
    return {id,s,f,last:0,pitch:1,bright:2350};
  }
  function set(a,g,bright,pitch=1,rider=false){
    if(Math.abs(a.last-g)>.004||g===0&&a.last!==0){tone(a.s.g,g,rider ? .065 : .14);a.last=g}
    if(Math.abs(a.bright-bright)>65){tone(a.f.frequency,bright,.095);a.bright=bright}
    if(Math.abs(a.pitch-pitch)>.011){tone(a.s.s.playbackRate,pitch,.105);a.pitch=pitch}
  }
  function wash(d,p,flight,eligible,gtime){
    const r=d?.sliding,course=r?.orange?d?.orange?.current?.():r?.course;
    const wet=eligible&&!!r&&Boolean(r.orange?d.orange?.ready?.():d.slide?.ready?.());
    if(!wet){
      ride=null;turn=0;riderWanted=false;
      if(riderBed){riderBed.s.stop(.18);riderBed=null}
      return;
    }
    const changed=ride!==r,dt=changed?.018:Math.min(.10,Math.max(.008,gtime-rideT));
    const dy=changed?0:Math.atan2(Math.sin(p.face-face),Math.cos(p.face-face));
    // Estimate actual trough turn rate from the rig facing shared with movement.
    // Normalizing by simulation dt keeps the same result at 30 or 60 frames/s.
    const speed=r.orange?(r.v||12):(course?.speed??15)*(.42+.58*clamp(r.s/22));
    const rate=Math.abs(dy)/dt;
    const border=clamp(Math.abs(r.lane||0));
    const curve=clamp((rate-.055)/1.12);
    const signal=Math.max(curve,border*.73)*smooth((speed-4)/11);
    turn+=(signal-turn)*(1-Math.exp(-dt*(signal>turn?8:4.2)));
    face=p.face;ride=r;rideT=gtime;
    if(!riderWanted){
      riderWanted=true;const token=++riderVersion;
      load('park-bed-bank').then(b=>{
        if(b&&riderWanted&&token===riderVersion&&!riderBed&&ctx.state==='running')riderBed=mount(b,'park-bed-bank');
      });
    }
    if(riderBed)set(riderBed,.045+turn*.70,1230+turn*1680,.80+.26*clamp((speed-5)/21),true);
  }
  function select(candidates){
    // Nearby moving guests can outrank a quiet long-distance park bed; the
    // priority changes selection, not their gain. Retain incumbents on ties.
    const rank=c=>c.g*(c.id==='park-guest-slide-bed'?1.85:1)+(active.has(c.id)?.012:0);
    candidates.sort((a,b)=>rank(b)-rank(a));
    const wanted=new Map();
    for(const c of candidates){
      if(c.g<(active.has(c.id)?.014:.021)||wanted.has(c.id))continue;
      wanted.set(c.id,c);if(wanted.size===3)break;
    }
    for(const [id,a] of active)if(!wanted.has(id)){a.voice?.s.stop(wanted.has('park-guest-slide-bed')?.125:.27);active.delete(id)}
    // Gain budget applies only to the 3 location beds: score, player, NPC
    // dialogue and one-shots are untouched. Preserve each source's ratio.
    const total=[...wanted.values()].reduce((n,c)=>n+c.g,0),headroom=Math.min(1,.99/Math.max(.01,total));
    for(const [id,next] of wanted){
      next.g*=headroom;
      let a=active.get(id);
      if(a){
        a.target=next;
      }else{
        a={target:next};active.set(id,a);
      }
      if(a.voice){set(a.voice,next.g,next.bright,next.pitch);continue}
      if(a.pending||liveLocationVoices>=3)continue;
      a.pending=true;
      load(id).then(b=>{
        a.pending=false;
        if(active.get(id)!==a)return;
        if(!b||ctx.state!=='running'){active.delete(id);return}
        if(liveLocationVoices>=3)return; // wait for the outgoing fade's ended event
        a.voice=mount(b,id);liveLocationVoices++;
        a.voice.s.s.addEventListener('ended',()=>{liveLocationVoices--},{once:true});
        const t=a.target;set(a.voice,t.g,t.bright,t.pitch);
      });
    }
  }
  function clear(fade=.025){
    riderVersion++;riderWanted=false;ride=null;riderBed?.s.stop(fade);riderBed=null;turn=0;
    for(const a of active.values())a.voice?.s.stop(fade);
    active.clear();scan=-1;lastScene=null;
    chatAt=breakAt=ringAt=feetAt=preflight=0;listener=null;lastGuest=null;roster=new WeakMap();
  }
  function update(d,p,flight,play,time){
    if(!play||!d?.greybox){if(lastScene)clear(.14);return}
    if(lastScene&&lastScene!==d)clear(.08);
    lastScene=d;listener=p;
    wash(d,p,flight,play,time);
    const t=now();if(t<scan)return;scan=t+.14;
    const o=d.origin,x=p.x-o,z=p.z,c=d.canopy,w=d.works,wp=d.pools?.wave;
    const candidates=[],works=inWorks(d,p);
    const add=(id,g,bright=2300,pitch=1)=>{if(g>.012)candidates.push({id,g,bright,pitch})};
    const r=d.sliding;
    if(r){
      add('water_rev2_slide_flow_bed',(r.orange?d.orange?.ready?.():d.slide?.ready?.())?.46:0,1550,.96);
      select(candidates);return;
    }
    const river=!works&&c?.fill>0?waterSide(c.river,p,4):0;
    add('water_rev2_lazy_river_bed',river*.77*Math.sqrt(c?.fill||0),1650+river*500);
    const palmWet=d.slide?.ready?.(),summitWet=d.orange?.ready?.();
    const flowClose=distanceToFlow(d,p,palmWet,summitWet);
    const riverPool=palmWet?waterSide(d.runout,p,8):0;
    const aud=outdoorField(flowClose,2.5,20,49);
    if(!works)add('water_rev2_slide_flow_bed',Math.max(aud*.57,riverPool*.49),1450+730*aud,.96);
    const hit=summitWet?summitImpact(d):null;
    if(hit&&!works)add('park-runoff-impact-bed',.64*exterior(hit.x,hit.z,hit.y,p,3.5,23,59,.98),2250);
    const fountain=d.fountain;
    if(fountain&&!d.evac?.offline&&!works){
      const f=exterior(fountain.x,fountain.z,fountain.h,p,3.5,20,56,1.08);
      add('amb_water_fountain_loop',f*.44,1420+880*f);
    }
    const surf=!!wp?.waves.on();
    if(surf&&!works){
      const f=wp.waterfall;
      if(f){
        const fY=Math.max(wp.surface||8,Math.min(f.top,p.y)); // falling column, not two duplicated emitters
        add('park-bed-fall',.63*exterior(o+f.x,f.z,fY,p,4,22,53),1950);
      }
      const along=wp.along(x,z);
      const bankDist=typeof wp.edge==='function'?distanceToShore(wp,x,z):Math.abs(along-wp.waterU);
      const onBank=outdoorField(Math.hypot(bankDist,Math.max(0,Math.abs(p.y-d.wave.surface)-1.2)*2.0),2,22,55);
      add('amb_water_wave_shore_loop',onBank*.64,1450+1000*onBank);
      if(onBank>.46&&t>breakAt&&wp.waves.influence(along,time)>.50){
        fx('water_rev2_wave_break',onBank*.41);breakAt=t+1.46;
      }
    }
    // Use the current exposed pump units, not a powered flag on an unused schematic.
    if(d.turbineOn&&w?.units&&works){
      let energy=0;
      for(const unit of w.units)if(unit.running&&unit.outlet)energy+=exterior(unit.outlet.x,unit.outlet.z-5.4,9.9,p,3,17,36,1.44)**2;
      if(w.online&&w.hall)energy+=around(w.hall.x,w.hall.z,12,p,9,1.45)**2*.35;
      const e=clamp(Math.sqrt(energy));
      if(w.tripped&&w.crank)energy+=around(w.crank.x,w.crank.z,12,p,20,1.6)**2*.40;
      add('park-bed-pump',clamp(Math.sqrt(energy))*.83,1220+e*510);
    }
    if(works&&d.turbineOn&&w?.tripped&&w.drain&&w.mouth){
      const a=around(w.drain.x,w.drain.z,w.drain.y+1,p,21,1.53),b=around(w.mouth.x,w.mouth.z,w.mouth.h-2,p,17,1.5);
      add('park-works-pipe-bed',Math.max(a,b*.77)*.87,1550+700*a);
    }
    if(t>=preflight){
      preflight=t+.28;
      if(palmWet&&flowClose<29){warm('guest_body_splash');warm('guest_raft_splash')}
      if(works&&w?.tripped){
        for(const id of ['works_piston_up','works_piston_drop','works_ram_drop','works_jaw_contact','works_platform_start','works_platform_stop','works_vent_burst','works_jet_launch'])warm(id);
      }

    }
    if(works&&w?.tripped&&w.perimeter){
      let gain=0;
      for(const b of [...w.perimeter.lifts,w.perimeter.shuttle])
        if(b.audioMoving)gain=Math.max(gain,.44*around(b.x,b.z,b.h,p,16,1.45));
      add('park-bed-lift',gain,1720);
    }
    const wheel=works?null:c?.hydro?.wheel;
    if(wheel?.speed>.002)add('park-bed-wheel',.55*exterior(o+wheel.x,wheel.z,wheel.y-4,p,4,22,54)*(0.38+.62*smooth(wheel.speed/.12)),1600);
    const car=d.hillside?.station?.car;
    if(!works&&car&&d.connected&&Number.isFinite(car.goal)&&Math.abs(car.goal-car.z)>.02&&car.elapsed>0){
      add('park-bed-gondola',.54*exterior(car.x,car.z,car.h,p,2,13,34,1.1),1500,.94+.15*clamp(car.elapsed));
    }
    for(const [L,power] of [[d.hillside?.lift,d.connected],[c?.lift,w?.online]])
      if(L&&power&&(!works||L===c?.lift)&&Math.abs(L.goal-L.h)>.02)add('park-bed-lift',.47*exterior(L.x,L.z,L.h,p,2,11,28,1.1),1450);
    let crowd=0,nearest,dist=6,guestSlide=0;
    // Reuse visible pose samples. Skip square-distance broad phase before the root.
    for(const a of d.crowd?.agents||[]){
      const q=a.lastQ;if(!q||q.ejected)continue;
      const dx=q.x-x,dy=q.y-p.y,dz=q.z-z,sq=dx*dx+dy*dy+dz*dz;
      const sliding=palmWet&&a.zone==='palm'&&q.bank!==undefined&&(a.phase==='ride'||a.trip);
      if(sq>169||!a.shown())continue;
      const dd=Math.sqrt(sq);
      if(!sliding&&!q.swim&&!q.raft&&!q.wade)crowd+=1-smooth(dd/13);
      if(dd<dist){nearest=a;dist=dd}
    }
    if(palmWet&&!works)d.palm?.queue?.visitRides?.((u,v,z,body)=>{
      guestSlide=Math.max(guestSlide,around(o+u,z,v,p,26,1.45)*(body?.64:1));
    });
    add('amb_guest_crowd_loop',.72*smooth((crowd-.75)/4.8),1850);
    // A rider can cross a narrow audible segment between two scans. Keep a
    // brief natural wash tail in this vicinity, not a loop per rider.
    if(guestSlide>.055)lastGuest={t,x:p.x,y:p.y,z:p.z,g:guestSlide};
    else if(lastGuest&&!works&&palmWet&&Math.hypot(p.x-lastGuest.x,p.y-lastGuest.y,p.z-lastGuest.z)<8)
      guestSlide=lastGuest.g*(1-smooth((t-lastGuest.t)/.49));
    if(guestSlide>.055)warm('park-guest-slide-bed');
    add('park-guest-slide-bed',guestSlide*.70,1610+guestSlide*970,.88+guestSlide*.15);
    if(nearest){
      const a=nearest,q=a.lastQ; // gait contacts are emitted by the rig, not by this scan
      if(t>chatAt&&dist<3.6&&!q.swim){
        fx(a.kid?'guest_kid_bubble_greet':a.role==='guest'?'guest_adult_honey_greet':a.role==='guard'?'guest_guard_calm_greet':'guest_adult_reed_greet',.29);
        chatAt=t+6;
      }
    }
    // A ring displaces water even while the crawl animation is off. It never triggers an arm sample.
    if((d.spares?.rider||d.palm?.raft?.mounted)&&flight==='float'&&Math.hypot(p.vx,p.vz)>1.35&&t>ringAt){
      fx('water_ring_bob',.26);ringAt=t+.66;
    }
    select(candidates);
  }
  return {update,clear,at,step,
    get state(){return {ride:!!riderBed,turn,bus:[...active.entries()].map(([id,a])=>[id,a.target.g,!!a.voice])}}};
}

