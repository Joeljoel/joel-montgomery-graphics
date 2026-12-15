import assert from 'node:assert/strict';
import * as T from '../joelbot/vendor/three.module.min.js';
import {propulsion} from '../joelbot/thrust.js';
const scene=new T.Scene(),update=propulsion(scene),root=scene.children[0],m=root.children[0];
const p={x:0,y:0,z:0,vx:0,vz:8.3,face:0},s={time:1,elapsed:.016};
function check(extra,axis,value){
 update({...s,...extra},p);assert(root.visible);scene.updateMatrixWorld();
 const d=new T.Vector3(0,-1,0).transformDirection(m.matrixWorld);
 assert(Math.abs(d[axis]-value)<.001);
}
check({flight:'dive',diveTime:.2,hangDuration:.18},'y',1);
check({flight:'double',moveAge:.056},'y',-1);
check({dashTime:.15,dashDuration:.21},'z',-1);
check({sprinting:true},'z',-1);
const start=m.scale.y;
for(let i=0;i<60;i++)check({sprinting:true},'z',-1);
assert(start>m.scale.y*3&&m.scale.y>.2&&p.vz===8.3);update(s,p);assert(!root.visible);
