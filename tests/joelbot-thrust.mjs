import assert from 'node:assert/strict';
import * as T from '../joelbot/vendor/three.module.min.js';
import {propulsion} from '../joelbot/thrust.js';
import {readFile} from 'node:fs/promises';
import {robot} from '../joelbot/models.js';
import {GLTFLoader} from '../joelbot/vendor/GLTFLoader.js';

// Read the real local plume without a browser transport.
const scene=new T.Scene();
robot(scene);
const load=GLTFLoader.prototype.loadAsync;
let loaded;
GLTFLoader.prototype.loadAsync=function(url){
 assert.equal(new URL(url).pathname.split('/').pop(),'TurbineJet.glb');
 return loaded=readFile(new URL(url)).then(b=>this.parseAsync(Uint8Array.from(b).buffer,''));
};
const update=propulsion(scene);
await new Promise(resolve=>setImmediate(resolve));
await loaded;
GLTFLoader.prototype.loadAsync=load;
const boots=scene.getObjectByName('Boot jets'),jet=scene.getObjectByName('Turbine jet');
const p={x:0,y:0,z:0,vx:0,vz:8.3,vy:4,face:0};
const camera={position:new T.Vector3(0,2,-6)};
function check(extra,vertical,lateral){
 const s={time:1,elapsed:.016,...extra};
 update(s,p);update.drawJet(s,camera);scene.updateMatrixWorld();
 assert.equal(boots.visible,vertical);
 assert.equal(jet.visible,lateral);
 if(vertical){
  assert.equal(boots.children.length,2);
  for(const plume of boots.children)assert(new T.Vector3(0,-1,0).transformDirection(plume.matrixWorld).y<-.999);
 }
 if(lateral)assert(new T.Vector3(0,0,-1).transformDirection(jet.matrixWorld).z<-.999);
}
check({flight:'dive',diveTime:.2,hangDuration:.18},false,false);
check({flight:'double',moveAge:.056},true,false);
check({flight:'rebound',mega:true,moveAge:.056},true,false);
check({flight:'double',moveAge:.056,combinedBoost:true},true,true);
check({dashTime:.15,dashDuration:.21},false,true);
const sprint={running:true,sprinting:true};
check({...sprint,sprintKick:.30},false,true);
const start=jet.scale.z;
for(let i=0;i<60;i++)check({...sprint,sprintKick:Math.max(0,.30-(i+1)/60)},false,true);
const pulse=1+.052*Math.sin(57);
assert(Math.abs(start-1.39*pulse)<1e-6);
assert(Math.abs(jet.scale.z-.51*pulse)<1e-6);
assert.equal(p.vz,8.3);
check({},false,false);
