// COMBAT-TEST 01 · little thrower bot. Classic script (global createThrower), logic only.
// Testing Playground only and opt-in (Jump to ▸ Playground · Thrower test). It adds one stationary enemy on its own
// test pad and a few cartoon star balls. It reuses the existing enemy object shape (kind/dead/stun/defeatedAt/...) so
// stomp, spin, slide and contact damage in game.js work on it unchanged, and it calls the game's damage() for hits.
// Nothing here touches the campaign, saves, progression or any other enemy.
globalThis.createThrower=function(pad){
  const WINDUP=.95,LOB=.28,RECOVER=1.7,FLIGHT=1.15,GRAV=17,REVIVE=3.2,SPLAT=.55;
  const HIT_R=1.0,AIR_R=.62,MIN=3,MAX=22,CAP=4;
  const enemy={kind:'thrower',home:pad,x:pad.x,y:pad.h,z:pad.z-pad.d/2+3.6,range:0,phase:0,path:0,travel:0,
    height:1.35,generation:0,heading:0,stun:0,brace:0,laugh:0,alert:0,dead:true,defeatedAt:-99,
    state:'idle',stateT:0,aimX:0,aimZ:0,released:false,station:true};
  const projectiles=[],blasts=[];let blastId=0;
  // Presentation record of a genuine detonation, at the ball's own position. Damage is decided by the caller.
  function detonate(b,env,ground){
    blasts.push({id:blastId++,at:env.time,x:b.x,y:ground?pad.h:b.y,z:b.z,floor:pad.h,ground});
    if(blasts.length>4)blasts.shift();
  }
  // Opt-in (st.returns): a well-timed Spin bats the ball back to its thrower. Everyone else keeps the harmless pop.
  function bat(b){
    const T=.62;
    Object.assign(b,{returned:true,age:0,vx:(enemy.x-b.x)/T,vz:(enemy.z-b.z)/T,vy:(enemy.y+.7-b.y+.5*GRAV*T*T)/T});
    globalThis.sound?.('shield');
  }
  const st={enemy,projectiles,blasts,pad,active:false,armed:false,returns:false,
    spawn:{x:pad.x,z:pad.z+pad.d/2-2.2},
    start(){this.active=true;this.reset()},
    stop(){this.active=false;enemy.dead=true;projectiles.length=blasts.length=0},
    reset(){
      projectiles.length=blasts.length=0;
      Object.assign(enemy,{x:pad.x,y:pad.h,z:pad.z-pad.d/2+3.6,dead:!this.active,stun:0,brace:0,laugh:0,alert:0,state:'idle',stateT:0,released:false,
        heading:0,generation:enemy.generation+1,defeatedAt:-99});
    },
    onPad(p){return Math.abs(p.x-pad.x)<pad.w/2+.4&&Math.abs(p.z-pad.z)<pad.d/2+.4},
    // Scoop position in world space (matches the view rig closely enough for a release point).
    scoop(){const s=Math.sin(enemy.heading),c=Math.cos(enemy.heading);return {x:enemy.x+s*.5+c*.5,y:enemy.y+1.95,z:enemy.z+c*.5-s*.5}},
    launch(tx,tz){
      const o=this.scoop(),T=FLIGHT;
      projectiles.push({x:o.x,y:o.y,z:o.z,vx:(tx-o.x)/T,vz:(tz-o.z)/T,vy:((pad.h+.26-o.y)+.5*GRAV*T*T)/T,
        age:0,state:'flight',splatT:0,tx,tz,popped:false,hit:false,spin:0});
    },
    // One frame for the enemy (called from updateEnemies in place of the patrol loop).
    update(e,dt,env){
      const p=env.player;
      if(!this.active){e.dead=true;return}
      e.stun=Math.max(0,e.stun-dt);e.brace=Math.max(0,e.brace-dt);e.laugh=Math.max(0,e.laugh-dt);
      if(e.dead){
        if(dt&&env.time-e.defeatedAt>REVIVE){
          Object.assign(e,{dead:false,stun:0,state:'idle',stateT:0,released:false,generation:e.generation+1,safeUntil:env.time+.8});
        }
        return;
      }
      if(!dt)return;
      const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz);
      const engaged=this.onPad(p)&&d>MIN&&d<MAX&&Math.abs(p.y-pad.h)<3.5;
      if(e.stun>0)return;
      e.stateT+=dt;
      if(e.state==='idle'){
        // Turn to face the player without a pursuit loop; wait until a valid target is on the pad.
        if(d<MAX*2){const want=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(want-e.heading),Math.cos(want-e.heading));e.heading+=delta*(1-Math.exp(-6*dt))}
        if(engaged&&e.stateT>.5){
          // Telegraph: the target spot is fixed now and shown on the floor, so a moving player can step out of it.
          e.state='aim';e.stateT=0;e.released=false;
          e.aimX=Math.max(pad.x-pad.w/2+.8,Math.min(pad.x+pad.w/2-.8,p.x));
          e.aimZ=Math.max(pad.z-pad.d/2+.8,Math.min(pad.z+pad.d/2-.8,p.z));
          e.heading=Math.atan2(e.aimX-e.x,e.aimZ-e.z);
          env.sound('rail');
        }
      }else if(e.state==='aim'){
        if(e.stateT>=WINDUP){e.state='lob';e.stateT=0;e.released=false}
      }else if(e.state==='lob'){
        if(!e.released&&e.stateT>=LOB*.45){
          e.released=true;
          if(projectiles.length<CAP)this.launch(e.aimX,e.aimZ);
          env.sound('jump');
        }
        if(e.stateT>=LOB){e.state='recover';e.stateT=0}
      }else if(e.state==='recover'){
        if(e.stateT>=RECOVER){e.state='idle';e.stateT=0}
      }
    },
    // Projectiles advance every frame, even if the enemy is defeated (a ball already in the air still lands).
    stepProjectiles(dt,env){
      const p=env.player;
      for(const b of projectiles){
        b.age+=dt;
        if(b.state==='flight'){
          b.vy-=GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*7;
          if(b.returned){
            const floor=b.y<=pad.h+.26&&b.vy<0;
            if(floor||b.age>.9||!enemy.dead&&Math.hypot(b.x-enemy.x,b.y-enemy.y-.7,b.z-enemy.z)<.6){
              if(floor)b.y=pad.h+.26;
              b.state='splat';b.splatT=0;detonate(b,env,floor);env.returned?.(b);env.sound('throwerBlast',b);
            }
            continue;
          }
          if(!b.hit&&env.health()&&Math.hypot(b.x-p.x,b.z-p.z)<AIR_R&&Math.abs(b.y-(p.y+.63))<AIR_R){
            b.hit=true;b.state='splat';b.splatT=0;detonate(b,env,false);env.damage(b.x,b.z);env.sound('throwerBlast',b);continue;
          }
          if(b.y<=pad.h+.26&&b.vy<0){
            b.y=pad.h+.26;b.state='splat';b.splatT=0;detonate(b,env,true);
            if(!b.popped&&env.health()&&Math.hypot(b.x-p.x,b.z-p.z)<HIT_R&&p.y<pad.h+1.1){b.hit=true;env.damage(b.x,b.z)}
            env.sound('throwerBlast',b);
          }
        }else b.splatT+=dt;
      }
      for(let i=projectiles.length-1;i>=0;i--)if(projectiles[i].state==='splat'&&projectiles[i].splatT>SPLAT)projectiles.splice(i,1);
    },
    // A spin knocks nearby balls out of the air, harmlessly (same reach as the spin's enemy check).
    spin(p){
      for(const b of projectiles){
        if(b.state==='flight'&&!b.returned&&Math.hypot(b.x-p.x,b.z-p.z)<1.93&&Math.abs(b.y-(p.y+.63))<1.4){
          if(this.returns&&!enemy.dead){bat(b);continue}
          b.popped=true;b.state='splat';b.splatT=0;globalThis.sound?.('pop')}
      }
    },
    // Times exposed for tests and the view.
    t:{WINDUP,LOB,RECOVER,FLIGHT,REVIVE,SPLAT,HIT_R}
  };
  return st;
};
