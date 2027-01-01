// Warm outline and faint glow for the one item the player should use next.
// One shell and one sprite follow the target's own model, so its pose and
// visibility are inherited. Each shell geometry is built once from that model.
import * as T from './vendor/three.module.min.js';

const WIDTH=.034;

// Merge a model part in its own space, weld it, then push it out along the
// averaged normals. Welding keeps hard edges closed instead of splitting them.
function shellOf(part){
  part.updateWorldMatrix(true,true);
  const inverse=part.matrixWorld.clone().invert(),local=new T.Matrix4(),normalMatrix=new T.Matrix3();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
  const seen=new Map(),points=[],normals=[],index=[];
  part.traverse(m=>{
    if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||m.userData.targetShell)return;
    const {position,normal}=m.geometry.attributes,order=m.geometry.index;
    if(!position||!normal)return;
    local.multiplyMatrices(inverse,m.matrixWorld);normalMatrix.getNormalMatrix(local);
    const ids=[];
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i).applyMatrix4(local);
      n.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();
      const key=Math.round(a.x*2000)+','+Math.round(a.y*2000)+','+Math.round(a.z*2000);
      let id=seen.get(key);
      if(id===undefined){id=points.length;seen.set(key,id);points.push(a.clone());normals.push(new T.Vector3())}
      normals[id].add(n);ids.push(id);
    }
    const count=order?order.count:position.count;
    for(let i=0;i+2<count;i+=3){
      const [p,q,r]=[0,1,2].map(j=>ids[order?order.getX(i+j):i+j]);
      if(p!==q&&q!==r&&r!==p)index.push(p,q,r);
    }
  });
  if(!index.length)return null;
  const out=new Float32Array(points.length*3);
  points.forEach((p,i)=>{
    if(normals[i].lengthSq()>1e-8)p.addScaledVector(normals[i].normalize(),WIDTH);
    p.toArray(out,i*3);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(out,3));geo.setIndex(index);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

function softDisc(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.42)');
  g.addColorStop(.75,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);
  return new T.CanvasTexture(c);
}

export function targetOutline(){
  const shell=new T.Mesh(new T.BufferGeometry(),
    new T.MeshBasicMaterial({color:0xffc04a,side:T.BackSide}));
  shell.name='Target outline';shell.userData.targetShell=true;
  shell.castShadow=shell.receiveShadow=false;
  const glow=new T.Sprite(new T.SpriteMaterial({map:softDisc(),color:0xffb03c,transparent:true,
    opacity:.3,depthWrite:false,blending:T.AdditiveBlending}));
  glow.name='Target glow';shell.add(glow);
  const cache=new WeakMap();
  let current=null;
  // Pass the model part to mark, or null for none.
  return (part,time=0)=>{
    if(part!==current){
      current=part||null;shell.removeFromParent();
      if(current){
        if(!cache.has(current))cache.set(current,shellOf(current));
        const geo=cache.get(current);
        if(geo){
          shell.geometry=geo;geo.boundingBox.getCenter(glow.position);
          glow.scale.setScalar(Math.min(2.6,geo.boundingSphere.radius*2.9));
          current.add(shell);
        }
      }
    }
    if(current)glow.material.opacity=.3+.06*Math.sin(2.2*time);
  };
}
