// Opening cutscene only, not the exploration/combat catalogue.
// Caller owns actual opening state, master buses, and the pause-aware elapsed clock.
export const OPENING_SCORE_END = 30.21;
export function openingScore(ctx, bus, {
  url=new URL('./assets/opening-score-v4.mp3?v=opening-score-v4',import.meta.url),
  fetcher=globalThis.fetch?.bind(globalThis)
}={}) {
  let buffer,loading=null,failed=false,live=null,active=false,now=0;
  function prewarm(){
    if(!buffer&&!loading&&!failed&&fetcher){
      loading=fetcher(url).then(r=>{if(!r.ok)throw Error('Opening score unavailable');return r.arrayBuffer()})
        .then(data=>ctx.decodeAudioData(data)).then(b=>{
          if(b.duration<OPENING_SCORE_END-.04||b.duration>OPENING_SCORE_END+.08)throw Error('Opening score length');
          buffer=b;
        }).catch(()=>{failed=true}).finally(()=>{loading=null});
      // No asynchronous playback. Only owner reading the current playhead may start.
    }
    return loading;
  }
  function stop(fade=.024){
    if(!live)return false;
    const {node,gain}=live;live=null;
    const t=ctx.currentTime;
    try{
      if(ctx.state==='running'&&fade>0){
        gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0,t,fade/4);
        node.stop(t+fade);
      }else{
        node.disconnect(); gain.disconnect(); node.stop();
      }
    }catch{}
    return true;
  }
  function reset(){active=false;now=0;stop(0)}
  function step(elapsed,play){
    if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=OPENING_SCORE_END){reset();return}
    if(active&&elapsed+0.13<now)stop(0);
    active=true; now=elapsed; prewarm();
    if(!play||ctx.state!=='running'){stop();return}
    if(live){
      const model=live.offset+Math.max(0,ctx.currentTime-live.at);
      if(Math.abs(model-now)<.16)return;
      stop();
    }
    // Never start a stale cue on late decode; pick up at picture time and skip
    // starting altogether during the final tiny handoff fade.
    if(!buffer||now>=30.17)return;
    const node=ctx.createBufferSource(), gain=ctx.createGain(), t=ctx.currentTime;
    node.buffer=buffer; node.connect(gain); gain.connect(bus);
    gain.gain.value=0; gain.gain.setTargetAtTime(.91,t,.019);
    live={node,gain,at:t,offset:now};
    node.onended=()=>{if(live?.node===node)live=null;node.disconnect();gain.disconnect()};
    node.start(t,now,Math.max(.006,Math.min(buffer.duration,OPENING_SCORE_END)-now));
  }
  return {prewarm,step,reset,stop};
}
