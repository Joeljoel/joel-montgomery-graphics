// Original recorded club ambience and effects, driven by the encounter's own
// scene clock. Never advance game events or play through a paused scene.
function createClubSceneAudio(){
  const lengths={far:794483/48000,near:794483/48000,hum:8,travel:4};
  const files={far:'dj-prelude-far-loop',near:'dj-prelude-near-loop',hum:'dj-foyer-hum-loop',
    lift:'dj-lift-start',travel:'dj-lift-travel-loop',arrive:'dj-lift-arrive',
    shock:'dj-defeat-shock',coin:'dj-coin-burst',reboot:'dj-reboot-servo',chime:'dj-friendly-chime'};
  const durations={lift:1.6,arrive:2,shock:3.2,coin:1.3,reboot:1.7,chime:3.2};
  const assets=new Map(),loading=new Map(),voices=new Map(),spent=new Set();
  let mixer=null,active=false,paused=false,ride=0,rideAge=0,startedRide=false,sceneKey='',p=null;
  const sat=x=>Math.max(0,Math.min(1,x));
  function configure(context,dst,musicOK,effectsOK,music){mixer={context,dst,musicOK,effectsOK,music};if(active)warm()}
  function load(key){
    if(!mixer||assets.has(key)||loading.has(key)||!files[key])return;
    const work=fetch('./soundtrack/'+files[key]+'.m4a?v=0.1403.0-dev').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
      .then(b=>mixer.context.decodeAudioData(b)).then(b=>assets.set(key,b)).catch(()=>{});
    loading.set(key,work);
  }
  function warm(finale=false){for(const k of finale?['shock','coin','reboot','chime']:['far','near','hum','lift','travel','arrive'])load(k)}
  function retire(k,fade=.03){
    const v=voices.get(k);if(!v)return;voices.delete(k);const at=mixer.context.currentTime;
    try{v.gain.gain.cancelScheduledValues(at);v.gain.gain.setTargetAtTime(0,at,Math.max(.003,fade/3));v.src.stop(at+fade+.04)}catch{}
  }
  function stopAll(){for(const k of [...voices.keys()])retire(k)}
  function permitted(kind){return active&&!paused&&mixer?.context.state==='running'&&
    (kind==='music'?mixer.musicOK():mixer.effectsOK())}
  function play(k,t,g,kind,loop=false){
    if(!permitted(kind)){retire(k);return false}
    load(k);const b=assets.get(k);if(!b)return false;
    if(!loop&&t>=Math.min(durations[k]??b.duration,b.duration)-.008)return false;
    const current=voices.get(k),ctx=mixer.context,at=ctx.currentTime;
    if(current){
      if(Math.abs(current.g-g)>.006||g===1&&current.g!==1){current.g=g;current.gain.gain.setTargetAtTime(.70*g,at,.025)}
      return true;
    }
    const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=b;src.loop=loop;
    if(loop){src.loopStart=0;src.loopEnd=Math.min(lengths[k],b.duration);t%=src.loopEnd}
    src.connect(gain);gain.gain.value=0;gain.connect(kind==='music'?mixer.music:mixer.dst);
    const v={src,gain,g};voices.set(k,v);
    src.onended=()=>{if(voices.get(k)===v)voices.delete(k);try{src.disconnect();gain.disconnect()}catch{}};
    try{src.start(at,Math.max(0,t));gain.gain.setTargetAtTime(.70*g,at,.015)}catch{voices.delete(k);return false}return true;
  }
  function shot(k,t,at,key){
    if(t<at||spent.has(key))return;
    const dt=t-at;if(dt>=durations[k]||!permitted('effects')){spent.add(key);return}
    if(play(k,dt,1,'effects'))spent.add(key);
  }
  function loop(k,t,g,kind='music'){if(g<.001){retire(k);return}play(k,t,g,kind,true)}
  function scope(on){active=!!on;if(on)warm();else{stopAll();spent.clear();sceneKey='';ride=0;startedRide=false;paused=false;p=null}}
  function suspend(value){paused=!!value;if(paused)stopAll()}
  function cue(event,pos){
    if(event==='club-reset'){stopAll();spent.clear();sceneKey='';ride=0;rideAge=0;startedRide=false;paused=false;return}
    if(event==='descend'||event==='ascend'){
      retire('arrive');spent.clear();sceneKey='ride';ride=event==='descend'?-1:1;rideAge=0;
      if(ride===-1)startedRide=true;
      warm();
    }
    if(event==='strike'&&pos.hits===3)warm(true);
  }
  function scene(pos){
    p=pos;if(!pos?.inside){stopAll();return}
    if(pos.paused||paused){stopAll();return}
    // A new ride is identified by its game event, not audio availability.
    if(pos.ride&&ride!==pos.ride){ride=pos.ride;sceneKey='ride';spent.clear();if(ride===-1)startedRide=true;rideAge=0}
    if(pos.ride){rideAge=pos.rideElapsed??rideAge;shot('lift',rideAge,0,'lift');shot('arrive',rideAge,3.5,'arrive');
      if(rideAge>=.85)loop('travel',rideAge-.85,sat((rideAge-.85)/.5)*sat((3.85-rideAge)/.35),'effects');
    }else{retire('travel');if(ride===1)ride=0}
    if(pos.id&&pos.id!=='club-dance')warm(true);
    if(!pos.clear&&!pos.id&&(pos.ride||pos.lowered)){
      // The near recording keeps playing as the doors close on the way up.
      // Both prints have the same loop points. Join the far one in phase.
      const t=pos.ride===-1?rideAge:(startedRide?4.25:0)+pos.age+(pos.ride===1?rideAge:0);
      const x=sat((pos.depth-.68)/.32),near=x*x*(3-2*x);
      loop('far',t,1-near);loop('near',t,near);loop('hum',Math.max(0,t-3.9),near);
    }else{retire('far',.06);retire('near',.06);retire('hum',.4)}
    if(Number.isFinite(pos.finaleSeconds)&&pos.finaleSeconds>=0){
      // The controller chooses the finale clock; these are recorded cue offsets.
      const f=pos.finaleSeconds;
      if(sceneKey!=='finale'){sceneKey='finale';spent.clear();warm(true)}
      shot('shock',f,0,'shock');shot('coin',f,1.95,'coin');shot('reboot',f,2.65,'reboot');shot('chime',f,4,'chime');
    }
  }
  return {configure,warm,scope,suspend,cue,scene,state:()=>({active,paused,playing:[...voices.keys()],loaded:[...assets.keys()]})};
}

// Original, prerecorded club score. Only the existing trusted-gesture mixer supplies audio.
(() => {
  let mixer=null,seat=null,voice=null,outgoing=null,active=false,paused=false,link=null;
  const danceLoopEnd=3177931/48000,records=['club-dance','club-dance-2','club-dance-3'];
  const assets=new Map(),loading=new Map(),sceneAudio=createClubSceneAudio();
  const fileFor=id=>({
    'club-phase-1':'dj-phase-1.m4a','club-phase-2':'dj-phase-2.m4a',
    'club-phase-3':'dj-phase-3.m4a','club-dance':'dj-club-loop.m4a',
    'club-dance-2':'dj-club-loop-2.m4a','club-dance-3':'dj-club-loop-3.m4a',
    'advance-1':'dj-advance-1-to-2.m4a','advance-2':'dj-advance-2-to-3.m4a','victory':'dj-victory.m4a'
  })[id];
  function configure(context,effectsOut,musicOut,canPlay,effectsOK,lift){
    mixer={context,destination:musicOut,canPlay,lift};
    sceneAudio.configure(context,effectsOut,canPlay,effectsOK||canPlay,lift?.club??musicOut);
    if(active){
      warm();
      if(seat?.id==='club-dance')prewarm(true,seat.deck);
    }
  }
  const permitted=()=>!!(mixer?.context.state==='running'&&!paused&&active&&mixer.canPlay());
  function load(id){
    if(!mixer||!fileFor(id)||assets.has(id)||loading.has(id))return;
    const {context}=mixer;
    const p=fetch('./soundtrack/'+fileFor(id)+'?v=0.1357.0-dev').then(r=>{if(!r.ok)throw Error('club audio HTTP '+r.status);return r.arrayBuffer()})
      .then(b=>context.decodeAudioData(b)).then(b=>assets.set(id,b)).catch(()=>{});
    // A failure stays silent for this session rather than repeating a request every frame.
    loading.set(id,p);
  }
  function retire(){
    for(const old of [voice,outgoing]){
      if(!old)continue;
      const now=mixer.context.currentTime,g=old.gain.gain;
      try{
        const value=g.value;g.cancelScheduledValues(now);g.setValueAtTime(value,now);
        g.setTargetAtTime(0,now,.012);old.src.stop(now+.060);
      }catch{}
    }
    voice=outgoing=null;
  }
  function warm(){active=true;if(!mixer)return;load('club-phase-1')}
  function scope(on){active=!!on;sceneAudio.scope(on);if(active)warm();else{retire();seat=null;paused=false;link=null}}
  function segment(p){
    if(p.id==='club-finale')return p.seconds<5.0345?null:{id:'victory',offset:p.seconds-5.0345,loop:false};
    if(link?.serial===p.serial)return {id:link.id,offset:Math.max(0,p.seconds-link.at),loop:false};
    if(p.id==='club-dance')return {id:records[p.deck??0],offset:p.seconds%danceLoopEnd,loop:true};
    return {id:p.id,offset:Math.max(0,p.seconds),loop:false};
  }
  function play(p){
    if(!permitted()||!p?.id){retire();return};const seg=segment(p);if(!seg){retire();return}load(seg.id);
    const b=assets.get(seg.id);if(!b||!(b.duration>0))return;
    const {context}=mixer;const {loop,offset}=seg;
    if(!loop&&offset>=b.duration-.005){retire();return}
    if(voice?.serial===p.serial&&voice.id===seg.id)return;
    retire();
    voice=source(seg.id,b,p.serial,p.seconds,context.currentTime,offset,loop);
  }
  function source(id,b,serial,seconds,at,offset,loop,fade=0){
    const {context,destination,lift}=mixer,src=context.createBufferSource(),gain=context.createGain();
    src.buffer=b;src.loop=loop;if(loop){src.loopStart=0;src.loopEnd=Math.min(danceLoopEnd,b.duration)}
    gain.gain.value=0;src.connect(gain);gain.connect(lift&&(loop||id==='victory')?lift.club:destination);
    const v={src,gain,serial,id,seconds,at,loop};
    src.onended=()=>{
      if(voice===v)voice=null;
      if(outgoing===v)outgoing=null;
      try{src.disconnect();gain.disconnect()}catch{}
    };
    try{
      if(fade){gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.70,at+fade)}
      else gain.gain.setTargetAtTime(.70,at,.005);
      src.start(at,offset);return v;
    }catch{src.disconnect();gain.disconnect();return null}
  }
  function switchDeck(p,next){
    if(!p.clear||p.id!=='club-dance'||!p.lowered||p.ride||p.paused||!active||paused||outgoing)return false;
    const id=records[next],b=assets.get(id);
    if(mixer&&!b)return false; // no deferred switch if loading is slow or fails
    if(!permitted())return p.seconds; // a silent session can still select a record
    if(!voice?.loop||voice.serial!==p.serial)return false;
    // Schedule once, wholly on the audio clock. Both records run at unity rate
    // at the same sample phase. Linear complementary gains bound the sum.
    const beat=60/p.bpm,now=mixer.context.currentTime,t=voice.seconds+(now-voice.at);
    const start=Math.ceil((t+.02)/beat)*beat,at=now+(start-t),fade=beat/4;
    const incoming=source(id,b,p.serial,start,at,start%danceLoopEnd,true,fade);
    if(!incoming)return false;
    outgoing=voice;voice=incoming;
    const g=outgoing.gain.gain;
    g.setValueAtTime(.70,at);g.linearRampToValueAtTime(0,at+fade);
    outgoing.src.stop(at+fade);
    return start;
  }
  function prewarm(clear=false,deck=0){
    sceneAudio.warm();
    if(clear){load(records[deck]);for(const id of records)load(id)}
  }
  function start(p){
    seat=p;paused=!!p.paused;active=true;link=null;retire();
    if(p.id==='club-dance')prewarm(true,p.deck);else load(p.id);
    play(p);
  }
  function cue(event,p){
    sceneAudio.cue(event,p);
    if(event!=='strike')return;
    if(p.hits===3){load('victory');prewarm(true);return}
    if(p.hits!==1&&p.hits!==2)return;
    link={serial:p.serial,id:'advance-'+p.hits,at:p.seconds};
    if(assets.has(link.id)){retire();play(p)} // if delayed, keep the phase tail until the transition loads.
  }
  function read(serial){if(!permitted()||voice?.serial!==serial)return null;return voice.seconds+(mixer.context.currentTime-voice.at)}
  function seek(p){seat=p;retire();play(p)}
  function pause(p){seat=p;paused=true;sceneAudio.suspend(true);retire()}
  function resume(p){seat=p;paused=false;sceneAudio.suspend(false);play(p)}
  function stop(){retire();seat=null}
  function frame(p){
    seat=p;if(!permitted()){retire();return}
    play(p);
    if(p.phase===1&&p.beat>=12){load('club-phase-2');load('advance-1')}
    if(p.phase===2&&p.beat>=12){load('club-phase-3');load('advance-2')}
    if(p.phase===3&&p.beat>=12){load('club-dance');load('victory');sceneAudio.warm(true)}
  }
  globalThis.joelClubScore={configure,warm,scope,start,read,seek,pause,resume,stop,frame,cue,prewarm,switchDeck,
    scene(p){mixer?.lift?.update(p);sceneAudio.scene(p)},
    state:()=>({active,paused,id:seat?.id??null,playing:!!voice,serial:voice?.serial??null,segment:voice?.id??null,loaded:[...assets.keys()],scene:sceneAudio.state()})};
})();
