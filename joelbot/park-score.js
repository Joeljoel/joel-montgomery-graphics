// Player for the approved Splash Heights soundtrack. Shares the caller's AudioContext and bus.
// Resolves to null when soundtrack/catalog.txt is absent, and audio.js keeps its earlier score.
import {readScene,createRouter,WATER} from './park-routes.js?v=soundtrack-1';
const SONG=.54,OPENING=.62;          // masters sit near -14.6 LUFS; this matches the earlier in-game music level
const BUDGET=112e6;                  // decoded bytes kept: about three and a half full themes
const BAR={tutorial:20/9,'tutorial-combat':12/7,'hub-main':20/11,'hub-open-lanes':20/11,'hub-combat':60/37,
  bruiser:15/7,palm:2,'palm-combat':30/19,filter:60/29,'filter-combat':40/23,crawler:10/7,pond:30/13,'pond-combat':5/3,
  canopy:1.875,'canopy-water':1.875,'canopy-combat':1.5,timber:40/21,stone:1.875,tidal:1.6,summit:12/7,'summit-combat':8/7,
  'shared-a':16/9,'shared-b':16/11,'food-court':2.5,fernlight:60/42.6667};
// block: seconds before calm music may return under the ring-out. duck: bed level beneath the cue.
const CUES={
  'crawler-grab':{gain:.7},'crawler-wall':{gain:.7},'crawler-water':{gain:.7},
  freeze:{gain:1,duck:.18},victory:{gain:1,solo:.15,block:7.5},
  'summit-launch':{gain:1,solo:.25,block:3.6},'canyon-arrival':{gain:1,solo:.2,block:2.1},
  completion:{gain:1,solo:.2,block:17.2}
};
export const COMPLETION={seconds:19,title:.01,stamp:2.51,count:[3.34,10.01],celebrate:11.68,finalChord:15.01};
const OUTRO={'palm-ride':[66.98,4.7]}; // Splashdown, up to its full-band stop
const OPENING_SET=['opening-approach','opening','opening-tail'];

export async function parkScore(ctx,bus,{base=new URL('./soundtrack/',import.meta.url),fetcher=(...a)=>fetch(...a)}={}){
  const reply=await fetcher(new URL('catalog.txt?v=soundtrack-1',base)).catch(()=>null);
  if(!reply?.ok)return null;
  const cat=await reply.json(),RATE=cat.rate,PAD=cat.pad/RATE,router=createRouter();
  const now=()=>ctx.currentTime,seconds=id=>cat.tracks[id].frames/RATE;
  const master=ctx.createGain(),ducker=ctx.createGain(),stings=ctx.createGain(),opener=ctx.createGain();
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
    const job=fetcher(new URL(id+'.mp3?v=soundtrack-1',base)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
      .then(a=>ctx.decodeAudioData(a)).then(b=>{
        // Most decoders trim the encoder delay. One that doesn't is late by a fixed 1105 frames; the
        // circular lead-in keeps the loop itself seamless either way.
        const extra=b.duration*RATE-(cat.tracks[id].frames+2*cat.pad);
        if(extra<-4||extra>4600)throw Error('length '+extra);
        const e={b,start:PAD+(extra>4?1105/RATE:0)};
        cache.set(id,e);evict();return e;
      }).catch(e=>{failed.add(id);console.warn('Soundtrack unavailable',id,e.message);return null}).finally(()=>pending.delete(id));
    pending.set(id,job);return job;
  }
  // Prewarm one at a time, newest request first in line; anything needed now bypasses the queue.
  function prewarm(ids){
    // Opening files stay first in line. An evicted guess is not fetched again for a while.
    queue=[...new Set([...pins,...ids.filter(Boolean)])].flatMap(id=>id==='canopy-water'?WATER:[id])
      .filter(id=>!cache.has(id)&&!failed.has(id)&&!pending.has(id)&&(pins.has(id)||!(now()-asked.get(id)<45)));
    if(draining||!queue.length)return;
    draining=true;
    (async()=>{while(queue.length){const id=queue.shift();asked.set(id,now());await load(id)}draining=false})();
  }

  // ---- voices
  const voices=new Set();
  let current=null,cue=null,accent=null,blockUntil=0,ducked=1;
  let desired=null,opening=null,lastLaunch=-99;
  const places=new Map();
  const ids=id=>id==='canopy-water'?WATER:[id];
  function hold(g,t){
    if(typeof g.cancelAndHoldAtTime==='function'){g.cancelAndHoldAtTime(t);return}
    const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);
  }
  function start(id,{at=now(),offset=0,fade=.03,out=ducker,loop=true,gain=1,mix=null}={}){
    const amp=ctx.createGain(),v={id,at,offset,length:seconds(ids(id)[0]),amp,layers:[],loop,out:false};
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(gain,at+Math.max(.001,fade));amp.connect(out);
    for(const [i,name] of ids(id).entries()){
      const e=take(name),node=ctx.createBufferSource(),g=ctx.createGain();
      node.buffer=e.b;node.connect(g);g.connect(amp);g.gain.value=mix==null||mix===i?1:0;
      if(loop){node.loop=true;node.loopStart=e.start;node.loopEnd=e.start+v.length}
      if(loop)node.start(at,e.start+offset);else node.start(at,e.start+offset,Math.max(.01,v.length-offset));
      v.layers.push({id:name,node,g});
    }
    v.layers[0].node.onended=()=>{
      voices.delete(v);amp.disconnect();for(const l of v.layers){l.node.disconnect();l.g.disconnect()}
      if(cue===v){cue=null;duck(1,.3)}
      if(accent===v)accent=null;
      if(opening===v)opening=null;
      if(current===v)current=null;
    };
    voices.add(v);return v;
  }
  const position=v=>{const t=Math.max(0,now()-v.at)+v.offset;return v.loop?t%v.length:t};
  function end(v,fade=.3,at=now()){
    if(!v||v.out)return;
    v.out=true;if(current===v){places.set(v.id,{pos:position(v),at:now()});current=null}
    const g=v.amp.gain;
    if(at<=now()+.002)hold(g,now());
    g.setTargetAtTime(0,at,Math.max(.002,fade/4));
    for(const l of v.layers)try{l.node.stop(at+fade*1.6+.01)}catch{}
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
  // A single missing file falls back inside the approved set rather than to silence.
  const spare=(id,kind)=>!ids(id).some(x=>failed.has(x))?id:
    (kind==='explore'?['hub-open-lanes','hub-main']:['shared-a','shared-b','hub-combat']).find(x=>!failed.has(x))??null;
  function follow(want){
    const t=now(),id=want.track&&spare(want.track,want.kind);
    desired=id;
    if(!id)return;
    if(current?.id===id&&!current.out){
      if(id==='canopy-water')water(current,want.water);
      const level=want.level??1;
      if((current.level??1)!==level){current.level=level;hold(current.amp.gain,t);current.amp.gain.setTargetAtTime(level,t,.25)}
      // Long stays move on at the exact loop end once the alternate is decoded.
      if(want.next&&!want.victory){
        const passes=id==='canopy-water'?2:1,left=current.length*passes-(t-current.at+current.offset);
        if(left<14)prewarm([want.next,...want.warm]);
        const turn=current.length-position(current);
        if(left<.4&&turn<.4&&ready(want.next)){
          const at=t+turn,old=current,next=start(want.next,{at,fade:.012,mix:want.next==='canopy-water'?want.water:null});
          if(want.next==='canopy-water')next.water=want.water;
          end(old,.05,at);current=next;router.rotated(want.region);
        }
      }
      return;
    }
    const calm=want.kind==='explore';
    if(calm&&t<blockUntil){if(!ready(id))prewarm([id]);return}
    if(!ready(id)){for(const x of ids(id))load(x);return}
    let at=t+.004,fade=calm?1.1:want.kind==='ride'?.14:.22;
    if(calm&&current){
      // Leave on the outgoing track's bar line.
      const bar=BAR[current.id];
      if(bar){const wait=bar-position(current)%bar;if(wait>.09)return;at=t+wait}
    }
    const was=places.get(id),resume=calm&&was&&t-was.at<60?was.pos:0;
    const old=current;
    if(old)end(old,fade,at);
    current=start(id,{at,offset:resume,fade:old||resume||t<blockUntil+2?fade:.02,mix:id==='canopy-water'?want.water:null});
    current.kind=want.kind;if(id==='canopy-water')current.water=want.water;
    if(!calm){blockUntil=0;if(cue&&CUES[cue.id]?.solo&&cue.id!=='completion')end(cue,.25)}
  }
  function rideOut(id){
    const o=OUTRO[id];
    if(!o||current?.id!==id||!ready(id))return;
    const old=current;
    current=start(id,{offset:o[0],fade:.1});end(old,.12);
    blockUntil=now()+o[1];
  }

  // ---- one-shots
  const completing=()=>cue?.id==='completion';
  function fire(id,{at=0,late=.7}={}){
    const c=CUES[id],asked=now();
    const go=e=>{
      const behind=now()-asked;
      if(!e||behind>late||ctx.state!=='running'||stopped!==run)return;
      const t=Math.max(now(),at),v=start(id,{at:t,offset:at>now()?0:behind,fade:.001,out:stings,loop:false,gain:c.gain});
      if(!c.solo&&!c.duck){if(accent)end(accent,.1);accent=v;return}
      if(cue)end(cue,.12,t);
      if(accent)end(accent,.1);
      cue=v;
      if(c.duck)duck(c.duck);
      if(c.solo){duck(1);if(current)end(current,c.solo,t);blockUntil=t+c.block}
    };
    const run=stopped;
    if(cache.has(id))go(take(id));else load(id).then(go);
    if(c.solo)blockUntil=Math.max(blockUntil,now()+1);
    return true;
  }
  let stopped=0;
  function stop(fade=.02){
    stopped++;for(const v of [...voices])end(v,fade);
    current=cue=accent=opening=null;blockUntil=0;desired=null;ducked=0;duck(1,.01);
  }

  // ---- opening: approach loop, picture-locked cue, tail into Dive Bomb Dash
  function approach(){
    if(opening?.id==='opening-approach')return true;
    if(!cache.has('opening-approach')){warmOpening();return false}
    if(current)end(current,.5);
    opening=start('opening-approach',{fade:.4,out:opener});return true;
  }
  function warmOpening(){for(const id of OPENING_SET)pins.add(id);prewarm([])}
  function openingCue(elapsed){
    pins.add('hub-combat');
    if(!cache.has('opening')){load('opening');return}
    prewarm([]);
    if(elapsed>=seconds('opening')-.02)return;
    if(opening?.id==='opening'){
      if(Math.abs(position(opening)-elapsed)<.12)return;
      end(opening,.03);
    }else if(opening)end(opening,.06);
    if(current)end(current,.06);
    opening=start('opening',{offset:elapsed,fade:elapsed<.05?.004:.03,out:opener,loop:false});
  }
  function openingEnd(fade=.05){if(opening)end(opening,fade);opening=null}
  function battle(){
    const t=now();openingEnd(.012);for(const id of [...OPENING_SET,'hub-combat'])pins.delete(id);
    if(cache.has('opening-tail'))start('opening-tail',{at:t,fade:.006,out:opener,loop:false});
    blockUntil=0;places.clear();router.reset(); // the plaza is the area from the first frame, not the entry yard
    if(cache.has('hub-combat')){if(current)end(current,.02);current=start('hub-combat',{at:t,fade:.002});current.kind='combat'}
    else load('hub-combat');
  }

  let last=null;
  return {
    // Every game frame outside the opening. Returns true while the earlier Canyon bed owns the music.
    frame(d,p,info,dt){
      if(ctx.state!=='running')return false;
      const want=router.step(readScene(d,p,info,router.boss),dt);
      if(!want)return false;
      last=want;
      if(want.rideOut)rideOut(want.rideOut);
      if(want.victory)fire('victory');
      if(want.kind==='legacy'){
        desired=null;if(current)end(current,.7);
        return now()>=blockUntil;
      }
      follow(want);
      if(ready(desired??'')||!pending.size)prewarm(want.warm);
      return false;
    },
    crawler(name){
      if(name==='enter'||name==='wake'||name==='slam-wind')for(const id of ['freeze','victory'])load(id);
      if(name==='frozen'){router.finish('crawler');return}
      const id={catch:'crawler-grab','wall-breach':'crawler-wall',water:'crawler-water',freeze:'freeze'}[name];
      if(id)fire(id,{late:id==='freeze'?.7:.12});
    },
    warmCrawler(){prewarm(['crawler','crawler-grab','crawler-wall','crawler-water'])},
    launch(){
      if(completing())return;
      lastLaunch=now();fire('summit-launch');
    },
    // The arrival waits for the launch cue's top note if the flight was short, and yields to the completion cue.
    arrival(){if(!completing())fire('canyon-arrival',{at:lastLaunch+2.4>now()?lastLaunch+2.4:0})},
    completion(){if(completing())return null;fire('completion',{late:1.2});return COMPLETION},
    // Short dips so the Bruiser's hits read over its theme.
    duck(level,length){
      if(current?.id!=='bruiser'||cue)return false;
      const g=ducker.gain,t=now();hold(g,t);g.setTargetAtTime(level,t,.015);g.setTargetAtTime(1,t+length,.135);
      return true;
    },
    warmOpening,approach,openingCue,openingEnd,battle,stop,
    reset(){stop(.18);router.reset();places.clear();pins.clear();last=null;lastLaunch=-99},
    get state(){return {desired,playing:current&&{id:current.id,at:position(current),level:current.level??1,water:current.water},
      cue:cue?.id??null,accent:accent?.id??null,opening:opening&&{id:opening.id,at:position(opening)},
      kind:last?.kind,region:last?.region,boss:router.boss,blocked:Math.max(0,blockUntil-now()),
      cached:[...cache.keys()],bytes:[...cache.values()].reduce((n,e)=>n+size(e.b),0),failed:[...failed],voices:voices.size}},
    probe:id=>load(id).then(e=>e&&{start:e.start,length:seconds(id),rate:e.b.sampleRate,data:e.b})
  };
}
