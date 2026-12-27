// Private opt-in. One hub attempt per page. Times are monotonic milliseconds.
import {copyDiagnostic} from './perf-copy.js?v=0.855.0-dev';
const HZ=120, LIMIT=HZ*90, INTERVAL=60, CAP=36000, TOP=24;
const tokens=['KeyW','KeyA','KeyS','KeyD','KeyQ','Space','KeyF','ShiftLeft','ControlLeft'];
const schema='plaza-opening/1';
const now=()=>performance.now(), ms=v=>Math.round(v*100)/100;

export function summarize(gaps){
  const a=gaps.slice().sort((x,y)=>x-y);
  const pct=p=>a.length?ms(a[Math.ceil(p*a.length)-1]):null;
  return {samples:a.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),
    over_ms:Object.fromEntries([18,25,33,50,100].map(t=>[t,a.reduce((n,v)=>n+(v>t),0)]))};
}

// Only ordered, whitelisted controls and bounded work counts. State is comparison-only.
export function readRoute(text,build){
  if(typeof text!=='string'||text.length>1500000)throw Error('Route too large');
  const r=JSON.parse(text),int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  if(r?.schema!==schema||r.build!==build||r.hz!==HZ||!int(r.steps,LIMIT)||!r.steps||
    !Array.isArray(r.events)||r.events.length>16000||!Array.isArray(r.plans)||r.plans.length>LIMIT||
    !Array.isArray(r.checks)||r.checks.length!==1+Math.ceil(r.steps/INTERVAL))throw Error('Invalid route or build');
  let prev=0,count=0;
  for(const row of r.events){
    if(!Array.isArray(row)||row.length!==3)throw Error('Invalid edge');
    const [n,k,v]=row;
    count=n===prev?count+1:1;
    if(!int(n,r.steps-1)||n<prev||count>64||!(tokens.includes(k)&&(v===1||v===0)||
       Number.isFinite(k)&&Number.isFinite(v)&&Math.abs(k)<=8192&&Math.abs(v)<=8192))throw Error('Invalid control');
    prev=n;
  }
  prev=0;
  for(const row of r.plans){
    if(!Array.isArray(row)||row.length!==2||!int(row[0],r.steps)||row[0]<=prev||!int(row[1],256)||!row[1])
      throw Error('Invalid planner slice');
    prev=row[0];
  }
  for(const [i,c] of r.checks.entries())if(c?.step!==Math.min(i*INTERVAL,r.steps)||typeof c.state!=='string'||c.state.length>4096)
    throw Error('Invalid checkpoint');
  return r;
}

// Local comparison label only. Compute outside the measured callbacks.
function routeLabel(r){
  const text=JSON.stringify([r.schema,r.build,r.steps,r.events,r.plans,r.checks]);
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
function settings(R){
  const gl=R.getContext();
  return {backing:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:[innerWidth,innerHeight],
    dpr:devicePixelRatio,pixelRatio:R.getPixelRatio(),antialias:gl.getContextAttributes()?.antialias,
    shadows:R.shadowMap.enabled,shadowType:R.shadowMap.type,framing:cameraFraming,
    distance:distanceSlider.value,waveGPU:!!greybox.pools?.wave?.waves?.opticsPilot?.fullActive?.()};
}
function context(){
  const d=demo?.active?demo:null,b=d?.bruiser;
  let alive=0,hunting=0,plazaAlive=0;
  for(const e of enemies)if(!e.dead&&!e.cleared){alive++;if(e.starter)plazaAlive++;if(e.hunting)hunting++}
  return {visibility:document.visibilityState,region:d?.greybox&&d.inPlaza(player)?'plaza':d?.parkSave?.stop??checkpoint,
    xyz:[player.x-(d?.origin??0),player.y,player.z].map(ms),health,flight,attack:attack>0,alive,hunting,plazaAlive,
    combat:!!(d?.greybox&&underPressure(d)),plaza:[d?.evac?.mask,d?.evac?.groups],boss:b?.phase,hits:b?.hits,
    pending:globalThis.__assetTrace?.pending??null,parkPending:globalThis.joelParkAssets?.pending??null,
    backing:[canvas.width,canvas.height]};
}
function fingerprint(){
  const d=greybox,b=d.bruiser,q=x=>Math.round(x*1000);
  const bots=list=>list.map(e=>e.dead?null:[q(e.x-d.origin),q(e.y),q(e.z),+!!e.hunting,q(e.stun||0),q(e.alert||0),
    e.escortGun?.projectiles.length??0]);
  return JSON.stringify({player:[player.x-d.origin,player.y,player.z,player.vx,player.vy,player.vz,player.face,
    angle,pitch,targetAngle,targetPitch,attack,slide,protection,dazed].map(q),health,flight,airborne,held:[...keys],
    stop:d.parkSave.stop,mask:d.evac.mask,groups:d.evac.groups,bots:bots(d.starters),
    boss:[b.phase,b.hits,b.chargeIndex,b.chargeSerial,q(b.age||0),q(b.x),q(b.z)],backup:bots(b.backup)});
}

// Attribute start-to-start gaps to the preceding callback, including its submit.
// Keep only the worst contexts. Sort the full numeric sample once, after stop.
function trace(R){
  const start=now(),initial=settings(R),gaps=new Float64Array(CAP),worst=[],tasks=[];
  let samples=0,last=null,observer=null,pauses=0,frame=null;
  const entries=list=>{
    for(const e of list)if(e.startTime>=start&&tasks.length<64)tasks.push({at:ms(e.startTime-start),ms:ms(e.duration)});
  };
  try{
    if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
      observer=new PerformanceObserver(list=>entries(list.getEntries()));
      observer.observe({entryTypes:['longtask']});
    }
  }catch{observer=null}
  function gap(t){
    const dt=t-last.t;
    gaps[samples++]=dt;
    if(worst.length===TOP&&dt<=worst.at(-1).gap)return;
    const assets=globalThis.__assetTrace?.events,work=[];
    for(let i=(assets?.length??0)-1;i>=0&&work.length<6;i--){
      const a=assets[i];
      if(a.end<last.t)break;
      if(a.phase!=='fetch+decode'&&a.start<=t)work.push([a.name,a.phase,ms(a.ms)]);
    }
    worst.push({at:ms(last.t-start),gap:dt,afterCallback:ms(t-last.end),callback:ms(last.end-last.t),
      steps:last.steps,step:last.n,simulationMs:ms(last.n*1000/HZ),stepCPU:ms(last.sim),
      updateCPU:ms(last.end-last.t-last.submit),renderSubmitCPU:ms(last.submit),...last.state,assetWork:work});
    worst.sort((a,b)=>b.gap-a.gap);
    if(worst.length>TOP)worst.pop();
  }
  return {
    begin(t){
      if(last)gap(t);
      frame={t,steps:0,sim:0,submit:0};
    },
    idle(){if(last)pauses++;last=frame=null},
    sim(dt){if(frame){frame.steps++;frame.sim+=dt}},
    submit(dt){if(frame)frame.submit+=dt},
    end(n){
      frame.n=n;frame.state=context();frame.end=now();last=frame;frame=null;
      return samples===CAP;
    },
    finish(){
      if(observer){entries(observer.takeRecords());observer.disconnect()}
      return {elapsed:ms(now()-start),pauses,visibility:document.visibilityState,initial,final:settings(R),
        gaps:summarize(gaps.subarray(0,samples)),worst:worst.map(w=>({...w,gap:ms(w.gap)})),
        longTasks:observer?tasks:null,assets:!!globalThis.__assetTrace,
        note:'ms from start. rAF callback starts, excluding pause. Prior callback update includes step CPU and all non-submit work. Submit is CPU wall time, no GPU timing. Long tasks first 64 or null.'};
    }
  };
}

function hubInput(panel,record,queue,stop,signal){
  const down=new Map();
  function key(e){
    if(e.metaKey||e.altKey)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){if(e.type==='keydown')stop();return}
    if(!record||!e.isTrusted||e.repeat)return;
    const token=JoelBindings.token(e.code);
    if(!tokens.includes(token))return;
    e.preventDefault();
    if(e.type==='keydown'){
      if(![...down.values()].includes(token))queue(token,1);
      down.set(e.code,token);
    }else if(down.delete(e.code)&&![...down.values()].includes(token))queue(token,0);
  }
  const on=(type,handler)=>window.addEventListener(type,handler,{capture:true,signal});
  on('keydown',key);on('keyup',key);
  for(const type of ['pointerdown','pointerup','pointermove','mousedown','mouseup','click','contextmenu','wheel']){
    on(type,e=>{
      if(panel.contains(e.target))return;
      e.stopImmediatePropagation();
      if(type==='contextmenu')e.preventDefault();
      if(record&&type==='pointermove'&&e.isTrusted&&e.pointerType==='mouse'&&e.buttons===2)
        queue(e.movementX,e.movementY);
    });
  }
}

// The classic game script exposes frame and step, as in perf-bench. Keep the
// real accumulator, rAF scheduling, damage, camera and attack controllers.
export function installPlaybench(hub,R){
  if(!R)throw Error('Playbench requires the perf renderer');
  const panel=document.createElement('div'),btn=document.createElement('button');
  panel.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:100003;background:#102c40ed;color:white;padding:5px;border-radius:9px;font:13px system-ui;max-width:88vw;max-height:80vh;overflow:auto;pointer-events:auto;text-align:center';
  const button=(b,label,go)=>{
    b.type='button';b.textContent=label;b.onclick=go;
    b.style.cssText='position:static;display:inline-block;width:auto;height:auto;padding:8px;margin:2px;color:white;background:#16577a;border:1px solid #63c9ed;border-radius:6px;font:600 13px system-ui;touch-action:manipulation';
    panel.append(b);
  };
  for(const type of ['pointerdown','pointerup','touchstart','touchend','click','wheel'])panel.addEventListener(type,e=>e.stopPropagation());
  document.body.append(panel);
  let finish=null,report=null,recorded=null,used=false;
  const api=globalThis.__playbench={get report(){return report},get route(){return recorded},
    stop:()=>finish?.(),start:text=>start(text)};
  function copy(data,b){return copyDiagnostic(JSON.stringify(data),b,panel,'Copied')}
  function start(text){
    if(finish||hub&&used||document.hidden)return false;
    const replay=hub&&text!=null;
    const route=hub?(replay?readRoute(text,buildVersion):{schema,build:buildVersion,hz:HZ,steps:0,checks:[],events:[],plans:[]}):null;
    if(hub&&(demo!==greybox||!greybox.evac.startersPending||greybox.evac.mask!==0||greybox.evac.groups!==0||greybox.parkSave.stop!=='hub'||greybox.parkSave.testing!=='plaza'||health!==3||protection||!paused||keys.size))
      throw Error('Unclean start. Reload hub.');
    const original={frame:globalThis.frame,step:globalThis.step,render:R.render,plan:greybox.bruiser.advanceRoutes};
    const abort=new AbortController(),signal=abort.signal;
    const stats=trace(R),pending=[];
    let n=0,event=0,plan=0,check=0,problem=null,divergence=null,done=false;
    const evidence={travel:0,spin:false,hunters:0,damage:0};
    let x=player.x,z=player.z;
    function verify(){
      const state=fingerprint();
      if(!replay)route.checks.push({step:n,state});
      else{
        const expected=route.checks[check++];
        if(expected?.step!==n||expected.state!==state){
          divergence={step:n,expected,actual:state};problem='Gameplay diverged';
        }
      }
    }
    function step(dt){
      const t=now();
      if(hub){
        if(!replay){
          for(const [k,v] of pending)route.events.push([n,k,v]);
          pending.length=0;
        }
        while(route.events[event]?.[0]===n){
          const [,k,v]=route.events[event++];
          if(typeof k==='number')rotateView(k,v);
          else if(v)press(k);else release(k);
        }
      }
      original.step(dt);
      n++;stats.sim(now()-t);
      if(!hub)return;
      evidence.travel+=Math.hypot(player.x-x,player.z-z);x=player.x;z=player.z;
      evidence.spin||=attack>0;
      evidence.damage=Math.max(evidence.damage,3-health);
      if(n%INTERVAL===0){
        let hunters=0;
        for(const e of greybox.starters)if(!e.dead&&e.hunting)hunters++;
        evidence.hunters=Math.max(evidence.hunters,hunters);
        verify();
      }
      if(replay&&route.plans[plan]?.[0]===n){
        const ops=route.plans[plan++][1];
        if(original.plan(ops)!==ops)problem='Planner diverged at '+n;
      }
      // A manual stop between periodic samples is taken after the last frame's plan.
      if(replay&&n===route.steps&&n%INTERVAL)verify();
      if(!health||deathRun||scout||speaker||fitting||demo!==greybox||greybox.parkSave.testing!=='plaza')problem='Left live hub play';
      // Stop at the exact boundary even inside a multi-step callback.
      if(problem||n===(replay?route.steps:LIMIT)){done=true;paused=true}
    }
    function planSlice(){
      if(replay)return;
      const ops=original.plan();
      if(!ops)return;
      if(!n){problem='Unexpected planner work at start';return}
      // Multiple displays without a physics step are the same boundary.
      const prev=route.plans.at(-1);
      if(prev?.[0]===n){
        prev[1]+=ops;
        if(prev[1]>256)problem='Planner slice overflow';
      }else route.plans.push([n,ops]);
    }
    function stop(reason){
      if(finish!==stop)return;
      finish=null;
      abort.abort();
      globalThis.frame=original.frame;globalThis.step=original.step;R.render=original.render;
      if(hub){
        greybox.bruiser.advanceRoutes=original.plan;
        cancelAnimationFrame(frameRequest);frameRequest=0;paused=true;
        if(!problem&&!reason&&!replay&&n%INTERVAL)verify();
        keys.clear();physicalKeys.clear();clearTouches();endLook();padStop();
        globalThis.joelAudio?.pause?.(true);
      }
      problem??=reason??null;
      const result=stats.finish();
      if(!result.gaps.samples)problem??='No visible frame intervals';
      if(hub&&!problem){
        if(replay&&(n!==route.steps||check!==route.checks.length||event!==route.events.length||plan!==route.plans.length))
          problem='Incomplete replay';
        else if(!evidence.spin||evidence.travel<1||!evidence.hunters)problem='Need movement, spin and pursuing enemies';
        else if(!replay){route.steps=n;recorded=route}
      }
      if(hub){
        evidence.travel=ms(evidence.travel);
        evidence.defeat=!!(greybox.evac.mask||greybox.evac.groups);
      }
      report={build:buildVersion,ua:navigator.userAgent,mode:hub?replay?'replay':'record':'manual',valid:!problem,problem,
        steps:n,...result,...hub&&{routeId:route.steps?routeLabel(route):null,evidence,divergence,
          combatConfirmed:evidence.defeat||evidence.damage>0,checks:replay?check:route.checks.length,
          planner:replay?'Recorded operations per simulation boundary, independent of display cadence':'Live 2 ms slices',
          end:context()}};
      panel.replaceChildren();
      panel.append(problem?'Invalid · '+problem:report.mode+' · '+n+' steps');
      button(btn,'Copy JSON',()=>copy(report,btn));
      if(recorded){
        const b=document.createElement('button');
        button(b,'Copy route',()=>copy(recorded,b));
      }
      button(document.createElement('button'),hub?'Fresh hub':'New trace',()=>hub?location.reload():start());
      return report;
    }
    function frame(raf){
      const t=now();
      if(finish!==stop)return original.frame(raf);
      try{
        if(paused||document.hidden||globalThis.joelTitle?.active){
          stats.idle();
          if(hub||document.hidden)return stop('Paused or hidden');
          return original.frame(raf);
        }
        stats.begin(t);
        original.frame(raf);
        if(stats.end(n)||done||problem)stop();
      }catch(e){stop(String(e));throw e}
    }
    used=true;finish=stop;report=recorded=null;
    try{
      panel.replaceChildren();
      button(btn,hub?(replay?'Abort replay':'Stop recording · Esc'):'Stop + copy',()=>{
        const result=stop();if(!hub&&result)copy(result,btn);
      });
      btn.blur();
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Hidden')},{signal});
      window.addEventListener('pagehide',()=>stop('Page left'),{signal});
      canvas.addEventListener('webglcontextlost',()=>stop('WebGL context lost'),{signal});
      globalThis.frame=frame;globalThis.step=step;
      R.render=function(...args){
        const t=now();
        try{return original.render.apply(this,args)}finally{stats.submit(now()-t)}
      };
      if(hub){
        verify();
        if(problem)return stop();
        greybox.bruiser.advanceRoutes=planSlice;
        hubInput(panel,!replay,(k,v)=>{
          if(pending.length>=64||route.events.length+pending.length>=16000)return stop('Input limit');
          if(typeof k==='number'&&(!Number.isFinite(k+v)||Math.max(Math.abs(k),Math.abs(v))>8192))return stop('Camera limit');
          pending.push([k,v]);
        },()=>stop(),signal);
        window.addEventListener('blur',()=>stop('Focus lost'),{signal});
        paused=false;previous=accumulator=0;
        frameRequest=requestAnimationFrame(frame);
      }
      return true;
    }catch(e){stop(String(e));throw e}
  }
  if(!hub){
    // Keep stop/copy reachable when Escape releases a captured mouse.
    new MutationObserver(()=>{
      (pauseMenu.open?pauseMenu:document.body).append(panel);
    }).observe(pauseMenu,{attributes:true,attributeFilter:['open']});
    button(btn,'Start trace',()=>start());
    return;
  }
  const input=document.createElement('textarea'),status=document.createElement('div');
  input.placeholder='Paste route JSON';input.setAttribute('aria-label',input.placeholder);input.maxLength=1500000;
  input.style.cssText='display:block;width:96%;height:42px;margin:auto;font:16px monospace;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default';
  panel.append('Hub combat replay · unsaved');
  button(document.createElement('button'),'Run recorded fight',async()=>{
    try{
      const {default:recordedRoute}=await import('./playbench-hub-route.js?v=0.1381.0-dev');
      start(JSON.stringify(recordedRoute));
    }catch(e){status.textContent=e.message}
  });
  panel.append(document.createElement('br'));
  panel.append('Optional: record with keyboard + right drag · 90 s max');
  button(btn,'Record',()=>{try{start()}catch(e){status.textContent=e.message}});
  panel.append(input);
  button(document.createElement('button'),'Replay',()=>{
    try{api.start(input.value)}catch(e){status.textContent=e.message}
  });
  panel.append(status);
}
