// Wide Warden finale-only lifecycle and gate cue cursor. No rendering, no saves.
// The actual cinematic owns chain/climax timings; this module never invents them.
export function createFinaleAudioState(){
  let owner=null,serial=null,tailRun=null,epoch=null,cursor=0;
  function reset(){owner=null;serial=null;tailRun=null;epoch=null;cursor=0}
  function clearTail(){serial=null;tailRun=null}
  // Arm only during a real active cinematic while audio is eligible. Transfer
  // once to that exact escape seat, never to a retry/ordinary slide. Pausing,
  // muting or hiding cuts the tail and disarms it; no replay on resume.
  function tail(w,eligible){
    if(owner!==w){reset();owner=w}
    if(!w||!eligible){clearTail();return false}
    const c=w.cinematic,r=w.d?.sliding;
    if(c?.active&&!c.handedOff){serial=c.serial;tailRun=null;return false}
    if(!c?.done||!c.handedOff||!c.exploded||!w.cleared||!r?.escape){clearTail();return false}
    if(serial!==c.serial){clearTail();return false}
    if(!tailRun){if(r.escape.age>0.25){clearTail();return false}tailRun=r}
    if(r!==tailRun||r.escape.age>=7.5){clearTail();return false}
    return true;
  }
  // Root consumes exact ring once, without draining or replaying stale events.
  // Only a live fresh event may sound; muted/loading/paused events are consumed.
  function gates(w,enabled,emit){
    if(owner!==w){reset();owner=w}
    const roof=w?.rooftop;if(!roof)return 0;
    const events=roof.events??[];
    if(epoch!==roof.epoch){epoch=roof.epoch;cursor=0}
    let played=0;
    for(const e of events){
      if(e.epoch!==epoch||e.id<=cursor)continue;cursor=e.id;
      if(!enabled||!Number.isFinite(w.clock)||w.clock-e.t>0.28||w.clock-e.t<-.01)continue;
      const same=events.filter(q=>q.epoch===e.epoch&&Math.abs(q.t-e.t)<1e-5);
      if(e.cue==='roof_gate_rattle'&&(e.beat==='final'||same.some(q=>q.cue==='roof_gate_tear'||q.cue==='roof_gate_exit')))continue;
      if(e.cue==='roof_gate_tear'&&e.beat==='west'||e.cue==='roof_gate_drop'&&e.beat==='exit')continue;
      let key=e.cue;
      if(['roof_gate_rattle','roof_gate_tear','roof_gate_drop'].includes(key))key+=e.id%2?'_01':'_02';
      if(!['roof_gate_drive','roof_gate_slam','roof_gate_exit','roof_gate_clear','roof_gate_rattle_01','roof_gate_rattle_02','roof_gate_tear_01','roof_gate_tear_02','roof_gate_drop_01','roof_gate_drop_02'].includes(key))continue;
      if(emit(key,e))played++;
    }
    return played;
  }
  return {tail,gates,clearTail,reset};
}
