import * as T from './vendor/three.module.min.js';
import {sunDirection} from './lighting.js';
import {sceneryShadows} from './scenery-shadows.js?v=0.1613.0-dev';

import * as lod from './frontage-lod.js?v=0.1613.0-dev';

// Bake once per settled surface, before spatial partition. Keep shared
// vertices identical even where a triangle spans multiple terrain cells.
// Each compact surface has its own bounds and shadow-only draw range.
function frontage(owner,mesh,table){
  const {position,ssKind}=mesh.geometry.attributes;
  const {vertices,indices,lod:ids}=table;
  const count=mesh.geometry.index?.count;
  if(table===lod.Flume){
    // Plants are appended to the same mesh. Only the stone prefix participates.
    if(!count||count<indices||!ssKind?.getX(vertices-1)||ssKind.getX(vertices))return;
  }else if(position.count!==vertices||count!==indices)return;
  owner.updateWorldMatrix(true,false);
  mesh.updateWorldMatrix(true,false);
  const matrix=owner.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const shade=sceneryShadows(owner);
  const proxy=new T.BufferGeometry().setAttribute('position',position).setIndex(ids);
  shade.mesh(proxy,matrix,'Splash sandstone');
  return shade.build();
}

export function plazaStoneShadows(owner,mesh){
  const table=mesh.name==='Hub flume · fitted ledges'?lod.Flume:
    mesh.name==='SplashHeadlands'?lod.SplashHeadlands:
    mesh.name==='PalmSplashdown'?lod.PalmSplashdown:null;
  if(table)return frontage(owner,mesh,table);
}

// Park-local footprints on the route past the return, Canyon Passage and
// the entrance. Use the existing sun's ground projection at y=8.
const rockFootprints=[[-112,-80,42,74],[-80,-32,49,81],[-26,20,56,91]];
const rockBase=7,rockCeiling=31,rockCell=24,rockBudget=1100;

function trimHeight(polygon,height,upper){
  const kept=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    const inside=upper?a.y<=height:a.y>=height;
    const next=upper?b.y<=height:b.y>=height;
    if(inside)kept.push(a);
    if(inside!==next)kept.push(a.clone().lerp(b,(height-a.y)/(b.y-a.y)));
  }
  return kept;
}

export function rockShadows(owner,park,meshes,family,socket){
  const shade=sceneryShadows(owner),cells=new Map();
  // Catch the back of the Canyon sand fan and the west meadow. Expand the
  // existing continuous cells once, keeping the socket and cell budget.
  const baked=park.parent?.children.some(o=>o.isDirectionalLight&&o.userData.parkSun);
  const rock=(m,n)=>m?.constructor===T.Mesh&&m.parent===owner&&m.visible&&
    m.geometry.index?.count===n&&m.material.name==='Navajo Sand'&&m.material.visible&&
    !m.material.transparent&&m.material.opacity===1&&!m.material.alphaTest&&!m.material.alphaMap;
  const canyon=baked&&family==='Monument lower cliffs'&&rock(meshes[0],83196)&&rock(meshes[1],40584);
  const saddle=baked&&family==='High Desert lower rock'&&rock(meshes[1],15924);
  if(canyon){
    const west=owner.getObjectByName('West skyline');
    if(rock(west,6084))
      meshes=[...meshes,west];
  }
  const extra=new Map();
  let westBank=false,backWall=false,skyline=false;
  park.updateWorldMatrix(true,false);
  owner.updateWorldMatrix(true,false);
  const parkFromWorld=park.matrixWorld.clone().invert();
  const sun=sunDirection.clone().transformDirection(parkFromWorld);
  const groundX=-sun.x/sun.y,groundZ=-sun.z/sun.y;
  const ownerFromPark=owner.matrixWorld.clone().invert().multiply(park.matrixWorld);
  const triangle=Array.from({length:3},()=>new T.Vector3());
  function face(a,b,c){
    const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;
    
    const x0=Math.min(a.x+groundX*(a.y-8),b.x+groundX*(b.y-8),c.x+groundX*(c.y-8)),
      x1=Math.max(a.x+groundX*(a.y-8),b.x+groundX*(b.y-8),c.x+groundX*(c.y-8)),
      z0=Math.min(a.z+groundZ*(a.y-8),b.z+groundZ*(b.y-8),c.z+groundZ*(c.y-8)),
      z1=Math.max(a.z+groundZ*(a.y-8),b.z+groundZ*(b.y-8),c.z+groundZ*(c.y-8));
    const original=!skyline&&rockFootprints.some(([l,r,n,s])=>x1>=l-2&&x0<=r+2&&z1>=n-2&&z0<=s+2);
    if(!original&&!(westBank&&x1>=-166&&x0<=-110&&z1>=18&&z0<=55)&&
       !(backWall&&x1>=-112&&x0<=-32&&z1>=72&&z0<=103))return;
    const by=b.y-a.y,cy=c.y-a.y;
    const area=Math.abs((b.x-a.x+groundX*by)*(c.z-a.z+groundZ*cy)-
      (c.x-a.x+groundX*cy)*(b.z-a.z+groundZ*by));
    if(area<1e-8)return;
    const i=Math.floor(x/rockCell),j=Math.floor(z/rockCell),key=i+','+j;
    const target=original?cells:extra;
    if(!target.has(key))target.set(key,{x:(i+.5)*rockCell,z:(j+.5)*rockCell,faces:[]});
    target.get(key).faces.push({area,xyz:[a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z]});
  }
  for(const mesh of meshes){
    skyline=canyon&&mesh.name==='West skyline';
    westBank=canyon&&mesh.name==='Splash watershed';
    backWall=canyon&&(mesh.name==='Canyon return'||mesh.name==='West skyline')||
      saddle&&mesh.name==='WestSaddle';
    const g=mesh.geometry,p=g.attributes.position,index=g.index;
    mesh.updateWorldMatrix(true,false);
    const matrix=parkFromWorld.clone().multiply(mesh.matrixWorld);
    const {start,count}=g.drawRange,end=Math.min(start+count,index?.count??p.count);
    for(let i=start;i+2<end;i+=3){
      for(let j=0;j<3;j++)triangle[j].fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(matrix);
      const [a,b,c]=triangle;
      const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y);
      if(low>rockCeiling||high<rockBase)continue;
      let poly=triangle;
      if(high>rockCeiling)poly=trimHeight(poly,rockCeiling,true);
      if(low<rockBase)poly=trimHeight(poly,rockBase,false);
      for(let j=1;j<poly.length-1;j++)face(poly[0],poly[j],poly[j+1]);
    }
  }
  if(!cells.size)return;
  // Cluster vertices globally, independently of depth-cell ownership. This
  // simplifies a continuous surface rather than removing individual faces,
  // so shared edges remain connected and don't cast detached triangle specks.
  // Coarsen the grid as one unit if any cell needs a tighter triangle budget.
  function cluster(step,source=cells){
    const result=new Map();
    for(const [key,{x,z,faces}] of source){
      const seen=new Set(),triangles=[];
      for(const {xyz:v} of faces){
        const corners=[];
        for(let i=0;i<9;i+=3)corners.push([Math.round(v[i]/step),Math.round(v[i+1]/step),Math.round(v[i+2]/step)]);
        const ids=corners.map(q=>q.join(','));
        if(new Set(ids).size!==3)continue;
        const [a,b,c]=corners,ab=b.map((n,i)=>n-a[i]),ac=c.map((n,i)=>n-a[i]);
        if(ab[1]*ac[2]===ab[2]*ac[1]&&ab[2]*ac[0]===ab[0]*ac[2]&&ab[0]*ac[1]===ab[1]*ac[0])continue;
        const id=ids.sort().join(';');if(seen.has(id))continue;seen.add(id);
        triangles.push(corners.flat().map(n=>n*step));
      }
      if(triangles.length)result.set(key,{x,z,triangles});
    }
    return result;
  }
  let packed;
  for(const step of [.5,.7,.9,1.15,1.5,2,2.6,3.4,4.5]){
    packed=cluster(step);
    if([...packed.values()].every(c=>c.triangles.length<=rockBudget))break;
  }
  // The original cells, socket and terrain receivers keep their own LOD.
  // These additional upstream faces are all well east of the mine pocket.
  if(family==='Monument lower cliffs'){
    frontage(owner,meshes[0],lod.Watershed);
    frontage(owner,meshes[3],lod.Junction);
  }else if(family==='High Desert lower rock')frontage(owner,meshes[0],lod.HighMesa);
  else if(family==='Divide lower rock')frontage(owner,meshes[0],lod.Layered_rock);
  // Keep every previous triangle. Simplify only the extension and fit
  // it into the remaining capacity of each existing depth draw.
  if(extra.size){
    const extension=cluster(canyon?2:1.5,extra);
    const fits=[...extension].every(([k,row])=>row.triangles.length+(packed.get(k)?.triangles.length??0)<=rockBudget);
    if(fits)for(const [k,row] of extension){
      if(packed.has(k))packed.get(k).triangles.push(...row.triangles);
      else packed.set(k,row);
    }
  }
  const anchor=new T.Vector3(),point=new T.Vector3(),matrix=new T.Matrix4();
  for(const {x,z,triangles} of packed.values()){
    anchor.set(x,0,z).applyMatrix4(ownerFromPark);
    const xyz=[];
    for(const vertices of triangles){
      for(let i=0;i<9;i+=3){
        point.fromArray(vertices,i).applyMatrix4(ownerFromPark).sub(anchor);
        xyz.push(point.x,point.y,point.z);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    shade.mesh(geometry,matrix.makeTranslation(anchor.x,anchor.y,anchor.z),family);
  }
  const root=shade.build();
  if(socket&&root.children.length){
    // Keep the full socket pocket clear in depth at every gate state.
    // The visible material retains its original camera-dependent opening.
    const depth=root.children[0].customDepthMaterial.clone();
    depth.customProgramCacheKey=()=> 'monument-socket-depth';
    depth.onBeforeCompile=shader=>{
      shader.uniforms.westSocket=socket;
      shader.vertexShader='varying vec3 rockWorld;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\nrockWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 rockWorld; uniform vec4 westSocket;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        vec3 drift=rockWorld-westSocket.xyz;
        if(drift.x < -4.0 && drift.x > -20.0 && abs(drift.z)<4.3 &&
           drift.y > -2.8 && drift.y < 6.5) discard;`);
    };
    for(const cell of root.children)cell.customDepthMaterial=depth;
  }
  return root;
}

function* reedwaterCrownShadowSteps(root){
  const shade=sceneryShadows(root),inverse=new T.Matrix4(),matrix=new T.Matrix4();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),center=new T.Vector3();
  root.updateWorldMatrix(true,true);
  inverse.copy(root.matrixWorld).invert();
  let lobes=0;
  for(const [name,limit] of [['Canopy_east',12],['Canopy_west',12],['Canopy_feed_fig',8],['Canopy_feed_rim',6]]){
    const mesh=root.getObjectByName(name);
    if(!mesh?.isMesh||mesh.castShadow)continue;
    const {index,attributes:{position:p}}=mesh.geometry,patches=new Map();
    matrix.multiplyMatrices(inverse,mesh.matrixWorld);
    const vertex=(v,i)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(matrix);
    for(let i=0,n=index?.count??p.count;i+2<n;i+=3){
      if(i&&i%1536===0)yield;
      vertex(a,i);vertex(b,i+1);vertex(c,i+2);
      const area=Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z))*.5;
      if(area<.001)continue;
      center.copy(a).add(b).add(c).multiplyScalar(1/3);
      const key=Math.floor(center.x/7)+','+Math.floor(center.z/7);
      if(!patches.has(key))patches.set(key,{area:0,sum:new T.Vector3(),bounds:new T.Box3()});
      const patch=patches.get(key);
      patch.area+=area;patch.sum.addScaledVector(center,area);patch.bounds.expandByPoint(center);
    }
    const dense=[...patches.values()].filter(p=>p.area>=1.4).sort((a,b)=>b.area-a.area);
    for(const {area,sum,bounds} of dense.slice(0,limit)){
      bounds.getSize(a);
      if(a.x<1.4||a.z<1.4)continue;
      center.copy(sum).divideScalar(area);
      shade.lobe(center.x,center.y,center.z,Math.min(2.8,a.x*.42),
        T.MathUtils.clamp(a.y*.32,.45,1.25),Math.min(2.8,a.z*.42),'Reedwater tree crowns',.4);
      lobes++;
    }
  }
  if(lobes)return shade.build();
}

// Keep the synchronous path for deterministic source comparisons. The
// Reedwater installer yields between complete chunks before atomic commit.
export function reedwaterCrownShadows(root){
  const steps=reedwaterCrownShadowSteps(root);let next;do{next=steps.next()}while(!next.done);return next.value;
}
export async function reedwaterCrownShadowsSliced(root,slice){
  const steps=reedwaterCrownShadowSteps(root);let next;do{next=steps.next();if(!next.done&&slice.needed())await slice("crown shadow scan")}while(!next.done);return next.value;
}
