// Shared private hub routes and lightweight pause controls.
(()=>{
const launcher=document.getElementById('dev-launcher');
const game='/playground/',normal=game+'?map=greybox&dev=1',cold='/playground-cold/?map=greybox&dev=1';
const routes={
 manual:normal+'&menu=0&perf&sweep=1&playbench=manual',
 replay:normal+'&menu=0&perf&sweep=1&playbench=hub',
 bench:normal+'&perf&bench&sweep=1',
 trace:normal+'&perf&bench&trace=1&sweep=1',
 shaders:normal+'&perf&bench&trace=1&sweep=1&programs=1&uploads=1',
 shadows:normal+'&perf&bench&shadows=pilot',
 baked:normal+'&shadows=baked',
 waveshadows:normal+'&perf&bench&shadows=pilot&shadowzone=wave',
 hud:normal+'&perf',
 aces:normal+'&lighting=aces&lightingenv=1',
 porch:normal+'&lighting=aces&lightingenv=1&lightingao=1',
 lightingbase:normal,
 fresh:cold+'&menu=1',
 cold:cold+'&menu=1&loadbench=1&sweep=1',
 warm:normal+'&menu=1&loadbench=1&sweep=1'
};
if(launcher){
const groups=[
 ['Play',[
  ['Regular game','Current live build and normal save',game,'primary'],
  ['Legacy camera comparison','Original camera behavior',normal+'&camera=legacy'],
  ['Summit Warden wide terraces','Unsaved checkpoint on the regular wide layout',normal+'&summitlayout=wide&menu=0'],
  ['Summit Warden · Final blow','Unsaved final attack checkpoint; land the hit to start the cutscene',normal+'&summitlayout=wide&menu=0&wardenfinal=1'],
  ['Canyon Passage · Intro cutscene','Unsaved arrival checkpoint',normal+'&canyonintro=1&menu=0'],
  ['Secret disco · Entrance','Unsaved storefront checkpoint; enter the lift to reach the optional boss',normal+'&club=1&menu=0'],
  ['Secret disco · Final blow','Unsaved last hit',normal+'&djfinal=1&menu=0'],
  ['Secret disco · Before DJ fight','Unsaved checkpoint inside the club, before the encounter begins',normal+'&dj=1&menu=0'],
 ]],
 ['Camera tests',[
  ['Camera test - Staff Gate','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=staff&menu=0'],
  ['Camera test - Raft Crossing','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=rafts&menu=0'],
  ['Camera test - Filter Works','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=works&menu=0'],
  ['Camera test - Canopy Court','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=canopy&menu=0'],
 ]],
 ['Performance',[
  ['Trace live play','Start / stop / copy · normal saves and controls',routes.manual],
  ['Hub fight replay','Replay recorded actual gameplay · isolated, unsaved',routes.replay],
  ['Benchmarks','Choose a test, then Run',routes.bench],
  ['Trace / hitch capture','Live main-thread and render diagnostics',routes.trace],
  ['Duo · Upload and shader trace','Pond approach · Pause → Dev Tools → Performance → Copy performance trace',routes.shaders],
  ['Shadow comparison','Fixed-shadow pilot benchmark',routes.shadows],
  ['Wave Pool shadow comparison','Optional cached/live A/B; no save changes',routes.waveshadows],
  ['Baked park shadows','Persistent distant static shadows · optional',routes.baked],
  ['ACES lighting trial','Adjusted regional lighting · optional',routes.aces],
  ['ACES + hotel porch bake','Canyon Boardwalk · ambient occlusion and timber bounce',routes.porch],
  ['FPS / performance HUD','Play with performance diagnostics',routes.hud],
 ]],
 ['Audio',[
  ['Soundtrack review','Current soundtrack and archived tracks','https://dev.joelmontgomery.graphics/soundtrack-review/'],
 ]],
 ['Loading',[
  ['Fresh-cache reset','Cold assets, unchanged save',routes.fresh],
  ['Fresh-cache loading benchmark','Continue, then Pause → Dev Tools → Performance → Copy JSON',routes.cold],
  ['Warm-cache loading benchmark','Continue, then Pause → Dev Tools → Performance → Copy JSON',routes.warm],
 ]]
];
// Installed iOS web apps use an explicit same-window navigation. Desktop
// links retain modifier-click / copy / open-in-new-tab behavior.
function sameWindow(a){
 a.target='_self';
 a.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(navigator.standalone||matchMedia('(display-mode: standalone)').matches){e.preventDefault();location.assign(a.href)}
 });
 return a;
}
function fill(root){
 for(const [title,items] of groups){
  const section=document.createElement('section'),h=document.createElement('h2'),links=document.createElement('div');
  h.textContent=title;links.className='dev-links';
  for(const [name,desc,href,style] of items){
   const a=document.createElement('a'),b=document.createElement('strong'),small=document.createElement('small');
   a.className='dev-link'+(style?' '+style:'');a.href=href;b.textContent=name;small.textContent=desc;a.append(b,small);links.append(sameWindow(a));
  }
  section.append(h,links);root.append(section);
 }

}
 fill(launcher);
 const badge=document.getElementById('dev-build');
 let checking=false,checkedAt=0;
 async function checkBuild(){
  if(!badge||checking)return;
  checking=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const url=new URL('./index.html',location.href);url.searchParams.set('devbuild',Date.now());
   const r=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:controller.signal});
   if(!r.ok)throw Error('version response');
   const match=(await r.text()).match(/\.\/game\.js\?v=(0\.\d+\.0-[a-zA-Z0-9_-]+)/);
   if(!match)throw Error('version missing');
   badge.textContent='Current build · v'+match[1];
  }catch{badge.textContent='Current build · unavailable'}
  finally{clearTimeout(timer);checkedAt=Date.now();checking=false}
 }
 checkBuild();
 addEventListener('pageshow',e=>{if(e.persisted)checkBuild()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checkedAt>30000)checkBuild()});
 return;
}

const modes=[
 ['hubcombat','Hub battle + Bruiser'],['static','Full park · stationary'],
 ['bottleneck','Wave GPU / CPU'],['wavewalls','Wave Pool walls · Duo A/B'],
 ['gallerybottleneck','Gallery GPU / CPU'],['galleryorder','Gallery · before / after park'],
 ['galleryorderidle','Gallery · idle control'],['galleryhitch','Gallery · hitch detail'],['movement','Scripted movement'],
 ['collision','Collision CPU A/B'],['wave','Wave optics CPU / GPU'],
 ['wavefull','Wave full GPU A/B'],['wavecover','Wave terrain cover A/B'],
 ['rail','Rail geometry'],['subsystems','Subsystem breakdown'],
 ['shadows','Plaza shadows A/B'],['waveshadows','Wave Pool shadows A/B'],
 ['outfit','Outfit benchmark']
];
// Only game.js mounts controls, after deciding whether this is an isolated runner.
// Keep all instrumentation imports behind a user action or an existing deep link.
const q=new URLSearchParams(location.search);
const hud=q.has('perf')||q.get('analytics')==='true';
const bench=hud&&(q.has('bench')||q.get('analytics')==='true');
const live=bench&&q.get('trace')==='1';
const fresh=location.pathname.startsWith('/playground-cold/');
const loading=q.get('loadbench')==='1';
const exit=()=>location.replace(game);
function add(parent,tag,text){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 parent.append(el);return el;
}
function button(parent,name,action){
 const b=add(parent,'button',name);b.type='button';b.onclick=action;return b;
}
function group(parent,name){
 const section=add(parent,'details');
 add(section,'summary',name);
 const body=add(section,'div');body.className='dev-stack';
 return body;
}
function setup(mode){
 // "bench" is still a presence flag. A known value also preselects the
 // requested test. Never translate a selection into an automatic run.
 if(mode==='outfit'){
  const url=new URL(game+'?map=greybox&outfitBench=1&perf',location.origin);
  for(const k of ['pr','aa','shadow','shadows'])if(q.has(k))url.searchParams.set(k,q.get(k));
  location.assign(url.href);return;
 }
 const shadow=['shadows','waveshadows'].includes(mode);
 const url=new URL(shadow?routes[mode]:routes.bench,location.origin);
 if(shadow&&bench&&!live){
  // Preserve explicit renderer comparisons from independent legacy links.
  for(const key of ['aa','pr','shadow','wavegpu','rails','collision'])if(q.has(key))url.searchParams.set(key,q.get(key));
 }
 url.searchParams.set('bench',mode);
 location.assign(url.href);
}
let panel,recorder,tests,choice,run,active;
async function installRecorder(hub){
 const [{installPlaybench},{perf}]=await Promise.all([
  import('./playbench.js?v=0.1520.0-dev&pause=1&wheel=1&ridgeDev=1'),import('./perf-diag.js?v=0.1520.0-dev&pause=1&stall=1')
 ]);
 if(!globalThis.__playbench)installPlaybench(hub,perf.renderer,recorder);
}
function touchControls(){
 const box=add(panel,'div');box.className='dev-stack';
 let report,copyDiagnostic;
 const start=button(box,'Start Touch input trace',async()=>{
  if(jumpTrace){jumpTrace.stop();return}
  start.disabled=true;
  try{
   const [trace,clipboard]=await Promise.all([
    import('./jump-trace.js?v=4'),import('./perf-copy.js?v=0.855.0-dev')
   ]);
   if(!paused||!pauseMenu.open||pauseExitTimer||pauseMenu.dataset.page!=='main'||
      !devTools.open||!panel.parentElement.open||speaker||replayPreview||globalThis.joelTitle?.active)return;
   copyDiagnostic=clipboard.copyDiagnostic;
   jumpTrace=trace.recordJumpTrace(data=>{
    report=data;
    start.textContent='Start new Touch input trace';
    status.textContent='Stopped · '+data.counts.touchStarts+' touch starts · '+data.counts.downs+' pointer downs';
   });
   report=null;
   box.querySelector('textarea')?.remove();
   start.textContent='Stop Touch input trace';
   copy.hidden=false;copy.textContent='Copy Touch report';
   status.textContent='Recording for up to 2 min. Copy stops recording.';
   resumeGame(false);
  }catch(error){status.textContent='Could not start Touch trace. Try again.';console.error(error)}
  finally{start.disabled=false}
 });
 const copy=button(box,'Copy Touch report',()=>{
  jumpTrace?.stop('copy');
  if(!report)return;
  box.querySelector('textarea')?.remove();
  copyDiagnostic(JSON.stringify(report),copy,box,'Copied Touch report');
 });
 copy.hidden=true;
 const status=add(box,'p','Resumes play. Pause after a miss and copy here.');
 status.setAttribute('aria-live','polite');
}
function mount(){
 if(panel)return;
 const root=document.createElement('div');devUpgrades.after(root);
 panel=group(root,'Performance');panel.id='dev-performance';
 active=add(panel,'div');active.id='dev-active';active.className='dev-stack';active.setAttribute('aria-live','polite');
 if(hud||loading||fresh){
  const programs=q.get('dev')==='1'&&q.has('perf')&&q.has('bench')&&q.get('programs')==='1';
  let mode=playMode==='manual'?'Live trace tools':'Performance HUD';
  if(fresh)mode='Fresh cache';
  if(loading)mode=fresh?'Cold load':'Warm load';
  if(bench)mode='Benchmark mode';
  if(live)mode=!programs?'Hitch trace':q.get('uploads')==='1'?'Upload & shader trace':'Shader trace';
  add(active,'p',mode+(live?' · preparing…':loading?' · measuring…':''));
  active.dataset.mode=mode;
  panel.parentElement.open=true;
 }
 if(location.search||fresh)button(active,live?'Stop trace · regular game':'Return to regular game',exit);
 if(!bench){
  touchControls();
  recorder=add(panel,'div');recorder.className='dev-stack';
  if(playMode!=='manual'){
   const start=button(recorder,'Start live trace',async()=>{
    if(start.disabled)return;
    start.disabled=true;start.textContent='Loading trace…';
    try{
     await installRecorder(false);
     if(pauseMenu.open&&panel.parentElement.open&&devTools.open&&!pauseExitTimer&&!speaker&&!replayPreview&&pauseMenu.dataset.page==='main'){
      globalThis.__playbench.start();
     }
    }catch(e){start.disabled=false;start.textContent='Retry live trace';console.error(e)}
   });
  }
 }
 if(bench&&!live){
  tests=add(panel,'div');tests.className='dev-stack';
 }else tests=group(panel,'Benchmarks');
 choice=add(tests,'select');choice.id='benchmark-mode';choice.setAttribute('aria-label','Benchmark type');
 for(const [value,label] of modes)add(choice,'option',label).value=value;
 choice.value='static';
 run=button(tests,bench&&!live?'Loading…':'Set up benchmark ↻',()=>setup(choice.value));
 run.id='benchmark-run';run.disabled=bench&&!live;
 const fps=button(panel,'',()=>{fpsEl.hidden=!fpsEl.hidden;fpsReset();syncFPS()});
 function syncFPS(){
  fps.textContent='FPS counter · '+(fpsEl.hidden?'Off':'On');
  fps.setAttribute('aria-pressed',String(!fpsEl.hidden));
 }
 fpsEl.hidden=!hud;syncFPS();
 add(panel,'p','↻ Reloads here. Temporary progress is lost.');
 const tools=group(panel,'Traces & replay');
 for(const [key,label] of [['manual','Live trace with asset timing'],['trace','Hitch capture'],['shaders','Upload & shader trace'],['replay','Hub fight replay · unsaved']]){
  button(tools,label+' ↻',()=>location.assign(routes[key]));
 }
 button(panel,'Baked park shadows ↻',()=>location.assign(routes.baked));
 if(q.get('shadows')==='baked')button(panel,'Return to current shadows ↻',()=>location.assign(routes.lightingbase));
 button(panel,'ACES lighting trial ↻',()=>location.assign(routes.aces));
 button(panel,'ACES + hotel porch bake ↻',()=>location.assign(routes.porch));
 if(q.get('lighting')==='aces')button(panel,'Return to current lighting ↻',()=>location.assign(routes.lightingbase));
 if(!hud)button(panel,'Detailed performance HUD ↻',()=>location.assign(routes.hud));
 const startup=group(panel,'Loading tests');
 add(startup,'p','Choose Continue to keep your save. Pause here after 2 s to copy results.');
 for(const [key,label] of [['warm','Warm load benchmark'],['cold','Cold load benchmark'],['fresh','Fresh cache']]){
  button(startup,label+' ↻',()=>location.assign(routes[key]));
 }
 button(panel,'Dev home',()=>location.assign(game+'dev.html'));
}
// Hub and outfit launchers own their input while the ordinary loop is stopped.
// Suspend this menu poll during measurement. Never inject gameplay actions.
function runnerPad(host){
 let id,last;
 function poll(){
  id=requestAnimationFrame(poll);
  const pad=readPads()[0];
  if(!pad){last=null;return}
  const held=i=>pad.buttons[i]?.pressed;
  const next=[held(12)||held(14)||pad.axes[1]<-.55,held(13)||held(15)||pad.axes[1]>.55,held(0)];
  const previous=last;last=next;
  if(!previous||document.hidden)return;
  const dir=next[0]&&!previous[0]?-1:next[1]&&!previous[1]?1:0;
  if(!dir&&(!next[2]||previous[2]))return;
  const items=[...host.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
  const at=items.indexOf(document.activeElement);
  if(!dir&&at>=0)items[at].click();
  else items[at<0?0:(at+dir+items.length)%items.length]?.focus();
 }
 host.classList.add('dev-runner');
 return enabled=>{
  cancelAnimationFrame(id);last=null;
  if(enabled)id=requestAnimationFrame(poll);
 };
}
function onPause(){
 devTools.querySelector('.pause-dev-body').scrollTop=0;
 if(globalThis.__playbench?.recording)panel.parentElement.open=true;
}
function showBench(target){
 if(!paused)pauseGame();
 if(!pauseMenu.open||pauseMenu.dataset.page!=='main'||speaker||replayPreview)return;
 devTools.open=panel.parentElement.open=true;
 target.focus();target.scrollIntoView({block:'center'});
}
globalThis.joelDev={mount,onPause,installRecorder,exit,setup,showBench,runnerPad,
 get benchmark(){return {tests,choice,run}},get active(){return active}};
})();
