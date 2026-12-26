'use strict';
// Keep the entry checkpoint separate from the hub encounter. Only real
// defeats count, never a transient launch, proximity or respawn timer.
function tutorialArena(d,terrain){
  const home=terrain.arena,bowl=terrain.bowl,guards=[],waves=[];
  let mask=null,entered=false,refill=false,visitor=null;
  const hints=['Spin or stomp the patrol','Bounce on its head · Spin to clear it',
    'Spikes · Spin from the side','Shield · Jump on its head'];
  // Each guard waits on a different seat: opening index, then seat.
  const perch=(k,seat)=>{
    const a=k*bowl.pitch,r=bowl.rings[seat]+.92,h=bowl.tops[seat];
    const [x,z]=bowl.world(bowl.x+r*Math.cos(a),bowl.z+r*Math.sin(a));
    return {x:d.origin+x,z,h,w:1.7,d:1.7};
  };
  for(const row of [
    [['basic',1.6,4,.15,perch(-11,1),1],['basic',-1.6,1,1.55,perch(11,1),1]],
    [['spring',0,0,.3,perch(-9,2),1]],
    [['helmet',.6,-2,.3,perch(9,3),0]],
    [['armour',-.5,-4,.3,perch(-8,3),0]]
  ]){
    const group=row.map(([kind,dx,lane,delay,post,tumble])=>{
      const e={home,kind,dx,lane,delay,post,mark:[dx,lane],ambush:{tumble},range:1.55,phase:.94,
        bit:1<<guards.length,tutorial:true,get hunts(){return !this.entering}};
      guards.push(e);
      return e;
    });
    const entrance=seatEntrance(group);
    for(const e of group)e.onDefeat=()=>{
      if(mask==null||!e.dead||!entrance.released||e.entering||e.cleared)return;
      e.cleared=true;
      mask|=e.bit;
      if(mask===31)refill=true;
      d.parkSave.save();
    };
    waves.push(entrance);
  }
  // Wait in view, load the springs, then follow one arc to a marked landing.
  // The enemy update owns the clock, so a pause or a cutscene holds the jump.
  function seatEntrance(group){
    const CROUCH=.6,AIR=1.2,LAND=.26,RISE=12;
    let released=false;
    const turn=(from,to,u)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*u;
    // Never come down on Joelbot or on another patrol. Try the lesson's own
    // mark first, then the other clear marks around the middle of the floor.
    function aim(e,ox,oz){
      let best=null,room=-1;
      for(const [dx,lane] of [e.mark,[-4,-4],[4,4],[-4,4],[4,-4]]){
        const x=home.x+dx+ox,z=home.z+lane+oz;
        let gap=visitor?Math.hypot(visitor.x-x,visitor.z-z):9;
        for(const q of guards)if(q!==e&&!q.dead&&!q.entering)gap=Math.min(gap,Math.hypot(q.x-x,q.z-z)+1);
        if(gap>room){room=gap;best={dx,lane,x,z}}
        if(gap>=4)break;
      }
      e.dx=best.dx;e.lane=best.lane;
      e.landing={x:best.x,y:home.h,z:best.z};
    }
    const entrance={guards:group,
      get released(){return released},
      release(){if(released)return false;released=true;return true},
      restore(){
        released=false;
        for(const e of group){
          e.cleared=mask!=null&&!!(mask&e.bit);
          e.dead=mask==null||e.cleared;
          e.defeatedAt=-Infinity;e.safeUntil=0;e.launchX=e.launchZ=0;
          [e.dx,e.lane]=e.mark;
          e.entering=!e.dead;e.landing=null;e.wait=0;
          e.leap=e.dead?null:{phase:'wait',t:1,roll:0};
          e.shade=e.dead?null:e.post;
          e.x=e.post.x;e.y=e.post.h;e.z=e.post.z;
          e.heading=Math.atan2(home.x-e.x,home.z-e.z);
        }
      },
      progress:e=>e.leap?.phase==='air'?Math.min(1,e.leap.t/AIR):0,
      // On entry x, z and heading are the first step of the normal patrol.
      launch(e,dt,env){
        const l=e.leap,ox=e.x-home.x-e.dx,oz=e.z-home.z-e.lane,patrol=e.heading,post=e.post;
        l.t+=dt;
        if(l.phase==='wait'&&released&&(e.wait+=dt)>=e.delay){aim(e,ox,oz);l.phase='crouch';l.t=0}
        else if(l.phase==='crouch'&&l.t>=CROUCH){
          aim(e,ox,oz);l.phase='air';l.t=0;e.shade=null;
          globalThis.sound?.('jet');
        }else if(l.phase==='air'&&l.t>=AIR){l.phase='land';l.t=0;env?.sound?.('land')}
        const to=e.landing,u=l.phase==='land'?1:this.progress(e);
        if(to){
          e.x=post.x+(to.x-post.x)*u;e.z=post.z+(to.z-post.z)*u;
          e.y=post.h+(home.h-post.h)*u+RISE*u*(1-u);
          e.heading=Math.atan2(to.x-post.x,to.z-post.z);
        }else{
          e.x=post.x;e.y=post.h;e.z=post.z;
          e.heading=Math.atan2(home.x-e.x,home.z-e.z);
        }
        if(l.phase!=='land')return false;
        e.heading=turn(e.heading,patrol,Math.min(1,l.t/LAND));
        if(l.t<LAND)return false;
        e.leap=e.landing=null;e.entering=false;e.generation=(e.generation||0)+1;
        return true;
      }
    };
    for(const e of group)e.entrance=entrance;
    return entrance;
  }
  d.sentries.push(...guards);
  function reset(){
    visitor=null;
    for(const e of guards)Object.assign(e,{stun:0,laugh:0,brace:0,alert:0,hunting:false,returning:false,travel:0});
    for(const w of waves)w.restore();
  }
  reset();
  return {
    guards,reset,
    get mask(){return mask},
    get entered(){return entered},
    get active(){return mask!=null&&mask!==31},
    get clear(){return mask===31},
    // A guard still sitting in the stands is not an objective yet.
    get target(){return guards.find(e=>!e.dead&&e.leap?.phase!=='wait')||home},
    restore(bits,reached){
      // Either basic can go first, then each subsequent wave is sequential.
      mask=[0,1,2,3,7,15,31].includes(bits)?bits:null;
      entered=mask!=null&&(reached===true||mask>0);
      refill=false;reset();terrain.gate.settle(mask===31);
    },
    tick(p,dt){
      if(!(dt>0))return false;
      terrain.gate.tick(p,dt);
      visitor=p;
      if(refill){
        refill=false;terrain.gate.start();
        d.message='Yard clear · Gate open';d.notice=2.4;
        return true;
      }
      if(!this.active)return false;
      const index=waves.findIndex(w=>w.guards.some(e=>!e.cleared));
      const wave=waves[index];
      // A released wave finishes its entrance even if the player retreats onto the apron.
      if(wave.released)return false;
      if(!home.contains(p.x,p.z)||p.y<home.h-.25)return false;
      if(!entered){entered=true;d.parkSave.save()}
      if(wave.release()){
        d.message=hints[index];d.notice=3;
      }
      return false;
    }
  };
}

