import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1731.0-dev';

// Leaves for the planted ledges beside the lift terrace (the plazaBluffs run with the 'lift' profile).
// Every seeded green lump becomes a tuft of three arched, folded leaves, every gem-shaped blade or strand bead a
// single leaf, and every ring of five petal beads a five-petalled flower. Places, sizes and turns are the seeded
// ones, and nothing stands higher or further into the plaza than the lump it replaces. It joins the same bake,
// so it adds no draw, texture or shadow caster. Each replacement has fewer triangles than its original.
const LEANS=[-.6,.35,.7,-.25,.05,-.45],LEAF_TRIS=6;
const TUFT=136,BLADES=60,PETALS=75,EYES=15;
// Along a half leaf: distance from the foot, share of the half width. Foot, two margin points, tip, rib.
const ROW=[[0,0],[.34,1],[.72,.66],[1,0],[.5,0]],FACES=[4,0,1,4,1,2,4,2,3];
const empty=()=>({P:[],N:[],I:[]});

function geometry({P,N,I}){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setIndex(I);
  return g;
}
// One leaf as two halves creased at the rib, each half in its own tone. Local +Z faces the plaza.
// shape: typical part scale. These ledges are pressed almost flat, which would also turn every normal straight
// outwards, so the normals are divided by that squash in advance and the fold still catches the light.
function leaf(left,right,root,tip,half,bow,fold,sweep,shape){
  const run=tip.clone().sub(root),long=run.length();run.divideScalar(long);
  const face=new T.Vector3(0,0,1);face.addScaledVector(run,-run.z).normalize();
  const side=new T.Vector3().crossVectors(run,face),q=new T.Vector3(),n=new T.Vector3();
  for(const [out,s] of [[left,-1],[right,1]]){
    const first=out.P.length/3,points=[];
    for(const [t,w] of ROW){
      const arch=4*t*(1-t);
      q.copy(root).addScaledVector(run,long*t).addScaledVector(side,s*w*half+sweep*arch)
        .addScaledVector(face,bow*arch+(w?fold:0));
      n.copy(face).addScaledVector(side,-s*.45).addScaledVector(run,.9*(t-.5)).normalize().multiply(shape).normalize();
      points.push(q.clone());out.P.push(q.x,q.y,q.z);out.N.push(n.x,n.y,n.z);
    }
    for(let i=0;i<FACES.length;i+=3){
      const [a,b,c]=[FACES[i],FACES[i+1],FACES[i+2]],A=points[a],B=points[b],C=points[c];
      const turn=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);
      out.I.push(first+a,first+(turn>0?b:c),first+(turn>0?c:b));
    }
  }
}
// Three leaves from one foot, inside the old lump's own height and depth (.85). Tones: shade, middle, sunlit.
function tuft(seed){
  const tones=[empty(),empty(),empty()],shape=new T.Vector3(1,.58,.24);
  for(const j of [-1,1,0]){
    const a=LEANS[seed]+.92*j+.1*Math.sin(seed*4.1+j*2.7);
    leaf(tones[j?0:1],tones[j?1:2],new T.Vector3(.1*j,-.45,-.25),
      new T.Vector3(.95*Math.sin(a),-.12+.94*Math.cos(a),.35-.12*Math.abs(j)),
      j?.3:.32,.3,.08,.06*Math.sin(a),shape);
  }
  return tones.map(geometry);
}
// A single leaf lying wholly inside the old octahedron, so no turn of the part can carry it outside.
function single(down,shape){
  const halves=[empty(),empty()],y=down?1:-1;
  leaf(...halves,new T.Vector3(0,y,0),new T.Vector3(0,-y,0),.54,.06,.08,0,shape);
  return halves.map(geometry);
}
function flower(seed){
  const halves=[empty(),empty()],shape=new T.Vector3(1,.74,.6);
  for(let k=0;k<5;k++){
    const a=k*Math.PI*.4+seed*.9,c=Math.cos(a),s=Math.sin(a);
    leaf(...halves,new T.Vector3(.03*c,.03*s,-.07),new T.Vector3(.225*c,.225*s,.02),.078,.01,.012,0,shape);
  }
  return halves.map(geometry);
}

// Call after the seeded run is placed and before it is baked.
// Returns the change in baked corners (negative), or 0 when the run is not the one this was drawn for.
export function liftFoliage(batch,greens){
  const known=new Set([...greens,0x277447]),jobs=[],count={tuft:0,blade:0,bead:0,petal:0,eye:0};
  for(const m of batch.children){
    const hex=m.material?.color?.getHex(),type=m.geometry?.type;
    const kind=hex===0xff5742||hex===0xffb315?'petal':hex===0xffec7b?'eye':!known.has(hex)?null:
      type==='IcosahedronGeometry'?'tuft':type==='OctahedronGeometry'?(m.scale.x<m.scale.y*.4?'blade':'bead'):null;
    if(kind){count[kind]++;jobs.push([m,hex,kind])}
  }
  // A revised planting keeps its own art.
  if(count.tuft!==TUFT||count.blade!==BLADES||count.petal!==PETALS||count.eye!==EYES)return 0;

  const tufts=LEANS.map((_,i)=>tuft(i)),blooms=[0,1,2].map(flower);
  const blade=single(false,new T.Vector3(.25,1,.07)),bead=single(true,new T.Vector3(1,1.07,.21));
  const olive=new T.Color(0x3f6b2c),c=new T.Color();
  const tone=(hex,mix,gain)=>c.setHex(hex).lerp(olive,mix).multiplyScalar(gain).getHex();
  const corners=g=>g.index?.count??g.attributes.position.count;
  let delta=0,n=0,f=0,petal=0;
  for(const [m,hex,kind] of jobs){
    const put=(geo,color)=>{
      const q=part(batch,geo,color);
      q.position.copy(m.position);q.rotation.copy(m.rotation);q.scale.copy(m.scale);
      delta+=corners(geo);return q;
    };
    if(kind==='eye'){
      // Each centre bead follows its own five petals and stays as the eye of the flower.
      blooms[f++%3].forEach((geo,i)=>put(geo,c.setHex(petal).multiplyScalar(i?1:.78).getHex()).scale.set(1,.74,.6));
      continue;
    }
    delta-=corners(m.geometry);m.removeFromParent();
    if(kind==='petal'){petal=hex;continue}
    if(kind==='tuft')tufts[n++%LEANS.length].forEach((geo,i)=>put(geo,tone(hex,[.36,.26,.16][i],[.6,.9,1.16][i])));
    else (kind==='blade'?blade:bead).forEach((geo,i)=>put(geo,tone(hex,.24,i?1.06:.74)));
  }
  batch.userData.liftFoliage={...count,triangles:delta/3,leafTriangles:LEAF_TRIS};
  return delta;
}
