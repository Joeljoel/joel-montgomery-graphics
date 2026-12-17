// COMBAT-TEST 03 · Filter Works chase prototype (logic only). Classic script, global createChase.
// Testing Playground only and opt-in (Jump to ▸ Playground · Filter Works chase test). A long straight corridor, a large
// lumbering claw-arm robot that drags itself after you in jerky claw-planted bursts, and an exit. There is NO boss health,
// kill, coolant, pipe or campaign state: you only run (hold S, toward the camera), jump the claw swing and reach the exit.
// Caught uses the game's normal damage(); at zero health the game's own respawn restarts this test.
globalThis.createChase=function(pad){
  const C={COUNT:3,PULL:.55,REST:.45,VPULL:9,VREST:.6,START_GAP:16,SWING_GAP:7.2,TELE:.5,SWING:.28,SWING_CD:2.8,
    ZONE0:3.6,ZONE_LEN:7.5,CATCH:3.7,STAGGER:1.4,EXIT:7,BODY_R:3.0,RUBBER:.06};
  const topZ=pad.z-pad.d/2,botZ=pad.z+pad.d/2;
  const boss={x:pad.x,y:pad.h,z:topZ+6,mode:'idle',gait:0,pulling:false,swingT:0,side:1,zone:null,staggerT:0,cd:1.5,
    caughtAt:-99,generation:0,r:C.BODY_R,height:3.8,planted:0};
  const banner=()=>{try{return globalThis.document?.querySelector('#chase-banner')}catch{return null}};
  const say=(t)=>{const el=banner();if(!el)return;if(!t){el.hidden=true;return}el.hidden=false;el.textContent=t};
  const st={boss,pad,t:C,active:false,state:'off',stateT:0,topZ,botZ,exitZ:botZ-C.EXIT,startZ:topZ+6+C.START_GAP,
    start(){this.active=true;this.reset()},
    stop(){this.active=false;this.state='off';say('')},
    reset(){
      Object.assign(boss,{x:pad.x,y:pad.h,z:topZ+6,mode:'idle',gait:0,pulling:false,swingT:0,zone:null,staggerT:0,cd:1.5,caughtAt:-99,
        generation:boss.generation+1,planted:0});
      this.state='countdown';this.stateT=0;this.msg='';
    },
    onPad(p){return Math.abs(p.x-pad.x)<pad.w/2+.4&&p.z>topZ-.4&&p.z<botZ+.4},
    gap(p){return p.z-boss.z},
    update(dt,env){
      if(!this.active||!dt)return;
      const p=env.player;this.stateT+=dt;
      if(this.state==='countdown'){
        say('GET READY '+Math.max(1,Math.ceil(C.COUNT-this.stateT))+' · it wakes up behind you · hold S to run toward the camera');
        boss.mode='idle';
        if(this.stateT>=C.COUNT){this.state='chasing';this.stateT=0;boss.mode='drag';env.sound('rail')}
        return;
      }
      if(this.state==='escaped'){say('ESCAPED! · press Reset to run it again');boss.mode='idle';boss.pulling=false;return}
      // Chasing.
      boss.cd=Math.max(0,boss.cd-dt);
      const gap=this.gap(p);
      if(p.z>this.exitZ&&gap>0){this.state='escaped';this.stateT=0;boss.mode='idle';say('ESCAPED! · press Reset to run it again');env.sound('heart');return}
      say(boss.mode==='tele'?'CLAW SWING! jump it or keep running':'RUN! hold S (toward the camera) · Shift sprints · jump the claw swing');
      // Gait: short claw-planted pulls separated by slow shuffles; the pace eases up if you pull far ahead.
      boss.gait+=dt;const cyc=C.PULL+C.REST,g=boss.gait%cyc;
      const wasPulling=boss.pulling;boss.pulling=g<C.PULL;
      if(boss.pulling&&!wasPulling){boss.planted++;env.sound('rail')}
      let v=boss.pulling?C.VPULL:C.VREST;
      v*=Math.max(.8,Math.min(2.0,1+(gap-14)*C.RUBBER));
      if(boss.mode==='tele'){v=1.3;boss.swingT+=dt;if(boss.swingT>=C.TELE){boss.mode='swing';boss.swingT=0;env.sound('spin')}}
      else if(boss.mode==='swing'){
        v=0;const before=boss.swingT;boss.swingT+=dt;
        // Impact at the middle of the sweep: hits anything low inside the marked zone.
        if(before<C.SWING*.5&&boss.swingT>=C.SWING*.5&&boss.zone){
          if(p.z>boss.zone.z0&&p.z<boss.zone.z1&&Math.abs(p.x-pad.x)<pad.w/2&&p.y<pad.h+1.15&&env.health()){env.damage(boss.x+boss.side*1.5,p.z-2.2);env.sound('hurt')}
          env.sound('pop');
        }
        if(boss.swingT>=C.SWING){boss.mode='drag';boss.zone=null;boss.cd=C.SWING_CD}
      }else if(boss.mode==='stagger'){v=0;boss.staggerT-=dt;if(boss.staggerT<=0)boss.mode='drag'}
      else if(boss.mode==='drag'&&boss.cd<=0&&gap<C.SWING_GAP&&gap>1&&this.onPad(p)){
        boss.mode='tele';boss.swingT=0;boss.side=p.x>=pad.x?1:-1;
        boss.zone={z0:boss.z+C.ZONE0,z1:boss.z+C.ZONE0+C.ZONE_LEN};
      }
      boss.z=Math.min(botZ-3,boss.z+v*dt);
      // Solid body (circle) so you cannot run through it; caught when it reaches you.
      const dx=p.x-boss.x,dz=p.z-boss.z,d=Math.hypot(dx,dz);
      if(d<boss.r+.35&&p.y<pad.h+boss.height){const k=(boss.r+.35)/Math.max(.001,d);p.x=boss.x+dx*k;p.z=boss.z+dz*k}
      if(gap>0&&gap<C.CATCH&&boss.mode!=='stagger'&&boss.mode!=='swing'&&p.y<pad.h+boss.height){
        boss.mode='stagger';boss.staggerT=C.STAGGER;boss.zone=null;boss.caughtAt=env.time;
        if(env.health())env.damage(boss.x,boss.z);
        p.vz=Math.max(p.vz,7);env.sound('hurt');
      }
    }
  };
  return st;
};
