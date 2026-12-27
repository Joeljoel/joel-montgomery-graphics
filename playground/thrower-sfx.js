// Presentation only. Observe committed bomb identity and boss damage; never drive their clocks.
export function throwerSound(ctx,bus,load,source,choose){
  const flying=new Map(),dmg=new Map(),flightID='thrower_boss_flight';
  const winding=new Map(),heardAim=new WeakSet(),contacts=new WeakMap();
  const uniqueEvents=new Set(['throwerBlast','throwerBossLand','throwerBossStrike','throwerBossFuse']);
  // Bomb and impact tickets, not global audio time. Landing and fuse on the same
  // bomb are separate events; another bomb never loses its initial clink.
  function contact(key,token){
    if(!uniqueEvents.has(key)||typeof token!=='object'||!token)return true;
    let keys=contacts.get(token);if(!keys){keys=new Set();contacts.set(token,keys)}
    if(keys.has(key))return false;keys.add(key);return true;
  }
  let enabled=false,listener=null;
  let warm=new Map();
  const warmIDs=['thrower_boss_loaded_windup_01','thrower_boss_loaded_windup_02',
    flightID,'thrower_boss_toss_01','thrower_boss_toss_02','thrower_boss_land_settled_01','thrower_boss_land_settled_02'];
  function primeNearby(){
    const t=ctx.currentTime,queue=warm;
    for(const id of warmIDs){
      let row=queue.get(id);
      if(!row){row={attempts:0,next:0,busy:false,ready:false};queue.set(id,row)}
      if(row.ready||row.busy||row.attempts>=4||t<row.next)continue;
      row.attempts++;row.busy=true;row.next=t+.21;
      load(id).then(b=>{row.busy=false;row.ready=!!b;});
    }
  }
  const distance=q=>listener?Math.hypot(q.x-listener.x,(q.y-listener.y)*.75,q.z-listener.z):Infinity;
  const gain=(d,near,far)=>Math.max(0,Math.min(1,(far-d)/(far-near)));
  function release(r,fade=.045){
    r.live=false;r.voice?.stop(fade);
  }
  function clear(){
    enabled=false;listener=null;warm=new Map();
    for(const r of flying.values())release(r,.018);
    for(const r of dmg.values()){
      r.live=false;
      for(const v of r.voices)v.stop(.018);
    }
    for(const r of winding.values())release(r,.025);
    flying.clear();dmg.clear();winding.clear();
  }
  function flight(st,b){
    const r={st,b,live:true,voice:null,pan:null};
    flying.set(b,r);
    load(flightID).then(buf=>{
      if(!buf||!enabled||!r.live||flying.get(b)!==r||!st.active||
         !st.bombs.includes(b)||!['flight','return'].includes(b.state)||ctx.state!=='running')return;
      if(typeof ctx.createStereoPanner==='function'){
        r.pan=ctx.createStereoPanner();r.pan.connect(bus);
      }
      const v=r.voice=source(buf,r.pan||bus,0,ctx.currentTime,true,b.age%buf.duration);
      if(r.pan)v.s.addEventListener('ended',()=>r.pan.disconnect(),{once:true});
      refresh(r,distance(b));
    });
    return r;
  }
  function refresh(r,d){
    if(!r.voice)return;
    const b=r.b,t=ctx.currentTime,p=listener;
    r.voice.g.setTargetAtTime(gain(d,2.4,25)*(b.state==='return'?.27:.39),t,.052);
    if(r.pan){
      const side=(b.x-p.x)*Math.cos(p.face||0)-(b.z-p.z)*Math.sin(p.face||0);
      r.pan.pan.setTargetAtTime(Math.max(-.84,Math.min(.84,side/15)),t,.07);
    }
    r.voice.s.playbackRate.setTargetAtTime(Math.min(1.5,.79+Math.hypot(b.vx,b.vz)/38+Math.abs(b.vy)/71+(b.state==='return'?.15:0)),t,.055);
  }
  function pulse(st,r,key,g){
    const id=choose(key);if(!id)return;
    const stamp=ctx.currentTime;
    load(id).then(buf=>{
      const b=st.boss;
      if(!buf||!enabled||!r.live||dmg.get(st)!==r||!st.active||b.generation!==r.gen||
         b.state==='dead'||b.hits<1||ctx.currentTime-stamp>.18||ctx.state!=='running')return;
      const f=gain(distance(b),4,23);if(f<=0)return;
      const v=source(buf,bus,f*g);
      r.voices.add(v);
      v.s.addEventListener('ended',()=>r.voices.delete(v),{once:true});
    });
  }
  function validAim(st,ticket){
    const b=st.boss;
    return st.active&&b.state==='aim'&&b.windupAudio===ticket&&distance(b)<25;
  }
  function windup(st){
    const b=st.boss,ticket=b.windupAudio;
    if(!ticket||heardAim.has(ticket))return;
    // Don't restart an already-spent windup after pause, re-entry or a late decode.
    if(b.stateT>.126)return;
    heardAim.add(ticket);
    const r={ticket,live:true,voice:null};
    winding.set(st,r);
    const id=choose('thrower_boss_loaded_windup'),stamp=ctx.currentTime;
    if(!id)return;
    load(id).then(buf=>{
      if(!buf||!enabled||!r.live||winding.get(st)!==r||!validAim(st,ticket)||
         ctx.state!=='running'||ctx.currentTime-stamp>.145||b.stateT>.18)return;
      r.voice=source(buf,bus,gain(distance(b),3,25)*.61,ctx.currentTime,false,b.stateT);
    });
  }
  function frame(home,outlets,p,play){
    if(!play||ctx.state!=='running'){if(enabled)clear();return}
    enabled=true;listener=p;
    // At most three park carriers or one practice carrier. No NPC-enemy scan.
    const all=[];
    if(home?.active)all.push(home);
    if(outlets)for(const o of outlets)if(o.station?.active)all.push(o.station);
    if(!all.length){if(flying.size||dmg.size||winding.size)clear();return}
    // Prepare just these short sources within hearing approach. Cold decode at
    // the commitment frame is too late for the one-shot mixer age guard.
    // A busy shared decoder can decline requests. Retrying only the short, nearby
    // set lets cold approaches prime without main-load or a stale windup replay.
    if(all.some(st=>st.boss.state!=='dead'&&distance(st.boss)<25))primeNearby();
    const aiming=all.filter(st=>st.boss.windupAudio&&validAim(st,st.boss.windupAudio))
      .sort((a,b)=>distance(a.boss)-distance(b.boss)).slice(0,2);
    for(const [st,r] of winding)if(!aiming.includes(st)||!validAim(st,r.ticket)){
      release(r,.035);winding.delete(st);
    }
    for(const st of aiming){
      const r=winding.get(st);
      if(!r)windup(st);
      else r.voice?.g.setTargetAtTime(gain(distance(st.boss),3,25)*.61,ctx.currentTime,.06);
    }
    const near=[],hurt=[];
    const t=ctx.currentTime;
    for(const st of all){
      for(const b of st.bombs){
        if(b.state!=='flight'&&b.state!=='return')continue;
        const d=distance(b);
        if(d<25)near.push({st,b,d});
      }
      const b=st.boss;
      if(b.hits<1||b.state==='dead')continue;
      const d=distance(b);
      if(d<23)hurt.push({st,b,d});
    }
    near.sort((a,b)=>a.d-b.d);near.length=Math.min(near.length,2);
    for(const [b,r] of flying)if(!near.some(q=>q.b===b)){release(r);flying.delete(b)}
    for(const {st,b,d} of near)refresh(flying.get(b)||flight(st,b),d);
    hurt.sort((a,b)=>a.d-b.d);hurt.length=Math.min(hurt.length,2);
    for(const [st,r] of dmg)if(!hurt.some(q=>q.st===st&&q.b.generation===r.gen)){
      r.live=false;for(const v of r.voices)v.stop(.035);dmg.delete(st);
    }
    for(const {st,b} of hurt){
      let r=dmg.get(st);
      if(!r){
        r={gen:b.generation,tier:b.hits,live:true,alarm:t+(b.hits>=2?.21:.45),gear:t+1.05,voices:new Set()};
        dmg.set(st,r);
      }
      if(r.tier!==b.hits){
        r.tier=b.hits;r.alarm=Math.min(r.alarm,t+.21);r.gear=t+.62;
      }
      // This is the actual reflected-hit counter, not final phase or time.
      if(t>=r.alarm){pulse(st,r,'thrower_boss_alarm',b.hits>=2?.42:.35);r.alarm=t+(b.hits>=2?.60:1.42)}
      if(b.hits>=2&&t>=r.gear&&b.state!=='hurt'){
        pulse(st,r,'thrower_boss_gear',.49);r.gear=t+2.65;
      }
    }
  }
  return {frame,clear,contact};
}
