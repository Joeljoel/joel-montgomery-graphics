// Check actual rendered boat identity, including overlapping same-bay trips.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {Group} from '../joelbot/vendor/three.module.min.js';
import {palmStationView} from '../joelbot/palm-feed.js';

const saved=JSON.stringify({stop:'hub',pumps:1,cable:true,gondola:true});
const d=vm.runInNewContext(['progress','slide-park','arrival','lands','greybox'].map(f=>
  fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+'\ncreateGreybox()',
  {localStorage:{getItem:()=>saved,setItem(){}}});
d.parkSave.load();
const root=new Group(),player={x:d.origin,y:8,z:0},step=palmStationView(root,d,player);
const Q=d.palm.queue,B=Q.belt,active=new Map(),finished=[0,0,0],guests=new Set(),styles=new Set();
const shutter=root.children.find(m=>m.position.z===B.z).children.find(m=>m.position.x===B.hood-.04);
const initial=root.children.length;
let launches=0,last=-Infinity,peak=0;
for(let frame=0;frame<480*30;frame++){
  step(frame/30);
  let onBelt=0;
  for(const a of Q.guests){
    const q=a.pose(),at=Q.raftAt(a,q),trip=active.get(a);
    if(!at){
      if(trip){
        assert(!trip.mesh.visible&&trip.hidden&&trip.pool&&trip.lift&&trip.carry&&trip.roll);
        finished[a.lane]++;guests.add(a.id);active.delete(a);
      }
      continue;
    }
    const boats=root.children.filter(m=>m.isMesh&&m.visible&&Math.hypot(m.position.x-at[0],m.position.y-at[1],m.position.z-at[2])<.001);
    assert.equal(boats.length,1,'one boat at '+[a.phase,a.age,a.walk,...at]);
    if(!trip){
      assert.equal(a.phase,'ride');
      assert(a.launch-last>=Q.minGap-.001);
      last=a.launch;launches++;
      active.set(a,{mesh:boats[0]});continue;
    }
    assert.equal(boats[0].uuid,trip.mesh.uuid);
    assert.equal(trip.mesh.scale.x,a.kid?.70:.83,'correct lease size');
    assert.equal(trip.mesh.scale.x,trip.mesh.scale.z);
    if(a.phase==='pool')trip.pool=true;
    if(a.phase!=='walk')continue;
    if(q.carry>0&&q.carry<1)trip.lift=true;
    if(q.carry===1&&a.walk>3&&a.walk<Q.dropAt-3){
      const y=at[1]+.36-q.y,offset=Math.hypot(at[0]-q.x,at[2]-q.z)+.36*Math.sin(at[5]);
      const gap=offset-.98*trip.mesh.scale.x;
      assert(q.style==='hat'?y>.94&&offset<.01:
        Math.abs(gap-(a.kid?.2075:.25))<.001&&(q.style==='drag'?y>.3&&y<.4:y>.43&&y<.6));
      assert.equal(q.style,trip.style??q.style);
      trip.style=q.style;styles.add(q.style);trip.carry=true;
    }
    if(a.walk>=Q.rollAt){
      onBelt++;assert.equal(at[2],B.z);
      assert(at[0]<=B.start-1&&at[0]>=B.end+1);
      assert(at[0]<=(trip.prev??Infinity));trip.prev=at[0];
      if(Math.abs(at[0]-B.hood)<.8){assert(shutter.scale.y<.1);trip.roll=true}
      if(at[0]+1<B.hood&&shutter.scale.y===1)trip.hidden=true;
    }
  }
  assert(onBelt<=1);peak=Math.max(peak,active.size);
}
assert(finished.every(n=>n>=2)&&guests.size===Q.guests.length&&styles.size===3);
assert(root.children.length-initial<=5,'bounded mesh recycling');
Q.reset();step(481);
for(const trip of active.values())assert(!trip.mesh.visible);
console.log({launches,finished,peak,extraMeshes:root.children.length-initial});
