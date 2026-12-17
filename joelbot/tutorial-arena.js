'use strict';
// Keep the entry checkpoint separate from the hub encounter. Only real
// defeats count, never a transient launch, proximity or respawn timer.
function tutorialArena(d,terrain){
  const home=terrain.arena,guards=[],waves=[];
  let mask=null,entered=false,refill=false;
  const hints=['Spin or stomp the patrol','Bounce on its head · Spin to clear it',
    'Spikes · Spin from the side','Shield · Jump on its head'];
  // Leap from inside the west gate. Leave the east retry apron free.
  const mouth={x:home.x-home.w/2+1,y:home.h+.4,z:home.z};
  for(const row of [
    [['basic',4,-1.6,.18],['basic',1,1.6,1.85]],
    [['spring',0,0,.52]],
    [['helmet',-2,-.6,.52]],
    [['armour',-4,.5,.52]]
  ]){
    const group=row.map(([kind,dx,lane,delay])=>{
      const e={home,kind,dx,lane,delay,duration:1,range:1.55,phase:.94,
        bit:1<<guards.length,tutorial:true,get hunts(){return !this.entering}};
      guards.push(e);
      return e;
    });
    const entrance=patrolEntrance(mouth,group,()=>{});
    for(const e of group)e.onDefeat=()=>{
      if(mask==null||!e.dead||!entrance.released||e.entering||e.cleared)return;
      e.cleared=true;
      mask|=e.bit;
      if(mask===31)refill=true;
      d.parkSave.save();
    };
    waves.push(entrance);
  }
  d.sentries.push(...guards);
  function reset(){
    for(const e of guards)Object.assign(e,{stun:0,laugh:0,brace:0,alert:0,hunting:false,returning:false,
      x:mouth.x,y:mouth.y,z:mouth.z,heading:Math.PI/2,travel:0});
    for(const w of waves)w.restore({cleared:w.guards.map(e=>!!(mask&e.bit))});
  }
  reset();
  return {
    guards,reset,
    get mask(){return mask},
    get entered(){return entered},
    get active(){return mask!=null&&mask!==31},
    get clear(){return mask===31},
    get target(){return guards.find(e=>!e.dead)||home},
    restore(bits,reached){
      // Either basic can go first, then each subsequent wave is sequential.
      mask=[0,1,2,3,7,15,31].includes(bits)?bits:null;
      entered=mask!=null&&(reached===true||mask>0);
      refill=false;reset();
    },
    tick(p,dt){
      if(!(dt>0))return false;
      if(refill){
        refill=false;
        d.message='Yard clear · Gate open';d.notice=2.4;
        return true;
      }
      if(!this.active)return false;
      const index=waves.findIndex(w=>w.guards.some(e=>!e.cleared));
      const wave=waves[index];
      // Finish an airborne entrance even if the player retreats onto the apron.
      if(wave.released){wave.tick(dt);return false}
      if(Math.abs(p.x-home.x)>=home.w/2||Math.abs(p.z-home.z)>=home.d/2||p.y<home.h-.25)return false;
      if(!entered){entered=true;d.parkSave.save()}
      if(wave.release()){
        d.message=hints[index];d.notice=3;
      }
      wave.tick(dt);
      return false;
    }
  };
}

