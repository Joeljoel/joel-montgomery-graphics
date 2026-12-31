import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1587.0-dev';

// The same local reflection cards used by the visor. Some fallback rigs are
// made before the renderer is ready. Never assign a scene environment.
let light;
const pending=new Set();
export function setEnemyLight(apply){
  light=apply;
  for(const m of pending){apply(m);m.needsUpdate=true}
  pending.clear();
}
export function polished(m){
  if(light)light(m);else pending.add(m);
  return m;
}

// Linear RGB bytes baked in the Blender exports. Each face has a single
// palette colour. Preserve the original colours and all special optic slots.
const steel=[.77,.26],bronze=[.69,.32],rubber=[0,.86],tread=[.02,.68],
  enamel=[.06,.37],cream=[.04,.32],trim=[.16,.3],wood=[0,.82],slate=[0,.93];
const patrol=new Map([
  [0x98abba,[.7,.29]], [0x4f3d44,steel], [0x140f19,tread], [0x040206,rubber], [0x080208,rubber],
  [0x15081b,tread], [0xffc06f,cream], [0xff7901,trim], [0x9f2001,[.11,.46]],
  [0x01807c,[0,.64]], [0x00313c,tread], [0x02a6a1,trim], [0x038d80,trim],
  [0x012f51,[.12,.42]], [0x097480,trim], [0xff1c00,[.04,.31]]
]);
const backup=new Map();
for(const [hex,pair] of [[0xb6a9ad,steel],[0x211d32,rubber],[0x493c50,tread],
    [0x453354,tread],[0xffe6bc,cream],[0xffb526,trim],[0xe4b857,bronze]]){
  const c=new T.Color(hex);
  backup.set(rgb(c.r,c.g,c.b),pair);
}
function rgb(r,g,b){return (Math.round(255*r)<<16)|(Math.round(255*g)<<8)|Math.round(255*b)}
const machinery=new Set(['Gear','Cog','Ram','Drive','Chamber','Strut','RodA','RodB','SleeveA','SleeveB','Inner']);
const seals=new Set([0x050408,0x090706,0x070505,0x090504,0x051111,0x060b0c]);
function carrier(k,family,part){
  if(seals.has(k))return rubber;
  if(k===0xff7906||k===0xab2f0e||k===0x903114||k===0xce8b1a)return bronze;
  if(k===0x092123||machinery.has(part))return steel;
  if(k===0xffc46b||k===0xde9548)return cream;
  if(part==='Ramp'||k===0x3e1408)return wood;
  if(family==='Tidal')return enamel;
  return family==='Stone'?slate:wood;
}

// Two normalized bytes per shared vertex, computed once at install. Keep
// a single indexed draw per articulated part even on the mixed-finish arms.
export function coat(mesh,material,family='Patrol'){
  const g=mesh.geometry,c=g.attributes.color;
  if(!c||mesh.material.map)return;
  if(!g.attributes.parkMR){
    const data=new Uint8Array(2*c.count);
    const table=family==='Patrol'?patrol:family==='Backup'?backup:null;
    for(let i=0;i<c.count;i++){
      const k=rgb(c.getX(i),c.getY(i),c.getZ(i));
      const pair=table?(table.get(k)||enamel):carrier(k,family,mesh.name);
      data[i*2]=Math.round(pair[0]*255);
      data[i*2+1]=Math.round(pair[1]*255);
    }
    g.setAttribute('parkMR',new T.BufferAttribute(data,2,true));
  }
  mesh.material=material;
}
// Use prototype hooks so detached armour keeps the finish when cloned.
class Coating extends T.MeshStandardMaterial{
  onBeforeCompile(shader){finishShader(shader)}
  customProgramCacheKey(){return 'park-mr-1'}
}
export function finishBatch(side=T.FrontSide){
  const m=polished(new Coating({vertexColors:true,side}));
  m.name='Fleet coating';
  return m;
}

// The temporary unbaked rigs share source paint with props. Replace only
// opaque shell paint on this subtree, leaving cues and glass alone.
export function backupFinish(root,variant){
  const cache=new Map();
  root.traverse(o=>{
    const m=o.material;
    if(!o.isMesh||!m.isMeshPhongMaterial||m.transparent||m.map||m.vertexColors||m.emissive.getHex())return;
    if(!cache.has(m)){
      const k=m.color.getHex();
      let pair=variant&&variant.name!=='Tidal'?(variant.name==='Stone'?slate:wood):enamel;
      if([0x3a2d3d,0x1b1626,0x7a6a80].includes(k))pair=rubber;
      else if([0xb8683c,0xc98860,0xc99a10].includes(k))pair=bronze;
      else if([0xf1e3c6,0xe3c991,0xf2e8cb].includes(k))pair=cream;
      else if(k===0xf6c21a)pair=trim;
      cache.set(m,polished(new T.MeshStandardMaterial({color:m.color,side:m.side,metalness:pair[0],roughness:pair[1]})));
    }
    o.material=cache.get(m);
  });
}
