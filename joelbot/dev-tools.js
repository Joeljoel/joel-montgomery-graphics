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
 lightingbase:normal,
 fresh:cold+'&menu=1',
 cold:cold+'&menu=1&loadbench=1&sweep=1',
 warm:normal+'&menu=1&loadbench=1&sweep=1'
};
const paired=[['static','Full park · stationary'],['hubcombat','Hub battle + Bruiser']];
const movement=['movement','Scripted movement'];
// The extra benchmark lives in the existing pause-menu picker only.
const modes=[...paired,movement,['duodrift','Duo · park sweep + drift'],['duocensus','Duo · draw groups + GPU'],['duocpu','Duo · CPU phases (Wave)'],['duoparkdetail','Duo · Gallery and park CPU detail']];
const shadowModes=['baked','live','near','dual'];
function benchmarkURL(mode,lighting){
 const url=new URL(routes.bench,location.origin);
 url.searchParams.set('bench',mode);
 if(shadowModes.includes(lighting))url.searchParams.set('shadows',lighting);
 return url.href;
}
if(launcher){
const groups=[
 ['Play',[
  ['Regular game','Current live build and normal save',game,'primary'],
  ['Baked park shadows','Free play with baked shadows',routes.baked],
  ['ACES lighting trial','Regional lighting preview',routes.aces],
 ]],
 ['Benchmarks',[
  ...paired.flatMap(([mode,name])=>['regular','baked'].map(light=>
   [name,light.toUpperCase()+' · Set up',benchmarkURL(mode,light),light])),
  [movement[1],'Run and jump · Set up',benchmarkURL(movement[0]),'movement'],
 ],'pairs'],
 ['Checkpoints · unsaved',[
  ['Summit Warden · Final blow','Land the last hit to start the cutscene',normal+'&summitlayout=wide&menu=0&wardenfinal=1'],
  ['Canyon Passage · Intro cutscene','Arrival checkpoint',normal+'&canyonintro=1&menu=0'],
  ['Secret disco · Entrance','Storefront and lift',normal+'&club=1&menu=0'],
  ['Secret disco · Before DJ fight','Inside the club',normal+'&dj=1&menu=0'],
  ['Secret disco · Final blow','Last hit of the DJ fight',normal+'&djfinal=1&menu=0'],
 ]],
 ['Performance',[
  ['Trace live play','Start, stop and copy · normal saves',routes.manual],
  ['Hitch capture','Main thread and rendering',routes.trace],
  ['Upload & shader trace','Asset uploads and shader compilation',routes.shaders],
  ['Hub fight replay','Recorded gameplay · unsaved',routes.replay],
  ['Performance HUD','Frame times and draw calls',routes.hud],
 ]],
 ['Loading',[
  ['Cold load benchmark','Continue, then copy JSON in Dev Tools → Performance',routes.cold],
  ['Warm load benchmark','Continue, then copy JSON in Dev Tools → Performance',routes.warm],
  ['Fresh cache','Bypass cached assets',routes.fresh],
 ]],
 ['Audio',[
  ['Audio Lab','Music and sound booths',game+'?map=audio-lab&dev=1'],
  ['Soundtrack review','Current soundtrack and archived tracks','https://dev.joelmontgomery.graphics/soundtrack-review/'],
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
 for(const [title,items,layout] of groups){
  const section=document.createElement('section'),h=document.createElement('h2'),links=document.createElement('div');
  h.textContent=title;links.className='dev-links'+(layout?' '+layout:'');
  for(const [name,desc,href,style] of items){
   const a=document.createElement('a'),b=document.createElement('strong'),small=document.createElement('small');
   a.className='dev-link'+(style?' '+style:'');a.href=href;b.textContent=name;small.textContent=desc;a.append(b,small);links.append(sameWindow(a));
  }
  section.append(h);
  if(layout==='pairs'){
   const note=document.createElement('p');note.className='note';
   note.textContent='Select Run benchmark when ready. Copy JSON before switching shadows.';
   section.append(note);
  }
  section.append(links);root.append(section);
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
 // Pilot routes own their settings. Wave walls requires stock lighting.
 if(!['shadows','waveshadows'].includes(mode)){
  location.assign(benchmarkURL(mode,mode==='wavewalls'?null:q.get('shadows')));return;
 }
 const url=new URL(routes[mode],location.origin);
 if(bench&&!live){
  // Preserve explicit renderer comparisons from independent legacy links.
  for(const key of ['aa','pr','shadow','wavegpu','rails','collision'])if(q.has(key))url.searchParams.set(key,q.get(key));
 }
 url.searchParams.set('bench',mode);
 location.assign(url.href);
}
let panel,tools,recorder,tests,choice,run,alternate,active;
async function installRecorder(hub){
 const [{installPlaybench},{perf}]=await Promise.all([
  import('./playbench.js?v=0.1520.0-dev&pause=1&wheel=1&ridgeDev=1'),import('./perf-diag.js?v=0.1731.0-dev&pause=1&stall=1')
 ]);
 if(!globalThis.__playbench)installPlaybench(hub,perf.renderer,recorder);
}
function touchControls(){
 const box=add(tools,'div');box.className='dev-stack';
 let report,copyDiagnostic;
 const start=button(box,'Start Touch input trace',async()=>{
  if(jumpTrace){jumpTrace.stop();return}
  start.disabled=true;
  try{
   const [trace,clipboard]=await Promise.all([
    import('./jump-trace.js?v=4'),import('./perf-copy.js?v=0.855.0-dev')
   ]);
   if(!paused||!pauseMenu.open||pauseExitTimer||pauseMenu.dataset.page!=='main'||
      !devTools.open||!panel.parentElement.open||!tools.parentElement.open||speaker||replayPreview||globalThis.joelTitle?.active)return;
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
 const root=document.createElement('div');root.className='dev-stack';devUpgrades.after(root);
 panel=group(root,'Performance');panel.id='dev-performance';
 active=add(panel,'div');active.id='dev-active';active.className='dev-stack';active.setAttribute('aria-live','polite');
 if(hud||loading||fresh){
  const programs=q.get('dev')==='1'&&q.has('perf')&&q.has('bench')&&q.get('programs')==='1';
  let mode=playMode==='manual'?'Live trace tools':'Performance HUD';
  if(fresh)mode='Fresh cache';
  if(loading)mode=fresh?'Cold load':'Warm load';
  if(bench)mode='Benchmark · '+(q.get('shadows')||'regular').toUpperCase()+' requested';
  if(live)mode=!programs?'Hitch trace':q.get('uploads')==='1'?'Upload & shader trace':'Shader trace';
  add(active,'p',mode+(live?' · preparing…':loading?' · measuring…':''));
  active.dataset.mode=mode;
  panel.parentElement.open=true;
 }
 if(location.search||fresh)button(active,live?'Stop trace · regular game':'Return to regular game',exit);
 const picker=bench&&!live;
 const lighting=shadowModes.includes(q.get('shadows'))?q.get('shadows'):'regular';
 tests=add(panel,'div');tests.className='dev-stack';
 if(!picker)add(tests,'p','Benchmarks · Choose a test, then set up shadows.');
 choice=add(tests,'select');choice.id='benchmark-mode';choice.setAttribute('aria-label','Benchmark type');
 for(const [value,label] of modes)add(choice,'option',label).value=value;
 choice.value='static';
 run=button(tests,picker?'Loading…':'Set up benchmark ↻',()=>setup(choice.value));
 run.id='benchmark-run';run.disabled=picker;
 const other=lighting==='baked'?'regular':'baked';
 alternate=button(tests,'Set up '+other.toUpperCase()+' ↻',()=>location.assign(benchmarkURL(choice.value,other)));
 alternate.hidden=true;
 if(!picker){
  choice.oninput=()=>{
   const compare=paired.some(([mode])=>mode===choice.value)||['duodrift','duocpu'].includes(choice.value);
   alternate.hidden=!compare;
   run.textContent=compare?'Set up '+lighting.toUpperCase()+' ↻':'Set up benchmark ↻';
  };
  choice.oninput();
 }
 add(panel,'p','↻ Reloads the game. Temporary progress is lost.');
 tools=group(panel,'Traces & replay');
 if(!bench){
  touchControls();
  recorder=add(tools,'div');recorder.className='dev-stack';
  if(playMode==='manual')tools.parentElement.open=true;
  else{
   const start=button(recorder,'Start live trace',async()=>{
    if(start.disabled)return;
    start.disabled=true;start.textContent='Loading trace…';
    try{
     await installRecorder(false);
     if(pauseMenu.open&&panel.parentElement.open&&tools.parentElement.open&&devTools.open&&!pauseExitTimer&&!speaker&&!replayPreview&&pauseMenu.dataset.page==='main'){
      globalThis.__playbench.start();
     }
    }catch(e){start.disabled=false;start.textContent='Retry live trace';console.error(e)}
   });
  }
 }
 for(const [key,label] of [['manual','Live trace with asset timing'],['trace','Hitch capture'],['shaders','Upload & shader trace'],['replay','Hub fight replay · unsaved']]){
  button(tools,label+' ↻',()=>location.assign(routes[key]));
 }
 const fps=button(panel,'',()=>{fpsEl.hidden=!fpsEl.hidden;fpsReset();syncFPS()});
 function syncFPS(){
  fps.textContent='FPS counter · '+(fpsEl.hidden?'Off':'On');
  fps.setAttribute('aria-pressed',String(!fpsEl.hidden));
 }
 fpsEl.hidden=!hud;syncFPS();
 if(!hud)button(panel,'Detailed performance HUD ↻',()=>location.assign(routes.hud));
 const lights=group(root,'Lighting');
 if(lighting!=='baked')button(lights,'Baked park shadows ↻',()=>location.assign(routes.baked));
 if(q.get('lighting')!=='aces')button(lights,'ACES lighting trial ↻',()=>location.assign(routes.aces));
 if(q.has('shadows')||q.has('lighting'))button(lights,'Regular lighting ↻',()=>location.assign(routes.lightingbase));
 const startup=group(root,'Loading tests');
 add(startup,'p','Choose Continue to keep your save. After 2 s, copy JSON in Performance.');
 for(const [key,label] of [['warm','Warm load benchmark'],['cold','Cold load benchmark'],['fresh','Fresh cache']]){
  button(startup,label+' ↻',()=>location.assign(routes[key]));
 }
 button(root,'Dev home',()=>location.assign(game+'dev.html'));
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
 if(recorder&&(globalThis.__playbench?.recording||jumpTrace))
  panel.parentElement.open=tools.parentElement.open=true;
}
function showBench(target){
 if(!paused)pauseGame();
 if(!pauseMenu.open||pauseMenu.dataset.page!=='main'||speaker||replayPreview)return;
 devTools.open=panel.parentElement.open=true;
 target.focus();target.scrollIntoView({block:'center'});
}
globalThis.joelDev={mount,onPause,installRecorder,exit,setup,showBench,runnerPad,
 get benchmark(){return {tests,choice,run,alternate}},get active(){return active}};
})();
