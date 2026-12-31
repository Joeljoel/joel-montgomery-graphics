import * as T from './vendor/three.module.min.js';
import {waveBed} from './canopy-lod.js?v=0.1614.0-dev';

// Only the fitted splashdown mesh. Its stone and planting have disjoint
// vertices, with ssKind zero exclusively on the appended planting.
export function splashFollow(mesh){
  const follow={value:false};
  const {attributes:{position,ssKind},index}=mesh.geometry;
  const plants=new Uint8Array(position.count);
  for(let i=0;i<plants.length;i++)if(!ssKind.getX(i))plants[i]=1;
  mesh.geometry.setAttribute('wavePlant',new T.BufferAttribute(plants,1));
  mesh.material=waveBed(mesh.material,follow);
  // A near leaf can fill the frame around the player window. Reuse its
  // plant-only follow gate and grain, with Canopy's fade distances measured
  // along the optical axis. Restore the full bed before the player plane.
  const material=mesh.material,windowHook=material.onBeforeCompile,programKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>programKey+' splash lens';
  material.onBeforeCompile=(shader,renderer)=>{
    windowHook(shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(vCanopySight.z>0. && vCanopySight.z<.90 && gl_FragCoord.w>1./2.1){
        float keep=max(smoothstep(.95,2.1,1./gl_FragCoord.w),smoothstep(.60,.90,vCanopySight.z));
        if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=keep)discard;
      }`);
  };
  const rigid=Symbol.for('joelbot.occlusionRigid');
  if(windowHook[rigid])material.onBeforeCompile[rigid]=true;

  // The open-backed ledges project in front of the physical berm. Bin
  // the actual stone faces by metre across and up the rigid gate frame.
  mesh.updateWorldMatrix(true,false);
  const local=mesh.matrixWorld.clone().invert(),bounds=new T.Box3(),vertices=[];
  for(let i=0;i<plants.length;i++)if(!plants[i]){
    vertices[i]=new T.Vector3().fromBufferAttribute(position,i);
    bounds.expandByPoint(vertices[i]);
  }
  const {min,max}=bounds,cell=Math.floor,columns=cell(max.x)-cell(min.x)+1;
  const bins=new Map(),key=(x,y)=>x+columns*y,box=new T.Box3();
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i);
    if(plants[a])continue;
    const t=new T.Triangle(vertices[a],vertices[index.getX(i+1)],vertices[index.getX(i+2)]);
    box.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c);
    t.lo=box.min.z;t.hi=box.max.z;
    for(let y=cell(box.min.y);y<=box.max.y;y++)
      for(let x=cell(box.min.x);x<=box.max.x;x++){
        const k=key(x,y);
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(t);
      }
  }
  const region=bounds.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(2);
  const start=new T.Vector3(),end=new T.Vector3(),point=new T.Vector3(),near=new T.Vector3();
  const plaza=new T.Ray(start,new T.Vector3(0,0,-1));
  function distance(p,r){
    let best=r*r;
    if(p.z+r<min.z||p.z-r>max.z)return r;
    for(let y=cell(Math.max(min.y,p.y-r));y<=Math.min(max.y,p.y+r);y++)
      for(let x=cell(Math.max(min.x,p.x-r));x<=Math.min(max.x,p.x+r);x++){
        const list=bins.get(key(x,y));
        if(list)for(const t of list){
          if(p.z+r<t.lo||p.z-r>t.hi)continue;
          best=Math.min(best,t.closestPointToPoint(p,near).distanceToSquared(p));
        }
      }
    return best===r*r?r:Math.sqrt(best);
  }

  // Test only the already collision-limited segment. Each midpoint sphere
  // covers its whole interval. Feather near tangencies, tapering to zero
  // at both ends. Normal boom damping handles release.
  function arm(a,e,pad,limit,kick=false){
    if(!limit)return limit;
    const step=.075,feather=1,guard=pad+step/2;
    start.copy(a).applyMatrix4(local);
    end.lerpVectors(a,e,limit).applyMatrix4(local);
    if(!box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(guard+feather).intersectsBox(bounds))return limit;
    // Art has no player collider. Don't trap a pivot already in or behind
    // the sheet, where no clear segment can start on the plaza side.
    if(!kick&&start.z>=min.z){
      const list=bins.get(key(cell(start.x),cell(start.y)));
      if(list)for(const t of list)if(plaza.intersectTriangle(t.a,t.b,t.c,false,near))return limit;
    }
    if(!kick&&distance(start,guard)<guard)return limit;
    const span=start.distanceTo(end);
    let safe=span;
    for(let s=0;s<safe;s+=step){
      const half=Math.min(step,span-s)/2,width=kick?0:Math.min(feather,(s+half)*.2,(span-s)*.32);
      point.lerpVectors(start,end,(s+half)/span);
      const radius=pad+half,dist=distance(point,radius+width);
      if(dist<radius)return limit*(s/span);
      if(width&&dist<radius+width)safe=Math.min(safe,s+(span-s)*T.MathUtils.smoothstep(dist,radius,radius+width));
    }
    return safe<span?limit*(safe/span):limit;
  }
  return {follow,arm,nearby:(a,e)=>box.makeEmpty().expandByPoint(a).expandByPoint(e).intersectsBox(region)};
}
