// Fixed plaza gate to relocated hall. Placed starts, controller movement, legacy and fresh saves.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=greybox'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));return controls.get(q)};
sandbox.nookSrc=fs.readFileSync('joelbot/palm-nook.js','utf8');
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function ticks(n){while(n-->0)step(1/120)}
function tap(k){press(k);release(k)}
const p=player,g=greybox,O=g.origin,S=g.staff,sv=g.service,log=[];
function at(x,z){keys.clear();flight='ordinary';Object.assign(p,{x,y:8,z,vx:0,vy:0,vz:0});angle=targetAngle=0;airborne=false;ticks(3)}
g.pumps=0;reset('greybox');ticks(5);
assert(!sv.connected&&!S.open&&!S.stairGate.broken,'fresh: shut');
// pickup: the one real cable, within the original radius of the resting plug (rest = reel.x-1.35, reel.z+1.75)
const rest=[S.reel.x-1.9,S.reel.z+1.2];
assert(Math.hypot(rest[0]-S.reel.x,rest[1]-S.reel.z)<2.75,'resting plug is inside the pickup radius');
at(rest[0],rest[1]+.4);tap('KeyE');ticks(4);
assert.equal(g.carrying,'plug');assert.equal(g.plugFrom,'staff');
log.push('rest spot picks up the existing cable');
// carried: lights still pulse (connected false). plug into the left socket
at(S.socket.x+.6,S.socket.z+1.4);
g.carrying==='plug'||assert.fail('not carrying');
tap('KeyE');ticks(4);assert(!sv.connected&&g.transfer?.kind==='insert'&&g.transfer.owner===sv,'plugging in, not yet powered');
ticks(120);assert(sv.connected&&!S.open&&!g.carrying&&!g.transfer,'plug only: connected, gate still shut');
// switch
at(S.switch.x,S.switch.z+1.5);angle=targetAngle=Math.PI;tap('KeyF');ticks(60);
assert(S.open,'spin opens gate');
log.push('plug then switch');
// restore + reset agree with the existing puzzle (lights key off connected && open)
const lit=()=>sv.connected&&S.open?'steady':'pulse';
assert.equal(lit(),'steady');
const key='joelbot.greybox-v2.splash.v1';
function restore(o){g.pumps=0;reset('greybox');ticks(2);saves.set(key,JSON.stringify(o));g.parkSave.load();reset('greybox');ticks(5)}
restore({stop:'hub',pumps:0,staffCable:true});assert(sv.connected&&!S.open,'cable only restores connected, gate shut');assert.equal(lit(),'pulse');
restore({stop:'hub',pumps:0,staffCable:true,staffGate:true});assert(sv.connected&&S.open);assert.equal(lit(),'steady');
restore({stop:'hub',pumps:0});assert(!sv.connected&&!S.open&&!S.stairGate.broken,'no flags: shut');assert.equal(lit(),'pulse');
g.pumps=0;saves.delete(key);reset('greybox');ticks(5);assert(!sv.connected&&!S.open);
log.push('restore cable-only (pulse), cable+gate (steady), none (shut); reset closes');
// clearance: roof footprint (palm-nook.js XL/XR, front z -5.45, underside >=5.9 above floor) stays clear of gate and stairs
const nk=nookSrc;
const m=nk.match(/frontY=([0-9.]+)/);assert(m&&+m[1]-.2-8>=5.5,'headroom '+m?.[1]);
const gx=S.gate.x-O,sx=S.stairGate.x-O;
assert(Math.min(Math.abs(gx+98.94),Math.abs(gx+88.06))>=0&&(gx<-99.2||gx>-87.8),'staff gate x '+gx+' outside roof x -99.14..-87.86');
assert(sx<-99.2||sx>-87.8,'stair gate outside roof '+sx);
log.push('roof headroom '+(+m[1]-.2-8).toFixed(2)+' and footprint clear of gate '+gx.toFixed(1)+' and stairs '+sx.toFixed(1));
// Drop and re-take (v0.372): E away from the socket sets the plug down where Joelbot is, keeping its
// laid route; the same single cable is picked up there again, or wound in from the reel.
g.pumps=0;reset('greybox');ticks(5);
{const end=sv.plugAt();assert(end.rest&&Math.hypot(end.x-rest[0],end.z-rest[1])<.01,'resting plug is the sim endpoint');}
at(rest[0],rest[1]+.4);tap('KeyE');ticks(4);assert.equal(g.carrying,'plug');
const ropeLen=sv.rope.length;assert(ropeLen>0,'rope while carried');
const far=[S.reel.x+6,S.reel.z+7];
at(far[0],far[1]);ticks(2);tap('KeyE');ticks(4);
assert.equal(g.carrying,null,'dropped');assert.equal(g.plugFrom,null);
{const end=sv.plugAt();assert(!sv.connected&&sv.rope.length===41&&end&&!end.rest&&Math.hypot(end.x-far[0],end.z-far[1])<.6,'lead lies where it was set down');
 ticks(300);const [text,target]=g.objective(p);assert.match(text,/E · Pick up the short cable/);assert(target===end,'cue points at the lying plug');}
// standing on the dropped plug picks it up again with the same route
tap('KeyE');ticks(4);assert.equal(g.carrying,'plug','picked up where it lay');
for(let i=0;i<3;i++){at(far[0],far[1]);tap('KeyE');ticks(3);assert.equal(g.carrying,null);at(rest[0],rest[1]+.4);tap('KeyE');ticks(3);assert.equal(g.carrying,'plug','wound in from the reel')}
at(S.socket.x+.8,S.socket.z+1.2);tap('KeyE');ticks(120);assert(sv.connected,'still plugs after repeated drops');
log.push('drop away keeps the lead on the floor; picked up there and wound in from the reel x3; still plugs in');
// Re-entry and cancellation: E again mid plug-in does nothing extra; a reset mid plug-in cancels it, unpowered, plug back at rest.
restore({stop:'hub',pumps:0});assert(!sv.connected);
at(rest[0],rest[1]+.4);tap('KeyE');ticks(4);at(S.socket.x+.8,S.socket.z+1.2);tap('KeyE');ticks(20);
assert(g.transfer?.kind==='insert');tap('KeyE');ticks(2);assert(g.transfer?.kind==='insert'&&g.carrying==='plug','second E ignored');
reset('greybox');ticks(5);assert(!sv.connected&&!g.transfer&&!g.carrying&&sv.plugAt().rest,'reset cancels a plug-in');
log.push('second E ignored, reset cancels mid plug-in');
// Teal slide (nearest lane) against the roof box, rider body and a camera lifted 3 above the path.
{const T=g.slide;
 // The roof as sloped slices (top = back 15.9 falling to front 14.15, +.1 sheet; rear flashing to 16.6; underside ~.3 lower).
 const slices=[];for(let i=0;i<16;i++){const z0=-18.6+i*13.2/16,z1=z0+13.2/16,top=zz=>15.9-(zz+18.49)*1.75/13.04+.1;
  slices.push({x0:-99.2,x1:-87.7,z0,z1,y0:top(z1)-.4,y1:Math.max(top(z0),i===0?16.6:0)})}
 const dist=(x,y,z)=>Math.min(...slices.map(b=>Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.y0-y,0,y-b.y1),Math.max(b.z0-z,0,z-b.z1))));
 let body=1e9,cam=1e9,at_=null;
 for(let u=0;u<=1;u+=.0005){const q=T.path(u),x=q.x-O;
  const b=Math.min(dist(x,q.y-.39,q.z),dist(x,q.y+1.9,q.z)),c=dist(x,q.y+3,q.z);
  if(b<body){body=b;at_=[x.toFixed(1),q.y.toFixed(1),q.z.toFixed(1)]}cam=Math.min(cam,c)}
 assert(body>=.5,'teal body clearance to roof '+body+' at '+at_);assert(cam>0,'camera inside roof');
 log.push('teal ride body clears the roof by '+body.toFixed(2)+' at '+at_+', lifted camera by '+cam.toFixed(2));}
console.log('Palm nook passed: '+log.join('; '));
`,sandbox);
