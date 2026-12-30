'use strict';
// Wave and seat order are part of the v2 entry save. Each tuple is a tier,
// signed bay and optional specialist. Within each bay the closest actors
// jump first, leaving a clear path for the longer jumps from above.
function tutorialArena(d,terrain,onClear){
  const home=terrain.arena,bowl=terrain.bowl,guards=[];
  const rows=[
    [[0,-11],[0,11]],
    [[0,-8,'spring'],[0,8],[0,12]],
    [[0,-12,'helmet'],[0,6],[0,-5],[0,9]],
    [[0,-9,'flyer'],[1,11],[1,-11],[1,5],[1,-6]],
    [[1,-8],[1,8],[1,-12,'armour'],[1,12],[1,9],[1,-9]],
    [[2,-11,'thrower'],[2,11],[0,13],[0,-13],[2,9],[2,-9]],
    [[2,8,'helmet'],[2,-8],[2,12],[2,-12,'helmet'],[2,6],[2,-6],[3,9]],
    [[3,-11,'flyer'],[3,11],[3,6],[3,-6],[3,8,'flyer'],[3,-8],[3,-9]]
  ];
  let wave=null,down=new Set(),entered=false,refill=false,pause=0;
  const waves=rows.map((seats,index)=>{
    const group=seats.map(([tier,bay,kind='basic'],slot)=>{
      const a=bay*bowl.pitch,r=bowl.rings[tier]+(kind==='armour'?1.08:.86);
      const [x,z]=bowl.world(bowl.x+r*Math.cos(a),bowl.z+r*Math.sin(a));
      const post={x:d.origin+x,z,h:bowl.tops[tier],w:1.7,d:1.7,tier,bay};
      // Use the real escort and projectile hooks in updateEnemies, spinHits
      // and bayRig. Never borrow the practice station or its revive timer.
      const gun=kind==='thrower'?globalThis.createThrower(home):null;
      const e=Object.assign(gun?gun.enemy:{},{home,kind,post,slot,tutorial:true,
        ambush:{tumble:kind==='basic'||kind==='spring'?1:0},range:1,phase:0,
        escort:fight});
      if(gun){
        e.escortGun=gun;gun.returns=true;
        gun.onPad=p=>inside(p)&&!group.some(q=>!q.dead&&q.entering);
      }
      guards.push(e);
      return e;
    });
    const entrance=seatEntrance(group);
    for(const e of group){
      e.entrance=entrance;
      e.onDefeat=()=>{
        if(wave!==index||!e.dead||!entrance.released||e.entering||e.cleared)return;
        e.cleared=true;down.add(e.slot);
        // No live bomb in the next lesson, even on a close-range finish.
        e.escortGun?.stop();
        if(down.size===group.length){
          wave++;down.clear();pause=.85;
          if(wave===rows.length){refill=true;onClear()}
        }
        d.parkSave.save();
      };
    }
    return {group,entrance};
  });
  d.sentries.push(...guards);

  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const inside=p=>home.contains(p.x,p.z)&&p.y>=home.h-.25;
  const floor=(x,z)=>Math.hypot(x-home.x,z-home.z)<14;
  // Prefer a radial jump. Reserve the actual destination through touchdown,
  // including other bots still in the air. Lock the telegraph at takeoff.
  function aim(e,p){
    const angle=Math.atan2(e.z-home.z,e.x-home.x);
    let best,score=-Infinity;
    for(const r of [5.2,8.8])for(let i=0;i<24;i++){
      const a=angle+i*Math.PI/12;
      const mark={x:home.x+r*Math.cos(a),y:home.h,z:home.z+r*Math.sin(a)};
      let gap=12;
      for(const q of e.entrance.guards){
        if(q===e||q.dead)continue;
        const at=q.landing||(!q.entering&&q);
        if(at)gap=Math.min(gap,distance(mark,at));
      }
      const room=Math.min(distance(mark,p)-1,gap);
      // Rank safe positions ahead of any fallback, then bias toward
      // alternating depths so adjacent launches fan out.
      const value=(room>=3.5?100:0)+Math.min(room,3.6)*10+Math.cos(a-angle)*3+
        ((e.kind==='thrower'||e.slot%2)?r:-r)*.16;
      if(value>score){score=value;best=mark}
    }
    return best;
  }

  function seatEntrance(group){
    const AIR=1.12;
    return {guards:group,released:false,nextRush:0,
      progress:e=>e.leap?.phase==='air'?Math.min(1,e.leap.t/AIR):0,
      launch(e,dt,env){
        const l=e.leap,post=e.post;
        // The patrol driver has just sampled its normal path. Keep this
        // same actor on the seat until the group is called.
        e.x=post.x;e.y=post.h;e.z=post.z;
        e.heading=Math.atan2(home.x-e.x,home.z-e.z);
        if(l.phase==='wait'){
          if(!this.released||(e.wait+=dt)<e.delay||!dt)return false;
          l.phase='crouch';l.t=0;
        }
        l.t+=dt;
        if(l.phase==='crouch'){
          if(l.t<.30)return false;
          e.landing=aim(e,env.player);e.shade=null;
          l.phase='air';l.t=0;globalThis.sound?.('jet');
        }
        const to=e.landing,u=l.phase==='land'?1:this.progress(e);
        e.x+=(to.x-e.x)*u;e.z+=(to.z-e.z)*u;
        e.y+=(home.h-e.y)*u+15*u*(1-u);
        e.heading=Math.atan2(to.x-post.x,to.z-post.z);
        if(l.phase==='air'){
          if(u<1)return false;
          l.phase='land';l.t=0;e.generation++;env.sound('land');
        }
        if(l.t<.30)return false;
        e.mark=to;e.leap=e.landing=null;e.entering=false;
        e.ready=env.time+.85; // same protection as the patrol driver
        return true;
      }
    };
  }

  const canDive=(_x,_z,x,z)=>floor(x,z);
  // Only two ground pursuers get a turn, with staggered starts. The rest
  // hold their flanks, vulnerable to a proactive spin. Keep shields for
  // the end of their group so a first stomp has a clean approach.
  function fight(e,dt,env){
    const p=env.player,team=e.entrance,air=e.kind==='flyer';
    if(air)hoverStarter(e,dt);
    if(env.time<e.ready)return;
    if(e.escortGun){
      e.escortGun.active=true;e.escortGun.update(e,dt,env);
      return;
    }
    const range=distance(e,p);
    if(!inside(p)){e.hunting=false;e.alert=0}
    else if(!e.hunting){
      let ground=0,rushing=0;
      for(const q of team.guards)if(!q.dead&&q.kind!=='flyer'&&!q.escortGun){
        ground++;if(q.hunting)rushing++;
      }
      const turn=env.time>=team.nextRush&&rushing<2&&(e.kind!=='armour'||ground===1);
      if(air||turn){
        e.hunting=true;e.alert=.42;
        if(!air)team.nextRush=env.time+.68;
      }
    }
    if(air&&flyStarter(e,dt,range,canDive,team.guards))return;
    const goal=e.hunting?p:e.mark,dist=distance(goal,e);
    e.heading=Math.atan2(p.x-e.x,p.z-e.z);
    e.alert=Math.max(0,e.alert-dt);
    if(e.alert||dist<.03)return;
    const speed=!e.hunting?2:air?4.6:wave<3?3.25:4.05;
    const step=Math.min(1,dt*speed/dist);
    let dx=(goal.x-e.x)*step,dz=(goal.z-e.z)*step;
    // Split around a teammate instead of stacking on one contact point.
    for(const q of team.guards){
      if(q===e||q.dead||q.entering||Math.abs(q.y-e.y)>1.2)continue;
      const gap=distance(q,e);
      if(gap>=1.65||gap<.001)continue;
      const push=(1.65-gap)*dt*10/gap;
      dx+=(e.x-q.x)*push;dz+=(e.z-q.z)*push;
    }
    if(floor(e.x+dx,e.z+dz)||Math.hypot(e.x+dx-home.x,e.z+dz-home.z)<distance(e,home)){
      e.x+=dx;e.z+=dz;e.travel+=Math.hypot(dx,dz);
    }
  }

  function reset(){
    pause=wave===0?.65:0;
    waves.forEach(({group,entrance},index)=>{
      entrance.released=false;entrance.nextRush=0;
      const interval=index===0?.95:index<3?.39:.26;
      let order=0;
      for(const e of group){
        e.escortGun?.stop();e.escortGun?.reset();
        const cleared=wave!=null&&(index<wave||index===wave&&down.has(e.slot));
        const dead=wave==null||cleared;
        Object.assign(e,{cleared,dead,entering:!dead,defeatedAt:-Infinity,safeUntil:0,
          launchX:0,launchZ:0,stun:0,laugh:0,brace:0,alert:0,hunting:false,travel:0,
          rest:.5,swoop:0,windup:false,landing:null,mark:null,wait:0,
          delay:dead?0:order++*interval,
          leap:dead?null:{phase:'wait',t:1,roll:0},shade:dead?null:e.post,
          x:e.post.x,y:e.post.h,z:e.post.z,heading:Math.atan2(home.x-e.post.x,home.z-e.post.z)});
      }
    });
  }
  // Complete waves are implicit. Only unique, in-range slots in the current
  // wave may be down. A cleared record is canonical and has no pending slots.
  function decode(s){
    // Legacy masks represent the opening pair, spring, spikes, shield.
    // Credit each finished lesson including its new supporting patrols.
    if(s.v===undefined&&[0,1,2,3,7,15,31].includes(s.mask)){
      const n=s.mask,credit={0:0,1:0,2:0,3:1,7:2,15:3,31:waves.length};
      return {wave:credit[n],
        down:n===1?[0]:n===2?[1]:[],entered:s.entered===true||n>0};
    }
    const {v,wave:i,down:slots,entered:reached}=s;
    if(v===2&&Number.isInteger(i)&&i>=0&&i<=waves.length&&typeof reached==='boolean'&&
       Array.isArray(slots)&&slots.length<(waves[i]?.group.length??1)&&
       slots.every(n=>Number.isInteger(n)&&n>=0&&n<waves[i].group.length)&&
       new Set(slots).size===slots.length&&(reached||!i&&!slots.length))return s;
    return {wave:0,down:[],entered:false};
  }
  reset();
  return {
    guards,reset,
    get present(){return wave!=null},
    get entered(){return entered},
    get active(){return wave!=null&&wave<waves.length},
    get clear(){return wave===waves.length},
    snapshot(){return wave==null?undefined:{v:2,wave,down:[...down],entered}},
    start(){this.restore({v:2,wave:0,down:[],entered:false})},
    restore(s){
      const state=s==null?null:decode(s);
      wave=state?.wave??null;down=new Set(state?.down);entered=!!state?.entered;
      refill=false;reset();terrain.gate.settle(this.clear);
    },
    tick(p,dt){
      if(!(dt>0))return false;
      terrain.gate.tick(p,dt);
      if(refill){
        refill=false;terrain.gate.start();
        d.message='Yard clear · Gate open';d.notice=2.4;
        return true;
      }
      if(!this.active)return false;
      const lesson=waves[wave];
      if(lesson.entrance.released||!inside(p))return false;
      if(!entered){entered=true;d.parkSave.save()}
      pause-=dt;
      if(pause>0)return false;
      lesson.entrance.released=true;
      return false;
    }
  };
}
