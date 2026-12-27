// Observe the actual cinematic clock and authored event ledger. No audio is
// played by this module; root supplies an isolated bank and fallback bridge.
// The worker's demo timings are deliberately absent. Bound per-part accents.
export function createFinaleAudioTimeline(){
  let owner=null,serial=null,sent=new Set(),lastPart=-Infinity,partAt={};
  function reset(){owner=null;serial=null;sent=new Set();lastPart=-Infinity;partAt={}}
  function tick(w,enabled,emit,cut){
    const c=w?.cinematic,st=w?.finaleStaging,b=c?.burstAt;
    if(owner!==w||serial!==c?.serial){reset();owner=w;serial=c?.serial}
    if(!c||!st||!b||!(c.active||c.handedOff))return 0;
    const now=c.burstClock??c.t;if(!Number.isFinite(now))return 0;
    let count=0;const items=[];
    const add=(id,at,key,opt={})=>{if(Number.isFinite(at))items.push({id,at,key,...opt})};
    add('chip-eject',st.eject,'finale_chip_eject',{fallback:'plug'});
    add('chip-land',st.chipLand,'finale_chip_land',{fallback:'iceTap'});
    // Existing approved overload voice/cue remains triggered by the original
    // cinematic; these extra physical effects are separate layers.
    add('alarm-rattle',st.alarm,'finale_overload_rattle');
    add('strain',b.blastAt-1.12,'finale_overload_strain');
    add('vault',c.vaultAt,'finale_vault');
    if(b.chain3<=b.climax-.8)add('draw',b.climax-.8,'finale_draw');
    add('chain-cut',b.climax-.25,null,{cut:['finaleChain',.2]});
    for(const ev of c.burstEvents??[]){
      if(ev.serial!==c.serial)continue;
      const at=ev.at;
      switch(ev.id){
        case 'leftPop':add(ev.id,at,'finale_port_left');break;
        case 'rightPop':add(ev.id,at,'finale_port_right');break;
        case 'blastAt':
          add('cut-overload',at,null,{cut:['finaleOverload',.025]});
          add('initial',at,'finale_rupture',{fallback:'scrubBlast'});
          add('pressure',at+.12,'finale_pressure');
          add('leak',at+.13,'finale_water_leak');break;
        case 'roofPunch':add('first-punch',at,'finale_roof_punch');break;
        case 'chain1':case 'chain2':case 'chain3':add(ev.id,at,'finale_chain_'+ev.id.slice(-1));break;
        case 'climax':
          add('climax',at,'finale_climax',{fallback:'scrubBlast'});
          add('blowoff',at+.17,'finale_roof_blowoff');add('peel',at+.75,'finale_roof_peel');add('afterwash',at+.6,'finale_afterwash');add('shards',at+1.1,'finale_shards');
          add('plume-cap',at+.12,'finale_plume_water_cap_break_02');add('plume-deep',at+.2,'finale_plume_water_rev2_plunge_02');add('plume-turn',at+.62,'finale_plume_water_rev2_slide_turn_02');add('plume-fall',at+1.7,'finale_plume_fall');break;
        case 'partLand':{
          const size=ev.size==='heavy'?'heavy':ev.size==='medium'?'medium':'small',k=size==='heavy'?'01':size==='medium'?'02':'03';
          add('part/'+ev.piece,at,'finale_part_land_'+k,{size});break;}
      }
    }
    items.sort((a,b)=>a.at-b.at);
    for(const a of items){
      if(a.at>now||sent.has(a.id))continue;sent.add(a.id);
      if(!enabled||now-a.at>.28)continue;
      if(a.cut){cut(...a.cut);continue}
      if(a.size){if(a.at-lastPart<.10||a.at-(partAt[a.size]??-Infinity)<.23)continue;lastPart=a.at;partAt[a.size]=a.at}
      if(emit(a.key,a.fallback))count++;
    }
    return count;
  }
  return {tick,reset};
}
