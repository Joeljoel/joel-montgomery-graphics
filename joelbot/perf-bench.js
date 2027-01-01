import {registry,parkAudit} from './park-sun.js?v=0.1731.0-dev';
import {prepareStoreDoors} from './store-doors.js?v=0.1731.0-dev';
import {copyDiagnostic} from './perf-copy.js?v=0.855.0-dev';
// v0.426 recordable phone benchmark. Opt-in only: ?perf&bench (loaded by perf-diag.js). One Start button, a fixed
// ~80 s route of section shortcuts, fixed-pose holds under the normal fixed-step game loop and water clock (no Photo
// Flight). Checkpoint shortcuts leave the browser save untouched. No screenshots, no network.
// Each stop settles, then measures clean windows: baseline, one-factor variants, baseline again (drift check).
//   <group>:update  skips that group's per-frame presentation update (greybox-view guards via globalThis.__benchOff)
//   <group>:draw    hides that group's tagged objects for the render() call only (updates still run)
// Groups: slideWater (flume film/foam/spray + Palm lane water), wave (Wave Pool surface + foam), basin (gap/hub basin
// water box + slide splashdown pool), crowd (plaza guests, staff, crowd tiers). Simulation, saves and rides are untouched.
// Timings per frame: draw-to-draw interval (= rAF frame pacing; one draw per rAF), fixed-step sim, visual update (view.draw minus render), render()
// submit. Render submit is CPU wall time. Only the separate bottleneck test probes hardware timers.
// v0.431: each window also reports the Wave Pool presentation split (greybox-view globalThis.__waveProf): surface
// rebuild ms/frame (vertex pass + normals), spume+rings+waterfall ms/frame, and the share of frames whose surface was
// skipped because the pool was offscreen. Measurement only; the route, stops and phases are unchanged.
const SETTLE=2.5,BASE=4,VAR=3,GAP=.5;
const liveTrace=new URLSearchParams(location.search).get('trace')==='1';
const params=new URLSearchParams(location.search);
const waveWalls=params.get('dev')==='1'&&params.has('perf')&&params.has('bench')&&params.get('sweep')==='1'&&!params.has('shadows');
const defaultMode=params.get('hubbench')==='1'?'hubcombat':params.get('railbench')==='1'?'rail':params.get('shadows')==='pilot'?'shadows':params.get('sweep')==='1'?'static':'subsystems';
const sweepStops=[
  {id:'plaza',name:'Basin Plaza (early hub)'},
  {id:'floats',name:'Gap Jump (restored)'},
  {id:'floats',name:'Wave Pool (beach facing waves)',pool:true},
  {id:'slide',name:'Palm River (slide overlook)'},
  {id:'pond',name:'Battery Pond (terrace)'},
  {id:'pond',name:'Battery Pond (ridge interior)',fixed:[-96,23.9,-104,-1.9,.36,6]},
  {id:'works',name:'Filter Works (Pump Hall)'},
  {id:'gallery',name:'Filter Works (Coolant Gallery)'},
  {id:'powered',name:'Basin Plaza (restored lift and splash pad)'},
  {id:'canopy',name:'Canopy Court (entry)'},
  {id:'canopy',name:'Canopy Court (interior boardwalk)',fixed:[103.4,24.2,-76,1.05,.105,5]},
  {id:'orange',name:'Summit Slide (upper launch)'}
].map(s=>({...s,phases:['baseline']}));

// Same fixed Gallery shortcut and same seven-stop prefix of the historical sweep.
const galleryPrefix=sweepStops.slice(0,7);
const galleryPose=[147,20,24,Math.PI/2,.13,6];
const galleryEarly={...sweepStops[7],fixed:galleryPose,name:'Coolant Gallery (early)',window:12};
const galleryLate={...sweepStops[7],fixed:galleryPose,name:'Coolant Gallery (after prefix)',window:12};
const galleryOrderStops=[galleryEarly,...galleryPrefix,galleryLate];
const galleryIdleStops=[galleryEarly,{...sweepStops[7],name:'Coolant Gallery (matched elapsed control)',fixed:galleryPose,window:39,idleHold:true},{...galleryLate,name:'Coolant Gallery (after idle)'}];
// Bracket the unmodified representative full-park stationary route. Both
// references perform the same real Gallery shortcut, fixed pose and warmup.
const driftStops=[{...galleryEarly,name:'Coolant Gallery (drift reference early)',window:8,reference:'early'},
  ...sweepStops,{...galleryEarly,name:'Coolant Gallery (drift reference late)',window:8,reference:'late'}];
// Optional focused CPU diagnostic. Same real stationary placements; only
// these windows get per-frame update stamps. Ordinary Duo drift unchanged.
const cpuStops=[driftStops[0],{...sweepStops[0],window:8},{...sweepStops.find(s=>s.pool),window:8},driftStops.at(-1)];
const pose=(x,z)=>({x,z});
const railStops=[{id:'floats',name:'Wave Pool (rails run 1)',pool:true},{id:'floats',name:'Wave Pool (rails run 2)',pool:true},{id:'slide',name:'Palm River (rails)'},{id:'orange',name:'Summit Slide (rails)'}].map(o=>({...o,phases:['baseline']}));
const waveStops=[{id:'floats',name:'Wave Pool optics A/B',pool:true,phases:['optics:cpu','optics:gpu','optics:cpu','optics:gpu']}];
const coverStops=[{id:'floats',name:'Upper overlook (legacy Wave Pool)',pool:true},{id:'floats',name:'Lower shoreline (actual Wave Pool)',lowerPool:true}].map(s=>({...s,phases:['terrain:off','terrain:on','terrain:off','terrain:on']}));
const fullStops=[{id:'floats',name:'Upper overlook (CPU vs full GPU geometry)',pool:true},{id:'floats',name:'Lower shoreline (CPU vs full GPU geometry)',lowerPool:true}].map(s=>({...s,phases:['full:cpu','full:gpu','full:gpu','full:cpu']}));
const waveShadowTest=params.get('dev')==='1'&&params.get('shadowzone')==='wave'&&params.get('shadows')==='pilot';
const shadowStops=[{id:'floats',name:waveShadowTest?'Wave Pool fixed-shadow pilot':'Plaza fixed-shadow pilot',pilot:true,phases:['cache:off','cache:on','cache:off','cache:on']}];
const subsystemStops=[
  {id:'floats',name:'Gap Jump (restored, Gap swim shortcut)',
   phases:['baseline','slideWater:update','slideWater:draw','wave:update','wave:draw','basin:draw','crowd:update','crowd:draw','baseline']},
  {id:'plaza',name:'Basin Plaza (control)',phases:['baseline','crowd:update','crowd:draw','baseline']},
  {id:'floats',name:'Wave Pool (beach, facing the pool)',pool:true,phases:['baseline','wave:update','wave:draw','baseline']},
  {id:'slide',name:'Palm River (slide overlook)',phases:['baseline','slideWater:update','slideWater:draw','baseline']}
];
const combatStops=[
 {id:'plaza',name:'Hub calm same camera',fixed:[0,8,20,0,.25,8.9]},
 {id:'plaza',name:'Hub battle entrance',battle:true,fixed:[0,8,20,0,.25,8.9]},
 {id:'plaza',name:'Hub battle east group',battle:true,fixed:[25,8,30,Math.PI,.25,7]},
 {id:'plaza',name:'Hub battle fountain',battle:true,fixed:[-11,8,-8,Math.PI/2,.25,7]},
 {id:'plaza',name:'Hub battle movement',battle:true,move:true,fixed:[-12,8,20,0,.25,8.9]},
 {id:'plaza',name:'Scrub Bruiser (initial attacks)',boss:0,fixed:[-24,8,1,Math.PI/2,.25,8.9]},
 {id:'plaza',name:'Scrub Bruiser (final charge phase)',boss:2,move:true,fixed:[-24,8,1,Math.PI/2,.25,8.9]}
].map(s=>({...s,phases:['baseline']}));
const movementStops=[
 {id:'plaza',name:'Basin Plaza – run and jump'},
 {id:'pond',name:'Battery Pond – run and jump'},
 {id:'gondola',name:'Gondola approach'},
 {id:'rafts',name:'Raft crossing'},
 {id:'climb',name:'Filter Works climb'},
 {id:'gallery',name:'Filter Works coolant gallery'},
 {id:'canopy',name:'Canopy Court'},
 {id:'orange',name:'Summit Slide approach'}
].map(s=>({...s,phases:['scripted movement']}));
const now=()=>performance.now();
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
const pick=(a,f)=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(f*s.length))]};
const r1=v=>Math.round(v*10)/10;
function combatState(){const b=greybox.bruiser;return {starters:greybox.starters.filter(e=>!e.dead).length,hunting:greybox.starters.filter(e=>!e.dead&&e.hunting).length,backup:b.backup.filter(e=>!e.dead).length,boss:b.phase,hits:b.hits,health};}

export function installBench(perf){
  const R=perf.renderer;
  if(liveTrace){
    if(params.get('dev')==='1'&&params.has('perf')&&params.has('bench')&&params.get('programs')==='1'){
      const programs=import('./program-trace.js?v=0.1494.0-dev');
      if(params.get('uploads')==='1')
        return Promise.all([programs,import('./upload-trace.js?v=0.1520.0-dev'),
          params.get('sweep')==='1'&&import('./pond-trace.js?v=0.1445.0-dev')])
          .then(([m,u,p])=>installPlayTrace(R,m.startProgramTrace,u.createUploadTrace,p?.observePond,perf));
      return programs.then(m=>installPlayTrace(R,m.startProgramTrace));
    }
    installPlayTrace(R);return;
  }
  const ui=globalThis.joelDev,{choice,run:btn,alternate}=ui.benchmark;
  const pilot=params.get('shadows')==='pilot';
  // Old links may request one retired test. Never simulate a Run click.
  if(params.has('runbench')){const clean=new URL(location.href);clean.searchParams.delete('runbench');history.replaceState(null,'',clean.href)}
  const legacy=new Map([
    ['bottleneck','Wave GPU / CPU'],['wavewalls','Wave Pool walls · Duo A/B'],
    ['gallerybottleneck','Gallery GPU / CPU'],['galleryorder','Gallery · before / after park'],
    ['galleryorderidle','Gallery · idle control'],['galleryhitch','Gallery · hitch detail'],
    ['collision','Collision CPU A/B'],['wave','Wave optics CPU / GPU'],
    ['wavefull','Wave full GPU A/B'],['wavecover','Wave terrain cover A/B'],
    ['rail','Rail geometry'],['subsystems','Subsystem breakdown'],
    ['shadows','Plaza shadows A/B'],['waveshadows','Wave Pool shadows A/B'],['outfit','Outfit benchmark']
  ]);
  const selected=params.get('bench');
  const mode=legacy.has(selected)||[...choice.options].some(o=>o.value===selected)
    ?selected:waveShadowTest?'waveshadows':defaultMode;
  if(legacy.has(mode)){
    const option=document.createElement('option');
    option.value=mode;option.textContent=legacy.get(mode);choice.append(option);
  }
  choice.value=mode;
  const needsSetup=mode=>mode==='outfit'||mode==='wavewalls'&&!waveWalls||
    pilot&&['gallerybottleneck','bottleneck'].includes(mode)||
    ['shadows','waveshadows'].includes(mode)&&(!pilot||waveShadowTest!==(mode==='waveshadows'))||['duodrift','duocpu','duoparkdetail'].includes(mode)&&pilot;
  choice.oninput=()=>{
    btn.textContent=needsSetup(choice.value)?'Set up benchmark ↻':'Run benchmark';
    alternate.hidden=!['static','hubcombat','duodrift','duocpu'].includes(choice.value);
  };
  const selector=()=>{
    choice.hidden=btn.hidden=btn.disabled=false;choice.oninput();
    ui.showBench(choice);
  };
  btn.onclick=async()=>{
      if(btn.disabled||perf.benchActive||isolatedGame||replayPreview||speaker||pauseExitTimer)return;
      const mode=choice.value;
      const lastMode=mode==='waveshadows'?'shadows':mode;
      if(needsSetup(mode)){ui.setup(mode);return}
      // A setup pause is for choosing the run. Do not commit a checkpoint
      // before the benchmark captures storage or starts its test shortcut.
      if(pauseMenu.open){
        // Let the queued dialog close finish before collision takes ownership of paused.
        const closed=new Promise(resolve=>pauseMenu.addEventListener('close',resolve,{once:true}));
        pauseSavePending=false;resumeGame(false);await closed;
      }
      if(paused)return;
      btn.disabled=choice.hidden=btn.hidden=alternate.hidden=true;
      // Match historical fixed-camera benchmarks regardless of the gameplay framing preference.
      const priorFraming=globalThis.__benchCameraFraming;globalThis.__benchCameraFraming=0;
      try{
        if(waveWalls&&lastMode==='wavewalls'){
          const {compare,format}=await import('./perf-wave-walls.js?v=0.1484.0-dev');
          const report=await compare(perf,placeAtPool,placeAtLowerPool);
          globalThis.__benchResults=report;
          summary(report,selector,format(report));
          return;
        }
        if(lastMode==='bottleneck'||lastMode==='gallerybottleneck'){
          const {diagnose,format}=await import('./perf-bottleneck.js?v=0.1316.0-dev');
          const report=await diagnose(perf,placeAtPool,lastMode==='gallerybottleneck'?'gallery':'wave');
          report.camera_framing_pct=0;globalThis.__benchResults=report;
          summary(report,selector,format(report));
        }
        else if(lastMode==='collision')await runCollision(perf,R,selector);
        else await run(perf,R,lastMode,selector);
      }catch(error){
        console.error('Benchmark failed',error);
        const msg=document.createElement('p');msg.setAttribute('role','alert');
        msg.textContent='Benchmark failed · '+String(error?.message||error);
        btn.after(msg);btn.addEventListener('click',()=>msg.remove(),{once:true});selector();
      }finally{if(priorFraming===undefined)delete globalThis.__benchCameraFraming;else globalThis.__benchCameraFraming=priorFraming;}
    };
  // The modal must open after the first frame and startup input gate.
  function ready(){
    if(!document.querySelector('#loading').hidden||globalThis.joelTitle?.active||
       globalThis.joelTitle?.settling||!view?.draw||globalThis.__parkBuildGate)setTimeout(ready,200);
    else selector();
  }
  ready();
}
function el(tag,css){const e=document.createElement(tag);e.style.cssText=css;document.body.appendChild(e);return e}

function recentWork(from,to){
  return (globalThis.__assetTrace?.events||[]).filter(e=>e.phase!=='fetch+decode'&&e.end>=from-20&&e.start<=to+2)
    .sort((a,b)=>b.ms-a.ms).slice(0,6).map(e=>({asset:e.name,phase:e.phase,ms:r1(e.ms)}));
}

// A shortcut can expose new buffers/programs long before the baseline window.
// Keep the first draw and two peaks, without charging setup or a previous
// stop's last draw to this stop. Only the next draw can close a pacing gap.
function settlingTrace(start){
  let frames=0,first,submit,gap,last;
  return {
    draw(t,frame,render,measuring){
      if(last){
        last.gap=t-last.t;
        last.nextSim=frame.sim;
        if(!gap||last.gap>gap.gap)gap=last;
        if(last.gap>=100&&(last===first||last===submit||last===gap))last.work=recentWork(last.t,t);
      }
      if(measuring){last=null;return}
      last={n:++frames,t,frame,render};
      first??=last;
      if(!submit||render>submit.render)submit=last;
    },
    report(compact){
      const samples=[...new Set([first,submit,gap])].filter(Boolean).sort((a,b)=>a.n-b.n);
      return {frames,peak_submit_frame:submit?.n??null,peak_gap_frame:gap?.n??null,
        samples:samples.map(s=>({frame:s.n,at_ms:r1(s.t-start),next_gap_ms:s.gap==null?null:r1(s.gap),
          next_sim_ms:s.nextSim??null,...(s.work?{asset_work:s.work}:{}),...compact(s.frame)}))};
    }
  };
}

// Snapshot the park light after each window. A requested bake can be
// unsupported, still filling tiles, or back on live shadows after a failure.
function parkShadows(scene,R){
  const sun=scene?.children.find(o=>o.userData.parkSun||o.userData.fixedSun?.tile);
  const {parkSun:park,fixedSun:pilot}=sun?.userData??{};
  const mode=!R.shadowMap?.enabled?'off':!scene?'unknown':pilot?.active?'pilot':
    park?.ready===0xffff?'baked':park?.ready?'partial':'regular';
  return {requested:params.get('shadows')??'regular',mode,ready:park?.ready??0,casters:park?.casters??pilot?.casters??0,
    ...(park?{reason:park.reason,passes:park.passes,calls:park.calls,triangles:park.triangles,resets:park.resets}:{})};
}

// Audit ownership before visibility filtering. Discovery alone never captures
// geometry. Skip transform resolution in this independent, read-only scan.
function hubInventory(scene){
  const scan=registry(scene),required=new Set();
  scan.discover(false);
  for(const {mesh,root,tree} of scan.entries.values()){
    if(!tree&&!mesh.castShadow&&!root?.spatialSource.castShadow)continue;
    const group=mesh.parent;
    // The authored entrance replaces a retained procedural shadow mesh.
    if(group?.name==='Splash Heights entrance sign fallback'&&!group.visible&&
       group.parent?.userData.entranceArtRevision&&group.parent.children.some(o=>
         o.name==='Splash Heights entrance sign authored'&&o.visible))continue;
    required.add(mesh);
  }
  return required;
}

// Only observe normal draws of this shortcut. The existing settle counts
// towards the deadline. A timer can expire the wait, never certify a draw.
function hubReadiness(stop,R,scene,map,limit,startup,route){
  let inventory,lastFrame,texture,scans;
  function complete(p,draw){
    const world=scene(),state=world.children.find(o=>o.userData.parkSun)?.userData.parkSun;
    const proof=parkAudit(state,R,world);
    if(!proof||p.ready!==0xffff||p.reason!=='ready'||state.casters!==p.casters||
       ![p.casters,p.passes,p.calls,p.triangles,state.scans].every(n=>Number.isSafeInteger(n)&&n>0)||
       p.calls<p.casters||!Number.isSafeInteger(p.resets)||p.resets<0)return false;
    p.scans=state.scans;
    if(!Number.isSafeInteger(proof.frame)||draw&&lastFrame===proof.frame)return false;
    lastFrame=proof.frame;
    if(!inventory&&draw)inventory=hubInventory(world);
    p.expected_casters=inventory?.size;
    if(!inventory||inventory.size!==p.casters||route.atlas&&route.atlas!==proof.texture)return false;
    if(anchor){
      if(texture!==proof.texture||state.scans<scans)return false;
      scans=state.scans;
      return true;
    }
    if(!draw||route.inventory&&route.inventory.size!==inventory.size)return false;
    for(const mesh of inventory)if(!proof.has(mesh)||route.inventory&&!route.inventory.has(mesh))return false;
    texture=proof.texture;scans=state.scans;
    return true;
  }
  const start=now(),trace=settlingTrace(start),slow=[],quietMs=1000,minDraws=4;
  const requested=params.get('shadows')??'regular';
  const expected=requested==='baked'||requested==='pilot'?requested:
    params.get('shadow')==='off'?'off':'regular';
  let anchor,last,event=globalThis.__assetTrace?.events.at(-1),since,stable=0,resets=0;
  let first,measuring=false,failure;
  const status=()=>{
    const a=globalThis.__assetTrace,p=globalThis.joelParkAssets;
    return {park_shadows:parkShadows(scene(),R),assets_pending:a?.pending??null,
      park_pending:p?.pending??null,done:p?.done??null,failures:a?.failures.length??null,
      building:!!globalThis.__parkBuildGate,hidden:document.hidden,paused,map_changed:route.perf.renderer!==R||R.render!==route.render||R.shadowMap!==map||map.render!==route.shadow};
  };
  const initial=status();
  // A movement jump can expose these doors mid-window. Start the single
  // real request inside the calm stop's budget, without moving the camera.
  const doors=startup?prepareStoreDoors(greybox):null;
  const prerequisite=startup?{asset:'StoreDoors',before:doors?.before??'unavailable',
    installed:false,observed_ms:null,work:[]}:null;
  let armed;

  function observe(draw){
    const t=now(),s=status(),p=s.park_shadows,events=globalThis.__assetTrace?.events;
    const tail=events?.at(-1);
    // The source trace rolls over at 600 entries. Retain a few expensive
    // installs during this settle even when the final diagnostic loses them.
    if(!measuring&&tail!==event&&events){
      for(let i=events.length-1;i>=0&&events[i]!==event;i--){
        const e=events[i];
        if(e.end<start)break;
        if(prerequisite&&e.name==='StoreDoors'&&prerequisite.work.length<3)
          prerequisite.work.push({phase:e.phase,ms:r1(e.ms),ended_ms:r1(e.end-start)});
        if(e.phase==='install'&&(slow.length<10||e.ms>slow.at(-1).ms)){
          slow.push(e);slow.sort((a,b)=>b.ms-a.ms);slow.length=Math.min(10,slow.length);
        }
      }
    }
    if(prerequisite&&!prerequisite.installed&&doors?.installed){
      prerequisite.installed=true;prerequisite.observed_ms=r1(t-start);
    }
    if(s.map_changed)failure??={reason:'shadow renderer replaced',stop,at_ms:r1(t-start),...s};
    if(event!==tail||s.assets_pending||s.park_pending||s.building||anchor&&s.done!==anchor.done)inventory=null;
    const ok=(!startup||doors?.installed)&&scene()&&!s.hidden&&!s.paused&&!s.building&&!s.map_changed&&s.assets_pending===0&&
      s.park_pending===0&&s.failures===0&&Number.isInteger(s.done)&&p.mode===expected&&
      (expected!=='baked'||complete(p,draw))&&
      (expected!=='regular'||p.reason===undefined);
    // Catch an entire install between draws even if both counters returned
    // to zero. A long suspension cannot count towards the quiet interval.
    const changed=anchor&&(event!==tail||s.done!==anchor.done||p.passes!==anchor.park_shadows.passes||
      p.calls!==anchor.park_shadows.calls||p.triangles!==anchor.park_shadows.triangles||
      p.resets!==anchor.park_shadows.resets||p.casters!==anchor.park_shadows.casters||!measuring&&t-last>1500);
    if(!ok||changed){
      if(anchor)resets++;
      anchor=null;stable=0;
      if(measuring)failure??={reason:'readiness lost during measurement',stop,at_ms:r1(t-start),...s};
    }
    event=tail;
    if(draw&&!measuring){
      first??=s;
      if(ok&&(!changed||expected!=='baked')){
        if(!anchor){anchor=s;since=t}
        last=t;stable++;
      }
    }
    return s;
  }
  return {
    draw(t,frame,render){
      if(!measuring)trace.draw(t,frame,render,false);
      observe(true);
    },
    async settle(show){
      for(;;){
        const final=observe(false),elapsed=now()-start;
        const stable_ms=stable?last-since:0;
        const reason=failure?.reason??(final.failures>0?'asset load failed':
          startup&&!doors?'StoreDoors unavailable':elapsed>=limit?'readiness timeout':null);
        if(reason||elapsed>=(SETTLE+GAP)*1000&&stable>=minDraws&&stable_ms>=quietMs){
          if(reason)failure??={reason,stop,at_ms:r1(elapsed),...final};
          else if(inventory){route.inventory=inventory;route.atlas=texture}
          measuring=!reason;armed=now();
          if(prerequisite){
            const order=['parse-sync','fetch+decode','install'];
            prerequisite.work.sort((a,b)=>a.ended_ms-b.ended_ms||order.indexOf(a.phase)-order.indexOf(b.phase));
          }
          return {stop,elapsed_ms:r1(elapsed),limit_ms:limit,ready:measuring,quiet_ms:quietMs,min_draws:minDraws,
            stable_ms:r1(stable_ms),stable_draws:stable,resets,initial,...(startup?{prerequisite}:{}),first_draw:first??null,final,
            install_slowest:slow.map(e=>({asset:e.name,ms:r1(e.ms),ended_ms:r1(e.end-start)})),
            ...trace.report(f=>f)};
        }
        show(final,Math.ceil((limit-elapsed)/1000));
        await wait(Math.min(.25,(limit-elapsed)/1000));
      }
    },
    check(window,final=false){
      const s=observe(false);
      if((!window||final)&&!failure&&inventory){
        // Catch additions since the last periodic scan, outside the timed loop.
        const current=hubInventory(scene());
        if(current.size!==inventory.size||[...current].some(o=>!inventory.has(o)))
          failure={reason:'caster inventory changed',stop,at_ms:r1(now()-start),...s};
      }
      if(failure&&window){
        // Retain the rejected interval separately. Never fold it into a
        // successful comparison or retry with advanced clocks and RNG.
        const events=(globalThis.__assetTrace?.events??[]).filter(e=>e.end>=armed).slice(-12);
        failure.rejected_window={elapsed_ms:r1(now()-armed),frames:window.gap.length,
          peak_gap_ms:r1(window.gap.reduce((m,v)=>Math.max(m,v),0)),hitches:window.hitches.slice(),
          asset_work:events.map(e=>({asset:e.name,phase:e.phase,ms:r1(e.ms),ended_ms:r1(e.end-armed)}))};
      }
      return failure;
    }
  };
}

// Measured regular Hub windows only. r160 has already projected and sorted at
// shadow return. Three one-shot hooks, no per-draw wrappers.
// Bail on custom object hooks or different pass topology. Never alter lists.
function colourProbe(R){
  let scene,after,own,first,alpha,a,b,c,calls,tris,n=0,setup=0,opaque=0,transparent=0,tail=0;
  let opCalls=0,alphaCalls=0,opTris=0,alphaTris=0;
  function start(){
    a=now();
    delete this.onBeforeRender;
    return this.onBeforeRender.apply(this,arguments);
  }
  function blend(){
    b=now();calls=R.info.render.calls;tris=R.info.render.triangles;
    delete this.onBeforeRender;
    return this.onBeforeRender.apply(this,arguments);
  }
  function finish(){
    c=now();
    unhook();
    return after.apply(this,arguments);
  }
  function unhook(){
    if(scene?.onAfterRender!==finish)return;
    if(own)scene.onAfterRender=after;else delete scene.onAfterRender;
  }
  function clear(){
    if(first?.onBeforeRender===start)delete first.onBeforeRender;
    if(alpha?.onBeforeRender===blend)delete alpha.onBeforeRender;
    unhook();
    scene=first=alpha=null;
  }
  function plain(o,key){
    return o&&Object.isExtensible(o)&&!Object.hasOwn(o,key)&&typeof o[key]==='function';
  }
  return {
    arm(s,cam){
      a=b=c=NaN;
      if(!s.isScene||!s.background?.isColor||s.overrideMaterial||!cam.isPerspectiveCamera||
         cam.isArrayCamera||R.xr.isPresenting||R.getRenderTarget()||!R.info.autoReset)return;
      const list=R.renderLists.get(s,0);
      if(list.transmissive.length)return;
      first=list.opaque[0]?.object;alpha=list.transparent[0]?.object;
      if(first===alpha||!plain(first,'onBeforeRender')||!plain(alpha,'onBeforeRender')||
         Array.isArray(alpha.material)||Array.isArray(first.material))return;
      own=Object.hasOwn(s,'onAfterRender');after=s.onAfterRender;
      if(typeof after!=='function'||(own?!Object.getOwnPropertyDescriptor(s,'onAfterRender').writable:!Object.isExtensible(s)))return;
      scene=s;
      try{first.onBeforeRender=start;alpha.onBeforeRender=blend;scene.onAfterRender=finish}
      catch{clear()}
    },
    clear,
    add(t,end){
      if(!(t<=a&&a<=b&&b<=c&&c<=end))return;
      const r=R.info.render;
      if(!(calls>0&&r.calls>calls&&tris>=0&&r.triangles>=tris))return;
      n++;setup+=a-t;opaque+=b-a;transparent+=c-b;tail+=end-c;
      opCalls+=calls;alphaCalls+=r.calls-calls;opTris+=tris;alphaTris+=r.triangles-tris;
    },
    report(expected,complete){
      const mean=x=>Math.round(1000*x/n)/1000;
      return {n,bad:expected-n,complete:complete&&n===expected,
        mean_cpu_wall_ms:n?{setup:mean(setup),opaque:mean(opaque),transparent_and_state:mean(transparent),tail:mean(tail)}:null,
        mean_calls:n?{opaque:mean(opCalls),transparent:mean(alphaCalls)}:null,
        mean_triangles:n?{opaque:mean(opTris),transparent:mean(alphaTris)}:null};
    }
  };
}

// One accumulator per measured Hub window. 13 update boundaries plus
// two pairs inside one render. Reuse draw/render clocks for both totals.
// Reuse draw start/end, existing submit clocks and existing view stamps.
// No world/shadow/driver wrapping; no extra clocks outside those 13 stamps.
function duoCpuProbe(){
  const names=['entry','ascent','camera_pose','park_start','scrub','salvage','visitors_area','gallery','park_rest','lens_player','patrol','effects','spatial','tail'];
  const parts=[],gaps=[];let current,first,last,index,valid,submits,submitAt,submitEnd,submitTotal,previous=null,invalid=0,negative=0;
  const q=x=>Math.round(x*1000)/1000;
  const numbers=a=>a.every(Number.isFinite);
  const stat=(a)=>a.length?{mean:q(a.reduce((s,x)=>s+x,0)/a.length),p95:q(pick(a,.95)),max:q(Math.max(...a))}:null;
  return {
    begin(t){current=[];first=last=t;index=submits=0;submitAt=submitEnd=null;submitTotal=0;valid=true},
    stamp(i){if(!valid)return;if(i!==index++||i>=13||submits){valid=false;return}const t=now();current[i]=t-last;last=t},
    submit(t,end){submits++;if(submits!==1||index!==13||t<last||end<t)valid=false;submitAt=t;submitEnd=end;submitTotal+=end-t},
    end(t,end,d,acc,gap){
      const update=d-acc.render;
      // Interval [previous draw start, this draw start] contains previous
      // draw/update+submit and current pre-draw simulation. Do not pair
      // the current draw with its preceding gap or clamp signed residual.
      if(gap>0&&previous&&numbers([gap,previous.update,previous.submit,acc.sim])){
        const residual=gap-previous.update-previous.submit-acc.sim;
        if(residual<0)negative++;
        gaps.push([gap,previous.update,previous.submit,acc.sim,residual]);
      }
      previous={update,submit:acc.render};
      if(!(gap>0))return; // first draw is warmup boundary, not measured interval
      current[13]=end-last-acc.render;
      const sum=current.reduce((a,b)=>a+b,0);
      if(!valid||index!==13||submits!==1||submitAt<last||submitEnd>end||
        Math.abs(submitTotal-acc.render)>1e-6||!numbers(current)||current.some(v=>v< -1e-7)||Math.abs(sum-update)>1e-6){
        invalid++;parts.push(null);return;
      }
      parts.push(current.slice());
    },
    report(expected){
      const complete=parts.filter(Boolean),completeCount=complete.length;
      return {scope:'CPU wall-clock only; no GPU/present timing; update excludes renderer.render submit',expected_frames:expected,phase_frames:parts.length,complete_frames:completeCount,invalid_frames:invalid,
        status:completeCount===expected&&expected>0&&gaps.length===expected?'complete':'partial',
        phase_columns:names,phase_stats_ms:Object.fromEntries(names.map((k,i)=>[k,stat(complete.map(x=>x[i]))])),
        phase_rows_ms:parts.map(x=>x?x.map(q):null),
        interval_columns:['draw_start_gap','previous_update','previous_submit','current_sim','unaccounted_wall'],
        interval_rows_ms:gaps.map(x=>x.map(q)),interval_frames:gaps.length,negative_unaccounted:negative,
        interval_stats_ms:Object.fromEntries(['draw_start_gap','previous_update','previous_submit','current_sim','unaccounted_wall'].map((k,i)=>[k,stat(gaps.map(x=>x[i]))])),
        note:'Unaccounted wall is signed elapsed draw-to-draw gap minus previous measured draw and current measured simulation. Includes scheduling, GPU/driver waits outside submit, browser and other game work not timed here; cannot identify any of those individually.'};
    }
  };
}
function duoWaveProfile(wp){
  const frames=wp.frames||0,q=x=>Math.round(x*1000)/1000;
  const bucket=['surface','spill','rings','fall','verts','normals'];
  return {frames,mean_ms:frames?Object.fromEntries(bucket.map(k=>[k,q((wp[k]||0)/frames)])):null,
    counts:{surface_updates:wp.surfaceFrames||0,cone_surface_skipped:wp.skipSurface||0,cone_fall_skipped:wp.skipFall||0,terrain_surface_skipped:wp.terrainSkipped||0,patch_vertices_total:wp.patchVertices||0},
    patch_vertices_per_wave_frame:frames?q((wp.patchVertices||0)/frames):null,
    note:'Existing Wave presentation counters only. Surface sub-buckets verts/normals are included in surface; spill+rings+fall are included in wave_other_ms. Zero means measured timer total zero; no inference of hidden or disabled water.'};
}
// Contiguous shell regions share edges. The gap before finishWave is never sampled.
function duoParkDetailProbe(draw,clock=now){
  const regions=['gallery_update_and_channels','park_splashdown_slide_palm','park_works_hydro',
    'park_wave_dispatch_wakes','park_fountain_stream_service','park_river_service_tail','effects_deferred_wave_wakes'];
  const slots=[null,0,1,2,3,4,5,null,6];
  const samples=regions.map(()=>[]);
  let current,previous,next,invalid,draws=0,invalidDraws=0,failed=false,failure;
  function mark(edge){
    if(invalid)return;
    if(edge!==next||edge>=slots.length){invalid=true;return}
    next++;
    const t=clock(),slot=slots[edge];
    if(!Number.isFinite(t)||edge!==0&&t<previous){invalid=true;return}
    if(slot!==null)current[slot]=t-previous;
    previous=t;
  }
  return {
    draw(s){
      if(failed)return draw(s);
      current=[];next=0;previous=0;invalid=false;draws++;
      try{
        const result=draw(s,undefined,mark);
        if(invalid)invalidDraws++;
        else current.forEach((ms,i)=>samples[i].push(ms));
        return result;
      }catch(error){
        invalidDraws++;failed=true;failure=error;throw error;
      }
    },
    check(){if(failed)throw failure},
    report(){
      return {draws,invalid_draws:invalidDraws,regions:Object.fromEntries(regions.map((label,i)=>{
        const values=samples[i],n=values.length;
        return [label,{samples:n,coverage:!n?'unobserved':n===draws?'complete':'partial',
          mean_ms:n?values.reduce((sum,ms)=>sum+ms,0)/n:null,p95_ms:n?pick(values,.95):null}];
      }))};
    }
  };
}
function hubProbe(renderer){
  const colour=renderer?colourProbe(renderer):null;
  let camera,renderEnd;
  const update=['entry','ascent','camera_pose','park_start','scrub','salvage','visitors_area','gallery','park_rest','lens_player','patrol','effects','spatial','tail'];
  const submit=['world','other_pre','shadow','post'];
  const totals=['update','render','sim'];
  const sum=new Float64Array(21),high=sum.slice(),impacts=[];
  let current=sum.slice(),previous=sum.slice(),prior=null,mask=greybox.salvage.mask;
  let frames=0,n=0,changes=0,peak=null,peakRender=null,peakGap=null;
  let previousPeak=0,previousRender=0;
  let last,index,invalid,drawing=false,inside=false,renders,worlds,shadows;
  let scene,original,own,worldStart,worldEnd,shadowStart,shadowEnd;
  const fields=(values,names,offset,d=1)=>Object.fromEntries(names.map((k,i)=>[k,Math.round(values[offset+i]*1000/d)/1000]));
  function detail(frame,values){
    if(!frame.parts&&!frame.incomplete){
      frame.parts=fields(values,update,0);
      frame.submit=fields(values,submit,14);
    }
    return frame;
  }
  function stamp(i){
    if(!drawing||invalid)return;
    if(i!==index++||i>=13||renders){invalid=true;return}
    const t=now();current[i]=t-last;last=t;
  }
  function matrix(force){
    if(!inside||++worlds!==1)return original.apply(this,arguments);
    worldStart=now();
    try{return original.apply(this,arguments)}finally{worldEnd=now()}
  }
  function restore(){
    inside=drawing=false;colour?.clear();
    if(scene&&scene.updateMatrixWorld===matrix){
      if(own)scene.updateMatrixWorld=original;
      else delete scene.updateMatrixWorld;
    }
    scene=null;
  }
  return {
    stamp,restore,
    begin(t){
      invalid=drawing;drawing=true;last=t;index=renders=worlds=shadows=0;
    },
    enter(s,cam){
      if(!drawing)return;
      camera=cam;
      if(++renders!==1||index!==13){invalid=true;return}
      if(!scene){
        scene=s;original=s.updateMatrixWorld;own=Object.hasOwn(s,'updateMatrixWorld');
        s.updateMatrixWorld=matrix;
      }
      inside=true;
    },
    depthStart(){if(inside&&++shadows===1)shadowStart=now()},
    depthEnd(){if(inside&&shadows===1){shadowEnd=now();colour?.arm(scene,camera)}},
    leave(t,end){
      inside=false;renderEnd=end;colour?.clear();
      if(!drawing)return;
      if(worlds!==1||shadows!==1||!(last<=t&&t<=worldStart&&worldStart<=worldEnd&&
          worldEnd<=shadowStart&&shadowStart<=shadowEnd&&shadowEnd<=end)){invalid=true;return}
      current[14]=worldEnd-worldStart;
      current[15]=(worldStart-t)+(shadowStart-worldEnd);
      current[16]=shadowEnd-shadowStart;
      current[17]=end-shadowEnd;
    },
    end(frame,end,d,acc,gap){
      drawing=false;
      // Only a measured predecessor in this same window owns this gap.
      if(prior&&gap>0){
        prior.next_gap=r1(gap);prior.next_sim=frame.sim;
        if(gap>=100||!peakGap||prior.next_gap>peakGap.next_gap){
          detail(prior,previous);
          if(!peakGap||prior.next_gap>peakGap.next_gap)peakGap=prior;
        }
      }
      const next=greybox.salvage.mask;
      frame.sample=++frames;frame.mask=next;frame.boss=greybox.bruiser.phase;frame.steps=acc.steps||0;
      current[13]=end-last-acc.render;
      current[18]=d-acc.render;current[19]=acc.render;current[20]=acc.sim;
      if(invalid||!gap||index!==13||renders!==1||!current.every(v=>Number.isFinite(v)&&v>=-1e-7)){
        frame.incomplete=true;
      }else{
        n++;
        colour?.add(shadowEnd,renderEnd);
        frame.salvage_ms=r1(current[5]);
        for(let i=0;i<current.length;i++){
          sum[i]+=current[i];if(current[i]>high[i])high[i]=current[i];
        }
        if(!peak||current[18]>previousPeak) {peak=detail(frame,current);previousPeak=current[18]}
        if(!peakRender||current[19]>previousRender) {peakRender=detail(frame,current);previousRender=current[19]}
      }
      if(mask!==next&&++changes<=9)impacts.push(detail(frame,current));
      mask=next;prior=frame;
      const tmp=previous;previous=current;current=tmp;
    },
    report(expected){
      const complete=n>0&&n===frames&&n===expected;
      return {
        cpu_mean_ms:n?fields(sum,totals,18,n):null,
        update_profile:{frames,n,partial:frames-n,complete,mean_ms:n?fields(sum,update,0,n):null,
          max_ms:n?fields(high,update,0):null,peak,impacts,changes,peak_gap_prior:peakGap},
        ...(colour?{colour_split:colour.report(frames,complete)}:{}),
        submit_split:{n,bad:frames-n,complete,units:'CPU wall ms',mean_ms:n?fields(sum,submit,14,n):null,
          max_ms:n?fields(high,submit,14):null,peak:peakRender}
      };
    }
  };
}

// BEGIN Duo drift helpers (read-only; no rendering or quality changes).
function driftSnapshot(R,scene,cam){
  const g=R.getContext(),v=globalThis.visualViewport,screen=globalThis.screen,a=globalThis.__assetTrace,l=globalThis.joelParkAssets;
  const vec=o=>o?.toArray?.().map(x=>Math.round(x*100000)/100000)??null;
  return {build:globalThis.buildVersion??(typeof buildVersion!=='undefined'?buildVersion:''),
    display:{viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,screen:screen?[screen.width,screen.height]:null,
      orientation:screen?.orientation?.type??null,visual_viewport:v?[v.width,v.height,v.scale,v.offsetLeft,v.offsetTop].map(x=>Math.round(x*1000)/1000):null,
      standalone:!!(navigator.standalone||globalThis.matchMedia?.('(display-mode: standalone)').matches)},
    render:{backing:[g.drawingBufferWidth,g.drawingBufferHeight],pixel_ratio:R.getPixelRatio(),antialias:g.getContextAttributes()?.antialias??null,
      shadow_enabled:!!R.shadowMap.enabled,shadow_type:R.shadowMap.type,shadow_auto_update:!!R.shadowMap.autoUpdate,
      tone_mapping:R.toneMapping??null,exposure:R.toneMappingExposure??null,colour_space:R.outputColorSpace??null},
    park_shadows:parkShadows(scene,R),player:{position:[player.x-greybox.origin,player.y,player.z],health,airborne,flight},
    camera:{position:vec(cam?.position),quaternion:vec(cam?.quaternion),fov:cam?.fov??null,distance:cameraDistance},
    readiness:{assets_pending:a?.pending??null,park_pending:l?.pending??null,park_done:l?.done??null,
      asset_events:a?.events?.length??null,last_asset_end:a?.events?.at(-1)?.end??null,asset_failures:a?.failures?.length??null,
      build_gate:!!globalThis.__parkBuildGate,context_lost:g.isContextLost()},
    resources:{geometries:R.info.memory.geometries,textures:R.info.memory.textures,programs:R.info.programs?.length??0}};
}
function driftGapStats(gaps){
  const freezes=gaps.filter(g=>g>100);
  return {freezes_over_100ms:freezes.length,freeze_gap_total_ms:r1(freezes.reduce((n,g)=>n+g,0)),
    longest_gap_ms:r1(gaps.reduce((n,g)=>Math.max(n,g),0)),draw_interval_total_ms:r1(gaps.reduce((n,g)=>n+g,0))};
}
// Thresholds are comparison-quality gates, not a hardware diagnosis. No
// iOS battery/thermal telemetry or hardware display present time is inferred.
function driftComparison(results,interruptions,saveSame,focused=false){
  const reasons=[],route_windows=[];
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const add=(list,x)=>{if(!list.includes(x))list.push(x)};
  const posClose=(a,b,tolerance)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.length>0&&
    a.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b[i])&&Math.abs(x-b[i])<=tolerance);
  const poseClose=(a,b)=>a&&b&&posClose(a.player.position,b.player.position,.02)&&a.player.health===b.player.health&&
    a.player.airborne===b.player.airborne&&a.player.flight===b.player.flight&&posClose(a.camera.position,b.camera.position,.02)&&
    posClose(a.camera.quaternion,b.camera.quaternion,.002)&&Number.isFinite(a.camera.fov)&&a.camera.fov===b.camera.fov&&a.camera.distance===b.camera.distance;
  const settings=(a,b)=>a&&b&&a.build===b.build&&same(a.display,b.display)&&same(a.render,b.render)&&
    a.park_shadows.requested===b.park_shadows.requested&&a.park_shadows.mode===b.park_shadows.mode;
  const ready=s=>!!s&&!!s.build&&s.readiness.assets_pending===0&&s.readiness.park_pending===0&&s.readiness.asset_failures===0&&
    Number.isSafeInteger(s.readiness.park_done)&&!s.readiness.build_gate&&!s.readiness.context_lost&&
    !['partial','unknown'].includes(s.park_shadows.mode)&&(s.park_shadows.requested!=='baked'||s.park_shadows.ready===65535);
  const sameResources=(a,b)=>same(a.resources,b.resources)&&a.readiness.park_done===b.readiness.park_done&&
    a.readiness.last_asset_end===b.readiness.last_asset_end&&a.readiness.asset_events===b.readiness.asset_events&&
    a.park_shadows.ready===b.park_shadows.ready&&a.park_shadows.casters===b.park_shadows.casters;
  const a=results[0],b=results.at(-1),ref=a?.drift_start;
  if(results.length!==(focused?cpuStops.length:driftStops.length)||focused&&results.some((row,i)=>row.stop!==cpuStops[i].name)||a?.drift_reference!=='early'||b?.drift_reference!=='late'||
     a?.window_s!==8||b?.window_s!==8||!ref||!a?.drift_end||!b?.drift_start||!b?.drift_end){
    return {status:'inconclusive',comparable:false,reasons:['incomplete bookended route'],route_windows:[],delta:null};
  }
  if(!saveSame)add(reasons,'save changed');
  for(const reason of interruptions)add(reasons,reason);
  for(const row of results){
    const issues=[],x=row.drift_start,y=row.drift_end;
    if(!x||!y||!ready(x)||!ready(y))add(issues,'local assets or shadow state not ready');
    if(!settings(ref,x)||!settings(ref,y))add(issues,'display or renderer settings changed');
    if(x&&y&&!sameResources(x,y))add(issues,'resource installation or shadow state changed in window');
    if(!(row.frames>=15&&Number.isFinite(row.measured_ms)&&row.measured_ms>=row.window_s*1000-250&&row.measured_ms<=row.window_s*1000+1000))add(issues,'measurement duration or frame count differs');
    if(issues.includes('display or renderer settings changed'))add(reasons,'display or renderer settings changed');
    if(row.drift_reference){for(const issue of issues)add(reasons,row.drift_reference+': '+issue);}
    else route_windows.push({stop:row.stop,comparable:issues.length===0,reasons:issues});
  }
  for(const x of [a.drift_end,b.drift_start,b.drift_end]){
    if(!poseClose(ref,x))add(reasons,'reference pose, camera or player state changed');
    if(!sameResources(ref,x))add(reasons,'reference asset, geometry, texture, program or shadow inventory changed');
  }
  if(!(a.warmup_s===3&&b.warmup_s===3&&Number.isFinite(a.warmup_ms)&&Number.isFinite(b.warmup_ms)&&
     a.warmup_ms>=2750&&b.warmup_ms>=2750&&Math.abs(a.warmup_ms-b.warmup_ms)<=500))add(reasons,'unequal actual reference warmup');
  const near=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=Math.max(1,Math.abs(x)*.02);
  for(const key of ['calls','tris_k','shadow_calls','shadow_tris_k'])if(!near(a[key],b[key]))add(reasons,'reference workload changed: '+key);
  const pct=(x,y)=>Number.isFinite(x)&&x>0&&Number.isFinite(y)?r1((y-x)*100/x):null;
  const delta={throughput_pct:pct(a.throughput_fps,b.throughput_fps),p95_pct:pct(a.frame_p95,b.frame_p95),
    median_frame_pct:pct(a.frame_med,b.frame_med),freezes_over_100ms:b.freezes_over_100ms-a.freezes_over_100ms};
  if(delta.throughput_pct===null||delta.p95_pct===null)add(reasons,'reference timing unavailable');
  const drift=delta.throughput_pct!==null&&Math.abs(delta.throughput_pct)>10||delta.p95_pct!==null&&Math.abs(delta.p95_pct)>15&&Math.abs(b.frame_p95-a.frame_p95)>2;
  if(drift)add(reasons,'reference timing differs beyond drift threshold');
  const routeInvalid=route_windows.some(x=>!x.comparable);
  const status=reasons.length?'inconclusive':routeInvalid?'inconclusive-route':'stable';
  return {status,comparable:status==='stable',drift_detected:drift,reference_controls_matched:!reasons.some(x=>x!=='reference timing differs beyond drift threshold'),
    reasons,route_windows,delta,reference_thresholds:{max_throughput_change_pct:10,max_p95_change_pct:15,p95_min_difference_ms:2,workload_tolerance_pct:2},
    note:'Within-run timing drift can reflect thermal, scheduler, GPU, background or other effects. No cause or speedup is inferred; compare matching fresh control/candidate runs only.'};
}
// Readiness key deliberately covers the same resources as the measured comparison.
// Warm diagnostics are separate from the 14 measured rows; no timing sample is hidden.
const DRIFT_WARM_LIMIT_MS=6000,DRIFT_WARM_MIN_MS=1500,DRIFT_WARM_STABLE_MS=1000;
function driftWarmReady(s){return !!s&&!!s.build&&s.readiness.assets_pending===0&&s.readiness.park_pending===0&&s.readiness.asset_failures===0&&Number.isSafeInteger(s.readiness.park_done)&&!s.readiness.build_gate&&!s.readiness.context_lost&&!['partial','unknown'].includes(s.park_shadows.mode)&&(s.park_shadows.requested!=='baked'||s.park_shadows.ready===65535);}
function driftWarmKey(s){return JSON.stringify([s.build,s.display,s.render,s.resources,s.readiness.park_done,s.readiness.asset_events,s.readiness.last_asset_end,s.park_shadows.requested,s.park_shadows.mode,s.park_shadows.ready,s.park_shadows.casters]);}
function driftWarmSettled(samples){const tail=samples.slice(-3);return tail.length===3&&tail[2].at_ms-tail[0].at_ms>=DRIFT_WARM_STABLE_MS-10&&tail[2].at_ms>=DRIFT_WARM_MIN_MS&&tail.every(x=>driftWarmReady(x.state)&&driftWarmKey(x.state)===driftWarmKey(tail[0].state));}
// For the two immediately adjacent untimed Wave draws only. The actual
// player/camera may float gently even without input; record the exact pose
// and reject large displacement, state or lens differences, no timer claim.
function compactWitnessPose(a,b){
  const diff=(x,y,max)=>Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every(Number.isFinite)&&y.every(Number.isFinite)&&Math.hypot(...x.map((v,i)=>v-y[i]))<=max;
  return a.player.health===b.player.health&&a.player.airborne===b.player.airborne&&a.player.flight===b.player.flight&&a.camera.fov===b.camera.fov&&a.camera.distance===b.camera.distance&&diff(a.player.position,b.player.position,.5)&&diff(a.camera.position,b.camera.position,.5)&&diff(a.camera.quaternion,b.camera.quaternion,.01);
}
// END Duo drift helpers.

async function run(perf,R,mode,selector){
  const parkDetail=mode==='duoparkdetail';
  const cpu=mode==='duocpu',census=mode==='duocensus',drift=mode==='duodrift'||cpu||parkDetail,hitchDetail=mode==='galleryhitch',order=mode==='galleryorder'||mode==='galleryorderidle'||hitchDetail,combat=mode==='hubcombat',pilotOnly=mode==='shadows',railOnly=mode==='rail',sweepOnly=mode==='static'||railOnly||combat||order||drift||census,moving=mode==='movement',waveOnly=mode==='wave',coverOnly=mode==='wavecover',fullOnly=mode==='wavefull',diagnosticShadow=pilotOnly||sweepOnly||moving||waveOnly||coverOnly||fullOnly;
  const measuredStops=(cpu||parkDetail)?cpuStops:drift?driftStops:order?(mode==='galleryorderidle'?galleryIdleStops:galleryOrderStops):combat?combatStops:railOnly?railStops:pilotOnly?shadowStops:sweepOnly?sweepStops:moving?movementStops:waveOnly?waveStops:coverOnly?coverStops:fullOnly?fullStops:subsystemStops;
  const warmStops=drift?[...((cpu||parkDetail)?cpuStops.slice(0,-1):sweepStops),driftStops[0]].map(stop=>({...stop,driftWarm:true})):[];
  const STOPS=drift?[...warmStops,...measuredStops]:measuredStops;
  const measureHub=combat&&params.get('dev')==='1'&&params.has('perf')&&params.has('bench');
  let hub=null,cpuProbe=null,parkProbe=null,gate=null,failure;
  const settles=[];
  if(combat)delete globalThis.__benchResults;
  const reportParkShadows=mode==='static'||combat||drift||census;
  const diagnosticModule=(census||parkDetail)?await import('./perf-group-census.js?v=0.1731.0-dev'):null;
  let diagnostic=null,diagnosticFrame=0,compactWitness=null,pendingCompact=null;const censusRows=[];
  const installStallProbe=hitchDetail?(await import('./stall-probe.js?v=0.1438.0-dev')).installStallProbe:null;
  perf.benchActive=true;
  const overlay=document.querySelector('#perf-diag');if(overlay)overlay.style.display='none';
  const panel=el('div','position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100000;pointer-events:none;font:12px/1.35 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.72);padding:6px 10px;border-radius:8px;white-space:pre;text-align:center');
  const saveBefore=JSON.stringify(Object.entries(localStorage).sort());
  // Frame accumulators (one game frame between our rAF callbacks).
  let acc={sim:0,render:0,calls:0,tris:0},win=null,hide=null,scene=null,lastCam=null;
  const step0=globalThis.step,draw0=view.draw,render0=R.render,shadowMap=R.shadowMap,shadow0=shadowMap.render;
  let pilot=null,scriptStep=0,combatMove=false;
  const combatTimes={},combatRestore=[];
  const wrapCombat=(o,k,label)=>{if(typeof o?.[k]!=='function')return;const f=o[k];o[k]=function(...args){const t=now();try{return f.apply(this,args)}finally{if(win){const row=combatTimes[label]??={n:0,total:0,max:0};const elapsed=now()-t;row.n++;row.total+=elapsed;row.max=Math.max(row.max,elapsed)}}};combatRestore.push([o,k,f])};
  if(combat){wrapCombat(globalThis,'updateEnemies','updateEnemies');for(const n of ['advanceRoutes','tick'])wrapCombat(greybox.bruiser,n,'bruiser.'+n)}
  const oldShaderError=R.debug?.onShaderError;let shaderErrors=0;const priorTerrain=globalThis.__waveTerrainPilot;
  const priorWaveGPU={gpu:globalThis.__waveGPU,full:globalThis.__waveFullGPU,failed:globalThis.__waveGPUFailed,fullFailed:globalThis.__waveFullGPUFailed};
  if(waveOnly||fullOnly){
    globalThis.__waveGPU=false;globalThis.__waveGPUFailed=false;globalThis.__waveFullGPU=false;globalThis.__waveFullGPUFailed=false;
    if(R.debug)R.debug.onShaderError=(...args)=>{
      shaderErrors++;globalThis.__waveGPUFailed=true;globalThis.__waveGPU=false;globalThis.__waveFullGPU=false;globalThis.__waveFullGPUFailed=true;
      greybox.pools.wave.waves.opticsPilot?.cpu();
      console.warn('GPU optics benchmark shader failed; using original CPU optics');
      if(typeof oldShaderError==='function')oldShaderError(...args);
    };
  }
  if(diagnosticShadow)R.shadowMap.render=function(...a){const i=R.info.render,c=i.calls,t=i.triangles;hub?.depthStart();const r=shadow0.apply(this,a);hub?.depthEnd();acc.shadowCalls=(acc.shadowCalls||0)+i.calls-c;acc.shadowTris=(acc.shadowTris||0)+i.triangles-t;return r;};
  globalThis.step=dt=>{
    if((moving||combatMove)&&win){
      const i=scriptStep++;keys.clear();keys.add(['KeyW','KeyD','KeyS','KeyA'][Math.floor(i/150)%4]);
      if(i%150<35)keys.add('Space');if(i%150===12)jumpBuffer=.21;if(combatMove&&i%160===20)mouseSpin=true;if(combatMove&&i%160===65)mouseSpin=false;protection=60;
    }
    const t=now();step0(dt);acc.sim+=now()-t;acc.steps=(acc.steps||0)+1
  };
  const stallProbe=installStallProbe?.(R);
  // One sample per game frame: the game draws once per requestAnimationFrame, so draw-to-draw is the frame pacing.
  let lastDraw=0,lastFrame=null,settling=null,warmCapture=null;
  view.draw=s=>{
    if(census)diagnosticFrame++;
    if(pendingCompact&&++pendingCompact.draws>2){compactWitness={status:'two ordinary draws did not submit baseline and witness',timed_window_stable:pendingCompact.timedStable};pendingCompact=null;}
    if(gate)scene=null; // Require this draw to submit a scene.
    const t=now();if(warmCapture&&warmCapture.first_draw_ms===null)warmCapture.first_draw_ms=r1(t-warmCapture.started);stallProbe?.begin();
    if(hub){
      hub.begin(t);
      try{draw0(s,hub.stamp)}catch(error){hub.restore();throw error}
    }else if(parkProbe)parkProbe.draw(s);
    else if(cpuProbe){cpuProbe.begin(t);draw0(s,cpuProbe.stamp)}else draw0(s);
    const end=now(),d=end-t,detail=stallProbe?.end();
    cpuProbe?.end(t,end,d,acc,lastDraw?t-lastDraw:0);
    if(win&&lastDraw){win.gap.push(t-lastDraw);win.sim.push(acc.sim);win.update.push(Math.max(0,d-acc.render));win.render.push(acc.render);win.calls.push(acc.calls);win.tris.push(acc.tris);if(diagnosticShadow){win.shadowCalls.push(acc.shadowCalls||0);win.shadowTris.push(acc.shadowTris||0);win.active.push(pilot?.active?1:0);win.steps.push(acc.steps||0);if(acc.steps)win.simStep.push(acc.sim/acc.steps)}}
    if(combat&&win){const phase=greybox.bruiser.phase;win.bossPhases[phase]=(win.bossPhases[phase]||0)+1;}
    if(sweepOnly||moving){
      const info=R.info,frame={sim:r1(acc.sim),update:r1(Math.max(0,d-acc.render)),render:r1(acc.render),programs:info.programs?.length??0,geometries:info.memory.geometries,textures:info.memory.textures,...(detail?{
        detail,calls:acc.calls,triangles:acc.tris,shadow_calls:acc.shadowCalls||0,shadow_triangles:acc.shadowTris||0,
        pending:globalThis.__assetTrace?.pending??null}: {})};
      hub?.end(frame,end,d,acc,lastDraw?t-lastDraw:0);
      if(settling){
        settling.draw(t,frame,acc.render,!!win);
        if(win)settling=null; // Close the last settling gap at the first measured draw.
      }
      if(win&&lastDraw&&detail&&lastFrame){
        // Retain useful evidence even when the original >=100ms hard-hitch
        // threshold is never crossed, without storing every instrumented frame.
        const evidence={gap:r1(t-lastDraw),prior:lastFrame,current:frame};
        if(!win.peakGap||evidence.gap>win.peakGap.gap)win.peakGap=evidence;
        if(!win.peakSubmit||lastFrame.render>win.peakSubmit.prior.render)win.peakSubmit=evidence;
      }
      if(win&&lastDraw&&t-lastDraw>=100){
        const recent=recentWork(lastDraw,t);
        win.hitches.push({gap:r1(t-lastDraw),prior:lastFrame,current:frame,asset_work:recent,pending:globalThis.__assetTrace?.pending??null});
        win.hitches.sort((a,b)=>b.gap-a.gap);if(win.hitches.length>4)win.hitches.pop();
      }
      gate?.draw(t,frame,acc.render);
      lastFrame=frame;
    }
    lastDraw=t;acc={sim:0,render:0,calls:0,tris:0};
  };
  R.render=(sc,cam)=>{
    scene=sc;lastCam=cam;const hidden=[];
    if(hide)sc.traverse(o=>{if(o.userData.bench===hide&&o.visible){o.visible=false;hidden.push(o)}});
    hub?.enter(sc,cam);
    const t=now();if(diagnostic)diagnostic.render(sc,cam,diagnosticFrame,()=>render0(sc,cam));
    else if(pendingCompact&&sc===pendingCompact.scene&&cam===pendingCompact.camera&&cam?.isPerspectiveCamera&&!R.getRenderTarget()){
      const request=pendingCompact;recordDrift();
      const atlasState=()=>{const state=sc.children.find(o=>o.userData.parkSun)?.userData.parkSun,proof=parkAudit(state,R,sc);return proof&&state.ready===65535&&state.reason==='ready'?{ready:true,texture:proof.texture,passes:state.passes,calls:state.calls,triangles:state.triangles}:null};
      const snapshot=driftSnapshot(R,sc,cam);
      const match=(a,b)=>driftWarmReady(a)&&driftWarmReady(b)&&driftWarmKey(a)===driftWarmKey(b)&&compactWitnessPose(a,b)&&!driftInterruptions.size;
      const invalid=(status)=>{pendingCompact=null;compactWitness={status,timed_window_stable:request.timedStable,baseline:request.baseline??null,snapshot}};
      if(request.draws===1&&!request.baseline){
        // An independent, uninstrumented ordinary baseline. The preceding
        // timed window may have changed inventory; never reclassify it.
        render0(sc,cam);recordDrift();const after=driftSnapshot(R,sc,cam);
        if(!match(snapshot,after))invalid('untimed baseline not stable');
        else request.baseline={before:snapshot,after,observed_ms:r1(t)};
      }else if(request.draws===2&&request.baseline){
        pendingCompact=null;
        if(!match(request.baseline.after,snapshot)){invalid('untimed witness baseline changed');render0(sc,cam)}
        else{const before=atlasState(),r=diagnosticModule.compactShadowWitness(R,sc,cam,()=>render0(sc,cam),before,atlasState);recordDrift();const after=driftSnapshot(R,sc,cam);compactWitness={...r.witness,timed_window_stable:request.timedStable,baseline:request.baseline,snapshot,after,armed_ms:request.armed,observed_ms:r1(t),draws_after_window:request.draws};if(!match(snapshot,after))compactWitness.status='inventory, pose or input changed during witness';}
      }else{invalid('untimed baseline/witness frame order changed');render0(sc,cam)}
    }else render0(sc,cam);const end=now();acc.render+=end-t;
    hub?.leave(t,end);cpuProbe?.submit(t,end);
    acc.calls+=R.info.render.calls;acc.tris+=R.info.render.triangles;
    for(const o of hidden)o.visible=true;
  };
  const route={perf,render:R.render,shadow:shadowMap.render};
  const benchStart=now(),results=[],warmups=[];const total=measuredStops.reduce((n,s)=>n+s.phases.length,0);let done=0;
  const driftInterruptions=new Set(),recordDrift=()=>{
    if(!drift&&!census)return;
    if(document.hidden)driftInterruptions.add('page hidden during run');
    if(paused)driftInterruptions.add('game paused during run');
    if(keys.size||physicalKeys.size||stick.id!==null||Math.hypot(padMove.x,padMove.z)>.15)driftInterruptions.add('gameplay input during run');
  };
  const driftResize=()=>driftInterruptions.add('viewport resized during run');
  const driftInput=e=>{if(e.isTrusted)driftInterruptions.add('trusted input during run')};
  const driftEvents=['keydown','pointerdown','touchstart','wheel'];
  if(drift||census){
    document.addEventListener('visibilitychange',recordDrift);
    globalThis.addEventListener('resize',driftResize);
    for(const e of driftEvents)document.addEventListener(e,driftInput,{capture:true,passive:true});
    clearTouches();keys.clear();physicalKeys.clear();padStop();
  }
  const show=(stop,i,phase,left)=>panel.textContent=`Joelbot benchmark · stop ${i+1}/${STOPS.length}: ${stop.name}\n${phase}  ·  ${left}  ·  ${done}/${total} windows  ·  no screenshots`;
  try{
    route: for(const [i,stop] of STOPS.entries()){
      show(stop,i,stop.driftWarm?'warm pass · loading shortcut':'loading shortcut','');
      if(stop.driftWarm){
        lastDraw=0;lastFrame=null;warmCapture={started:now(),first_draw_ms:null};
        win={gap:[],sim:[],update:[],render:[],calls:[],tris:[],shadowCalls:[],shadowTris:[],active:[],steps:[],simStep:[],hitches:[],bossPhases:{}};
      }
      if(!stop.idleHold)startTest(stop.id);
      combatMove=!!stop.move;if(combat){keys.clear();mouseSpin=false;scriptStep=0;
        if(stop.battle){greybox.evac.restore(0,false,0,0,3);updateEnemies(0);}else if(stop.boss!=null){greybox.evac.restore(63,true,0);greybox.bruiser.hits=stop.boss;updateEnemies(0);}}

      if(stop.pool)placeAtPool();
      if(stop.lowerPool)placeAtLowerPool();
      if(stop.fixed){const [x,y,z,yaw,tilt,dist]=stop.fixed;Object.assign(player,{x:greybox.origin+x,y,z,vx:0,vy:0,vz:0,face:yaw+Math.PI});cx=player.x;cy=y+.85;cz=z;angle=targetAngle=yaw;pitch=targetPitch=tilt;cameraDistance=dist;airborne=false;flight='ordinary'}
      if(sweepOnly||moving||waveOnly||coverOnly||fullOnly)protection=60;
      if(stop.pilot){Object.assign(player,{x:greybox.origin+(waveShadowTest?69.2:15.5),y:waveShadowTest?20.1:8,z:waveShadowTest?-3:-17,vx:0,vy:0,vz:0,face:Math.PI/2});cx=player.x;cy=player.y+.85;cz=player.z;angle=targetAngle=waveShadowTest?Math.PI/2:.35;pitch=targetPitch=waveShadowTest?.13:.42;cameraDistance=waveShadowTest?8.9:6;protection=60;airborne=false;flight='ordinary';}
      resumeGame();
      if(stop.driftWarm){
        const started=warmCapture.started,shortcut_ms=r1(now()-started),settleStart=now(),samples=[];let settled=false;
        do{
          show(stop,i,'warm pass · untimed setup',Math.max(0,(DRIFT_WARM_LIMIT_MS-(now()-settleStart))/1000).toFixed(1)+' s limit');
          await wait(.5);recordDrift();
          samples.push({at_ms:r1(now()-settleStart),state:driftSnapshot(R,scene,lastCam)});
          settled=driftWarmSettled(samples);
        }while(!settled&&now()-settleStart<DRIFT_WARM_LIMIT_MS);
        const gaps=win.gap;
        warmups.push({stop:stop.name,phase:'warmup',settled,shortcut_ms,first_draw_ms:warmCapture.first_draw_ms,elapsed_ms:r1(now()-started),settle_ms:r1(now()-settleStart),frames:gaps.length,...driftGapStats(gaps),hitches:win.hitches,samples});
        // No warmed sample contributes to the measured windows below.
        warmCapture=null;win=null;lastDraw=0;lastFrame=null;
        continue;
      }
      if(census){
        const start=now(),samples=[];let settled=false;
        lastDraw=0;lastFrame=null;
        do{
          show(stop,i,'settling diagnostic view',Math.max(0,(DRIFT_WARM_LIMIT_MS-(now()-start))/1000).toFixed(1)+' s');
          await wait(.5);recordDrift();
          samples.push({at_ms:r1(now()-start),state:driftSnapshot(R,scene,lastCam)});
          settled=driftWarmSettled(samples);
        }while(!settled&&now()-start<DRIFT_WARM_LIMIT_MS);
        const before=driftSnapshot(R,scene,lastCam),settleMs=r1(now()-start);
        diagnostic=diagnosticModule.createGroupCensus(R,diagnosticFrame);
        try{
          show(stop,i,'diagnostic sampling (not FPS)','');
          const deadline=now()+3000;
          while(!diagnostic.done&&now()<deadline){await wait(.1);recordDrift()}
          const sample=diagnostic.finish();
          const after=driftSnapshot(R,scene,lastCam);
          censusRows.push({stop:stop.name,phase:'diagnostic',settled,settle_ms:settleMs,before,after,...sample,park_shadows:parkShadows(scene,R)});
        }finally{diagnostic?.dispose();diagnostic=null}
        done++;continue;
      }
      const warmupBegin=drift?now():0;if(drift)recordDrift();
      // A suspended page may have no settling draw at all. Do not pair its
      // first measured draw with the previous stop's final submission.
      if(stallProbe){lastDraw=0;lastFrame=null;settling=settlingTrace(now())}
      const entry=settling;
      if(combat){
        lastDraw=0;lastFrame=scene=null;
        gate=hubReadiness(stop.name,R,()=>scene,shadowMap,i===0?60000:15000,i===0,route);
      }else for(let k=SETTLE;k>0;k-=.5){show(stop,i,'settling',k.toFixed(1)+' s');await wait(.5);if(drift)recordDrift()}
      for(const [j,phase] of stop.phases.entries()){
        const [group,mode]=phase.split(':');
        if(stop.pilot){pilot=null;scene?.traverse(o=>{if(o.userData.fixedSun?.tile)pilot=o.userData.fixedSun});if(!pilot)throw Error('Fixed-shadow pilot did not initialise; no valid A/B result');pilot.enabled=mode==='on';}
        if(waveOnly||fullOnly){globalThis.__waveGPU=mode==='gpu'&&!globalThis.__waveGPUFailed;globalThis.__waveFullGPU=fullOnly&&globalThis.__waveGPU;}
        if(coverOnly)globalThis.__waveTerrainPilot=mode==='on';
        globalThis.__benchOff=mode==='update'?{[group]:true}:null;
        hide=mode==='draw'?group:null;
        if(gate){
          settles.push(await gate.settle((s,left)=>show(stop,i,'settling',
            s.park_shadows.mode+' · pending '+s.assets_pending+'/'+s.park_pending+' · '+left+' s limit')));
          failure=gate.check();
          if(failure)break route;
        }else{show(stop,i,phase,'settle');await wait(GAP);if(drift)recordDrift()}
        if(parkDetail){
          const before=driftSnapshot(R,scene,lastCam),window_s=stop.window;
          const probe=duoParkDetailProbe(draw0);
          parkProbe=probe;
          try{
            for(let k=window_s;k>0;k-=.5){
              show(stop,i,'Gallery and park CPU detail',k.toFixed(1)+' s');await wait(.5);
              probe.check();recordDrift();
            }
          }finally{parkProbe=null}
          results.push({stop:stop.name,window_s,before,after:driftSnapshot(R,scene,lastCam),...probe.report()});
          if(stop.pool&&!compactWitness){
            const after=results.at(-1).after;
            const timedStable=driftWarmReady(before)&&driftWarmReady(after)&&driftWarmKey(before)===driftWarmKey(after);
            if(!driftWarmReady(after)||driftInterruptions.size)compactWitness={status:'Wave CPU end not ready or interrupted; attribution skipped',timed_window_stable:timedStable};
            else{
              pendingCompact={scene,camera:lastCam,timedStable,armed:r1(now()),draws:0,baseline:null};
              // Arm only after the measured result is closed. One natural
              // baseline + one witness frame; no extra route or forced render.
              show(stop,i,'Untimed compact draw attribution','');
              const deadline=now()+2000;
              while(pendingCompact&&now()<deadline){await wait(.1);recordDrift()}
              pendingCompact=null;
              if(!compactWitness)compactWitness={status:'no ordinary witness frame',timed_window_stable:timedStable};
            }
          }
          done++;continue;
        }
        if(moving||combatMove){clearTouches();keys.clear();physicalKeys.clear();padStop();scriptStep=0;}
        for(const k of Object.keys(combatTimes))delete combatTimes[k];const combatBegin=combat?combatState():null;const startPose=[player.x-greybox.origin,player.y,player.z].map(r1);
        if(measureHub)hub=hubProbe(!params.has('shadows')&&!params.has('shadow')?R:null);
        if(cpu)cpuProbe=duoCpuProbe();
        const warmupMs=drift?r1(now()-warmupBegin):null,driftStart=drift?driftSnapshot(R,scene,lastCam):null;
        // A reference window starts with its own first draw; do not count a
        // gap straddling the preceding warmup as measured frame pacing.
        if(drift){lastDraw=0;lastFrame=null;}
        const measuredBegin=drift?now():0;
        win={gap:[],sim:[],update:[],render:[],calls:[],tris:[],shadowCalls:[],shadowTris:[],active:[],steps:[],simStep:[],hitches:[],bossPhases:{}};globalThis.__waveProf={};
        const dur=stop.window??(stop.boss!=null?8:moving||combatMove?6:sweepOnly||waveOnly||coverOnly||fullOnly?3:j===0?BASE:VAR);
        for(let k=dur;k>0;k-=.5){
          show(stop,i,phase,'measuring '+k.toFixed(1)+' s');await wait(.5);if(drift)recordDrift();
          if(gate&&(failure=gate.check(win,k<=.5)))break route;
        }
        if(gate&&win.gap.length<2){
          failure={stop:stop.name,reason:'too few measured draws',...settles.at(-1).final};break route;
        }
        gate=null;
        const measuredMs=drift?r1(now()-measuredBegin):null,driftEnd=drift?driftSnapshot(R,scene,lastCam):null;
        const w=win;win=null;
        hub?.restore();
        const profile=hub?.report(w.gap.length);hub=null;
        const cpuProfile=cpuProbe?.report(w.gap.length);cpuProbe=null;
        if(moving||combatMove){keys.clear();mouseSpin=false;}done++;const wp=globalThis.__waveProf||{};globalThis.__waveProf=null;const wf=Math.max(1,wp.frames||0);
        const g=R.getContext(),m=pick(w.gap,.5);
        const compactFrame=f=>f?.detail?{...f,detail:stallProbe.summarize(f.detail)}:f;
        const compactHitch=h=>h?{...h,prior:compactFrame(h.prior),current:compactFrame(h.current)}:null;
        const detailEvidence=stallProbe?{
          settling:entry.report(compactFrame),
          peak_gap:compactHitch(w.peakGap),
          peak_submit:compactHitch(w.peakSubmit)
        }:null;
        results.push({stop:stop.name,phase,frames:w.gap.length,frame_med:r1(m),frame_p95:r1(pick(w.gap,.95)),fps:Math.round(1000/(m||1)),throughput_fps:r1(1000*w.gap.length/Math.max(1,w.gap.reduce((a,b)=>a+b,0))),frame_mean:r1(w.gap.reduce((a,b)=>a+b,0)/Math.max(1,w.gap.length)),
          sim_med:r1(pick(w.sim,.5)),update_med:r1(pick(w.update,.5)),render_med:r1(pick(w.render,.5)),
          calls:Math.round(pick(w.calls,.5)),tris_k:Math.round(pick(w.tris,.5)/1000),
          ...(diagnosticShadow?{shadow_calls:Math.round(pick(w.shadowCalls,.5)),shadow_tris_k:Math.round(pick(w.shadowTris,.5)/1000),frame_p99:r1(pick(w.gap,.99)),sim_steps_med:r1(pick(w.steps,.5)),sim_step_ms:r1(pick(w.simStep,.5)),geometries:R.info.memory.geometries,textures:R.info.memory.textures,player_start:startPose,player_end:[player.x-greybox.origin,player.y,player.z].map(r1),camera:lastCam?.position.toArray().map(r1)}:{}),
          ...(reportParkShadows?{park_shadows:parkShadows(scene,R)}:{}),
          ...(sweepOnly||moving?{hitches:stallProbe?w.hitches.map(compactHitch):w.hitches,programs:R.info.programs?.length??0,assets_pending:globalThis.__assetTrace?.pending??null}:{}),
          ...(detailEvidence?{hitch_detail:detailEvidence}:{}),
          ...(order||drift?{window_s:dur,over18:w.gap.filter(x=>x>18).length,over25:w.gap.filter(x=>x>25).length,sim_mean:r1(w.sim.reduce((a,b)=>a+b,0)/Math.max(1,w.sim.length)),update_mean:r1(w.update.reduce((a,b)=>a+b,0)/Math.max(1,w.update.length)),render_mean:r1(w.render.reduce((a,b)=>a+b,0)/Math.max(1,w.render.length)),elapsed_ms:r1(now()-benchStart)}:{}),
          ...(drift?{drift_reference:stop.reference??null,warmup_s:SETTLE+GAP,warmup_ms:warmupMs,measured_ms:measuredMs,...driftGapStats(w.gap),drift_start:driftStart,drift_end:driftEnd}:{}),
          ...profile,
          ...(cpu?{cpu_phases:cpuProfile,wave_profile:duoWaveProfile(wp)}:{}),
          ...(combat?{battle:stop.battle===true,boss_test:stop.boss??null,combat_start:combatBegin,combat_end:combatState(),boss_phase_frames:w.bossPhases,combat_profile:JSON.parse(JSON.stringify(combatTimes))}:{}),
          ...(moving?{script_steps:scriptStep}:{}),
          ...(fullOnly?{gpu_full_active:!!greybox.pools.wave.waves.opticsPilot?.fullActive(),shader_errors:shaderErrors,assets_pending:globalThis.__assetTrace?.pending??null}:{}),
          ...(waveOnly?{gpu_optics_active:!!greybox.pools.wave.waves.opticsPilot?.active(),shader_errors:shaderErrors}:{}),
          ...(coverOnly?{terrain_cover_enabled:globalThis.__waveTerrainPilot===true,terrain_skipped_frames:wp.terrainSkipped||0}:{}),
          ...(pilotOnly?{cache_active:Math.round(100*w.active.reduce((a,b)=>a+b,0)/Math.max(1,w.active.length))+'%',cache_bakes:pilot?.bakes??0}:{}),
          wave_surface_ms:Math.round(100*(wp.surface||0)/wf)/100,wave_other_ms:Math.round(100*((wp.spill||0)+(wp.rings||0)+(wp.fall||0))/wf)/100,wave_skip:Math.round(100*(wp.skipSurface||0)/wf)+'%',backing:g.drawingBufferWidth+'x'+g.drawingBufferHeight,pr:R.getPixelRatio()});
      }
      globalThis.__benchOff=null;hide=null;
    }
  }finally{
    diagnostic?.dispose();diagnostic=null;pendingCompact=null;
    if(drift||census){
      document.removeEventListener('visibilitychange',recordDrift);globalThis.removeEventListener('resize',driftResize);
      for(const e of driftEvents)document.removeEventListener(e,driftInput,true);
    }
    hub?.restore();panel.remove();stallProbe?.stop();
    for(const [o,k,f] of combatRestore)o[k]=f;if(combat){keys.clear();mouseSpin=false;jumpBuffer=0;}globalThis.__benchOff=null;hide=null;globalThis.__waveProf=null;if(moving)keys.clear();perf.benchActive=false;if(overlay)overlay.style.display='';
    globalThis.step=step0;view.draw=draw0;R.render=render0;if(diagnosticShadow){shadowMap.render=shadow0;if(pilot)pilot.enabled=true}
    if(waveOnly||fullOnly){const failed=globalThis.__waveGPUFailed||globalThis.__waveFullGPUFailed;globalThis.__waveGPUFailed=!!(priorWaveGPU.failed||failed);globalThis.__waveFullGPUFailed=!!(priorWaveGPU.fullFailed||failed);greybox.pools.wave.waves.opticsPilot?.cpu();globalThis.__waveGPU=!globalThis.__waveGPUFailed&&priorWaveGPU.gpu;globalThis.__waveFullGPU=!globalThis.__waveFullGPUFailed&&priorWaveGPU.full;if(R.debug)R.debug.onShaderError=oldShaderError;}
    if(coverOnly)globalThis.__waveTerrainPilot=priorTerrain;

  }
  const saveSame=JSON.stringify(Object.entries(localStorage).sort())===saveBefore;
  const report={build:globalThis.buildVersion??(typeof buildVersion!=='undefined'?buildVersion:''),ua:navigator.userAgent,dpr:devicePixelRatio,
    viewport:innerWidth+'x'+innerHeight,flags:location.search,mode,camera_framing_pct:0,saveUnchanged:saveSame,note:'fps = reciprocal median frame time; throughput_fps = measured frames per elapsed interval; render = CPU submit time around renderer.render, not GPU time; calls/tris_k are main pass only; shadow_calls/shadow_tris_k separate when present; geometries/textures are counts, not bytes',results};
  if(parkDetail){
    report.note='Synchronous CPU wall time. Region statistics use observed spans. Null means no sample; zero means equal clock readings. Coverage is relative to all window draws. Deferred Wave and wakes are in effects. Wave internals are included in the applicable region. No Wave profile, frame pacing or GPU measurement in this mode.';
    report.instrumented=true;
    report.interruptions=[...driftInterruptions];
    report.warmup=warmups.map(({stop,settled})=>({stop,settled}));
    // Digest only after all CPU windows; no GPU timing and no timed-frame hooks.
    report.compact_shadow_witness=compactWitness??{status:'no Wave witness'};
    const w=report.compact_shadow_witness;
    if(w.status==='available'&&driftInterruptions.size)w.status='run interrupted after witness';
    if(w.ordered_rows){
      const rows=w.ordered_rows;
      try{if(globalThis.crypto?.subtle){const bytes=new TextEncoder().encode(JSON.stringify(rows));w.ordered_rows_sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')}else w.hash_status='secure SHA-256 unavailable'}catch{w.hash_status='SHA-256 unavailable'}
    }
    const body=results.map(row=>row.stop+' · '+row.draws+' draws\n'+Object.entries(row.regions).map(([label,r])=>
      label+' · '+r.samples+' samples · '+(r.mean_ms===null?'unobserved':r.mean_ms.toFixed(3)+' ms mean, '+r.p95_ms.toFixed(3)+' ms p95')).join('\n')).join('\n\n');
    globalThis.__benchResults=report;summary(report,selector,body);return;
  }
  if((sweepOnly||moving)&&globalThis.__assetTrace){
    const a=globalThis.__assetTrace,brief=phase=>a.events.filter(e=>e.phase===phase).sort((x,y)=>y.ms-x.ms).slice(0,10).map(e=>({asset:e.name,ms:r1(e.ms),ended:r1(e.end)}));
    report.asset_diagnostic={pending:a.pending,install_slowest:brief('install'),parse_sync_slowest:brief('parse-sync'),failures:a.failures.slice(0,12)};
  }
  if(combat){
    report.load_policy='StoreDoors is a startup prerequisite. Settled windows only. No cold performance claim.';
    report.startup_settling=settles[0];
    report.stop_settling=settles.slice(1);
    if(failure){report.failure=failure;report.results=[]}
  }
  if(measureHub){
    report.instrumented=true;
    report.hub_probe='CPU wall ms. Update excludes submit. Shadow and post can include driver waits. No GPU timing. Means use complete draws. Sample numbers start at 1 per window. next_gap runs to the next draw start and includes next_sim. Maxima are independent.';
  }
  if(stallProbe){report.instrumented=true;report.stall_probe=stallProbe.metadata();}
  if(order){const a=results[0],b=results.at(-1);report.matched_view=JSON.stringify(a.camera)===JSON.stringify(b.camera)&&JSON.stringify(a.player_start)===JSON.stringify(b.player_start)&&a.backing===b.backing&&a.pr===b.pr&&a.assets_pending===0&&b.assets_pending===0;report.order_note='Early and late 12s Gallery windows, explicit matched 6-unit camera, .13 pitch and backing; prefix is seven unchanged stationary sweep stops. Idle control holds the same normal game loop for a matched 42s interval; fresh launch recommended for each run. Separate render submit is CPU time. Capped pacing does not identify GPU cost.';}
  if(drift){
    const warmFailures=warmups.filter(w=>!w.settled).map(w=>w.stop);
    report.drift_warmup={policy:'Untimed real route preparation, including separately reported frame gaps and top hitches; cold stationary benchmark unchanged',limit_per_stop_ms:DRIFT_WARM_LIMIT_MS,min_per_stop_ms:DRIFT_WARM_MIN_MS,stable_ms:DRIFT_WARM_STABLE_MS,elapsed_ms:r1(warmups.reduce((n,w)=>n+w.elapsed_ms,0)),settled:warmups.length===warmStops.length&&!warmFailures.length,failures:warmFailures,stops:warmups};
    const warmReasons=report.drift_warmup.settled?[]:['warm route did not settle: '+(warmFailures.join(', ')||'incomplete warm pass')];
    report.drift=driftComparison(results,[...driftInterruptions,...warmReasons],saveSame,cpu);report.drift_route=cpu?'Focused Hub and Wave stationary stops, bracketed by identical eight-second Coolant Gallery references; opt-in CPU stamps':'Full park stationary (unchanged stops), bracketed by identical eight-second Coolant Gallery reference stops';
    if(cpu){report.instrumented=true;report.cpu_phase_note='Opt-in view CPU update phases and aligned wall-clock residual only; not GPU timing or a baseline FPS comparison. Existing per-wave bucket measurements expanded; no new water timers.';}
  }
  if(railOnly){const r=globalThis.__railBoundPilot??[];report.railPilot={active:r.length>0,tubes:r.length,originalTriangles:r.reduce((n,x)=>n+x.triBefore,0),reducedTriangles:r.reduce((n,x)=>n+x.triAfter,0)};}
  if(waveOnly||fullOnly){report.gpuFallback=!!globalThis.__waveGPUFailed||!!globalThis.__waveFullGPUFailed;report.shaderErrors=shaderErrors;}
  if(census){
    report.group_census={note:'One actual instrumented render per stop, then separate optional GPU query frames; not FPS or a measured static/drift window. GPU null means unavailable or invalid, never zero. CPU submit includes waits, not GPU time. Group totals count draw submissions, not unique meshes.',readiness_limit_ms:DRIFT_WARM_LIMIT_MS,sampling_limit_ms:3000,interruptions:[...driftInterruptions],stops:censusRows};
    const body=censusRows.map(row=>row.stop+' · '+row.park_shadows.mode+' · '+(row.settled?'settled':'unsettled')+'\n'+(row.census?.totals?.main?.calls??'unavailable')+' main draws · GPU '+(row.gpu?.status==='available'?row.gpu.median_ms+' ms':row.gpu?.status??'unavailable')).join('\n\n');
    globalThis.__benchResults=report;summary(report,selector,body);return;
  }
  globalThis.__benchResults=report;
  summary(report,selector);
}
// Wave Pool stop: same restored state, then stand on dry ground just off the pool edge, facing its centre.
function placeAtPool(){
  const W=demo.pools?.wave;if(!W)return;
  const cx=W.cx+demo.origin,cz=W.cz;let x=cx,z=cz;
  for(let r=0;r<80;r+=.5){x=cx+r;if(!demo.waterAt({x,y:(W.surface??6)-.3,z})&&r>4)break}
  x+=2.5;
  Object.assign(player,{x,z,y:player.y+12,vx:0,vy:0,vz:0});
  const face=Math.atan2(cx-x,cz-z);
  player.face=face;angle=targetAngle=face+Math.PI;
}
// Actual zero-entry beach below the upper platform, above the deepest
// seasonal wash. Keep the original upper overlook for historical A/B.
function placeAtLowerPool(){
  const o=demo.pools.wave,u=o.waterU-5.5,v=(o.edge(u,1)+o.edge(u,2))/2;
  const [lx,z]=o.point(u,v),[tx,tz]=o.point(u+8,v),x=lx+demo.origin,y=o.depth(lx,z);
  const face=Math.atan2(tx-lx,tz-z);
  Object.assign(player,{x,z,y:y+.03,vx:0,vy:0,vz:0,face});
  cx=x;cy=player.y+.85;cz=z;angle=targetAngle=face+Math.PI;pitch=targetPitch=.31;cameraDistance=7.5;airborne=false;flight='ordinary';
}
// Fixed-step CPU comparison, not an FPS benchmark. The normal parking
// save is never written by startTest; reset the moving raft clock too, so
// a phase difference cannot be mistaken for a collision regression.
async function runCollision(perf,R,selector){
  if(typeof footprintMode==='undefined')throw Error('Collision pilot not installed');
  const panel=el('div','position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100000;font:14px/1.4 system-ui;color:white;background:rgba(0,0,0,.8);padding:8px 12px;border-radius:8px;pointer-events:none;white-space:pre;text-align:center');
  const saved=JSON.stringify(Object.entries(localStorage).sort()),oldMode=footprintMode,oldPaused=paused,results=[];
  perf.benchActive=true;paused=true;cancelAnimationFrame(frameRequest);clearTouches();keys.clear();physicalKeys.clear();padStop();
  try{
    const stops=['plaza','pond','gondola','rafts','climb','gallery','canopy','orange'];
    for(const [j,id] of stops.entries()){
      panel.textContent='Collision CPU A/B · '+(j+1)+'/'+stops.length+' · '+id;
      await wait(.05);
      const row={stop:id,steps:600};
      for(const enabled of j%2?[true,false]:[false,true]){
        footprintMode=enabled?'grid':'original';startTest(id);waterClock=100;
        const ch=greybox.hillside.chute;ch.clock=0;for(const r of ch.rafts){r.heave=r.heaveSpeed=0;r.loaded=false}ch.place(0,null);
        const random=Math.random;let seed=1751;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
        let checksum=0;const points=[],metric0={...footprintMetrics},start=now();
        try{for(let i=0;i<600;i++){
          keys.clear();keys.add(['KeyW','KeyD','KeyS','KeyA'][Math.floor(i/150)]);
          if(i%150<35)keys.add('Space');if(i%150===12)jumpBuffer=.21;protection=60;step(1/120);
          if(i%12===0)points.push([player.x,player.y,player.z,player.vx,player.vy,player.vz,flight,health]);checksum+=player.x+player.y+player.z;
        }}finally{Math.random=random;keys.clear();}
        row[enabled?'indexed':'original']={elapsed:r1(now()-start),checksum,points,queries:footprintMetrics.queries-metric0.queries,mismatches:footprintMetrics.mismatches-metric0.mismatches};
      }
      row.maxDiff=Math.max(...row.original.points.flatMap((a,i)=>a.slice(0,6).map((v,k)=>Math.abs(v-row.indexed.points[i][k]))));
      row.stateDiff=row.original.points.filter((a,i)=>a[6]!==row.indexed.points[i][6]||a[7]!==row.indexed.points[i][7]).length;
      row.start=row.original.points[0];row.end=row.original.points.at(-1);
      delete row.original.points;delete row.indexed.points;results.push(row);
      render(0);await wait(.05);
    }
  }finally{footprintMode=oldMode;keys.clear();physicalKeys.clear();perf.benchActive=false;paused=oldPaused;previous=accumulator=0;if(!paused)frame(performance.now());panel.remove();}
  const report={build:typeof buildVersion==='string'?buildVersion:'',mode:'collision',ua:navigator.userAgent,dpr:devicePixelRatio,viewport:innerWidth+'x'+innerHeight,flags:location.search,camera_framing_pct:0,saveUnchanged:JSON.stringify(Object.entries(localStorage).sort())===saved,gridFallback:footprintFailed,note:'Fixed 600-step CPU batches, not FPS. Identical movement inputs; original and grid share current process, compare checksums and position/state. Grid fallback means results are not a valid speedup claim.',results};
  globalThis.__benchResults=report;summary(report,selector);
}
function table(report){
  const collision=report.mode==='collision',diagnosticShadow=report.results.some(r=>r.shadow_calls!==undefined);
  const head=collision?['stop','original ms','grid ms','pos diff','state diff','mismatches']:['stop','phase','fps','frame med/p95 ms','sim','update','render(CPU)','main calls','main tris k',...(diagnosticShadow?['shadow calls','shadow tris k']:[]),'wave surf/other ms','skip'];
  const rows=collision?report.results.map(r=>[r.stop,r.original.elapsed,r.indexed.elapsed,r.maxDiff,r.stateDiff,r.indexed.mismatches]):report.results.map(r=>[r.stop.split(' (')[0],r.phase,r.fps,r.frame_med+' / '+r.frame_p95,r.sim_med,r.update_med,r.render_med,r.calls,r.tris_k,...(diagnosticShadow?[r.shadow_calls,r.shadow_tris_k]:[]),r.wave_surface_ms+' / '+r.wave_other_ms,r.wave_skip]);
  const w=head.map((h,i)=>Math.max(h.length,...rows.map(r=>String(r[i]).length)));
  const line=r=>r.map((c,i)=>String(c).padEnd(w[i])).join('  ');
  return (collision?'Fixed simulation-step batches; not FPS. Position/state difference should be zero.\n\n':'ms are per-frame medians. render = CPU submit, not GPU.\n\n')+line(head)+'\n'+rows.map(line).join('\n');
}
function summary(report,selector,body=table(report)){
  const ui=globalThis.joelDev,box=document.createElement('div');
  box.className='dev-stack';ui.benchmark.tests.append(box);
  const pre=document.createElement('pre');pre.style.margin='0 0 8px';
  pre.textContent=report.mode==='wavewalls'?body:`Joelbot ${report.mode||'benchmark'} · ${report.build} · dpr ${report.dpr} · ${report.viewport} · backing ${report.results[0]?.backing??report.group_census?.stops[0]?.before?.display?.backing??'diagnostic'} · save unchanged: ${report.saveUnchanged}\n`+body;

  const copy=document.createElement('button'),again=document.createElement('button'),exit=document.createElement('button');
  copy.textContent='Copy JSON';again.textContent='Choose another';exit.textContent='Exit benchmark';
  const details=document.createElement('details'),title=document.createElement('summary');
  title.textContent='Results · '+report.mode;details.append(title,pre);
  if(report.failure){
    const f=report.failure,p=f.park_shadows,msg=document.createElement('p');
    msg.setAttribute('role','alert');
    msg.textContent='Benchmark failed · '+f.stop+' · '+f.reason+' · requested '+p.requested+
      ', actual '+p.mode+' (atlas '+p.ready+', '+p.casters+' casters, '+(p.reason??'no atlas')+') · pending assets/park '+
      f.assets_pending+'/'+f.park_pending+' · asset failures '+f.failures+'. No valid measurements.';
    pre.textContent=msg.textContent;box.append(msg);
  }
  if(report.results?.[0]?.park_shadows){
    const status=document.createElement('p'),counts=new Map();
    for(const {park_shadows:{mode}} of report.results)counts.set(mode,(counts.get(mode)||0)+1);
    status.textContent=(report.load_policy?'Settled run · StoreDoors prepared · ':'')+'Shadow modes at each stop’s end · '+[...counts].map(([mode,n])=>n+' '+mode).join(' · ');
    const stops=report.results.map(r=>
      r.stop+' · '+r.park_shadows.mode+'\n'+r.frame_med+' / '+r.frame_p95+' ms · '+r.shadow_calls+' shadow calls');
    pre.textContent='Median / p95 frame time · median shadow draws\n\n'+stops.join('\n\n')+'\n\n'+pre.textContent;
    box.append(status);
  }
  if(report.drift){
    const status=document.createElement('p'),d=report.drift,a=report.results[0],b=report.results.at(-1);
    status.textContent=(d.comparable?'Reference stable · eligible for a matched comparison':'Reference/route inconclusive · do not claim a performance difference')+
      (a?.drift_reference==='early'&&b?.drift_reference==='late'?' · early / late: '+a.throughput_fps+' / '+b.throughput_fps+' FPS throughput, p95 '+a.frame_p95+' / '+b.frame_p95+' ms, >100 ms freezes '+a.freezes_over_100ms+' / '+b.freezes_over_100ms:'')+
      (d.reasons.length?' · '+d.reasons.join('; '):'')+(d.route_windows.some(x=>!x.comparable)?' · route window checks incomplete; see JSON':'');
    box.append(status);
    if(report.drift_warmup){
      const warm=report.drift_warmup,diag=document.createElement('p');
      diag.textContent='Untimed warm pass · '+warm.stops.length+' stops · '+(warm.elapsed_ms/1000).toFixed(1)+' s · '+warm.stops.reduce((n,w)=>n+w.freezes_over_100ms,0)+' >100 ms freezes · '+(warm.settled?'settled':'not fully settled')+' · separate hitch data in JSON; cold stationary test unchanged';box.append(diag);
    }
  }
  box.append(copy,again,exit,details);
  copy.onclick=()=>copyDiagnostic(JSON.stringify(report,null,1),copy,box);
  again.onclick=()=>{box.remove();selector()};
  exit.onclick=ui.exit;
  ui.showBench(copy);
}

// Independent bounded high-refresh pacing analysis. Only called by the opt-in trace.
function createPacingTrace(){
  const distribution=new Uint32Array(501),cadence=new Float32Array(96),history=[],top=[],recent=[],zones=new Map(),pending=[];
  let total=0,late=0,max=0,base=null,lastBase=null,threshold=16.667,lastThreshold=16.667,cn=0,ci=0,active=null,lateMs=0,source='draw';
  const rounded=n=>Math.round(n*10)/10;
  const rank=(a,b)=>b.peak.gap-a.peak.gap||b.duration-a.duration;
  function close(){
    if(!active)return;
    active.duration=rounded(active.duration);
    top.push(active);top.sort(rank);if(top.length>16)top.pop();
    recent.push(active);if(recent.length>8)recent.shift();
    active=null;
  }
  function reset(){close();history.length=0;pending.length=0;cn=ci=0;if(base!==null){lastBase=base;lastThreshold=threshold}base=null;threshold=16.667;}
  function push(drawGap,prior,current,pc,cc,pose){
    const measured=pc&&cc&&cc.raf>pc.raf?cc.raf-pc.raf:drawGap;
    if(!(measured>0&&Number.isFinite(measured)))return;
    if(pc&&cc&&cc.raf>pc.raf)source='rAF timestamp';
    total++;max=Math.max(max,measured);distribution[Math.min(500,Math.ceil(measured*2))]++;
    if(measured<=50){
      cadence[ci]=measured;ci=(ci+1)%cadence.length;cn=Math.min(cn+1,cadence.length);
      if(cn>=24&&(base===null||cn===24||total%96===0)){
        const sorted=Array.from(cadence.subarray(0,cn)).sort((a,b)=>a-b);
        // Estimate the fast, regularly achieved cadence, not screen refresh.
        base=sorted[Math.floor((sorted.length-1)*.2)];threshold=Math.max(10,Math.min(25,base*1.5));
      }
    }
    const r={at:cc?.raf??pose.at,gap:rounded(measured),drawGap:rounded(drawGap),priorCpu:pc?.cpu??null,
      render:prior?.render??null,shadowCpu:prior?.shadow_cpu??null,update:prior?.update??null,sim:prior?.sim??null,
      after:cc?.after_previous??null,entry:cc?.entry_delay??null,programs:prior?.programs??null,
      deltaPrograms:prior&&current?current.programs-prior.programs:null,gl:pc?.gl??null,player:pose.player,pending:pose.pending};
    if(current.programFrame){
      r.priorProgramSeq=prior?.programFrame?.seq??null;
      r.currentProgramSeq=current.programFrame.seq;
      if(prior?.programFrame)prior.programFrame.nextGapMs=measured;
    }
    for(let i=pending.length-1;i>=0;i--){const e=pending[i];e.after.push(r);if(e.after.length>=2)pending.splice(i,1);}
    if(measured>threshold){
      late++;lateMs+=measured;
      const [x,,z]=pose.player,key=Math.floor(x/20)+','+Math.floor(z/20);
      let zone=zones.get(key);
      if(!zone&&zones.size<384){zone={cell:key,frames:0,peak:0};zones.set(key,zone)}
      if(zone){zone.frames++;zone.peak=Math.max(zone.peak,r.gap)}
      if(!active)active={start:r.at,frames:0,duration:0,peak:r,before:history.slice(-3),after:[]};
      active.frames++;active.duration+=measured;
      if(r.gap>=active.peak.gap){
        active.peak=r;active.before=history.slice(-3);active.after=[];
        if(!pending.includes(active))pending.push(active)
      }
    }else close();
    history.push(r);if(history.length>6)history.shift();
  }
  function quantile(p){if(!total)return null;const n=Math.ceil(total*p);let sum=0;for(let i=0;i<distribution.length;i++){sum+=distribution[i];if(sum>=n)return i===500?'>249.5':i/2}return null;}
  function report(){
    const buckets={};let floor=0;
    for(const limit of [8,10,12,16.5,20,25,33.5,50,100,250]){let count=0;for(let i=floor;i<=limit*2&&(i<500);i++)count+=distribution[i];buckets[(floor?((floor-1)/2)+'–':'≤')+limit]=count;floor=limit*2+1}
    buckets['≥250']=distribution[500];
    return {source,fast_cadence_ms:(base??lastBase)===null?null:rounded(base??lastBase),late_threshold_ms:rounded(base===null?lastThreshold:threshold),threshold_adaptive:true,frames:total,late_frames:late,
      late_percent:total?rounded(late*100/total):0,late_ms:rounded(lateMs),p50_ms:quantile(.5),p95_ms:quantile(.95),p99_ms:quantile(.99),max_ms:rounded(max),
      bins:buckets,worst:[...top,...(active?[active]:[])].sort(rank).slice(0,16),recent:[...recent,...(active?[active]:[])].slice(-8),
      hotspots:[...zones.values()].sort((a,b)=>b.frames-a.frames||b.peak-a.peak).slice(0,12),
      note:'rAF gaps estimate animation callback pacing, not physical display present time. Adaptive late threshold = 1.5× fast p20 cadence bounded 10–25ms; startup defaults to 16.7ms. priorCpu/render/shadowCpu/update/sim describe previous callback; after and entry describe current callback. Browser scheduling, compositor, graphics waits, and unrelated work are not separately identified. Hotspots are counts, not rates normalized for time spent. Context is bounded. Histogram quantiles are approximate 0.5ms upper bounds.'};
  }
  return {push,reset,report};
}

// Local only: opt-in real-play slow-frame capture. No network, no save changes,
// no camera teleport, no frame-rate manipulation. Capture the worst sustained
// drops, keeping enough context to distinguish CPU submit from simulation/loads.
function installPlayTrace(R,startProgramTrace,createUploads,observePond,perf){
  // The pause menu is a modal dialog: descendants alone can receive clicks.
  // Place this optional control inside the existing developer panel.
  const btn=document.createElement('button');btn.type='button';
  const host=globalThis.joelDev.active;
  btn.disabled=true;host.querySelector('p').after(btn);
  btn.textContent='Copy performance trace';
  const worst=[],recent=[],hist=new Uint32Array(5),pacing=createPacingTrace();let frames=0,slow=0,last=0,prior=null,active=null,start=now(),acc={sim:0,steps:0,submit:0,shadowCpu:0,sc:0,st:0},cam=null;
  let initialized=false;
  const ready=setInterval(()=>{
    if(typeof greybox==='undefined'||!greybox||typeof view==='undefined'||!view?.draw)return;
    clearInterval(ready);
    const step0=globalThis.step,draw0=view.draw,render0=R.render,shadow0=R.shadowMap.render;
    // The old timer began inside view.draw, so a hitch outside simulation or
    // renderer submission appeared unexplained. On this opt-in trace only,
    // time the entire rAF callback and a few cheap non-draw phase boundaries.
    const pond=observePond?.(perf,()=>cam);
    let callback=null,previousCallback=null,lastFinish=0;
    const callback0=globalThis.frame,score0=globalThis.updateScore,gameRender0=globalThis.render,
      poll0=globalThis.pollGamepads,compass0=globalThis.drawObjectiveCompass;
    function timePhase(fn,key){return function(...args){
      const c=callback;if(!c)return fn.apply(this,args);
      const t=now();try{return fn.apply(this,args)}finally{c[key]=r1((c[key]||0)+now()-t)}
    }}
    if(typeof score0==='function')globalThis.updateScore=timePhase(score0,'score');
    if(typeof gameRender0==='function')globalThis.render=timePhase(gameRender0,'game_render');
    if(typeof poll0==='function')globalThis.pollGamepads=timePhase(poll0,'gamepad');
    if(typeof compass0==='function')globalThis.drawObjectiveCompass=timePhase(compass0,'compass');
    if(typeof callback0==='function')globalThis.frame=function(raf){
      const t=now(),playing=!paused&&!document.hidden;
      if(!playing){
        journal?.reset();pacing.reset();lastFinish=0;previousCallback=null;
        const result=callback0(raf);
        if(paused)pond?.pauseFrame();
        return result;
      }
      const c=callback={raf:r1(raf-start),entry_delay:r1(Math.max(0,t-raf)),after_previous:r1(lastFinish?Math.max(0,t-lastFinish):0)};
      journal?.begin();let completed=false;
      try{const result=callback0(raf);completed=true;return result}finally{
        if(completed)journal?.end();
        const end=now();c.cpu=r1(end-t);lastFinish=end;previousCallback=c;callback=null;
      }
    };
    // Attribute costly WebGL uploads/compilation, but do not wrap hundreds
    // of draw calls or call getError/fences (which could add their own stalls).
    const gl=R.getContext();
    // The optional private crash journal is deliberately separate from the
    // ordinary trace and park save. It records small pre/post checkpoints in
    // the current boss fight, including when a frame never returns. Reload to
    // copy the previous run; nothing is sent anywhere automatically.
    const journalOn=new URLSearchParams(location.search).get('crash')==='1';
    let journal=null;
    if(journalOn){
      const key='joelbot.diagnostic.bruiser.v1',rows=[],stamp=Date.now();
      let priorJournal=null;
      try{const q=JSON.parse(localStorage.getItem(key)||'null');if(q?.schema===1&&Array.isArray(q.rows))priorJournal=q}catch{}
      const recover=document.createElement('button');recover.type='button';
      recover.textContent=priorJournal?'Copy previous Bruiser crash journal':'Copy current Bruiser crash journal';
      btn.after(recover);
      const current=()=>({schema:1,build:buildVersion,started:stamp,rows:rows.slice(),note:'Private opt-in checkpoint journal; last render-start without matching end can indicate a stall, not proof of a crash. No automatic reporting.'});
      recover.onclick=()=>copyDiagnostic(JSON.stringify(priorJournal||current(),null,1),recover,host,'Copied Bruiser crash journal');
      let lastKey='',lastSample=-Infinity,pending=false,rendered=false;
      const persist=(stage,extra={})=>{
        const b=greybox?.bruiser,i=R.info;
        rows.push({at:Date.now()-stamp,stage,phase:b?.phase,hits:b?.hits,charge:b?.chargeSerial,index:b?.chargeIndex,age:r1(b?.age??0),health,
          player:[player.x-greybox.origin,player.y,player.z].map(r1),backup:b?.backup?.filter(e=>!e.dead).length,
          programs:i.programs?.length,geometries:i.memory.geometries,textures:i.memory.textures,calls:i.render.calls,pending:globalThis.__assetTrace?.pending??null,contextLost:gl.isContextLost(),...extra});
        if(rows.length>36)rows.shift();
        try{localStorage.setItem(key,JSON.stringify(current()))}catch{}
      };
      const inFight=()=>{const b=greybox?.bruiser;return !!(greybox?.active&&b&&(b.pending||b.cleanup))};
      journal={
        begin(){
          if(!inFight()||paused||document.hidden)return;
          const b=greybox.bruiser,k=[b.phase,b.hits,b.chargeSerial,b.chargeIndex,health].join('|'),t=now();
          if(k===lastKey&&t-lastSample<900)return;
          lastKey=k;lastSample=t;pending=true;rendered=false;persist('frame-start');
        },
        renderStart(){if(pending&&!rendered){rendered=true;persist('render-start')}},
        end(){if(pending){persist('frame-end');pending=false}},
        reset(){pending=false},
      };
      gl.canvas.addEventListener('webglcontextlost',e=>persist('context-lost',{status:String(e.statusMessage||'').slice(0,200)}));
      gl.canvas.addEventListener('webglcontextrestored',()=>persist('context-restored'));
      window.addEventListener('error',e=>{if(inFight())persist('error',{message:String(e.message||'').slice(0,200)})});
      window.addEventListener('unhandledrejection',e=>{if(inFight())persist('rejection',{message:String(e.reason||'').slice(0,200)})});
      globalThis.__bruiserCrashJournal=()=>({previous:priorJournal,current:current()});
    }
    const programs=startProgramTrace?.(R,(name,ms)=>{
      if(callback){const rows=callback.gl??=[];if(rows.length<12)rows.push([name,r1(ms)])}
    },createUploads);
    if(!programs)for(const name of ['bufferData','bufferSubData','texImage2D','texSubImage2D','generateMipmap','compileShader','linkProgram','getProgramParameter','getShaderParameter']){
      const fn=gl[name];if(typeof fn!=='function')continue;
      try{gl[name]=function(...args){const t=now();try{return fn.apply(this,args)}finally{
        const ms=now()-t;if(callback&&ms>=2){const rows=callback.gl??=[];if(rows.length<12)rows.push([name,r1(ms)])}
      }}}catch{}
    }
    const longEntries=[];
    try{if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
      new PerformanceObserver(list=>{for(const e of list.getEntries()){longEntries.push({at:r1(e.startTime-start),ms:r1(e.duration),name:e.name});if(longEntries.length>50)longEntries.shift()}}).observe({entryTypes:['longtask']});
    }}catch{}
    globalThis.step=dt=>{const t=now();step0(dt);acc.sim+=now()-t;acc.steps++};

    R.shadowMap.render=function(...a){const i=R.info.render,c=i.calls,t=i.triangles;const begin=now();const r=shadow0.apply(this,a);acc.shadowCpu+=now()-begin;acc.sc+=i.calls-c;acc.st+=i.triangles-t;return r};
    R.render=(scene,camera)=>{journal?.renderStart();const t=now();const result=render0(scene,camera);acc.submit+=now()-t;cam=camera;return result};
    const finish=()=>{
      if(!active)return;
      recent.push(active);if(recent.length>18)recent.shift();
      if(active.frames>=3||active.peak>=33.3){
        worst.push(active);worst.sort((a,b)=>b.peak-a.peak||b.ms-a.ms);if(worst.length>30)worst.pop();
      }
      active=null;
    };
    // Pausing stops normal renders, so keep the copy control and time origin
    // in sync independently; don't turn time spent in menus into a hitch.
    const idle=()=>{
      if(paused||document.hidden){last=0;prior=null;finish();pacing.reset();acc={sim:0,steps:0,submit:0,shadowCpu:0,sc:0,st:0}}};
    setInterval(idle,125);
    document.addEventListener('visibilitychange',idle);
    view.draw=s=>{
      const t=now(),gap=last?t-last:0,playing=!paused&&!document.hidden&&!!demo?.greybox&&!!health;
      if(playing)programs?.begin();
      const result=draw0(s),spent=now()-t,info=R.info;
      if(pond&&!playing&&!paused)pond.reset();
      if(!playing){last=0;prior=null;finish();pacing.reset();acc={sim:0,steps:0,submit:0,shadowCpu:0,sc:0,st:0};return result}
      const frame={sim:r1(acc.sim),steps:acc.steps,update:r1(Math.max(0,spent-acc.submit)),render:r1(acc.submit),
        shadow_cpu:r1(acc.shadowCpu),calls:info.render.calls,tris_k:Math.round(info.render.triangles/1000),shadow_calls:acc.sc,shadow_tris_k:Math.round(acc.st/1000),
        programs:info.programs?.length??0,geometries:info.memory.geometries,textures:info.memory.textures};
      if(programs){
        const pf=frame.programFrame=programs.end(acc.submit,greybox.club);
        pf.shadowMs=acc.shadowCpu;
        if(pf.added||createUploads){
          pf.raf=callback?.raf??null;pf.yaw=r1(angle);pf.health=health;
          pf.shadowCalls=acc.sc;pf.shadowTriangles=acc.st;
          pf.xyz=[player.x-greybox.origin,player.y,player.z].map(r1);
          pf.camera=cam?[cam.position.x-greybox.origin,cam.position.y,cam.position.z].map(r1):null;
          pf.pending=globalThis.__assetTrace?.pending??null;
        }
      }
      pond?.draw(frame.programFrame,acc.submit);
      if(gap>0){pacing.push(gap,prior,frame,previousCallback,callback,{at:r1(t-start),player:[player.x-greybox.origin,player.y,player.z].map(r1),pending:globalThis.__assetTrace?.pending??null});frames++;if(gap>1000/60)slow++;
        hist[gap<=1000/144?0:gap<=1000/100?1:gap<=1000/60?2:gap<=1000/30?3:4]++;
        if(gap>1000/60){
          if(!active)active={frames:0,ms:0,peak:0,at:r1(last-start)};
          active.frames++;active.ms=r1(active.ms+gap);
          if(gap>active.peak){active.peak=r1(gap);active.at_peak=r1(t-start);
            active.player=[player.x-greybox.origin,player.y,player.z].map(r1);active.camera=cam?[cam.position.x-greybox.origin,cam.position.y,cam.position.z].map(r1):null;
            active.yaw=r1(angle);active.flight=flight;active.health=health;active.prior=prior;active.current=frame;
            active.asset_work=(globalThis.__assetTrace?.events||[]).filter(e=>e.phase!=='fetch+decode'&&e.end>=last-20&&e.start<=t+2).sort((a,b)=>b.ms-a.ms).slice(0,4).map(e=>({asset:e.name,phase:e.phase,ms:r1(e.ms)}));
            active.pending=globalThis.__assetTrace?.pending??null;
            active.prior_callback=previousCallback;
            active.current_callback=callback;

          }
        }else finish();
      }
      last=t;prior=frame;acc={sim:0,steps:0,submit:0,shadowCpu:0,sc:0,st:0};return result;
    };
    initialized=true;btn.disabled=false;
    const status=host.querySelector('p');
    status.textContent=host.dataset.mode+' · recording';
    globalThis.__copyPlayTrace=()=>{
      const rows=active&&(active.frames>=3||active.peak>=33.3)?[...worst,active].sort((a,b)=>b.peak-a.peak).slice(0,30):worst.slice();
      const g=R.getContext(),a=globalThis.__assetTrace;
      return {build:buildVersion,ua:navigator.userAgent,viewport:innerWidth+'x'+innerHeight,backing:g.drawingBufferWidth+'x'+g.drawingBufferHeight,pr:R.getPixelRatio(),frames,slow_frames:slow,slow_percent:frames?r1(slow*100/frames):0,
        ...startProgramTrace&&{programTrace:programs?.report()??null},
        ...pond&&{pond:pond.report()},
        frame_bins:{'144+':hist[0],'100-144':hist[1],'60-100':hist[2],'30-60':hist[3],'under30':hist[4]},worst:rows,recent:active?[...recent,active].slice(-18):recent.slice(),
        asset_diagnostic:a?{pending:a.pending,install_slowest:a.events.filter(e=>e.phase==='install').sort((x,y)=>y.ms-x.ms).slice(0,8).map(e=>({asset:e.name,ms:r1(e.ms)})),failures:a.failures}:null,
        pacing:pacing.report(),long_tasks_supported:!!globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask'),long_tasks:longEntries, note:'render CPU submit only, prior/current frame; shadow submissions separate; gaps across pause/background excluded. Callback cpu includes all game work; after_previous is time between callbacks, including browser scheduling, graphics waits and unrelated work; entry_delay is callback timestamp delay; gl lists individual calls >= 2ms. Long tasks only when supported.'};
    };
  },250);
  btn.onclick=async()=>{
    if(!initialized)return;
    const t=JSON.stringify(globalThis.__copyPlayTrace(),null,1);
    await copyDiagnostic(t,btn,host,'Copied performance trace');
  };
}
