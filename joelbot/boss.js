// Shared reflected-bomb encounter. Optional sites supply bank-relative patrol, aim and terrain.
globalThis.createBoss=function(pad,roster=[],site=null){
  const T={WINDUP:1.0,LOB:.35,FLIGHT:1.3,FUSE:2.0,RETURN:.85,HURT:1.7,RECOVER:1.2,IDLE:.9,BOOM:.55,BURST:.5,
    BLAST_R:2.5,SPIN_R:1.93,SLIDE_R:1.23,GRAV:17,HITS:3,BOMB_R:.5};
  const boss={x:pad.x,y:pad.h,z:pad.z-pad.d/2+4.6,r:2.7,height:4.6,heading:0,state:'idle',stateT:0,hits:0,invuln:0,
    variant:'timber',aimX:0,aimZ:0,released:false,lastHitAt:-99,pingAt:-99,flip:1,generation:0,defeatedAt:-99};
  const bombs=[];let nextId=1,pingCool=0;
  // Only enrolled while Jump to is on this pad. The normal patrol owns
  // locomotion, combat and death after the short trip down the ramp.
  const unit={home:pad,range:3,phase:1.83,lane:-1.2,generation:0,dead:true,defeatedAt:-99,
    entrance:{
      progress:()=>0, // walk out upright rather than tumbling like chute guards
      launch(e){
        const k=Math.min(1,e.elapsed/1.55),d=.75+4.28*k;
        const u=Math.max(0,(k-.74)/.26),w=u*u*(3-2*u);
        const a=boss.heading*(1-w)+(site?.yaw||0)*w;
        e.x=boss.x+Math.sin(a)*d;e.z=boss.z+Math.cos(a)*d;
        e.y=(site?site.bed(e.x,e.z):pad.h)+.55*Math.max(0,Math.min(1,(3.83-d)/1.93));
        e.travel=d-.75;e.heading=site?a*(1-w)+w*Math.PI/2:a+w*Math.PI/2;
        if(k===1){e.entering=false;return true}
      }
    }};
  function clearUnit(){Object.assign(unit,{dead:true,entering:false,defeatedAt:-99})}
  function deploy(){
    if(!unit.dead)return;
    Object.assign(unit,{elapsed:0,entering:true,dead:false,generation:unit.generation+1,
      stun:0,brace:0,laugh:0,launchX:0,launchZ:0,path:unit.phase});
    unit.entrance.launch(unit);
  }
  if(site)Object.assign(unit,{home:{...site.point(0,5.03),h:pad.h,w:4,d:3},range:1.6,lane:.624,phase:.976,floorAt:site.bed});
  const st={site,boss,unit,bombs,pad,t:T,active:false,armed:false,variant:'timber',
    spawn:{x:pad.x,z:pad.z+pad.d/2-2.6},
    start(variant){if(!roster.includes(unit))roster.push(unit);this.active=true;this.variant=boss.variant=variant||'timber';this.reset()},
    stop(){clearUnit();const i=roster.indexOf(unit);if(i>=0)roster.splice(i,1);this.active=false;bombs.length=0},
    reset(){clearUnit();boss.stage="normal";
      bombs.length=0;pingCool=0;
      Object.assign(boss,{x:pad.x,y:pad.h,z:pad.z-pad.d/2+4.6,state:'idle',stateT:0,hits:0,invuln:0,released:false,flip:1,
        lastHitAt:-99,pingAt:-99,defeatedAt:-99,generation:boss.generation+1,heading:site?.yaw||0});
    },
    onPad(p){if(site)return site.near(p);return Math.abs(p.x-pad.x)<pad.w/2+.4&&Math.abs(p.z-pad.z)<pad.d/2+.4},
    scoop(){const s=Math.sin(boss.heading),c=Math.cos(boss.heading),lx=-2.5,lz=.9;
      return {x:boss.x+c*lx+s*lz,y:boss.y+4.7,z:boss.z-s*lx+c*lz}},
    live(){return bombs.some(b=>b.state==='flight'||b.state==='ground'||b.state==='return')},
    launch(tx,tz){
      const o=this.scoop(),F=T.FLIGHT,ground=site?site.floor(tx,tz):pad.h,floor=ground+T.BOMB_R;
      bombs.push({ground,id:nextId++,x:o.x,y:o.y,z:o.z,vx:(tx-o.x)/F,vz:(tz-o.z)/F,vy:((floor-o.y)+.5*T.GRAV*F*F)/F,
        state:'flight',age:0,fuse:0,tx,tz,returned:false,counted:false,boomT:0,spin:0,hop:0});
    },
    hit(env){
      boss.hits++;boss.lastHitAt=env.time;boss.invuln=T.HURT;boss.stateT=0;
      if(boss.hits>=T.HITS){clearUnit();boss.stage='recoil';boss.state='dead';boss.defeatedAt=env.time;bombs.length=0;env.sound('pop')}
      else{boss.stage=boss.hits===1?'scuffed':'exposed';boss.state='hurt';env.sound('pop')}
    },
    // One frame. env: player, time, damage, sound, health, attacking() (spin active), sliding(), diving().
    update(dt,env){
      if(!this.active||!dt)return;
      const p=env.player;
      boss.invuln=Math.max(0,boss.invuln-dt);pingCool=Math.max(0,pingCool-dt);
      boss.stateT+=dt;
      if(unit.entering)unit.elapsed+=dt;
      // Solid body: push the player out of the boss's footprint (no damage either way).
      {
        const dx=p.x-boss.x,dz=p.z-boss.z,d=Math.hypot(dx,dz);
        if(d<boss.r+.35&&p.y<pad.h+boss.height){const k=(boss.r+.35)/Math.max(.001,d);p.x=boss.x+dx*k;p.z=boss.z+dz*k}
        // Direct attacks on the body only ping: no damage.
        if(env.attacking()&&d<boss.r+T.SPIN_R&&pingCool<=0){pingCool=.5;boss.pingAt=env.time;env.sound('rail')}
      }
      const dx=p.x-boss.x,dz=p.z-boss.z;
      if(boss.state!=='dead'&&boss.state!=='hurt'){
        const want=site&&!site.near(p)?site.yaw:Math.atan2(dx,dz),delta=Math.atan2(Math.sin(want-boss.heading),Math.cos(want-boss.heading));
        if(boss.state==='idle'||boss.state==='wait'||boss.state==='recover')boss.heading+=Math.max(-.6,Math.min(.6,delta))*(1-Math.exp(-3*dt));
      }
      switch(boss.state){
        case 'idle':
          if(boss.stateT>=T.IDLE&&this.onPad(p)&&Math.hypot(dx,dz)>4.5){
            boss.state='aim';boss.stateT=0;boss.released=false;
            // Land a few units to one side of the player (alternating), so they have to run to the bomb.
            const side=boss.flip;boss.flip=-boss.flip;
            boss.aimX=Math.max(pad.x-pad.w/2+1.2,Math.min(pad.x+pad.w/2-1.2,p.x+side*2.8));
            boss.aimZ=Math.max(pad.z-pad.d/2+boss.r+2.2,Math.min(pad.z+pad.d/2-1.2,p.z+(side>0?.4:-.4)));
            if(site){
              const {x,z}=site.aim(p,side);
              boss.aimX=x;boss.aimZ=z;boss.aimFloor=site.floor(x,z);
            }
            boss.heading=Math.atan2(boss.aimX-boss.x,boss.aimZ-boss.z);
            env.sound('rail');
          }
          break;
        case 'aim':
          if(boss.stateT>=T.WINDUP){boss.state='lob';boss.stateT=0}
          break;
        case 'lob':
          if(!boss.released&&boss.stateT>=T.LOB*.5){boss.released=true;this.launch(boss.aimX,boss.aimZ);env.sound('jump')}
          if(boss.stateT>=T.LOB){deploy();boss.state='wait';boss.stateT=0}
          break;
        case 'wait':
          if(!this.live()&&boss.stateT>.2){boss.state='recover';boss.stateT=0}
          break;
        case 'recover':
          if(boss.stateT>=T.RECOVER){boss.state='idle';boss.stateT=0}
          break;
        case 'hurt':
          if(boss.stateT>=T.HURT){boss.state='idle';boss.stateT=0}
          break;
        case 'dead':
          if(boss.stateT>=2.4&&boss.stateT-dt<2.4)env.sound('pop');
          boss.stage=boss.stateT<.4?'recoil':boss.stateT<2.4?'disabled':boss.stateT<3?'explosion':'wreck';
          break;
      }
      // Bombs.
      for(const b of bombs){
        b.age+=dt;
        if(b.state==='flight'){
          b.vy-=T.GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*6;
          if(b.y<=b.ground+T.BOMB_R&&b.vy<0){b.y=b.ground+T.BOMB_R;b.state='ground';b.fuse=0;b.hop=0;env.sound('pop')}
        }else if(b.state==='ground'){
          b.fuse+=dt;b.hop+=dt;
          // Any intended attack in the grounded window sends it back to the boss.
          const ddx=p.x-b.x,ddz=p.z-b.z,dist=Math.hypot(ddx,ddz);
          const spun=env.attacking()&&dist<T.SPIN_R&&Math.abs(p.y+.63-b.y)<1.25;
          const slid=env.sliding()&&dist<T.SLIDE_R&&Math.abs(p.y-b.ground)<.6;
          const dived=env.diving()&&dist<1.5&&p.y<b.ground+1.4;
          const stomped=p.vy<0&&dist<.9&&p.y>b.y&&p.y<b.y+.9;
          if(spun||slid||dived||stomped){
            const R=T.RETURN,tx=boss.x,ty=boss.y+2.6,tz=boss.z;
            b.state='return';b.returned=true;b.age=0;b.fuse=0;
            b.vx=(tx-b.x)/R;b.vz=(tz-b.z)/R;b.vy=((ty-b.y)+.5*T.GRAV*R*R)/R;
            env.sound('spin');
          }else if(b.fuse>=T.FUSE){
            b.state='boom';b.boomT=0;
            if(env.health()&&Math.hypot(p.x-b.x,p.z-b.z)<T.BLAST_R&&p.y<b.ground+1.4)env.damage(b.x,b.z);
            env.sound('pop');
          }
        }else if(b.state==='return'){
          b.vy-=T.GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*12;
          if(b.age>=T.RETURN){
            // A returned bomb counts once; it is absorbed (no count) while the boss is invulnerable or already down.
            if(!b.counted&&boss.state!=='dead'&&boss.invuln<=0){b.counted=true;this.hit(env);b.state='burst'}
            else{b.counted=true;b.state='burst';b.absorbed=true}
            b.boomT=0;
          }
        }else{b.boomT+=dt}
      }
      for(let i=bombs.length-1;i>=0;i--){
        const b=bombs[i];
        if((b.state==='boom'&&b.boomT>T.BOOM)||(b.state==='burst'&&b.boomT>T.BURST))bombs.splice(i,1);
      }
    }
  };
  return st;
};
