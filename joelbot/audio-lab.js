import * as T from './vendor/three.module.min.js';

// v0.430 Audio Lab: an opt-in walk-in listening map for the 20 Dec 2026 music and SFX deliveries.
// game.js imports this module only when Jump to > Audio Lab or ?map=audio-lab is chosen, so normal play shares only the
// sample catalogue and assets. The lab owns its own AudioContext, created on a gesture inside the lab and
// closed on leaving; game.js hushes the procedural score while the lab is active.
// Music: one transport per theme. Bed and Add-On/Pressure layer are started on the same AudioContext clock with the
// same loop length; a late layer starts at the bed's current offset. The layer gain swells over one beat from the
// next beat after you step onto a booth pad and releases over two beats after you leave it. Full mixes are only
// ever played alone (Mix desk), never on top of a bed. Assets: audio-lab/manifest.js (metadata only, ~116 KB) and
// one lazily fetched file per sound; decoded buffers are bounded (4 music, ~24 MB SFX).
export const LAB={x:240,z:-10};
const HX=36,HZ=24,BW=12,BD=9,BEAT=60/112,BAR=4*BEAT;
const MUSIC_CAP=4,SFX_BYTES=24e6,VOICES=6;
const MUSIC_BOOTHS=[
  {key:'combat',theme:'main',title:'COMBAT',sub:'Hit the Deck · pickup + 10% bed',pad:'STEP IN · COMBAT',color:'#e4572e'},
  {key:'slide',theme:'palm',title:'PALM RIVER · SLIDE',sub:'Sun and Slides + Slide Add-On',pad:'STEP IN · SLIDE',color:'#13a89e'},
  {key:'rail',theme:'dust',title:'CANYON PASSAGE',sub:'Dust and Timber · acoustic',pad:'DUST AND TIMBER',color:'#d9822b'},
  {key:'canopy',theme:'canopy',title:'BOSS · CANOPY',sub:'Timber and Trouble · Bed + Pressure',pad:'STEP IN · PRESSURE',color:'#3f9a3a'},
  {key:'crawler',theme:'crawler',title:'BOSS · CRAWLER',sub:'Under Pressure · Bed + Pressure · Finale',pad:'STEP IN · PRESSURE',color:'#5a6fc0',finale:true},
  {key:'desk',theme:null,title:'MIX DESK',sub:'Every theme, Full mix and sting',color:'#9b5de5',desk:true},
];
const SFX_COLORS={feet:'#b0703c',chatter:'#e86fa6',water:'#1f9fd6',boom:'#e0462f',crawler:'#6f7f8f',mech:'#d6a21e'};
const SFX_SUBS={feet:'139 · surfaces, footwear, wet, NPC',chatter:'41 · robot guest lines + crowd',water:'New · swim entry, slide wash + scenery',boom:'Bomb flight, landings, clinks, alarms + booms',crawler:'45 · claws, rips, coolant, ice',mech:'55 · Focus Flutter, pickups, UI'};
const SFX_TITLES={feet:'FOOTSTEPS',chatter:'GUEST CHATTER',water:'WATER',boom:'IMPACTS · BOOMS',crawler:'CRAWLER',mech:'MECHANICS · UI'};
const boothX=i=>-HX+BW*i+BW/2;
const MUSIC_MODES=['ducked','muted','full'];

export function createAudioLab(env){
  let M=null,manifestError=null,active=false,paused=false;
  const manifestReady=Promise.all([
    import('./audio-lab/manifest.js?v=0.463.0-dev'),
    import('./audio-lab/rocket-booster.js?v=0.456.0-dev'),
    import('./audio-lab/water-ambience.js?v=0.450.0-dev'),
    import('./audio-lab/thrower-sounds.js?v=0.459.0-dev'),
    import('./audio-lab/park-followup.js?v=0.460.0-dev'),
    import('./audio-lab/footstep-foley.js?v=0.461.0-dev'),
    import('./audio-lab/water-dash.js?v=0.462.0-dev')
  ]).then(([m,r,t,c,p,f,w])=>{M=w.default(f.default(p.default(r.default(c.default(t.default(m.default))))))}).catch(e=>{manifestError=e.message||String(e)});
  // ---------- walls (collision); the floor is game.js labFloor so a player can stand before this module loads
  const walls=[];
  const solid=(x,z,w,d,h)=>walls.push({x:LAB.x+x,z:LAB.z+z,w,d,h,thickness:h,noClimb:true,lab:true});
  solid(0,-HZ-.5,2*HX+2,1,7);solid(0,HZ+.5,2*HX+2,1,7);solid(-HX-.5,0,1,2*HZ,7);solid(HX+.5,0,1,2*HZ,7);
  for(let k=1;k<6;k++){const x=-HX+BW*k;solid(x,-HZ+BD/2,.3,BD,2.8);solid(x,HZ-BD/2,.3,BD,2.8)}

  // ---------- audio graph
  let ctx=null,master,musicBus,duck,stingBus,sfxBus,status='',statusAt=0,unlockedOnce=false;
  const log=[],stats={fetched:0,bytes:0,decoded:0,errors:0,maxVoices:0,plays:0};
  const say=(t)=>{status=t;statusAt=performance.now()};
  function held(){return paused||document.hidden}
  function unlock(){
    if(!active)return;
    if(!ctx){
      const C=window.AudioContext||window.webkitAudioContext;
      if(!C){say('This browser has no Web Audio.');return}
      try{ctx=new C()}catch(e){say('Couldn’t start audio: '+e.message);return}
      master=ctx.createGain();master.gain.value=0;
      const limit=ctx.createDynamicsCompressor();
      limit.threshold.value=-6;limit.knee.value=4;limit.ratio.value=12;limit.attack.value=.003;limit.release.value=.25;
      master.connect(limit);limit.connect(ctx.destination);
      musicBus=ctx.createGain();musicBus.gain.value=.62;duck=ctx.createGain();musicBus.connect(duck);duck.connect(master);
      stingBus=ctx.createGain();stingBus.gain.value=.62;stingBus.connect(master);
      sfxBus=ctx.createGain();sfxBus.gain.value=.85;sfxBus.connect(master);
      say('Sound started · '+ctx.sampleRate+' Hz');
    }
    if(!unlockedOnce){ // iOS: a silent buffer started inside the gesture unlocks output
      const b=ctx.createBufferSource();b.buffer=ctx.createBuffer(1,1,ctx.sampleRate);b.connect(ctx.destination);b.start();unlockedOnce=true;
    }
    if(!held()&&ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  const gesture=e=>{if(active&&!(e.type==='keydown'&&e.code==='KeyM'))unlock()};
  document.addEventListener('pointerdown',gesture,true);document.addEventListener('touchend',gesture,true);document.addEventListener('keydown',gesture,true);
  function applyHold(){if(!ctx||ctx.state==='closed')return;if(held())ctx.suspend().catch(()=>{});else if(active)ctx.resume().catch(()=>{})}
  document.addEventListener('visibilitychange',applyHold);

  // ---------- envelopes that can be re-targeted without cancelAndHoldAtTime (older Safari)
  function envAt(e,t){if(!e)return 0;if(t<=e.t1)return e.v0;if(t>=e.t2)return e.v1;return e.v0+(e.v1-e.v0)*(t-e.t1)/(e.t2-e.t1)}
  function ramp(param,holder,to,start,dur){
    const now=ctx.currentTime,cur=envAt(holder.env,now);start=Math.max(start,now);
    param.cancelScheduledValues(now);param.setValueAtTime(cur,now);param.setValueAtTime(cur,start);param.linearRampToValueAtTime(to,start+Math.max(.01,dur));
    holder.env={v0:cur,v1:to,t1:start,t2:start+Math.max(.01,dur)};
  }

  // ---------- lazy, bounded buffer cache
  const cache=new Map(),inflight=new Map();
  function decode(ab){return new Promise((ok,no)=>{const p=ctx.decodeAudioData(ab,ok,no);if(p?.then)p.then(ok,no)})}
  function get(id){
    const meta=M.clips[id]||M.music.find(m=>m.id===id);
    if(!meta)return Promise.reject(new Error('unknown '+id));
    const hit=cache.get(id);if(hit){hit.used=performance.now();return Promise.resolve(hit.buf)}
    if(inflight.has(id))return inflight.get(id);
    const kind=M.clips[id]?'sfx':'music',t0=performance.now(),forCtx=ctx;
    const p=fetch('./audio-lab/'+meta.url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status+' '+meta.url);return r.arrayBuffer()})
      .then(ab=>{stats.fetched++;stats.bytes+=ab.byteLength;return decode(ab)})
      .then(buf=>{
        inflight.delete(id);
        if(forCtx!==ctx)throw new Error('lab closed');
        const expected=Math.round(meta.frames*ctx.sampleRate/meta.rate);
        log.push({id,frames:buf.length,expected,ms:Math.round(performance.now()-t0)});if(log.length>60)log.shift();
        stats.decoded++;
        cache.set(id,{buf,kind,bytes:buf.length*buf.numberOfChannels*4,used:performance.now()});
        evict();return buf;
      },e=>{inflight.delete(id);stats.errors++;throw e});
    inflight.set(id,p);return p;
  }
  function pinned(){const s=new Set();for(const th of [cur,pending,...fading])if(th){s.add(th.bedId);if(th.layerId)s.add(th.layerId)}return s}
  function evict(){
    const pin=pinned(),list=[...cache].sort((a,b)=>a[1].used-b[1].used);
    let music=list.filter(([,v])=>v.kind==='music').length,bytes=list.filter(([,v])=>v.kind==='sfx').reduce((a,[,v])=>a+v.bytes,0);
    for(const [id,v] of list){
      if(v.kind==='music'&&music>MUSIC_CAP&&!pin.has(id)){cache.delete(id);music--}
      else if(v.kind==='sfx'&&bytes>SFX_BYTES&&!voices.some(x=>x.id===id)){cache.delete(id);bytes-=v.bytes}
    }
  }

  // ---------- music transport
  let cur=null,pending=null,want='main',wantSince=0,lobbyTheme='main';
  const fading=[];
  let layerWant=false,layerOffAt=0,finaleState=null,stingVoice=null,musicMode='ducked';
  const metaOf=id=>M.music.find(m=>m.id===id);
  function themeIds(id){
    if(id.startsWith('full:'))return {bedId:id.slice(5),layerId:null};
    const bed=M.music.find(m=>m.theme===id&&m.role==='bed'),layer=M.music.find(m=>m.theme===id&&m.role==='layer');
    return {bedId:bed.id,layerId:layer?.id||null};
  }
  function begin(id){
    const th={id,...themeIds(id),t0:null,out:ctx.createGain(),layerGain:null,holder:{},outHold:{},dead:false,N:0};
    th.out.gain.value=0;th.out.connect(musicBus);if(pending)pending.out.disconnect();pending=th;
    say('Loading '+metaOf(th.bedId).title+' ('+(metaOf(th.bedId).bytes/1e6).toFixed(1)+' MB)…');
    get(th.bedId).then(buf=>{if(pending!==th||!ctx)return;launch(th,buf)},e=>{if(pending===th)pending=null;say('Couldn’t load '+th.bedId+': '+e.message)});
  }
  function nextBar(th,lead=.08){const now=ctx.currentTime;return th.t0+Math.ceil((now+lead-th.t0)/BAR)*BAR}
  function retire(th,at){
    if(!th||th.dead)return;th.dead=true;
    if(th.pickAt>ctx.currentTime)th.pickup?.stop();
    ramp(th.out.gain,th.outHold,0,at,BAR*.5);
    const end=at+BAR*.5+.05;for(const s of [th.bed,th.layer])if(s)try{s.stop(end)}catch{}
    fading.push(th);setTimeout(()=>{const i=fading.indexOf(th);if(i>=0)fading.splice(i,1);th.out.disconnect()},(end-ctx.currentTime)*1000+300);
  }
  function launch(th,buf){
    const now=ctx.currentTime;
    const at=cur&&cur.t0!=null?Math.max(now+.06,nextBar(cur)):now+.06;
    th.t0=at;th.N=buf.length;th.bedBuf=buf;
    const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=0;s.loopEnd=buf.length/ctx.sampleRate;
    th.base=ctx.createGain();th.base.connect(th.out);
    th.baseHold={env:{v0:1,v1:1,t1:0,t2:0}};
    s.connect(th.base);s.start(at,0);th.bed=s;
    th.out.gain.setValueAtTime(0,now);ramp(th.out.gain,th.outHold,1,at,.08);
    if(cur)retire(cur,at);
    cur=th;pending=null;evict();
    say('Playing '+metaOf(th.bedId).title+' · '+buf.length+' frames');
    if(th.layerId){
      say('Bed playing · loading '+metaOf(th.layerId).title+'…');
      Promise.all([get(th.layerId),th.id==='main'?get('pickup').catch(()=>null):null]).then(([lb,intro])=>{th.intro=intro;if(th.dead||!ctx)return;startLayer(th,lb)},e=>say('Couldn’t load layer: '+e.message));
    }
  }
  function startLayer(th,lb){
    const n=Math.min(th.N,lb.length);
    th.mismatch=th.N!==lb.length?th.N-lb.length:0;th.N=n;
    const L=n/ctx.sampleRate;th.bed.loopEnd=L;
    const when=Math.max(ctx.currentTime+.05,th.t0),offset=((when-th.t0)%L+L)%L;
    const g=ctx.createGain();g.gain.value=0;g.connect(th.out);
    const s=ctx.createBufferSource();s.buffer=lb;s.loop=true;s.loopStart=0;s.loopEnd=L;s.connect(g);s.start(when,offset);
    th.layer=s;th.layerGain=g;th.layerStart={when,offset};th.layerOn=false;
    say('Bed + layer locked · same transport · layer joined at '+offset.toFixed(3)+' s');
    applyLayer(true);
  }
  function applyLayer(force){
    const th=cur;if(!th?.layerGain||th.dead)return;
    const now=ctx.currentTime,on=layerWant||now<layerOffAt;
    if(on===th.layerOn&&!force)return;
    if(!on&&th.layerOn)th.rearm=now+1.6;
    th.layerOn=on;
    const beat=th.t0+Math.max(0,Math.ceil((now+.03-th.t0)/BEAT))*BEAT;
    if(th.id==='main'){
      ramp(th.base.gain,th.baseHold,on?.10:1,beat,(on?1:2)*BEAT);
      if(!on&&th.pickAt>now)th.pickup?.stop();
      if(on&&th.intro&&now>=(th.rearm??0)&&now-(th.lastPick??-10)>1.6){
        const s=ctx.createBufferSource();s.buffer=th.intro;s.connect(th.out);
        th.pickup=s;th.pickAt=beat;th.lastPick=now;s.start(beat);
      }
    }
    if(on)ramp(th.layerGain.gain,th.holder,1,beat,BEAT);
    else ramp(th.layerGain.gain,th.holder,0,beat,2*BEAT);
  }
  function stopMusic(at){if(cur){retire(cur,at??nextBar(cur));cur=null}pending=null}
  function transport(){
    const th=cur;if(!th||th.t0==null||!ctx)return null;
    const L=th.N/ctx.sampleRate,pos=ctx.currentTime-th.t0;
    const p=pos<0?0:pos%L;
    return {pos:p,L,bar:Math.floor(p/BAR)+1,beat:Math.floor(p/BEAT)%4+1,layer:th.layerGain?envAt(th.holder.env,ctx.currentTime):null};
  }
  function playSting(id,{duckTo=.22,after}={}){
    return get(id).then(buf=>{
      if(!ctx)return;
      stopSting(.05);
      const s=ctx.createBufferSource(),sg=ctx.createGain();s.buffer=buf;s.connect(sg);sg.connect(stingBus);s.gain=sg;
      const now=ctx.currentTime;s.start(now+.02);stingVoice=s;
      duck.gain.cancelScheduledValues(now);duck.gain.setValueAtTime(duck.gain.value,now);duck.gain.linearRampToValueAtTime(duckTo,now+.2);
      s.onended=()=>{if(stingVoice===s){stingVoice=null;if(ctx){const t=ctx.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(duck.gain.value,t);duck.gain.linearRampToValueAtTime(1,t+1.2)}}after?.()};
      say('Sting · '+metaOf(id).title+' · '+buf.length+' frames');
    },e=>say('Couldn’t load '+id+': '+e.message));
  }

  function stopSting(fade=.3){
    const s=stingVoice;if(!s||!ctx)return;stingVoice=null;const t=ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);s.gain.gain.setValueAtTime(s.gain.gain.value,t);s.gain.gain.linearRampToValueAtTime(0,t+fade);try{s.stop(t+fade+.02)}catch{}
    duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(duck.gain.value,t);duck.gain.linearRampToValueAtTime(1,t+.8);
  }
  // ---------- SFX voices
  const voices=[];let loopVoice=null,lastPlay=0;
  function playClip(id){
    if(!ctx){say('Tap or press a key to start sound first');return}
    const now=performance.now();if(now-lastPlay<60)return;lastPlay=now;
    const meta=M.clips[id];
    if(meta.loop){toggleLoop(id);return}
    get(id).then(buf=>{
      if(!ctx||!active)return;
      while(voices.length>=VOICES){const v=voices.shift();try{v.g.gain.setTargetAtTime(0,ctx.currentTime,.02);v.s.stop(ctx.currentTime+.08)}catch{}}
      const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.connect(g);g.connect(sfxBus);s.start();
      const v={s,g,id};voices.push(v);stats.plays++;stats.maxVoices=Math.max(stats.maxVoices,voices.length);
      s.onended=()=>{const i=voices.indexOf(v);if(i>=0)voices.splice(i,1)};
      lastClip=id;say('▶ '+id+' · '+buf.length+' frames · '+(buf.length/ctx.sampleRate).toFixed(2)+' s');
    },e=>say('Couldn’t load '+id+': '+e.message));
  }
  function stopLoop(fade=.6){
    if(!loopVoice||!ctx)return;const v=loopVoice;loopVoice=null;
    const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+fade);try{v.s.stop(t+fade+.05)}catch{}
  }
  function toggleLoop(id){
    if(loopVoice?.id===id){stopLoop();say('Loop stopped');return}
    stopLoop(.3);
    get(id).then(buf=>{
      if(!ctx||!active)return;
      const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.loop=true;s.loopEnd=buf.length/ctx.sampleRate;
      g.gain.value=0;g.gain.linearRampToValueAtTime(.9,ctx.currentTime+.5);s.connect(g);g.connect(sfxBus);s.start();
      loopVoice={s,g,id};lastClip=id;stats.plays++;say('⟳ Loop '+id+' · '+buf.length+' frames · tap again to stop');
    },e=>say('Couldn’t load '+id+': '+e.message));
  }
  let lastClip=null;

  // ---------- where the player is
  let place={kind:'lobby'},placeKey='lobby',placeSub='',sel={},heroAt={};
  function locate(p){
    const lx=p.x-LAB.x,lz=p.z-LAB.z,col=Math.floor((lx+HX)/BW);
    if(col<0||col>5)return {kind:'lobby',key:'lobby'};
    const dx=lx-boothX(col);
    if(lz< -HZ+BD){
      const b=MUSIC_BOOTHS[col];
      return {kind:b.desk?'desk':'music',booth:b,key:'m'+col,pad:!b.desk&&Math.abs(dx)<2.9&&lz< -18.2,finale:b.finale&&dx>3.4&&lz< -18.6};
    }
    if(lz< -9&&Math.abs(dx)<BW/2-1){const b=MUSIC_BOOTHS[col];return {kind:'apron',booth:b,key:'a'+col}}
    if(lz>HZ-BD&&M)return {kind:'sfx',booth:M.booths[col],key:'s'+col};
    return {kind:'lobby',key:'lobby'};
  }
  function sfxSel(b){
    sel[b.key]??={f:Math.max(0,b.families.findIndex(f=>f.clips.includes(b.hero))),c:0};
    const s=sel[b.key];if(!s.init){s.init=true;s.c=Math.max(0,b.families[s.f].clips.indexOf(b.hero))}
    return s;
  }
  const DESK=()=>[
    ...['main','palm','canyon','canopy','crawler'].map(t=>({kind:'pair',theme:t,label:'Pair · '+metaOf(themeIds(t).bedId).title,sub:'Bed + '+metaOf(themeIds(t).layerId).title})),
    ...M.music.filter(m=>m.role==='bed'&&!M.music.some(x=>x.theme===m.theme&&x.role==='layer')).map(m=>({kind:'bed',theme:m.theme,label:'Area theme · '+m.title,sub:'Loop · '+m.frames+' frames'})),
    ...M.music.filter(m=>m.role==='full').map(m=>({kind:'full',id:m.id,label:'Full reference · '+m.title,sub:'Played alone (Bed + layer already summed)'})),
    ...M.music.filter(m=>m.role==='sting').map(m=>({kind:'sting',id:m.id,label:'Sting · '+m.title,sub:'One shot · '+(m.frames/m.rate).toFixed(2)+' s'})),
  ];
  let deskIdx=0,deskLayer=false;
  function deskPlay(i=deskIdx){
    const it=DESK()[i];deskIdx=i;if(!ctx){say('Tap or press a key to start sound first');return}
    if(it.kind==='sting')playSting(it.id);
    else{lobbyTheme=it.kind==='full'?'full:'+it.id:it.theme;deskLayer=false}
    render(true);
  }

  // ---------- DOM panel
  const style=document.createElement('style');
  style.textContent=`#audio-lab{position:fixed;z-index:6;right:clamp(12px,3vw,40px);top:118px;width:min(430px,40vw);
    background:#10263bf0;color:#fff8e6;border:2px solid #ffffff55;border-radius:16px;padding:9px 12px;font:600 12.5px/1.35 "Avenir Next",system-ui,sans-serif;pointer-events:none;box-shadow:0 6px 18px #0005}
    #audio-lab[hidden]{display:none}#audio-lab b{color:#ffd35a}#audio-lab .now{font-size:12.5px}#audio-lab .meter{display:inline-block;width:64px;height:8px;background:#ffffff26;border-radius:4px;vertical-align:middle;overflow:hidden}
    #audio-lab .meter i{display:block;height:100%;background:#ffd35a}#audio-lab .st{opacity:.78;font-weight:500;font-size:11.5px;min-height:1.3em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #audio-lab .row{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}#audio-lab button{pointer-events:auto;touch-action:manipulation;padding:8px 12px;min-height:38px;font:700 12.5px "Avenir Next",system-ui,sans-serif;border-radius:19px;background:#fff8e6;color:#10263b;border:0}
    #audio-lab button.go{background:#ffd35a}#audio-lab .name{flex:1 1 150px;min-width:0}#audio-lab .name small{display:block;font-weight:500;opacity:.8;font-size:11px}
    #audio-lab .list{pointer-events:auto;max-height:min(34vh,260px);overflow:auto;margin-top:6px;border-top:1px solid #ffffff33;padding-top:4px;-webkit-overflow-scrolling:touch}
    #audio-lab .list button{min-height:30px;padding:4px 9px;margin:2px;background:#ffffff1f;color:#fff8e6;font-weight:600}#audio-lab .list button.on{background:#ffd35a;color:#10263b}
    #audio-lab .list h4{margin:6px 0 2px;font-size:11.5px;color:#9fe3ff}#audio-lab .start{font-size:15px;padding:12px 18px}
    #audio-lab kbd{font:600 10.5px ui-monospace,monospace;border:1px solid #ffffff66;border-radius:4px;padding:1px 4px}
    #audio-lab .info{font-weight:500;font-size:11.5px;opacity:.85;margin-top:4px}
    @media(max-height:700px){#audio-lab .list{max-height:min(26vh,200px)}}
    @media(max-width:720px){#audio-lab{left:50%;right:auto;transform:translateX(-50%);top:calc(max(8px,env(safe-area-inset-top)) + 84px);width:94vw;padding:7px 10px;font-size:12px}#audio-lab .list{max-height:20vh}#audio-lab kbd{display:none}#audio-lab button{min-height:40px}}
    @media(max-height:520px){#audio-lab{top:max(8px,env(safe-area-inset-top));left:auto;right:calc(max(8px,env(safe-area-inset-right)) + 68px);transform:none;width:min(330px,40vw);font-size:11.5px;max-height:calc(100dvh - 210px);overflow-y:auto;pointer-events:auto}#audio-lab .list{max-height:none}#audio-lab kbd{display:none}#audio-lab .name small{display:none}#audio-lab button{min-height:34px;padding:6px 10px}}`;
  document.head.append(style);
  const panel=document.createElement('section');panel.id='audio-lab';panel.hidden=true;
  panel.innerHTML='<div class="now"></div><div class="st" aria-live="polite"></div><div class="ctl"></div>';
  const [nowEl,stEl,ctlEl]=panel.children;
  document.body.append(panel);
  let showList=false,lastHtml='',lastNow='',lastSt='';
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    e.stopPropagation();unlock();act(b.dataset.act,b.dataset.arg);b.blur();
  });
  panel.addEventListener('pointerdown',e=>e.stopPropagation());
  function act(a,arg){
    const b=place.booth;
    if(a==='start'){unlock();render(true);return}
    if(a==='list'){showList=!showList;render(true);return}
    if(a==='music'){musicMode=MUSIC_MODES[(MUSIC_MODES.indexOf(musicMode)+1)%3];render(true);return}
    if(place.kind==='sfx'){
      const s=sfxSel(b),fam=b.families[s.f];
      if(a==='replay')playClip(fam.clips[s.c]);
      if(a==='next'||a==='prev'){s.c=(s.c+(a==='next'?1:-1)+fam.clips.length)%fam.clips.length;playClip(fam.clips[s.c])}
      if(a==='fam'||a==='famprev'){s.f=(s.f+(a==='fam'?1:-1)+b.families.length)%b.families.length;s.c=0;playClip(b.families[s.f].clips[0])}
      if(a==='pick'){const [f,c]=arg.split(',').map(Number);s.f=f;s.c=c;playClip(b.families[f].clips[c])}
      if(a==='stoploop')stopLoop();
    }
    if(place.kind==='desk'){
      const n=DESK().length;
      if(a==='next'||a==='prev'){deskIdx=(deskIdx+(a==='next'?1:-1)+n)%n;deskPlay()}
      if(a==='replay')deskPlay();
      if(a==='pick')deskPlay(Number(arg));
      if(a==='layer'){deskLayer=!deskLayer}
      if(a==='stop'){lobbyTheme=null}
      if(a==='lobby'){lobbyTheme='main'}
    }
    render(true);
  }
  const keyMap={KeyR:'replay',KeyN:'next',KeyB:'prev',KeyT:'fam',KeyY:'music',KeyL:'list',KeyG:'layer'};
  addEventListener('keydown',e=>{
    if(!active||paused||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
    const a=keyMap[e.code];if(!a)return;
    if(a==='fam'&&e.shiftKey)act('famprev');else act(a);
  });
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function nowLine(){
    if(!ctx)return '<b>Audio Lab</b> · sound is off until you start it';
    const tr=transport(),parts=[];
    if(manifestError)return '<b>Manifest failed:</b> '+esc(manifestError);
    if(cur){
      const full=cur.id.startsWith('full:');
      parts.push((full?'♪ <b>Full reference</b> ':'♪ <b>Bed</b> ')+esc(metaOf(cur.bedId).title));
      if(cur.layerId)parts.push('<b>Layer</b> '+esc(metaOf(cur.layerId).title.replace(/^.*· /,''))+' <span class="meter"><i style="width:'+Math.round(100*(tr?.layer??0))+'%"></i></span> '+Math.round(100*(tr?.layer??0))+'%'+(cur.layerGain?'':' (loading)'));
      else if(full)parts.push('no layer (never summed with a bed)');
      if(tr)parts.push('bar '+tr.bar+'.'+tr.beat+' · '+tr.pos.toFixed(2)+' / '+tr.L.toFixed(2)+' s');
    }else parts.push(pending?'♪ loading…':finaleState?'♪ finale':'♪ music stopped');
    if(stingVoice)parts.push('<b>Sting</b> playing');
    if(musicMode!=='full'&&place.kind==='sfx')parts.push('music '+musicMode);
    return parts.join(' · ');
  }
  function render(force){
    if(!active){panel.hidden=true;return}
    panel.hidden=false;
    const n=nowLine();if(n!==lastNow){nowEl.innerHTML=n;lastNow=n}
    if(status!==lastSt){stEl.textContent=status;lastSt=status}
    let h='';
    if(!ctx)h+='<div class="row"><button class="go start" data-act="start">▶ Start sound</button><span>or press any key / tap anywhere</span></div>';
    else if(!M)h+='<div class="st">Loading the manifest…</div>';
    else if(place.kind==='sfx'){
      const b=place.booth,s=sfxSel(b),fam=b.families[s.f],id=fam.clips[s.c],meta=M.clips[id];
      h+='<div class="row"><button data-act="famprev">◀</button><div class="name"><b>'+esc(b.title)+'</b> · '+esc(fam.name)+' ('+(s.f+1)+'/'+b.families.length+')<small>'+esc(meta.note)+'</small></div><button data-act="fam">Group ▶</button></div>';
      h+='<div class="row"><button data-act="prev">◀</button><div class="name">'+esc(id)+' <small>variant '+(s.c+1)+' of '+fam.clips.length+' · '+(meta.frames/meta.rate).toFixed(2)+' s'+(meta.loop?' · loop':'')+'</small></div><button data-act="next">Next ▶</button><button class="go" data-act="replay">'+(meta.loop?(loopVoice?.id===id?'■ Stop':'⟳ Loop'):'↻ Replay')+'</button></div>';
      h+='<div class="row"><button data-act="music">Music: '+musicMode+'</button><button data-act="list">'+(showList?'Hide list':'All '+b.families.reduce((a,f)=>a+f.clips.length,0)+' clips')+'</button>'+(loopVoice?'<button data-act="stoploop">■ Stop loop</button>':'')+'</div>';
      if(showList)h+='<div class="list">'+b.families.map((f,fi)=>'<h4>'+esc(f.name)+'</h4>'+f.clips.map((c,ci)=>'<button data-act="pick" data-arg="'+fi+','+ci+'" class="'+(fi===s.f&&ci===s.c?'on':'')+'" title="'+esc(c)+'">'+(ci+1)+'</button>').join('')).join('')+'</div>';
    }else if(place.kind==='desk'){
      const list=DESK(),it=list[deskIdx];
      h+='<div class="row"><button data-act="prev">◀</button><div class="name"><b>MIX DESK</b> · '+esc(it.label)+'<small>'+esc(it.sub)+' · '+(deskIdx+1)+'/'+list.length+'</small></div><button data-act="next">Next ▶</button><button class="go" data-act="replay">▶ Play</button></div>';
      h+='<div class="row">'+(cur?.layerId?'<button data-act="layer">Layer '+(deskLayer?'on':'off')+' (<kbd>G</kbd>)</button>':'')+'<button data-act="stop">■ Stop music</button><button data-act="lobby">Lobby theme</button><button data-act="list">'+(showList?'Hide list':'All music')+'</button></div>';
      if(showList)h+='<div class="list">'+list.map((x,i)=>'<button data-act="pick" data-arg="'+i+'" class="'+(i===deskIdx?'on':'')+'">'+esc(x.label)+'</button>').join('')+'</div>';
    }else if(place.kind==='music'||place.kind==='apron'){
      const b=place.booth;
      h+='<div class="row"><div class="name"><b>'+esc(b.title)+'</b> · '+esc(b.sub)+'<small>'+(b.theme==='dust'?'Solo Western traversal · the earlier Rail Run pair is separate at the desk.':place.finale?'Finale: the bed fades on the bar, then Last Swing Freeze and the Objective Fanfare.':place.pad?'On the pad: the layer swells in on the beat. Step off and the same bed relaxes.':'Walk onto the glowing pad to add the layer'+(b.finale?' · the ice-blue pad plays the finale':'')+'.')+'</small></div></div>';
    }else h+='<div class="info">Music booths are north (glowing pads add the layer). Sound-effect booths are south. The lobby plays '+(lobbyTheme?esc(lobbyTheme.startsWith('full:')?metaOf(lobbyTheme.slice(5)).title:metaOf(themeIds(lobbyTheme).bedId).title):'nothing')+'.</div>';
    // Controls are rebuilt only when their content changes, so a tap in progress is never swallowed.
    if(h!==lastHtml){ctlEl.innerHTML=h;lastHtml=h}
  }

  // Bus levels: schedule only when a target changes, never one automation event per frame.
  const targets=new WeakMap();
  function level(param,to,tau){if(targets.get(param)===to)return;targets.set(param,to);param.setTargetAtTime(to,ctx.currentTime,tau)}
  // ---------- per frame
  let renderClock=0,finaleBusy=false,finaleRun=0;
  function update(p,dt){
    if(!active)return;
    const where=locate(p),sub=where.key+(where.pad?'+pad':'')+(where.finale?'+finale':'');
    const was=place,moved=sub!==placeSub;
    if(moved){placeSub=sub;place=where}
    if(where.key!==placeKey){
      placeKey=where.key;showList=false;
      if(was.kind==='sfx'&&loopVoice)stopLoop();
      if(where.kind==='sfx'&&ctx&&M){ // one hero clip on entry, at most every 6 s per booth
        const b=where.booth,t=performance.now();
        if(!(heroAt[b.key]>t-6000)){heroAt[b.key]=t;const s=sfxSel(b);playClip(b.families[s.f].clips[s.c])}
      }
    }
    if(moved)render(true);
    if(!ctx||ctx.state==='closed'||!M)return tick(dt);
    // master / music / duck follow the game's own Sound and Music toggles
    const muted=document.querySelector('#sound')?.getAttribute('aria-pressed')==='false';
    const musicOff=document.querySelector('#music')?.getAttribute('aria-pressed')==='false';
    const mm=place.kind==='sfx'?musicMode:'full';
    const mg=musicOff?0:mm==='muted'?0:mm==='ducked'?.3:1;
    level(master.gain,muted?0:1,.03);level(musicBus.gain,.62*mg,.08);level(stingBus.gain,musicOff?0:.62,.05);
    // music wanted here
    let w=lobbyTheme,lay=false;
    if((where.kind==='music'||where.kind==='apron')&&where.booth.theme){w=where.booth.theme;lay=w!=='dust'&&!!where.pad}
    if(where.kind==='desk'){lay=deskLayer}
    // Finale pad: the boss bed releases on its next bar, then Last Swing Freeze, then the Objective Fanfare.
    if(where.finale){w=null;
      if(!finaleBusy){finaleBusy=true;finaleState='fading';const run=++finaleRun;
        const at=cur?nextBar(cur):ctx.currentTime+.05;stopMusic(at);
        const ok=()=>run===finaleRun&&active&&ctx;
        setTimeout(()=>{if(!ok())return;finaleState='freeze';
          playSting('freeze',{duckTo:1,after:()=>{if(!ok())return;finaleState='fanfare';playSting('fanfare',{duckTo:1,after:()=>{if(run===finaleRun)finaleState='done'}})}})},Math.max(0,(at-ctx.currentTime)*1000));
      }
    }else if(finaleBusy){finaleBusy=false;finaleState=null;finaleRun++;stopSting(.4)}
    if(w!==want){want=w;wantSince=ctx.currentTime}
    if(ctx.state==='running'&&ctx.currentTime-wantSince>.35){
      if(want===null){if(cur&&!where.finale)stopMusic()}
      else if(cur?.id!==want&&pending?.id!==want&&!(where.finale))begin(want);
    }
    if(lay!==layerWant){layerWant=lay;if(!lay)layerOffAt=ctx.currentTime+.4;applyLayer()}
    else if(!lay&&cur?.layerOn&&ctx.currentTime>=layerOffAt)applyLayer();
    tick(dt);
  }
  function tick(dt){renderClock+=dt;if(renderClock>.12){renderClock=0;render()}}
  function state(){const tr=ctx&&transport();return {theme:cur?.id??null,layer:tr?.layer??0,place:place.key,finale:finaleState}}

  // ---------- 3D hall
  function view(scene){
    const g=new T.Group();g.name='Audio Lab';g.position.set(LAB.x,0,LAB.z);scene.add(g);
    const tex=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
    const std=(o)=>new T.MeshStandardMaterial({roughness:.82,metalness:0,...o});
    const add=(geo,mat,x,y,z,ry=0,shadow=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=shadow;m.receiveShadow=true;g.add(m);return m};
    const boxG=(w,h,d)=>new T.BoxGeometry(w,h,d);
    // floor: warm plank workshop with a lobby rug
    const planks=tex(512,512,(c,w,h)=>{c.fillStyle='#c99a62';c.fillRect(0,0,w,h);for(let i=0;i<16;i++){c.fillStyle=['#c4925a','#cfa16a','#c89660','#d2a46e'][i%4];c.fillRect(0,i*32,w,31);c.fillStyle='#a87a45';for(let k=0;k<3;k++)c.fillRect(((i*173+k*211)%512),i*32,2,31)}});
    planks.wrapS=planks.wrapT=T.RepeatWrapping;planks.repeat.set(9,6);
    const floor=add(new T.PlaneGeometry(2*HX,2*HZ),std({map:planks}),0,.005,0,0,false);floor.rotation.x=-Math.PI/2;
    const rug=add(new T.CircleGeometry(7.5,48),std({color:0x24506e}),0,.012,0,0,false);rug.rotation.x=-Math.PI/2;
    const logo=tex(1024,512,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff8e6';c.textAlign='center';c.font='900 150px "Avenir Next",system-ui,sans-serif';c.fillText('AUDIO LAB',w/2,215);c.font='700 54px "Avenir Next",system-ui,sans-serif';c.fillStyle='#ffd35a';c.fillText('▲ MUSIC BOOTHS   ·   SFX BOOTHS ▼',w/2,330);c.font='600 40px "Avenir Next",system-ui,sans-serif';c.fillStyle='#bfe9ff';c.fillText('walk in to listen',w/2,410)});
    const logoM=add(new T.PlaneGeometry(13,6.5),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}),0,.02,0,0,false);logoM.rotation.x=-Math.PI/2;
    // walls: inward-facing only, so a camera outside never sees them
    const foam=tex(256,256,(c,w,h)=>{c.fillStyle='#3b2a20';c.fillRect(0,0,w,h);for(let k=0;k<16;k++){c.fillStyle=['#c58a52','#b97d48','#cf9660','#bf834d'][k%4];c.fillRect(k*16+2,0,12,h)}
      c.fillStyle='#f3e7cf';c.fillRect(0,h-34,w,34);c.fillStyle='#2a3d4c';c.fillRect(0,h-38,w,5)});
    foam.wrapS=foam.wrapT=T.RepeatWrapping;
    for(const [x,z,ry,len] of [[0,-HZ,0,2*HX],[0,HZ,Math.PI,2*HX],[-HX,0,Math.PI/2,2*HZ],[HX,0,-Math.PI/2,2*HZ]]){
      const t=foam.clone();t.needsUpdate=true;t.repeat.set(len/3.5,1);
      add(new T.PlaneGeometry(len,7),std({map:t}),x,3.5,z,ry,false);
      add(boxG(len,.35,.35),std({color:0x1d3346}),x+(ry===0||Math.abs(ry)===Math.PI?0:(x<0?.2:-.2)),7.05,z+(ry===0?.2:Math.abs(ry)===Math.PI?-.2:0),ry,false);
    }
    // overhead trusses with warm lamps
    const lampM=new T.MeshBasicMaterial({color:0xfff1c4}),beamM=std({color:0x22384a,metalness:.4,roughness:.5});
    for(const z of [-12,0,12]){add(boxG(2*HX,.25,.25),beamM,0,7.4,z,0,false);for(let x=-30;x<=30;x+=12)add(boxG(1.4,.18,.5),lampM,x,7.22,z,0,false)}
    const glass=new T.MeshStandardMaterial({color:0xbfe9ff,transparent:true,opacity:.22,roughness:.1,depthWrite:false});
    const dark=std({color:0x1b2430,roughness:.6}),cone=std({color:0x3b4654,roughness:.4}),metal=std({color:0x9aa8b4,metalness:.5,roughness:.45});
    const sign=(title,sub,color)=>tex(1024,224,(c,w,h)=>{c.fillStyle='#10263b';c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,w,22);c.fillRect(0,h-10,w,10);
      c.fillStyle='#fff8e6';c.textAlign='center';let f=104;c.font='900 '+f+'px "Avenir Next",system-ui,sans-serif';while(c.measureText(title).width>w-60&&f>40){f-=4;c.font='900 '+f+'px "Avenir Next",system-ui,sans-serif'}c.fillText(title,w/2,128);
      c.font='600 40px "Avenir Next",system-ui,sans-serif';c.fillStyle='#ffd35a';c.fillText(sub,w/2,188)});
    const padTex=(text,color)=>tex(512,512,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.strokeStyle='#ffffff';c.lineWidth=0;c.fillStyle=color;c.globalAlpha=.25;c.fillRect(24,24,w-48,h-48);c.globalAlpha=1;c.lineWidth=18;c.strokeStyle=color;c.strokeRect(30,30,w-60,h-60);
      c.fillStyle='#10263b';c.textAlign='center';c.font='900 52px "Avenir Next",system-ui,sans-serif';const [a,b]=text.split(' · ');c.fillText(a||'',w/2,236);c.font='900 64px "Avenir Next",system-ui,sans-serif';c.fillText(b||'',w/2,312)});
    const pads=[],signs=[];
    const speaker=(x,z,ry)=>{add(boxG(1.3,2.4,1.1),dark,x,1.2,z,ry);for(const y of [.7,1.6]){const s=add(new T.CylinderGeometry(.38,.38,.06,20),cone,x,y,z+(ry?-.57:.57),0,false);s.rotation.x=Math.PI/2}};
    for(let i=0;i<6;i++){
      const x=boothX(i);
      for(const row of [-1,1]){
        const zFront=row*(HZ-BD),zMid=row*(HZ-BD/2),face=row<0?0:Math.PI;
        const b=row<0?MUSIC_BOOTHS[i]:null,key=row<0?null:['feet','chatter','water','boom','crawler','mech'][i];
        const color=b?b.color:SFX_COLORS[key];
        const tint=std({color:new T.Color(color).multiplyScalar(.85)});
        // booth floor tint and partitions (solid lower, glass upper)
        const bf=add(new T.PlaneGeometry(BW-.4,BD-.2),std({color:new T.Color(color).lerp(new T.Color(0xf4ead8),.72)}),x,.008,zMid,0,false);bf.rotation.x=-Math.PI/2;
        for(const sx of [-BW/2,BW/2]){
          if((i===0&&sx<0)||(i===5&&sx>0))continue;
          add(boxG(.3,1.3,BD),tint,x+sx,.65,zMid);add(boxG(.3,1.5,BD),glass,x+sx,2.05,zMid,0,false);
          add(boxG(.42,.16,BD),std({color:0x10263b}),x+sx,2.86,zMid,0,false);
        }
        // header sign over the open front
        add(boxG(BW-.3,.3,.3),std({color:0x10263b}),x,3.15,zFront,0,false);
        for(const s of [-1,1])add(boxG(.25,3.3,.25),std({color:0x10263b}),x+s*(BW/2-.25),1.65,zFront,0,false);
        const t=b?sign(b.title,b.sub,color):sign(SFX_TITLES[key],SFX_SUBS[key],color);
        const sm=new T.MeshBasicMaterial({map:t,transparent:true});
        add(new T.PlaneGeometry(BW-.6,(BW-.6)*224/1024),sm,x,4.3,zFront+(row<0?.17:-.17),face,false);signs.push({sm,key:(row<0?'m':'s')+i});
        if(b&&!b.desk){
          const pm=new T.MeshStandardMaterial({map:padTex(b.pad,color),emissive:new T.Color(color),emissiveIntensity:.25,roughness:.5});
          const pad=add(new T.PlaneGeometry(5.8,5.6),pm,x,.03,row*(HZ-2.9),0,false);pad.rotation.x=-Math.PI/2;pads.push({pad,pm,theme:b.theme,color:new T.Color(color)});
          speaker(x-4.6,-HZ+1.2,0);if(!b.finale)speaker(x+4.6,-HZ+1.2,0);
          if(b.finale){const fm=new T.MeshStandardMaterial({map:padTex('FINALE · FREEZE','#7fd8ff'),emissive:new T.Color(0x7fd8ff),emissiveIntensity:.3,roughness:.4});
            const f=add(new T.PlaneGeometry(2.3,4.6),fm,x+4.6,.035,-HZ+3.1,0,false);f.rotation.x=-Math.PI/2;pads.push({pad:f,pm:fm,finale:true,color:new T.Color(0x7fd8ff)})}
        }
        if(b?.desk){add(boxG(7,1,1.8),dark,x,.5,-HZ+3);const top=add(boxG(7,.12,1.9),std({color:0x2c3d4f}),x,1.06,-HZ+3);top.rotation.x=-.18;
          for(let k=0;k<16;k++)add(boxG(.12,.06,.5),std({color:[0xffd35a,0xe4572e,0x13a89e,0x9b5de5][k%4]}),x-3+k*.4,1.18,-HZ+3+((k*7)%5)*.08,0,false);
          speaker(x-4.8,-HZ+1.2,0);speaker(x+4.8,-HZ+1.2,0)}
        if(key==='feet'){const sw=[0x9b9b95,0x9a6a3c,0x5f9e3a,0x46505a,0xe2cf96,0xa77a4f];sw.forEach((c,k)=>{const s=add(new T.PlaneGeometry(1.6,5),std({color:c}),x-4.2+k*1.7,.02,HZ-3.6,0,false);s.rotation.x=-Math.PI/2})}
        if(key==='chatter'){for(const s of [-1,1])add(boxG(3,.45,.9),std({color:0xd58b5a}),x+s*2.6,.45,HZ-2.2);
          const bub=tex(256,256,(c,w,h)=>{c.fillStyle='#fff8e6';c.beginPath();c.ellipse(128,110,110,80,0,0,7);c.fill();c.beginPath();c.moveTo(90,170);c.lineTo(60,240);c.lineTo(140,180);c.fill();c.fillStyle='#e86fa6';c.font='900 90px system-ui';c.textAlign='center';c.fillText('…!?',128,140)});
          add(new T.PlaneGeometry(2.4,2.4),new T.MeshBasicMaterial({map:bub,transparent:true}),x,3.2,HZ-.6,Math.PI,false)}
        if(key==='water'){add(boxG(8,.12,4.5),std({color:0x1fa3d8,roughness:.15,metalness:.1,transparent:true,opacity:.85}),x,.06,HZ-3,0,false);add(new T.CylinderGeometry(.5,.7,1.2,18),std({color:0xe9f4f7}),x,.6,HZ-3)}
        if(key==='boom'){for(const [dx,dz,s] of [[-3,-2.5,1.1],[-1.7,-2.8,.8],[3.2,-2.2,1]])add(boxG(s,s,s),std({color:0xb5834a}),x+dx,s/2,HZ+dz);add(new T.CylinderGeometry(.5,.5,1.3,18),std({color:0xd23b2a}),x+1.5,.65,HZ-2.4)}
        if(key==='crawler'){add(boxG(7,3,.2),metal,x,1.5,HZ-.4,0,false);for(let k=0;k<4;k++){const c=add(boxG(.1,1.8,.04),dark,x-1.5+k*.8,1.6,HZ-.52,0,false);c.rotation.z=.5}
          add(new T.CylinderGeometry(.6,.6,2.2,20),std({color:0x5fd4f0}),x+4,1.1,HZ-2);add(new T.ConeGeometry(.35,1.6,4),metal,x-4,.8,HZ-2.5)}
        if(key==='mech'){for(let k=0;k<5;k++){const c=add(new T.CylinderGeometry(.42,.42,.1,24),std({color:0xffc83a,metalness:.6,roughness:.3}),x-3+k*1.5,1.1+.2*Math.sin(k),HZ-2.5);c.rotation.x=Math.PI/2}
          add(boxG(.3,2.6,.3),metal,x+3.6,1.3,HZ-1.5);add(boxG(.3,2.6,.3),metal,x+5.2,1.3,HZ-1.5);add(boxG(1.9,.3,.3),metal,x+4.4,2.6,HZ-1.5)}
      }
    }
    g.visible=false;
    let t=0;
    return (on,dt)=>{
      g.visible=on;if(!on)return;t+=dt||0;
      const s=state();
      for(const sg of signs){const o=sg.key===s.place?.12:1;sg.sm.opacity+=(o-sg.sm.opacity)*Math.min(1,(dt||0)*6)}
      for(const p of pads){
        const live=p.finale?s.finale&&s.finale!=='done':p.theme===s.theme;
        const level=p.finale?(live?1:0):live?s.layer:0;
        p.pm.emissiveIntensity=.22+(live?.18+.06*Math.sin(t*2*Math.PI/BEAT):0)+1.3*level;
      }
    };
  }

  function stopAll(){
    for(const v of voices)try{v.s.stop()}catch{}voices.length=0;loopVoice=null;stingVoice=null;
    cur=pending=null;fading.length=0;want='main';lobbyTheme='main';finaleBusy=false;finaleState=null;layerWant=false;
  }
  return {
    walls,
    get ready(){return !!M},
    get started(){return !!ctx},
    enter(){
      active=true;place={kind:'lobby'};placeKey=placeSub='';render(true);
      manifestReady.then(()=>{render(true)});
      say(manifestError?'Manifest failed: '+manifestError:'Tap ▶ Start sound, or press any key');
    },
    leave(){
      active=false;stopAll();
      const c=ctx;ctx=null;unlockedOnce=false;cache.clear();inflight.clear();
      if(c&&c.state!=='closed')c.close().catch(()=>{});
      panel.hidden=true;
    },
    pause(v){paused=v;applyHold()},
    update,
    state,
    view,
    hint(){
      if(!ctx)return 'Audio Lab · tap ▶ Start sound or press any key';
      if(place.kind==='sfx')return 'R replay · N / B variant · T group · Y music · L list';
      if(place.kind==='desk')return 'N / B choose · R play · G layer · L list';
      if(place.kind==='music'||place.kind==='apron')return 'Stand on the glowing pad to add the layer';
      return 'Walk into a booth · music north, sound effects south';
    },
    debug:{get master(){return master},get musicBus(){return musicBus},get duck(){return duck},get loop(){return loopVoice},get sting(){return stingVoice},get ctx(){return ctx},get cur(){return cur},log,stats,cache,get voices(){return voices.length},get manifest(){return M},transport,playClip,playSting,locate,act,get place(){return place}},
  };
}
