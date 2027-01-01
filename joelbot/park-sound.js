// One context and clock, shared with the existing effects bus. No Lab UI dependency.
import base from './audio-lab/manifest.js?v=0.463.0-dev';
import augmentWater from './audio-lab/water-ambience.js?v=0.450.0-dev';
import {parkAmbience} from './park-ambience.js?v=0.1437.0-dev';
import augmentThrowers from './audio-lab/thrower-sounds.js?v=0.459.0-dev';
import {throwerSound} from './thrower-sfx.js?v=0.459.0-dev-warm2';
import augmentRocket,{rocketEvents,sprintCruise} from './audio-lab/rocket-booster.js?v=0.456.0-dev';
import augmentPark from './audio-lab/park-followup.js?v=0.460.0-dev';
import footstepFoley from './audio-lab/footstep-foley.js?v=0.461.0-dev';
import augmentWaterDash from './audio-lab/water-dash.js?v=0.462.0-dev';
import augmentRocketTail,{rocketTapers} from './audio-lab/rocket-tail.js?v=thruster-decay-stage1';
const motionBoosts={...rocketEvents,...rocketTapers};
const softBoosts=new Set(Object.values(rocketTapers));
const catalog=augmentRocketTail(augmentWaterDash(footstepFoley(augmentPark(augmentRocket(augmentThrowers(augmentWater(base)))))));
catalog.clips.crawlerGrating={url:'sfx/roof_gate_rattle_01.wav',frames:24776,rate:48000};
const beat=60/catalog.bpm, music=new Map(catalog.music.map(m=>[m.id,m]));
music.set('torque',{role:'bed',url:'music/torque.wav',rate:48000,frames:1228800});
music.set('scrubDefeat',{role:'cue',url:'music/scrubDefeat.wav',rate:48000,frames:95040});
const scrubClips={
  "scrubGrip": {
    "url": "sfx/scrubGrip.wav",
    "rate": 32000,
    "frames": 10560
  },
  "scrubWind": {
    "url": "sfx/scrubWind.wav",
    "rate": 32000,
    "frames": 25280
  },
  "scrubDrive": {
    "url": "sfx/scrubDrive.wav",
    "rate": 32000,
    "frames": 24960
  },
  "scrubSlam": {
    "url": "sfx/scrubSlam.wav",
    "rate": 32000,
    "frames": 35200
  },
  "scrubSkid": {
    "url": "sfx/scrubSkid.wav",
    "rate": 32000,
    "frames": 27840
  },
  "scrubRam": {
    "url": "sfx/scrubRam.wav",
    "rate": 32000,
    "frames": 13440
  },
  "scrubContact": {
    "url": "sfx/scrubContact.wav",
    "rate": 32000,
    "frames": 13120
  },
  "scrubDent": {
    "url": "sfx/scrubDent.wav",
    "rate": 32000,
    "frames": 25280
  },
  "scrubFatigue": {
    "url": "sfx/scrubFatigue.wav",
    "rate": 32000,
    "frames": 21440
  },
  "scrubAlarm": {
    "url": "sfx/scrubAlarm.wav",
    "rate": 32000,
    "frames": 8160
  },
  "scrubBlast": {
    "url": "sfx/scrubBlast.wav",
    "rate": 32000,
    "frames": 49600
  },
  "scrubDrop": {
    "url": "sfx/scrubDrop.wav",
    "rate": 32000,
    "frames": 14720
  }
};
const ids=new Map();
for(const id of Object.keys(catalog.clips)){
  const key=id.replace(/(_0\d|-\d)$/,'');
  if(!ids.has(key))ids.set(key,[]);
  ids.get(key).push(id);
}
// Reuse existing recorded industrial/water effects, tagged as Works to
// preserve the acoustic boundary and normal per-source attenuation.
for(const [alias,key] of Object.entries({works_platform_start:'gate-motor-start',works_platform_stop:'gate-clunk-stop',works_vent_burst:'coolant_burst',works_jet_launch:'slide-booster'}))
  ids.set(alias,ids.get(key)??[key]);
const events={
  crawlerRoof:'crawler_roof_clang',crawlerRiser:'crawler_riser_lock',crawlerPlant:'crawler_claw_bite',crawlerDrag:'crawler_haul_rip',
  crawlerOilRoar:'crawler_oil_roar',crawlerSweep:'crawler_sweep_air',crawlerPanicSweep:'crawler_panic_air',crawlerOilShake:'crawler_oil_shake',
  crawlerFrostGrow:'crawler_frost_grow',crawlerIceRatchet:'crawler_ice_ratchet',crawlerIceSettle:'crawler_ice_settle',
  coin:'coin-single',heart:'health-pickup',pop:'robot_pop',land:'land-body-heavy',
  splash:'water_rev2_landing',plunge:'water_rev2_plunge',spray:'water_rev2_slide_turn',foam:'water_foam_skid',step:'ladder-rung',
  iceTap:'claw_visor_tap',iceCrack:'ice_joint_crack',shield:'enemy-shield-ping',
  plug:'power_cable_seat',cableGrip:'power_cable_grip',batteryGrip:'power_battery_grip',batterySeat:'power_battery_seat',reel:'cable-reel',gondola:'gondola-board',motor:'gate-motor-start',
  snap:'bridge_snap',plant:'claw_plant',swipe:'claw_swipe',impact:'claw_slam',burst:'coolant_burst',
  tear:'corridor_wall_rip',breach:'guard_door_breach',grab:'hydraulic_grab',cap:'water_cap_break',
  throwerSpring:'thrower_spring',throwerBlast:'thrower_regular_blast',throwerBossToss:'thrower_boss_toss',
  throwerBossLand:'thrower_boss_land_settled',throwerBossStrike:'thrower_boss_strike_settled',throwerBossFuse:'thrower_boss_fuse',
  throwerBossFinale:'thrower_boss_finale',throwerBossPain:'thrower_boss_pain',
  bomb:'bomb_grenade',bigBoom:'bomb_heavy',freezeSfx:'boss_final_freeze',grenade:'bomb_grenade',boostPad:'slide-booster',zap:'zap_damage'
};
const shoes=['sneaker','flipper','boot','geta','metal_boot','sandal'];
export function groundKind(deck,p,wet){
  const surfaceOverride=deck?.footSurfaceAt?.(p);
  if(surfaceOverride)return surfaceOverride;
  const k=deck?.kind||'';
  if(deck?.deckAt?.(p.x,p.z)!=null||/^canopy(Plank|Bridge|Deck)|boardwalk/i.test(k))return 'boardwalk';
  if(/grate|catwalk/i.test(k))return 'grate';
  // The Wave Pool lining is tiled through the shallows. Water contact is handled by foot().
  if(k==='waveFloor')return 'stone';
  if(/beach|sand|^canyon$/i.test(k))return wet?'damp':k==='sand'||k==='canyon'?'coarse':'fine';
  if(/grass|canopyFloor/i.test(k))return 'grass';
  return /trail/i.test(k)?'trail':'stone';
}
export function parkSound(ctx,bus,score){
  const cache=new Map(),pending=new Map(),failed=new Set(),round=new Map(),voices=new Set(),thrustVoices=new Set();
  const now=()=>ctx.currentTime;
  let epoch=0,clock=null,current=null,wanted='',mix=0,bad=false,serial=0;
  let nextEntry=0,allowPickup=true;
  let spin=null,tail=null,alternate=0,lastPickup=-10,sting=null,crawlerScoreWarm=false;
  const musicBus=ctx.createGain();musicBus.gain.value=.68;musicBus.connect(score);
  function evict(){
    let bytes=0,long=0;
    for(const [key,b] of [...cache].reverse()){
      if(music.get(key)?.role==='bed'||music.get(key)?.role==='layer'){
        if(++long>4)cache.delete(key);
      }else if((bytes+=b.length*b.numberOfChannels*4)>12e6)cache.delete(key);
    }
  }
  function load(id){
    if(cache.has(id)){const b=cache.get(id);cache.delete(id);cache.set(id,b);return Promise.resolve(b)}
    if(pending.has(id))return pending.get(id);
    const meta=music.get(id)||scrubClips[id]||catalog.clips[id];
    if(!meta||failed.has(id)||pending.size>=12&&!music.has(id))return Promise.resolve(null);
    const gen=epoch;
    const job=fetch(new URL('./audio-lab/'+meta.url,import.meta.url)).then(r=>{
      if(!r.ok)throw Error(r.status);return r.arrayBuffer();
    }).then(data=>ctx.decodeAudioData(data)).then(b=>{
      if(Math.abs(b.length-Math.round(meta.frames*ctx.sampleRate/meta.rate))>2)throw Error('frame mismatch');
      if(gen===epoch){cache.set(id,b);evict()}return b;
    }).catch(e=>{failed.add(id);console.warn('Park sound unavailable',id,e.message);return null})
      .finally(()=>pending.delete(id));
    pending.set(id,job);return job;
  }
  function source(b,out,value,at=now(),loop=false,offset=0){
    const s=ctx.createBufferSource(),g=ctx.createGain();
    g.gain.value=value;s.buffer=b;s.loop=loop;if(loop)s.loopEnd=b.duration;
    s.connect(g);g.connect(out);s.start(at,offset);
    const v={s,g:g.gain,at,value,stop(fade=.018){
      if(this.stopped)return;
      this.stopped=true;
      const t=now();this.g.cancelScheduledValues(t);this.g.setTargetAtTime(0,t,fade/4);
      s.stop(t+fade);
    }};
    s.onended=()=>{voices.delete(v);thrustVoices.delete(v);g.disconnect();s.disconnect()};
    return v;
  }
  function choose(key){
    const a=ids.get(key);if(!a)return catalog.clips[key]?key:null;
    const i=round.get(key)||0;round.set(key,(i+1)%a.length);return a[i];
  }
  function fx(key,gain=.64){
    const id=choose(key);
    if(!id)return false;
    if(key==='works_ram_drop'||key==='works_jaw_contact'){
      // A mechanical stop must be synchronous; no late impact or synthesized substitute.
      const b=cache.get(id);
      if(!b&&!failed.has(id))load(id);
      const take=b??ids.get(key)?.map(k=>cache.get(k)).find(Boolean);
      if(take&&ctx.state==='running'&&voices.size<10)voices.add(source(take,bus,gain,now()));
      return true;
    }
    if(failed.has(id))return false;
    const gen=epoch,t=now();
    const fire=b=>{
      if(!b||epoch!==gen||now()-t>.17||ctx.state!=='running'||voices.size>=10)return;
      voices.add(source(b,bus,gain));
    };
    if(cache.has(id))fire(cache.get(id));else load(id).then(fire);
    return true;
  }
  const throwers=throwerSound(ctx,bus,load,source,choose);
  function foot(speed,deck,p,feet,wet){
    const surface=groundKind(deck,p,wet),shoe=shoes[feet]||shoes[0],run=speed>6.3;
    if(wet===3)return fx('water_rev2_wade');
    const sand={fine:'fine_dry_squeak',coarse:'coarse_dry_grit',damp:'damp_packed'}[surface];
    const ok=fx(sand&&(run||wet)?'run_sand_'+sand:'surface_'+(sand?'sand':surface)+(run?'_run':'_walk'),run?.7:.54);
    // Foley contains surface contact; these three soles are accents, not an extra heel at full weight.
    const foleyFloor=surface==='boardwalk'||surface==='grass'||surface==='grate'||surface==='fine'&&run;
    const shoeGain=!wet&&foleyFloor?(shoe==='sneaker'?.17:shoe==='sandal'?.24:shoe==='geta'?.30:.36):.36;
    if(ok)fx(wet?'wet_'+shoe+(wet===2?'_soaked':'_damp'):'sole_'+shoe,shoeGain);
    return ok;
  }
  // A press is not evidence of a hold. At the physical sustain point the
  // game reports whether the rotor really extended beyond a normal turn.
  function rotor(action){
    if(action==='cancel'){
      tail?.stop(.008);tail=null;
      spin?.head?.stop(.008);spin?.loop?.stop(.008);spin=null;
      return;
    }
    if(action==='start'||action==='hold'&&!spin){
      rotor('cancel');
      const variant=alternate++%2?'B':'A',r=spin={variant,t:now()};
      const prefix='spin-focus-',start=prefix+'start-'+variant;
      if(action==='start'){
        if(failed.has(start)){spin=null;return false}
        load(start).then(b=>{
          if(!b||spin!==r||now()-r.t>=b.duration)return;
          r.head=source(b,bus,.69,now(),false,now()-r.t);
        });
      }else r.t-=.215; // resumed in the held branch, no second entry
      load(prefix+'held-loop');load(prefix+'release-'+variant);load(prefix+'dizzy-stop');
      if(action==='start')return true;
    }
    const r=spin;if(!r)return;
    if(action==='hold'){
      if(r.held)return;
      r.held=true;
      load('spin-focus-held-loop').then(b=>{
        if(spin!==r||!b)return;
        const at=Math.max(now(),r.t+.215);
        r.loop=source(b,bus,0,at,true);
        r.loop.g.setValueAtTime(0,at);
        r.loop.g.linearRampToValueAtTime(.435,at+.038);
      });
      return;
    }
    if(action==='brake'){r.loop?.stop(.06);return}
    spin=null;r.loop?.stop(.055);
    const end=cache.get('spin-focus-'+(action==='dizzy'?'dizzy-stop':'release-'+r.variant));
    if(end)tail=source(end,bus,.67,r.held?now():Math.max(now(),r.t+.25));
  }
  function fade(v,to,at,duration){
    const t=now(),g=v.g,from=v.ramp?level(v.ramp,t):v.value;
    g.cancelScheduledValues(t);g.setValueAtTime(from,t);
    g.setValueAtTime(from,at);g.linearRampToValueAtTime(to,at+duration);
    v.ramp={from,to,at,duration};
  }
  function level(e,t){return e.from+(e.to-e.from)*Math.max(0,Math.min(1,(t-e.at)/e.duration))}
  function layer(th){
    if(!th?.add||th.mix===mix)return;
    const t=now(),at=Math.max(th.start,clock+Math.ceil((t+.036-clock)/beat)*beat);
    const main=th.id==='main',rising=mix>th.mix;
    if(!mix&&th.pickup?.at>t){th.pickup.stop(.001);th.pickup=null}
    if(main&&mix&&!th.mix&&allowPickup&&t-lastPickup>1.6&&th.intro){
      th.pickup=source(th.intro,th.out,1,at);lastPickup=t;
    }
    fade(th.add,mix,at,rising?beat:2*beat);
    if(main)fade(th.bed,1-.9*mix,at,rising?beat:2*beat);
    th.mix=mix;
  }
  function retire(th,fade=.32){
    if(!th)return;
    th.pickup?.stop();th.bed.stop(fade);th.add?.stop(fade);
  }
  function theme(id,weight){
    if(wanted==='main'&&mix&&(!weight||id!=='main'))nextEntry=now()+1.55;
    if(id==='main'&&weight&&(wanted!=='main'||!mix))allowPickup=now()>=nextEntry;
    mix=weight;
    if(id===wanted)return layer(current?.id===id?current:null);
    const token=++serial;wanted=id;bad=false;
    if(current?.id===id){layer(current);return}
    // At most one long pair decoding. A boundary crossed twice while
    // loading drops the stale request instead of queueing entire albums.
    if(decoding)return;
    begin(id,token);
  }
  let decoding=false;
  function begin(id,token){
    decoding=true;
    const pair=['main','palm','canopy','crawler'].includes(id);
    const bed=load(pair?id+'-bed':id);
    const extra=pair?load(id+'-layer'):null;
    const intro=id==='main'?load('pickup'):null;
    Promise.all([bed,extra,intro]).then(()=>{
      decoding=false;
      if(token!==serial&&wanted&&wanted!==current?.id)begin(wanted,serial);
    });
    bed.then(b=>{
      if(token!==serial)return;
      if(!b){bad=true;retire(current);current=null;return}
      const t=now()+.04;clock??=t;
      const offset=id==='torque'?0:(t-clock)%b.duration;
      const out=ctx.createGain();out.gain.value=0;out.connect(musicBus);
      out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(1,t+.23);
      retire(current);
      const th=current={id,out,start:t,mix:0,bed:source(b,out,1,t,true,offset)};
      if(pair)Promise.all([extra,intro]).then(([a,p])=>{
        if(th!==current||!a||a.length!==b.length)return;
        const at=Math.max(t,now()+.022);
        th.intro=p;th.add=source(a,out,0,at,true,(at-clock)%b.duration);layer(th);
      });
    });
  }
  let cueSerial=0;
  function cue(id){
    const gen=epoch,t=now(),seq=++cueSerial;
    if(failed.has(id))return false;
    const defeat=id==='scrubDefeat';
    const fire=b=>{
      if(!b||seq!==cueSerial||epoch!==gen||now()-t>(defeat?.15:.7))return;
      if(defeat){
        // The file leaves the first blast transient exposed. Play once
        // on the music channel without retiring or restarting Torque.
        sting?.stop();sting=source(b,score,.89);
        const at=now(),g=musicBus.gain;
        holdGain(g,at);g.setTargetAtTime(.18,at,.025);
        g.setTargetAtTime(.68,at+1.68,.14);
        return;
      }
      sting?.stop();sting=source(b,score,.72);
      const g=musicBus.gain;g.cancelScheduledValues(now());g.setTargetAtTime(.12,now(),.04);
      g.setTargetAtTime(.68,now()+b.duration-.12,.16);
    };
    if(defeat&&cache.has(id))fire(cache.get(id));else load(id).then(fire);
    return true;
  }
  const warmGroup=g=>{for(const id of ids.get(g)??[g])if(!cache.has(id)&&!pending.has(id)&&!failed.has(id))load(id)};
  const field=parkAmbience(ctx,bus,load,source,fx,warmGroup);
  const strokeIds=ids.get('water_rev2_stroke')||[];
  // Float is visible before the first catch-to-pull edge. Warm the four
  // short takes here, not at startup, so they never arrive after a stroke.
  function warmSwim(){
    for(const id of strokeIds)
      if(!cache.has(id)&&!pending.has(id)&&!failed.has(id))load(id);
  }
  function swim(hand,strength){
    if(hand)fx('water_rev2_stroke',.35+.28*strength);
  }
  // Prime the approved main pair while the opening is playing. The music
  // remains stopped until the real gameplay handoff, even on a stale decode.
  function warmOpeningBattle(){
    if(!cache.has('main-bed')&&!failed.has('main-bed'))load('main-bed');
    if(!cache.has('main-layer')&&!failed.has('main-layer'))load('main-layer');
  }
  function openingBattle(){
    if(current?.id==='main'&&current.opening&&wanted==='main'){
      mix=1;layer(current);return true;
    }
    const b=cache.get('main-bed'),a=cache.get('main-layer');
    if(!b||!a||a.length!==b.length){warmOpeningBattle();return false}
    if(ctx.state!=='running')return false;
    const t=now();serial++;wanted='main';mix=1;bad=false;allowPickup=false;
    retire(current,.016);
    clock=t;
    const out=ctx.createGain();out.gain.setValueAtTime(0,t);
    out.gain.linearRampToValueAtTime(1,t+.008);out.connect(musicBus);
    current={id:'main',out,start:t,mix:1,opening:true,
      bed:source(b,out,.10,t,true,0),add:source(a,out,1,t,true,0)};
    nextEntry=t+1.55;
    // A later, different encounter may still use the usual pickup. It
    // never plays over this aligned downbeat.
    load('pickup').then(p=>{if(current?.out===out)current.intro=p});
    return true;
  }
  // Fade just the bed. Safe to call every frame.
  function bedOff(){if(!wanted&&!current)return;serial++;wanted='';retire(current,.5);current=null}
  function musicOff(){
    cueSerial++;serial++;wanted='';retire(current,.012);current=null;sting?.stop();sting=null;
    musicBus.gain.cancelScheduledValues(now());musicBus.gain.value=.68;
  }
  // At most one post-ignition motor. Never arm a callback to start it after a cold fetch.
  let cruise=null,releaseAt=0,cruiseGain=0;
  function holdGain(g,t){
    if(typeof g.cancelAndHoldAtTime==='function'){g.cancelAndHoldAtTime(t);return}
    const held=g.value;g.cancelScheduledValues(t);g.setValueAtTime(held,t);
  }
  function stopCruise(hard=false){
    if(!cruise)return;
    const t=now();
    if(hard||releaseAt&&t>=releaseAt){
      cruise.g.cancelScheduledValues(t);cruise.g.setValueAtTime(0,t);
      cruise.s.stop(t);cruise=null;releaseAt=0;
    }else if(!releaseAt){
      // Let the existing engine lose pressure for a short fraction of a
      // second. No extra sample or timer; the next drive frame retires it.
      holdGain(cruise.g,t);
      cruise.g.setTargetAtTime(0,t,.058);releaseAt=t+.237;
    }
    cruiseGain=0;
  }
  function sprintDrive(force){
    if(!(force>.035)||ctx.state!=='running'){stopCruise(ctx.state!=='running');return}
    const t=now();
    if(releaseAt){
      if(t>=releaseAt)stopCruise(true);
      else{releaseAt=0;holdGain(cruise.g,t)}
    }
    if(!cruise){
      const buf=cache.get(sprintCruise);
      if(!buf){load(sprintCruise);return}
      cruise=source(buf,bus,0,t,true);
    }
    const target=.34*Math.min(1,force);
    if(Math.abs(target-cruiseGain)>.012){
      cruiseGain=target;cruise.g.setTargetAtTime(target,t,.047);
    }
  }
  function silence(){
    stopCruise(true);
    epoch++;field.clear();rotor('cancel');throwers.clear();
    for(const v of voices){
      if(thrustVoices.has(v)){
        // A longer authored tail must not bleed through pause/reset,
        // visibility changes or a later resumed audio context.
        const t=now();v.g.cancelScheduledValues(t);v.g.setValueAtTime(0,t);
        if(!v.stopped){v.stopped=true;v.s.stop(t);}
      }else v.stop();
    }
    thrustVoices.clear();
    voices.clear();sting?.stop();sting=null;
    musicBus.gain.cancelScheduledValues(now());musicBus.gain.value=.68;
    current?.pickup?.stop();
  }
  function reset(){
    silence();serial++;wanted='';retire(current,.012);current=null;clock=null;
    bad=false;lastPickup=-10;nextEntry=0;cache.clear();crawlerScoreWarm=false;
  }
  // Prime small core boosters after a real sound gesture, never at startup.
  // Every cold/missing move receives synchronous pressure synthesis; never replay it when decoding resolves.
  const hopIds=ids.get(rocketEvents.jump)||[];
  const primaryIds=Object.values(motionBoosts).filter(g=>g!==rocketEvents.jump).map(g=>ids.get(g)?.[0]).filter(Boolean);
  function prewarmHop(){for(const id of [...hopIds,...primaryIds])if(!cache.has(id)&&!pending.has(id)&&!failed.has(id))load(id)}
  function rocketFX(group,gain=.64){
    const id=choose(group);
    if(!id)return false;
    const b=cache.get(id);
    if(!b&&!failed.has(id))load(id);
    const alternative=b??ids.get(group)?.map(k=>cache.get(k)).find(Boolean);
    if(voices.size>=10)return true;
    if(!alternative||ctx.state!=='running')return false;
    const v=source(alternative,bus,gain,now());voices.add(v);
    if(softBoosts.has(group))thrustVoices.add(v);
    return true;
  }
  const chargedBooster=motionBoosts.double;
  function warmChargedJump(){warmGroup(chargedBooster)}
  const wetDashGroup=deep=>deep?'water_dash_depth':'water_dash_surface';
  function warmWaterDash(deep){warmGroup(wetDashGroup(deep));}
  function waterDash(deep){
    const group=wetDashGroup(deep);
    // Like the existing dry cue, fire only a ready decoded buffer in this
    // visual onset frame. A cold fetch never schedules delayed playback.
    warmGroup(group);
    rocketFX(group,deep?.67:.73);
  }
  // Only warm contact Foley at Filter Works. One or two loads per slice;
  // never prefetch these on the healthy park/other maps.
  const crawlerFoley={crawlerRoof:.76,crawlerRiser:.77,crawlerPlant:.71,crawlerDrag:.75};
  // Upper gallery only. Gate hardware chatters behind the first plate
  // fracture. Use the same decoded steel and low body takes as clawSlam.
  const galleryHits={
    crawlerArc:[['zap_ambient_01',.99,1.14],['zap_ambient_03',.57,1.39,.11]],
    crawlerDeckBreak:[['claw_slam_03',.77,.91],['thrower_boss_land_settled_01',.57,.78],
      ['crawler_roof_clang_04',.60,.94],['crawlerGrating',.72,.84,.092]],
    crawlerWallHit:[['crawler_roof_clang_03',.85,.90],['thrower_boss_land_settled_02',.69,.79],
      ['works_ram_drop_02',.51,.88]]
  };
  const foleyGroups=Object.keys(crawlerFoley).map(k=>ids.get(events[k])||[]);
  const foleyQueue=Array.from({length:6},(_,i)=>foleyGroups.map(g=>g[i]).filter(Boolean)).flat();
  let crawlerWarmAt=-Infinity;
  function warmCrawlerScore(list){for(const id of list)load(id)}
  function warmCrawler(withMusic){
    // Decode the long pair once on the catwalk, so the bed is ready in the breach frame.
    if(withMusic&&!crawlerScoreWarm){crawlerScoreWarm=true;warmCrawlerScore(['crawler-bed','crawler-layer'])}
    if(now()<crawlerWarmAt)return;
    crawlerWarmAt=now()+.085;let count=0;
    for(const id of foleyQueue)if(!cache.has(id)&&!pending.has(id)&&!failed.has(id)){
      if(pending.size>=8||++count>3)break;
      load(id);
    }
  }
  function crawlerFX(name,gain=crawlerFoley[name]){
    const group=events[name],id=choose(group),b=cache.get(id);
    if(!b&&!failed.has(id))load(id);
    const alternate=b??ids.get(group)?.map(k=>cache.get(k)).find(Boolean);
    if(alternate&&ctx.state==='running'&&voices.size<10)voices.add(source(alternate,bus,gain));
    // Never substitute a synthetic ping or play a delayed contact.
    return true;
  }
  // Claw into deck plate: slowed steel slam, a settled low body thump and a short crack on the leading edge.
  // Every layer is an existing recorded take, started in the contact frame. A cold layer stays silent.
  const slamLayers=[['claw_slam',.80,.87],['thrower_boss_land_settled',.66,.80],['works_ram_drop',.27,.84]];
  for(const [group] of slamLayers)foleyQueue.unshift(...(ids.get(group)||[]));
  foleyQueue.unshift(...Object.values(galleryHits).flat().map(([id])=>id));
  function galleryHit(layers){
    const t=now();
    for(const [id,gain,rate,delay=0] of layers){
      const b=cache.get(id);
      if(!b){load(id);continue} // No late replay after a cold decode.
      if(ctx.state!=='running'||voices.size>=18)break;
      const v=source(b,bus,gain,t+delay);
      v.s.playbackRate.value=rate;voices.add(v);
    }
    return true;
  }
  function clawSlam(){
    const t=now();
    for(const [group,gain,rate] of slamLayers){
      const id=choose(group),b=cache.get(id)??ids.get(group)?.map(k=>cache.get(k)).find(Boolean);
      if(!cache.has(id)&&!failed.has(id))load(id);
      if(!b||ctx.state!=='running'||voices.size>=14)continue;
      const v=source(b,bus,gain,t);v.s.playbackRate.value=rate;voices.add(v);
    }
    return true;
  }
  function warmScrub(withMusic){
    if(withMusic&&!cache.has('torque'))load('torque');
    if(withMusic&&!cache.has('scrubDefeat'))load('scrubDefeat');
    for(const id of Object.keys(scrubClips)){
      if(pending.size>=9)break;
      if(!cache.has(id)&&!failed.has(id))load(id);
    }
  }
  // One effects-only path. Clear the low-mid buildup from the slowed
  // mechanical takes, then bring out attacks without lifting the top octave.
  let metal;
  function scrubBus(){
    if(metal)return metal;
    const presence=ctx.createBiquadFilter();
    metal=ctx.createBiquadFilter();
    metal.type=presence.type='peaking';
    metal.frequency.value=390;metal.Q.value=.78;metal.gain.value=-2.9;
    presence.frequency.value=2120;presence.Q.value=.82;presence.gain.value=3.15;
    metal.connect(presence);presence.connect(bus);
    return metal;
  }
  // [source gain, music level during the attack, seconds to release]
  const scrubMix={
    scrubWind:[.73,.52,.36],scrubDrive:[.74,.53,.29],scrubSkid:[.68,.46,.39],
    scrubRam:[.645,.48,.19],scrubContact:[.64,.42,.23],scrubDent:[.83,.31,.32],
    scrubSlam:[.9,.39,.36],scrubAlarm:[.93,.30,.225],scrubBlast:[1,.30,.77],
    scrubGrip:[.49],scrubDrop:[.39],scrubFatigue:[.66]
  };
  function event(key,gain,token){
    if(Object.hasOwn(scrubClips,key)){
      const b=cache.get(key);
      if(!b)load(key);
      const [level,duck,duration]=scrubMix[key];
      // Keep short critical contacts audible even in a crowded fight.
      if(b&&ctx.state==='running'&&voices.size<18){
        const effect=source(b,scrubBus(),level);
        voices.add(effect);
        // Keep the explosion's leading impact. Let the falling pieces
        // sit behind the brass response instead of burying the melody.
        const under=duck&&api.onScrub?.(duck/.68,duration);
        if(key==='scrubBlast'&&(under||current?.id==='torque')){
          effect.g.setTargetAtTime(.38,now()+.36,.12);
        }
        if(duck&&current?.id==='torque'){
          const g=musicBus.gain,t=now();
          holdGain(g,t);g.setTargetAtTime(duck,t,.015);
          g.setTargetAtTime(.68,t+duration,.135);
        }
      }
      return true;
    }
    if(!throwers.contact(key,token))return true;
    if(Object.hasOwn(crawlerFoley,key))return crawlerFX(key,gain);
    if(Object.hasOwn(galleryHits,key))return galleryHit(galleryHits[key]);
    if(key==='crawlerSlam')return clawSlam();
    // One approved boot-jet sample; never fall through to a boop or replay late.
    if(key==='chargedJump'){rocketFX(chargedBooster,.79);return true}
    if(Object.hasOwn(motionBoosts,key)){
      const played=rocketFX(motionBoosts[key],gain);
      if(key==='sprint'&&!cache.has(sprintCruise))load(sprintCruise);
      return played;
    }
    return !!events[key]&&fx(events[key],gain);
  }
  const api={onScrub:null,bedOff,warmScrub,theme,cue,warmOpeningBattle,openingBattle,world:field.update,parkAt:field.at,parkStep:field.step,musicOff,rotor,foot,fx,swim,warmSwim,sprintDrive,silence,reset,prewarmHop,event,warmCrawler,warmCrawlerScore,warmChargedJump,waterDash,warmWaterDash,throwers:throwers.frame,
    get fallback(){return bad},get spinning(){return !!spin}};
  return api;
}
