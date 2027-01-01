// v0.71 photo flight (local dev free camera). Real game code with a local preview origin and the real
// frame(), press() and release() paths. While flying: the camera passes through walls, gameplay is
// frozen (player, health, enemies, water clock, saves, progression), and inputs never reach Joelbot.
// Turning it off restores the follow camera and ordinary control; map changes turn it off; it is
// offered on every origin (v0.83).
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n');
// v0.83: no hostname or port gate; the control is offered on every host.
assert(!/scoutAllowed/.test(src),'origin gate removed');
const hosts=[['127.0.0.1','8787'],['192.168.68.75','8787'],['joelmontgomery.graphics',''],['example.com','443']];
function run(hostname,port){
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const elements=new Map();
const el=q=>{if(!elements.has(q))elements.set(q,{style:{},hidden:true,textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v},blur(){},showModal(){this.open=true},close(){this.open=false},focus(){},contains:()=>false,classList:{toggle(){},remove(){},add(){}}});return elements.get(q)};
const body={classes:new Set(),classList:null};
body.classList={toggle(c,on){on??=!body.classes.has(c);on?body.classes.add(c):body.classes.delete(c)},remove(c){body.classes.delete(c)},add(c){body.classes.add(c)}};
const sandbox={saves,localStorage,assert,console,navigator:{},performance:{now:()=>0},
  document:{body,createElement:()=>canvas,querySelector:q=>q==='canvas'?canvas:el(q),querySelectorAll:()=>[],addEventListener(){},exitPointerLock(){}},
  URLSearchParams,location:{search:'?map=greybox',port,hostname},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
vm.runInNewContext(src+`
const log=[],p=player,g=greybox,O=g.origin;
view={draw(s){view.last=s},resize(){}};
let T=1000;function frames(n){while(n-->0)frame(T+=1000/60)}
const scoutButton=document.querySelector('#scout');
assert(scoutButton.hidden===false,'offered on the local preview');
startTest('plaza');frames(3);
const snap=()=>JSON.stringify({p:[p.x,p.y,p.z,p.vx,p.vy,p.vz,p.face],health,airborne,flight,clock:waterClock,pumps:g.pumps,stop:g.parkSave.stop,
  enemies:enemies.map(e=>[e.x,e.y,e.z,e.dead]),saves:[...saves]});
const before=snap(),cam={cx,cy,cz,angle,pitch};
// 1. Turn on from the pause menu.
pauseGame();assert(paused);scoutButton.onclick();assert(scout&&!paused,'flight on, resumed');
assert.equal(scoutButton.textContent,'Photo flight on');assert(!document.querySelector('#scout-hint').hidden);
frames(5);assert(view.last.free===scout,'view gets the free camera');
const slides=document.querySelector('#hide-slides');
assert.equal(view.last.hideSlides,false,'start with visible slides');
for(const hidden of [true,false]){
  pauseGame();slides.onclick();
  assert(paused&&scout,'toggle preserves menu and current camera');
  assert.equal(slides.attrs['aria-pressed'],String(hidden));
  assert.equal(slides.textContent,hidden?'Show slides':'Hide slides');
  resumeGame();frames(2);
  assert.equal(view.last.hideSlides,hidden,'slide visibility reaches renderer');
  assert.equal(snap(),before,'visibility is not saved or simulated');
}
// 2. Fly through the arrival's west wall (local x -18.2..-13.8, 21 high) at head height.
Object.assign(scout,{x:O-10,y:12,z:66,yaw:Math.PI/2,pitch:0});
press('KeyW');frames(120);release('KeyW');
assert(scout.x<O-19&&Math.abs(scout.y-12)<1e-9,'through the wall '+(scout.x-O));
// Across the Palm River west mouth (the river's entry and staff-gate triggers) and back over the plaza.
Object.assign(scout,{x:O-30,y:9,z:1,yaw:Math.PI/2,pitch:0});press('ShiftLeft');press('KeyW');frames(90);release('KeyW');release('ShiftLeft');
assert(scout.x<O-60,'boosted across the west mouth '+(scout.x-O));
// Up, down (Ctrl and C), strafe and look.
const y0=scout.y;press('Space');frames(30);release('Space');assert(scout.y>y0+3.5);
const y1=scout.y;press('KeyC');frames(30);release('KeyC');assert(scout.y<y1-3.5);
const y2=scout.y;press('ControlLeft');frames(15);release('ControlLeft');assert(scout.y<y2-1.5);
const z0=scout.z;press('KeyD');frames(30);release('KeyD');assert(Math.abs(scout.z-z0)>3.5,'strafe');
rotateView(100,-50);assert(Math.abs(scout.yaw-(Math.PI/2-.6))<1e-9&&Math.abs(scout.pitch-.2)<1e-9,'mouse look moves the free camera');
// Gameplay inputs never reach Joelbot: spin, jump, dive, use.
for(const k of ['KeyF','Space','KeyE','KeyP','ControlLeft']){press(k);frames(4);release(k)}
press('KeyH');release('KeyH');assert(document.body.classes.has('scout-clean'),'H hides the HUD');
press('KeyH');release('KeyH');assert(!document.body.classes.has('scout-clean'));
assert.equal(snap(),before,'player, health, enemies, clock, saves and progression frozen');
log.push('on from pause; through the arrival wall and across the west mouth; up/down/strafe/look/boost; game frozen');
// 3. Off: the follow camera returns exactly, then ordinary control works.
pauseGame();scoutButton.onclick();assert(!scout&&!paused);
assert.deepEqual({cx,cy,cz,angle,pitch},cam,'follow camera restored');
assert.equal(snap(),before,'nothing changed while flying');
frames(1);assert(view.last.free===null,'view back on the follow camera');
press('KeyW');frames(60);release('KeyW');assert(Math.hypot(p.x-JSON.parse(before).p[0],p.z-JSON.parse(before).p[2])>1,'ordinary walking resumes');
log.push('off restores the camera; walking resumes');
// 4. A map change turns it off.
pauseGame();scoutButton.onclick();assert(scout);startTest('plaza');assert(!scout&&scoutButton.textContent==='Photo flight off','map change turns it off');
log.push('map change turns it off');
console.log('Photo flight passed on '+location.hostname+(location.port?':'+location.port:'')+': '+log.join('; '));
`,sandbox);
}
for(const [h,p] of hosts)run(h,p);
