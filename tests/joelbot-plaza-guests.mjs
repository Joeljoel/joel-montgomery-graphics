import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../joelbot/vendor/three.module.min.js';
import {plazaGuests} from '../joelbot/plaza-guests.js';

const scripts=['progress','slide-park','arrival','lands','greybox'];
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const d=vm.runInNewContext(scripts.map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+'\ncreateGreybox()',{localStorage});
d.parkSave.mark('hub');
const before=JSON.stringify([...saves]);
const root=new T.Group(),camera=new T.PerspectiveCamera();
root.position.x=d.origin;
const draw=plazaGuests(root,d.plaza.h);
const patch=root.children[0], [walker,child]=patch.children;
let meshes=0;
root.traverse(o=>{if(o.isMesh){meshes++;assert(!o.castShadow)}});
assert.equal(patch.children.length,2);assert(meshes<=8);
camera.position.set(d.origin,11,20);
const resting=child.position.clone(),point=new T.Vector3();
let min=Infinity,max=-Infinity;
for(let frame=0;frame<=840;frame++){
  draw(frame/60,camera);assert(patch.visible);
  assert(resting.equals(child.position));
  min=Math.min(min,walker.position.z);max=Math.max(max,walker.position.z);
  if(frame>=300&&frame<420)assert.equal(walker.position.z,2);
  for(const guest of patch.children){
    guest.getWorldPosition(point);
    const {x,y,z}=point;
    assert.equal(y,d.plaza.h);
    // Keep a boot-width margin on the same dry slab, inside both painted rings.
    assert(Math.hypot(x-d.origin,z-8)<11);
    for(const sign of [-1,1]){
      assert(d.plaza.contains(x+.55*sign,z)&&d.plaza.contains(x,z+.55*sign));
    }
    assert(Math.hypot(x-d.fountain.x,z-d.fountain.z)>d.fountain.radius+2);
    assert(Math.hypot(x-d.origin,z-20)>5);
  }
}
assert.equal(max-min,4);
camera.position.set(d.origin+40,11,9);draw(2,camera);assert(!patch.visible);
camera.position.set(d.origin-6,10,16);draw(2,camera);assert(patch.visible);
d.parkSave.save();assert.equal(JSON.stringify([...saves]),before);
assert.equal(d.parkSave.stop,'hub');assert.equal(d.pumps,0);
console.log('Two dry plaza guests, 14-second cycle, distance cull, mesh budget and save isolation passed');
