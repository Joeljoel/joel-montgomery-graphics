// Opening approach and cutscene only, not the exploration/combat catalogue.
// Caller owns opening state, master buses, and the pause-aware clocks. One reel
// holds the original four-bar buildup, a two-bar hold cycle and the theme.
export const OPENING_SCORE_END = 30.21;
const SR=44100,EIGHTH=30/132,GRID=.06-.020; // splices sit 20 ms ahead of the beat
export const CUE={
  hit:323373/SR,          // bar 5 downbeat in the source render: the musical hit
  hold:242309/SR,         // bar 4, where a late player leaves the first pass
  loop:160362/SR,         // two bars, exact frames
  build:(13230-2205)/SR,theme:(524716-2205)/SR,cycle:(349801-2205)/SR, // from the marker
  end:(322900+2646)/SR,   // buildup plus its short mirrored tail; the hit isn't in it
  frames:1838896/SR
};
export function openingScore(ctx, bus, {
  url=new URL('./assets/cannonball-opening-v1.mp3?v=cannonball-opening-v1',import.meta.url),
  fetcher=globalThis.fetch?.bind(globalThis)
}={}) {
  const LEVEL=.86;
  let buffer,mark=0,loading=null,failed=false,active=false,now=0;
  let build=null,theme=null; // at most one of these owns the bus
  const voices=new Set();
  function prewarm(){
    if(!buffer&&!loading&&!failed&&fetcher){
      loading=fetcher(url).then(r=>{if(!r.ok)throw Error('Opening score unavailable');return r.arrayBuffer()})
        .then(data=>ctx.decodeAudioData(data)).then(b=>{
          // Decoders differ on MP3 padding. Find the reel's own (never played) marker.
          const x=b.getChannelData(0),far=Math.min(x.length,b.sampleRate*.25);
          let i=0;while(i<far&&Math.abs(x[i])<.3)i++;
          if(i>=far||Math.abs(b.duration-CUE.frames)>.12)throw Error('Opening score reel');
          mark=i/b.sampleRate-.00006;buffer=b;
        }).catch(()=>{failed=true}).finally(()=>{loading=null});
      // No asynchronous playback. Only owner reading the current playhead may start.
    }
    return loading;
  }
  function voice(at,offset,fade,rate=1,loop=false){
    const node=ctx.createBufferSource(),gain=ctx.createGain(),v={node,gain};
    node.buffer=buffer;node.playbackRate.value=rate;node.connect(gain);gain.connect(bus);
    gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(LEVEL,at+fade);
    if(loop){node.loop=true;node.loopStart=mark+CUE.cycle;node.loopEnd=mark+CUE.cycle+CUE.loop}
    node.onended=()=>{voices.delete(v);if(theme?.v===v)theme=null;node.disconnect();gain.disconnect()};
    node.start(at,mark+offset);voices.add(v);
    return v;
  }
  function quiet(v,at,fade){
    if(!v||!voices.has(v))return;
    const g=v.gain.gain;
    g.cancelScheduledValues(at);g.setValueAtTime(LEVEL,at);g.linearRampToValueAtTime(0,at+fade);
    v.node.stop(at+fade+.004);
  }
  function drop(v){
    if(!v)return;
    voices.delete(v);v.node.onended=null;
    try{v.node.disconnect();v.gain.disconnect();v.node.stop()}catch{}
  }
  function stop(fade=.024){
    const any=voices.size>0;build=theme=null;
    for(const v of [...voices]){
      if(ctx.state!=='running'||!(fade>0)){drop(v);continue}
      const g=v.gain.gain,t=ctx.currentTime;
      g.cancelScheduledValues(t);g.setTargetAtTime(0,t,fade/4);v.node.stop(t+fade);
    }
    return any;
  }
  function reset(fade=0){active=false;now=0;stop(fade)}

  // Buildup position v is source-render time. Past the hold point the two-bar
  // cycle is already scheduled on the audio clock, so a busy frame can't split it.
  function startBuild(v,open){
    const t=ctx.currentTime+.004,late=open&&v>=CUE.hold-.03;
    build={at:t,v,rate:1,node:null,hold:null,holdAt:Infinity};
    if(late){
      build.holdAt=t-(v-CUE.hold);
      build.hold=voice(t,CUE.cycle+(((v-CUE.hold)%CUE.loop)+CUE.loop)%CUE.loop,.03,1,true);return;
    }
    build.node=voice(t,CUE.build+v,.03);
    build.node.node.stop(t+CUE.end-v);
    if(!open)return;
    build.holdAt=t+CUE.hold-v;
    // Same recording on both sides of this join: a straight 8 ms cross-fade.
    build.hold=voice(build.holdAt-.008,CUE.cycle-.008,.008,1,true);
    const g=build.node.gain.gain;
    g.setValueAtTime(LEVEL,build.holdAt-.008);g.linearRampToValueAtTime(0,build.holdAt);
  }
  // The scripted walk has begun, so the sign is `lead` seconds away. Land the
  // original final bar on it: hop on an eighth note, then absorb the remainder.
  function aim(lead){
    const t=ctx.currentTime;
    if(!build){if(lead>.12)startBuild(Math.max(0,CUE.hit-lead),false);return}
    const b=build;
    if(b.at>t)return;
    const holding=t>=b.holdAt-.008,v=holding?CUE.hold+t-b.holdAt:b.v+(t-b.at)*b.rate;
    if(!holding){
      if(b.hold){ // Still in the first pass: call off the hold.
        drop(b.hold);b.hold=null;b.holdAt=Infinity;
        const g=b.node.gain.gain;g.cancelScheduledValues(t);g.setValueAtTime(LEVEL,t);
      }
      const left=CUE.hit-v,off=left/b.rate-lead;
      if(Math.abs(off)<=.03||lead<.12)return;
      if(Math.abs(left-lead)<=EIGHTH/2+.01){retime(b,t,v,left/lead);return}
    }
    if(lead<.45)return; // Too close for another edit. The sign itself still cuts to the hit.
    let wait=EIGHTH-(((v-GRID)%EIGHTH)+EIGHTH)%EIGHTH;if(!holding)wait/=b.rate;
    if(wait<.015)wait+=EIGHTH;
    const cut=t+wait,rest=lead-wait;
    const v0=GRID+EIGHTH*Math.round((CUE.hit-rest-GRID)/EIGHTH),rate=(CUE.hit-v0)/rest;
    quiet(holding?b.hold:b.node,cut-.008,.010);
    const node=voice(cut-.008,CUE.build+v0-.008*rate,.010,rate);
    node.node.stop(cut+(CUE.end-v0)/rate);
    build={at:cut,v:v0,rate,node,hold:null,holdAt:Infinity};
  }
  function retime(b,t,v,rate){
    b.at=t;b.v=v;b.rate=Math.max(.93,Math.min(1.07,rate));
    b.node.node.playbackRate.setValueAtTime(b.rate,t);
    b.node.node.stop(t+(CUE.end-v)/b.rate);
  }
  // Before the walk. `position` follows the game clock and only matters when
  // (re)starting after a late decode, pause or mute.
  function approach(position,play){
    prewarm();
    if(!play||ctx.state!=='running'){stop();return false}
    if(!buffer)return false;
    if(!build)startBuild(Math.max(0,position),true);
    return true;
  }
  // sign.at: picture time of the real crossing, or null. sign.lead: seconds until it.
  function step(elapsed,play,sign){
    if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=OPENING_SCORE_END){reset();return}
    if(active&&elapsed+0.13<now)stop(0);
    active=true; now=elapsed; prewarm();
    if(!play||ctx.state!=='running'){stop();return}
    if(!buffer||now>=30.17)return;
    if(sign?.at==null){aim(Math.max(0,sign?.lead??0));return}
    const t=ctx.currentTime,since=Math.max(0,now-sign.at);
    if(theme){
      if(Math.abs(theme.offset+Math.max(0,t-theme.at)-since)<.16){
        if(now>=29.86&&!theme.out){
          const g=theme.v.gain.gain;theme.out=true;
          g.cancelScheduledValues(t);g.setValueAtTime(LEVEL,t);g.linearRampToValueAtTime(0,t+OPENING_SCORE_END-now);
        }
        return;
      }
      stop();
    }
    // The crossing cuts straight to the downbeat; a late decode joins at picture time.
    const joined=!!build;
    stop(.012);
    theme={v:voice(t,CUE.theme+since,joined||since<.02?.0015:.03),at:t,offset:since,out:false};
  }
  return {prewarm,approach,step,reset,stop,get ready(){return !!buffer}};
}
