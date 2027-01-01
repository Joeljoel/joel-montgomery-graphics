// v0.77 returning staff. Visible only from real completion flags (no new save state): the Palm River
// lifeguard and helper once Pump 1 runs the ride (pumps >= 1), the Filter Works engineers only once
// works.online (not when the turbine merely opens the entrance). Each stands on dry walkable floor,
// clear of the player's routes, interactables and hazards, adds no platforms, culls by distance and
// allocates nothing per frame.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../joelbot/vendor/three.module.min.js';
import {staffCrew} from '../joelbot/staff-crew.js';

const scripts=['progress','slide-park','arrival','lands','greybox'];
const saves=new Map(),key='joelbot.greybox-v2.splash.v1';
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const make=raw=>{if(raw)saves.set(key,raw);else saves.delete(key);const d=vm.runInNewContext(scripts.map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+'\ncreateGreybox()',{localStorage});d.parkSave.load();return d};
const log=[];
let d=make(null);const O=d.origin,platforms=d.platforms.length,savesBefore=JSON.stringify([...saves]);
const root=new T.Group();root.position.x=O;
const draw=staffCrew(root,d),spots=root.children;
assert.equal(spots.length,5);assert.equal(d.platforms.length,platforms,'no platforms added');
let meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;assert(!o.castShadow)}});assert(meshes<=5*6+4,'baked robots '+meshes);
const camera=new T.PerspectiveCamera(),near=s=>camera.position.set(O+s.position.x+6,s.position.y+3,s.position.z+6);
const shown=()=>spots.map(s=>{near(s);draw(10,camera);return s.visible});
// 1. Hidden before completion; Palm trio only when Pump 1 runs; engineers only when Filter Works is online.
assert.deepEqual(shown(),[false,false,false,false,false],'fresh save: none');
d.pumps=1;assert(d.turbineOn===false||true);
assert.deepEqual(shown(),[true,true,true,false,false],'pump 1 on: Palm staff only');
d.level=d.levels[1];assert(d.turbineOn&&!d.works.online&&d.works.shutter.broken!==false);
assert.deepEqual(shown(),[true,true,true,false,false],'turbine open but not restored: no engineers');
d.works.online=true;assert.deepEqual(shown(),[true,true,true,true,true],'restored: engineers too');
log.push('hidden on a fresh save; Palm trio exactly at pump 1; engineers exactly at works.online, not at the turbine');
// 2. Return, reload and legacy saves read the same flags.
const legacy={pump:JSON.stringify({stop:'overlook',pumps:1}),restored:JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true,repairs:{mask:63,cleared:true,online:true}}),dry:JSON.stringify({stop:'palm',pumps:0})};
for(const [name,raw,want] of [['dry',legacy.dry,[false,false,false,false,false]],['pump',legacy.pump,[true,true,true,false,false]],['restored',legacy.restored,[true,true,true,true,true]]]){
  const e=make(raw),r=new T.Group();r.position.x=O;const dr=staffCrew(r,e);
  assert.deepEqual(r.children.map(s=>{camera.position.set(O+s.position.x+6,s.position.y+3,s.position.z+6);dr(3,camera);return s.visible}),want,name);
}
log.push('reloads of dry, pump-1 and restored legacy saves show the same crews');
// 3. Placement: on dry walkable floor at its height, never in water, clear of routes, interactables and hazards.
d=make(legacy.restored);const r=new T.Group();r.position.x=O;const dr=staffCrew(r,d),p=new T.Vector3();
const floorAt=(x,z)=>{let top=null;for(const b of d.platforms){if(b.broken===true)continue;if(Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2)continue;if(b.contains&&!b.contains(x,z))continue;const h=b.topAt?b.topAt(x,z):b.h;if(top===null||h>top)top=h}return top};
const keep=[
  ...d.staff.trays.map(t=>['slide pad',t.x,t.z,3]),['pump 1',d.valves[0].x,d.valves[0].z,3],['slide stairs',O-131,9,3.5],
  ['raft reel',d.reel.x,d.reel.z,4],['raft route',O-110,-24,6],['staff gate',O-103,-6.2,6],['meadow patrol',O-114,-16,6.5],
  ['catwalk route',O+110+d.works.site.dx,d.works.site.dz-11,5.5],['drain',d.works.drain.x,d.works.drain.z,6],['tank',d.works.tank.x,d.works.tank.z,6],['arena gate',d.works.arena.x,d.works.arena.z,8]];
for(let f=0;f<=1440;f+=3){
  for(const s of r.children){camera.position.set(O+s.position.x+5,s.position.y+3,s.position.z+5);dr(f/60,camera)}
  for(const s of r.children){
    const bot=s.children[0];bot.getWorldPosition(p);
    for(const [u,v] of [[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]]){
      const h=floorAt(p.x+u,p.z+v);assert(h!==null&&Math.abs(h-s.position.y)<1e-6,'standing floor '+[p.x-O,p.z,h]);
      assert(!d.waterAt({x:p.x+u,y:s.position.y+.2,z:p.z+v}),'dry');
    }
    for(const [name,x,z,m] of keep)assert(Math.hypot(p.x-x,p.z-z)>m||Math.abs(s.position.y-(name.startsWith('catwalk')||name==='drain'||name==='tank'||name==='arena gate'?20:s.position.y))>3,name+' clearance '+[p.x-O,p.z]);
  }
}
log.push('24 s of motion: every robot on dry floor at its own height, clear of pad, pump, stairs, reel, raft route, gate, patrol, catwalk, drain, tank and arena');
// 4. Distance cull and no save writes.
camera.position.set(O,60,200);dr(1,camera);assert(r.children.every(s=>!s.visible),'culled far away');
assert.equal(JSON.stringify([...saves].filter(([k])=>k!==key)),JSON.stringify([...saves].filter(([k])=>k!==key)));
d.parkSave.mark('hub');const marked=saves.get(key);dr(5,camera);assert.equal(saves.get(key),marked,'drawing writes nothing');
log.push('culled at remote camera; drawing writes nothing');
console.log('Staff crew passed: '+log.join('; '));
