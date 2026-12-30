import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1574.0-dev';
import {splashPocket} from './splash-planting.js?v=0.1461.0-dev';

// Leaves for the settled planting on the berm above Splash Sips (the plazaBluffs run at 242-249 degrees).
// Every seeded green lump keeps its place, size and turn, but is drawn as a shaded core under folded,
// arched leaves; every bead on the hanging strands is a sprig. Flowers and trunks are left alone.
// It all joins the same bake: no texture, material, draw call or shadow caster is added.
const GOLD=2.39996,VARIANTS=4,TONES=3;
// Along a leaf: distance from the root, share of the half width.
const ROWS=[[.27,.86],[.62,.82]];
const FACES=[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6];
const empty=()=>({P:[],N:[],I:[]});

function geometry({P,N,I}){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setIndex(I);
  return g;
}
// One leaf. run and face are unit and square to each other; dome rounds the light over a whole clump.
function leaf(out,root,run,face,long,half,bow,sweep,dome=0,back=false){
  const side=new T.Vector3().crossVectors(run,face).normalize(),at=new T.Vector3(),n=new T.Vector3();
  const first=out.P.length/3;
  const put=(s,u,w)=>{
    // Bows off the surface, then the tip nods. The margins fold up from the rib.
    const lift=long*bow*(1.5*s-1.9*s*s)+Math.abs(u)*half*w*.32;
    at.copy(root).addScaledVector(run,long*s).addScaledVector(side,u*half*w+sweep*long*s*s).addScaledVector(face,lift);
    n.copy(face).addScaledVector(run,bow*(3.8*s-1.5)).normalize().addScaledVector(side,-u*.42);
    if(dome)n.addScaledVector(at,dome/at.length());
    n.normalize();
    out.P.push(at.x,at.y,at.z);out.N.push(n.x,n.y,n.z);
  };
  put(0,0,0);
  for(const [s,w] of ROWS)for(const u of [-1,0,1])put(s,u,w);
  put(1,0,0);
  // side = run x face, so this order turns the front towards face.
  const front=[];
  for(let i=0;i<FACES.length;i+=3)front.push(first+FACES[i],first+FACES[i+1],first+FACES[i+2]);
  const [a,b,c]=[front[0],front[1],front[2]].map(i=>new T.Vector3().fromArray(out.P,i*3));
  if(b.sub(a).cross(c.sub(a)).dot(face)<0)
    for(let i=0;i<front.length;i+=3)[front[i+1],front[i+2]]=[front[i+2],front[i+1]];
  out.I.push(...front);
  if(back){
    const shift=out.P.length/3-first;
    out.P.push(...out.P.slice(first*3));
    out.N.push(...out.N.slice(first*3).map(v=>-v));
    for(let i=0;i<front.length;i+=3)out.I.push(front[i]+shift,front[i+2]+shift,front[i+1]+shift);
  }
}
// Leaves over a unit ball, split by tone.
// wall: leave out leaves on the far side, for clumps seated against rock (local +Z faces the plaza).
function clump(count,seed,wall=false,grow=1){
  const tones=Array.from({length:TONES},empty),dir=new T.Vector3(),run=new T.Vector3(),side=new T.Vector3();
  for(let k=0;k<count;k++){
    const wild=Math.sin(k*12.9+seed*7.3),age=Math.sin(k*5.7+seed*3.1);
    const y=.97-1.72*(k+.5)/count,ring=Math.sqrt(1-y*y),a=k*GOLD+seed*1.7;
    dir.set(Math.cos(a)*ring,y,Math.sin(a)*ring);
    if(wall&&dir.z<-.15)continue;
    run.set(dir.x,-.5-.45*ring,dir.z);
    run.addScaledVector(dir,-run.dot(dir)).normalize();
    side.crossVectors(run,dir);
    run.addScaledVector(side,.75*wild).normalize();
    // Tips stand off the ball, which breaks its outline.
    run.addScaledVector(dir,.24+.12*age).normalize();
    const face=dir.clone();
    face.addScaledVector(run,-dir.dot(run)).normalize();
    const long=(.66+.1*age)*grow,root=dir.clone().multiplyScalar(.69+.05*wild);
    leaf(tones[(k*2+(wild>.3?1:0))%TONES],root,run,face,long,long*(.37+.045*wild),.2,.1*age,.7);
  }
  return tones.map(geometry);
}
// Three leaves hanging off a runner, in the space of one old bead. Local +Z faces the plaza.
function sprig(seed,back=true){
  const out=empty();
  for(let j=-1;j<=1;j++){
    const w=Math.sin(seed*4.1+j*2.7),a=j*.82+.18*w;
    const run=new T.Vector3(Math.sin(a),-Math.cos(a),.22+.1*w).normalize(),face=new T.Vector3(.3*j,.25,1);
    face.addScaledVector(run,-face.dot(run)).normalize();
    leaf(out,new T.Vector3(.12*j,.75-.12*Math.abs(j),j?.1:.26),run,face,1.75+.25*w,.56+.06*w,.16,.08*j,0,back);
  }
  return geometry(out);
}
function blade(back=true){
  const out=empty();
  leaf(out,new T.Vector3(0,-1,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1),2,1.2,.5,0,0,back);
  return geometry(out);
}

// Call after the seeded run is placed and before it is baked.
export function sipsFoliage(batch,greens){
  const full=Array.from({length:VARIANTS},(_,i)=>clump(22,i)),small=Array.from({length:VARIANTS},(_,i)=>clump(13,i+5));
  const sprigs=Array.from({length:VARIANTS},(_,i)=>sprig(i)),spear=blade(),core=new T.IcosahedronGeometry(.84);
  const known=new Set([...greens,0x277447]),olive=new T.Color(0x4d6b2a),c=new T.Color();
  // Pull the enamel greens towards leaf green, then vary by tone.
  const paint=(hex,mix,gain)=>c.setHex(hex).lerp(olive,mix).multiplyScalar(gain).getHex();
  const count={clumps:0,sprigs:0,blades:0,kept:0};
  let n=0;
  for(const m of [...batch.children]){
    const hex=m.material?.color?.getHex();
    if(!m.isMesh||!known.has(hex)){count.kept++;continue}
    const i=n++,type=m.geometry.type;
    const put=(geo,color,grow=1)=>{
      const q=part(batch,geo,color);
      q.position.copy(m.position);q.rotation.copy(m.rotation);q.scale.copy(m.scale).multiplyScalar(grow);
    };
    if(type==='OctahedronGeometry'){
      if(m.scale.x<m.scale.y*.4){put(spear,paint(hex,.4,.9));count.blades++}
      else{put(sprigs[i%VARIANTS],paint(hex,.42,.84+.2*Math.sin(i*2.1)),1.12);count.sprigs++}
    }else{
      put(core,paint(hex,.45,.3));
      (type==='SphereGeometry'?full:small)[i%VARIANTS]
        .forEach((geo,t)=>put(geo,paint(hex,[.5,.38,.3][t],[.66,.88,1.1][t])));
      count.clumps++;
    }
    m.removeFromParent();
  }
  return count;
}

// Five folded petals around the old centre bead, no wider than the ring of beads they replace.
function flower(seed){
  const out=empty();
  for(let k=0;k<5;k++){
    const a=k*Math.PI*.4+seed*.9,run=new T.Vector3(Math.cos(a),Math.sin(a),.3).normalize(),face=new T.Vector3(0,0,1);
    face.addScaledVector(run,-face.dot(run)).normalize();
    leaf(out,new T.Vector3(.03*Math.cos(a),.03*Math.sin(a),-.07),run,face,.235,.098,.3,0);
  }
  return geometry(out);
}
// The ledges beside the Palm flume mouths (the plazaBluffs run at 148-161 degrees). Same places and sizes
// as the seeded lumps. Skyline crowns, trunks and all stone are left alone, and it joins the same bake.
export function flumeFoliage(batch,greens){
  const clumps=Array.from({length:VARIANTS},(_,i)=>clump(10,i+5,true,1.25)),sprigs=Array.from({length:VARIANTS},(_,i)=>sprig(i,false));
  const spear=blade(false),core=new T.IcosahedronGeometry(.8),blooms=[0,1,2].map(flower);
  const known=new Set([...greens,0x277447]),olive=new T.Color(0x3f6b2c),c=new T.Color();
  const paint=(hex,mix,gain)=>c.setHex(hex).lerp(olive,mix).multiplyScalar(gain).getHex();
  let n=0,petal=0;
  for(const m of [...batch.children]){
    const hex=m.material?.color?.getHex(),type=m.geometry?.type;
    const put=(geo,color,grow=1)=>{
      const q=part(batch,geo,color);
      q.position.copy(m.position);q.rotation.copy(m.rotation);q.scale.copy(m.scale).multiplyScalar(grow);
      return q;
    };
    if(hex===0xff5742||hex===0xffb315){petal=hex;m.removeFromParent();continue}
    // Each centre bead follows its own five petals and stays as the eye of the flower.
    if(hex===0xffec7b){put(blooms[n%3],petal).scale.setScalar(1);continue}
    if(!known.has(hex)||type==='SphereGeometry')continue;
    const i=n++;
    // Beside the raft return the greens are drawn by splash-planting.js; the count still runs for later plants.
    if(splashPocket(m.position.x,batch.position.y+m.position.y)){m.removeFromParent();continue}
    if(type==='OctahedronGeometry'){
      if(m.scale.x<m.scale.y*.4)put(spear,paint(hex,.3,.95));
      else put(sprigs[i%VARIANTS],paint(hex,.34,.88+.2*Math.sin(i*2.1)),1.12);
    }else{
      put(core,paint(hex,.4,.5));
      clumps[i%VARIANTS].forEach((geo,t)=>put(geo,paint(hex,[.36,.28,.2][t],[.9,1.12,1.38][t])));
    }
    m.removeFromParent();
  }
}
