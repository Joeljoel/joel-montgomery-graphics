// Imported by the pause menu only on request. game.js is a classic script.
// Keep just the recent tail in memory. Times are relative milliseconds and
// frameMs is the last uncapped game frame interval, including main-thread stalls.
export function recordJumpTrace(done){
  const start=performance.now(),limit=256,events=[];
  const counts={trackingDropped:0,touchStarts:0,downs:0,touchMoves:0,pointerMoves:0,
    nearJump:0,claimedJump:0,fallbackClaims:0,recovered:{},bufferLaunches:0,
    press:{},inputs:{},launches:{},clears:{}};
  let seq=0,frameMs=null,lastJump=null,pending=null,consumed=null,afterLaunch=false;
  const round=n=>Math.round(n*10)/10;
  const elapsed=()=>round(performance.now()-start);
  const count=(table,key)=>table[key]=(table[key]||0)+1;
  function note(type,reason){
    const d=demo;
    const flags=[];
    if(paused)flags.push('pause');
    if(admission)flags.push('admission');
    if(finale?.active)flags.push('finale');
    if(speaker==='counter')flags.push('counter');
    if(scout)flags.push('scout');
    if(pulse.source!==null)flags.push('pulse');
    if(onLadder)flags.push('ladder');
    if(grip)flags.push('grip');
    if(vault)flags.push('vault');
    if(chute)flags.push('chute');
    if(grinding)flags.push('grind');
    if(skim)flags.push('skim');
    if(slideHold)flags.push(slideHold);
    if(attack)flags.push('spin');
    if(dazed)flags.push('dazed');
    if(hero)flags.push('hero');
    if(d?.carrying)flags.push('carrying');
    if(d?.sliding)flags.push('ride slide');
    if(d?.transfer)flags.push('transfer');
    if(d?.opening?.playing)flags.push('opening');
    if(d?.canopy?.intro)flags.push('canopy');
    if(d?.wheelShot)flags.push('wheel');
    if(d?.basinShot)flags.push('basin');
    if(d?.works?.shot)flags.push('works');
    if(d?.summitAscent?.cinematic?.active)flags.push('summit');
    if(gamepad.keys.has('Space'))flags.push('pad held');
    for(const key of physicalKeys.values())if(key==='Space'){flags.push('key held');break}
    const entry={seq:++seq,ms:elapsed(),frameMs,type,reason,flight,airborne,canDouble,
      graceMs:round(grace*1000),bufferMs:round(Math.max(jumpBuffer,0)*1000),
      held:keys.has('Space'),vy:round(player.vy),slideMs:round(slide*1000),
      stick:stick.id,camera:swipe,manualLook:manualLook>0,flags};
    events[(seq-1)%limit]=entry;
    return entry;
  }
  const names=new Map([[canvas,'camera']]);
  if(pad)names.set(pad,'stick');
  if(jetButton)names.set(jetButton,'pulse');
  const buttons=[...document.querySelectorAll('.touch.controls button')];
  for(const b of buttons){
    if(['Space','ShiftLeft','ControlLeft','KeyF','KeyE'].includes(b.dataset.key))names.set(b,b.dataset.key);
  }
  const name=node=>names.get(node)||'other';
  const target=node=>node===canvas?'canvas':name(node);
  function hit(point,game){
    // Match nearbyTouchAction's circular edge distances. Never collect the
    // page target's text, selector, attributes, or arbitrary screen positions.
    const x=point.clientX,y=point.clientY;
    let jump,other;
    for(const b of buttons){
      if(b.disabled||!b.getClientRects().length)continue;
      const r=b.getBoundingClientRect();
      const edge=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)-Math.min(r.width,r.height)/2;
      const rect={key:name(b),edge,box:[r.left-game.left,r.top-game.top,r.width,r.height].map(round)};
      if(b.dataset.key==='Space')jump=rect;
      else if(!other||edge<other.edge)other=rect;
    }
    const closest=!other||jump&&jump.edge<=other.edge?jump:other;
    if(!closest||closest.edge>36)return;
    const nearest=closest.key,nearJump=jump?.edge<=12;
    if(jump)jump.edge=round(jump.edge);
    if(other)other.edge=round(other.edge);
    return {jump,other,nearest,nearJump};
  }
  // Use separate namespaces, even when the browser happens to reuse numbers.
  // The ring owns completed contacts. Bound open ones too, in case ends go missing.
  const touches=new Map(),pointers=new Map(),downs=new WeakMap();
  const precise=n=>Math.round(n*10000)/10000;
  function playing(e){
    return e.isTrusted&&!paused&&!document.hidden&&!globalThis.joelTitle?.active&&
      !globalThis.joelTitle?.settling&&!fitting&&!deathRun;
  }
  function timing(e,ms){
    if(!(e.timeStamp>0&&e.timeStamp<=performance.now()))return {};
    const eventMs=round(e.timeStamp-start);
    return {eventMs,lagMs:Math.max(0,round(ms-eventMs))};
  }
  function position(t,game){
    const x=t.clientX-game.left,y=t.clientY-game.top;
    if(x>=0&&y>=0&&x<game.width&&y<game.height)return {x:round(x),y:round(y)};
  }
  function begin(map,id,e,t){
    const ms=elapsed(),game=canvas.getBoundingClientRect(),xy=position(t,game);
    if(!xy)return;
    const orphan=e.type.endsWith('move');
    const where=orphan?null:hit(t,game);
    // Keep the existing near-button overlay evidence, never inspect the overlay.
    if(!names.has(t.target)&&!where)return;
    const entry=note(e.type,orphan?'start not observed':undefined);
    Object.assign(entry,map===touches?{touchId:id}:{id},{target:target(t.target)},xy,where,
      timing(e,ms),{ms,moves:{count:0}});
    if(t.target===canvas)entry.movementZone=touchMovementZone(t);
    if(map.has(id)){
      map.get(id).until=entry.seq;
      map.delete(id);
    }
    if(map.size>=16){
      const oldest=map.keys().next().value;
      map.get(oldest).trackingDropped=true;
      map.delete(oldest);
      counts.trackingDropped++;
    }
    map.set(id,entry);
    return entry;
  }
  // A held thumb can outlive the entire event ring. Preserve its summary when
  // closing it, without allocating another event for every move.
  function close(map,id,entry){
    const contact=map.get(id);
    if(!contact)return;
    contact.until=entry.seq;
    if(seq-contact.seq>=limit)(entry.earlierStarts??=[]).push(contact);
    map.delete(id);
  }
  function clear(reason){
    const entry=note('clearTouches',reason);
    for(const map of [touches,pointers])for(const id of map.keys())close(map,id,entry);
  }
  function end(map,id,e,t){
    const contact=map.get(id),game=canvas.getBoundingClientRect(),xy=position(t,game);
    const where=map===pointers&&xy?hit(t,game):null;
    if(!contact&&(!xy||!names.has(t.target)&&!where))return;
    const entry=note(e.type);
    Object.assign(entry,map===touches?{touchId:id}:{id},{target:target(t.target),from:contact?.seq},
      timing(e,entry.ms),xy||{outside:true},where);
    // Capture can be lost before up. Keep reporting any subsequent unowned moves.
    if(e.type==='lostpointercapture'){
      if(contact)contact.lostCapture=entry.seq;
    }else close(map,id,entry);
  }
  function touchStart(e,t){
    if(!playing(e))return;
    const entry=begin(touches,t.identifier,e,t);
    if(entry){
      counts.touchStarts++;
      downs.set(t,entry);
      entry.source='touchstart';entry.result='no claim';
    }
    return entry;
  }
  function touchEnd(e){
    if(!playing(e))return;
    for(let i=0;i<e.changedTouches.length;i++){
      const t=e.changedTouches[i];
      end(touches,t.identifier,e,t);
    }
  }
  function pointer(e){
    if(e.pointerType!=='touch'||!playing(e))return;
    if(e.type!=='pointerdown')return end(pointers,e.pointerId,e,e);
    const entry=begin(pointers,e.pointerId,e,e);
    if(!entry)return;
    downs.set(e,entry);
    entry.source='pointerdown';
    entry.result='no claim';
    counts.downs++;
    if(entry.nearJump)counts.nearJump++;
  }
  function route(p,node,result,c){
    const entry=downs.get(p);
    if(!entry)return;
    entry.role=name(node);
    entry.result=result;
    if(c){
      entry.owner=c.owner;
      entry.id=c.pointerId;
      entry.touchId=c.touchId;
      if(c.orphan)entry.pairedBy='orphan move';
      else if(result!=='claimed')entry.pairedBy='start';
    }
    if(result==='claimed'){
      if(c.raw){
        entry.source='touchstart fallback';
        count(counts.recovered,entry.role);
      }else entry.captured=!!node.hasPointerCapture?.(p.pointerId);
      if(entry.role==='ShiftLeft')entry.sprintBefore=touchSprint;
      if(entry.role==='KeyF')entry.spinBefore=npcSpinId;
      if(entry.role==='Space'){
        counts.claimedJump++;
        if(c.raw)counts.fallbackClaims++;
        lastJump=entry.seq;
      }
    }
  }
  function actionPress(e){
    const entry=downs.get(e);
    if(entry)return {gate(reason){entry.pressGate=reason}};
  }
  function action(e,id){
    const entry=downs.get(e);
    if(!entry||entry.role==='Space')return;
    // A claimed button, an accepted key and a gameplay effect are different.
    if(entry.role==='pulse')entry.primed=pulse.source==='touch:'+id;
    else if(entry.role==='ShiftLeft')entry.dash={sprint:touchSprint,flight};
    else{
      entry.after={held:keys.has(entry.role),spin:attack>0,slide:slide>0,flight};
      if(entry.role==='KeyF'){
        entry.after.startedSpin=npcSpinId!==entry.spinBefore;
        delete entry.spinBefore;
      }
    }
  }
  function release(id,node,reason,touchId,fallback,pulseBefore){
    const entry=note('release',reason);
    Object.assign(entry,{id,touchId,role:name(node),source:fallback?'touchstart fallback':'pointerdown'});
    if(pulseBefore!=null)entry.fired=pulse.serial!==pulseBefore;
  }
  // Count every delivered event. Keep first/last and six recent 100 ms buckets
  // with their last sample; a burst cannot displace lifecycle or Jump evidence.
  function move(map,id,e,t){
    const contact=map.get(id)||begin(map,id,e,t);
    if(!contact)return;
    if(map===touches)counts.touchMoves++;
    else counts.pointerMoves++;
    const m=contact.moves,ms=elapsed(),xy=position(t,canvas.getBoundingClientRect());
    const sample={ms,...timing(e,ms),frameMs,...xy};
    const gap=round(ms-(m.last?.ms??contact.ms));
    m.maxGapMs=Math.max(m.maxGapMs||0,gap);
    if(sample.lagMs!=null)m.maxLagMs=Math.max(m.maxLagMs||0,sample.lagMs);
    if(xy){
      m.dx=round(xy.x-contact.x);m.dy=round(xy.y-contact.y);
      m.maxPx=Math.max(m.maxPx||0,round(Math.hypot(m.dx,m.dy)));
    }else sample.outside=true;
    m.count++;
    m.first??=sample;
    m.last=sample;
    const bins=m.recent??=[];
    let bin=bins.at(-1);
    if(!bin||ms-bin.ms>=100){
      if(bins.length===6)m.droppedSamples=(m.droppedSamples||0)+bins.shift().count;
      bin={ms,count:0};bins.push(bin);
    }
    bin.count++;
    bin.last=sample;
    return m;
  }
  function touchMove(e,t,c){
    if(!playing(e))return;
    const m=move(touches,t.identifier,e,t);
    if(!m)return;
    outcome(m,!c?'no owner':!c.raw?'pointer owned':c.node===canvas||c.node===pad?'not handled':'button hold');
    if(c?.raw)delivered.set(t,{m,id:c.owner,yaw:scout?scout.yaw:targetAngle,pitch:scout?scout.pitch:targetPitch});
  }
  // Match the actual handler to the same dispatch without retaining DOM events.
  const delivered=new WeakMap();
  function outcome(m,result){
    const totals=m.outcomes??={},previous=m.last.result;
    if(previous&&--totals[previous]===0)delete totals[previous];
    count(totals,result);
    m.last.result=result;
  }
  function pointerMove(e,paired){
    if(e.pointerType!=='touch'||!playing(e))return;
    const m=move(pointers,e.pointerId,e,e);
    if(!m)return;
    if(paired){outcome(m,'touch owned');return}
    const owner=fingers.get(e.pointerId);
    outcome(m,!owner?'no owner':owner.node===canvas||owner.node===pad?'not handled':'button hold');
    if(owner)delivered.set(e,{m,id:e.pointerId,yaw:scout?scout.yaw:targetAngle,pitch:scout?scout.pitch:targetPitch});
  }
  function steered(e){
    const analog=[precise(stick.x),precise(stick.z)];
    const down=downs.get(e);
    if(down){down.analog=analog;return}
    const m=delivered.get(e)?.m;
    if(!m)return;
    if(!m.last.outside)m.last.analog=analog;
    outcome(m,stick.x||stick.z?'steered':'neutral');
  }
  function look(e,blocked){
    const before=delivered.get(e);
    if(!before||before.id!==swipe)return;
    const {m,yaw,pitch}=before;
    const x=scout?scout.yaw:targetAngle,y=scout?scout.pitch:targetPitch;
    const changed=x!==yaw||y!==pitch;
    if(!changed&&!blocked){
      if(finale?.active)blocked='finale';
      else if(speaker==='counter')blocked='counter';
      else if(clawOwnsPlayer())blocked='claw';
    }
    outcome(m,blocked||(changed?'applied':'unchanged'));
    m.last.manualLook=manualLook>0;
    if(!m.last.outside){
      m.last.view=[precise(x),precise(y)];
      m.last.delta=[precise(x-yaw),precise(y-pitch)];
    }
  }
  // Hints only, computed after recording. Retain ambiguity and never join by ID.
  function candidates(ordered){
    const starts=ordered.filter(e=>e.type==='touchstart'||e.type==='pointerdown');
    for(const a of starts){
      const near=[];
      for(const b of starts){
        if(a.type===b.type||Math.abs(a.ms-b.ms)>80||Math.hypot(a.x-b.x,a.y-b.y)>16)continue;
        if(a.eventMs!=null&&b.eventMs!=null&&Math.abs(a.eventMs-b.eventMs)>80)continue;
        if(a.until<=b.seq||b.until<=a.seq)continue;
        near.push(b.seq);
      }
      if(a.type==='touchstart')a.possibleDowns=near;
      else a.possibleStarts=near;
    }
  }
  function gate(reason){
    count(counts.press,reason);
    note('press',reason).down=lastJump;
  }
  function input(reason,buffered=false){
    count(counts.inputs,reason);
    const entry=note('jumpInput',reason);
    entry.down=lastJump;
    if(buffered){
      if(pending)entry.replaces=pending;
      pending=entry.seq;
    }
  }
  function consume(){
    consumed=pending;
    pending=null;
  }
  function launch(kind,speed){
    check('other launch');
    count(counts.launches,kind);
    if(consumed)counts.bufferLaunches++;
    Object.assign(note('launch',kind),{speed,bufferedInput:consumed});
    consumed=null;
    afterLaunch=true;
  }
  function check(reason){
    if(pending&&jumpBuffer<=0){
      count(counts.clears,reason);
      note('buffer cleared',reason).bufferedInput=pending;
      pending=null;
    }
  }
  function stop(reason='stopped'){
    if(jumpTrace!==api)return;
    clearTimeout(timer);
    window.removeEventListener('pointerdown',pointer,true);
    jumpTrace=null;
    const last=note('stop',reason);
    for(const map of [touches,pointers])for(const id of map.keys())close(map,id,last);
    const ordered=seq>limit?events.slice(seq%limit).concat(events.slice(0,seq%limit)):events;
    const retained=ordered.flatMap(e=>e.earlierStarts?[...e.earlierStarts,e]:[e]);
    candidates(retained);
    // Avoid serialising the same sample up to three times.
    for(const {moves:m} of retained){
      if(!m?.count)continue;
      for(const bin of m.recent){
        if(bin.last===m.last||bin.last===m.first)delete bin.last;
      }
    }
    done({trace:'Touch input',build:buildVersion,durationMs:elapsed(),counts,
      dropped:seq-ordered.length,pending,events:ordered});
  }
  const api={touchStart,touchEnd,touchMove,pointer,pointerMove,steered,look,actionPress,action,clear,
    route,release,gate,input,consume,launch,check,note,stop,
    decay(dt){
      // A reset to zero decays to -dt. Only a positive buffer can cross here.
      if(pending&&jumpBuffer> -dt)check('expired');
    },
    frame(ms){
      frameMs=ms==null?null:round(ms);
      check('between frames');
    },
    endFrame(){
      if(afterLaunch){afterLaunch=false;note('after launch')}
    }};
  const timer=setTimeout(()=>stop('120 s limit'),120000);
  window.addEventListener('pointerdown',pointer,{capture:true,passive:true});
  note('start');
  return api;
}
