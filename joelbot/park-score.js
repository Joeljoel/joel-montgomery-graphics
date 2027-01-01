// Player for the approved Splash Heights soundtrack. Shares the caller's AudioContext and bus.
// Resolves to null when soundtrack/catalog.txt is absent, and audio.js keeps its earlier score.
import {readScene,createRouter,WATER,STAGES,WARDEN,ESCAPE,CANYON} from './park-routes.js?v=summit-escape-1288&ride=1482';
const MINE_RIDE='minecart-ride',MINE_FINALE='minecart-finale',MINE_TRACKS=[MINE_RIDE,MINE_FINALE];
// Redline's 72 ride bars include the last quarter-second of boarding.
// The capture's wall frame is later than the real bumper contact. Play the
// two sides of that strike at independent rates, anchored in simulation time.
const MINE_JOIN=.012, MINE_SEEK=.035, PICKUP=.25, GUARD=.12;
const WALL=(4892160-4180680)/44100;
function filmClock(t){
  const {impact,duration}=globalThis.CanyonCrash;
  return Math.min(t,impact)*WALL/impact+Math.max(0,t-impact)*(22.4-WALL)/(duration-impact);
}
// Both fork lanes share coast(). Only a refuge restart changes the distance
// left on the ride clock. Pickup ticks = 11346 clean ticks to Crash.begin
// minus ticks from start(refuge) at 120 Hz, including the 18 m/s restart.
const MINE_PICKUPS={
  0:0,138:626,210:882,358:1473,486:1869,566:2204,710:2606,800:3049,
  928:3426,978:3725,1056:3965,1108:4127,1252:4716,1310:4982,1362:5145,
  1506:5775,1550:5905,1600:6069,1716:6450,1868:6972,2148:8146,2368:8864,
  2564:9617,2680:10043,2750:10220,2882:10737,3004:11134
};
const SONG=.54,OPENING=.62;          // masters sit near -14.6 LUFS; this matches the earlier in-game music level
const BUDGET=112e6;                  // decoded bytes kept: about three and a half full themes
const STEP=63000/44100,LEAD=.060,JOIN=.012; // escape master, 168 BPM
const wardenTrack=id=>id===ESCAPE||WARDEN.includes(id);
const BAR={...Object.fromEntries(WARDEN.map((id,i)=>[id,240/(132+8*i)])),
  'opening-battle':60/37,tutorial:20/9,'tutorial-combat':12/7,'hub-main':20/11,'hub-open-lanes':20/11,'hub-combat':60/37,
  bruiser:60/37,'bruiser-2':120/77,'bruiser-3':1.5,palm:2,'palm-combat':30/19,filter:60/29,'filter-combat':40/23,crawler:10/7,'crawler-arena':30/23,pond:30/13,'pond-combat':5/3,
  canopy:1.875,'canopy-water':1.875,'canopy-combat':1.5,timber:40/23,stone:1.875,tidal:1.6,summit:12/7,'summit-combat':8/7,
  [CANYON]:240/144,'canyon-main':12/7,'shared-a':16/9,'shared-b':16/11,'food-court':2.5,fernlight:60/42.6667};
// The cutscene cue the battle continues plays on the slightly hotter opening bus. Bruiser grows out of the battle, so he keeps its level.
const TRIM={'opening-battle':1.1,bruiser:1.1,'bruiser-2':1.1,'bruiser-3':1.1};
// block: seconds before calm music may return: the last chord, its ring, then a short breath.
// duck: bed level beneath the cue. hush: seconds in, the bed drops out so the cue finishes alone.
const CUES={
  'crawler-breach':{gain:.85},'bruiser-lift':{gain:.6},'crawler-oil':{gain:.7},'crawler-grab':{gain:.7},'crawler-wall':{gain:.7},'crawler-water':{gain:.7},
  freeze:{gain:1,duck:.18,hush:3},victory:{gain:1,solo:.15,block:9.2},
  'summit-launch':{gain:1,solo:.25,block:4},'canyon-arrival':{gain:1,solo:.2,block:2.1},
  completion:{gain:1,solo:.2,block:20.1},'departure-sting':{gain:1,solo:.2,block:4}
};
export const COMPLETION={seconds:19,title:.01,stamp:2.51,count:[3.34,10.01],celebrate:11.68,finalChord:15.01};
const OUTRO={'palm-ride':{id:'palm-ride-out',block:6.3}}; // Splashdown to its full-band stop, ring and a breath
// Palm River lanes: one piece each, played once. hit: seconds in, the Splashdown downbeat, which belongs to the real splash.
// bar: the bar before it repeats if the ride runs long. hold: the ending owns the music until its last chord, just past the
// 1.95 s skim. block: calm music waits for that chord to ring out.
const RIDES={'palm-ride-blue':{hit:11.393,bar:1.4229},'palm-ride-green':{hit:9.143,bar:1.3047},'palm-ride-teal':{hit:10.693,bar:1.3354}};
const HOLD=2.05,BLOCK=4,BEND=.03;   // BEND: most the tempo may lean to meet the splash. Entry speed alone needs about half of it.
const suiteOf=id=>Object.values(STAGES).find(s=>s.includes(id));
const OPENING_SET=['opening-approach','opening','opening-tail'];
// Joelbot's look round adds one bar to the opening just before the visor, played from the approved recording: the
// bucket's C13 resolves into the arrival hook (bar 2), and that hook's own C13 is what the close-up now cuts off. Both
// joins sit in the gap before a sixteenth, so the last hit and all the dark music follow unaltered, one bar later.
// hold: three more beats of the same recording, straight on from the hook, under his close-up. They sink from `sink`
// seconds in as he notices, and the dark music lands at full level only once his eyes are wide.
export const REPRISE={bar:1.688,back:8.018,enter:10.008,leave:11.696,hold:1.266,sink:.50,low:.32,fade:.020};
export function withReprise(ctx,b,lead){
  const R=b.sampleRate,n=x=>Math.round(x*R),{bar,back,enter,leave,hold,sink,low,fade}=REPRISE;
  const D=n(bar+hold),B=n(back),F=n(fade),i0=n(lead+enter),i1=n(lead+leave+hold),s0=n(lead+leave+sink),out=ctx.createBuffer(b.numberOfChannels,b.length+D,R);
  for(let c=0;c<b.numberOfChannels;c++){
    const a=b.getChannelData(c),o=out.getChannelData(c);
    o.set(a.subarray(0,i0));o.set(a.subarray(i0-B,i1+F-B),i0);o.set(a.subarray(i1+F-D),i1+F);
    const dip=i=>{const u=Math.min(1,Math.max(0,(i-s0)/(i1-s0)));return 1-(1-low)*u*u*(3-2*u)};
    for(let i=s0;i<i1;i++)o[i]*=dip(i);
    for(let i=0;i<F;i++){
      const u=(i+.5)/F*Math.PI/2,x=Math.cos(u),y=Math.sin(u);
      o[i0+i]=x*a[i0+i]+y*a[i0+i-B];o[i1+i]=x*low*a[i1+i-B]+y*a[i1+i-D];
    }
  }
  return out;
}

export async function parkScore(ctx,bus,{base=new URL('./soundtrack/',import.meta.url),fetcher=(...a)=>fetch(...a)}={}){
  const reply=await fetcher(new URL('catalog.txt?v=canyon-intro-2&sting=1&ride=1482&minecart=5',base)).catch(()=>null);
  if(!reply?.ok)return null;
  const cat=await reply.json(),RATE=cat.rate,router=createRouter();
  const now=()=>ctx.currentTime,seconds=id=>cat.tracks[id].frames/RATE+(id==='opening'?REPRISE.bar+REPRISE.hold:0);
  const master=ctx.createGain(),ducker=ctx.createGain(),stings=ctx.createGain(),opener=ctx.createGain();
  // Minecart score trim (-3.7 dB total after master; 1.5 dB lower), through the existing
  // song and game master. Ducking, Music slider and global mute stay downstream.
  const mineOut=ctx.createGain();
  mineOut.gain.value=10**(-3.7/20)/(SONG*.45);
  mineOut.connect(ducker);
  master.gain.value=stings.gain.value=SONG;opener.gain.value=OPENING;
  ducker.connect(master);master.connect(bus);stings.connect(bus);opener.connect(bus);

  // ---- bounded decode cache
  const cache=new Map(),pending=new Map(),failed=new Set(),pins=new Set();
  let queue=[],draining=false;const asked=new Map();
  const size=b=>b.length*b.numberOfChannels*4;
  function evict(){
    let total=0;for(const e of cache.values())total+=size(e.b);
    const busy=new Set(pins);for(const v of voices)for(const l of v.layers)busy.add(l.id);
    for(const [id,e] of cache){
      if(total<=BUDGET)break;
      if(busy.has(id))continue;
      cache.delete(id);total-=size(e.b);
    }
  }
  function take(id){const e=cache.get(id);if(e){cache.delete(id);cache.set(id,e)}return e}
  function load(id){
    if(cache.has(id))return Promise.resolve(take(id));
    if(pending.has(id))return pending.get(id);
    if(failed.has(id)||!cat.tracks[id])return Promise.resolve(null);
    const job=fetcher(new URL(id+'.mp3?v=soundtrack-'+(cat.tracks[id].v??1),base)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
      .then(a=>ctx.decodeAudioData(a)).then(b=>{
        // Most decoders trim the encoder delay. One that doesn't is late by a fixed 1105 frames; the
        // circular lead-in keeps the loop itself seamless either way.
        const pad=cat.tracks[id].pad??cat.pad,extra=b.duration*RATE-(cat.tracks[id].frames+2*pad);
        if(extra<-4||extra>4600)throw Error('length '+extra);
        // Untrimmed LAME: 1105 lead + 947 tail (intro) or 143 tail (hub).
        // A decoder retaining the Info frame has one further 1152-sample lead.
        let delay=extra>4?1105:0;
        const mp3=cat.tracks[id].mp3;
        if(mp3){
          // Gapless decode, lead-only trim, raw decode, or raw with the Info frame.
          const {delay:lead,tail,info}=mp3;
          const layouts=[[0,0],[tail,0],[lead,lead],[lead+tail,lead],
            [lead+info,lead+info],[lead+tail+info,lead+info]];
          const layout=layouts.find(([n])=>Math.abs(extra-n)<=4);
          if(!layout)throw Error('unknown padding '+extra);
          delay=layout[1];
        }else if((id==='canyon-intro'||id===CANYON)&&extra>4){
          const untrimmed=id===CANYON?1248:2052;
          if(id===CANYON&&Math.abs(extra-143)<=4)delay=0; // streaming decoder trimmed only the lead
          else if(Math.abs(extra-untrimmed-1152)<=4)delay+=1152;
          else if(Math.abs(extra-untrimmed)>4)throw Error('unknown padding '+extra);
        }
        const e={b,start:pad/RATE+delay/RATE};
        if(id===ESCAPE)blendLoops(e);
        if(id===MINE_RIDE)prepareRide(e,seconds(id));
        if(id==='opening')e.b=withReprise(ctx,b,e.start);
        cache.set(id,e);evict();return e;
      }).catch(e=>{failed.add(id);console.warn('Soundtrack unavailable',id,e.message);return null}).finally(()=>pending.delete(id));
    pending.set(id,job);return job;
  }
  // Prewarm one at a time, newest request first in line; anything needed now bypasses the queue.
  function prewarm(ids){
    // Opening files stay first in line. An evicted guess is not fetched again for a while.
    for(const id of [...ids].reverse())take(id); // still wanted: when space runs out these go last, the first in line last of all
    queue=[...new Set([...pins,...ids.filter(Boolean)])].flatMap(id=>id==='canopy-water'?WATER:[id])
      .filter(id=>!cache.has(id)&&!failed.has(id)&&!pending.has(id)&&(pins.has(id)||!(now()-asked.get(id)<45)));
    if(draining||!queue.length)return;
    draining=true;
    (async()=>{while(queue.length){const id=queue.shift();asked.set(id,now());await load(id)}draining=false})();
  }

  // ---- voices
  const voices=new Set();
  let current=null,cue=null,accent=null,blockUntil=0,ducked=1,handoff=null,fresh=false;
  let desired=null,opening=null,lastLaunch=-99,burst=-99,incoming=null;
  const places=new Map();
  const ids=id=>id==='canopy-water'?WATER:[id];
  function hold(g,t){
    if(typeof g.cancelAndHoldAtTime==='function'){g.cancelAndHoldAtTime(t);return}
    const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);
  }
  function start(id,{at=now(),offset=0,fade=.03,out=ducker,loop=true,gain=1,mix=null}={}){
    const amp=ctx.createGain(),v={id,at,offset,length:seconds(ids(id)[0]),amp,layers:[],loop,out:false};
    // Beds leave through this pair of filters (see leave). Wide open, both pass the signal unchanged.
    let head=amp;
    if(loop){
      v.lo=ctx.createBiquadFilter();v.hi=ctx.createBiquadFilter();
      v.lo.type='highpass';v.lo.frequency.value=0;v.hi.type='lowpass';v.hi.frequency.value=ctx.sampleRate/2;
      amp.connect(v.lo);v.lo.connect(v.hi);head=v.hi;
    }
    amp.gain.setValueAtTime(fade?0:gain,at);
    if(fade)amp.gain.linearRampToValueAtTime(gain,at+Math.max(.001,fade));
    head.connect(out);
    for(const [i,name] of ids(id).entries())addLayer(v,name,at,offset,mix==null||mix===i?1:0);
    v.layers[0].node.onended=()=>finishVoice(v);
    voices.add(v);return v;
  }
  function addLayer(v,id,at,offset,gain){
    const e=take(id),node=ctx.createBufferSource(),g=ctx.createGain();
    node.buffer=e.b;node.connect(g);g.connect(v.amp);g.gain.value=gain;
    if(v.loop){
      node.loop=true;node.loopStart=e.start;node.loopEnd=e.start+v.length;
      if(id===MINE_RIDE){
        node.loopStart=e.repeat;node.loopEnd=e.end;
      }
      node.start(at,e.start+offset);
    }else if(id===MINE_FINALE){
      const {impact,duration}=globalThis.CanyonCrash;
      const tail=(v.length-WALL)/(duration-impact);
      node.playbackRate.value=offset<impact?WALL/impact:tail;
      if(offset<impact){
        node.playbackRate.setValueAtTime(WALL/impact,at);
        node.playbackRate.setValueAtTime(tail,at+impact-offset);
      }
      node.start(at,e.start+filmClock(offset));
      node.stop(at+duration-offset);
    }else{
      node.start(at,e.start+offset,id===intro?v.length-offset:Math.max(.01,v.length-offset));
    }
    const layer={id,node,g};v.layers.push(layer);return layer;
  }
  function finishVoice(v){
    voices.delete(v);v.amp.disconnect();v.lo?.disconnect();v.hi?.disconnect();
    for(const l of v.layers){l.node.disconnect();l.g.disconnect()}
    if(cue===v){cue=null;duck(1,.6)}
    if(accent===v)accent=null;
    if(opening===v)opening=null;
    if(current===v)current=null;
  }
  function position(v){
    const time=now();
    if(v.clock)return v.loop?rideOffset(minePosition(v,time),v.length):filmClock(minePosition(v,time));
    if(v.runs)return escapeOffset(v.runs.findLast(r=>r.at<=time),time);
    const t=Math.max(0,time-v.at)*(v.rate??1)+v.offset;return v.loop?t%v.length:t;
  }
  function end(v,fade=.3,at=now()){
    if(!v||v.out)return;
    if(v===current&&incoming){end(incoming,fade,at);incoming=null}
    v.out=true;if(current===v){places.set(v.id,{pos:position(v),at:now()});current=null}
    if(WARDEN.includes(v.id)&&v.at>now()){
      v.layers[0].node.stop();v.amp.disconnect();voices.delete(v);return
    }
    const g=v.amp.gain;
    if(v.id===ESCAPE){
      // A pending downbeat must not start after a launch, death or reset.
      const until=ctx.state==='running'?at+fade:at;
      g.setValueAtTime(1,at);g.linearRampToValueAtTime(0,until);
      for(const l of v.layers){
        if(l.run.at>at)l.node.stop(at);
        else{hold(l.g.gain,at);l.node.stop(until)}
      }
      return;
    }
    if(at<=now()+.002)hold(g,now());
    g.setTargetAtTime(0,at,Math.max(.002,fade/4));
    for(const l of v.layers)try{l.node.stop(at+fade*1.6+.01)}catch{}
  }
  // Both first beats have a 10 ms pickup. Align file starts to the outgoing
  // bar grid, anchored afresh at each exact (sample-rounded) loop boundary.
  function bookWarden(id,at){
    incoming=start(id,{at,fade:.010});incoming.kind='boss';
  }
  function changeWarden(id,t){
    const bar=BAR[current.id],pos=(t-current.at)%current.length;
    const n=Math.floor(pos/bar)+1,at=t-pos+(n>=44?current.length:n*bar);
    const line=at+.010,g=current.layers[0].g.gain;
    g.setValueAtTime(1,Math.max(t,line-.080));
    g.linearRampToValueAtTime(3/11,line); // same level on the beat even for a late hit
    g.linearRampToValueAtTime(0,line+.030);
    bookWarden(id,at);
  }
  // The audio clock owns both fades. Defer the irreversible stop so a reset
  // or another hit can still withdraw the booking and keep the old playhead.
  function checkWarden(id,t){
    if(t>=incoming.at){
      const old=current;current=incoming;incoming=null;
      old.out=true;old.layers[0].node.stop(Math.max(t,current.at+.040));
    }else if(incoming.id!==id){
      const at=incoming.at;
      end(incoming);incoming=null;
      if(id!==current.id&&WARDEN.includes(id)&&ready(id)){bookWarden(id,at);return}
      const g=current.layers[0].g.gain;
      hold(g,t);g.linearRampToValueAtTime(1,t+.010);
    }
  }
  // Two tempos can't share a beat, so the outgoing bed hands over in layers: its bass goes at once, its drums
  // and cymbals close down within a few beats, and only its held harmony is left to fade under the new downbeat.
  function leave(v,fade,at=now()){
    if(!v||v.out)return;
    if(v.lo&&v.at<=now()){
      const top=v.hi.frequency,low=v.lo.frequency;
      low.setValueAtTime(20,at);low.exponentialRampToValueAtTime(240,at+Math.min(.18,fade*.2));
      top.setValueAtTime(14000,at);top.exponentialRampToValueAtTime(700,at+fade*.45);
    }
    end(v,fade,at);
  }
  // Seconds until the outgoing bed reaches a place it can be left: a two-bar phrase to calm down, the bar line
  // between two calm areas, and the next half bar (or beat, if that is far off) when a fight is waiting.
  function seam(v,want,beat=false){
    const bar=v.loop&&BAR[v.id];
    if(!bar)return 0;
    const pos=position(v),next=g=>{const w=g-pos%g;return w<.02?w+g:w};
    if(beat)return next(bar/4);              // a landed hit is answered on the very next beat
    if(want.kind==='explore')return next(v.kind==='explore'?bar:bar*2);
    if(want.track==='bruiser'){const h=next(bar/2);return h<=.45?h:next(bar/4)} // his landing: never more than about a beat away
    const half=next(bar/2);return half<=.8?half:next(bar/4);
  }
  function duck(level,tau=.04){
    if(ducked===level)return;
    ducked=level;const g=ducker.gain;hold(g,now());g.setTargetAtTime(level,now(),tau);
  }
  function water(v,i){
    if(v.water===i)return;
    if(v.water==null){v.water=i;return}
    // Complementary one-bar fades on the bar line: the states share parts, so gains must add to 1.
    const bar=BAR['canopy-water'],pos=position(v),t=now()+Math.ceil((pos+.03)/bar)*bar-pos;
    if(t<v.fadeEnd)return;
    const up=Float32Array.from({length:33},(_,k)=>{const x=k/32;return x*x*(3-2*x)}),down=up.map(x=>1-x);
    v.layers[i].g.gain.setValueCurveAtTime(up,t,bar);v.layers[v.water].g.gain.setValueCurveAtTime(down,t,bar);
    v.water=i;v.fadeEnd=t+bar+.01;
  }
  const ready=id=>ids(id).every(x=>cache.has(x));

  // Keep the actual continuation beyond bar 72 for the handoff. Only
  // an overrun (e.g. a last-gap fault) can wrap into the last eight bars.
  function rideOffset(t,length){
    const end=length+GUARD,phrase=length/9;
    return t<end?t:end-phrase+(t-end)%phrase;
  }
  function prepareRide(e,length){
    const {b}=e,rate=b.sampleRate,n=Math.round(JOIN*rate);
    const end=Math.round((e.start+length+GUARD)*rate),repeat=end-Math.round(length/9*rate);
    e.end=end/rate;e.repeat=repeat/rate;
    for(let c=0;c<b.numberOfChannels;c++){
      const a=b.getChannelData(c);
      for(let i=0;i<n;i++)a[end-n+i]+=(a[repeat-n+i]-a[end-n+i])*(i+1)/n;
    }
  }
  let mine=null,mineWarm=false;
  const mineAvailable=id=>!!cat.tracks[id]&&!failed.has(id);
  function mineFade(fade){
    const v=current;
    if(v?.kind!=='mine')return;
    current=null;desired=null;v.out=true;
    const t=now(),g=v.amp.gain,until=ctx.state==='running'?t+fade:t;
    hold(g,t);
    if(until>t)g.linearRampToValueAtTime(0,until);
    else g.setValueAtTime(0,t);
    for(const l of v.layers)l.node.stop(Math.min(until,l.stopAt??Infinity));
  }
  function minecartStop(fade=.15){
    mineFade(fade);mine=null;mineWarm=false;
    for(const id of MINE_TRACKS)pins.delete(id);
    queue=queue.filter(id=>!MINE_TRACKS.includes(id));
  }
  // A single logical clock per voice. Film offsets are converted to source
  // seconds only at the buffer boundary, including after an interrupted tail.
  function minePosition(v,t){return v.clock.offset+Math.max(0,t-v.clock.at)}
  function rideTime(run){
    if(run.phase==='board')return run.elapsed+PICKUP-Math.ceil(run.board.duration*120)/120;
    return PICKUP+run.elapsed-mine.rideAt;
  }
  function watchMineLayer(v,layer){
    layer.node.onended=()=>{
      layer.node.disconnect();layer.g.disconnect();
      v.layers.splice(v.layers.indexOf(layer),1);
      if(!v.layers.length)finishVoice(v);
    };
  }
  function mineJoin(v,target,t,fade=MINE_JOIN){
    const old=v.layers.at(-1),until=t+fade;
    const offset=v.loop?rideOffset(target,v.length):target;
    const layer=addLayer(v,v.id,t,offset,0);
    watchMineLayer(v,layer);
    // Complementary source gains keep the existing ride/fault envelope on the shared amp.
    layer.g.gain.setValueAtTime(0,t);
    layer.g.gain.linearRampToValueAtTime(1,until);
    hold(old.g.gain,t);
    old.g.gain.linearRampToValueAtTime(0,until);
    old.stopAt=until;old.node.stop(until);
    v.clock={at:t,offset:target};
  }
  function claimMine(id,target,options){
    end(current,.08);end(cue,.08);end(accent,.08);
    stopped++;blockUntil=0;duck(1,.015);
    const at=now(),offset=options.loop===false?target:rideOffset(target,seconds(id));
    const v=current=start(id,{...options,at,offset,out:mineOut});
    v.kind='mine';desired=id;
    v.clock={at,offset:target};
    watchMineLayer(v,v.layers[0]);
    mine.owns=true;
  }
  // The frame calls this once after all fixed steps. Scope and SFX ticks still
  // handle ownership, loading and transitions at their original call sites.
  function minecartSync(run,enabled){
    if(!run||mine?.run!==run||!enabled)return;
    // Claim on the last simulation tick of the frame, never on its stale
    // pre-step scope snapshot or partway through a catch-up batch.
    if(current?.id!==(run.crash?MINE_FINALE:MINE_RIDE))minecart(false,run,true,true);
    if(current?.kind!=='mine')return;
    const v=current,film=run.crash;
    if(ctx.state!=='running'||film?.done||film?.skip)return;
    if(film?v.id!==MINE_FINALE:v.id!==MINE_RIDE)return;
    const target=film?film.t:rideTime(run),t=now();
    if(target<0||film&&target>=globalThis.CanyonCrash.duration)return;
    // Accumulator clamps can discard wall time. On the first frame back
    // seek under complementary gains, including a freeze in the final ring.
    // A delayed onended from an earlier fade must not block a new seek.
    if(v.pickup||Math.abs(minePosition(v,t)-target)>=MINE_SEEK){
      mineJoin(v,target,t,v.pickup ? .08 : MINE_JOIN);
      v.pickup=false;
    }
  }
  function minecart(near,run,enabled,commit=false){
    if(run?.crash?.skip){minecartStop(.15);return}
    if(mine&&mine.run!==run)minecartStop(run ? .15 : .8);
    if(!enabled)return;
    const warm=!!(near||run);
    if(warm!==mineWarm){
      mineWarm=warm;
      if(warm){
        for(const id of MINE_TRACKS)if(mineAvailable(id))pins.add(id);
        prewarm([]);
      }else minecartStop();
    }
    if(!run)return;
    mine??={run,rideAt:null,owns:false};
    const film=run.crash;
    if(film){
      if(film.done){mineFade(0);return}
      if(current?.id===MINE_FINALE)return;
      if(!mineAvailable(MINE_FINALE)){mineFade(.08);mine.owns=false;return}
      if(!ready(MINE_FINALE)){load(MINE_FINALE);return}
      if(!commit||film.t>=globalThis.CanyonCrash.duration)return;
      const join=current?.id===MINE_RIDE?MINE_JOIN:0;
      if(join)mineFade(join);
      claimMine(MINE_FINALE,film.t,{fade:join,loop:false});
      return;
    }
    if(run.phase==='eject'||run.phase==='done'){
      if(mine.owns)mineFade(.8);
      return;
    }
    if(run.phase!=='board'&&run.phase!=='run'&&run.phase!=='fault')return;
    if(run.phase==='run')mine.rideAt??=run.elapsed-run.age;
    if(run.phase==='fault')mine.rideAt??=run.board?Math.ceil(run.board.duration*120)/120:0;
    // advance retains retry and elapsed, resetting age at the refuge.
    // Reconstruct the same origin on a late claim or audio re-enable.
    if(run.phase==='run'&&run.faults&&mine.attempt!==run.faults){
      mine.attempt=run.faults;
      const tick=MINE_PICKUPS[run.retry];
      if(tick!=null){
        mine.rideAt=run.elapsed-run.age-tick/120;
        if(current?.id===MINE_RIDE)current.pickup=true;
      }
    }
    if(!mineAvailable(MINE_RIDE))return;
    if(!ready(MINE_RIDE)){load(MINE_RIDE);return}
    const level=run.phase==='fault'?.4:1;
    if(current?.id!==MINE_RIDE){
      const target=rideTime(run);
      if(!commit||target<0)return;
      claimMine(MINE_RIDE,target,{gain:level,fade:.006});
      current.level=level;
    }else if(current.level!==level){
      current.level=level;
      const t=now(),g=current.amp.gain;
      hold(g,t);g.linearRampToValueAtTime(level,t+(level<1?.08:.6));
    }
  }
  // The supplied MP3 has no circular pad. Crossfade just the two wrap points
  // in the playback buffer, using the pickup BEFORE each destination downbeat.
  // Native loops keep playing even across long frames, never reaching bar 44.
  function blendLoops({b,start}){
    const sample=bar=>Math.round((start+bar*STEP)*b.sampleRate),n=Math.round(JOIN*b.sampleRate);
    for(let c=0;c<b.numberOfChannels;c++){
      const a=b.getChannelData(c);
      for(const [from,to] of [[36,32],[44,42]]){
        const tail=sample(from)-n,head=sample(to)-n;
        for(let i=0;i<n;i++)a[tail+i]+=(a[head+i]-a[tail+i])*(i+1)/n;
      }
    }
  }
  // A run is a continuous stretch of the master. Keep the grid on the audio
  // clock through late decodes and music toggles. Each retry has its own key.
  const attempts=new WeakMap();
  const escapeRun=(at,bar)=>({at,bar,back:(bar===36?42:32)*STEP,end:(bar===36?44:36)*STEP});
  function escapeOffset(run,t){
    const p=run.bar*STEP+(t-run.at);
    return p<run.end?p:run.back+(p-run.end)%(run.end-run.back);
  }
  function escapeLayer(v,run,t){
    const e=take(ESCAPE),node=ctx.createBufferSource(),g=ctx.createGain(),old=v.layers.at(-1);
    const at=Math.max(t,run.at);
    node.buffer=e.b;node.loop=true;node.loopStart=e.start+run.back;node.loopEnd=e.start+run.end;
    node.connect(g);g.connect(v.amp);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+(old?JOIN:.002));
    if(old){
      old.g.gain.setValueAtTime(1,at);old.g.gain.linearRampToValueAtTime(0,at+JOIN);
      old.node.stop(at+JOIN);
    }
    const layer={id:ESCAPE,node,g,run};v.layers.push(layer);
    node.onended=()=>{
      node.disconnect();g.disconnect();v.layers.splice(v.layers.indexOf(layer),1);
      if(!v.layers.length){voices.delete(v);v.amp.disconnect()}
    };
    node.start(at,e.start+escapeOffset(run,at));
  }
  function followEscape({escape,leg},t){
    let runs=attempts.get(escape);
    if(!runs){
      // First score frame includes up to one frame of physics. Keep the attack.
      const late=escape.age>.08?escape.age:0;
      runs=[escapeRun(t-late,escape.retry?4:0)];attempts.set(escape,runs);
      leave(current,.16);blockUntil=0;
    }
    const last=runs.at(-1),target=leg==='b'?36:leg==='bowl'||leg==='throat'?24:0;
    if(target>last.bar){
      const bars=Math.ceil((t+LEAD-runs[0].at)/STEP-1e-9);
      // A very long approach can already be playing the bowl. Never rewind it.
      if(target===36||runs[0].bar+bars<24)runs.push(escapeRun(runs[0].at+bars*STEP,target));
    }
    if(!ready(ESCAPE)){if(!failed.has(ESCAPE))load(ESCAPE);return}
    if(current?.runs!==runs){
      const amp=ctx.createGain();amp.connect(ducker);
      current={id:ESCAPE,kind:'ride',at:t,amp,layers:[],runs};voices.add(current);
      escapeLayer(current,runs.findLast(r=>r.at<=t),t);
    }
    if(current.layers.at(-1).run!==runs.at(-1))escapeLayer(current,runs.at(-1),t);
  }
  // A single missing file falls back inside the approved set rather than to silence.
  const spare=(id,kind)=>!ids(id).some(x=>failed.has(x))?id:RIDES[id]?(failed.has('palm-ride')?null:'palm-ride'):
    suiteOf(id)?.slice(0,suiteOf(id).indexOf(id)).reverse().find(x=>!failed.has(x))??(kind==='explore'?['hub-open-lanes','hub-main']:id==='opening-battle'?['hub-combat','shared-a']:['shared-a','shared-b','hub-combat']).find(x=>!failed.has(x))??null;
  // Lean the lane's tempo so its Splashdown meets the pool, whatever speed the rider came in at.
  function steer(v,left){
    const {hit,bar}=RIDES[v.id],pos=position(v),need=hit-pos;
    if(now()<v.at||left==null)return;
    if(need<.05&&left-need>.12){           // a stuttering game can fall well behind the clock: play the last bar again
      current=start(v.id,{offset:pos-bar,fade:.008,loop:false});current.kind='ride';end(v,.02);return;
    }
    const rate=Math.max(1-BEND,Math.min(1+BEND,need/left));
    // Lean once at the tray, then only if the game really drifts. Constant small corrections would wobble the pitch.
    if(left<1||Math.abs(need/(v.rate??1)-left)<.02||rate===v.rate)return;
    v.offset=pos;v.at=now();v.rate=rate;
    for(const l of v.layers)l.node.playbackRate.setValueAtTime(rate,v.at);
  }
  function follow(want){
    const track=want.track===CANYON?canyonBed():want.track;
    const t=now(),id=track===ESCAPE?ESCAPE:track&&spare(track,want.kind);
    desired=id;
    if(incoming){checkWarden(id,t);if(incoming)return}
    if(current?.at>t&&WARDEN.includes(current.id)&&id!==current.id)end(current);
    if(current?.landed&&!current.out&&t<current.landed+HOLD&&want.kind!=='boss'){if(id&&!ready(id))prewarm([id]);return}
    if(!id||completing()&&want.kind!=='boss')return; // the completion cue plays out even if its flight has landed
    if(id===ESCAPE){followEscape(want,t);return}
    if(current?.id===id&&!current.out&&!current.landed){
      if(RIDES[id]){steer(current,want.left);return}
      if(id==='canopy-water')water(current,want.water);
      const level=want.level??1;
      if((current.level??1)!==level){current.level=level;hold(current.amp.gain,t);current.amp.gain.setTargetAtTime(level*(TRIM[id]??1),t,.25)}
      // Long stays move on at the exact loop end once the alternate is decoded.
      if(want.next&&!want.victory){
        const passes=id==='canopy-water'?2:1,left=current.length*passes-(t-current.at+current.offset);
        if(left<14)prewarm([want.next,...want.warm]);
        const turn=current.length-position(current);
        if(left<.4&&turn<.4&&ready(want.next)){
          const at=t+turn,old=current,next=start(want.next,{at,fade:.012,mix:want.next==='canopy-water'?want.water:null});
          next.kind='explore';
          if(want.next==='canopy-water')next.water=want.water;
          end(old,.05,at);current=next;router.rotated(want.region);
        }
      }
      return;
    }
    const calm=want.kind==='explore';
    if(calm&&t<blockUntil){if(!ready(id))prewarm([id]);return}
    if(!ready(id)){for(const x of ids(id))load(x);return}
    if(WARDEN.includes(current?.id)&&WARDEN.includes(id)){changeWarden(id,t);return}
    const old=current,suite=suiteOf(id),gear=!!old&&!!suite&&suite.includes(old.id),up=gear&&suite.indexOf(id)>suite.indexOf(old.id);
    // Bruiser's theme is written in the plaza battle's tempo and key. The battle runs on under his landing and he takes over on
    // its next strong beat, with the gear-change accent. From anything at another tempo he still cuts straight in.
    const evolve=id==='bruiser'&&!!old&&!gear&&BAR[old.id]===BAR.bruiser;
    const cut=!gear&&!evolve&&(want.cut||want.kind==='ride');
    let at=t+.004,carry=0;
    // Still decoding at the tray: join the lane where it should be by now. A deep jump in keeps its opening hit instead.
    const lane=RIDES[id],late=lane&&want.left!=null?lane.hit-want.left*(1+BEND):0;
    if(late>.4)carry=late;
    if(old&&!cut){
      if(old.at>t)return;                    // the last change is still waiting for its own downbeat
      const wait=seam(old,want,up&&suite===STAGES.bruiser);
      if(wait>.3)return;                     // scheduled ahead on the audio clock, so a slow frame can't miss it
      at=t+wait;
      // Bruiser's stages are the same bars at three speeds: carry on from the same beat. The arena opens on its own first bar.
      if(up&&suite===STAGES.bruiser)carry=(position(old)+wait)/BAR[old.id]*BAR[id];
    }
    // A theme that was still decoding when the door went joins the breach where it would have been by now.
    if(id==='crawler'&&!gear&&t-burst<20)carry=at-burst;
    // Back within a minute or so: pick up at the start of the bar (four-bar phrase in a fight) it was left in.
    const was=places.get(id),grid=(BAR[id]??0)*(calm?1:4);
    const resume=!fresh&&grid&&(calm||want.kind==='combat')&&was&&t-was.at<(calm?60:90)?Math.floor(was.pos/grid+.02)*grid:0;
    if(gear||evolve)end(old,.16,at);else leave(old,calm?2.6:cut?.9:1.4,at);
    if(evolve||up&&suite===STAGES.bruiser)fire('bruiser-lift',{at});
    current=start(id,{at,offset:(resume+carry)%seconds(ids(id)[0]),fade:calm?(old?1.6:fresh||places.size?1.3:.02):lane?.002:want.kind==='ride'?.14:suite===STAGES.bruiser?.003:.015,loop:!lane,
      gain:(want.level??1)*(TRIM[id]??1),mix:id==='canopy-water'?want.water:null});
    current.kind=want.kind;current.level=want.level??1;fresh=false;if(id==='canopy-water')current.water=want.water;
    if(!calm){blockUntil=0;if(cue&&CUES[cue.id]?.solo&&cue.id!=='completion')end(cue,1.2)}
  }
  function rideOut(id){
    if(RIDES[id]&&current?.id===id&&!current.landed){
      // The splash itself. Normally the downbeat is already here; if not, go to it.
      const v=current,{hit}=RIDES[id],off=position(v)-hit;
      if(Math.abs(off)>.045){current=start(id,{offset:hit-.004,fade:.003,loop:false});current.kind='ride';end(v,.05)}
      current.landed=now();current.off=off;blockUntil=now()+BLOCK;fresh=true;return;
    }
    if(id!=='summit-ride'&&current?.id==='palm-ride')id='palm-ride';
    const o=OUTRO[id];
    if(!o||current?.id!==id||!ready(o.id))return;
    const old=current;
    current=start(o.id,{fade:.1,loop:false});current.kind='ride';end(old,.16);
    blockUntil=now()+o.block;fresh=true;
  }

  // ---- one-shots
  // Keep launch and arrival out through black, including the quiet tail after the sting.
  let leavingUntil=0;
  const completing=()=>cue?.id==='completion'||now()<leavingUntil;
  function fire(id,{at=0,late=.7}={}){
    const c=CUES[id],asked=now();
    if(current?.id===ESCAPE&&(id==='summit-launch'||id==='completion'))end(current,.08);
    const go=e=>{
      const behind=now()-asked;
      if(!e||behind>late||ctx.state!=='running'||stopped!==run)return;
      if(now()<leavingUntil&&id!=='departure-sting')return;
      const t=Math.max(now(),at),v=start(id,{at:t,offset:at>now()?0:behind,fade:.001,out:stings,loop:false,gain:c.gain});
      if(!c.solo&&!c.duck){if(accent)end(accent,.1);accent=v;return}
      // Victory's opening chord is built on the freeze's last G and D, so that ring stays. Launch hangs into arrival.
      if(cue&&cue.id!=='freeze')end(cue,cue.id==='summit-launch'?.8:.12,t);
      if(accent)end(accent,.1);
      cue=v;
      if(c.duck)duck(c.duck);
      if(c.hush)ducker.gain.setTargetAtTime(0,t+c.hush,.28);
      if(c.solo){if(current)end(current,c.solo,t);duck(1,.3);blockUntil=t+c.block;fresh=true}
    };
    const run=stopped;
    if(cache.has(id))go(take(id));else load(id).then(go);
    if(c.solo)blockUntil=Math.max(blockUntil,now()+1);
    return true;
  }
  // The doorway bursts: theme and hit start on one sample, in the same game step as the rupture, cutting whatever was playing.
  function breach(){
    if(ctx.state!=='running'||completing())return;
    const at=burst=now()+.004;
    if(cue)end(cue,.1,at);
    blockUntil=0;
    if(ready('crawler')){
      if(current)end(current,.08,at);
      current=start('crawler',{at,fade:.001});current.kind='boss';current.level=1;fresh=false;
    }
    fire('crawler-breach',{at,late:.12});
  }
  // Use the normal bounded cache, opening gain and exploration voice. No
  // decode continuation can start either track outside the picture tick.
  const intro='canyon-intro',alternate=cat.tracks[CANYON]?.alternate??'canyon-main';
  const canyonBed=()=>cat.tracks[CANYON]&&!failed.has(CANYON)?CANYON:alternate;
  let passage=null,returning=null;
  function warmCanyon(){
    for(const id of [intro,canyonBed()]){
      pins.add(id);
      if(!cache.has(id)&&!pending.has(id)&&!failed.has(id)&&cat.tracks[id])load(id);
    }
  }
  function canyonStop(keepBed=false){
    pins.delete(intro);pins.delete(CANYON);pins.delete(alternate);
    if(returning?.at>now())keepBed=false;
    for(const v of [passage,keepBed?null:returning]){
      if(!v)continue;
      v.amp.disconnect();
      for(const l of v.layers)l.node.stop();
      voices.delete(v);
      if(v===current)current=null;
    }
    passage=null;
    if(!keepBed)returning=null;
  }
  function canyonStep(t,origin){
    warmCanyon();
    const at=now(),offset=Math.max(0,at-origin);
    if(!passage&&cache.has(intro)&&offset<seconds(intro)){
      passage=start(intro,{at,offset,fade:t?.008:.001,out:opener,loop:false});
    }
    // Fade over beat one beneath the guitar and flute. Beat two lands at
    // full level on the picture exit. follow() keeps this same voice.
    const west=canyonBed(),beat=BAR[CANYON]/4;
    const blendAt=west===CANYON?seconds(intro)-beat:27.45;
    if(!current&&t+.1>=blendAt&&cache.has(west)){
      const due=origin+blendAt,late=Math.max(0,at-due);
      current=returning=start(west,{at:Math.max(at,due),offset:late,fade:west===CANYON?Math.max(.015,beat-late):.8});
      current.kind='explore';desired=west;
    }
  }
  let stopped=0;
  function stop(fade=.02){
    minecartStop(fade);
    canyonStop();
    queue=queue.filter(id=>!wardenTrack(id));
    leavingUntil=0;
    stopped++;for(const v of [...voices])end(v,fade);
    current=cue=accent=opening=handoff=null;blockUntil=0;fresh=false;desired=null;burst=-99;ducked=0;duck(1,.01);
  }

  // ---- opening: approach loop, picture-locked cue, then its battle continuation on the next downbeat
  // `position` runs on the entry clock: the walk, and so the cue, is due when it reaches WALK. Start the loop so
  // the cue's first beat falls on beat 4 of a bar, where its pickup is written. Same tempo, so it simply carries on.
  const WALK=7.29+.0427-2.12;
  function approach(position=0){
    if(opening?.id==='opening-approach')return true;
    if(!cache.has('opening-approach')){warmOpening();return false}
    leave(current,1.6);
    const L=seconds('opening-approach'),lead=Math.max(0,WALK-position);
    opening=start('opening-approach',{offset:(((L*15/16-lead)%L)+L)%L,fade:.9,out:opener});return true;
  }
  function warmOpening(){for(const id of OPENING_SET)pins.add(id);prewarm([])}
  function openingCue(elapsed){
    pins.add('opening-battle');
    if(!cache.has('opening')){load('opening');return}
    prewarm([]);
    if(elapsed>=seconds('opening')-.02)return;
    if(opening?.id==='opening'){
      const at=now(),left=seconds('opening')-position(opening);
      if(Math.abs(position(opening)-elapsed)<.12){
        // Book the battle on the audio clock, for the exact sample the cue ends on.
        if(!handoff&&left<.3&&cache.has('opening-battle')){
          handoff=[start('opening-battle',{at:at+left,fade:.002,gain:TRIM['opening-battle']})];
          if(cache.has('opening-tail'))handoff.push(start('opening-tail',{at:Math.max(at,at+left-.006),fade:.001,out:opener,loop:false}));
        }
        return;
      }
      unbook();end(opening,.03);
    }else if(opening)leave(opening,.35);
    if(current)end(current,.06);
    opening=start('opening',{offset:elapsed,fade:elapsed<.05?.004:.03,out:opener,loop:false});
  }
  function unbook(){for(const v of handoff??[])end(v,.01);handoff=null}
  function openingEnd(fade=.05){unbook();if(opening)end(opening,fade);opening=null}
  function battle(){
    const t=now(),booked=handoff?.[0];
    if(booked){handoff=null;opening=null}else openingEnd(.012);
    for(const id of [...OPENING_SET,'opening-battle'])pins.delete(id);
    blockUntil=0;places.clear();router.reset(); // the plaza is the area from the first frame, not the entry yard
    if(booked||cache.has('opening-battle')){
      if(current)end(current,.02);
      current=booked??start('opening-battle',{at:t,fade:.03,gain:TRIM['opening-battle']});current.kind='combat';
    }else load('opening-battle');
  }

  let last=null;
  return {
    // Keep the live bed looping without ticking the route or rotating themes.
    // A checkpoint retry or Music toggle underground can leave no bed to lift.
    lift(){
      if(!current||current.out){
        const track=last?.region==='hub'&&last.kind==='explore'?last.track:'hub-main';
        follow({kind:'explore',track});
      }
    },
    // Every game frame outside the opening. Returns true while the earlier Canyon bed owns the music.
    frame(d,p,info,dt){
      if(ctx.state!=='running')return false;
      returning=null;
      // Keep the park router's holds intact while the mine has the score.
      // The station has no cue. Missing cues retain its original routing.
      if(mine?.owns||d?.active&&d.mine?.station&&MINE_TRACKS.every(mineAvailable)){
        if(d?.mine?.station){end(current,.15);desired=null}
        return false;
      }
      const want=router.step(readScene(d,p,info,router.boss),dt);
      if(current?.id===ESCAPE&&want?.track!==ESCAPE){end(current,.08);desired=null}
      if(!want){
        if(incoming){checkWarden(null,now());desired=current?.id}
        if(queue.length)queue=queue.filter(id=>!wardenTrack(id));
        return false;
      }
      last=want;
      if(want.rideOut)rideOut(want.rideOut);
      if(want.victory)fire('victory');
      if(want.freezeEnd){
        // The freeze cue is the end of this particular fight. Let its
        // final dramatic chord ring alone, then allow a short quiet breath.
        const remaining=cue?.id==='freeze'?Math.max(0,cue.length-position(cue)):0;
        if(current)end(current,.35);
        blockUntil=Math.max(blockUntil,now()+remaining+.8);fresh=true;
      }
      if(want.kind==='legacy'){
        desired=null;leave(current,1.6);
        return now()>=blockUntil;
      }
      follow(want);
      if(ready(desired??'')||!pending.size)prewarm(want.warm);
      else if(queue.length)queue=queue.filter(id=>!wardenTrack(id)||want.warm.includes(id));
      return false;
    },
    crawler(name){
      if(name==='enter'||name==='wake'||name==='slam-wind')load('freeze');
      if(name==='frozen'){router.finish('crawler');return}
      if(name==='breach'){breach();return}
      const id={oil:'crawler-oil',catch:'crawler-grab','wall-breach':'crawler-wall',water:'crawler-water',freeze:'freeze'}[name];
      if(id)fire(id,{late:id==='freeze'?.7:.12});
    },
    warmCrawler(){prewarm(['crawler','crawler-breach','crawler-oil','crawler-grab','crawler-wall','crawler-water'])},
    launch(){
      if(completing())return;
      lastLaunch=now();fire('summit-launch');
    },
    // The arrival waits for the launch cue's top note if the flight was short, and yields to the completion cue.
    arrival(){if(!completing())fire('canyon-arrival',{at:lastLaunch+2.4>now()?lastLaunch+2.4:0})},
    completion(){if(completing())return null;fire('completion',{late:1.2});load('departure-sting');return COMPLETION},
    departure(play=true){
      if(now()<leavingUntil)return;
      leavingUntil=now()+2;
      // A muted close or a cache miss must still retire the results on Continue.
      if(!play||!ready('departure-sting')){
        if(cue?.id==='completion')end(cue,.12);
        if(current)end(current,.2);
      }
      if(play)fire('departure-sting',{late:.3});
    },
    // Short dips so the Bruiser's hits read over its theme.
    duck(level,length){
      if(!STAGES.bruiser.includes(current?.id)||cue)return false;
      const g=ducker.gain,t=now();hold(g,t);g.setTargetAtTime(level,t,.015);g.setTargetAtTime(1,t+length,.135);
      return true;
    },
    // Private boss voices briefly clear a small pocket in the actual Warden
    // track only. Ordinary beds, Bruiser duck, cues and music settings stay as before.
    wardenDuck(level,length){
      if(!current?.id?.startsWith('summit-warden')||cue)return false;
      const g=ducker.gain,t=now();hold(g,t);g.setTargetAtTime(level,t,.025);g.setTargetAtTime(1,t+length,.12);
      return true;
    },
    wardenUnduck(){
      if(!current?.id?.startsWith('summit-warden')||cue)return;
      const g=ducker.gain,t=now();hold(g,t);g.setTargetAtTime(1,t,.035);
    },
    warmOpening,approach,openingCue,openingEnd,battle,stop,warmCanyon,canyonStep,canyonStop,minecart,minecartSync,minecartStop,
    reset(){stop(.18);router.reset();places.clear();pins.clear();last=null;lastLaunch=-99},
    get state(){return {desired,playing:current&&{id:current.id,at:position(current),level:current.level??1,water:current.water,rate:current.id===MINE_FINALE?current.layers.at(-1).node.playbackRate.value:current.rate??1,landed:current.landed,off:current.off},
      cue:cue?.id??null,accent:accent?.id??null,opening:opening&&{id:opening.id,at:position(opening)},
      canyon:passage&&{id:intro,at:position(passage),start:cache.get(intro)?.start},
      kind:mine?.owns?'mine':last?.kind,region:last?.region,boss:router.boss,blocked:Math.max(0,blockUntil-now()),
      sounding:[...voices].filter(v=>v.at<=now()+.001).map(v=>v.id+(v.out?'-':'')),cached:[...cache.keys()],bytes:[...cache.values()].reduce((n,e)=>n+size(e.b),0),failed:[...failed],voices:voices.size}},
    probe:id=>load(id).then(e=>e&&{start:e.start,length:seconds(id),rate:e.b.sampleRate,data:e.b})
  };
}
