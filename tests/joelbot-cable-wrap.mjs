// v0.374 cable wrapping and quick reel. The raft cable (slide-park.js attachSupply) wraps the
// meadow's one explicit rounded pillar with persistent ordered contacts; a dropped lead can be
// reeled back from a reachable point partway along it. Runs the real game in a vm like cables.mjs.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const log=[];
function game(search){
  const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
  const saves=new Map(),pads=[];
  const sandbox={saves,pads,box:{},assert,console,navigator:{getGamepads:()=>pads},isSecureContext:true,
    localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)},
    document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},
    URLSearchParams,location:{search},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
  const controls=new Map(),fallback=sandbox.document.querySelector;
  sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
  vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
  function ticks(n){while(n-->0)step(1/120)}
  function tap(k){press(k);release(k)}
  function at(x,y,z,face=0){keys.clear();flight='ordinary';Object.assign(player,{x,y,z,vx:0,vy:0,vz:0,face});angle=targetAngle=0;airborne=false;ticks(3)}
  function until(f,max=600){for(let i=0;i<max&&!f();i++)ticks(1);assert(f(),'timed out: '+f)}
  box.api={ticks,tap,at,until,press,release,reset:id=>reset(id),get demo(){return demo},player,
    get state(){return {attack,airborne,flight,dazed,hero}}};`,sandbox);
  return Object.assign(sandbox.box.api,{saves});
}
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const TAU=Math.PI*2,KEY='joelbot.greybox-v2.splash.v1';
// Walk Joelbot through points in small steps (about running speed); returns false if held back.
function glide(G,pts,step=.09){
  const p=G.player;
  for(const [x,z] of pts){
    for(let i=0;i<4000;i++){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      if(d<.02)break;
      if(i>3000)return false;
      const s=Math.min(step,d);p.x+=dx/d*s;p.z+=dz/d*s;p.face=Math.atan2(dx,dz);p.vx=p.vz=0;
      G.ticks(1);
    }
  }
  return true;
}
const around=(P,rad,a0,a1,step=.08)=>{
  const n=Math.ceil(Math.abs(a1-a0)/step),out=[];
  for(let i=1;i<=n;i++){const a=a0+(a1-a0)*i/n;out.push([P.x+rad*Math.cos(a),P.z+rad*Math.sin(a)])}
  return out;
};
function setup(){
  const G=game('?map=greybox'),g=G.demo,p=G.player;
  G.reset('greybox');G.ticks(5);
  const P=g.cableBlockers[0],R=g.reel;
  return {G,g,p,P,R,O:g.origin};
}
function takeAtReel(G,g){
  G.at(g.reel.x,12,g.reel.z+1.2,Math.PI);G.tap('KeyE');G.ticks(5);
  assert(g.carrying==='plug'&&!g.plugFrom,'raft plug in hand');
  assert.equal(g.wraps.length,0,'fresh lead has no contacts');
}
// The laid rope node nearest a point halfway along the bank path used below.
const midNode=(g,R)=>{const m={x:R.x+5,z:R.z+1.1};return g.rope.reduce((a,b)=>near(b,m)<near(a,m)?b:a)};
const a0=(P,R)=>Math.atan2(R.z-P.z,R.x-P.x);
// Run a reel to the end; returns [ticks, list of plug distances to the handoff point].
function runReel(G,g,handoff){
  assert(g.transfer?.kind==='reel','reel started: '+JSON.stringify(g.transfer&&g.transfer.kind));
  const p=G.player,start={x:p.x,y:p.y,z:p.z,face:p.face},track=[];
  let n=0;
  while(g.transfer&&n<400){
    const s=G.state;
    assert(!s.attack&&!s.dazed&&!s.hero&&s.flight==='ordinary','no spin, damage or combat state while reeling');
    G.ticks(1);n++;
    // Remaining laid length: the plug follows the lead's own path, so this only shrinks.
    if(g.transfer)track.push(g.rope.reduce((s,q,i)=>i?s+Math.hypot(q.x-g.rope[i-1].x,q.y-g.rope[i-1].y,q.z-g.rope[i-1].z):0,0));
    assert(Math.abs(p.x-start.x)<1e-9&&Math.abs(p.z-start.z)<1e-9&&Math.abs(p.face-start.face)<1e-9,'body stays put while cranking');
  }
  return [n,track];
}

// 1. A genuine loop round the pillar keeps its routed length and stays put; retracing unwinds it.
{
  const {G,g,p,P,R}=setup();
  const C=g.cablePillar;
  assert(C.r===P.r&&C.base===12&&C.height===6,'drawn pillar matches the blocker and meadow height');
  takeAtReel(G,g);
  const start=a0(P,R),rad=2.3;
  assert(glide(G,[[P.x+rad*Math.cos(start),P.z+rad*Math.sin(start)]]),'to the pillar');
  assert.equal(g.wraps.length,0,'between reel and pillar: no contact');
  assert(glide(G,around(P,rad,start,start+1.75*TAU)),'one and three-quarter loops');
  assert.equal(g.wraps.length,1,'one contact');
  const w=g.wraps[0],turn=w.turn;
  assert(turn>TAU,'more than a full turn recorded: '+turn.toFixed(3));
  const straight=g.cableLength-Math.hypot(p.x-R.x,p.z-R.z);
  assert(g.slack<straight-P.r*turn+1&&g.slack<straight-5,'the loop costs its length: slack '+g.slack.toFixed(2)+' vs straight '+straight.toFixed(2));
  const hugging=g.rope.filter(n=>near(n,P)<P.r+.25).length;
  assert(hugging>=8,'drawn rope lies round the pillar ('+hugging+' nodes)');
  G.ticks(480);
  assert(g.wraps.length===1&&Math.abs(g.wraps[0].turn-turn)<1e-6,'held still for 4 s: loop unchanged');
  // Set it down on dry floor: the loop stays put with the plug; pick the end up again.
  const saved=G.saves.get(KEY);
  G.tap('KeyE');G.ticks(4);
  const end=g.plugAt();
  assert(!g.carrying&&end&&!end.rest,'set down');
  const laid=g.wraps[0].turn;
  assert(Math.abs(laid-turn)<.2,'set down .42 ahead: loop barely changes');
  G.ticks(600);
  assert(g.wraps.length===1&&g.wraps[0].turn===laid,'loop stays round the pillar while the plug lies there');
  assert.equal(G.saves.get(KEY),saved,'a loose, wrapped lead is never saved');
  G.at(end.x+.4,12,end.z+.3);G.tap('KeyE');G.ticks(4);
  assert(g.carrying==='plug'&&!g.transfer,'genuine endpoint pickup (no reel)');
  assert(g.wraps.length===1&&g.wraps[0].turn>TAU&&Math.abs(g.wraps[0].turn-turn)<.5,'picked up with the loop intact');
  // Try for the outlet across the water: the loop holds Joelbot back well short of it.
  const before={x:p.x,z:p.z};
  G.at(g.outlet.x+.2,12,g.outlet.z+1.6);
  assert(near(p,g.outlet)>4&&g.wraps.length===1,'wrapped, the outlet is out of reach ('+near(p,g.outlet).toFixed(2)+')');
  G.at(before.x,12,before.z);
  // Retrace the loop backwards: it unwinds fully.
  const back=Math.atan2(p.z-P.z,p.x-P.x);
  assert(glide(G,around(P,rad,back,back-1.75*TAU)),'retrace');
  assert.equal(g.wraps.length,0,'retraced: unwound');
  assert(glide(G,[[R.x-1,R.z+2]]),'back toward the reel');
  assert(Math.abs(g.slack-(g.cableLength-Math.hypot(p.x-R.x,p.z-R.z,p.y+.8-12-.82)))<.05,'length back to the straight route');
  log.push('loop: 1.75 turns hold '+turn.toFixed(2)+' rad, length charged, still for 4 s, kept while dropped and re-taken, blocks the outlet, retrace unwinds');
}

// A charged jump and two air jumps with a dash can descend onto this cap.
// Test actual contact, not a theoretical maximum for an ordinary jump.
{
  const {G,g,p,P}=setup();
  G.at(P.x,12,-4);
  G.press('ControlLeft');G.ticks(12);G.press('Space');G.ticks(2);G.release('ControlLeft');G.press('KeyW');
  let reached=false;
  for(let i=0;i<660;i++){
    if(i===85||i===164){G.release('Space');G.press('Space')}
    if(i===143)G.press('ShiftLeft');
    if(i===221)G.press('KeyF');
    G.ticks(1);
    if(near(p,P)<P.r+.16&&p.y===g.cablePillar.base+g.cablePillar.height){
      reached=true;assert(G.state.airborne,'pillar must never grant a landing');
    }
    if(!G.state.airborne)break;
  }
  assert(reached&&p.y<13&&!G.state.airborne,'glanced off the cap and landed below');
  log.push('charged chain reached the cap without a new foothold');
}

// 2. Sideways scrapes: a glance across the edge never catches; a full sweep catches and a full
// sweep back releases without retracing a loop.
{
  const {G,g,p,P,R}=setup();
  takeAtReel(G,g);
  const L=Math.hypot(P.x-R.x,P.z-R.z),u={x:(P.x-R.x)/L,z:(P.z-R.z)/L},v={x:-u.z,z:u.x};
  const spot=o=>[R.x+u.x*10.5+v.x*o,R.z+u.z*10.5+v.z*o];
  assert(glide(G,[spot(1.9)]),'beside the pillar, line clear');
  assert.equal(g.wraps.length,0);
  // The cable line passes the centre at (L/10.5)*o: o 1.02 is a .15 graze, under the threshold.
  for(let k=0;k<3;k++){assert(glide(G,[spot(1.02),spot(1.9)]));assert.equal(g.wraps.length,0,'graze '+k+' did not catch')}
  // Glance right across a small edge from both sides at speed: still nothing.
  assert(glide(G,[spot(-1.9)]),'to the far side');
  const caught=g.wraps.length;
  assert.equal(caught,1,'a full sweep across the pillar catches');
  assert(glide(G,[spot(1.9)]),'sweep back');
  assert.equal(g.wraps.length,0,'sweeping back releases (broad release)');
  // To the other side in front of the pillar (between it and the reel), then graze from there.
  const front=o=>[R.x+u.x*4.5+v.x*o,R.z+u.z*4.5+v.z*o];
  assert(glide(G,[front(1.9),front(-1.9),spot(-1.9)]),'round the front to the other side');
  assert.equal(g.wraps.length,0,'passing in front catches nothing');
  for(let k=0;k<3;k++){assert(glide(G,[spot(-1.02),spot(-1.9)]));}
  assert.equal(g.wraps.length,0,'graze from the other side did not catch');
  // Walking along the bank, the reel's own corner and the terminals never catch: only the pillar is a blocker.
  assert(glide(G,[[R.x+6,R.z-1.5],[R.x-9,R.z-1.5],[R.x,R.z+3]]));
  assert.equal(g.wraps.length,0,'no other edge catches');
  log.push('scrape: three .15 grazes each side never catch; a full sweep catches and the sweep back releases; bank walk catches nothing');
}

// 3. Quick reel from an earlier point, before any wrap; endpoint pickup still wins near the end.
{
  const {G,g,p,P,R}=setup();
  takeAtReel(G,g);
  assert(glide(G,[[R.x+4,R.z+.9],[R.x+10,R.z+1.4]]),'out along the bank');
  G.tap('KeyE');G.ticks(4);
  let end=g.plugAt();
  assert(end&&!end.rest&&!g.carrying,'dropped');
  G.ticks(120);
  // Near the end: always the endpoint pickup.
  G.at(end.x-.9,12,end.z+.4);G.tap('KeyE');G.ticks(2);
  assert(g.carrying==='plug'&&g.transfer?.kind!=='reel','near the end: plain pickup');
  G.tap('KeyE');G.ticks(4);end=g.plugAt();
  // Partway along: E reels the plug back to here.
  const node=midNode(g,R),side={x:node.x,z:node.z+.85};
  assert(near(side,end)>1.7&&near(side,g.reel)>2.75,'stand partway along the lead');
  G.at(side.x,12,side.z);
  assert(g.objective(p)[0].startsWith('E · Reel in the cable'),'prompt: '+g.objective(p)[0]);
  const saved=G.saves.get(KEY);
  G.tap('KeyE');G.ticks(1);
  assert.equal(g.objective(p)[0],'Reeling in the cable…');
  const handoff={x:node.x,z:node.z};
  const [n,track]=runReel(G,g,handoff);
  assert(n/120<1.1,'quick: '+(n/120).toFixed(2)+' s');
  assert(track.every((d,i)=>i===0||d<=track[i-1]+.05)&&track[0]-track.at(-1)>2,'plug runs steadily back along the lead ('+track[0].toFixed(2)+' → '+track.at(-1).toFixed(2)+' m laid)');
  assert(g.carrying==='plug'&&!g.transfer,'holding the lead');
  assert(near(g.rope.at(-1),p)<1.4,'rope now ends in the hands');
  assert.equal(G.saves.get(KEY),saved,'no save while reeling');
  // Carry on: plug it in across the water from here (the cable still reaches).
  G.at(g.outlet.x+.4,12,g.outlet.z+1.6);G.tap('KeyE');
  G.until(()=>g.connected,400);
  assert(JSON.parse(G.saves.get(KEY)).cable===true,'plugged in and saved after a reel');
  log.push('reel before a wrap: prompt, '+(n/120).toFixed(2)+' s run back along the lead, body still, hands take it, then plugs in and saves');
}

// 4. Reel after a wrap: from the tail beyond the pillar the loop stays; from before it, it unwinds.
{
  const {G,g,p,P,R}=setup();
  const wrapAndDrop=()=>{
    takeAtReel(G,g);
    const start=a0(P,R),rad=2.3;
    assert(glide(G,[[P.x+rad*Math.cos(start),P.z+rad*Math.sin(start)],...around(P,rad,start,start+1.15*TAU)]));
    const out=Math.atan2(p.z-P.z,p.x-P.x);
    assert(glide(G,[[P.x+5.6*Math.cos(out),P.z+5.6*Math.sin(out)]]),'out from the pillar');
    assert.equal(g.wraps.length,1);
    G.tap('KeyE');G.ticks(60);
    return g.wraps[0].turn;
  };
  // (a) Handoff on the tail after the pillar.
  let turn=wrapAndDrop();
  // A node on the tail beyond the last rope contact with the pillar, with a stand point beside it.
  const lastHug=g.rope.reduce((k,q,i)=>near(q,P)<P.r+.3?i:k,0);
  let tailNode=null,stand=null;
  for(const q of g.rope.slice(lastHug+2,-2))for(const s of [-1,1]){
    const a=Math.atan2(q.z-P.z,q.x-P.x)+s*Math.PI/2,c={x:q.x+.8*Math.cos(a),y:12,z:q.z+.8*Math.sin(a)};
    if(!tailNode&&near(q,P)>3.2&&near(c,P)>3&&near(c,g.plugAt())>=1.8&&g.canTake(c)){tailNode=q;stand=c}
  }
  assert(tailNode,'a reachable point on the tail beyond the pillar');
  G.at(stand.x,12,stand.z);G.tap('KeyE');G.ticks(1);
  const hugAt=g.rope.slice(0,lastHug+1).reduce((s,q,i)=>i?s+Math.hypot(q.x-g.rope[i-1].x,q.y-g.rope[i-1].y,q.z-g.rope[i-1].z):0,0);
  assert(g.transfer?.kind==='reel'&&g.transfer.to>hugAt,'handoff is on the tail past the pillar ('+g.transfer?.to?.toFixed(2)+' > '+hugAt.toFixed(2)+')');
  runReel(G,g,tailNode);
  assert(g.carrying==='plug','tail reel: in hand');
  assert(turn>Math.PI&&g.wraps.length===1&&Math.abs(g.wraps[0].turn-turn)<.6,'tail reel keeps the upstream loop ('+g.wraps[0]?.turn.toFixed(2)+' vs '+turn.toFixed(2)+')');
  // (b) Handoff on the straight run from the reel to the pillar: the plug runs back through the loop.
  G.reset('greybox');
  assert(g.wraps.length===0&&g.rope.length===0&&g.plugAt()?.rest&&!g.transfer,'checkpoint clears active wrap before the next pickup');
  G.ticks(5);
  turn=wrapAndDrop();
  const s0=g.rope.findIndex(q=>near(q,R)>4.2);
  const early=g.rope[s0];
  assert(near(early,P)>2,'early node before the pillar');
  const nx=(P.z-R.z),nz=-(P.x-R.x),nl=Math.hypot(nx,nz);
  const st={x:early.x+.8*nx/nl,z:early.z+.8*nz/nl};
  G.at(st.x,12,st.z);
  assert(g.canTake(p),'reachable early point');
  G.tap('KeyE');G.ticks(1);
  const [n]=runReel(G,g,early);
  assert(g.carrying==='plug'&&g.wraps.length===0,'reeled back through the loop: unwound');
  assert(n/120<1.1,'still quick over the long tail: '+(n/120).toFixed(2)+' s');
  log.push('reel after a wrap: from the tail the loop stays, from before the pillar it unwinds ('+(n/120).toFixed(2)+' s)');
}

// 5. No reach through a wall, past the pillar, from off the floor, or too far away.
{
  const {G,g,p,P,R,O}=setup();
  takeAtReel(G,g);
  // The map's reach test: across the staff dividing fence (z -13.6, 19 high) is blocked, the same
  // distance along open meadow is clear, and the pillar itself blocks.
  assert(g.cableReach({x:O-118,y:12,z:-12.9},{x:O-118,z:-14.3})===false,'no reach through the dividing fence');
  assert(g.cableReach({x:O-118,y:12,z:-15},{x:O-118,z:-16.4})===true,'clear reach on open meadow');
  assert(g.cableReach({x:P.x,y:12,z:P.z-1.6},{x:P.x,z:P.z+1.6})===false,'no reach through the pillar');
  // And reeling honours it: the same stand point reels with a clear line, not with a wall in it.
  assert(glide(G,[[R.x+4,R.z+.9],[R.x+10,R.z+1.4]]));
  G.tap('KeyE');G.ticks(60);
  const mn=midNode(g,R),st={x:mn.x,y:12,z:mn.z+.85};
  assert(g.canTake(st)&&g.cableCue(st)[0].startsWith('E · Reel'),'clear: reel offered');
  const reach=g.cableReach;g.cableReach=()=>false;
  assert(!g.canTake(st)&&!g.cableCue(st)[0].startsWith('E'),'walled: no reel');
  g.cableReach=reach;
  const end=g.plugAt();
  const far={x:end.x+8,y:12,z:end.z};
  assert(!g.canTake(far),'nothing in reach');
  const high={x:g.rope[25].x+.3,y:14.2,z:g.rope[25].z};
  assert(!g.canTake(high),'not from above the floor band');
  log.push('reach: not through the dividing fence or the pillar (and reel follows the map test), not from afar or above the floor');
}

// 6. Reset mid-reel, displacement mid-reel, wet drop and rescue keep their old behaviour.
{
  const {G,g,p,P,R,O}=setup();
  takeAtReel(G,g);
  assert(glide(G,[[R.x+4,R.z+.9],[R.x+10,R.z+1.4]]));
  G.tap('KeyE');G.ticks(60);
  const stand=()=>{const n=midNode(g,R);G.at(n.x,12,n.z+.85);G.tap('KeyE');G.ticks(1);assert(g.transfer?.kind==='reel')};
  stand();G.ticks(20);
  assert(g.transfer?.kind==='reel');
  G.reset('greybox');G.ticks(3);
  assert(!g.transfer&&!g.carrying&&g.plugAt()?.rest&&g.wraps.length===0,'reset mid-reel: back to rest, nothing held');
  // Knocked off the spot mid-reel: cancels, the plug lies where it got to, and can be taken again.
  takeAtReel(G,g);
  assert(glide(G,[[R.x+4,R.z+.9],[R.x+10,R.z+1.4]]));
  G.tap('KeyE');G.ticks(60);stand();G.ticks(15);
  const mid=g.plugAt();
  Object.assign(p,{x:p.x+1.2});G.ticks(2);
  assert(!g.transfer&&!g.carrying,'displaced: reel cancelled');
  const lying=g.plugAt();
  assert(lying&&!lying.rest&&g.cableDry(lying),'plug lies where it got to');
  G.at(lying.x+.4,12,lying.z);G.tap('KeyE');G.ticks(4);
  assert(g.carrying==='plug','taken again after a cancel');
  // Wet: into the crossing with the lead. The plug pulls back to the bank; rescue unchanged; reel after.
  const C=g.hillside.chute,edge={x:O-125,z:C.z1+.5};
  assert(glide(G,[[edge.x,edge.z]]),'west along the bank');G.ticks(10);
  G.at(edge.x,11.3,C.z1-1.6);
  assert(g.washing,'zapped in the water');
  const end=g.plugAt();
  assert(end&&!end.rest&&near(end,edge)<.7,'wet: pulled back to the bank');
  G.until(()=>!g.washing,900);
  assert(!g.carrying&&!g.transfer,'rescued to the reel');
  let q=null,st=null;
  for(const n of g.rope.slice(3,-3)){const s={x:n.x,y:12,z:n.z+.8};if(!q&&near(s,end)>=1.8&&near(s,g.reel)>=2.9&&g.canTake(s)){q=n;st=s}}
  assert(q,'after the rescue: a point partway along the bank lead');
  G.at(st.x,12,st.z);
  G.tap('KeyE');G.ticks(1);runReel(G,g,q);assert(g.carrying==='plug','reel after a wet drop');
  log.push('reset mid-reel cancels to rest; displacement cancels and the plug can be retaken; wet drop, rescue and a reel after');
}

// 7. Wet drop with the lead looped round the pillar: only the tail is pulled back; the loop stays.
{
  const {G,g,p,P,R,O}=setup();
  takeAtReel(G,g);
  // Round the pillar's west and north sides, then down its east side to the bank edge.
  assert(glide(G,[[O-126,R.z+.5],[O-126,-17.5],[O-125.6,-14.6],[O-118.5,-14.5],[O-118.5,-20]]));
  assert.equal(g.wraps.length,1,'caught on the north side');
  const turn=g.wraps[0].turn;
  const C=g.hillside.chute,edge={x:O-118.5,z:C.z1+.6};
  const ok=glide(G,[[edge.x,edge.z]]);
  assert(near(p,edge)<.3||!ok,'at the bank edge');
  G.ticks(10);
  G.at(p.x,11.3,C.z1-1.6);
  assert(g.washing,'zapped');
  assert(g.wraps.length===1&&Math.abs(g.wraps[0].turn-turn)<.8,'loop kept when the plug pulls back to the bank');
  G.until(()=>!g.washing,900);
  assert(g.wraps.length===1,'and after the rescue');
  log.push('wet drop with a wrap: the plug pulls back to the bank, the wrap round the pillar stays');
}

// 8. Filter Works: a crossing lead never steals another lead's pickup; reeling a pump lead works.
{
  const G=game('?map=greybox'),g=G.demo,p=G.player,w=g.works;
  g.pumps=1;G.reset('greybox');G.ticks(5);assert(g.turbineOn);
  const u4=w.units[3],u5=w.units[4];
  assert(!u4.connected&&!u5.connected,'4 and 5 open');
  G.at(u4.bank.x,8,u4.bank.z-1.6,Math.PI);G.tap('KeyE');G.ticks(4);assert(w.held===u4);
  // Lay lead 4 across bay 5, close past lead 5's resting plug.
  const target={x:u5.bank.x+1.4,z:u5.bank.z-4};
  assert(glide(G,[[u4.bank.x+3,u4.bank.z-3],[target.x,target.z]]),'across into bay 5');
  G.tap('KeyE');G.ticks(60);
  assert(!w.held&&u4.plugAt()&&!u4.plugAt().rest,'lead 4 down in bay 5');
  // At lead 5's rest plug, with lead 4 within reach: lead 5 is taken.
  const r5=u5.plugAt();
  G.at(r5.x-.3,8,r5.z-.6);
  const gap4=Math.min(...u4.rope.map(q=>near(q,p)));
  G.tap('KeyE');G.ticks(4);
  assert.equal(w.held,u5,'lead 5 taken, not the crossing lead 4 ('+gap4.toFixed(2)+' away)');
  G.tap('KeyE');G.ticks(4);
  // Lead 5 lies near its reel again; now reel lead 4 from partway along.
  // A point on lead 4 clear of lead 5's reel and plug (those would rightly win), and of lead 4's own.
  const clear=s=>near(s,u5.bank)>3&&near(s,u5.plugAt())>2&&near(s,u4.plugAt())>2&&near(s,u4.bank)>3;
  let n=null,st=null;
  for(const q of u4.rope.slice(4,-4))for(const [ox,oz] of [[0,.8],[0,-.8],[.8,0],[-.8,0]]){
    const s={x:q.x+ox,y:8,z:q.z+oz};
    if(!n&&clear(s)&&u4.canTake(s)&&!u5.canTake(s)){n=q;st=s}
  }
  assert(n,'a reachable point on lead 4 clear of lead 5');
  G.at(st.x,8,st.z);
  {
    G.tap('KeyE');G.ticks(1);
    assert(g.transfer?.kind==='reel'&&g.transfer.owner===u4,'reeling lead 4');
    assert(/Reeling in cable 4/.test(w.hint(p)[0]),'works hint: '+w.hint(p)[0]);
    runReel(G,g,n);
    assert.equal(w.held,u4,'lead 4 in hand');
  }
  log.push('works: a crossing lead does not steal pickup; pump lead reels from partway');
}

// 9. Original maps keep their posts: Splash Heights and the practice slide park have no blockers.
{
  for(const search of ['?map=park','?demo']){
    const G=game(search),d=G.demo;
    assert(d&&!d.greybox&&d.rope,'loaded '+search);
    assert(!(d.cableBlockers||[]).length&&d.wraps.length===0,'no explicit blockers on '+search);
  }
  log.push('original maps: no explicit blockers added');
}
console.log('cable-wrap passed:\n- '+log.join('\n- '));
