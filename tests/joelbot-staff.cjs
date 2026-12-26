// v0.47: Palm River guest area and Staff Only route. Real inputs only, except where a start
// position is placed. Guest steps lead from the trail to the guest meadow and the slide stairs,
// whose bottom gate stays shut until the slide runs. The staff gate and the dividing wall in line
// with it keep the guest side out of the staff side; the service nook's short cable powers its own
// rocker switch (plugging in alone never opens the gate) and spinning the powered rocker opens the
// gate for good; the raft cable (now by the chute) stays separate; old saves are safe; and a
// realistic jump-chain sweep from the approach and guest meadow never lands on staff ground.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function until(f,max=2400){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),JSON.stringify([player,demo.objective(player),airborne,flight]))}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,H=g.hillside,S=g.staff,key='joelbot.greybox-v2.splash.v1';
function head(dx,dz){angle=targetAngle=Math.atan2(-dx,-dz)}
function at(x,y,z){keys.clear();flight='ordinary';Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
function goTo(x,z,tol=.5,max=2400){press('KeyW');until(()=>{const dx=O+x-p.x,dz=z-p.z;head(dx,dz);return Math.hypot(dx,dz)<tol},max);keys.clear();ticks(20)}
function hold(dx,dz,n){head(dx,dz);press('KeyW');ticks(n);keys.clear();ticks(20)}
// Strong chain toward a direction: jump, double, dash, jump, spin, with W and sprint held.
function chain(dx,dz){head(dx,dz);press('KeyW');press('ShiftLeft');ticks(30);tap('Space');ticks(14);tap('Space');ticks(14);tap('ShiftLeft');ticks(8);tap('Space');ticks(10);tap('KeyF');ticks(60);keys.clear();until(()=>!airborne||flight==='float',1500);ticks(20)}
const log=[];
g.parkSave.mark('palm');reset('greybox');assert(demo===g);
// 1. Guest side by keys: trail, up the guest steps, across the meadow to the stair gate (shut).
assert(!S.open&&S.gate.base===8&&!g.service.connected&&!S.stairGate.broken);
at(-100,8,0);goTo(-112,0,.5);let maxDy=0,last=p.y;goTo(-117,0,.5);
assert(Math.abs(p.y-12)<.01&&g.aboard(p,H.grove),'up the guest steps onto the guest meadow '+JSON.stringify(p));
assert.match(g.objective(p)[0],/Slide stairs closed · Staff Only route via the service nook/);
goTo(-127.4,-1,.4);hold(-1,0,240);assert(p.x-O>-128.65&&Math.abs(p.y-12)<.01,'stair gate shut '+(p.x-O));
// Real input from rest on the lawn. A charged takeoff, double, dash
// reset, second double and hover must not catch even the narrow screen top.
for(const b of [...S.tower,S.stairGate])assert(Math.abs(b.h-21.33)<.001);
for(const [x,z] of [[-120,-1],[-126,-1],[-125,4],[-122,.96],[-122,-2.96]]){
  reset('greybox');at(x,12,z);head(-1,0);
  press('ControlLeft');ticks(12);press('Space');ticks(2);release('ControlLeft');press('KeyW');
  let peak=12;
  for(let i=0;i<660;i++){
    if(i===85||i===164){release('Space');press('Space')}
    if(i===143)press('ShiftLeft');if(i===221)press('KeyF');
    ticks(1);peak=Math.max(peak,p.y);
    assert(airborne||p.y<12.1,'perched above closed stairs '+[x,z,p.x-O,p.y,p.z]);
    assert(!(p.x-O< -128.3&&p.x-O> -134.3&&p.z>-3.2&&p.z<12.6),'entered closed tower '+[x,z,p.y,p.z]);
    if(!airborne)break;
  }
  keys.clear();ticks(120);assert(peak>18&&p.y===12,'strong jump and safe return '+[x,z,peak,p.y]);
}
log.push('five charged chains from the lawn, gate seams and rail held');
// Under the pump deck and round the tower: the wire fence holds, walking and chaining.
at(-138,12,5);hold(1,0,300);assert(p.x-O<-134.15,'west wire fence under the deck '+(p.x-O));
for(const [x,z,dx,dz] of [[-125,4,-1,0],[-125,10,-1,0],[-131,15,0,-1],[-138,9,1,0],[-131,-5,0,1]]){
  at(x,12,z);chain(dx,dz);const inside=p.x-O>-134&&p.x-O<-128.6&&p.z>-3&&p.z<12.4;
  assert(!inside&&!(p.y>12.6&&p.y<21.9),'chain into the closed stair tower '+JSON.stringify(p));
}
log.push('guest side: steps up from the trail, wide path to the stair gate; gate and wire fence hold while the slide is off');
// 2. Staff side shut: the gate on the slope and both legs of the bank wall.
assert.equal(H.slope.topAt(S.gate.x,S.gate.z),8);
assert.equal(H.slope.topAt(S.gate.x,-9.5),8);
assert.equal(H.slope.topAt(S.gate.x,-20.6),12);
at(-104,8,0);hold(0,-1,360);assert(p.z>-6.1,'gate stops a walk up the slope');
for(const x of [-107,-104,-101,-99.5]){at(x,8,-1);chain(0,-1);assert(p.z>-6.1,'gate stops a chain '+JSON.stringify(p))}
for(const x of [-146,-138,-131,-129,-122,-113]){
  at(x,12,-10.5);chain(0,-1);
  assert(p.z>(x<-130.4?-21.1:-13.5),'bank wall stops a chain '+JSON.stringify(p));
}
at(-120,12,-3);hold(0,-1,600);assert(p.z<-12&&p.z>-13.6,'old wall removed, new bank wall stops a walk');
assert.equal(g.parkSave.stop,'palm','the new guest wing must not unlock staff on reload');
for(const z of [-8,-10,-12]){
  at(-115,12,z);chain(1,0);assert(p.x-O<S.returnX,'return wall stops chain');
}
log.push('staff side shut: gate and dividing wall stop walks and chains');
// 3. The nook by keys. The rocker is dead until the short cable is plugged in.
at(-100,8,1);goTo(S.nook.x-O,-4);assert.match(g.objective(p)[0],/Service nook|Staff Only/);
goTo(S.switch.x-O,S.switch.z+1.6,.4);tap('KeyF');ticks(6);
assert.match(g.objective(p)[0],/Switch is dead/);assert(!S.open&&S.gate.base===8&&S.switch.reject>0,'dead rocker shakes');
until(()=>!g.notice&&!attack,600);
goTo(S.reel.x-O-.4,S.reel.z-.6,.5);assert.match(g.objective(p)[0],/E · Take the short cable/);tap('KeyE');ticks(5);
assert(g.carrying==='plug'&&g.plugFrom==='staff'&&!g.connected&&g.rope.length===0,'short cable in hand; the raft cable is untouched');
hold(0,1,300);const pulled=Math.hypot(p.x-S.reel.x,p.z-S.reel.z);assert(pulled>g.service.cableLength-1.5&&pulled<g.service.cableLength+.3,'short cable holds at its length '+pulled);
goTo(S.socket.x-O+.6,S.socket.z+.6,.4);assert.match(g.objective(p)[0],/Plug in the short cable/);tap('KeyE');ticks(5);
// v0.372: the pins seat at the end of a short lift-and-insert; the switch stays dead until then.
assert(!g.service.connected&&g.transfer?.kind==='insert'&&!(JSON.parse(saves.get(key)||'{}').staffCable),'plugging in, not yet powered or saved');
until(()=>g.service.connected,240);
assert(g.service.connected&&!g.carrying&&g.plugFrom===null,'plugged in');
assert(!S.open&&S.gate.base===8,'plugging in alone does not open the gate');assert(!g.connected,'the raft lift is not powered by it');
at(-104,8,0);hold(0,-1,240);assert(p.z>-6.1,'still shut after plugging in');
until(()=>!g.notice,600);assert.match(g.objective(p)[0],/Switch powered · Spin it/);
goTo(S.nook.x-O,-4);goTo(S.switch.x-O,S.switch.z+1.6,.4);assert.match(g.objective(p)[0],/Spin · Switch on the staff gate/);tap('KeyF');ticks(6);
assert(S.open&&S.gate.base>=8&&S.gate.base<9&&!S.gate.broken,'powered rocker starts the lift');
ticks(105);assert(S.gate.base>10&&S.gate.base<12&&S.gate.h===S.gate.base+6.4,'solid panel midway through travel');
ticks(120);assert.equal(S.gate.base,13.75);assert.match(g.objective(p)[0],/Staff gate open/);
{const s=JSON.parse(saves.get(key));assert(s.staffGate===true&&s.staffCable===true&&s.cable===false,'saved '+saves.get(key))}
log.push('nook by keys: dead rocker shakes and says why, short cable, plug in (gate still shut), spin opens it');
// 4. Downstream by keys: up the slope to the staff meadow and the raft cable on its reel by the chute.
until(()=>!g.notice&&!attack,600);goTo(S.nook.x-O,-4);goTo(-104,0);goTo(-104,-24);
assert(g.aboard(p,H.near)&&g.parkSave.stop==='meadow','meadow by the slope');
goTo(g.reel.x-O,g.reel.z+1.2,.5);tap('KeyE');ticks(5);
assert(g.carrying==='plug'&&g.plugFrom===null&&g.service.connected,'raft cable in hand, short cable still plugged');
assert(Math.hypot(g.reel.x-g.outlet.x,g.reel.z-g.outlet.z)<21&&Math.abs(g.reel.x-g.outlet.x)<.01,'reel beside the chute, straight across from the outlet');
tap('KeyE');ticks(5);assert(!g.carrying&&!g.connected,'raft cable set down');
log.push('downstream: slope, staff meadow, raft reel by the chute');
// 5. Permanent for the run: respawn and reload keep it; a new game closes it again.
reset('greybox');assert(S.open&&S.gate.base===13.75&&g.service.connected,'respawn keeps it open');
{const c=createGreybox();c.parkSave.load();assert(c.staff.open&&c.staff.gate.base===13.75&&c.service.connected,'reload keeps it open')}
g.clear();assert(!S.open&&S.gate.base===8&&!g.service.connected,'a new game closes it');
log.push('open for the run: respawn and reload keep it, a new game resets it');
// 6. Old saves: anything already backstage or further opens it; earlier ones meet the puzzle.
for(const [raw,open] of [
  ['entry',false],['hub',false],[JSON.stringify({stop:'palm',pumps:0}),false],[JSON.stringify({stop:'hub',pumps:0,cable:false}),false],
  [JSON.stringify({stop:'meadow',pumps:0}),true],[JSON.stringify({stop:'outlet',pumps:0,cable:true}),true],
  [JSON.stringify({stop:'terrace',pumps:0,cable:true}),true],[JSON.stringify({stop:'overlook',pumps:0,cable:true,gondola:true}),true],
  [JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true}),true],[JSON.stringify({stop:'bank',pumps:2,cable:true,gondola:true}),true],
  [JSON.stringify({stop:'palm',pumps:0,battery:true}),true],[JSON.stringify({stop:'palm',pumps:0,staffCable:true,staffGate:false}),false],
  [JSON.stringify({stop:'palm',pumps:0,staffCable:true,staffGate:true}),true]]){
  saves.set(key,raw);const c=createGreybox();c.parkSave.load();
  assert.equal(c.staff.open,open,'save '+raw);assert.equal(c.staff.gate.base,open?13.75:8);
  assert.equal(!!c.staff.stairGate.broken,c.pumps>=1,'stair gate follows the slide '+raw);
  if(raw.includes('staffCable":true'))assert(c.service.connected,'cable restored '+raw);
}
log.push('old saves: backstage or later progress opens it, earlier saves keep the puzzle; the stair gate follows the slide');
// 7. Slide on: the stair gate opens and the stairs are a walk from the guest path to the pump deck.
saves.set(key,JSON.stringify({stop:'overlook',pumps:0,cable:true,gondola:true}));g.parkSave.load();reset('greybox');
assert(!S.stairGate.broken);assert(g.pump(1));assert(S.stairGate.broken,'slide on opens the stair gate');
g.parkSave.mark('palm');reset('greybox');at(-120,12,0);assert.match(g.objective(p)[0],/Palm Slide stairs open/);
const up=[[-127.4,-1],[-130,-1.5],[-130,1.2],[-130,6.2],[-130,7.8],[-132.7,7.8],[-132.7,6.2],[-132.7,1.2],[-132.7,-.5],[-130,-.5],[-130,1.2],[-130,6.2],[-130,7.8]];
for(const [x,z] of up)goTo(x,z,.45);
assert(Math.abs(p.y-22)<.05&&g.aboard(p,S.dockTurn),'third turn '+JSON.stringify(p));
for(const [x,z] of [[-130,7.7],[-132.7,7.7],[-132.7,.1]])goTo(x,z,.22);
assert(g.aboard(p,S.turn),'compact fourth turn');
for(const [x,z] of [[-130,.1],[-130,7.7],[-136,7.7]])goTo(x,z,.22);
assert(g.aboard(p,S.stationDeck),'fifth flight to single launch deck');
for(const tray of S.trays){
  goTo(tray.x-O,7.7,.22);assert(g.aboard(p,S.stationDeck)&&!g.sliding,'safe approach');
}
for(const [x,z] of [[-130,7.7],[-130,.1],[-132.7,.1],[-132.7,7.8],[-136,7.8]])goTo(x,z,.22);
assert(g.aboard(p,H.station.overlook),'back to the gondola dock');
log.push('slide on: guest stairs, five flights, top station, three approaches and return to the gondola deck');
// 8. Bypass sweep while shut (Dot's realistic chain: sprint, jump, double, dash, double, spin),
// from approach and guest-meadow edges facing staff ground. No run may end on staff ground or in
// the closed stair tower.
g.clear();g.parkSave.mark('palm');
const T=[0,.6,1.22,1.59,1.93];
const inRect=(x,z,x0,x1,z0,z1)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
function backstage(){
  const x=p.x-O,z=p.z,y=p.y;
  return y>21.5&&inRect(x,z,-146.5,-127,-4,17.5)||y>21.5&&inRect(x,z,-125,-99,-66,-48)||y>11.5&&inRect(x,z,-131,-99.5,-46,-35)||
    y>11.5&&(inRect(x,z,-110.7,-109.6,-13.6,-6.5)||inRect(x,z,-130,-99.5,-27.5,-13.9))||inRect(x,z,-108.2,-99.8,-21.5,-6.5)&&y>8.5||
    inRect(x,z,-100,-97,-27,-21)&&y>11.5||inRect(x,z,-131,-99,-37,-26)&&y<12||inRect(x,z,-134,-128.6,-3,12.4)&&y>11.5;
}
function run(x,y,z,deg){
  reset('greybox');keys.clear();const rid=resetId,a=deg*Math.PI/180;
  Object.assign(p,{x:O+x,y,z,vx:0,vy:0,vz:0});flight='ordinary';airborne=false;ticks(2);
  angle=targetAngle=a;press('KeyW');keys.add('ShiftLeft');sprinting=true;
  Object.assign(p,{x:O+x,y,z,vx:-Math.sin(a)*runSpeed(),vz:-Math.cos(a)*runSpeed(),face:a+Math.PI});airborne=false;grace=.11;
  let t=0,i=0,hit=false;
  const ev=[()=>press('Space'),()=>{release('Space');press('Space')},()=>{release('ShiftLeft');press('ShiftLeft')},()=>{release('Space');press('Space')},()=>press('KeyF')];
  for(let n=0;n<120*8;n++){while(i<5&&t>=T[i]-1e-9){ev[i]();i++}ticks(1);t+=1/120;if(!airborne&&backstage())hit=true;if(t>2.4&&!airborne)break}
  keys.clear();ticks(30);if(resetId===rid&&backstage())hit=true;
  return hit?[x,y,z,deg,+(p.x-O).toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)]:null;
}
const starts=[];
for(const x of [-107.6,-104,-100.4])starts.push([x,H.slope.topAt(O+x,-5.6),-5.6]);
for(const x of [-99.6,-98,-96,-90,-84])starts.push([x,8,-5.6]);
for(const [x,z] of [[-94.5,-17.5],[-88.6,-17.5],[-94.5,-9.5]])starts.push([x,8,z]);
for(const z of [-36,-26,-16])starts.push([-82.8,8,z]);
for(const z of [-62,-57,-50,-44,-38,-30,-20])starts.push([-79.6,12,z]);
for(const x of [-148,-140,-132,-124,-116])starts.push([x,12,-5.6]);
for(const z of [-5,3,11,16.5])starts.push([-149.6,12,z]);
for(const [x,z] of [[-127.8,2],[-127.8,10],[-131,13.2],[-136,12],[-136,2]])starts.push([x,12,z]);
for(const x of [-148,-133,-131,-128,-120,-112])starts.push([x,12,-12.7]);
for(const z of [-12,-10,-9])starts.push([-112.2,12,z]);
const bad=[];let runs=0;
for(const s of starts)for(let deg=0;deg<360;deg+=22.5){runs++;const r=run(...s,deg);if(r)bad.push(r)}
assert.equal(bad.length,0,'staff ground or closed tower reached: '+JSON.stringify(bad.slice(0,8)));
log.push('bypass sweep while shut: '+runs+' realistic chains from '+starts.length+' approach and guest-meadow starts, none end on staff ground or in the closed tower');
console.log('Staff route passed: '+log.join('; '));
`,sandbox);
