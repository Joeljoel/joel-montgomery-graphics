// Private opt-in developer navigation. No changes to game state or benchmark execution.
(()=>{
const launcher=document.getElementById('dev-launcher');
if(!launcher&&new URLSearchParams(location.search).get('dev')!=='1')return;
const normal='/playground/?map=greybox&dev=1',cold='/playground-cold/?map=greybox&dev=1';
const groups=[
 ['Play',[
  ['Regular game','Current live build and normal save',normal,'primary'],
  ['Legacy camera comparison','Original camera behavior',normal+'&camera=legacy'],
  ['Summit Warden wide terraces','Layout pilot: Sun Wheel square to the plaza, three long terraces behind it',normal+'&summitlayout=wide&menu=0'],
  ['Summit Warden · Final blow','Unsaved final attack checkpoint; land the hit to start the cutscene',normal+'&summitlayout=wide&menu=0&wardenfinal=1'],
  ['Secret disco · Entrance','Unsaved storefront checkpoint; enter the lift to reach the optional boss',normal+'&club=1&menu=0'],
  ['Secret disco · Before DJ fight','Unsaved checkpoint inside the club, before the encounter begins',normal+'&dj=1&menu=0'],
 ]],
 ['Camera tests',[
  ['Camera test - Staff Gate','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=staff&menu=0'],
  ['Camera test - Raft Crossing','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=rafts&menu=0'],
  ['Camera test - Filter Works','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=works&menu=0'],
  ['Camera test - Canopy Court','Approved camera, test checkpoint',normal+'&camera=expanded&camtest=canopy&menu=0'],
 ]],
 ['Performance',[
  ['Trace live play','Start / stop / copy · normal saves and controls',normal+'&menu=0&perf&sweep=1&playbench=manual'],
  ['Hub fight replay','Replay recorded actual gameplay · isolated, unsaved',normal+'&menu=0&perf&sweep=1&playbench=hub'],
  ['Benchmarks','Choose a test, then Run',normal+'&perf&bench&sweep=1'],
  ['Trace / hitch capture','Live main-thread and render diagnostics',normal+'&perf&bench&trace=1&sweep=1'],
  ['Shadow comparison','Fixed-shadow pilot benchmark',normal+'&perf&bench&shadows=pilot'],
  ['Wave Pool shadow comparison','Optional cached/live A/B; no save changes',normal+'&perf&bench&shadows=pilot&shadowzone=wave'],
  ['FPS / performance HUD','Play with performance diagnostics',normal+'&perf'],
 ]],
 ['Audio',[
  ['Soundtrack review','Current soundtrack and archived tracks','https://dev.joelmontgomery.graphics/soundtrack-review/'],
 ]],
 ['Loading',[
  ['Fresh-cache reset','Cold assets, unchanged save',cold+'&menu=1'],
  ['Fresh-cache loading benchmark','Cold load, then Copy JSON',cold+'&menu=1&loadbench=1&sweep=1'],
  ['Warm-cache loading benchmark','Normal cache, then Copy JSON',normal+'&menu=1&loadbench=1&sweep=1'],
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
function fill(root,compact){
 for(const [title,items] of groups){
  const section=document.createElement('section'),h=document.createElement('h2'),links=document.createElement('div');
  h.textContent=title;links.className='dev-links';
  for(const [name,desc,href,style] of items){
   const a=document.createElement('a'),b=document.createElement('strong'),small=document.createElement('small');
   a.className='dev-link'+(style?' '+style:'');a.href=href;b.textContent=name;small.textContent=desc;a.append(b,small);links.append(sameWindow(a));
  }
  section.append(h,links);root.append(section);
 }
 if(compact){const a=document.createElement('a');a.className='dev-home';a.href='/playground/dev.html';a.textContent='Open Dev home';root.append(sameWindow(a))}
}
if(launcher){
 fill(launcher,false);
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
const style=document.createElement('style');
style.textContent=`
.jb-dev{position:fixed;top:calc(max(14px,env(safe-area-inset-top)) + 83px);right:max(12px,env(safe-area-inset-right));z-index:3000;font:13px/1.3 system-ui;color:#f5fcff;max-width:calc(100vw - 24px);pointer-events:auto;touch-action:manipulation}
.jb-dev summary{list-style:none;float:right;cursor:pointer;background:#12334f;border:1px solid #85aaba;border-radius:14px;padding:7px 11px;font-weight:800;letter-spacing:.06em;touch-action:manipulation}
.jb-dev summary::-webkit-details-marker{display:none}.jb-dev[open] summary{background:#126668}
.jb-dev-panel{clear:both;margin-top:5px;max-height:min(65dvh,520px);width:min(315px,calc(100vw - 30px));overflow:auto;overscroll-behavior:contain;background:#071a2bf5;border:1px solid #426784;border-radius:14px;padding:9px;box-shadow:0 8px 28px #0008;touch-action:pan-y}
.jb-dev-panel h2{margin:10px 5px 5px;font:700 11px/1.4 system-ui!important;text-transform:uppercase;color:#91b9cf;letter-spacing:.1em}
.jb-dev-panel section{display:block!important;margin:0!important;padding:0!important}
.jb-dev-panel .dev-link{display:block;color:#f3fbff;text-decoration:none;min-height:38px;padding:8px 10px;margin:3px 0;background:#12334e;border-radius:8px;touch-action:manipulation}
.jb-dev-panel .dev-link small{display:block;color:#9ec1d3;font-size:10px}.jb-dev-panel .dev-link strong{font-size:12px}
.jb-dev-panel .dev-home{display:block;padding:9px;color:#4decdf;text-align:center}
#title-menu .jb-dev{top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right))}
body:has(#title-menu[open])> .jb-dev{display:none}
@media(max-height:450px){.jb-dev-panel{max-height:57dvh}}
`;
document.head.append(style);
function add(parent){
 const d=document.createElement('details'),summary=document.createElement('summary'),panel=document.createElement('div');
 d.className='jb-dev';summary.textContent='DEV ▾';panel.className='jb-dev-panel';fill(panel,true);
 d.append(summary,panel);parent.append(d);
 // Prevent gameplay pointer handlers from taking ownership of a Dev tap.
 for(const event of ['pointerdown','pointerup','touchstart','touchend','click','wheel'])d.addEventListener(event,e=>e.stopPropagation());
 document.addEventListener('pointerdown',e=>{if(d.open&&!d.contains(e.target))d.open=false});
}
add(document.body);const title=document.querySelector('#title-menu');if(title)add(title);
const pause=document.querySelector('#pause-menu');if(pause)add(pause);
})();
