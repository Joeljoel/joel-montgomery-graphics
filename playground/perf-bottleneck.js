// Loaded only by Run in the existing benchmark chooser. No GL driver calls
// from the timer during the clean (CPU and frame pacing) windows.
import {Vector4} from './vendor/three.module.min.js';

const now=()=>performance.now();
const round=x=>Math.round(x*1000)/1000;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const percentile=(a,p)=>a[Math.min(a.length-1,Math.floor(a.length*p))];
function stats(a){
  if(!a.length)return null;
  const s=a.slice().sort((a,b)=>a-b);
  return {mean:round(mean(s)),med:round(percentile(s,.5)),p95:round(percentile(s,.95))};
}

// One TIME_ELAPSED scope around renderer.render (including shadow generation).
// Fail closed for the whole run on disjoint, lost precision or driver errors.
// Never nest queries, drain synchronously or substitute CPU for GPU time.
export function gpuTimer(gl,webgl2){
  const info={status:'unsupported',issued:0,received:0,peak_pending:0};
  const pending=[];
  let ext,target,active=null;
  function release(q){try{gl.deleteQuery(q)}catch{info.status='delete failed'}}
  function discard(reason){
    if(reason)info.status=reason;
    if(active){
      try{gl.endQuery(target)}catch{}
      release(active);active=null;
    }
    for(const q of pending)release(q);
    pending.length=0;
  }
  function check(){
    if(gl.isContextLost())return discard('context lost');
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)!==false)return discard('disjoint');
    return true;
  }
  try{
    ext=webgl2&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if(ext){
      target=ext.TIME_ELAPSED_EXT;
      const bits=gl.getQuery(target,ext.QUERY_COUNTER_BITS_EXT);
      if(!Number.isInteger(bits)||bits<30)info.status='no usable elapsed counter';
      else if(check()){info.bits=bits;info.status='ready'}
    }
  }catch{discard('probe failed')}
  function begin(){
    if(info.status!=='ready'||pending.length>=4||active)return false;
    let q;
    try{
      if(gl.getQuery(target,gl.CURRENT_QUERY)!==null){discard('timer busy');return false}
      q=gl.createQuery();
      if(!q){discard('allocation failed');return false}
      gl.beginQuery(target,q);
      active=q;info.issued++;
      return true;
    }catch{if(q)release(q);discard('begin failed');return false}
  }
  function end(){
    if(!active)return;
    try{
      gl.endQuery(target);
      pending.push(active);active=null;
      info.peak_pending=Math.max(info.peak_pending,pending.length);
    }catch{discard('end failed')}
  }
  function poll(samples){
    if(info.status!=='ready'||!pending.length)return;
    try{
      // Called on a subsequent rAF only. Check disjoint *after* availability.
      const q=pending[0],ready=gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);
      if(!check()||ready!==true)return;
      const ns=gl.getQueryParameter(q,gl.QUERY_RESULT);
      if(!Number.isSafeInteger(ns)||ns<=0||ns>=2**info.bits)return discard('invalid result');
      samples.push(ns/1e6);info.received++;
      pending.shift();release(q);
    }catch{discard('poll failed')}
  }
  return {info,begin,end,poll,discard,get pending(){return pending.length}};
}

const phases=['live','base','pixels','reuse','tiny','skip','base','skip','tiny','reuse','pixels','base'];
const keyCounts=['calls','triangles','shadow_calls','shadow_triangles'];
const counts=r=>keyCounts.map(k=>r[k]);
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const waveActive=()=>!!greybox.pools.wave.waves.opticsPilot?.fullActive();
const snapshot=()=>JSON.stringify(Object.entries(localStorage).sort());
// Keep both orders visible. Averages alone can hide thermal or scheduling drift.
function comparisons(results){
  const base=results.filter(r=>r.phase==='base');
  const pair=phase=>results.filter(r=>r.phase===phase);
  const deltas={};
  for(const key of ['frame_ms','render_ms','gpu_render_ms']){
    if(!base[0][key]){deltas[key]=null;continue}
    const value=r=>r[key].mean;
    const refs=base.map(value);
    const out=deltas[key]={base_range:round(Math.max(...refs)-Math.min(...refs))};
    for(const phase of ['pixels','reuse','tiny','skip'])
      out[phase]=pair(phase).map((r,i)=>round((refs[i]+refs[i+1])/2-value(r)));
    out.tiny_minus_skip=pair('tiny').map((r,i)=>round(value(r)-value(pair('skip')[i])));
  }
  return deltas;
}
function summarize(phase,rows,gpu,backing){
  const series=k=>rows.map(r=>r[k]);
  const gaps=series('gap'),live=phase==='live',first=counts(rows[0]);
  return {phase,backing,frames:rows.length,throughput_fps:round(1000/mean(gaps)),
    frame_ms:stats(gaps),over_18ms:gaps.filter(t=>t>18).length,
    cpu_ms:stats(series('cpu')),render_ms:stats(series('render')),shadow_ms:stats(series('shadow')),
    sim_ms:live?stats(series('sim')):null,update_ms:live?stats(series('update')):null,
    steps:live?stats(series('steps')):null,
    sim_per_step_ms:live&&series('steps').some(Boolean)?round(mean(series('sim'))/mean(series('steps'))):null,
    ...Object.fromEntries(keyCounts.map(k=>[k,stats(series(k)).med])),
    counts_stable:rows.every(r=>same(counts(r),first)),
    gpu_samples:gpu.length,gpu_render_ms:stats(gpu)};
}

// Keep overrides inside a single synchronous submission, even on exceptions.
// The frozen path reuses the last full presentation, including the wave buffers.
// No canvas resize, shader flags, material edits or shadow-map invalidations.
function submit(R,state,phase,row,timer){
  const {scene,camera}=state,shadow=R.shadowMap,original=shadow.render,priorDirect=R.renderBufferDirect;
  // The live Gallery render owns an exact lens-dependent culling wrapper.
  // Freeze its real submission path, not the unwrapped renderer after view.draw
  // restores that wrapper. Retain the same camera and certified opaque walls.
  const direct=phase!=='live'&&state.preserveDirect?state.direct:priorDirect;
  if(!direct)throw Error('Missing frozen direct submission');
  R.renderBufferDirect=direct;
  const vp=state.viewport,tiny=phase==='tiny',skip=phase==='skip',pixels=phase==='pixels';
  const slice={start:0,count:3};
  shadow.render=function(...args){
    if(phase==='reuse')return; // keep the already populated maps and receiver shading
    const i=R.info.render,c=i.calls,n=i.triangles,t=now();
    const value=original.apply(this,args);
    row.shadow+=now()-t;row.shadow_calls+=i.calls-c;row.shadow_triangles+=i.triangles-n;
    return value;
  };
  try{
    if(pixels)R.setViewport(vp.x,vp.y,vp.z/2,vp.w/2);
    if(tiny||skip)R.renderBufferDirect=function(cam,world,g,m,o,group){
      if(cam!==camera)return direct.call(this,cam,world,g,m,o,group);
      if(skip)return;
      // r160 intersects a supplied group with the original drawRange. Keep
      // program, state, attributes, instance counts and a real draw per group.
      slice.start=Math.max(group?.start??0,g.drawRange.start);
      slice.count=Math.min(3,(group?group.start+group.count:Infinity)-slice.start);
      return direct.call(this,cam,world,g,m,o,slice);
    };
    timer?.begin();
    try{
      const t=now();
      state.render.call(R,scene,camera);
      row.render+=now()-t;
    }finally{timer?.end()}
    row.calls=R.info.render.calls;row.triangles=R.info.render.triangles;
  }finally{
    shadow.render=original;R.renderBufferDirect=priorDirect;
    if(pixels)R.setViewport(vp);
  }
}

function tick(R,state,phase,stamp,timer){
  const row={sim:0,steps:0,update:0,render:0,shadow:0,shadow_calls:0,shadow_triangles:0};
  const t=now();
  if(phase==='live'){
    const step0=globalThis.step,draw=view.draw,render=R.render;
    let draws=0;
    globalThis.step=function(dt){
      const start=now();step0(dt);row.sim+=now()-start;row.steps++;
    };
    view.draw=function(s){
      const start=now();draw.call(this,s);row.update=now()-start-row.render;
    };
    R.render=function(scene,camera){
      if(++draws!==1)throw Error('Unexpected extra render');
      state.scene=scene;state.camera=camera;state.render=render;state.direct=R.renderBufferDirect;
      submit(R,state,phase,row,timer);
    };
    try{
      frame(stamp);
      if(draws!==1||paused)throw Error('Game stopped during diagnostic');
    }finally{
      cancelAnimationFrame(frameRequest);
      globalThis.step=step0;view.draw=draw;R.render=render;
    }
  }else submit(R,state,phase,row,timer);
  row.cpu=now()-t;
  return row;
}

// Live water and actors vary a few draws even with a stationary lens. Compare
// to the start of the interval, not the previous frame (slow pans must reset).
const settleLimit=20000,quietTime=1000;
function sceneChange(anchor,camera,draws){
  if(camera.some((x,i)=>!Number.isFinite(x)||Math.abs(x-anchor.camera[i])>(i>=12&&i<=14 ? .015 : .0005)))
    return 'camera moving';
  if(draws.some((x,i)=>!Number.isFinite(x)||x<=0||Math.abs(x-anchor.draws[i])>anchor.draws[i]*(i<2 ? .02 : .05)))
    return 'draws changing';
}

// The trace includes deferred geometry jobs absent from the park loader.
// Compare the last event object, since the trace rolls over at 600 entries.
function workChange(R,anchor){
  const trace=globalThis.__assetTrace,park=globalThis.joelParkAssets;
  if(!trace?.events||!park||!R.info.programs)return 'missing telemetry';
  if(trace.pending!==0||park.pending!==0)return 'assets pending';
  if(trace.events.at(-1)!==anchor.event||park.done!==anchor.done)return 'asset activity';
  const programs=R.info.programs;
  if(programs.length!==anchor.programs.length||programs.some((p,i)=>p!==anchor.programs[i]))
    return 'shader program change';
}

export async function diagnose(perf,placeAtPool,locationId='wave'){
  if(!['wave','gallery'].includes(locationId))throw Error('Unknown diagnostic location');
  const gallery=locationId==='gallery',label=gallery?'Coolant Gallery':'Wave upper';
  const stopName=gallery?'Filter Works (Coolant Gallery)':'Wave Pool upper overlook';
  const R=perf.renderer,gl=R.getContext();
  if(paused||document.hidden||perf.benchActive||globalThis.joelTitle?.active||gl.isContextLost())
    throw Error('Start from active Benchmarks');
  if(!R.shadowMap.enabled||!R.info.autoReset||R.getRenderTarget()||R.getScissorTest()||
     new URLSearchParams(location.search).get('shadows')==='pilot')
    throw Error('Use Benchmarks with standard shadows');
  const saved=snapshot(),hadActive=Object.hasOwn(perf,'benchActive'),active=perf.benchActive,overlay=document.querySelector('#perf-diag');
  const display=overlay?.style.display,panel=document.createElement('div');
  panel.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:100000;background:#102034ed;color:white;font:13px system-ui;padding:8px;pointer-events:none;white-space:nowrap';
  const backing=()=>gl.drawingBufferWidth+'x'+gl.drawingBufferHeight;
  const size=backing(),state={viewport:R.getViewport(new Vector4()),preserveDirect:gallery};
  const timer=gpuTimer(gl,R.capabilities.isWebGL2),results=[],warnings=new Set();
  let request,watchdog,settleTimeout,rejectFrame,interrupted,resetProtection,pose,reference,cameraRestore;
  const settle={ready:false,limit_ms:settleLimit,required_ms:quietTime,frames:0,quiet_frames:0,quiet_ms:0,resets:{}};
  let anchor,stopReason,stage='settling',partialFrames=0;
  const incomplete=Error('No clean comparison');
  function stop(reason){
    stopReason=stage+' · '+reason;
    throw incomplete;
  }
  function interrupt(e){
    interrupted=Error('Diagnostic stopped ('+(e?.type||'timeout')+')');
    rejectFrame?.(interrupted);
  }
  function next(){
    return new Promise((resolve,reject)=>{
      rejectFrame=reject;
      request=requestAnimationFrame(stamp=>{rejectFrame=null;resolve(stamp)});
    });
  }
  const listeners=[[window,'pagehide'],[window,'resize'],[document,'visibilitychange'],[gl.canvas,'webglcontextlost']];
  const cameraKey=()=>[...state.camera.matrixWorld.elements,...state.camera.projectionMatrix.elements];
  const assets=()=>globalThis.__assetTrace?.pending??null;
  function validate(phase,row){
    if(phase==='live')return;
    if(!same(pose,cameraKey()))throw Error('Frozen camera changed');
    const [calls,tris,sc,st]=reference;
    const expected=[phase==='skip'?0:calls,phase==='skip'?0:phase==='tiny'?row.triangles:tris,
      phase==='reuse'?0:sc,phase==='reuse'?0:st];
    if(!same(counts(row),expected)||phase==='tiny'&&!(row.triangles<tris*.1))
      warnings.add(phase+' draw counts differ from control');
  }
  cancelAnimationFrame(frameRequest);
  try{
    perf.benchActive=true;
    if(overlay)overlay.style.display='none';
    panel.textContent=label+' · settling · waiting for live frames';
    document.body.appendChild(panel);
    for(const [target,name] of listeners)target.addEventListener(name,interrupt);
    watchdog=setTimeout(interrupt,62000);
    startTest(gallery?'gallery':'floats');
    // Match the recurring stationary Gallery stop (x 147, y 20, z 24;
    // the lens is about 5.9m east and 1.6m above the player's feet).
    if(gallery){cameraRestore={distance:cameraDistance,pitch,targetPitch};cameraDistance=6;pitch=targetPitch=.13;}
    else placeAtPool();
    resetProtection=protection;protection=60;
    previous=accumulator=0;
    const started=now();
    // A stalled rAF must not leave a caller waiting on the whole-run watchdog.
    settleTimeout=setTimeout(()=>{
      settle.elapsed_ms=round(now()-started);
      stopReason='settling · timeout waiting for '+(settle.waiting||'live frames');
      rejectFrame?.(incomplete);
    },settleLimit);
    let stamp=await next();
    function guard(){
      if(interrupted)throw interrupted;
      if(document.hidden||paused||gl.isContextLost()||backing()!==size||R.getRenderTarget())
        throw Error('Benchmark interrupted or buffer changed');
      if(settle.ready){
        const reason=workChange(R,anchor);
        if(reason)stop(reason);
      }
    }
    let shown=-Infinity,prior=started;
    for(;;){
      guard();
      const t=now(),elapsed=t-started;
      settle.elapsed_ms=round(elapsed);
      settle.pending=assets();settle.park_pending=globalThis.joelParkAssets?.pending??null;
      if(elapsed>=settleLimit)stop('timeout waiting for '+(settle.waiting||'live frames'));
      const row=tick(R,state,'live',stamp);
      settle.frames++;
      const camera=cameraKey(),draws=counts(row);
      const sample={camera,draws,at:t,event:globalThis.__assetTrace?.events?.at(-1),
        done:globalThis.joelParkAssets?.done,programs:R.info.programs};
      let reason=workChange(R,anchor||sample);
      if(reason==='missing telemetry')stop('missing telemetry (open Performance → Benchmarks)');
      if(!reason){
        // r160 uses the nonblocking parallel compile completion flag when
        // available. Never poll shader readiness during timed frames.
        if(R.info.programs.some(p=>p.isReady?.()===false))reason='shader compile';
        else if(t-prior>250)reason='frame gap';
        else reason=sceneChange(anchor||sample,camera,draws);
      }
      prior=t;
      if(reason){
        if(anchor)settle.resets[reason]=(settle.resets[reason]||0)+1;
        anchor=null;settle.quiet_frames=0;settle.quiet_ms=0;
      }else{
        anchor??={...sample,programs:sample.programs.slice()};
        settle.quiet_frames++;settle.quiet_ms=round(t-anchor.at);
      }
      settle.waiting=reason||'stable frames';
      if(t-shown>=250){
        panel.textContent=label+' · settling '+(elapsed/1000).toFixed(1)+'/20s · '+
          (reason==='assets pending'?'pending '+settle.pending+' / '+settle.park_pending:
           reason||'quiet '+Math.floor(settle.quiet_ms)+' ms');
        shown=t;
      }
      stamp=await next();
      guard();
      if(anchor&&elapsed>=2500&&t-anchor.at>=quietTime&&settle.quiet_frames>=12&&
         now()-started<settleLimit&&now()-t<=250&&!workChange(R,anchor)){
        clearTimeout(settleTimeout);
        settle.ready=true;settle.waiting=null;settle.elapsed_ms=round(now()-started);
        settle.programs=anchor.programs.length;settle.done=anchor.done;
        break;
      }
    }
    for(const [i,phase] of phases.entries()){
      const live=phase==='live',rows=[],gpu=[];
      panel.textContent=label+' GPU / CPU · '+(i+1)+'/'+phases.length+' · '+phase+' · hands off';
      stage=(i+1)+'/'+phases.length+' '+phase;
      partialFrames=0;
      // Equal re-entry time for all full controls, including after skip.
      const start=now(),warmup=phase==='base'?1100:400;
      if(!live)do{
        guard();tick(R,state,phase,stamp);
        stamp=await next();
      }while(now()-start<warmup);
      guard();
      const measure=now();
      let entry=measure,last;
      do{
        guard();
        last=tick(R,state,phase,stamp);
        stamp=await next();
        const end=now();
        last.gap=end-entry;entry=end;
        validate(phase,last);rows.push(last);partialFrames=rows.length;
      }while(entry-measure<(live?2500:1600));
      // Each measured gap ends at the *next* callback. Only now may the
      // query tail begin. Drain within this phase or abandon GPU reporting.
      const tail=now();
      let frames=0,issued=0;
      while(timer.info.status==='ready'&&frames<32&&now()-tail<900){
        guard();timer.poll(gpu);
        if(timer.info.status!=='ready'||issued>=12&&!timer.pending)break;
        const before=timer.info.issued;
        last=tick(R,state,phase,stamp,issued<12?timer:null);
        if(timer.info.issued>before)issued++;
        validate(phase,last);frames++;
        stamp=await next();
      }
      guard();
      if(timer.pending)timer.discard('timeout');
      if(live){
        pose=cameraKey();reference=counts(last);
        if(!reference.every(Number.isFinite)||!last.calls||!last.shadow_calls)throw Error('Missing render counters');
      }
      if(rows.length<12)warnings.add('Short frame window');
      if(!gallery&&(!waveActive()||globalThis.__waveFullGPUFailed))warnings.add('Wave full GPU inactive');
      if(globalThis.__assetTrace?.failures?.length)warnings.add('Asset failures');
      const result=summarize(phase,rows,gpu,size);
      result.warmup_ms=live?settle.elapsed_ms:round(measure-start);
      if(!live&&!result.counts_stable)warnings.add('Frozen draws varied');
      results.push(result);
    }
  }catch(error){
    if(error!==incomplete)throw error;
    warnings.add(stopReason);
  }finally{
    clearTimeout(settleTimeout);clearTimeout(watchdog);cancelAnimationFrame(request);
    for(const [target,name] of listeners)target.removeEventListener(name,interrupt);
    timer.discard();
    if(resetProtection!==undefined)protection=resetProtection;
    if(cameraRestore){cameraDistance=cameraRestore.distance;pitch=cameraRestore.pitch;targetPitch=cameraRestore.targetPitch;}
    if(hadActive)perf.benchActive=active;else delete perf.benchActive;
    if(overlay)overlay.style.display=display;
    panel.remove();
    previous=0;frameRequest=requestAnimationFrame(frame);
  }
  if(stopReason&&timer.info.status==='ready')timer.info.status='incomplete';
  if(timer.info.status==='ready'&&results.some(r=>r.gpu_samples<4))timer.info.status='insufficient samples';
  if(timer.info.status!=='ready'){
    for(const r of results){r.gpu_render_ms=null;r.gpu_samples=0}
  }else timer.info.status='ok';
  const controls=results.filter(r=>r.phase==='base').map(r=>r.frame_ms.mean);
  const drift=stopReason?null:round(100*(Math.max(...controls)/Math.min(...controls)-1));
  if(drift>10)warnings.add('Baseline spread exceeds 10%');
  const saveUnchanged=snapshot()===saved;
  if(!saveUnchanged)warnings.add('Storage changed');
  return {mode:gallery?'gallerybottleneck':'bottleneck',build:typeof buildVersion==='string'?buildVersion:'',ua:navigator.userAgent,
    viewport:innerWidth+'x'+innerHeight,dpr:devicePixelRatio,pr:R.getPixelRatio(),flags:location.search,
    stop:stopName,camera_world_projection:pose,viewport_xywh:state.viewport.toArray(),
    wave_full_active:gallery?null:waveActive(),assets_pending:assets(),saveUnchanged,timer:timer.info,
    settle,status:warnings.size?'inconclusive':'complete',stopped:stopReason?{reason:stopReason,partial_frames:partialFrames}:null,
    base_spread_pct:drift,warnings:[...warnings],results,paired_mean_deltas_ms:stopReason?null:comparisons(results),
    note:'CPU wall ms and start-to-start pacing exclude query tails. render includes shadow. GPU = separate elapsed queries around entire renderer, null if unavailable. Live includes game steps and presentation. Frozen base replays one scene (Gallery retains the live occlusion submission wrapper). pixels halves viewport axes only, reuse skips map generation, tiny caps main group vertices/indices at three per instance, skip omits main direct submissions. Deltas are mean of bracketing controls minus test ms in forward and reverse order, except tiny_minus_skip. Effects overlap. Flat capped pacing is inconclusive.'};
}

export function format(report){
  const label=report.mode==='gallerybottleneck'?'Coolant Gallery':'Wave upper';
  if(report.stopped)return label+' · inconclusive · '+report.stopped.reason+
    '\nNo comparison. Completed windows in JSON: '+report.results.length+'\n';
  const n=x=>x==null?'—':x.toFixed(2);
  return label+' · timer '+report.timer.status+' · base spread '+report.base_spread_pct+'%\n'+
    (report.warnings.length?'Check: '+report.warnings.join(', ')+'\n':'')+
    'Mean ms · GPU sampled separately · render includes shadow\n'+
    'phase     FPS  frame    p95    sim update render shadow    GPU\n'+
    report.results.map(r=>r.phase.padEnd(7)+[r.throughput_fps,r.frame_ms.mean,r.frame_ms.p95,r.sim_ms?.mean,
      r.update_ms?.mean,r.render_ms.mean,r.shadow_ms.mean,r.gpu_render_ms?.mean].map(x=>n(x).padStart(7)).join('')).join('\n')+
    '\nAfter live, scene frozen. Capped FPS can hide costs.\npixels ¼ viewport area · reuse cached depth · tiny ≤3 per group · skip main dispatch\n'+
    'JSON deltas = mean of adjacent controls minus phase, forward and reverse.\n';
}
