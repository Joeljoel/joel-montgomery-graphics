// v0.31.1: Splash Heights (Greybox) is the default map when no map is chosen, explicit
// choices still win, saves stay separate and untouched, and Esc toggles pause exactly once
// per press (key repeat ignored, a pointer-lock pause not undone by the same press).
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
function boot(search,saves,code){
  const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
  const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
  const listeners={};
  const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],
    addEventListener(type,f){(listeners[type]??=[]).push(f)},pointerLockElement:null,hidden:false,hasFocus:()=>true,exitPointerLock(){}},
    URLSearchParams,location:{search},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,listeners,result:null};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{
    if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},focus(){},showModal(){this.open=true},close(){this.open=false},open:false}));
    return controls.get(q)
  };
  vm.runInNewContext(source+`
function ticks(n){while(n-->0)step(1/120)}
const which=()=>demo===greybox?'greybox':demo===lands?'park':demo===practicePark?'playground':'other';
`+code,sandbox);
  return JSON.parse(JSON.stringify(sandbox.result));
}
const log=[],primary='joelbot.splash.v1',alternate='joelbot.greybox-v2.splash.v1';
// Fresh load, no saves, no choice: the greybox map, live, with its name and the selector.
{
  const saves=new Map();
  const r=boot('',saves,`result={map:which(),active:demo.active,selector:selector.value,title:score.textContent}`);
  assert.deepEqual(r,{map:'greybox',active:true,selector:'greybox',title:'Splash Heights (Greybox)'});
  assert(!saves.has(primary),'a fresh default load wrote the original map save');
  log.push('fresh load with no choice starts Splash Heights (Greybox)');
}
// Explicit choices still win; unknown values fall back to the default.
for(const [search,map] of [['?map=park','park'],['?map=greybox','greybox'],['?map=playground','playground'],['?practice','playground'],['?map=nonsense','greybox'],['?demo','playground']]){
  const r=boot(search,new Map(),`result=which()`);
  if(search==='?demo')assert.notEqual(r,'greybox',search);else assert.equal(r,map,search);
}
log.push('?map=park/greybox/playground, ?practice and ?demo are honoured; unknown values use the default');
// Saves stay separate: progress made on both maps survives a default load byte for byte,
// and the original map loads its own save when chosen.
{
  const saves=new Map();
  boot("?map=park",saves,`lands.coins[0].taken=true;ticks(10);pauseGame();result=1`);
  boot('?map=greybox',saves,`Object.assign(player,{x:greybox.origin-106,y:12,z:-25});ticks(30);pauseGame();result=1`);
  const before=new Map(saves);assert(before.has(primary)&&before.has(alternate),'seeded both saves');
  const r=boot('',saves,`result={map:which(),stop:greybox.parkSave.stop}`);
  assert.equal(r.map,'greybox');
  assert.equal(saves.get(primary),before.get(primary),'original map save changed');
  assert.deepEqual(JSON.parse(saves.get(alternate)),JSON.parse(before.get(alternate)),'greybox save changed');
  assert.equal(r.stop,JSON.parse(before.get(alternate)).stop);
  const p=boot('?map=park',saves,`result={map:which(),label:lands.parkSave.label}`);
  assert.equal(p.map,'park');
  log.push('both saves survive a default load unchanged and each map loads its own ('+r.stop+')');
}
// Esc: one toggle per press, repeat ignored, the credits page steps back first, and a press
// that paused through the pointer-lock release doesn't also resume.
{
  const r=boot('',new Map(),`
    creditPage.hidden=true;pauseMain.hidden=false; // as in index.html
    const seen=[];let prevented=0;
    const esc=(t,repeat=false)=>{onkeydown({code:'Escape',repeat,timeStamp:t,target:{tagName:'BODY'},preventDefault(){prevented++}});seen.push(paused)};
    esc(100);esc(110,true);esc(120,true);esc(600);esc(610,true);esc(1100);
    const open1=pauseMenu.open;
    creditsButton.onclick();const onCredits=!creditPage.hidden;esc(1600);const backFromCredits=paused&&creditPage.hidden;esc(2100);
    // The browser closing the menu on its own resumes the game too.
    esc(2600);pauseMenu.open=false;pauseMenu.onclose();const synced=!paused;
    // Pointer lock: the unlock pauses; the same press arriving as a keydown is ignored.
    document.pointerLockElement=canvas;for(const f of listeners.pointerlockchange)f({timeStamp:3000});
    document.pointerLockElement=null;for(const f of listeners.pointerlockchange)f({timeStamp:3100});
    const lockPaused=paused;esc(3150);const samePress=paused;esc(3700);
    result={seen,prevented,open1,onCredits,backFromCredits,synced,lockPaused,samePress,end:paused};
  `);
  assert.deepEqual(r.seen.slice(0,6),[true,true,true,false,false,true],'toggle sequence '+r.seen);
  assert(r.open1,'menu open while paused');
  assert(r.onCredits&&r.backFromCredits,'Esc on the credits page goes back to the menu');
  assert.equal(r.seen[7],false,'Esc closes the menu');
  assert(r.synced,'browser close resumes');
  assert(r.lockPaused&&r.samePress&&r.end===false,'pointer-lock press toggled twice '+JSON.stringify(r));
  assert.equal(r.prevented,r.seen.length,'every Esc keydown suppresses the browser default');
  log.push('Esc toggles once per press, ignores repeat, steps back from credits, follows a browser close, and one pointer-lock press pauses without resuming');
}
console.log('Menu and default map passed: '+log.join('; '));
