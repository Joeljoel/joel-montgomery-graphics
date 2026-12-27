export {createFinaleAudioState} from './warden-finale-audio-state.js?v=0.1290.0-dev';
export {createFinaleAudioTimeline} from './warden-finale-audio-timeline.js?v=0.1299.0-dev';
// Private Summit Warden effects bank. Loaded only when the existing opt-in
// fight's player enters the ridge. All Warden takes are the approved Opus
// recorded/CC0 Foley pack; four provisional "water" takes remain staged only.
// Reuse shipped game water takes at those events instead. No new context,
// global audio asset request, soundtrack clock or ordinary park event mapping.
const V='warden-opus-1240';
const layer=(id,gain,rate=1,delay=0)=>({id,gain,rate,delay});
const HIT=layer('claw_slam_01',.42,.94);
export const WARDEN_MIX={
  damage_01:{voice:true,duck:.70,layers:[layer('warden_damage_01',1.10),HIT]},
  damage_02:{voice:true,duck:.70,layers:[layer('warden_damage_02',.98),HIT]},
  damage_03:{voice:true,duck:.70,layers:[layer('warden_damage_03',.92),HIT]},
  damage_04:{voice:true,duck:.68,layers:[layer('warden_damage_04',.88),HIT,layer('warden_shutdown',.80,1,1.50)]},
  effort_01:{voice:true,layers:[layer('warden_effort_01',.76)]},
  effort_02:{voice:true,layers:[layer('warden_effort_02',.81)]},
  vulnerable:{voice:true,layers:[layer('warden_vulnerable',.75)]},
  sweep_01:{group:'sweep',layers:[layer('warden_sweep_01',.66)]},
  sweep_02:{group:'sweep',layers:[layer('warden_sweep_02',.66)]},
  sweep_03:{group:'sweep',layers:[layer('warden_sweep_03',.73)]},
  rotor:{group:'cannonSweep',layers:[layer('warden_sweep_01',.63,2.30/2.80)]},
  arm_crash:{layers:[layer('warden_arm_crash',.81)]},
  cannon_jet:{layers:[layer('water_dash_surface_01',.68,1.12)]},
  column:{layers:[layer('water_dash_surface_02',.61,.94),layer('water_rev2_slide_turn_02',1.14,.85,.13)]},
  downpour:{layers:[layer('water_rev2_plunge_02',1.20,.88),layer('land-body-heavy-1',.48,.89)]},
  grenade_burst:{layers:[layer('water_rev2_landing_01',1.25,1.02),layer('water_rev2_plunge_02',.70,1.15,.015)]},
  water_release:{layers:[layer('water_cap_break_02',.83),layer('water_rev2_slide_turn_02',.72,.90)]},
  water_hit:{layers:[layer('water_rev2_landing_01',1.03,1.03)]},
  grenade_toss:{layers:[layer('warden_grenade_toss',.69)]},
  grenade_land:{layers:[layer('warden_grenade_land',.78)]},
  grenade_reflect:{layers:[layer('warden_grenade_reflect',.78)]},
  panel_fry:{layers:[layer('warden_panel_fry',.85)]},
  cannon_flood:{layers:[layer('warden_cannon_flood',.73)]},
  supply_break:{layers:[layer('warden_supply_break',.76)]},
  overload:{layers:[layer('warden_overload',.78)]}
};
// New wide-only original Opus recorded foley. Actual cinematic emits keys on its own event clock.
// Uniform finale reduction gives the validated mix room for the existing score.
export const WARDEN_WIDE_MIX={...WARDEN_MIX,...{
  "finale_chip_eject": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_chip_eject",
        "gain": 0.474,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_chip_land": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_chip_land",
        "gain": 0.4898,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_overload_rattle": {
    "group": "finaleOverload",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_overload_rattle",
        "gain": 0.3318,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_overload_strain": {
    "group": "finaleOverload",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_overload_strain",
        "gain": 0.3792,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_rupture": {
    "group": "finaleChain",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_blast",
        "gain": 0.5529999999999999,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_pressure": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_pressure_rupture",
        "gain": 0.2844,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_roof_punch": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_roof_punch",
        "gain": 0.31600000000000006,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_chain_1": {
    "group": "finaleChain",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_chain_01",
        "gain": 0.5529999999999999,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_vault": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_vault_plant",
        "gain": 0.4582,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_chain_2": {
    "group": "finaleChain",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_chain_02",
        "gain": 0.5529999999999999,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_chain_3": {
    "group": "finaleChain",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_chain_03",
        "gain": 0.5688,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_draw": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_final_draw",
        "gain": 0.474,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_climax": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_blast_final",
        "gain": 0.79,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_roof_blowoff": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_roof_blowoff",
        "gain": 0.4898,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_roof_peel": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_roof_peel",
        "gain": 0.31600000000000006,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_afterwash": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_afterwash",
        "gain": 0.41080000000000005,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_shards": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_roof_shards",
        "gain": 0.3318,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_part_land_01": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_part_land_01",
        "gain": 0.3476,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_part_land_02": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_part_land_02",
        "gain": 0.31600000000000006,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_part_land_03": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "warden_part_land_03",
        "gain": 0.2844,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "finale_water_leak": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "water_cap_break_02",
        "gain": 0.36340000000000006,
        "rate": 0.95,
        "delay": 0
      }
    ]
  },
  "finale_plume_water_cap_break_02": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "water_cap_break_02",
        "gain": 0.5214000000000001,
        "rate": 0.82,
        "delay": 0
      }
    ]
  },
  "finale_plume_water_rev2_plunge_02": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "water_rev2_plunge_02",
        "gain": 0.7505,
        "rate": 0.8,
        "delay": 0
      }
    ]
  },
  "finale_plume_water_rev2_slide_turn_02": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "water_rev2_slide_turn_02",
        "gain": 0.5846,
        "rate": 0.8,
        "delay": 0
      }
    ]
  },
  "finale_plume_fall": {
    "group": "finaleFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "water_rev2_landing_01",
        "gain": 0.5688,
        "rate": 0.85,
        "delay": 0
      }
    ]
  },
  "roof_gate_drive": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_drive",
        "gain": 0.395,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_slam": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_slam",
        "gain": 0.5529999999999999,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_rattle_01": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_rattle_01",
        "gain": 0.237,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_rattle_02": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_rattle_02",
        "gain": 0.237,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_tear_01": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_tear_01",
        "gain": 0.36340000000000006,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_tear_02": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_tear_02",
        "gain": 0.36340000000000006,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_drop_01": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_drop_01",
        "gain": 0.3792,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_drop_02": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_drop_02",
        "gain": 0.3792,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_exit": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_exit",
        "gain": 0.3318,
        "rate": 1,
        "delay": 0
      }
    ]
  },
  "roof_gate_clear": {
    "group": "roofGateFx",
    "stack": true,
    "finale": true,
    "layers": [
      {
        "id": "roof_gate_clear",
        "gain": 0.2844,
        "rate": 1,
        "delay": 0
      }
    ]
  }
}};
for(const [key,id,gain] of [["damage_01","warden_body_01",0.44],["damage_02","warden_body_02",0.46],["damage_03","warden_body_03",0.48],["damage_04","warden_body_04",0.5]]){const e=WARDEN_MIX[key];WARDEN_WIDE_MIX[key]={...e,layers:[e.layers[0],layer(id,gain),...e.layers.slice(2)]}};
// The two small relief ports reuse the loaded chain takes, well below
// the main rupture. They finish before the first roof blast.
Object.assign(WARDEN_WIDE_MIX,{
  finale_port_left:{group:'finaleFx',stack:true,finale:true,layers:[layer('warden_chain_01',.13,1.32)]},
  finale_port_right:{group:'finaleFx',stack:true,finale:true,layers:[layer('warden_chain_02',.15,1.29)]},
  escape_debris_land:{group:'escapeDebris',stack:true,layers:[layer('debris_slide_heavy',.50)]},
  escape_debris_land_flyover:{group:'escapeDebris',stack:true,layers:[layer('debris_slide_heavy',.50,.94)]},
  escape_debris_contact:{group:'escapeDebris',stack:true,layers:[layer('debris_slide_light',.34,1.10)]}
});
const wideKeys=Object.keys(WARDEN_WIDE_MIX).filter(k=>!Object.hasOwn(WARDEN_MIX,k));
const priority=[
  'damage_01','damage_02','damage_03','damage_04','cannon_jet','water_release','cannon_flood','rotor',
  'sweep_01','sweep_02','sweep_03','arm_crash','effort_01','effort_02','vulnerable','grenade_land','grenade_toss','grenade_reflect','grenade_burst','panel_fry','column','downpour','supply_break','overload','water_hit'
];
export function createWardenSfx(ctx,bus,{duck=()=>{},unduck=()=>{},wide=false}={}){
  const mix=wide?WARDEN_WIDE_MIX:WARDEN_MIX;
  const order=[...new Set((wide?[...priority,...wideKeys]:priority).flatMap(k=>mix[k].layers.map(q=>q.id)))];
  const cache=new Map(),pending=new Map(),failed=new Set(),playing=new Set();
  let active=false,when=-1e9,voice=null,hitCount=0;
  const events=[]; // bounded audit of real source starts/cuts; exposed only in private layout
  const note=(k,id,data={})=>{events.push({t:+ctx.currentTime.toFixed(4),k,id,...data});if(events.length>320)events.shift()};
  const hp=ctx.createBiquadFilter(),presence=ctx.createBiquadFilter(),bright=ctx.createBiquadFilter();
  hp.type='highpass';hp.frequency.value=115;hp.Q.value=.707;
  presence.type='peaking';presence.frequency.value=1380;presence.Q.value=.84;presence.gain.value=3.3;
  bright.type='peaking';bright.frequency.value=2500;bright.Q.value=.9;bright.gain.value=2.0;
  hp.connect(presence);presence.connect(bright);bright.connect(bus);
  function load(id){
    if(cache.has(id)||pending.has(id)||failed.has(id)||pending.size>=3)return;
    const q=fetch(new URL('./audio-lab/sfx/'+id+'.wav'+(wide&&(id.startsWith('warden_')||id.startsWith('roof_gate_'))?'?v=warden-finale-opus-1288':id.startsWith('warden_')?'?v='+V:''),import.meta.url)).then(r=>{
      if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer();
    }).then(a=>ctx.decodeAudioData(a)).then(b=>{
      if(b.numberOfChannels!==1||!b.length)throw new Error('invalid mono clip');
      cache.set(id,b);
    }).catch(e=>{failed.add(id);note('failed',id,{message:String(e)})}).finally(()=>pending.delete(id));
    pending.set(id,q);
  }
  function warm(){
    if(!active||ctx.state!=='running'||ctx.currentTime-when<.075)return;
    when=ctx.currentTime;
    for(const id of order){if(pending.size>=3)break;load(id)}
  }
  function finish(v){
    playing.delete(v);if(voice===v)voice=null;
    v.node.onended=null;try{v.node.disconnect();v.amp.disconnect()}catch{}
  }
  function cut(v,fade=.025){
    if(!playing.has(v)||(v.cut&&fade>0))return;
    const t=ctx.currentTime;v.cut=true;
    try{
      if(v.at<=t&&fade>0){v.amp.gain.cancelScheduledValues(t);v.amp.gain.setTargetAtTime(0,t,fade/5)}
      v.node.stop(t+(v.at>t?0:fade));
    }catch{}
    note('cut',v.id,{group:v.group});
    // A suspended context cannot complete onended until resume; detach now
    // on hard cancellation so no scheduled shutdown survives reset/pause.
    if(fade===0||v.at>t)finish(v);
  }
  function cutGroup(group,fade=.025){
    for(const v of [...playing])if(v.group===group)cut(v,fade);
  }
  function stop(reset=false){
    if(active||playing.size)note('stop','warden',{reset});
    active=false;when=-1e9;
    for(const v of [...playing])cut(v,0);
    voice=null;if(reset)hitCount=0;
    unduck();
  }
  function scope(value,hits=0){
    if(!value){if(active||playing.size)stop(false);return}
    if(!active){active=true;hitCount=hits;note('route','warden',{hits})}
    warm();
  }
  function play(name,opt={}){
    const e=mix[name];if(!e||!active||ctx.state!=='running')return false;
    const q=name.startsWith('damage_')?Number(name.slice(-2)):0;
    if(q){if(q<=hitCount)return true;hitCount=q}
    if(e.group&&!e.stack)cutGroup(e.group);
    if(e.voice&&voice){
      // The real hit takes priority over a breath; a subsequent effort must
      // not cut off a damage cry or the scheduled shutdown.
      if(!q&&voice.priority)return true;
      cut(voice);
    }
    const firstReady=cache.has(e.layers[0].id);
    if(!firstReady){warm();note('cold',name);return false}
    let count=0;
    for(const a of e.layers){
      const b=cache.get(a.id);if(!b)continue;
      // Reserve space for damage/voice and maximum three simultaneous
      // short spray pulses plus a physical hit. No queued late cues.
      if(playing.size>=(e.finale?14:9)&&!q)break;
      const voc=e.voice&&a.id!=='claw_slam_01'&&!a.id.startsWith('warden_body_');
      const at=ctx.currentTime+a.delay,amp=ctx.createGain(),node=ctx.createBufferSource();
      node.buffer=b;node.playbackRate.value=a.rate;node.connect(amp);amp.connect(voc?hp:bus);
      let length=b.duration/a.rate;
      if(Number.isFinite(opt.duration)&&e.group)length=Math.min(length,Math.max(.05,opt.duration));
      amp.gain.setValueAtTime(a.gain,at);
      if(e.group&&length<b.duration/a.rate-.005){
        const end=at+length; amp.gain.setValueAtTime(a.gain,Math.max(at,end-.085));
        amp.gain.linearRampToValueAtTime(0,end);
      }
      const v={node,amp,id:a.id,at,group:e.group??(voc?'voice':'effects'),priority:!!q,cut:false};
      playing.add(v);if(voc&&!a.delay)voice=v;
      node.onended=()=>finish(v);
      try{node.start(at);if(length<b.duration/a.rate-.005)node.stop(at+length)}catch{finish(v);continue}
      count++;note('play',a.id,{event:name,at:+at.toFixed(4),gain:a.gain,rate:a.rate,group:v.group,duration:+length.toFixed(4)});
    }
    if(q&&count)duck(e.duck,e.layers[0].id==='warden_damage_04'?1.5:cache.get(e.layers[0].id).duration);
    return count>0;
  }
  return {scope,stop,cutGroup,play,warm,get state(){return {active,hitCount,ready:[...cache.keys()],pending:[...pending.keys()],failed:[...failed],playing:[...playing].map(v=>({id:v.id,group:v.group,at:v.at})),events:events.slice()}}};
}

