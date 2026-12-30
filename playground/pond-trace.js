// Loaded only by Dev → Performance → Duo · Upload and shader trace.
// This observer has no GL jobs. A route prediction is not a shader nomination.
const now=()=>performance.now();
const ms=n=>Math.round(n*10)/10;
const keep=(a,x)=>{if(a.length===24)a.shift();a.push(x)};

function powered(d){
  const r=d.hillside.reeds.relay;
  return d.connected&&d.pumps===0&&!d.cell.installed&&!d.carrying&&!d.transfer&&
    r.stage===0&&!r.slot.installed&&!r.first.connected&&!r.second.connected;
}

// No checkpoint shortcut implies an ascent. Follow the actual car across the
// lift/terrace seam. The lift can return empty while we are on the terrace.
export function approach(){
  let phase='off',epoch,height,north,x;
  function clear(){return phase='off'}
  function update(d,p,id){
    const {lift,terrace,reeds}=d.hillside,stop=d.parkSave.stop;
    if(id!==epoch){clear();epoch=id}
    if(d.parkSave.testing||!powered(d)||p.vy!==0)return clear();
    if(phase==='off'){
      if(stop!=='outlet'||!d.aboard(p,lift)||lift.h!==lift.low||!lift.armed||
        Math.abs(p.x-lift.x)>=1.7||Math.abs(p.z-lift.z)>=1.57)return phase;
      height=lift.low;phase='aboard';
    }
    if(phase==='aboard'||phase==='ascending'){
      if(lift.h<height||lift.h>lift.high||lift.h>lift.low&&(lift.goal!==lift.high||lift.armed))return clear();
      if(lift.h>height)phase='ascending';
      height=lift.h;
      if(stop==='outlet'&&d.aboard(p,lift))return phase;
      if(phase!=='ascending'||height!==lift.high||stop!=='terrace'||!d.aboard(p,terrace)||p.z< -51)return clear();
      phase='terrace';north=p.z;x=p.x;
    }
    if(stop!=='terrace'||!d.aboard(p,terrace)||p.z>north+.08||Math.abs(p.x-x)>3||
       p.z< -65||reeds.side(p.x,p.z)!==0)return clear();
    north=Math.min(north,p.z);
    if(phase==='approach'&&p.z> -59)return clear();
    if(p.z<=-59)phase='approach';
    return phase;
  }
  return {update,clear};
}

function same(a,b){
  return a&&b&&a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<=1e-5);
}
function pose(camera){
  const world=camera?.matrixWorld.elements;
  // Three cameras look along local -Z. Include orientation, actual view
  // offset and projection, not just the requested orbit or player yaw.
  if(!world||world[10]<.65||world[10]<Math.abs(world[8]))return null;
  return [player.x,player.y,player.z,...world,...camera.projectionMatrix.elements];
}
function slots(){
  return {approachFrames:0,windows:0,quiet:0,debt:0,requested:0,cancelled:0,late:0,short:0,available:0};
}

export function observePond(perf,getCamera){
  const R=perf.renderer,cache=R.info.programs,initialView=view;
  const route=approach(),events=[],resumes=[],play=slots(),pause=slots();
  const idle=typeof requestIdleCallback==='function'&&typeof cancelIdleCallback==='function';
  const held=new Set(),contacts=new Set(),gaps=[];
  let state='off',ridge=false,seq=null,mode=null,lastFrame=0,entered=0;
  let pending=null,anchor=null,next=0,lost=false,away=false,touches=0,pad=false;
  let input=null,intent=null,resuming=null;
  function cancelSlot(){
    if(pending){
      const job=pending;pending=null;
      cancelIdleCallback(job.handle);job.stats.cancelled++;
    }
  }
  function invalidate(){anchor=null;cancelSlot()}
  function successor(){
    return state==='ascending'?'terrace':state==='approach'?'west net / ridge':null;
  }
  function transition(to){
    if(to===state)return;
    invalidate();state=to;keep(events,{seq,state,successor:successor()});
  }
  function reset(){
    invalidate();route.clear();transition('off');ridge=false;
    mode=null;lastFrame=0;gaps.length=0;input=intent=resuming=null;
  }
  function leave(){
    reset();held.clear();contacts.clear();touches=0;
  }
  // Observe, never consume or synthesize input. Capture releases too, even
  // when the game's own held-key maps have been cleared for the dialog.
  function activity(e){
    if(paused&&e.isTrusted&&['keydown','click','pointerup','cancel'].includes(e.type))
      input={at:e.timeStamp,type:e.type};
    if(e.type==='keydown')held.add(e.code);
    if(e.type==='keyup')held.delete(e.code);
    if(e.type==='pointerdown')contacts.add(e.pointerId);
    if(e.type==='pointerup'||e.type==='pointercancel')contacts.delete(e.pointerId);
    if(e.touches)touches=e.touches.length;
    invalidate();
  }
  for(const type of ['keydown','keyup','pointerdown','pointermove','pointerup','pointercancel',
      'touchstart','touchend','touchmove','touchcancel','wheel','scroll','click','cancel','input','change',
      'focusin','focusout','resize','gamepadconnected','gamepaddisconnected'])
    addEventListener(type,activity,{capture:true,passive:true});
  addEventListener('blur',leave);
  addEventListener('pagehide',()=>{away=true;leave()});
  addEventListener('pageshow',()=>{away=false;reset()});
  document.addEventListener('visibilitychange',leave);
  R.domElement.addEventListener('webglcontextlost',()=>{lost=true;reset()});
  R.domElement.addEventListener('webglcontextrestored',reset);

  // Use the existing pad poll. padStop zeroes the game's axes in menus,
  // even with a held stick. Do not count those frames as quiet.
  const read=globalThis.readPads;
  globalThis.readPads=function(){
    const pads=read();
    pad=pads.some(p=>p.axes.some(a=>Math.abs(a)>.15)||p.buttons.some(b=>b.pressed||b.value>.15));
    if(pad){
      if(paused)input={at:now(),type:'pad poll'};
      invalidate();
    }
    return pads;
  };

  // Start at the accepted resume action (including pad/back). Account for
  // the animated close, synchronous save and immediate reduced-motion path.
  const exit=globalThis.beginPauseExit,resume=globalThis.resumeGame;
  globalThis.beginPauseExit=function(...args){
    if(paused&&pauseMenu.open&&!pauseExitTimer){
      invalidate();
      const at=now(),delay=at-input?.at;
      intent={at,epoch:resetId,input:delay>=0&&delay<500?input:null};
    }
    return exit.apply(this,args);
  };
  globalThis.resumeGame=function(...args){
    const request=intent;intent=null;invalidate();
    const result=resume.apply(this,args);
    if(request&&!paused&&request.epoch===resetId){
      const row={actionToResumeMs:ms(now()-request.at),frames:[]};
      if(request.input){
        row.input=request.input.type;
        row.inputToResumeMs=ms(now()-request.input.at);
      }
      keep(resumes,row);resuming={...request,row};
    }
    return result;
  };
  function valid(){
    return !lost&&!away&&!document.hidden&&document.hasFocus()&&!gamepad.away&&
      R===perf.renderer&&R.info.programs===cache&&view===initialView&&
      demo===greybox&&demo.active&&!demo.parkSave.testing&&health>0&&!deathRun&&!knock&&
      !scout&&!fitting&&!speaker&&!replayPreview&&!globalThis.joelTitle?.active&&
      !globalThis.joelTitle?.settling&&!padInTransit()&&!airborne&&flight==='ordinary'&&!slide&&!grinding;
  }
  function neutral(){
    return !held.size&&!contacts.size&&!touches&&!keys.size&&!physicalKeys.size&&!scoutKeys.size&&
      !fingers.size&&!byControl.size&&!byTouch.size&&stick.id===null&&swipe===null&&!mouseSpin&&!edgeTurn&&
      !gamepad.down.size&&!gamepad.keys.size&&!(gamepad.index!==null&&gamepad.repeat)&&!pad&&!gamepad.blocked&&
      !padMove.x&&!padMove.z&&!gamepad.lookX&&!gamepad.lookY&&!pulse.source&&!touchSprint&&
      !navigator.scheduling?.isInputPending?.({includeContinuous:true});
  }
  function eligible(pausing,t){
    if(pausing!==paused||pauseExitTimer||pausePressTimer||bindEditor.busy||confirmingReset)return false;
    if(pausing){
      if(!pauseMenu.open||pauseMenu.dataset.page!=='main'||pauseMain.hidden||
         !pauseMain.contains(document.activeElement)||pauseMenu.classList.contains('closing')||t-entered<400)return false;
    }else if(pauseMenu.open||manualLook||jumpBuffer>0)return false;
    const a=globalThis.joelParkAssets,b=globalThis.__assetTrace;
    return a?.pending===0&&b?.pending===0&&!b.failures.length&&!globalThis.__parkBuildGate&&
      !demo.bruiser?.pending&&!demo.bruiser?.cleanup&&neutral()&&
      Math.abs(player.vx)<.001&&Math.abs(player.vz)<.001;
  }
  function stable(){
    return anchor&&anchor.epoch===resetId&&anchor.focus===document.activeElement&&
      anchor.camera===getCamera()&&same(anchor.pose,pose(getCamera()))&&
      anchor.assets===globalThis.joelParkAssets&&anchor.done===anchor.assets.done&&
      anchor.work===globalThis.__assetTrace.events.at(-1);
  }
  const debt=()=>gaps.length<60||gaps.some(g=>g>25)||gaps.filter(g=>g>18).length>3;
  function opportunity(stats,pausing,t){
    stats.approachFrames++;
    if(!eligible(pausing,t)){invalidate();return}
    if(!stable()){
      invalidate();
      const camera=getCamera(),lens=pose(camera);
      if(!lens)return;
      anchor={pose:lens,camera,epoch:resetId,focus:document.activeElement,
        assets:globalThis.joelParkAssets,done:globalThis.joelParkAssets.done,work:globalThis.__assetTrace.events.at(-1)};
      next=t+1000;return;
    }
    if(t<next)return;
    if(!anchor.counted){stats.windows++;anchor.counted=true}
    next=t+200;stats.quiet++;
    if(debt()){stats.debt++;return}
    if(!idle||pending)return;
    const job=pending={stats,at:t};
    stats.requested++;
    job.handle=requestIdleCallback(deadline=>{
      if(job!==pending)return;
      pending=null;
      const at=now();
      if(at-t>=200||at-lastFrame>25||debt()||!valid()||!eligible(pausing,at)||!stable()||
         route.update(demo,player,resetId)!=='approach'){
        stats.late++;invalidate();return;
      }
      if(deadline.didTimeout||!(deadline.timeRemaining()>=4)){stats.short++;return}
      stats.available++;
    });
  }
  function sample(pausing){
    const t=now(),stats=pausing?pause:play;
    if(!valid()){reset();return}
    if(mode!==stats){
      invalidate();mode=stats;entered=t;gaps.length=0;lastFrame=0;
    }
    if(lastFrame){
      const gap=t-lastFrame;
      gaps.push(gap);if(gaps.length>60)gaps.shift();
      if(gap>=200){invalidate();entered=t}
      else if(pending&&(t-pending.at>=200||debt()))cancelSlot();
    }
    lastFrame=t;
    const h=demo.hillside;
    // Arrival is independent evidence, never a substitute for approach
    // history. A jump between islands already invalidates any queued slot.
    const onRidge=player.z< -65&&demo.aboard(player,h.reeds.ridge);
    if(onRidge&&!ridge)keep(events,{seq,state:'ridge',side:h.reeds.side(player.x,player.z)});
    ridge=onRidge;
    transition(route.update(demo,player,resetId));
    if(state==='approach')opportunity(stats,pausing,t);
  }
  return {
    reset,
    pauseFrame(){sample(true)},
    draw(pf,submit){
      seq=pf?.seq??null;
      if(resuming){
        const {epoch,row,at}=resuming;
        if(epoch===resetId&&!document.hidden)row.frames.push({seq,actionToEndMs:ms(now()-at),submitMs:ms(submit)});
        if(epoch!==resetId||row.frames.length===3)resuming=null;
      }
      sample(false);
    },
    report:()=>({state,successor:successor(),events,play,pause,resumes,idle,preparationBudgetMs:0,
      note:'Last 24 transitions and accepted resumes. Quiet samples every ≥200 ms after 1 s stationary. Available = cancellable idle callback with ≥4 ms slack and stable cadence. No shader work. Times through CPU draw return, not presentation.'})
  };
}
