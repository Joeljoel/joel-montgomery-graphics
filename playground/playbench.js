// Private opt-in. One hub attempt per page. Times are monotonic milliseconds.
import {copyDiagnostic} from './perf-copy.js?v=0.855.0-dev';
const HZ=120, LIMIT=HZ*90, INTERVAL=60, CAP=36000, TOP=24;
const tokens=['KeyW','KeyA','KeyS','KeyD','Space','KeyF','ShiftLeft','ControlLeft'];
const schema='plaza-opening/1';
const now=()=>performance.now(), ms=v=>Math.round(v*100)/100;
const query=new URLSearchParams(globalThis.location?.search);
const startProgramTrace=query.get('playbench')==='manual'&&query.get('dev')==='1'&&
  query.has('perf')&&query.get('programs')==='1'?(await import('./program-trace.js?v=0.1494.0-dev')).startProgramTrace:null;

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
function trace(R,manual,ridge){
  const start=now(),initial=settings(R),gaps=new Float64Array(CAP),worst=[],tasks=[];
  const programs=ridge?ridge.startProgramTrace(R,null,ridge.createBufferCounters):manual&&startProgramTrace?.(R);
  if(ridge&&!programs)throw Error('Renderer trace unavailable');
  const submissions=ridge?[]:null;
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
    if(programs)last.state.programFrame.nextGapMs=dt;
    if(ridge)submissions.at(-1).nextGapMs=ms(dt);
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
      if(programs)programs.begin();
      frame={t,steps:0,sim:0,submit:0};
    },
    idle(){if(last)pauses++;last=frame=null},
    sim(dt){if(frame){frame.steps++;frame.sim+=dt}},
    submit(dt){if(frame)frame.submit+=dt},
    end(n){
      frame.n=n;frame.state=context();frame.end=now();last=frame;frame=null;
      if(programs){
        const pf=last.state.programFrame=programs.end(last.submit,greybox.club);
        if(ridge)submissions.push({seq:pf.seq,step:n,steps:last.steps,renderSubmitCPU:ms(last.submit),
          nextGapMs:null,bufferData:pf.gl.bufferData?.calls??0,bytes:pf.bytes,unknown:pf.unknown,
          linkProgram:pf.gl.linkProgram?.calls??0});
        if(pf.added){pf.xyz=last.state.xyz;pf.pending=last.state.pending}
      }
      return samples===CAP;
    },
    finish(){
      if(programs)programs.stop();
      if(observer){entries(observer.takeRecords());observer.disconnect()}
      return {elapsed:ms(now()-start),pauses,visibility:document.visibilityState,initial,final:settings(R),
        ...ridge&&{submissions,programTrace:programs.report()},
        ...manual&&startProgramTrace&&{programTrace:programs?.report()??null},
        gaps:summarize(gaps.subarray(0,samples)),worst:worst.map(w=>({...w,gap:ms(w.gap)})),
        longTasks:observer?tasks:null,assets:!!globalThis.__assetTrace,
        note:'ms from start. rAF callback starts, excluding pause. Prior callback update includes step CPU and all non-submit work. Submit is CPU wall time, no GPU timing. Long tasks first 64 or null.'};
    }
  };
}

// Private input fixture. This has no paste schema or planner overrides.
function ridgeRun(startProgramTrace,createBufferCounters){
  if(typeof createBufferCounters!=='function')throw Error('Missing buffer counters. Reload hub.');
  const holds={"0":"WD","90":"W","245":"WJ","330":"WA","455":"W","600":"WJ","700":"W","850":"WA","990":"W","1100":"WC","1250":"D","1430":"SD","1550":"D","1650":"DJ","1750":"D","1810":"DJ","1840":"D","1860":"DJ","1905":"","2060":"W","2220":"WJ","2300":"W","2410":"WJ","2500":"W","2540":""}
  const events=[]
  let prev=''
  const key=k=>({J:'Space',C:'ControlLeft'}[k]||'Key'+k)
  for(let i=0;i<2640;i++){
   if(i in holds){
    for(const k of prev)if(!holds[i].includes(k))events.push([i,key(k),0])
    for(const k of holds[i])if(!prev.includes(k))events.push([i,key(k),1])
    prev=holds[i]
   }
   if(i>=1920&&i<2040)events.push([i,Math.PI/.72,.48])
  }

  // Step, local XYZ, yaw, health, flight, airborne, stop, test, death, held count, net side, contact.
  const expected=[
    [0,-112,22,-60,0,3,'ordinary',false,'terrace','pond',false,0,0,false],
    [120,-108.985,22,-64.067,0,3,"ordinary",false,"terrace","pond",false,1,0,false],
    [240,-108.977,22,-69.764,0,3,"ordinary",false,"terrace","pond",false,1,0,false],
    [360,-109.562,22.063,-75.222,0,3,"ordinary",false,"terrace","pond",false,2,0,false],
    [480,-113.174,21.295,-79.425,0,3,"float",false,"terrace","pond",false,1,0,false],
    [600,-113.355,21.318,-81.056,0,3,"float",false,"terrace","pond",false,1,0,false],
    [720,-113.355,21.783,-85.365,0,3,"ordinary",true,"terrace","pond",false,1,0,false],
    [840,-113.355,21.321,-90.245,0,3,"float",false,"terrace","pond",false,1,0,false],
    [960,-115.603,21.32,-93.818,0,3,"float",false,"terrace","pond",false,2,0,false],
    [1080,-117.046,21.32,-97.72,0,3,"float",false,"terrace","pond",false,1,0,false],
    [1200,-116.342,19.788,-103.624,0,3,"submerged",false,"terrace","pond",false,2,1,false],
    [1320,-113.829,22.437,-106.763,0,3,"rebound",true,"terrace","pond",false,1,1,false],
    [1440,-108.958,21.325,-106.733,0,3,"float",false,"terrace","pond",false,2,1,false],
    [1560,-105.562,21.32,-104.058,0,3,"float",false,"terrace","pond",false,1,1,false],
    [1680,-101.098,22.742,-103.607,0,3,"ordinary",true,"terrace","pond",false,2,1,false],
    [1800,-98.167,22,-103.605,0,3,"ordinary",false,"terrace","pond",false,1,1,false],
    [1920,-96.29,25.363,-103.605,0,3,"double",true,"terrace","pond",false,0,1,false],
    [2040,-94.611,23.816,-103.605,-2.93,3,"ordinary",false,"terrace","pond",false,0,1,true],
    [2160,-94.603,22,-99.239,-3.142,3,"ordinary",false,"terrace","pond",false,1,1,true],
    [2280,-94.603,23.606,-93.539,-3.142,3,"ordinary",true,"terrace","pond",false,2,1,false],
    [2400,-94.603,22,-87.839,-3.142,3,"ordinary",false,"terrace","pond",false,1,1,false],
    [2520,-94.603,22.215,-82.139,-3.142,3,"ordinary",false,"terrace","pond",false,1,1,false],
    [2640,-94.603,22.126,-80.941,-3.142,3,"ordinary",false,"terrace","pond",false,0,1,false]
  ];
  const checkpoints=[];
  function validate(n){
    const d=greybox,r=d.hillside.reeds,p=player;
    if(demo!==d||!d.active||d.parkSave.testing!=='pond'||d.parkSave.stop!=='terrace'||
       health!==3||deathRun||scout||speaker||fitting)return 'Left pond play at '+n;
    const contact=!airborne&&r.ridge.contains(p.x,p.z)&&Math.abs(p.y-r.ridge.topAt(p.x,p.z))<.001;
    if(contact!==(n>=1959&&n<=2210))return 'Ridge contact diverged at '+n;
    if(n%HZ)return null;
    const q=v=>+v.toFixed(3);
    const row=[n,q(p.x-d.origin),q(p.y),q(p.z),q(angle),health,flight,airborne,d.parkSave.stop,
      d.parkSave.testing,deathRun!==null,keys.size,r.side(p.x,p.z),contact];
    checkpoints.push(row);
    if(row.some((v,i)=>v!==expected[n/HZ][i]))return 'Pond checkpoint diverged at '+n;
    return null;
  }
  return {events,steps:2640,checkpoints,validate,startProgramTrace,createBufferCounters};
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
export function installPlaybench(hub,R,host){
  if(!R)throw Error('Playbench requires the perf renderer');
  const panel=hub?document.createElement('div'):host,btn=document.createElement('button');
  panel.replaceChildren();
  if(hub)panel.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:100003;background:#102c40ed;color:white;padding:5px;border-radius:9px;font:13px system-ui;max-width:88vw;max-height:80vh;overflow:auto;pointer-events:auto;text-align:center';
  const button=(b,label,go)=>{
    b.type='button';b.textContent=label;b.onclick=go;
    if(hub)b.style.cssText='position:static;display:inline-block;width:auto;height:auto;min-height:44px;padding:8px;margin:2px;color:white;background:#16577a;border:1px solid #63c9ed;border-radius:6px;font:600 13px system-ui;touch-action:manipulation';
    panel.append(b);
  };
  const pad=hub?globalThis.joelDev.runnerPad(panel):null;
  const leave=()=>button(document.createElement('button'),'Return to regular game',globalThis.joelDev.exit);
  if(hub){
    for(const type of ['pointerdown','pointerup','touchstart','touchend','click','wheel'])panel.addEventListener(type,e=>e.stopPropagation());
    document.body.append(panel);
  }
  function focusAction(){
    if(hub||pauseMenu.open&&panel.getClientRects().length&&!speaker&&!replayPreview&&
       (panel.contains(document.activeElement)||document.activeElement===document.body))btn.focus();
  }
  let finish=null,report=null,recorded=null,used=false;
  const api=globalThis.__playbench={get recording(){return !!finish},get report(){return report},get route(){return recorded},
    stop:()=>finish?.(),start:text=>start(text)};
  function copy(data,b){return copyDiagnostic(JSON.stringify(data),b,panel,'Copied')}
  function start(text,bundled=false,ridge=null){
    if(finish||hub&&used||document.hidden)return false;
    const replay=hub&&(!!ridge||text!=null);
    const route=ridge??(hub?(replay?readRoute(text,bundled?'0.1406.0-dev':buildVersion):{schema,build:buildVersion,hz:HZ,steps:0,checks:[],events:[],plans:[]}):null);
    // Only the private import below may cross builds. Reject asset mix-ups before playback.
    // The release manifest pins the bytes. Gameplay still has to pass every check.
    if(bundled&&(routeLabel(route)!=='3967b898'||route.steps!==1489||route.events.length!==20||
        route.plans.length!==680||route.checks.length!==26))throw Error('Unexpected bundled fight');
    if(hub&&(demo!==greybox||!greybox.evac.startersPending||greybox.evac.mask!==0||greybox.evac.groups!==0||greybox.parkSave.stop!=='hub'||greybox.parkSave.testing!=='plaza'||health!==3||protection||!paused||keys.size))
      throw Error('Unclean start. Reload hub.');
    if(ridge&&(!playHub||!isolatedGame||canyonMode||frameRequest||physicalKeys.size||deathRun||
       player.x-greybox.origin!==0||player.y!==8||player.z!==20||angle!==0||ridge.events.length!==150))
      throw Error('Unclean ridge start. Reload hub.');
    const original={frame:globalThis.frame,step:globalThis.step,render:R.render,plan:greybox.bruiser.advanceRoutes};
    const abort=new AbortController(),signal=abort.signal;
    const stats=trace(R,!hub,ridge),pending=[];
    let experiment=null;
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
      if(ridge){
        problem=ridge.validate(n);
        if(paused||document.hidden)problem??='Paused or hidden';
        if(problem||n===route.steps){done=true;paused=true}
        return;
      }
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
      experiment?.restore();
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
      if(ridge){
        if(n!==2640||event!==150||ridge.checkpoints.length!==23)problem??='Incomplete ridge replay';
        if(result.programTrace.missing.some(k=>k==='linkProgram'||k==='bufferData')||
           result.programTrace.cacheChanged||result.submissions[0]?.step!==0)problem??='Incomplete renderer trace';
      }else if(hub&&!problem){
        if(replay&&(n!==route.steps||check!==route.checks.length||event!==route.events.length||plan!==route.plans.length))
          problem='Incomplete replay';
        else if(!evidence.spin||evidence.travel<1||!evidence.hunters)problem='Need movement, spin and pursuing enemies';
        else if(!replay){route.steps=n;recorded=route}
      }
      if(hub){
        evidence.travel=ms(evidence.travel);
        evidence.defeat=!!(greybox.evac.mask||greybox.evac.groups);
      }
      if(bundled&&!problem&&(evidence.damage!==1||evidence.hunters!==11||health!==2))problem='Unexpected fight outcome';
      report={build:buildVersion,ua:navigator.userAgent,mode:hub?replay?'replay':'record':'manual',valid:!problem,problem,
        steps:n,...result,...ridge&&{scenario:'battery-pond-ridge',prewarm:!!ridge.experiment,
          ...experiment&&{ridgeProof:experiment.report()},complete:!problem,eventsConsumed:event,
          checkpoints:ridge.checkpoints,end:context(),counterNote:'Frame-ending step. Logical bufferData bytes exclude bufferSubData. nextGapMs follows the same CPU submission.'},
        ...replay&&!ridge&&{complete:!problem,recordedBuild:route.build,bundled,
          eventsConsumed:event,plansConsumed:plan},...hub&&!ridge&&{routeId:route.steps?routeLabel(route):null,evidence,divergence,
          combatConfirmed:evidence.defeat||evidence.damage>0,checks:replay?check:route.checks.length,
          planner:replay?'Recorded operations per simulation boundary, independent of display cadence':'Live 2 ms slices',
          end:context()}};
      panel.replaceChildren();
      panel.append(problem?'Invalid · '+problem:report.mode+' · '+n+' steps');
      if(experiment)panel.append(' · '+report.ridgeProof.status+' · '+report.ridgeProof.submitted+' submissions');
      button(btn,'Copy JSON',()=>copy(report,btn));
      if(recorded){
        const b=document.createElement('button');
        button(b,'Copy route',()=>copy(recorded,b));
      }
      button(document.createElement('button'),hub?'Fresh hub':'New trace',()=>hub?location.reload():start());
      if(hub){leave();pad(true)}
      focusAction();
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
        if(ridge&&(deathRun||scout||speaker||fitting||health!==3||greybox.parkSave.testing!=='pond'))
          return stop('Left pond play at '+n);
        stats.begin(t);
        experiment?.begin(raf);
        original.frame(raf);
        if(experiment&&!done&&!problem&&!paused&&finish===stop&&greybox.parkSave.testing==='pond')experiment.tick(n);
        if(stats.end(n)||done||problem)stop();
      }catch(e){stop(String(e));throw e}
    }
    pad?.(false);used=true;finish=stop;report=recorded=null;
    try{
      panel.replaceChildren();
      button(btn,hub?(replay?'Abort replay':'Stop recording · Esc'):'Stop + copy',()=>{
        const result=stop();if(!hub&&result)copy(result,btn);
      });
      if(hub)btn.blur();
      else{panel.append('Recording during play · pause to stop');focusAction()}
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Hidden')},{signal});
      window.addEventListener('pagehide',()=>stop('Page left'),{signal});
      canvas.addEventListener('webglcontextlost',()=>stop('WebGL context lost'),{signal});
      globalThis.frame=frame;globalThis.step=step;
      R.render=function(...args){
        const t=now();
        try{return original.render.apply(this,args)}finally{stats.submit(now()-t);experiment?.rendered(args[0],args[1])}
      };
      if(hub){
        if(ridge){
          startTest('pond');
          problem=ridge.validate(0);
        }else{
          verify();
          if(!problem)greybox.bruiser.advanceRoutes=planSlice;
        }
        if(problem)return stop();
        if(ridge?.experiment)experiment=ridge.experiment(R);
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
    button(btn,'Start live trace',()=>start());
    return;
  }
  const input=document.createElement('textarea'),status=document.createElement('div');
  input.placeholder='Paste route JSON';input.setAttribute('aria-label',input.placeholder);input.maxLength=1500000;
  input.style.cssText='display:block;width:96%;height:42px;margin:auto;font:16px monospace;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default';
  panel.append('Hub combat replay · unsaved');
  button(document.createElement('button'),'Run recorded fight',async()=>{
    try{
      const {default:recordedRoute}=await import('./playbench-hub-route.js?v=0.1406.0-dev');
      start(JSON.stringify(recordedRoute),true);
    }catch(e){status.textContent=e.message}
  });
  button(document.createElement('button'),'Battery Pond ridge turn · 22 s',async()=>{
    try{
      const [{startProgramTrace},{createBufferCounters}]=await Promise.all([
        import('./program-trace.js?v=0.1494.0-dev'),import('./upload-trace.js?v=0.1520.0-dev')
      ]);
      start(null,false,ridgeRun(startProgramTrace,createBufferCounters));
    }catch(e){status.textContent=e.message}
  });
  if(playHub&&isolatedGame)button(document.createElement('button'),'Battery Pond ridge turn · 22 s + prewarm',async()=>{
    try{
      const [{startProgramTrace},{createBufferCounters},{experiment}]=await Promise.all([
        import('./program-trace.js?v=0.1494.0-dev'),import('./upload-trace.js?v=0.1520.0-dev'),
        import('./ridge-experiment.js?v=1')
      ]);
      const route=ridgeRun(startProgramTrace,createBufferCounters);
      route.experiment=experiment;
      start(null,false,route);
    }catch(e){status.textContent=e.message}
  });
  panel.append(document.createElement('br'));
  panel.append('Optional: record with keyboard + right drag · 90 s max');
  button(btn,'Record',()=>{try{start()}catch(e){status.textContent=e.message}});
  panel.append(input);
  button(document.createElement('button'),'Replay',()=>{
    try{api.start(input.value)}catch(e){status.textContent=e.message}
  });
  status.setAttribute('role','status');panel.append(status);leave();pad(true);
}
