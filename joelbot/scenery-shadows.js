import {stationaryRoot} from './stationary-root.js?v=0.1061.0-dev';
import * as T from './vendor/three.module.min.js';

// Only large, solid silhouettes: no extra shadow lights, material passes in
// the main camera, transparent sprites, per-leaf draws, or water changes.
// Depth follows the existing 1536 near map / optional cached wide map.
const CELL=24;
const lite=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});
const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
// These meshes do not write colour or depth in a normal camera pass.
// Keep their shared proxy material off the main render list entirely;
// Three projects the main render list before its shadow-map pass.
// Enable the material only during the exact original shadow submission,
// including both live and optional fixed-sun maps. Keep all existing
// drawRange hooks and actual shadow geometry untouched.
const depthRenderers=new WeakSet();
export const isSceneryDepth=o=>o.material===lite;
export function gateSceneryDepth(renderer){
  if(depthRenderers.has(renderer.shadowMap))return;
  depthRenderers.add(renderer.shadowMap);
  const render=renderer.shadowMap.render;
  lite.visible=false;
  renderer.shadowMap.render=function(...args){
    const prior=lite.visible;lite.visible=true;
    try{return render.apply(this,args)}finally{lite.visible=prior}
  };
}
const cube=new T.BoxGeometry(1,1,1),crown=new T.IcosahedronGeometry(1,0);
const truncations=new Map();
const point=new T.Vector3(),centre=new T.Vector3(),pose=new T.Object3D(),up=new T.Vector3(0,1,0);
const q=new T.Quaternion(),away=new T.Vector3(),matrix=new T.Matrix4();
function tube(top,bottom,n){
  const id=top+':'+bottom+':'+n;
  if(!truncations.has(id))truncations.set(id,new T.CylinderGeometry(top,bottom,1,n,1,false));
  return truncations.get(id);
}

export function sceneryShadows(parent){
  const cells=new Map();
  function push(verts,x,z,family){
    const key=Math.floor(x/CELL)+','+Math.floor(z/CELL);
    if(!cells.has(key))cells.set(key,{v:[],families:new Set()});
    const row=cells.get(key);row.v.push(...verts);row.families.add(family);
  }
  function shape(g,m,family){
    const p=g.attributes.position,id=g.index,vertices=[];
    const n=id?.count??p.count;
    for(let i=0;i<n;i++){
      point.fromBufferAttribute(p,id?id.getX(i):i).applyMatrix4(m);
      vertices.push(point.x,point.y,point.z);
    }
    centre.setFromMatrixPosition(m);
    push(vertices,centre.x,centre.z,family);
  }
  function place(g,x,y,z,w,h,d,family,yaw=0,tilt=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    pose.rotation.set(tilt,yaw,0,'YXZ');pose.updateMatrix();
    shape(g,pose.matrix,family);
  }
  function slab(corners,top,family){
    const pts=corners.map(([x,z])=>new T.Vector2(x,z));
    const xyz=[];
    for(const face of T.ShapeUtils.triangulateShape(pts,[]))for(const i of face){
      xyz.push(pts[i].x,typeof top==='number'?top:top[i],pts[i].y);
    }
    if(!xyz.length)return;
    let x=0,z=0;
    for(const v of pts){x+=v.x;z+=v.y}
    push(xyz,x/pts.length,z/pts.length,family);
  }
  function rod(a,b,r,family,n=5){
    const h=away.fromArray(b).sub(point.fromArray(a)).length();
    if(h<.01)return;
    q.setFromUnitVectors(up,away.multiplyScalar(1/h));
    centre.fromArray(a).lerp(point.fromArray(b),.5);
    pose.scale.set(r,h,r);
    matrix.compose(centre,q,pose.scale);
    shape(tube(1,1,n),matrix,family);
  }
  const api={
    slab,rod,
    box(x,y,z,w,h,d,f,yaw=0,tilt=0){place(cube,x,y,z,w,h,d,f,yaw,tilt)},
    round(x,y,z,rt,rb,h,f,n=10){place(tube(rt,rb,n),x,y,z,1,h,1,f)},
    lobe(x,y,z,w,h,d,f,yaw=0){place(crown,x,y,z,w,h,d,f,yaw)},
    umbrella(x,y,z,r,rise,f){place(tube(.055,1,12),x,y+rise/2,z,r,rise,r,f)},
    mesh(geo,m,f){shape(geo,m,f)},
    build(){
      const root=new T.Group();root.name='Static scenery depth';parent.add(root);
      for(const [key,{v,families}] of cells){
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
        geo.computeBoundingSphere();
        // Position-only depth proxies: compact exact Float32 words, keeping
        // original triangle order and the sphere computed on expanded data.
        const source=geo.attributes.position.array,n=source.length/3;
        if(n<=65536){
          const raw=new Uint32Array(source.buffer,source.byteOffset,source.length);
          const packed=new Uint32Array(source.length),index=new Uint16Array(n),seen=new Map();
          let count=0;
          for(let i=0;i<n;i++){
            const j=i*3,key=raw[j]+','+raw[j+1]+','+raw[j+2];
            let k=seen.get(key);
            if(k===undefined){k=count++;seen.set(key,k);packed[k*3]=raw[j];packed[k*3+1]=raw[j+1];packed[k*3+2]=raw[j+2]}
            index[i]=k;
          }
          if(count*12+index.byteLength<source.byteLength){
            geo.setAttribute('position',new T.BufferAttribute(new Float32Array(packed.slice(0,count*3).buffer),3));
            geo.setIndex(new T.BufferAttribute(index,1));
          }
        }
        geo.setDrawRange(0,-1);
        const m=new T.Mesh(geo,lite);
        m.name='Sun silhouettes '+key;
        m.userData.casterFamilies=[...families].sort();
        m.userData.shadowTriangles=v.length/9;
        // Three's shadow hook is separate from the normal renderer. Leave
        // drawRange outside the drawable range except while submitting depth; no normal draw.
        m.onBeforeShadow=()=>geo.setDrawRange(0,v.length/3);
        m.onAfterShadow=()=>geo.setDrawRange(0,-1);
        m.castShadow=true;m.customDepthMaterial=depth;
        m.matrixAutoUpdate=false;root.add(m);
      }
      cells.clear();
      return stationaryRoot(root);
    }
  };
  return api;
}
