import * as T from './vendor/three.module.min.js';
// A vertical-ray acceleration structure for static, translation-only triangle meshes.
// Index only cells requested by the planting planner. Any unexpected geometry falls
// back to the original Three.js Raycaster rather than guessing a surface height.
const C=2,key=(x,z)=>x*65536+z,cell=(a,b)=>key(Math.floor(a/C),Math.floor(b/C));
export async function groundIndex(rocks,requests,origin,check,yieldSlice){
  const meshes=[];let started=performance.now();
  for(const o of rocks){
    const g=o.geometry,p=g?.attributes.position,ix=g?.index,m=o.material,e=o.matrixWorld.elements;
    if(!o.isMesh||!p||p.isInterleavedBufferAttribute||!ix||ix.count%3||Array.isArray(m)||!m||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.morphAttributes.position?.length||o.isSkinnedMesh)return null;
    for(let i=0;i<16;i++)if(i!==12&&i!==13&&i!==14&&e[i] !== (i%5===0?1:0))return null;
    const tx=e[12],ty=e[13],tz=e[14],cells=new Map();
    for(const [,x,z] of requests){const key=cell(origin+x-tx,z-tz);if(!cells.has(key))cells.set(key,[])}
    for(let i=0;i<ix.count;i+=3){
      if((i%768)===0&&performance.now()-started>=4){await yieldSlice();if(!check())return null;started=performance.now()}
      const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),x0=Math.floor(Math.min(p.getX(a),p.getX(b),p.getX(c))/C),x1=Math.floor(Math.max(p.getX(a),p.getX(b),p.getX(c))/C),z0=Math.floor(Math.min(p.getZ(a),p.getZ(b),p.getZ(c))/C),z1=Math.floor(Math.max(p.getZ(a),p.getZ(b),p.getZ(c))/C);
      if(z0<-32768||z1>32767||(x1-x0+1)*(z1-z0+1)>256)return null;
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)cells.get(key(x,z))?.push(i);
    }
    meshes.push({o,g,p,ix,m,tx,ty,tz,cells,pv:p.version,iv:ix.version});
  }
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
  const intersect=(x,z,y=40,far=24)=>{
    let best=Infinity,bestY=null;
    for(const q of meshes){
      const {o,g,p,ix,m,tx,ty,tz,cells,pv,iv}=q,e=o.matrixWorld.elements;
      if(o.geometry!==g||g.attributes.position!==p||g.index!==ix||p.version!==pv||ix.version!==iv||o.material!==m||e[12]!==tx||e[13]!==ty||e[14]!==tz)return undefined;
      for(let i=0;i<16;i++)if(i!==12&&i!==13&&i!==14&&e[i] !== (i%5===0?1:0))return undefined;
      const lx=origin+x-tx,lz=z-tz;ray.origin.set(lx,y-ty,lz);
      for(const i of cells.get(cell(lx,lz))??[]){
        a.fromBufferAttribute(p,ix.getX(i));b.fromBufferAttribute(p,ix.getX(i+1));c.fromBufferAttribute(p,ix.getX(i+2));
        const point=m.side===T.BackSide?ray.intersectTriangle(c,b,a,true,hit):ray.intersectTriangle(a,b,c,m.side===T.FrontSide,hit);
        if(!point)continue;
        const wy=point.y+ty,wx=point.x+tx,wz=point.z+tz,dx=wx-(origin+x),dy=wy-y,dz=wz-z,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
        if(dist<=far&&dist<best){best=dist;bestY=wy}
      }
    }
    return bestY;
  };
  return intersect;
}
