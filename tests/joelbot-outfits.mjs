import assert from 'node:assert/strict';
import * as T from '../joelbot/vendor/three.module.min.js';
import {robot} from '../joelbot/models.js';
import {outfitModel} from '../joelbot/outfits.js';

const scene=new T.Scene();
robot(scene);
const root=scene.getObjectByName('Joelbot'), dress=outfitModel(root);
const joint=name=>root.getObjectByName(name);
const shoes=['LeftBoot','RightBoot'].map(name=>joint(name).children.find(c=>c.isMesh));
const slots={Helmet:'head',Chassis:'torso',LeftBoot:'feet',RightBoot:'feet',LeftLeg:'torso',RightLeg:'torso'};
for(let head=0;head<3;head++)for(let torso=0;torso<3;torso++)for(let feet=0;feet<3;feet++){
  const outfit={head,torso,feet};
  dress(outfit);
  for(const [name,slot] of Object.entries(slots)){
    const expected=slot==='torso'&&name.endsWith('Leg')&&torso===2?0:outfit[slot];
    const pieces=joint(name).children.filter(o=>o.name.startsWith('Outfit ')&&o.visible);
    assert.deepEqual(pieces.map(p=>p.name),expected?['Outfit '+name+' '+expected]:[]);
    for(const part of pieces)assert(new T.Box3().setFromObject(part).getSize(new T.Vector3()).length()>0);
  }
  assert(shoes.every(shoe=>shoe.visible===(feet!==2)));
}
dress({head:0,torso:0,feet:0});
assert(shoes.every(shoe=>shoe.visible));
console.log('27 combinations and default shoe restoration passed');
