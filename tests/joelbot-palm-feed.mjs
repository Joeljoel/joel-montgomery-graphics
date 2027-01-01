import assert from 'node:assert/strict';
import {palmDispatch,palmFeed,returnBelt,returnPose} from '../joelbot/palm-feed.js';
import {Group} from '../joelbot/vendor/three.module.min.js';

const f=palmDispatch(), rack=new Group();
const trays=[-144,-140,-136].map(x=>({x:x+320,h:28.66,z:11}));
const fork=palmFeed(rack,{trays},320);
const boats=rack.children.filter(m=>m.position.y===32.93);
assert.equal(boats.length,3);
const occupied=[false,false,false],depart=[false,false,false];
function advance(n){
  while(n--){
    f.tick(1/60,true,occupied,depart);
    assert(f.lanes.filter(l=>l.age>=8).length<=1);
    depart.fill(false);
    f.lanes.forEach(({held,stock,drop},i)=>{
      assert(!drop||(!stock&&held),'only release into vacancy');
      fork(i,drop*drop,held);
      const m=boats[i];
      assert.equal(m.visible,held);
      assert.equal(m.position.x,trays[i].x-320);
      assert.equal(m.position.z,trays[i].z);
      assert(m.position.y>=28.78-1e-6&&m.position.y<=32.93);
    });
  }
}
advance(400);
for(let round=0;round<2;round++){
  const [a,b,c]=f.lanes;
  depart[0]=depart[1]=true;occupied[0]=true;
  advance(32);
  assert(!a.stock&&!b.stock&&c.stock);
  assert.equal(a.drop,0);assert(b.drop>0&&b.drop<1);
  advance(44);assert(b.stock&&!b.held&&a.held&&c.held);
  occupied[0]=false;depart[2]=true;advance(25);
  assert(a.drop>0&&c.drop>0);
  occupied[2]=true;advance(40);
  assert(a.stock&&!c.stock&&c.drop===0);
  occupied[2]=false;advance(1080);
  for(const lane of f.lanes){
    assert(lane.stock&&lane.held);
    assert.equal(lane.deliveries,round+1);
  }
  assert.equal(f.transfer,-1);
}
f.tick(.05,false,occupied,depart);
assert(f.lanes.every(l=>l.held&&l.stock&&!l.deliveries));
console.log('Three independent bays, two deliveries each, interrupted release, occupied hold, shared reload and reset passed.');

const belt=returnBelt(-32.1);
for(const [i,t] of trays.entries()){
  const boat=new Group(),pose=returnPose(belt,t.x-320),prev=boat.position.clone();
  const nearest=belt.joints.map(()=>Infinity);
  for(let frame=0;frame<=660;frame++){
    pose(boat,frame/60);
    if(frame)assert(boat.position.distanceTo(prev)<.16,'continuous at bends and fork');
    prev.copy(boat.position);
    belt.joints.forEach(([x,y,z],k)=>nearest[k]=Math.min(nearest[k],Math.hypot(prev.x-x,prev.z-z,prev.y-y-.17)));
  }
  assert(nearest.every(d=>d<.08));
  assert.deepEqual(boat.position.toArray().map(x=>+x.toFixed(2)),[t.x-320,32.93,t.z]);
}
console.log('All return joints and three fork approaches continuous at 60 Hz.');
