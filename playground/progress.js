'use strict';

// Save solved mechanisms and safe decks, never a live ride, camera or physics frame.
function parkProgress(d,stops,seen){
  const key='joelbot.splash.v1';
  const flags=['installed','connected','power','water','fuse','pressure','combined','opened','visitedCanyon','sluice','catwalk','skyValve','staffOpen','canopy','downhill','skyDone','ferryFlow','liftFlow','pierOpen','court'];
  const items=[...d.coins,...d.tokens];
  let abilityRun=null,current=stops[0],last='',elapsed=0,available=true;
  function snapshot(){
    return JSON.stringify({
      stop:current.id,flags:flags.filter(k=>d[k]),circuit:d.circuit,
      returned:d.wing.returned,seen:[...seen],taken:items.filter(c=>c.taken).map(c=>c.id)
    });
  }
  function save(){
    if(!available||abilityRun)return;
    const data=snapshot();
    if(data===last)return;
    try{localStorage.setItem(key,data);last=data}
    catch{available=false}
  }
  function load(raw){
    if(raw===undefined)try{raw=localStorage.getItem(key)}catch{available=false;return}
    if(!raw){last=snapshot();return}
    let state;
    try{state=JSON.parse(raw)}catch{return}
    const stop=stops.find(b=>b.id===state?.stop);
    if(!stop||![state.flags,state.seen,state.taken].every(Array.isArray)||
       !Number.isInteger(state.circuit)||state.circuit<0||state.circuit>3)return;
    const restored=Object.fromEntries(flags.map(k=>[k,state.flags.includes(k)]));
    // Older summit and Canyon saves predate the Skywalk checkpoints.
    if(restored.combined&&(stop.id==='summit'||restored.visitedCanyon))
      restored.canopy=restored.downhill=restored.skyDone=restored.ferryFlow=restored.liftFlow=true;
    if(restored.pierOpen&&!restored.liftFlow||restored.liftFlow&&!restored.ferryFlow||
       restored.ferryFlow&&!restored.skyDone||restored.canopy&&!restored.combined||restored.court&&!restored.combined||restored.downhill&&!restored.canopy||
       restored.skyDone&&!restored.downhill||restored.connected&&!restored.installed||restored.power&&!restored.connected||
       restored.staffOpen&&!restored.water||restored.water&&!restored.power||restored.fuse&&state.circuit!==3||
       restored.combined&&!(restored.pressure&&restored.fuse)||
       restored.opened&&!restored.visitedCanyon||!stop.enabled(restored))return;
    Object.assign(d,restored,{circuit:state.circuit});
    current=stop;
    d.wing.beached=state.seen.includes('spray');
    d.wing.returned=!!state.returned&&d.water;
    for(const name of ['splash','spray','canyon'])if(state.seen.includes(name))seen.add(name);
    for(const c of items)c.taken=state.taken.includes(c.id);
    d.count=items.filter(c=>c.taken).length;
    d.restoreMachinery();
    last=snapshot();
  }
  function mark(id){
    const stop=stops.find(s=>s.id===id);
    if(!stop||stop===current||!stop.enabled(d))return;
    current=stop;
    if(id==='spray')seen.add('spray');
    save();
  }
  function tick(p,dt){
    elapsed+=dt;
    if(!d.ride&&!d.launch&&!d.wing.ride&&p.vy===0){
      const stop=stops.find(b=>b.deck&&b.enabled(d)&&d.aboard(p,b.deck));
      if(stop)mark(stop.id);
    }
    // Batch incidental changes, including pickup streaks, instead of writing every tick.
    if(elapsed>=.5){elapsed=0;save()}
  }
  return {
    load,save,tick,mark,
    // The legacy demo has its own autosave, separate from Jump to.
    testAbility(){abilityRun??=snapshot()},
    resumeAbility(){
      if(!abilityRun)return;
      d.clear();load(abilityRun);abilityRun=null;
    },
    get label(){return current.name+(available?'':' · Session only')},
    respawn(p){Object.assign(p,current.spawn);d.across=current.id==='canyon'},
    restart(){
      current=stops[0];seen.clear();last='';save();
    }
  };
}
