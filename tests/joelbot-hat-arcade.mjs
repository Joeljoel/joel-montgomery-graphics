// v0.391 headwear idle holograms. Run from the repo root: node tests/joelbot-hat-arcade.mjs
// Drives the real game.js loop and the procedural rig in Node with a recording
// 2D canvas. Checks the head ID -> scene binding with mismatched torso/feet,
// fallback, start/exit, wardrobe swaps, determinism, frame cap and allocation.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

// A recording 2D context: every call and style write is logged with its args.
let log=[],canvases=0,alpha=1;
const ctx=new Proxy({},{
  get(_,k){
    if(k==='globalAlpha')return alpha;
    return (...a)=>{
      for(const v of a)if(typeof v==='number')assert(Number.isFinite(v),'finite '+String(k));
      log.push(String(k)+'('+a.map(v=>typeof v==='number'?v.toFixed(2):v).join(',')+')');
    };
  },
  set(_,k,v){if(k==='globalAlpha')alpha=v;log.push(String(k)+'='+v);return true}
});
globalThis.document={createElement:tag=>{assert.equal(tag,'canvas');canvases++;return {width:0,height:0,getContext:()=>ctx}}};

const {robot,hatScenes}=await import(process.cwd()+'/joelbot/models.js');
const T=await import(process.cwd()+'/joelbot/vendor/three.module.min.js');
assert.deepEqual(hatScenes,[1,2,3,4,5]);

// Slot IDs come from the wardrobe labels, not the Nightshift set or model load.
const labels=fs.readFileSync('joelbot/wardrobe-ui.js','utf8');
const heads=JSON.parse(labels.match(/\[('Default', 'Snorkel[^\]]*)\]/)[0].replace(/'/g,'"'));
assert.deepEqual(heads.slice(3),['Roningasa','Ivory head drape','Clip shades']);
assert.match(labels,/\['Nightshift', \{head:5,/);

function run(saved){
  const scene=new T.Scene(),pose=robot(scene);
  const canvas={clientWidth:968,clientHeight:953};
  const store={getItem:()=>saved===undefined?null:JSON.stringify(saved),setItem(){}};
  const out={trace:[]};
  const sandbox={console,localStorage:store,performance:{now:()=>0},setTimeout(){},clearTimeout(){},cancelAnimationFrame(){},
    document:{querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){},classList:{add(){},remove(){},toggle(){}}},querySelectorAll:()=>[],addEventListener(){},body:{classList:{add(){},remove(){},toggle(){}}}},
    URLSearchParams,location:{search:'?map=playground'},addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null,
    out,scene};
  sandbox.start=({player})=>({resize(){},draw(s){
    pose(player,s,x=>x);scene.updateMatrixWorld(true);
    const holo=scene.getObjectByName('Hologram'),arc=scene.getObjectByName('Hat arcade');
    out.trace.push({head:s.equippedHead,holo:holo.visible,arc:holo.visible&&arc?.visible?arc.userData.scene:null,
      version:arc?.material.map.version||0,ops:log.length});
  }});
  vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
    startGame(start,()=>{});
    out.tick=n=>{for(let i=0;i<n;i++){step(1/120);if(i%2===0)render(1/60)}};
    out.press=press;out.release=release;out.reset=reset;
    out.wear=v=>{equipped=v;outfit=v};
    out.equipped=()=>equipped;
  `,sandbox);
  return out;
}
const names={0:null,1:'reef',2:'canyon',3:'samurai',4:'camel',5:'nightshift'};

// Mixed saves: head decides, torso/feet never do. Older saves (1, 2) unchanged.
const mixes=[
  [{head:3,torso:2,feet:4},'samurai'],[{head:3,torso:5,feet:1},'samurai'],
  [{head:4,torso:1,feet:2},'camel'],[{head:4,torso:5,feet:4},'camel'],
  [{head:5,torso:3,feet:2},'nightshift'],[{head:5,torso:0,feet:0},'nightshift'],
  [{head:1,torso:4,feet:3},'reef'],[{head:2,torso:5,feet:4},'canyon'],
  [{head:0,torso:5,feet:4},null],[{head:0,torso:3,feet:3},null],[undefined,null],
  [{head:9,torso:3,feet:3},null],
];
for(const [save,want] of mixes){
  const g=run(save);
  g.tick(1000);
  assert(!g.trace.at(-1).holo,'hologram waits for the idle sit');
  g.tick(160);
  const f=g.trace.at(-1);
  assert(f.holo,'hologram after idle '+JSON.stringify(save));
  assert.equal(f.arc??null,want,JSON.stringify(save));
  // Movement still interrupts immediately.
  g.press('KeyW');g.tick(24);
  assert(!g.trace.at(-1).holo,'move exits');
  assert(!g.trace.at(-1).arc,'arcade hidden on exit');
  g.release('KeyW');g.tick(1160);
  assert.equal(g.trace.at(-1).arc??null,want,'re-entry '+JSON.stringify(save));
  console.log('mix',JSON.stringify(save??null),'->',want);
}

// Wardrobe changes between idles (the same session, same canvas, no new texture).
{
  const before=canvases;
  const g=run({head:3,torso:4,feet:2});
  const order=[{head:4,torso:3,feet:1},{head:5,torso:1,feet:3},{head:0,torso:5,feet:4},{head:2,torso:3,feet:4},{head:1,torso:5,feet:0},{head:5,torso:5,feet:4},{head:3,torso:0,feet:0}];
  g.tick(1160);
  assert.equal(g.trace.at(-1).arc,'samurai');
  for(const v of order){
    g.press('KeyW');g.tick(12);g.release('KeyW');g.tick(4);
    g.wear(v);g.tick(1160);
    assert.equal(g.trace.at(-1).arc??null,names[v.head],'after wear '+JSON.stringify(v));
  }
  assert.equal(canvases-before,1,'one display canvas per rig');
  console.log('wardrobe sequence ok, canvases',canvases-before);
}

// Determinism: the same idle age gives the same draw list, regardless of what
// was shown before, and redraws are capped at 30 a second.
{
  const g=run({head:5,torso:2,feet:1});
  g.tick(1160);
  const capture=()=>{const n=log.length;g.tick(2);return log.slice(n)};
  g.press('KeyW');g.tick(4);g.release('KeyW');
  g.tick(1100);const a=capture();
  g.press('KeyW');g.tick(4);g.release('KeyW');g.wear({head:4,torso:2,feet:1});g.tick(1300);
  g.press('KeyW');g.tick(4);g.release('KeyW');g.wear({head:5,torso:2,feet:1});
  g.tick(1100);const b=capture();
  assert(a.length>50,'frame drawn '+a.length);
  assert.deepEqual(b,a,'same age, same frame after a camel detour');
  // 240 fixed steps produce 120 renders. Count only their texture updates.
  const start=g.trace.at(-1).version;
  g.tick(240);
  const uploads=g.trace.at(-1).version-start;
  assert(Math.abs(uploads-60)<=1,'capped texture uploads: '+uploads);
  console.log('deterministic replay',a.length,'ops; uploads per 2 s',uploads);
}

// Each scene: distinct, bounded cost, alpha restored, loops differ over time.
{
  const g=run({head:3,torso:0,feet:0}),frames={};
  for(const v of [3,4,5,1,2]){
    g.press('KeyW');g.tick(4);g.release('KeyW');g.wear({head:v,torso:5,feet:4});
    g.tick(1040);
    let most=0,seen=new Set();
    for(let i=0;i<180;i++){
      const n=log.length;g.tick(2);
      const ops=log.slice(n);most=Math.max(most,ops.length);
      if(ops.length)seen.add(ops.join('|'));
      assert.equal(alpha,1,'alpha restored '+v);
    }
    assert(most<700,'scene '+v+' cost '+most);
    assert(seen.size>80,'scene '+v+' animates '+seen.size);
    frames[v]=[...seen][0];
    console.log('scene',names[v],'max ops/frame',most,'distinct frames',seen.size);
  }
  const all=Object.values(frames);
  assert.equal(new Set(all).size,all.length,'scenes differ');
}
console.log('hat-arcade ok');
