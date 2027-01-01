// Private Dev → Performance → Benchmarks → Wave Pool walls. Only loaded on Run.
import {Vector4,PCFSoftShadowMap} from './vendor/three.module.min.js';
import {bindOverlook} from './wave-retaining-walls.js?v=0.1484.0-dev';

const orders=['ABBA','BAAB'],windowMs=2000,warmMs=350;
const now=()=>performance.now(),round=x=>Math.round(x*1000)/1000;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const counts=r=>[r.calls,r.triangles,r.shadow_calls,r.shadow_triangles];
const pose=c=>[...c.matrixWorld.elements,...c.projectionMatrix.elements];
const save=()=>JSON.stringify(Object.entries(localStorage).sort());
const full=()=>!!greybox.pools.wave.waves.opticsPilot?.fullActive();
const fallback=()=>!!(globalThis.__waveGPUFailed||globalThis.__waveFullGPUFailed);
const flags=()=>[location.search,globalThis.__waveGPU,globalThis.__waveFullGPU,globalThis.__benchCameraFraming,
  globalThis.__waveGPUFailed,globalThis.__waveFullGPUFailed,globalThis.__waveTerrainPilot,
  globalThis.__waveGate,globalThis.__benchOff,globalThis.__waveProf,hideSlides,cameraFraming];

function summarize(rows){
  const series=k=>rows.map(r=>r[k]).sort((a,b)=>a-b);
  const at=(a,p)=>round(a[Math.floor(a.length*p)]);
  const median=k=>at(series(k),.5);
  const gaps=series('gap'),ms=gaps.reduce((s,x)=>s+x,0);
  return {intervals:rows.length,elapsed_ms:round(ms),throughput_fps:round(1000*rows.length/ms),
    frame_ms:{mean:round(ms/rows.length),median:at(gaps,.5),p95:at(gaps,.95),p99:at(gaps,.99)},
    over_18ms:gaps.filter(x=>x>18).length,over_25ms:gaps.filter(x=>x>25).length,
    calls:median('calls'),triangles:median('triangles'),shadow_calls:median('shadow_calls'),
    shadow_triangles:median('shadow_triangles'),certified_frames:rows.filter(r=>r.certified).length,
    omitted_calls_min:Math.min(...series('omitted')),omitted_calls:median('omitted')};
}
function pair(windows){
  const pool=mode=>summarize(windows.filter(w=>w.mode===mode).flatMap(w=>w.rows));
  const A=pool('A'),B=pool('B');
  return {A,B,throughput_change_pct:round(100*(B.throughput_fps/A.throughput_fps-1)),
    p95_change_ms:round(B.frame_ms.p95-A.frame_ms.p95),p99_change_ms:round(B.frame_ms.p99-A.frame_ms.p99)};
}

// Use the game's in-memory test checkpoint mechanism. Keep the original
// checkpoint, player pose and look controls even on interruption.
function captureGame(){
  const park=greybox.parkSave,testing=park.testing,stop=park.stop,actor={...player};
  const look=()=>[cx,cy,cz,angle,targetAngle,pitch,targetPitch,cameraDistance];
  const prior=look(),state={health,protection,waterClock,airborne,flight,safeSpot,accumulator};
  return ()=>{
    if(testing)startTest(testing);
    else{park.resumeSave();greybox.active=false;reset('greybox')}
    Object.assign(player,actor);
    [cx,cy,cz,angle,targetAngle,pitch,targetPitch,cameraDistance]=prior;
    ({health,protection,waterClock,airborne,flight,safeSpot,accumulator}=state);
    previous=0;
    return same(look(),prior)&&park.testing===testing&&park.stop===stop&&demo===greybox&&greybox.active;
  };
}

// Asset jobs can finish between two frames. Compare the last trace event
// by identity (the list rolls over) as well as the loader and program set.
function busy(R,anchor){
  const trace=globalThis.__assetTrace,park=globalThis.joelParkAssets,programs=R.info.programs;
  if(!trace?.events||!park||!programs)throw Error('Open Dev → Performance → Benchmarks for asset telemetry');
  if(trace.failures.length)throw Error('Asset failure');
  if(trace.pending!==0||park.pending!==0)return 'assets pending';
  if(anchor){
    if(anchor.done!==park.done||anchor.event!==trace.events.at(-1))return 'asset activity';
    if(!same(anchor.programs,programs))return 'shader set changed';
  }
}

export async function compare(perf,placeAtPool,placeAtLowerPool){
  const R=perf.renderer,gl=R.getContext(),shadow=R.shadowMap,debug=R.debug;
  const backing=()=>gl.drawingBufferWidth+'x'+gl.drawingBufferHeight;
  const viewport=()=>innerWidth+'x'+innerHeight,vp=new Vector4();
  const report={mode:'wavewalls',schema:1,build:buildVersion,ua:navigator.userAgent,flags:location.search,
    viewport:viewport(),backing:backing(),viewport_xywh:R.getViewport(vp).toArray(),dpr:devicePixelRatio,pr:R.getPixelRatio(),
    webgl2:R.capabilities.isWebGL2,precision:R.capabilities.precision,depth_bits:gl.getParameter(gl.DEPTH_BITS),
    aa:gl.getContextAttributes()?.antialias,shadow_type:shadow.type,camera_framing_pct:0,
    orders,window_ms:windowMs,warm_ms:warmMs,shaderErrors:0,glErrors:[],checks:{},results:[],status:'inconclusive',
    note:'A = ordinary, B = certified walls. Live rAF start to start including game steps, view, rendering and pacing. FPS = intervals / total time. Main and shadow counts are separate medians. A/B/A control counts use one presentation outside timing. Flat capped FPS is inconclusive.'};
  const original=flags(),render=R.render,direct=R.renderBufferDirect,depth=shadow.render,draw=view.draw,errorHook=debug.onShaderError;
  const overlay=document.querySelector('#perf-diag'),display=overlay?.style.display;
  const hadActive=Object.hasOwn(perf,'benchActive'),active=perf.benchActive;
  const panel=document.createElement('div'),windows=[],begin=now();
  panel.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:100000;background:#102034ed;color:white;font:13px system-ui;padding:8px;border-radius:8px;pointer-events:none;white-space:nowrap';
  // Match the stationary reference eye (398.1523,22.1367,-2.8713).
  // Hold only the inputs to the regular follow lens. The platform, player,
  // water, light rig, camera solver and full game loop continue to run.
  const overlook={cx:greybox.origin+69.22825,cy:20.97,cz:-2.8713,angle:Math.PI/2,pitch:.13,cameraDistance:9};
  let lensInputs=overlook;
  const fixed=s=>draw.call(view,Object.assign(s,lensInputs));
  const listeners=[[document,'visibilitychange'],[window,'pagehide'],[window,'resize'],[gl.canvas,'webglcontextlost']];
  let saved,restore,request,timer,rejectFrame,interruption,scene,camera,submit,anchor;
  let stage='setup',upper=true;
  function interrupt(e){
    interruption=Error(e?.type||'timeout');
    rejectFrame?.(interruption);
  }
  function guard(){
    if(interruption)throw interruption;
    if(document.hidden||paused||gl.isContextLost()||R.getContext()!==gl||greybox.parkSave.testing!=='floats')throw Error('Game interrupted');
    if(backing()!==report.backing||viewport()!==report.viewport||R.getPixelRatio()!==report.pr||devicePixelRatio!==report.dpr||
       !R.getViewport(vp).equals(initialViewport)||R.getRenderTarget()||R.getScissorTest()||!R.info.autoReset||
       !shadow.enabled||shadow.type!==report.shadow_type||!shadow.autoUpdate)throw Error('Rendering settings changed');
    if(report.shaderErrors||fallback())throw Error('Shader error or Wave fallback');
    if(!same(flags(),original)||globalThis.__benchCameraFraming!==0)throw Error('Flags changed');
    if(anchor){
      const reason=busy(R,anchor);
      if(reason)throw Error(reason);
      if(!full())throw Error('Wave GPU inactive');
    }
  }
  const initialViewport=vp.clone();
  const pending=()=>({assets_pending:globalThis.__assetTrace?.pending??null,park_pending:globalThis.joelParkAssets?.pending??null});
  function checkGL(){
    const code=gl.getError();
    if(code!==gl.NO_ERROR){report.glErrors.push(code);throw Error('WebGL error '+code)}
  }
  async function next(){
    const stamp=await new Promise((resolve,reject)=>{
      rejectFrame=reject;
      request=requestAnimationFrame(resolve);
    });
    rejectFrame=null;
    guard();
    return stamp;
  }
  // Actual r160 resets main counters after shadows. Observe shadow deltas
  // inside the existing gate. Never replace the installed Wave recovery.
  function present(mode){
    const row={shadow_calls:0,shadow_triangles:0,certified:false,omitted:0};
    if(R.renderBufferDirect!==direct)throw Error('Unexpected submission wrapper');
    shadow.render=function(...args){
      const i=R.info.render,c=i.calls,t=i.triangles;
      const result=depth.apply(this,args);
      row.shadow_calls+=i.calls-c;row.shadow_triangles+=i.triangles-t;
      return result;
    };
    try{
      if(submit)submit(camera,mode==='B',render,row);
      else render.call(R,scene,camera);
      row.calls=R.info.render.calls;row.triangles=R.info.render.triangles;
    }finally{shadow.render=depth}
    if(R.renderBufferDirect!==direct)throw Error('Submission wrapper leaked');
    if(!counts(row).every(x=>Number.isFinite(x)&&x>0))throw Error('Missing draw counters');
    if(anchor&&!same(pose(camera),anchor.camera))throw Error('Camera changed');
    return row;
  }
  // One synchronous, ordinary frame per rAF. Leave no draw hook installed
  // while awaiting the next callback, including during backgrounding.
  function live(stamp,mode='A'){
    let row;
    R.render=function(s,c){
      if(row||scene&&scene!==s||camera&&camera!==c)throw Error('Unexpected camera or render');
      scene=s;camera=c;row=present(mode);
    };
    view.draw=fixed;
    try{frame(stamp)}finally{
      cancelAnimationFrame(frameRequest);
      R.render=render;view.draw=draw;
    }
    if(!row)throw Error('No live render');
    guard();
    if(mode==='B'&&(!row.certified||!row.omitted))throw Error('No certified upper omissions');
    return row;
  }
  async function settle(minimum,limit){
    const start=now();
    let quiet,frames=0,reason;
    do{
      live(await next());
      reason=busy(R,quiet);
      if(!reason&&R.info.programs.some(p=>p.isReady?.()===false))reason='shader compile';
      if(!reason&&!full())reason='Wave GPU inactive';
      if(reason){quiet=null;frames=0;continue}
      quiet??={since:now(),done:joelParkAssets.done,event:globalThis.__assetTrace.events.at(-1),programs:R.info.programs.slice()};
      if(++frames>=12&&now()-quiet.since>=850&&now()-start>=minimum){
        anchor={...quiet,camera:pose(camera)};
        guard();checkGL();
        return {elapsed_ms:round(now()-start),quiet_ms:round(now()-quiet.since),programs:quiet.programs.length,
          assets_done:quiet.done,...pending()};
      }
    }while(now()-start<limit);
    throw Error(reason||'No quiet interval');
  }
  function check(label){
    const A=present('A'),B=present('B'),restored=present('A');
    const equal=same(counts(A),counts(restored))&&same(counts(A).slice(2),counts(B).slice(2));
    const passed=equal&&(upper?B.certified&&B.omitted>0&&A.calls-B.calls===B.omitted&&B.triangles<A.triangles:
      !B.certified&&!B.omitted&&same(counts(A),counts(B)));
    report.checks[label]={eye:camera.position.toArray(),camera_world_projection:anchor.camera,A,B,restored,passed};
    guard();checkGL();
    if(!passed)throw Error('Unmatched '+label+' control');
  }
  try{
    saved=save();
    const q=new URLSearchParams(location.search);
    if(q.get('dev')!=='1'||!q.has('perf')||!q.has('bench')||q.get('sweep')!=='1'||
       q.has('shadows')||perf.pr!==undefined||perf.aa!==undefined||perf.shadow!==undefined||hideSlides||
       globalThis.__benchOff||globalThis.__waveProf||globalThis.__waveTerrainPilot===false)
      throw Error('Use standard Dev → Performance → Benchmarks');
    if(paused||active||document.hidden||globalThis.joelTitle?.active||demo!==greybox||!greybox.active||!health||scout||fitting||speaker)
      throw Error('Start in active Benchmarks');
    if(gl.isContextLost()||!report.webgl2||report.precision!=='highp'||!(report.depth_bits>=24)||
       !report.aa||!shadow.enabled||shadow.type!==PCFSoftShadowMap||!shadow.autoUpdate||!R.info.autoReset||
       R.getPixelRatio()!==Math.min(devicePixelRatio,1.5)||R.getRenderTarget()||R.getScissorTest()||
       gl.drawingBufferWidth<640||gl.drawingBufferHeight<360||!globalThis.__waveFullGPU||!globalThis.__waveGPU||fallback()){
      report.status='unsupported';throw Error('Requires standard full GPU Wave, highp WebGL2, AA, soft shadows and 24-bit depth');
    }
    checkGL();busy(R);
    restore=captureGame();
    cancelAnimationFrame(frameRequest);
    perf.benchActive=true;
    if(overlay)overlay.style.display='none';
    debug.onShaderError=function(...args){report.shaderErrors++;return errorHook?.apply(this,args)};
    for(const [target,name] of listeners)target.addEventListener(name,interrupt);
    timer=setTimeout(interrupt,43000);
    panel.textContent='Wave walls · settling · hands off';
    document.body.appendChild(panel);
    stage='upper';
    startTest('floats');placeAtPool();protection=60;previous=accumulator=0;
    report.settle=await settle(3000,15000);
    if(Math.hypot(camera.position.x-greybox.origin-78.1523,camera.position.y-22.1367,camera.position.z+2.8713)>.01)
      throw Error('Unexpected overlook');
    // A short landscape viewport can miss the original safety floor by
    // less than one pixel. Report that case without changing the backing.
    const lens=camera.projectionMatrix.elements;
    report.projected_scale=[initialViewport.z*report.pr*lens[0],initialViewport.w*report.pr*lens[5]];
    if(report.projected_scale.some(x=>x<1100)){
      report.status='unsupported';throw Error('Viewport below the certified scale. Try full screen.');
    }
    report.shadow_maps=scene.children.filter(o=>o.isDirectionalLight&&o.castShadow).map(o=>o.shadow.mapSize.toArray());
    submit=bindOverlook(R,scene,greybox.origin);
    check('upper');
    for(const [i,mode] of [...orders.join('')].entries()){
      const order=orders[Math.floor(i/4)],rows=[];
      stage=order+' '+(i+1)+'/8 '+mode;
      panel.textContent='Wave walls · '+stage+' · hands off';
      const warm=now();
      let stamp=await next();
      do{
        live(stamp,mode);
        stamp=await next();
      }while(now()-warm<warmMs);
      const start=now(),clock=waterClock;
      let at=start;
      do{
        const row=live(stamp,mode);
        stamp=await next();
        const end=now();
        row.gap=end-at;at=end;
        rows.push(row);
      }while(at-start<windowMs);
      if(rows.length<20||waterClock<=clock)throw Error('Insufficient live samples');
      windows.push({mode,rows});
      report.results.push({order,mode,start_ms:round(start-begin),backing:backing(),...pending(),wave_full_active:full(),
        camera_matched:same(pose(camera),anchor.camera),flags_matched:same(flags(),original),
        simulation_s:round(waterClock-clock),...summarize(rows)});
      // This callback closes the last interval. Keep rendering between
      // windows, without charging the transition to either sample.
      live(stamp,mode);
    }
    check('upper_end');
    stage='lower';panel.textContent='Wave walls · shoreline control';
    upper=false;anchor=null;
    startTest('floats');placeAtLowerPool();protection=60;previous=accumulator=0;
    // Preserve the historical beach eye, including the shortcut's 3 cm
    // clearance. The actor still settles onto the slope during warmup.
    lensInputs={cx,cy,cz,angle,pitch,cameraDistance};
    report.lower_settle=await settle(1700,5500);
    if(Math.hypot(camera.position.x-greybox.origin-17.95462,camera.position.y-10.44664,camera.position.z-4.07493)>.01)
      throw Error('Unexpected shoreline');
    check('lower');
    report.status='complete';
  }catch(e){
    report.stopped=stage+' · '+e.message;
  }finally{
    if(restore){
      clearTimeout(timer);cancelAnimationFrame(request);
      for(const [target,name] of listeners)target.removeEventListener(name,interrupt);
      debug.onShaderError=errorHook;
      if(hadActive)perf.benchActive=active;else delete perf.benchActive;
      if(overlay)overlay.style.display=display;
      panel.remove();
      try{report.game_restored=restore()}catch(e){report.game_restored=false;report.stopped='Restore · '+e.message}
      frameRequest=requestAnimationFrame(frame);
    }
    report.elapsed_ms=round(now()-begin);
    Object.assign(report,pending());
    report.asset_failures=globalThis.__assetTrace?.failures?.length??null;
    report.gpuFallback=fallback();report.wave_full_active=full();
    report.flagsUnchanged=same(flags(),original);
    report.hooksRestored=R.render===render&&view.draw===draw&&R.renderBufferDirect===direct&&
      shadow.render===depth&&debug.onShaderError===errorHook&&perf.benchActive===active;
    try{report.saveUnchanged=save()===saved}catch{report.saveUnchanged=false}
    if(!report.saveUnchanged||!report.hooksRestored||!report.flagsUnchanged||report.game_restored===false){
      report.status='inconclusive';report.stopped??='Check storage, flags and restoration';
    }
  }
  if(report.status==='complete'){
    report.paired=orders.map((order,i)=>({order,...pair(windows.slice(4*i,4*i+4))}));
    report.pooled=pair(windows);
  }
  return report;
}

export function format(report){
  const head='Wave Pool walls · Duo A/B · '+report.status+'\n'+
    report.build+' · '+report.backing+' · '+(report.saveUnchanged?'save unchanged':'check save')+'\n';
  if(!report.pooled)return head+report.stopped+'\nNo comparison. Copy JSON for details.\n';
  const {A,B,throughput_change_pct}=report.pooled;
  const line=(label,a,b)=>label.padEnd(16)+String(a).padStart(12)+String(b).padStart(12)+'\n';
  return head+'\n'+line('ABBA / BAAB','A off','B on')+
    line('Live FPS',A.throughput_fps,B.throughput_fps)+
    ['median','p95','p99'].map(k=>line(k+' ms',A.frame_ms[k],B.frame_ms[k])).join('')+
    line('Main calls',A.calls,B.calls)+line('Main tris',A.triangles,B.triangles)+
    line('Shadow calls',A.shadow_calls,B.shadow_calls)+line('Shadow tris',A.shadow_triangles,B.shadow_triangles)+
    '\nFPS change '+throughput_change_pct+'% · capped FPS can hide costs\n'+
    'Upper and shoreline controls passed.\n';
}
