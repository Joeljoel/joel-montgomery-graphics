// Gesture-owned mixer. Retain synthesis for uncovered cues and sample-load failure.
(() => {
  const Context=window.AudioContext||window.webkitAudioContext;
  let ctx,master,bus,musicBus,scoreBus,noise,muted=false,lastCoin=-10,note=0;
  const volumeKey='joelbot.audio-volumes.v1';
  const readSetting=key=>{try{return localStorage.getItem(key)}catch{return null}};
  const legacyDisabled=value=>value===false||value==='false'||value==='off'||value==='0';
  const validVolume=value=>Number.isInteger(value)&&value>=0&&value<=100;
  let savedVolumes;
  try{savedVolumes=JSON.parse(readSetting(volumeKey))}catch{}
  let pendingMigration=false;
  function readVolume(channel){
    const value=savedVolumes?.[channel];
    if(validVolume(value))return value;
    if(legacyDisabled(value)||legacyDisabled(readSetting('joelbot.'+channel))){
      pendingMigration=true;return 0;
    }
    return 100;
  }
  let volumes={music:readVolume('music'),sound:readVolume('sound')};
  function saveVolumes(){
    try{localStorage.setItem(volumeKey,JSON.stringify(volumes));pendingMigration=false}catch{}
  }
  function migrateVolumes(){if(pendingMigration)saveVolumes()}
  function settingsChanged(){dispatchEvent(new Event('joelbot:audio-settings'))}
  function setVolume(channel,value,persist=true){
    if(!Object.hasOwn(volumes,channel)||!Number.isFinite(value))return;
    const percent=Math.max(0,Math.min(100,Math.round(value)));
    if(percent===volumes[channel])return;
    volumes={...volumes,[channel]:percent};
    if(persist)saveVolumes();
    const level=percent/100;
    if(ctx)(channel==='music'?musicBus:bus).gain.setTargetAtTime(level,ctx.currentTime,.015);
    if(channel==='sound'&&!level)minecartBank?.silence();
    if(channel==='sound'&&menuBus)menuBus.gain.setTargetAtTime(muted?0:level,menuContext.currentTime,.015);
    settingsChanged();
  }
  const last=new Map();
  let paused=!!globalThis.joelTitle?.active;
  // Defer even the catalogue until the first non-Lab gesture.
  let bank,openingBank,unavailable=false;
  // Picture-owned mix, sharing the one trusted-gesture AudioContext.
  let openingAudio=false,openingEngaged=false,openingMusic,openingFx,openingMusicLoad,openingFxLoad;
  // The approach owns only the music. Movement, guests and ambience stay live
  // until the walk claims the full opening mix.
  let approaching=false,signError=null;
  let clubAudioActive=false,liftMix,canyonActive=false;
  const scoreHeld=()=>openingAudio||approaching||clubAudioActive||canyonActive;
  // The approved soundtrack (park-score.js). 'absent' means its files aren't in this build: everything
  // below then runs the earlier score exactly as before. Otherwise only the Canyon bed still comes from there.
  let songs=null,songState='';
  const legacy=()=>songState==='absent';
  const audible=()=>ctx&&ctx.state==='running'&&!paused&&!hushed&&!document.hidden;
  let minecartBank,minecartImport,minecartRun;
  const minecartEnabled=()=>!!(audible()&&!muted&&volumes.sound&&!openingAudio);
  function minecartScope(near,run){
    if((near||run)&&minecartEnabled()&&!minecartImport){
      minecartImport=import('./minecart-sfx.js?v=0.1731.0-dev&astra=1').then(m=>{
        minecartBank=m.createMinecartSfx(ctx,bus,globalThis.CanyonRail,globalThis.CanyonCrash,minecartEnabled);
      }).catch(()=>{});
    }
    minecartScore(near,run);
    minecartBank?.scope(near,run);
  }
  function minecartScore(near,run){
    minecartRun=run;
    // Mute and Music volume are shared mixer gains. The film keeps its clock.
    songs?.minecart(near,run,!!(audible()&&!scoreHeld()));
  }
  function minecartSync(run){
    songs?.minecartSync(run,!!(audible()&&!scoreHeld()));
  }
  function minecartTick(run,signal,canReplaceHurt){
    minecartScore(false,run);
    return minecartBank?.tick(run,signal,canReplaceHurt);
  }
  function minecartStop(fade){
    minecartRun=null;songs?.minecartStop(fade);minecartBank?.stop();
  }
  addEventListener('pagehide',()=>minecartStop(.02));
  let wardenBank=null,wardenOpening=null,wardenWanted=false,wardenHits=0,wardenFinaleState=null,wardenTimeline=null;
  function wardenStop(reset=false){wardenWanted=false;wardenBank?.stop(reset);if(reset){wardenFinaleState?.reset();wardenTimeline?.reset()}else wardenFinaleState?.clearTail()}
  function wardenScope(w,p,eligible){
    const l=w?.d?.summitLayout,wide=!!l?.wide,canAudio=!!(eligible&&l&&w.d.active&&audible()&&!muted&&!openingAudio);
    const tail=wide&&wardenFinaleState?.tail(w,canAudio);
    const desired=!!(canAudio&&(p.y>l.H[0]-1.2&&l.within(p.x-w.d.origin,p.z)&&!w.d.sliding||wide&&(w.cinematic?.active||tail||!!w.d.sliding?.escape)));
    if(!desired){
      // Consume only fresh events while audible; skipped events never replay after mute/pause/death.
      if(wide){wardenFinaleState?.gates(w,false,()=>false);wardenTimeline?.tick(w,false,()=>false,()=>{})}
      if(wardenWanted)wardenStop();return
    }
    wardenWanted=true;wardenHits=w.boss.hits;
    if(wardenBank){
      wardenBank.scope(true,wardenHits);
      if(wide){
        wardenFinaleState?.gates(w,true,id=>wardenBank.play(id));
        // The exact fixed-step cinematic owns initial chip and first blast directly.
        // The remaining events are read from the real cinematic ledger and clock.
        wardenTimeline?.tick(w,true,(id,fallback)=>{
          if(['finale_chip_eject','finale_chip_land','finale_rupture'].includes(id))return false;
          const ok=wardenBank.play(id);if(!ok&&fallback)play(fallback);return ok;
        },(group,fade)=>wardenBank.cutGroup(group,fade));
      }
      return
    }
    if(!wardenOpening)wardenOpening=import('./warden-sfx.js?v=0.1299.0-dev').then(m=>{
      wardenBank=m.createWardenSfx(ctx,bus,{wide,duck:(g,t)=>songs?.wardenDuck(g,t),unduck:()=>songs?.wardenUnduck()});
      if(wide){wardenFinaleState=m.createFinaleAudioState();wardenTimeline=m.createFinaleAudioTimeline()}
      if(wardenWanted&&audible()&&!muted)wardenBank.scope(true,wardenHits);
    }).catch(e=>console.warn('Warden audio unavailable',e));
  }
  function wardenCue(id,opt){
    return !!(wardenWanted&&audible()&&!muted&&!openingAudio&&wardenBank?.play(id,opt));
  }
  function wardenCut(group){wardenBank?.cutGroup(group)}
  const wardenState=()=>wardenBank?.state??null;
  function openSongs(){
    if(songState||!ctx||hushed&&!canyonActive)return;
    songState='loading';
    import('./park-score.js?v=canyon-intro-2&sting=1&ride=1482&minecart=5&score5=1&mineClock=3&mineMix=3').then(m=>m.parkScore(ctx,liftMix.park,{fetcher:(...args)=>globalThis.joelTitle?.fetchScore?globalThis.joelTitle.fetchScore(...args):fetch(...args)})).catch(()=>null).then(s=>{
      songs=s;songState=s?'ready':'absent';
      if(s&&openingAudio)s.warmOpening();
      if(s&&canyonWanted&&!muted)s.warmCanyon();
    });
  }
  function loadOpeningMusic(){
    if(!openingMusicLoad)openingMusicLoad=import('./opening-score.js?v=cannonball-opening-v1').then(m=>{
      openingMusic=m.openingScore(ctx,musicBus);return openingMusic.prewarm();
    }).catch(()=>{});
  }
  // Decode ahead of the approach without touching the park score.
  function openingPrefetch(){
    if(!legacy()){if(songs&&!hushed)songs.warmOpening();return}
    if(ctx&&!muted&&!hushed)loadOpeningMusic();
  }
  function openingApproach(position){
    if(!legacy()){
      if(songs&&audible()&&songs.approach(position)){approaching=true;bank?.musicOff()}
      return;
    }
    openingPrefetch();
    if(!openingMusic?.ready||!ctx||ctx.state!=='running'||muted||paused||hushed||document.hidden){
      if(approaching)openingMusic?.stop(0);return;
    }
    if(!approaching){
      approaching=true;bank?.musicOff();
      scoreBus.gain.setTargetAtTime(0,ctx.currentTime,.012);
    }
    openingMusic.approach(position,true);
  }
  // Called in the same step that resolves the player through the sign.
  function openingSign(elapsed){
    // The approved cue is locked to the picture clock, with the sign authored at 2.11 s. Moving it to
    // chase a late crossing would shift every later cut, so only note how far off the crossing was.
    if(!legacy()){signError=elapsed-2.11;return}
    if(!openingAudio||!ctx||ctx.state!=='running'||muted||paused||hushed||document.hidden)return;
    openingMusic?.step(elapsed,true,{at:elapsed});
  }
  function openingWarm(gesture=false){
    approaching=false;
    if(!openingAudio){
      stopVoices();openingAudio=true;openingEngaged=false;bank?.musicOff();
      if(ctx)scoreBus.gain.setTargetAtTime(0,ctx.currentTime,.012);
    }
    if(gesture&&!ctx)unlock();
    if(!ctx||muted||hushed)return;
    if(legacy()){bank?.warmOpeningBattle();loadOpeningMusic()}
    else songs?.warmOpening();
    if(!openingFxLoad)openingFxLoad=import('./opening-sfx.js?v=0.738.0-dev').then(m=>{
      openingFx=m.createOpeningSfx(ctx,bus);return openingFx.prepare();
    }).catch(()=>{});
  }
  function stopOpeningVoices(){
    openingMusic?.stop(0);openingFx?.stop();
  }
  function openingStep(age,shotId,previousAge,elapsed,sign,toured=0){
    openingWarm();
    if(!ctx||ctx.state!=='running'||muted||paused||hushed||document.hidden){
      stopOpeningVoices();return;
    }
    if(songs)songs.openingCue(elapsed);
    // The synthesised stand-in has no park verse. It rests through the happy shots.
    else if(shotId>=13)openingMusic?.stop(.06);
    else openingMusic?.step(elapsed-toured,true,sign);
    openingFx?.step(age,shotId,previousAge);
  }
  function startBattle(){
    if(!legacy()||!ctx||muted||paused||hushed||document.hidden||ctx.state!=='running')return;
    if(openingEngaged)return;
    if(bank?.openingBattle())openingEngaged=true;
  }
  function openingStop(mode='leave'){
    openingMusic?.reset(mode==='battle'?.06:.024);openingFx?.stop();
    if(songs){
      if(mode==='battle'&&!hushed)songs.battle();
      else songs.openingEnd(mode==='skip'?.35:.05);
    }
    if(mode==='skip'){
      // The actual game handoff still owns the first downbeat. Holding the
      // bus prevents exploration music during the brief skip transition.
      stopVoices();openingAudio=true;openingEngaged=false;return;
    }
    const was=scoreHeld();openingAudio=approaching=false;openingEngaged=false;
    if(mode==='battle'){
      request=part='combat';partStart=beat;fightHold=1;
      if(ctx&&!hushed){
        scoreBus.gain.cancelScheduledValues(ctx.currentTime);
        scoreBus.gain.setValueAtTime(1,ctx.currentTime);
      }
      startBattle();
    }else if(was&&ctx)scoreBus.gain.setTargetAtTime(hushed?0:1,ctx.currentTime,.025);
  }
  function openBank(){
    if(!ctx||hushed||bank||openingBank||unavailable||typeof fetch!=='function')return;
    openingBank=import('./park-sound.js?v=0.1731.0-dev').then(m=>{
      bank=m.parkSound(ctx,bus,scoreBus);bank.onScrub=(level,length)=>songs?.duck(level,length);if(legacy()&&openingAudio)bank.warmOpeningBattle();bank.prewarmHop();
    }).catch(()=>{unavailable=true}).finally(()=>{openingBank=null});
  }
  // One short mono reel, decoded after the first audio gesture. A late
  // decode never queues an old reaction into another room or a retry.
  const takes={"alert": [[3.52, 0.56], [4.13, 0.53]], "pain": [[4.71, 0.82], [5.58, 0.83]], "oil": [[6.46, 1.34]], "escape": [[7.85, 1.04], [8.94, 1.09]]};
  // Guest calls share the chatter voices, on their own reel.
  const guestTakes={"adult_honey": {"bump": [[0.02, 0.24], [0.31, 0.26], [0.62, 0.2]], "hurt": [[0.87, 0.36], [1.28, 0.4], [1.73, 0.41]]}, "adult_reed": {"bump": [[2.19, 0.24], [2.48, 0.3], [2.83, 0.23]], "hurt": [[3.11, 0.39], [3.55, 0.44], [4.04, 0.47]]}, "kid_bubble": {"bump": [[4.56, 0.21], [4.82, 0.25], [5.12, 0.18]], "hurt": [[5.35, 0.31], [5.71, 0.36], [6.12, 0.39]]}, "guard_calm": {"bump": [[6.56, 0.25], [6.86, 0.28], [7.19, 0.22]], "hurt": [[7.46, 0.36], [7.87, 0.43], [8.35, 0.44]]}};
  // Same identity rule as the greetings in park-ambience.js. Lifeguards never
  // greet there; their posts register under the longer role name.
  const guestVoice=a=>a?.kid?'kid_bubble':a?.role==='guest'?'adult_honey':a?.role==='guard'||a?.role==='lifeguard'?'guard_calm':'adult_reed';
  let reel,guestReel,ownReel,warming,guestTimes=new WeakMap(),lastGuest=-10;
  const speaking=new Set(),previous=new Map();
  function warmVoices(){
    if(warming)return;
    warming=true;
    const load=(name,ready)=>fetch('./audio-lab/sfx/'+name+'.wav').then(r=>{
      if(!r.ok)throw Error('reaction audio');
      return r.arrayBuffer();
    }).then(a=>ctx.decodeAudioData(a)).then(ready).catch(()=>{});
    load('reactions',b=>{reel=b});load('guest-reactions',b=>{guestReel=b});load('joelbot-voice',b=>{ownReel=b});
  }
  // Joelbot's own voice (stage render_joelbot.py). One mouth: a new call always takes over from the last,
  // and it sits outside the guest and boss voice counts.
  const ownTakes={"hurt": [[0.02, 0.32], [0.39, 0.38], [0.82, 0.39], [1.26, 0.42], [1.73, 0.24]], "thud": [[2.02, 0.35]], "scream": [[2.42, 1.92]]};
  let own=null,ownLast=[],screamAt=-10,landedAt=-10;
  function hushOwn(fade=.012,only){
    if(!own||only&&own.key!==only)return;
    const v=own,t=ctx.currentTime;own=null;
    v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,fade);v.s.stop(t+fade*6);
  }
  function speak(key,i,level,delay=0,skip=0){
    if(!ownReel||muted||paused||hushed||openingAudio||document.hidden||ctx.state!=='running')return false;
    hushOwn();
    const [start,length]=ownTakes[key][i],s=ctx.createBufferSource(),g=ctx.createGain(),v={s,g,key},t=ctx.currentTime+delay;
    s.buffer=ownReel;s.playbackRate.value=key==='scream'?1:1+(Math.random()-.5)*.05;
    g.gain.value=level;
    if(skip){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.04)}
    s.connect(g);g.connect(bus);own=v;
    s.onended=()=>{if(own===v)own=null;s.disconnect();g.disconnect()};
    s.start(t,start+skip,length-skip);
    return true;
  }
  // game.js damage() calls this once per lost health point. The voice lands just behind the impact.
  function pain(){
    if(!ctx)return;
    if(ctx.currentTime-landedAt<.12){landedAt=-10;speak('thud',0,.52,.03);return}
    const fresh=ownTakes.hurt.map((_,i)=>i).filter(i=>!ownLast.includes(i));
    const i=fresh[Math.floor(Math.random()*fresh.length)];
    if(speak('hurt',i,.5,.03))ownLast=[...ownLast,i].slice(-2);
  }
  // Filter Works chasm. Steering can briefly recover and recommit the same drop, so a quick
  // recommit carries on through the scream instead of starting it again.
  addEventListener('joelbot:works-fall',e=>{
    if(!ctx)return;
    const phase=e.detail?.phase,t=ctx.currentTime;
    if(phase==='start'){
      const into=t-screamAt,length=ownTakes.scream[0][1];
      if(into>=length){if(speak('scream',0,.5))screamAt=t}
      else if(length-into>.3)speak('scream',0,.5,0,into);
    }else{
      hushOwn(phase==='recover'?.06:.012,'scream');
      if(phase!=='recover')screamAt=-10;
      if(phase==='impact')landedAt=t;
    }
  });
  function stopVoices(){
    stopPopStar();
    hushOwn(.004);
    for(const v of speaking){
      v.g.gain.setTargetAtTime(0,ctx.currentTime,.004);
      v.s.stop(ctx.currentTime+.02);
    }
    speaking.clear();guestTimes=new WeakMap();lastGuest=-10;
  }
  function reaction(key,d=0,actor){
    const guest=key==='bump'||key==='hurt',tape=guest?guestReel:reel;
    if(!tape||muted||paused||hushed||openingAudio||document.hidden||ctx.state!=='running')return;
    const t=ctx.currentTime;
    const far=guest?15:key==='pain'?63:key==='alert'?32:36;
    if(!(d<far)||speaking.size>=4)return;
    if(guest){
      const prior=guestTimes.get(actor);
      if(prior&&t-prior.t<(key==='hurt'?.18:.64))return;
      let count=0;for(const v of speaking)if(v.guest)count++;
      if(count>=2||t-lastGuest<.055)return;
      guestTimes.set(actor,{t});lastGuest=t;
    }
    const voice=guest?guestVoice(actor):'',slot=voice+key;
    const choices=guest?guestTakes[voice][key]:takes[key],n=choices.length;
    // Guests take turns through their three calls; bosses never repeat a take.
    let i=guest?((previous.get(slot)??-1)+1)%n:Math.floor(Math.random()*n);
    if(!guest&&i===previous.get(slot))i=(i+1)%n;
    previous.set(slot,i);
    const [start,length]=choices[i],s=ctx.createBufferSource(),g=ctx.createGain(),v={s,g,guest};
    const level={bump:.31,hurt:.43,alert:.48,pain:.69,oil:.8,escape:.77}[key];
    g.gain.value=level*Math.min(1,(far-d)/(far-(guest?2:7)));
    s.buffer=tape;s.playbackRate.value=1+(Math.random()-.5)*.055;
    s.connect(g);g.connect(bus);speaking.add(v);
    s.onended=()=>{speaking.delete(v);s.disconnect();g.disconnect()};
    s.start(t,start,length);
  }
  function throwers(st,outlets,p,play){
    bank?.throwers(st,outlets,p,play&&!openingAudio&&!muted&&!paused&&!hushed&&!document.hidden);
  }
  function throwerCue(name,q,p,token=q){
    if(!bank||muted||paused||hushed||document.hidden)return;
    const d=Math.hypot(q.x-p.x,(q.y-p.y)*.75,q.z-p.z);
    if(name==='throwerNotice'){reaction('alert',d);return}
    if(name==='throwerBossStrike')reaction('pain',d);
    const far=name==='throwerBossFinale'?38:27,g=Math.max(0,Math.min(1,(far-d)/(far-3)));
    if(g>0)bank.event(name,g*(name==='throwerBossPain'?.47:name==='throwerBossFinale'?.79:.68),token);
  }
  function sprintExhaust(force){
    bank?.sprintDrive(muted||paused||hushed||document.hidden?0:force);
  }
  function rotor(action){
    if(!ctx||muted||paused||hushed||document.hidden)return false;
    return bank?.rotor(action);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){minecartSync(minecartRun);minecartBank?.silence();if(canyonActive)quietCanyon();wardenStop();stopPressure();stopVoices();bank?.silence();stopOpeningVoices()}
    // Freeze the clock with the picture, so music and any running cue continue from the same place.
    if(!songs||!ctx)return;
    if(document.hidden)ctx.suspend?.().catch(()=>{});
    else if(!paused&&(!muted||minecartRun))ctx.resume?.().catch(()=>{});
  });
  // Called every frame with live state from game.js, before score() and location().
  let canyonBed=false;
  function soundtrack(d,p,info,dt){
    canyonBed=false;
    if(!songs||!audible()||scoreHeld())return;
    const crawler=d?.greybox?d.works.chase?.scoreLevel?.(p,!!info.play)??-1:-1;
    canyonBed=songs.frame(d,p,{...info,crawler},Math.min(.1,Math.max(0,dt)));
    if(!canyonBed&&info.play)bank?.bedOff();
  }
  let district='',lastDistrict='',since=0,lastPhase='',lastBoost=false;
  function location(d,p,flight,stand,active,eligible,time,arrivingFight=false){
    const grey=d?.greybox,w=grey&&d.works.chase;
    // A live crawler encounter outranks zones, ordinary combat and rides. The synthesized fallback
    // reads request, so claim it there too, before the sampled bank is known to be available.
    const crawler=w?.scoreLevel?.(p,!!eligible)??-1;
    if(crawler>=0){request='chase';phase=crawler===1?2:crawler>.5?1:0}
    if(!bank||muted||paused||hushed||document.hidden)return;
    if(bank.spinning&&!active)bank.rotor('cancel');
    if(flight==='float'&&eligible&&!d?.sliding&&!d?.spares?.rider&&!d?.palm?.raft?.mounted&&!d?.transfer)
      bank.warmSwim();
    if(eligible&&(flight==='float'||flight==='submerged'))bank.warmWaterDash(flight==='submerged');
    const r=d?.sliding,c=grey&&d.canopy;
    // Demo station only. The campaign finale is raised by crawlerCue at the actual contact.
    const ending=stand==='freeze',finale=ending?'freeze':stand==='frozen'?'done':'';
    if(ending&&finale!==lastPhase)bank.event('freezeSfx');
    if(finale!==lastPhase){
      if(ending)songs?songs.crawler('freeze'):bank.cue('freeze');
      if(finale==='done'&&lastPhase==='freeze')songs?.crawler('frozen');
    }
    lastPhase=finale;
    const court=grey&&d.palm.court.floor,here=p.y;
    const village=c&&here>16&&c.floor.contains(p.x,p.z);
    const zone=court&&Math.abs(here-court.h)<2&&court.contains(p.x,p.z)?'food-court':village?'fernlight':'';
    const t=ctx.currentTime;
    if(lastDistrict!==zone){lastDistrict=zone;since=t}
    if(t-since>.32)district=zone;
    // Keep the same bed through the debris pause and the gate's exact
    // survivor check, including a saved wave still waiting to redeploy.
    const scrub=grey&&(d.bruiser.pending||d.bruiser.cleanup);
    const cleared=grey&&d.evac.age!=null&&d.evac.age<d.shop.revealEnd;
    if(grey&&eligible&&!openingAudio&&(d.bruiser.pending||!scrub&&d.evac.pending&&d.evac.mask))
      bank.warmScrub(legacy());
    if(!arrivingFight)openingEngaged=false;
    if(!scoreHeld()&&arrivingFight)startBattle();
    if(songs){if(canyonBed&&!scoreHeld())bank.theme('dust',0)}
    else if(legacy()&&!scoreHeld()&&!arrivingFight){
      const id=crawler>=0?'crawler':scrub?'torque':cleared?'main':request==='west'?'dust':request==='chase'||ending?'crawler':
        request==='canopy'?'canopy':request==='ride'?(r&&!r.orange?'palm':'summit'):
        request==='splash'?'palm':request==='combat'?'main':district||
        (request==='works'?'pump-room':request==='palm'?'palm':'main');
      const weight=crawler>=0?crawler:cleared?0:id==='crawler'?(ending?0:phase/2):
        id==='canopy'?Math.min(1,.25+phase*.375):+(request==='combat'||request==='ride'&&id==='palm');
      bank.theme(id,weight);
    }
    const boost=!!(r?.orange&&r.course?.spans&&d.orange.pressure(r.course,r.s)>.08);
    if(boost&&!lastBoost)bank.event('boostPad');
    lastBoost=boost;
    bank.world(d,p,flight,eligible&&!openingAudio,time);
  }
  // Physical one-shots from works-chase.js. Map a name to a music cue id to give it an accent over the
  // running bed; null is reserved for the approved score. A hook that cannot be heard now is dropped,
  // never queued, so unmuting or resuming later cannot replay a stale hit.
  const crawlerCues={breach:null,oil:null,reach:null,catch:null,hold:null,'failed-slam':null,relift:null,
    'spin-hit':null,'wall-breach':null,'throw-land':null,water:null,'second-tear':null,enter:null,
    retrieve:null,'return-land':null,wake:null,'slam-wind':null,'slam-hit':null,freeze:'freeze',frozen:null};
  function crawlerCue(name){
    if(!bank||muted||paused||hushed||openingAudio||document.hidden||ctx.state!=='running')return;
    if(name==='freeze')bank.event('freezeSfx');
    if(!legacy()){songs?.crawler(name);return}
    if(name==='enter'||name==='wake'||name==='slam-wind')bank.warmCrawlerScore(['freeze']);
    if(crawlerCues[name])bank.cue(crawlerCues[name]);
  }
  function waterDash(deep){
    if(!bank||muted||paused||hushed||document.hidden)return;
    bank.waterDash(deep);
  }
  function parkAt(d,id,x,y,z,r,g){
    if(!ctx||muted||paused||hushed||document.hidden)return;
    bank?.parkAt(d,id,x,y,z,r,g);
  }
  function parkStep(actor,beat,time,x,y,z,id){
    if(!ctx||muted||paused||hushed||document.hidden)return;
    bank?.parkStep(actor,beat,time,x,y,z,id);
  }
  let hushed=false;
  // Blend the two recorded beds. Car and player effects and the three
  // combat phases still feed the gesture-owned bus directly.
  function createLiftMix(){
    const open=ctx.sampleRate/2;
    function path(initial){
      const filter=ctx.createBiquadFilter(),level=ctx.createGain();
      filter.type='lowpass';filter.Q.value=-3;
      filter.connect(level);level.connect(musicBus);
      const cutoff=g=>430*(open/430)**(g*g);
      filter.frequency.value=cutoff(initial);level.gain.value=initial;
      let last=initial;
      return {filter,set(g,now){
        if(g===last)return;
        last=g;
        level.gain.setTargetAtTime(g,now,.045);
        filter.frequency.setTargetAtTime(cutoff(g),now,.045);
      }};
    }
    const park=path(1),club=path(0);
    return {park:park.filter,club:club.filter,update(pos){
      // The doors start the fade before the actual car leaves either landing.
      const d=pos?.depth??0,x=d+(pos?.shut??0)*.07*(1-2*d),now=ctx.currentTime;
      park.set(pos?.paused?0:1-x,now);club.set(x,now);
      if(pos?.ride&&audible()&&!pos.paused)songs?.lift();
    }};
  }
  function clubScope(on){
    on=!!on;if(clubAudioActive===on)return;clubAudioActive=on;
    globalThis.joelClubScore?.scope(on);
    if(on){wardenStop();stopPressure();stopVoices();bank?.reset();openingStop()}
    else{liftMix?.update(null);openSongs();openBank()}
    if(ctx)scoreBus.gain.setTargetAtTime(hushed||scoreHeld()?0:1,ctx.currentTime,.03);
  }
  function hush(value){hushed=!!value;if(hushed){minecartBank?.silence();wardenStop();stopPressure();stopVoices();bank?.reset();openingStop();songs?.stop()}else{openSongs();openBank()}if(ctx)scoreBus.gain.setTargetAtTime(hushed||scoreHeld()?0:1,ctx.currentTime,.03)}
  function pause(value){
    paused=value;if(value){minecartSync(minecartRun);minecartBank?.silence();if(canyonActive)quietCanyon();wardenStop();stopPressure();stopVoices();bank?.silence();stopOpeningVoices()}
    if(!ctx)return;
    if(value)ctx.suspend?.().catch(()=>{});
    else if(!document.hidden&&(!muted||minecartRun))ctx.resume?.().catch(()=>{});
  }
  // The picture shares six Opus takes. Equipment warms the rest. A late
  // decode populates the cache, never a queue of missed events.
  const popQuery=new URLSearchParams(globalThis.location.search);
  const popPreview=['canyonCut','patrolPreview','openingReplay','outfitBench'].some(k=>popQuery.has(k))||
    popQuery.get('playbench')==='hub';
  const popBuffers=new Map(),popVoices=new Set();
  let popEnabled=false,popLoading=false,popAction=null,popAway=false;
  function popStarScope(enabled){
    popEnabled=enabled&&!popPreview;
    if(popEnabled)warmPopStar();else stopPopStar();
  }
  const popAsked=new Set();
  function loadPop(key){
    if(popAsked.has(key))return;
    popAsked.add(key);
    fetch('./audio-lab/sfx/popstar_'+key+'.wav').then(r=>{
      if(!r.ok)throw Error('Pop Star sample unavailable');
      return r.arrayBuffer();
    }).then(a=>ctx.decodeAudioData(a)).then(b=>popBuffers.set(key,b)).catch(()=>{});
  }
  function warmPopStar(){
    if(!popEnabled||popLoading||!ctx||muted||hushed||document.hidden||typeof fetch!=='function')return;
    popLoading=true;
    for(const role of ['charge_start','charge_loop','cancel','empty','acquire','launch','contact']){
      const count=['acquire','launch','contact'].includes(role)?3:1;
      for(let n=1;n<=count;n++)loadPop(role+'_0'+n);
    }
  }
  function cutPopVoice(v){
    v.src.stop();
    v.src.onended=null;
    v.disconnect();
  }
  function stopPopStar(){
    popAction=null;
    // Disconnect immediately, even if the context clock is about to freeze.
    for(const v of popVoices)cutPopVoice(v);
  }
  addEventListener('blur',()=>{popAway=true;stopPopStar()});
  addEventListener('focus',()=>{popAway=false});
  addEventListener('pagehide',stopPopStar);
  function popVoice(role,n,gain,rate=1,at=ctx.currentTime){
    const buffer=popBuffers.get(role+'_0'+n),loop=role==='charge_loop';
    if(!buffer||!Number.isFinite(buffer.duration)||buffer.duration<=0)return;
    // Interior copies of the same cycle, in seconds even after resampling.
    if(loop&&buffer.duration<=1.5)return;
    if(popVoices.size>=12)cutPopVoice(popVoices.values().next().value);
    const src=ctx.createBufferSource(),amp=ctx.createGain(),gate=loop?ctx.createGain():null;
    src.buffer=buffer;src.playbackRate.value=rate;amp.gain.value=gain;
    if(loop){
      src.loop=true;src.loopStart=.5;src.loopEnd=1.5;
      gate.gain.setValueAtTime(0,at);
      gate.gain.linearRampToValueAtTime(1,at+.16);
      src.connect(gate);gate.connect(amp);
    }else src.connect(amp);
    amp.connect(bus);
    const v={src,amp,at,disconnect(){
      popVoices.delete(v);src.disconnect();gate?.disconnect();amp.disconnect();
    }};
    src.onended=v.disconnect;
    try{src.start(at)}catch{v.disconnect();return}
    popVoices.add(v);
    return v;
  }
  function fadePopVoice(v,t){
    if(!popVoices.has(v))return;
    if(t<=v.at){cutPopVoice(v);return}
    v.amp.gain.setTargetAtTime(0,t,.008);
    v.src.stop(t+.05);
  }
  // Launch and contact are independent voices, outside play()'s 35 ms gate.
  // Each release owns its indices. Interruptions invalidate even a late hit.
  const popLaunchRate=[1,1.03,1,1.08,1.11,1.1],popLaunchGain=[1,.84,.78,.78,.8,.92];
  const popContactFile=[1,2,3,2,1,3],popContactRate=[1,1.04,.98,.95,1.06,1.03];
  function popStar(event,level=0,index=0){
    if(!popEnabled||!audible()||muted||popAway||openingAudio||globalThis.joelTitle?.active){
      stopPopStar();return;
    }
    const t=ctx.currentTime;
    if(event==='prime'){
      warmPopStar();
      if(popAction?.charging)stopPopStar();
      popAction={charging:true,start:popVoice('charge_start',1,.9),
        loop:popVoice('charge_loop',1,.34,.92,t+.06),peak:0,shots:[],hits:0};
      return;
    }
    const a=popAction;
    if(!a)return;
    if(event==='cancel'){
      if(a.charging){
        fadePopVoice(a.start,t);fadePopVoice(a.loop,t);
        popVoice('cancel',1,.9);
        popAction=null;
      }else stopPopStar();
      return;
    }
    if(event==='release'&&a.charging){
      fadePopVoice(a.loop,t);a.loop=null;a.start=null;a.charging=false;return;
    }
    if(event==='hold'&&a.loop&&Number.isFinite(level)){
      const u=Math.max(0,Math.min(1,level));
      a.loop.src.playbackRate.setTargetAtTime(.92+.50*u,t,.03);
      a.loop.amp.gain.setTargetAtTime(.34+.28*u,t,.03);
      return;
    }
    if(event==='empty'&&!a.charging&&!a.shots.length){
      popVoice('empty',1,.9);popAction=null;return;
    }
    if(!Number.isInteger(index)||index<1||index>6)return;
    const i=index-1;
    if(event==='mark'&&a.charging&&index>a.peak){
      a.peak=index;
      popVoice('acquire',1+Math.floor(i/2),.8,i%2?1.06:1);
    }else if(event==='launch'&&!a.charging&&i===a.shots.length){
      // Physics may batch steps in one frame. Space only confirmed shots,
      // with at most one 50 ms interval of lookahead and no burst timer.
      const at=i?Math.min(t+.05,Math.max(t,a.shots[i-1]+.05)):t;
      a.shots.push(at);
      popVoice('launch',1+i%3,popLaunchGain[i],popLaunchRate[i],at);
    }else if(event==='hit'&&i<a.shots.length&&!(a.hits&(1<<i))){
      a.hits|=1<<i;
      popVoice('contact',popContactFile[i],i ? .72*.86 : .72,popContactRate[i],Math.max(t,a.shots[i]));
    }
  }

  // Recorded park Foley, through the existing gesture-owned effects bus.
  const wetBank={},wetVoices=new Set();
  let pressureLoading=false;
  function warmPressure(){
    if(pressureLoading||!ctx||hushed)return;
    pressureLoading=true;
    const files={ram:'hydraulic_grab_01',lock:'crawler_foley_riser_lock_01',
      wake:'water_foam_skid_02',jet:'water_dash_surface_01',deep:'water_dash_depth_01',
      body:'water_rev2_plunge_01',clang:'enemy-shield-ping-1'};
    for(const [key,file] of Object.entries(files)){
      fetch('./audio-lab/sfx/'+file+'.wav').then(r=>r.arrayBuffer())
        .then(b=>ctx.decodeAudioData(b)).then(b=>{wetBank[key]=b}).catch(()=>{});
    }
  }
  function stopPressure(pumpOnly=false){
    if(!ctx)return;
    const t=ctx.currentTime;
    for(const v of wetVoices){
      if(pumpOnly&&!v.pump)continue;
      v.level.cancelScheduledValues(t);v.level.setTargetAtTime(0,t,.006);
      v.src.stop(t+.026);wetVoices.delete(v);
    }
  }
  function pressureAudio(cue,q=0){
    if(cue==='cancel'){stopPressure(true);return}
    if(!ctx||paused||hushed||muted||document.hidden||ctx.state!=='running')return;
    const pump=cue==='prime'||cue==='ready';
    function layer(key,volume,rate,length,delay=0,to=rate){
      const buffer=wetBank[key];
      if(!buffer)return;
      const t=ctx.currentTime+delay,src=ctx.createBufferSource(),amp=ctx.createGain();
      const level=amp.gain,v={src,level,pump};
      src.buffer=buffer;
      src.playbackRate.setValueAtTime(rate,t);
      src.playbackRate.linearRampToValueAtTime(to,t+length);
      level.setValueAtTime(0,t);
      level.linearRampToValueAtTime(volume,pump&&length>.5?t+length*.76:t+.008);
      level.setTargetAtTime(0,t+length*.78,length*.061);
      src.connect(amp);amp.connect(bus);wetVoices.add(v);
      src.onended=()=>{wetVoices.delete(v);src.disconnect();amp.disconnect()};
      src.start(t);src.stop(t+length);
    }
    if(cue==='prime'){
      layer('ram',1.18,.57,.7,0,1.3);
      layer('wake',1.05,.57,.76,0,1.54);
      if(!wetBank.ram)air(300,750,.11,.12,0);
    }else if(cue==='ready'){
      layer('lock',.72,1.45,.19);
      layer('deep',.24,1.41,.125,.025);
    }else if(cue==='fire'||cue==='deep'){
      stopPressure(true);
      layer(cue==='deep'?'deep':'jet',.56+.36*q,1.22-.48*q,.22+.21*q);
      layer('body',.44+.86*q,1.21-.38*q,.32+.45*q,.018);
      layer('ram',.36+.44*q,1.3-.37*q,.18);
      if(!wetBank.jet)air(1100,240,.22,.31,0);
    }else{
      if(cue==='shield'){
        layer('clang',1.72,1.04-.16*q,.42);
        layer('lock',.51,.83,.23);
      }
      layer('wake',1.35,.96,.46);
      layer('jet',.31+.31*q,1.42,.24,.02);
    }
  }

  function unlock(){
    if(muted||!Context)return;
    if(!ctx){
      try{ctx=new Context()}catch{return}
      master=ctx.createGain();master.gain.value=.45;master.connect(ctx.destination);
      // Keep scene envelopes and ducking upstream of the two user gains.
      bus=ctx.createGain();bus.gain.value=volumes.sound/100;bus.connect(master);
      musicBus=ctx.createGain();musicBus.gain.value=volumes.music/100;musicBus.connect(master);
      ctx.addEventListener?.('statechange',()=>{if(ctx.state!=='running'){minecartSync(minecartRun);minecartBank?.silence();stopPopStar();if(canyonActive)quietCanyon()}});
      liftMix=createLiftMix();
      scoreBus=ctx.createGain();scoreBus.gain.value=scoreHeld()?0:1;scoreBus.connect(musicBus);
      globalThis.joelClubScore?.configure(ctx,bus,musicBus,()=>clubAudioActive&&!muted&&!paused&&!hushed&&!document.hidden,()=>clubAudioActive&&!muted&&!paused&&!hushed&&!document.hidden,liftMix);
      // Unlock output within the same iOS gesture, before any async decode.
      const silent=ctx.createBufferSource();
      silent.buffer=ctx.createBuffer(1,1,ctx.sampleRate);silent.connect(bus);silent.start();silent.stop(ctx.currentTime+1/ctx.sampleRate);
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    warmPressure();openSongs();openBank();warmVoices();warmPopStar();
    if(canyonWanted)warmCanyon();
    if(timer==null){
      timer=setInterval(sequence,49);
      sequence();
    }
    if(!paused&&!document.hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function toggleMute(){
    muted=!muted;
    if(muted){minecartBank?.silence();if(canyonActive)quietCanyon();wardenStop();grind(0);stopPressure();stopVoices();bank?.silence();stopOpeningVoices()}
    else unlock();
    if(master)master.gain.setTargetAtTime(muted?0:.45,ctx.currentTime,.008);
    if(menuBus)menuBus.gain.setTargetAtTime(muted?0:volumes.sound/100,menuContext.currentTime,.008);
    settingsChanged();
  }
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)toggleMute();
    else unlock();
  },true);

  // Menu effects share the settings while the gameplay context is suspended.
  let menuContext,menuBus,menuBuffers={},menuHover=null,menuClick=null,menuClickAt=-1e9;
  const menuButton=e=>{const b=e.target?.closest?.('button');return b&&!b.disabled&&!b.hidden&&!b.closest('[hidden]')&&b.closest('#title-menu[open],#pause-menu[open]')?b:null};
  function menuUnlock(){
    if(!Context||muted||!volumes.sound||hushed||document.hidden||!document.querySelector('#title-menu[open],#pause-menu[open]'))return;
    try{
      if(!menuContext){
        menuContext=new Context();
        menuBus=menuContext.createGain();menuBus.gain.value=volumes.sound/100;menuBus.connect(menuContext.destination);
        for(const [key,duration,peak] of [['hover',.042,.12],['click',.072,.19]]){
          const rate=menuContext.sampleRate,buffer=menuContext.createBuffer(1,Math.ceil(rate*duration),rate),arr=buffer.getChannelData(0);
          let seed=8831;
          for(let i=0;i<arr.length;i++){
            const t=i/rate,a=Math.min(1,t/.003)*Math.exp(-t/(key==='hover'?.011:.019));
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            const transient=(seed/4294967296*2-1)*Math.exp(-t/.004);
            const f=key==='hover'?840:510;
            arr[i]=peak*a*(.72*Math.sin(2*Math.PI*(f*t-950*t*t))+.20*Math.sin(2*Math.PI*f*2.25*t)+.18*transient);
          }
          menuBuffers[key]=buffer;
        }
      }
      if(menuContext.state==='suspended'||menuContext.state==='interrupted')menuContext.resume().catch(()=>{});
    }catch{}
  }
  function menuCue(key,b){
    if(muted||!volumes.sound||hushed||document.hidden||!b)return;
    const now=performance.now();
    if(key==='click'){if(menuClick===b&&now-menuClickAt<175)return;menuClick=b;menuClickAt=now}
    else{if(menuHover===b)return;menuHover=b;if(now-menuClickAt<125)return}
    if(!menuContext&&navigator.userActivation?.isActive)menuUnlock();
    if(!menuContext||menuContext.state!=='running'||!menuBuffers[key])return;
    try{const src=menuContext.createBufferSource();src.buffer=menuBuffers[key];src.connect(menuBus);src.start();src.onended=()=>src.disconnect()}catch{}
  }
  window.addEventListener('pointerdown',e=>{if(menuButton(e))menuUnlock()},true);
  window.addEventListener('keydown',e=>{if(document.querySelector('#title-menu[open],#pause-menu[open]'))menuUnlock()},true);
  document.addEventListener('focusin',e=>menuCue('hover',menuButton(e)),true);
  document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')menuCue('hover',menuButton(e))},true);
  document.addEventListener('click',e=>menuCue('click',menuButton(e)),true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)menuContext?.suspend?.().catch(()=>{})});
  // A swept sine gives pitch, filtered noise gives friction and air.
  function voice(from,to,length,level,delay=0,type='sine',output=bus){
    const start=ctx.currentTime+delay,end=start+length;
    const amp=ctx.createGain();
    const hiss=type==='noise';
    const src=hiss?ctx.createBufferSource():ctx.createOscillator();
    const filter=hiss?ctx.createBiquadFilter():src;
    if(hiss){
      src.buffer=noise;filter.type='bandpass';filter.Q.value=.85;src.connect(filter);
    }else src.type=type;
    filter.frequency.setValueAtTime(from,start);
    filter.frequency.exponentialRampToValueAtTime(to,end);
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(level,start+Math.min(.012,length*.12));
    if(output===scoreBus&&!hiss&&length>.22&&!western){
      amp.gain.linearRampToValueAtTime(level*.51,start+length*.33);
    }
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    filter.connect(amp);amp.connect(output);
    src.start(start);src.stop(end+.005);
  }
  function warmChargedJump(){if(!muted&&!paused&&!hushed&&!document.hidden)bank?.warmChargedJump()}
  function warmCrawler(){
    if(paused||hushed||muted||document.hidden)return;
    bank?.warmCrawler(legacy());songs?.warmCrawler();
  }
  function air(from,to,length,level,delay){voice(from,to,length,level,delay,'noise')}
  function play(name){
    if(paused||hushed||!ctx||muted||ctx.state==='closed')return;
    const t=ctx.currentTime;
    // Flooding can hit the entire court in one tick. Share one complete
    // attack per phase, including the two otherwise ungated pressure layers.
    // Only admitted hits advance the window, so a stream keeps sounding.
    const water=name==='waterImpact'||name==='waterPop';
    if(t-(last.get(name)??-10)<(water ? .28 : .035))return;
    last.set(name,t);
    if(name==='waterImpact'){
      pressureAudio('impact',1);
      name='rail';
    }else if(name==='waterPop')name='pop';
    if(name==='scrubDefeat'){
      if(!legacy())return; // the router plays the victory cue once nobody is left to fight
      if(!document.hidden&&!scoreHeld())bank?.cue('scrubDefeat');
      return;
    }
    if(name==='frontier'&&!legacy()){songs?.arrival();return}
    if(name==='frontier'&&bank&&(ctx.currentTime<launchEnd||bank?.cue('canyon-gates')))return;
    if(bank?.event(name)||name==='chargedJump')return;
    name=({spray:'skim',foam:'skim',zap:'slam',reel:'rail',motor:'boost',bigBoom:'pop',gondola:'rail',snap:'slam',bomb:'pop',grenade:'pop',shield:'rail',plant:'rail',impact:'slam',crawlerSlam:'slam',swipe:'spin',burst:'splash',breach:'slam',cap:'slam',grab:'pop',tear:'slam',plunge:'splash'})[name]||name;
    switch(name){
      case 'crawlerOilRoar':voice(165,86,.45,.11,.015,'triangle');air(1830,610,.62,.17,.039);break;
      case 'crawlerSweep':air(2490,440,.38,.19,.024);air(1570,560,.19,.125,.081);break;
      case 'crawlerPanicSweep':air(3770,670,.28,.14,.018);air(2010,580,.15,.09,.053);break;
      case 'crawlerOilShake':air(950,280,.36,.125,.045);air(3420,1100,.28,.085,.09);break;
      case 'crawlerFrostGrow':air(6310,1590,.65,.09,.045);air(4090,3100,.078,.08,.258);break;
      case 'crawlerIceRatchet':air(6500,2300,.095,.19);air(5110,1750,.16,.10,.09);break;
      case 'crawlerIceSettle':air(2360,910,.61,.095,.05);air(3640,1810,.16,.07,.336);break;
      case 'coin':{
        note=t-lastCoin<.76?(note+1)%5:0;lastCoin=t;
        const f=[988,1109,1319,1480,1661][note];
        voice(f,f,.13,.21);voice(f*1.5,f*1.5,.28,.17,.046);
        voice(f*3,f*3,.095,.042);break;
      }
      case 'welcome':case 'frontier':{
        // Shared fanfare rhythm, with a bell answer at the pool and a twang in the west.
        const west=name==='frontier';
        const notes=west?[392,494,587,784,740,988]:[523,659,784,1047,988,1319];
        notes.forEach((f,i)=>{
          const at=[0,.105,.21,.38,.52,.68][i],length=i===5?.86:.33;
          voice(f*(west?1.045:.973),f,length,.18,at,'triangle');
          voice(f*2.005,f*2,length*.84,.063,at+.013);
          if(west)voice(f*.5,f*.496,length*.9,.09,at+.032,'sawtooth');
        });
        for(const f of [notes[0],notes[2]])voice(f*.5,f*.5,.78,.17,.68,'triangle');
        air(1400,6900,.32,.075,.56);break;
      }
      case 'heart':[523,659,784,1047].forEach((f,i)=>voice(f,f,.29,.15,i*.063));break;
      case 'kick':case 'rebound':case 'jet':{
        const big=name==='rebound'||name==='jet';
        const f=big?170:245;
        voice(f,big?980:f*2.16,big?.27:.155,.14,0,'triangle');
        air(860,2800,.125,.075);break;
      }
      // Cold fetch/404: immediate short pressure and turbulent exhaust, no tonal cue and no replay.
      case 'jump':air(480,235,.155,.24);air(940,480,.117,.145);air(820,570,.037,.17);break;
      case 'double':
        air(470,245,.173,.23);air(820,480,.135,.16);
        air(530,280,.172,.235,.041);air(960,595,.128,.16,.044);break;
      case 'sprint':
        air(430,272,.308,.25);air(950,530,.261,.17,.016);
        air(690,370,.126,.11,.071);break;
      case 'dash':
        air(515,265,.222,.29);air(810,460,.251,.20);air(1220,680,.118,.15,.021);break;
      case 'dive':
        air(520,335,.225,.21);air(790,502,.28,.18,.028);
        air(990,613,.215,.14,.067);break;
      case 'diveCorkscrew':
        air(470,278,.30,.25);air(740,455,.281,.155);
        for(let i=0;i<3;i++)air(980-i*95,630-i*55,.156,.13,.036+i*.071);break;
      case 'batteryGrip':air(970,620,.10,.115);air(400,177,.13,.16,.016);break;
      case 'batterySeat':air(400,153,.175,.23);air(1670,1040,.056,.17,.040);air(780,430,.086,.08,.071);break;
      case 'cableGrip':air(1420,680,.087,.095);air(2530,1120,.033,.118,.012);break;
      case 'plug':air(2410,1300,.053,.20);air(2050,910,.046,.13,.024);break;
      case 'spin':for(let i=0;i<3;i++)air(2900,540,.135,.25,.044+i*.062);break;
      case 'pop':voice(450,98,.145,.31);voice(710,1260,.12,.11,.043);break;
      case 'overload':
        for(let i=0;i<5;i++){
          air(7600,1050,.11,.26,i*.065);
          voice(1540-i*170,125,.105,.095,i*.065,'sawtooth');
        }
        voice(180,38,.66,.22,.18,'triangle');break;
      case 'hurt':voice(245,62,.34,.24,0,'triangle');voice(155,75,.21,.16,.063);break;
      case 'rail':case 'boost':
        air(4600,1260,.2,.25);voice(960,740,.135,.1);
        if(name==='boost'){voice(145,55,.18,.34);voice(330,1360,.26,.17,.032,'triangle')}
        break;
      case 'iceCrack':
        air(8200,1270,.088,.28);voice(1540,370,.078,.11,0,'triangle');
        voice(2310,1460,.124,.07,.038);break;
      case 'iceTap':voice(1050,946,.15,.13);voice(2110,1940,.072,.085);break;
      case 'slam':voice(183,44,.28,.39);air(1350,135,.22,.42);break;
      case 'land':voice(140,66,.11,.135);air(1600,350,.084,.12);break;
      case 'skim':air(630,2250,.35,.19);break;
      case 'splash':air(580,3200,.38,.36);voice(230,610,.17,.12,.062);break;
    }
  }
  // Tiny synthesized match sounds on their own gain, so a cancelled idle can cut the tail.
  let matchOut=null;
  function matchIdle(cue){
    if(cue==='stop'){
      matchOut?.gain.setTargetAtTime(0,ctx.currentTime,.006);matchOut=null;return;
    }
    if(paused||hushed||!ctx||muted||document.hidden||ctx.state==='closed')return;
    if(!matchOut){matchOut=ctx.createGain();matchOut.connect(bus)}
    const hiss=(from,to,length,level,delay)=>voice(from,to,length,level,delay,'noise',matchOut);
    if(cue==='strike'){
      // Dry rasp along the box, then the head catches and settles.
      hiss(2300,4700,.12,.13,0);hiss(5200,3600,.07,.07,.045);
      hiss(6100,1500,.34,.12,.11);hiss(520,310,.26,.10,.13);
    }else if(cue==='yelp'){
      voice(560,1420,.075,.10,0,'triangle',matchOut);voice(1380,610,.15,.085,.07,'triangle',matchOut);
    }else if(cue==='out')hiss(5400,2500,.22,.045,0);
    else if(cue==='tick'){hiss(3100,1700,.03,.05,0);voice(1240,980,.03,.022,0,'triangle',matchOut)}
  }
  function swim(hand,strength){
    if(paused||hushed||muted||!ctx||document.hidden||ctx.state!=='running')return;
    bank?.swim(hand,strength);
  }
  function step(side,speed,deck,p,feet,wet){
    if(hushed||paused||muted||bank?.foot(speed,deck,p,feet,wet))return;
    if(!ctx||muted||ctx.state!=='running')return;
    const force=Math.min(1,speed/8.3),pitch=1+side*.05;
    voice(169*pitch,72*pitch,.079,.074+.055*force);
    air(2400*pitch,740,.058,.07+.065*force);
    voice(720*pitch,430,.036,.029,.008,'triangle');
  }
  let rail;
  function grind(speed){
    if(!ctx)return;
    if(muted||speed<.08){
      if(!rail)return;
      const now=ctx.currentTime;
      rail.gain.gain.setTargetAtTime(0,now,.012);
      rail.src.stop(now+.075);rail.ring.stop(now+.075);
      rail=null;
      return;
    }
    const t=ctx.currentTime,f=Math.min(1,speed/21);
    if(!rail){
      // One continuous friction layer and a pitched metallic resonance.
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      const ring=ctx.createOscillator(),level=ctx.createGain(),gain=ctx.createGain();
      src.buffer=noise;src.loop=true;
      filter.type='bandpass';filter.Q.value=2;
      ring.type='triangle';level.gain.value=.074;
      gain.gain.value=0;
      src.connect(filter);filter.connect(gain);
      ring.connect(level);level.connect(gain);gain.connect(bus);
      src.start();ring.start();
      rail={src,filter,ring,gain,speed:-1};
    }
    if(Math.abs(rail.speed-speed)<.05)return;
    rail.speed=speed;
    rail.src.playbackRate.setTargetAtTime(.48+1.6*f,t,.035);
    rail.filter.frequency.setTargetAtTime(540+3350*f,t,.038);
    rail.ring.frequency.setTargetAtTime(182+637*f,t,.045);
    rail.gain.gain.setTargetAtTime(.21*Math.sqrt(f),t,.023);
  }
  // Sixteenth-note transport. Layers share one clock, so a chase can start
  // halfway through a phrase without restarting it or pitching the tune up.
  const chords=[[0,4,7,11],[7,11,14,16],[9,12,16,19],[5,9,12,16],
    [2,5,9,12],[4,7,11,14],[5,9,12,14],[7,11,14,17]];
  function tone(from,to,length,level,at,type='sine'){
    voice(from,to,length,level,at,type,scoreBus);
  }
  function noiseHit(from,to,length,level,at){tone(from,to,length,level,at,'noise')}
  const hz=n=>146.8324*2**(n/12);
  let nextBeat=0,beat=0,timer,drive=0,danger=0,bpm=112;
  let coast=0,alertHold=0;
  let western=false;
  // Plucked strings use a short, bright attack and a darker resonant tail.
  // Cache one waveform per pitch so the chord strokes don't allocate per beat.
  const strings=new Map();
  function pick(n,at,level,length=.53,bend=0){
    const f=hz(n);
    if(!ctx.createBufferSource||!ctx.sampleRate){
      tone(f*(1+bend),f,length,level,at,'triangle');return;
    }
    if(!strings.has(n)){
      const rate=ctx.sampleRate;
      const sample=ctx.createBuffer(1,Math.ceil(rate*.97),rate),data=sample.getChannelData(0);
      // Unequal partial decay and a tiny amount of string stiffness.
      for(let k=1;k<=10&&k*f<rate*.45;k++){
        const amp=.73*Math.sin(k*.87)/k;
        const w=2*Math.PI*k*f*(1+.000056*k*k)/rate;
        const decay=Math.exp(-(3.9+k*k*.39)/rate);
        // Damped sinusoid recurrence keeps a first chord inexpensive on phones.
        const c=2*decay*Math.cos(w),r=decay*decay;
        let prev=0,value=amp*decay*Math.sin(w);
        for(let i=1;i<data.length;i++){
          data[i]+=value;
          const next=c*value-r*prev;prev=value;value=next;
        }
      }
      strings.set(n,sample);
    }
    const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime+at;
    src.buffer=strings.get(n);
    src.playbackRate.setValueAtTime(1+bend,t);
    src.playbackRate.exponentialRampToValueAtTime(1,t+.068);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level,t+.003);
    gain.gain.setValueAtTime(level,t+length*.64);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    src.connect(gain);gain.connect(scoreBus);
    src.start(t);src.stop(t+length+.003);
  }
  const changes=[0,0,5,7,0,9,5,7,2,5,0,9,5,7,0,7];
  // Two eight-bar phrases. Leave space for the strums between lead lines.
  const licks=[
    [7,,9,12,,9,7,4],[,,2,4,7,,,],[9,,12,,14,12,9,],[11,9,7,,,2,4,],
    [7,,,9,12,16,,14],[12,9,,,4,7,9,],[5,,9,12,,9,5,2],[4,2,,7,,,11,],
    [14,,17,,14,12,9,],[12,14,12,,9,,,],[16,,14,12,,7,9,],[12,9,,4,,7,9,],
    [12,,14,17,,16,14,],[11,9,7,,2,4,7,],[4,,2,0,,,,],[,,2,4,7,,11,9]
  ];
  function canyonBar(bar,slot,tick,delay,energy){
    const root=changes[bar],minor=root===9||root===2;
    const t=delay+(slot%4===2?.21*tick:0);
    const full=bar>=4||energy>.35;
    if(slot%4===0){
      const bass=root-12+(slot%8===0?0:root>=5?-5:7);
      pick(bass,t,.33,.44,.016);
      tone(hz(bass),hz(bass),.4,.11,t);
      if(slot%8===0)tone(127,43,.16,.13,t);
    }
    if(slot%4===2||full&&slot===15){
      const up=slot===15;
      const chord=[root,root+(minor?3:4),root+7,root+12];
      if(up)chord.reverse();
      chord.forEach((n,i)=>pick(n,t+i*.011,up?.044:.082,up?.11:.24,.008));
      noiseHit(6400,2600,.062,.047,t);
    }
    if(slot===4||slot===12){
      for(const dt of [0,.012,.027])noiseHit(1900,1070,.073,.073,t+dt);
      if(full){noiseHit(3600,1400,.17,.07,t+.03);tone(202,143,.1,.066,t)}
    }
    if(slot%2===0||energy>.55)noiseHit(7800,4500,.05,.021+energy*.032,t);
    if(slot%2===0){
      const n=licks[bar][slot/2];
      if(n!=null){
        const lead=n+12;
        pick(lead,t,.225,.76,slot===0?-.069:.011);
        pick(lead,t+.124,.048,.43);
        if(bar>=8||energy>.65){
          const f=hz(lead);
          tone(f*.978,f,tick*3,.048,t+.012,'triangle');
          tone(f*2,f*2,.24,.018,t+.016);
        }
      }
    }
    if(danger>.15&&[3,7,11,14,15].includes(slot)){
      tone(178,73,.13,.11*danger,t,'triangle');noiseHit(2100,720,.085,.053*danger,t);
    }
  }
  // D major. A short A–B–D, F#–E call, then room for a reply.
  // Each column is a sixteenth. Leave pickups and empty beats intact.
  const hooks=[
    {0:19,3:21,6:24,10:16,12:14}, {2:16,5:19,8:21,14:19},
    {0:19,3:21,6:24,10:28,12:26}, {2:23,6:19,12:14},
    {0:19,3:21,6:24,10:16,12:14}, {2:17,5:21,8:24,11:21,14:19},
    {0:16,3:19,6:21,10:14}, {0:19,5:14,8:12,14:16}
  ];
  // Different silhouettes for the two fights: grouped wood knocks and
  // descending minor thirds, versus a chromatic, climbing piston figure.
  const canopyCalls=[
    {0:12,3:15,6:19,10:15,12:12},{0:10,3:14,6:17,12:14,14:10},
    {0:8,3:12,6:15,10:19,12:20},{0:19,6:16,10:13,14:16}
  ];
  const chaseCalls=[
    {0:14,2:15,4:14,7:21,11:20},{0:14,2:15,4:14,10:9,12:11},
    {0:14,2:15,4:14,7:23,11:21},{0:20,4:17,8:15,10:14,14:9}
  ];
  let area='park',pendingArea=area,areaAge=0,attackAge=0,fightHold=0;
  let request='park',part='park',phase=0,partStart=0,launchEnd=0;
  function resetScore(){
    canyonWanted=false;
    if(canyonActive)canyonShow(false);
    wardenStop(true);stopVoices();screamAt=landedAt=-10;ownLast=[];bank?.reset();songs?.reset();signError=null;openingEngaged=false;lastDistrict=district=lastPhase='';lastBoost=false;
    drive=danger=coast=alertHold=attackAge=fightHold=areaAge=phase=launchEnd=0;
    area=pendingArea=request=part='park';partStart=beat;
  }
  function score(speed,enemy,dt,west=false,scene='park',stage=0){
    if(paused)return;
    if(western!==west){
      western=west;beat=partStart=0;fightHold=attackAge=0;
      if(ctx)nextBeat=ctx.currentTime+.12;
    }
    dt=Math.min(.1,Math.max(0,dt));
    const target=Math.min(1,Math.max(0,(speed-1)/10));
    coast=target>=drive?1.65:Math.max(0,coast-dt);
    alertHold=enemy?2:Math.max(0,alertHold-dt);
    const follow=(n,x)=>n+(x-n)*(1-Math.exp(-dt*(x>n?1.18:.48)));
    if(target>=drive||!coast)drive=follow(drive,target);
    if(enemy||!alertHold)danger=follow(danger,enemy?1:0);

    if(scene==='park'||scene==='palm'||scene==='works'){
      if(scene!==pendingArea){pendingArea=scene;areaAge=0}
      if((areaAge+=dt)>.32)area=scene;
    }
    // Don't promote a near miss to a fight. Latch a confirmed encounter
    // through dodges, but never carry ordinary aggro into a scripted cue.
    const entryFight=scene==='opening-fight';
    const setPiece=scene==='canopy'||scene==='chase'||scene==='ride'||scene==='splash';
    attackAge=enemy?attackAge+dt:0;
    fightHold=attackAge>.16?(bank ? .95 : 1.55):Math.max(0,fightHold-dt);
    if(setPiece||west||scene==='quiet'){fightHold=attackAge=0}
    phase=stage;
    request=west?'west':setPiece?scene:entryFight||fightHold?'combat':scene==='quiet'?'park':area;
  }

  // A round fundamental with a very short non-harmonic pan strike.
  function mallet(n,t,level,duration,steel=false){
    const f=hz(n);
    tone(f*1.009,f,duration,level,t,steel?'triangle':'sine');
    tone(f*(steel?3.02:2.013),f*(steel?3:2),.092,level*.34,t);
  }
  function backbeat(k,t,strong){
    if(k===0||k===8||strong&&(k===6||k===11)){
      tone(153,42,.235,.215,t);tone(744,82,.035,.066,t);
    }
    if(k===4||k===12){
      noiseHit(2650,1250,.13,.113,t);noiseHit(4600,1960,.115,.089,t+.014);
      tone(204,141,.113,.087,t,'triangle');
    }
    if(k%4===2)noiseHit(8350,5100,k===14?.124:.076,.069,t);
    if(strong&&k%2)noiseHit(7150,5400,.066,k%4===3?.043:.024,t);
  }
  function splashBar(bar,k,t,tick,energy){
    const riding=part==='ride',fight=part==='combat',palm=part==='palm',works=part==='works';
    const chord=chords[bar%8],root=chord[0],busy=riding||fight||energy>.48;
    if(part==='splash'){
      if(k===0)noiseHit(5200,830,.55,.086,t);
      if(k%2===0&&k<=8)mallet([28,24,21,19,12][k/2],t,.122,.52);
      if(k===8)for(const n of [0,7,16])tone(hz(n),hz(n),.98,.073,t,'triangle');
      if(k===10||k===14)mallet(k===10?16:19,t,.066,.46);
      if(k===12)noiseHit(1250,3700,.47,.055,t);
      return;
    }
    backbeat(k,t,fight||riding);
    if(k===0||k===6||k===10||k===13||busy&&(k===3||k===8)||fight&&k===15){
      const f=hz(root-12+(k===13?7:k===6||k===15?12:0));
      tone(f*1.047,f,tick*(k===0?3.3:2.17),.21,t,'triangle');
      tone(f*2.01,f*2,.126,.072,t);
    }
    if(k===2||k===10||busy&&k===14){
      for(let j=1;j<4;j++){
        const f=hz(chord[j]+(riding?12:0));
        tone(f*.996,f,(fight?1.5:2.6)*tick,.044,t+j*.006,'triangle');
      }
    }
    const n=hooks[bar%8][k];
    if(n!=null){
      const lead=n+(riding&&k>=8?12:0);
      mallet(lead,t,fight?.135:.15,(fight?2.5:3.75)*tick,works||fight);
      if(!fight)tone(hz(lead),hz(lead),.255,.027,t+tick*2.96);
      if(riding||palm)tone(hz(lead+12)*.985,hz(lead+12),.226,.043,t+.011);
    }
    if(busy&&k%4===3)mallet(chord[(k>>2)%4]+12,t,.059,.135);
    if(riding&&(k===2||k===8||k===13)){
      const f=hz(chord[k===8?2:1]+12);
      tone(f*.86,f,.18,.088,t,'triangle');
    }
    if(fight&&[3,6,11,14,15].includes(k)){
      tone(185,67,.169,.15,t,'triangle');noiseHit(1750,640,.109,.1,t);
    }
    if(palm&&(k===1||k===7||k===12))mallet(root+(k===7?19:12),t,.077,.23);
    if(works&&(k===3||k===7||k===11||k===15)){
      mallet(root+(k===7?19:12),t,.091,.245,true);
      noiseHit(3120,1130,.124,.085,t);
    }
  }
  function bossBar(bar,k,t,tick){
    const pump=part==='chase',b=bar%4,n=(pump?chaseCalls:canopyCalls)[b][k];
    const root=(pump?[2,2,5,3]:[0,-2,-4,-5])[b];
    const urgent=phase>=2;
    backbeat(k,t,urgent);
    if((pump?k%2===0:[0,3,6,8,11,14].includes(k))||urgent&&k===15){
      const f=hz(root-12+(k%8===6?7:0));
      tone(f*1.03,f,tick*2.75,.235,t,'triangle');
      tone(f*2,f*2,.146,.085,t);
    }
    if(n!=null){
      if(pump){
        const f=hz(n);
        tone(f*.962,f,tick*3.7,.15,t,'triangle');
        tone(f*1.5,f*1.5,tick*2,.066,t+.016,'triangle');
        noiseHit(2450,990,.11,.08,t);
      }else{
        mallet(n,t,.182,.48);mallet(n+12,t+.024,.068,.215);
        tone(197,83,.19,.118,t,'triangle');
      }
    }
    if(phase>0&&k%4===3)mallet(root+(k===7?19:12),t,.085,.16,pump);
    if(urgent&&(k===1||k===9||k===13))noiseHit(4400,1320,.146,.098,t);
  }
  // Completion screen effects: recorded park takes layered on the shared bus. The board already limits how often
  // it asks, and a cold or crowded layer is dropped instead of queued.
  const finaleClips={coin1:'coin-single-1',coin2:'coin-single-2',coin3:'coin-single-3',splash1:'water_rev2_landing_01',
    splash2:'water_rev2_landing_03',plunge:'water_rev2_plunge_02',slam:'claw_slam_02',body:'land-body-heavy-1',boost:'slide-booster-1',
    ready:'objective-ready',up:'health-upgrade',lock:'power_cable_seat_01',glass:'claw_visor_tap_02',pop:'robot_pop_01',ok:'ui-confirm',cap:'water_cap_break_01'};
  const finaleBank={};let finaleWarm=false,finaleAt=-9,finaleVoices=0;
  // Approved picture seconds. Contact 4 is stretched across the thaw.
  // Only that deputy separates, 42 ms after contact (split.scatter).
  const canyonClips={wind:'park-bed-bank',body:finaleClips.body,door:'guard_door_breach_01',pop:finaleClips.pop,
    left:'surface_sand_walk_01',right:'surface_sand_walk_02'};
  const canyonCues=[
    [.56,'body',.57],[9.68,'door',.41],
    ...[18.2,18.4,18.6,18.8].map((t,i)=>[t,'launch_0'+(1+i%3),.55*popLaunchGain[i],popLaunchRate[i]]),
    ...[18.3,18.5,18.66,22.46].map((t,i)=>[t,'contact_0'+popContactFile[i],.72*(i?.86:1),popContactRate[i]]),
    [22.502,'pop',.36],[24.38,'left',.82],[25.06,'right',.82]
  ].sort((a,b)=>a[0]-b[0]);
  const canyonVoices=new Set(),booked=new Set();
  let canyonOrigin=null,canyonWarm=false,canyonAway=false,canyonWanted=false;
  function warmCanyon(){
    if(popPreview||!ctx)return;
    canyonWanted=true;
    if(muted||document.hidden)return;
    songs?.warmCanyon();
    if(canyonWarm)return;
    canyonWarm=true;
    for(const [key,file] of Object.entries(canyonClips))loadFinale(key,file);
    for(const [,key] of canyonCues)if(!canyonClips[key])loadPop(key);
  }
  // Reuse the park's continuous bank wash, slowed and filtered into a
  // gust. The reveal owns this voice even with music off. No score clock
  // or scheduled picture effects exist until the board lets go.
  let wind=null;
  function canyonWind(left){
    if(!canyonActive||!ctx||ctx.state!=='running'||paused||muted||document.hidden||canyonAway)return;
    const buffer=finaleBank.wind;
    if(!buffer||left<.04)return;
    const now=ctx.currentTime;
    if(!wind){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
      src.buffer=buffer;src.playbackRate.value=.75;
      filter.type='lowpass';filter.frequency.value=720;filter.Q.value=.8;
      amp.gain.value=0;
      src.connect(filter);filter.connect(amp);amp.connect(bus);
      wind={src,filter,amp};
      src.start(now);
    }
    const gust=Math.exp(-9*(left-.86)**2);
    wind.filter.frequency.setTargetAtTime(600+530*gust,now,.07);
    wind.amp.gain.setTargetAtTime((.21+.22*gust)*Math.min(1,(left-.04)/.42),now,.065);
  }
  function stopWind(){
    if(!wind)return;
    const {src,filter,amp}=wind;wind=null;
    amp.gain.setTargetAtTime(0,ctx.currentTime,.01);
    src.onended=()=>{src.disconnect();filter.disconnect();amp.disconnect()};
    src.stop(ctx.currentTime+.06);
  }
  function quietCanyon(keepBed=false){
    stopWind();
    songs?.canyonStop(keepBed);
    canyonOrigin=null;
    for(const v of canyonVoices){
      // A suspended future sound may be re-booked. A started one never is.
      if(v.at>ctx.currentTime)booked.delete(v.cue);
      v.src.stop();v.src.onended=null;v.src.disconnect();v.amp.disconnect();
    }
    canyonVoices.clear();
  }
  function canyonShow(on){
    if(popPreview||canyonActive===on)return;
    canyonActive=on;
    if(on)warmCanyon();
    else{canyonWanted=false;quietCanyon(true)}
    booked.clear();
  }
  function canyonStep(t){
    stopWind();
    if(!canyonActive)return;
    if(!ctx||ctx.state!=='running'||paused||muted||document.hidden||canyonAway){
      if(canyonOrigin!=null)quietCanyon();
      return;
    }
    const now=ctx.currentTime;
    // The controller caps each tick at 100 ms. Re-anchor on a stall without
    // chasing ordinary audio render quanta or changing pitch.
    if(canyonOrigin!=null&&Math.abs(now-canyonOrigin-t)>.032)quietCanyon();
    if(canyonOrigin==null){warmCanyon();canyonOrigin=now-t}
    songs?.canyonStep(t,canyonOrigin);
    for(const cue of canyonCues){
      const [mark,key,gain,rate=1]=cue;
      if(mark>t+.1)break;
      if(booked.has(cue))continue;
      const buffer=popBuffers.get(key)??finaleBank[key];
      if(mark<t||!buffer){if(mark<=t)booked.add(cue);continue}
      booked.add(cue);
      const at=Math.max(now,canyonOrigin+mark),src=ctx.createBufferSource(),amp=ctx.createGain();
      const v={cue,src,amp,at};
      src.buffer=buffer;src.playbackRate.value=rate;amp.gain.value=gain;
      src.connect(amp);amp.connect(bus);
      src.onended=()=>{canyonVoices.delete(v);src.disconnect();amp.disconnect()};
      try{src.start(at);canyonVoices.add(v)}catch{src.onended()}
    }
  }
  addEventListener('pagehide',()=>{canyonAway=true;if(canyonActive)quietCanyon()});
  addEventListener('pageshow',()=>{canyonAway=false});
  const finaleAsked=new Set();
  function loadFinale(key,file){
    if(finaleAsked.has(key))return;
    finaleAsked.add(key);
    fetch('./audio-lab/sfx/'+file+'.wav').then(r=>{
      if(!r.ok)throw Error('Finale sample unavailable');
      return r.arrayBuffer();
    }).then(b=>ctx.decodeAudioData(b)).then(b=>{finaleBank[key]=b}).catch(()=>{});
  }
  // Called during the ride, so the cue and its effects are decoded before the lip.
  function warmFinale(){
    if(!ctx||hushed||ctx.currentTime-finaleAt<1)return;
    finaleAt=ctx.currentTime;songs?.probe('completion');
    warmCanyon();
    if(finaleWarm)return;
    finaleWarm=true;
    for(const [key,file] of Object.entries(finaleClips))loadFinale(key,file);
  }
  function finale(name,q=0){
    if(muted||!audible())return;
    function layer(key,level,rate=1,delay=0,burst=0){
      const b=finaleBank[key];if(!b||finaleVoices>=12)return;
      const src=ctx.createBufferSource(),amp=ctx.createGain();
      src.buffer=b;src.playbackRate.value=rate;amp.gain.value=level;src.connect(amp);amp.connect(bus);finaleVoices++;
      src.onended=()=>{finaleVoices--;src.disconnect();amp.disconnect()};
      const at=ctx.currentTime+delay;
      src.start(at);
      if(burst){
        amp.gain.setValueAtTime(level,at+.055);
        amp.gain.linearRampToValueAtTime(0,at+burst);
        src.stop(at+burst);
      }
    }
    switch(name){
      case 'sputter':layer('pop',.23,.86);layer('pop',.16,.69,.13);break;
      case 'relight':layer('boost',.36,1.19);break;
      case 'open':layer('boost',1.1,.82);layer('splash2',.7,.9,.12);break;
      case 'splash':layer(q?'splash2':'splash1',1.15,q?1.12:.98);break;
      case 'stamp':layer('slam',.95,.86);layer('body',1.5,.9);layer('plunge',1.05,1.05,.02);layer('cap',.7,1.1,.03);break;
      // The run climbs gently from the first coin to the last.
      case 'coin':layer('coin'+(1+Math.floor(q*29)%3),1.05,.94+.38*q);break;
      case 'upgrade':layer('lock',1.5,1);layer('up',.72,.94+.12*q,.03);break;
      case 'secret':layer('glass',1.9,1.28);layer('ready',.8,1.34,.05);break;
      case 'settle':layer('pop',.42,.82);break;
      case 'full':layer('ready',1.35,1);layer('splash1',.6,1.25,.05);break;
      case 'finish':layer('plunge',.9,.95);layer('cap',.75,1);if(q)layer('ready',.9,1.12,.12);break;
      case 'go':layer('ok',1.35,1);layer('boost',1,1.05,.40,.37);break;
    }
  }
  // Fired once by the actual lip, independently of the Western region.
  // Leave the transport running underneath, with space for the fanfare.
  function launch(){
    if(!ctx||muted||paused||hushed||ctx.state!=='running'||ctx.currentTime<launchEnd)return;
    if(!legacy()){songs?.launch();return}
    if(bank?.cue('summit-launch')){launchEnd=ctx.currentTime+3.6;return}
    const step=15/bpm;
    launchEnd=ctx.currentTime+step*10;
    [7,12,16,19,21,26].forEach((n,i)=>mallet(n,.008+i*step,.153,i===5?.81:.32));
    tone(hz(0),hz(12),step*7,.14,.008,'triangle');
    noiseHit(720,5400,step*5,.086,.02);
  }
  function sequence(){
    if(!legacy()||paused||hushed||scoreHeld()||muted||document.hidden||ctx.state!=='running')return;
    if(openingBank||bank&&!bank.fallback)return;
    if(nextBeat<ctx.currentTime)nextBeat=ctx.currentTime+.018;
    while(nextBeat<ctx.currentTime+.12){
      const slot=beat%16,bar=Math.floor(beat/16);
      if(beat%4===0&&request!==part){
        part=request;partStart=beat;
      }
      const energy=Math.min(1,drive+.7*danger);
      const boss=part==='canopy'||part==='chase';
      const tempo=western?102+30*energy+8*danger:boss?129+phase*4:
        part==='ride'?137:part==='combat'?133:part==='splash'?117:112+13*drive;
      bpm+=(tempo-bpm)*.082;
      const tick=15/bpm,delay=nextBeat-ctx.currentTime+(slot%2?.105*tick:0);
      const local=(beat-partStart+256)%256;
      if(nextBeat>=launchEnd){
        if(western)canyonBar(bar,slot,tick,delay,energy);
        else if(boss)bossBar(local>>4,local%16,delay,tick);
        else if(part==='splash'){if(local<16)splashBar(0,local,delay,tick,energy)}
        else splashBar(bar,slot,delay,tick,energy);
      }
      beat=(beat+1)%256;nextBeat+=tick;
    }
  }
  // For the completion screen (completion.js): called once as SPLASH HEIGHTS appears, or dispatch
  // 'joelbot:splash-heights-complete' on window. Returns the cue's hit times, or null if it cannot play now.
  // While it sounds, the Summit launch and Canyon arrival cues stand down.
  function completion(){return songs&&!muted&&audible()?songs.completion():null}
  function departure(){songs?.departure(!muted&&audible())}
  addEventListener('joelbot:splash-heights-complete',completion);
  const musicState=()=>({soundtrack:songState,on:volumes.music>0,muted,held:scoreHeld(),signError,context:ctx?.state,...songs?.state});
  window.joelAudio={get volumes(){return volumes},get muted(){return muted},setVolume,migrateVolumes,toggleMute,minecartScope,minecartTick,minecartScore,minecartSync,minecartStop,warmCanyon,canyonShow,canyonWind,canyonStep,menuUnlock,clubScope,soundtrack,completion,departure,finale,warmFinale,musicState,get songs(){return songs},reaction,pain,pulse:pressureAudio,popStar,popStarScope,stopPopStar,openingStep,openingWarm,openingStop,openingPrefetch,openingApproach,openingSign,play,matchIdle,step,swim,grind,sprintExhaust,score,pause,launch,resetScore,hush,rotor,location,crawlerCue,warmCrawler,warmChargedJump,waterDash,parkAt,parkStep,throwers,throwerCue,wardenScope,wardenCue,wardenCut,wardenStop,wardenState};
})();
