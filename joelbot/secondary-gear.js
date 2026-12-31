'use strict';
// Holo Shield and Water Jetpack secondaries. Simulation only: game.js owns
// input, movement and damage, and the view follows these fields, never
// choosing hits. Neither gear is saved mid-use; only the equipped id is.
//
// Tuning lives in two plain tables so feel can be adjusted without touching
// logic. Reference values from game.js v1579 for context:
//   ordinary jump 6.7-8.4, double jump 8.6, gravity 21,
//   Pulse air release max 1.25+7.25 = 8.5, Pulse hover floor -.18 to -1.24.
const SECONDARY_SHIELD={
  charges:3,       // enemy hits absorbed before the shield breaks
  debounce:.6,     // the same source within this window is one attack
  cooldown:2.5,    // seconds broken before the shield recharges
  regenDelay:1.6,  // lowered, undamaged-for-this-long before refilling
  regenStep:2.4,   // then one charge per this many seconds
  raise:.13,       // visual open time
  lower:.2         // visual close time
};
const SECONDARY_JET={
  ground:10.6,     // standing launch, straight up (jump is 8.4)
  air:6.2,         // first-hold boost in mid-air, floor not override
  kick:10.8,       // release boost, always above Pulse's 8.5
  hold:1.6,        // thrust budget per activation, seconds
  fade:.32,        // the last part of the budget sputters out
  hover:1.05,      // target vy while hovering; gravity leaves ~level
  bob:.28,         // gentle pressure wobble on the hover target
  sag:-1.6,        // target vy at the end of the sputter
  grip:11          // how quickly thrust reaches the target (1/s)
};
const SECONDARY_INFO={
  shield:{name:'Holo Shield',touch:'Shield',action:'Shield (hold)',
    aria:'Hold to raise the Holo Shield. Three enemy hits break it until it recharges',
    pad:'Hold to raise the Holo Shield',
    map:'Hold to raise the Holo Shield. Three enemy hits break it until it recharges.'},
  jet:{name:'Water Jetpack',touch:'Jets',action:'Jetpack (hold/release)',
    aria:'Hold to launch or hover on water jets, release for a boost',
    pad:'Hold to hover, release to boost',
    map:'Hold to launch or hover on water jets. Release for a big boost, once per jump.'}
};
function secondarySmooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}

function createShieldGear(cue=()=>{}){
  const C=SECONDARY_SHIELD,recent=new Map();
  let regen=0;
  const g={
    kind:'shield',charges:C.charges,held:false,up:false,cooldown:0,cooldownMax:C.cooldown,
    // View fields. hitX/hitZ point from Joelbot toward the attacker.
    raise:0,flash:0,hitX:0,hitZ:1,hitAge:9,breakAge:-1,recharge:0,hits:0,
    get ready(){return this.cooldown<=0&&this.charges>0},
    get visible(){return this.raise>.001||this.breakAge>=0||this.cooldown>0||this.recharge>.001||this.flash>.001},
    press(){
      g.held=true;
      if(!g.ready){cue('shield','denied');return false}
      if(!g.up){g.up=true;regen=0;cue('shield','raise')}
      return true;
    },
    release(){
      g.held=false;
      if(g.up){g.up=false;cue('shield','lower')}
    },
    // Lower immediately. Charges and cooldown persist so a menu, cutscene
    // or switch can never refill a broken shield early.
    cancel(clear=false){
      g.held=false;g.up=false;
      if(clear){g.flash=0;g.hitAge=9}
    },
    // Return true when this attack is absorbed. Only call for enemy
    // sources; game.js does so after its own invulnerability checks.
    absorb(source,now,x,z,px,pz){
      if(source==null||!Number.isFinite(now))return false;
      for(const [k,t] of recent)if(!(now-t<C.debounce&&now>=t))recent.delete(k);
      // Repeated frames of one contact, including the one that broke it.
      if(recent.has(source))return true;
      if(!g.up||g.charges<=0)return false;
      recent.set(source,now);
      g.charges--;g.hits++;g.flash=1;g.hitAge=0;regen=0;
      const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);
      if(d>1e-4&&Number.isFinite(d)){g.hitX=dx/d;g.hitZ=dz/d}
      if(g.charges<=0){
        g.up=false;g.cooldown=C.cooldown;g.breakAge=0;
        cue('shield','break');
      }else cue('shield','absorb',g.charges);
      return true;
    },
    tick(dt){
      if(!(dt>0))return;
      const target=g.up?1:0;
      g.raise=target===1?Math.min(1,g.raise+dt/C.raise):Math.max(0,g.raise-dt/C.lower);
      g.flash=Math.max(0,g.flash-dt/.35);
      g.hitAge+=dt;
      g.recharge=Math.max(0,g.recharge-dt/.6);
      if(g.breakAge>=0){g.breakAge+=dt;if(g.breakAge>.75)g.breakAge=-1}
      if(g.cooldown>0){
        g.cooldown=Math.max(0,g.cooldown-dt);
        if(!g.cooldown){g.charges=C.charges;g.recharge=1;regen=0;cue('shield','ready')}
      }else if(!g.up&&g.charges<C.charges){
        regen+=dt;
        if(regen>=C.regenDelay+C.regenStep){g.charges++;regen=C.regenDelay;g.recharge=.6}
      }else regen=0;
    },
    reset(){
      recent.clear();regen=0;
      Object.assign(g,{charges:C.charges,held:false,up:false,cooldown:0,raise:0,flash:0,hitAge:9,breakAge:-1,recharge:0});
    }
  };
  return g;
}

function createJetGear(cue=()=>{}){
  const C=SECONDARY_JET;
  const g={
    kind:'jet',phase:'idle',t:0,used:false,
    // View fields.
    power:0,burst:0,burstKind:null,ground:-Infinity,age:0,
    get thrusting(){return this.phase==='thrust'},
    get visible(){return this.power>.004||this.burst>.004},
    // grounded: standing launch. spent: the shared air allowance (also
    // spent by Pulse) is gone. Returns the vertical speed to apply.
    press(grounded,spent=false){
      if(g.phase==='thrust')return null;
      if(g.used||spent){cue('jet','empty');return null}
      g.used=true;g.phase='thrust';g.t=0;g.burst=1;g.burstKind=grounded?'ground':'air';
      cue('jet',grounded?'launch':'start');
      return grounded?{launch:C.ground}:{boost:C.air};
    },
    // Thrust only pushes up toward the hover target, so a fresh launch
    // keeps its arc and a fall is caught with an eased, not snapped, pull.
    fly(p,dt){
      if(g.phase!=='thrust'||!(dt>0))return;
      g.t+=dt;
      if(g.t>=C.hold){g.phase='spent';cue('jet','empty');return}
      const fade=secondarySmooth((g.t-(C.hold-C.fade))/C.fade);
      const target=(C.hover+C.bob*Math.sin(g.t*8.6))*(1-fade)+C.sag*fade;
      if(p.vy<target)p.vy=target+(p.vy-target)*Math.exp(-C.grip*dt);
    },
    release(){
      if(g.phase!=='thrust')return null;
      g.phase='spent';g.burst=1;g.burstKind='kick';
      cue('jet','kick');
      return {kick:C.kick};
    },
    cancel(clear=false){
      if(g.phase==='thrust')g.phase='spent';
      if(clear){g.phase='idle';g.used=false;g.t=0}
    },
    land(){
      if(g.phase==='thrust')cue('jet','land');
      g.phase='idle';g.used=false;g.t=0;
    },
    tick(dt){
      if(!(dt>0))return;
      g.age+=dt;
      const target=g.phase==='thrust'?1-.55*secondarySmooth((g.t-(C.hold-C.fade))/C.fade):0;
      g.power=target>g.power?Math.min(target,g.power+dt/.06):Math.max(target,g.power-dt/.16);
      g.burst=Math.max(0,g.burst-dt/.38);
      if(!g.burst)g.burstKind=null;
    },
    reset(){Object.assign(g,{phase:'idle',t:0,used:false,power:0,burst:0,burstKind:null})}
  };
  return g;
}

function createSecondaryGear({cue}={}){
  const say=typeof cue==='function'?cue:()=>{};
  const shield=createShieldGear(say),jet=createJetGear(say);
  return {
    shield,jet,info:SECONDARY_INFO,
    of(id){return id==='shield'?shield:id==='jet'?jet:null},
    // Both keep their timers while unequipped, so switching away and back
    // cannot skip a cooldown.
    tick(dt){shield.tick(dt);jet.tick(dt)}
  };
}
if(typeof module!=='undefined')module.exports={createSecondaryGear,createShieldGear,createJetGear,SECONDARY_SHIELD,SECONDARY_JET,SECONDARY_INFO};
