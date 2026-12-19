import assert from 'node:assert/strict';
import * as T from '../joelbot/vendor/three.module.min.js';

const compact={matches:false};
globalThis.matchMedia=()=>compact;
const {crowdView,crowdStats}=await import('../joelbot/crowd.js');
const {plazaGuests}=await import('../joelbot/plaza-guests.js');
const camera=new T.PerspectiveCamera(58,2,.1,150);
const zones={works:{x0:100,x1:200,z0:0,z1:10,roof:20}};
for(const mobile of [false,true]){
  compact.matches=mobile;
  const enter=mobile?33:39,exit=mobile?39:45,pre=mobile?46:52;
  const agents=Array.from({length:4},()=>({zone:'hub',accent:0x147fae,shown:()=>true,
    pose:()=>({x:0,y:0,z:0,h:0,v:0,s:0})}));
  const draw=crowdView(new T.Group(),{crowd:{agents,zones}});
  function sample(z,near,far,rigs=4){
    camera.position.set(0,.6,z);camera.updateMatrixWorld();draw(0,camera);
    assert.deepEqual([crowdStats.near,crowdStats.far,crowdStats.rigs],[near,far,rigs],JSON.stringify({mobile,z}));
  }
  sample(101,0,0,0);sample(100,0,4,0);sample(pre,0,4,0);
  sample(pre-.1,0,4,2);sample(enter,0,4);sample(enter-.1,4,0);
  sample(enter+.1,4,0);sample(exit-.1,4,0);sample(exit,0,4);
  sample(exit-.1,0,4);sample(101,0,0);

  // The plaza pair uses one anchor but the two instanced stand-ins have different positions.
  const group=new T.Group(),guests=plazaGuests(group,0);
  const extras=crowdView(group,{crowd:{zones,agents:[]}},guests.far);
  for(const z of [exit+2,enter+.1,enter-.1,exit-.1,exit+.1]){
    camera.position.set(-7.3,.6,z+11.4);camera.updateMatrixWorld();
    guests(0,camera);extras(0,camera);
    assert.equal((group.children[0].visible?2:0)+crowdStats.far,2);
  }
  // A seated adult and a walking junior, then the opposite. Neither the
  // transient pose nor dropping out of the near tier changes cast identity.
  const parent=new T.Group();
  let seated=false;
  const pair=[false,true].map(kid=>({kid,role:'guest',zone:'hub',accent:0x8756de,shown:()=>true,
    pose:()=>({x:0,y:0,z:0,v:0,h:0,s:0,seated:kid===seated})}));
  const show=crowdView(parent,{crowd:{agents:pair,zones}});
  for(const z of [enter-1,exit+1,enter-1,exit+1]){
    camera.position.set(0,.6,z);camera.updateMatrixWorld();show(0,camera);
    assert.deepEqual(crowdStats.agents.map(a=>a.rig.bot.root.scale.x),[1,.83]);
    if(z>exit){
      const batches=parent.children.filter(m=>m.isInstancedMesh&&m.visible&&m.count);
      assert.equal(batches.length,2);
      for(const mesh of batches){
        const matrix=new T.Matrix4();
        for(let i=0;i<2;i++){
          mesh.getMatrixAt(i,matrix);
          assert(Math.abs(matrix.elements[5]-(i?.83:1)*(pair[i].pose().seated?.72:1))<1e-5);
        }
      }
      seated=!seated;
    }
  }
}
console.log('Crowd desktop/compact LOD, build limits, hysteresis, outer cutoff and plaza pair handoff passed');
