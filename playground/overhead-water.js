// Is real falling water landing on Joelbot's head? Reads the park's own drawn
// sheets and droplet throws plus their live flow. No volumes, nothing feeds play.
import * as T from './vendor/three.module.min.js';

const G=9.8,STEP=.28,REACH=.42,CROWN=1.25,CELL=1;
const names=['Wave Pool waterfall sheet','Fountain water','Summit runoff','Splash pad droplets','Mushroom water skirts',
  'Bucket sheet and fill thread','Canopy arch spring','Ticket ridge spill'];
const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);

function gather(cells,x,y,z){
  const k=key(x,z);let list=cells.get(k);
  if(!list)cells.set(k,list=[]);
  list.push(x,y,z);
}
// Points no further apart than STEP over every triangle of a falling sheet.
function sheetPoints(mesh){
  const p=mesh.geometry.attributes.position,index=mesh.geometry.index,cells=new Map();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const n=index?index.count:p.count,at=i=>index?index.getX(i):i;
  for(let i=0;i<n;i+=3){
    a.fromBufferAttribute(p,at(i));b.fromBufferAttribute(p,at(i+1));c.fromBufferAttribute(p,at(i+2));
    const m=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/STEP));
    for(let u=0;u<=m;u++)for(let v=0;v<=m-u;v++){
      const s=u/m,t=v/m,r=1-s-t;
      gather(cells,a.x*r+b.x*s+c.x*t,a.y*r+b.y*s+c.y*t,a.z*r+b.z*s+c.z*t);
    }
  }
  return cells;
}
// The falling half of each overhead droplet's closed-form throw. Ground jets are skipped.
function dropPoints(mesh){
  const {origin,launch,timing}=mesh.geometry.attributes,cells=new Map();
  for(let i=0;i<origin.count;i++){
    if(timing.getW(i)>.5)continue;
    const vy=launch.getY(i),life=timing.getY(i),from=Math.max(0,vy/G);
    for(let j=0;j<=10;j++){
      const t=from+(life-from)*j/10;
      gather(cells,origin.getX(i)+launch.getX(i)*t,origin.getY(i)+vy*t-G/2*t*t,origin.getZ(i)+launch.getZ(i)*t);
    }
  }
  return cells;
}

// Conservative bounds of the same sampled points; avoid constructing large
// sheets when first selecting the coat far away. No contact radius or sample changes.
function pointBounds(mesh,points){
  const g=mesh.geometry,box=new T.Box3();
  if(points===sheetPoints){
    // The Wave Pool waterfall animates its CPU positions. Keep its original
    // first-active snapshot and lookup timing rather than delaying the samples.
    if(g.attributes.position.usage!==T.StaticDrawUsage)return null;
    return box.setFromBufferAttribute(g.attributes.position).expandByScalar(.00001);
  }
  if(points!==dropPoints)return null;
  const {origin,launch,timing}=g.attributes,v=new T.Vector3();
  for(let i=0;i<origin.count;i++){
    if(timing.getW(i)>.5)continue;
    const vy=launch.getY(i),life=timing.getY(i),from=Math.max(0,vy/G);
    // Along the sampled falling half, all coordinate extrema occur at the endpoints.
    for(const t of [from,life])box.expandByPoint(v.set(origin.getX(i)+launch.getX(i)*t,origin.getY(i)+vy*t-G/2*t*t,origin.getZ(i)+launch.getZ(i)*t));
  }
  return box.expandByScalar(.00001);
}

export function overheadWater(scene){
  const sources=[],found=new Set(),inverse=new T.Matrix4(),local=new T.Vector3(),head=new T.Vector3(),v=new T.Vector3();
  let next=-1,last=0;
  const add=(mesh,on,points,least=1)=>sources.push({mesh,on,points,least,cells:null});
  function register(o,d){
    const flowing=m=>m.material.uniforms.flow.value>.5;
    switch(o.name){
      case 'Wave Pool waterfall sheet':add(o,()=>d().pools.wave.waves.on(),sheetPoints);break;
      case 'Fountain water':
        for(const m of o.children)if(m.geometry?.type==='LatheGeometry')
          add(m,()=>!d().evac.offline&&m.visible&&m.scale.y>.5,sheetPoints);
        break;
      case 'Summit runoff':{const m=o.children[0];add(m,()=>o.visible&&m.material.opacity>.35,sheetPoints);break}
      case 'Splash pad droplets':add(o,()=>d().splashPad.powered()&&flowing(o),dropPoints,3);break;
      case 'Mushroom water skirts':add(o,()=>d().splashPad.powered()&&flowing(o),sheetPoints);break;
      // One draw is shared with the thin fill thread; only the tipped sheet falls on the deck.
      case 'Bucket sheet and fill thread':add(o,()=>o.visible&&o.parent.visible&&o.material.uniforms.amount.value>.9,null);break;
      default:add(o,()=>o.visible,sheetPoints);
    }
  }
  function hit(q){
    q.mesh.updateWorldMatrix(true,false);
    const M=q.mesh.matrixWorld;let n=0;
    if(q.points){
      if(q.bounds===undefined)q.bounds=pointBounds(q.mesh,q.points);
      if(q.bounds&&!q.bounds.isEmpty()){
        if(!q.matrix||!q.matrix.equals(M)){
          (q.matrix??=new T.Matrix4()).copy(M);
          (q.worldBounds??=new T.Box3()).copy(q.bounds).applyMatrix4(M).expandByScalar(.00001);
        }
        const {min,max}=q.worldBounds;
        if(head.x+REACH<min.x||head.x-REACH>max.x||head.z+REACH<min.z||head.z-REACH>max.z||head.y+1.6<min.y||head.y-.15>max.y)return false;
      }
    }
    const touches=(x,y,z)=>{
      v.set(x,y,z).applyMatrix4(M);
      return v.y>head.y-.15&&v.y<head.y+1.6&&(v.x-head.x)**2+(v.z-head.z)**2<REACH*REACH;
    };
    if(!q.points){
      const g=q.mesh.geometry,a=g.attributes.position.array,end=Math.min(g.drawRange.count*3,a.length);
      for(let i=0;i<end;i+=3)if(touches(a[i],a[i+1],a[i+2])&&++n>=q.least)return true;
      return false;
    }
    q.cells??=q.points(q.mesh);
    local.copy(head).applyMatrix4(inverse.copy(M).invert());
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
      const list=q.cells.get(key(local.x+i*CELL,local.z+j*CELL));
      if(list)for(let k=0;k<list.length;k+=3)if(touches(list[k],list[k+1],list[k+2])&&++n>=q.least)return true;
    }
    return false;
  }
  return (demo,p,s)=>{
    if(!demo?.greybox||!demo.active)return '';
    last=s.time;
    // Water art streams in; look again only while something is still missing.
    if(found.size<names.length&&(next<0||last>=next||last<next-4)){
      next=last+3;
      scene.traverse(o=>{if(names.includes(o.name)&&!found.has(o.name)){found.add(o.name);register(o,()=>demo)}});
    }
    head.set(p.x,p.y+CROWN,p.z);
    for(const q of sources)if(q.on()&&hit(q))return q.mesh.name||q.mesh.parent.name;
    return '';
  };
}
