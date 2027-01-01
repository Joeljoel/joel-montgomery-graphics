// Exercise the real boot sockets and lazy wardrobe swap without WebGL.
// Run from the site root with node tests/joelbot-sandals.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const base=pathToFileURL(process.cwd()+'/joelbot/');
const load=file=>import(new URL(file,base));
const {GLTFLoader}=await load('vendor/GLTFLoader.js');
const T=await load('vendor/three.module.min.js');
const {outfitModel}=await load('outfits.js');
const file=n=>fs.readFileSync(new URL('assets/'+n+'.glb',base));
const rig=(await new GLTFLoader().parseAsync(file('Joelbot').buffer,'')).scene;rig.updateMatrixWorld(true);
const boots=['LeftBoot','RightBoot'].map(n=>rig.getObjectByName(n));
const original=boots.map(b=>b.children.find(o=>o.userData.name===b.name+' shell'));
assert(original.every(Boolean));
const stock=original.map(o=>new T.Box3().setFromObject(o,true));
const dress=outfitModel(rig,true),select=feet=>dress({head:0,torso:0,feet});
const visible=()=>boots.map(b=>b.children.filter(m=>m.visible).map(m=>m.name));
const standard=visible();
globalThis.ProgressEvent??=class extends Event{constructor(t,o){super(t);Object.assign(this,o)}};
let count=0,deliver;
globalThis.fetch=async request=>{
 const url=new URL(request.url||request);
 assert(url.pathname.endsWith('/Sandals.glb'));
 count++;
 if(count===1)return new Response('',{status:404});
 return new Promise(resolve=>{deliver=()=>resolve(new Response(file('Sandals')))});
};
const until=async f=>{for(let i=0;i<100&&!f();i++)await new Promise(r=>setTimeout(r,5));assert(f())};
const warnings=[];const warn=console.warn;
console.warn=(...args)=>warnings.push(args[0]);
select(5);await until(()=>warnings.some(s=>s.includes('Keeping procedural Sandals')));
console.warn=warn;
assert.deepEqual(visible(),standard);
select(0);select(5);await until(()=>deliver);
assert.deepEqual(visible(),standard);
select(0);deliver();await until(()=>boots.every(b=>b.getObjectByName('S'+b.name)));
assert.deepEqual(visible(),standard,'late response changed footwear');
const facts=[];
for(let i=0;i<2;i++){
 const sandal=boots[i].getObjectByName('S'+boots[i].name);
 assert.equal(sandal.parent,boots[i]);assert.equal(sandal.position.length(),0);
 const obj=sandal.getObjectByProperty('isMesh',true),m=obj.material;
 assert(m.metalness===0&&m.roughness>=.7&&m.vertexColors);
 const color=obj.geometry.attributes.color;
 assert(new Set(Array.from({length:color.count},(_,k)=>color.getX(k))).size>=7);
 const box=new T.Box3().setFromObject(sandal,true),o=stock[i];
 assert(Math.abs(box.min.y-o.min.y)<.0001);
 for(const axis of ['x','y','z'])assert(box.min[axis]>=o.min[axis]-.0001&&box.max[axis]<=o.max[axis]+.0001);
 facts.push([obj.geometry.index.count/3,box.min.toArray(),box.max.toArray()]);
}
for(let i=0;i<5;i++){
 select(5);assert.deepEqual(visible(),[['SLeftBoot'],['SRightBoot']]);
 select(0);assert.deepEqual(visible(),standard);
}
assert.equal(count,2);
console.log('Fitted sandals passed. Both boots, palette, bounds, missing, retry, late switch and restore.',JSON.stringify(facts));
