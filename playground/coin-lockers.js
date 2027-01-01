// Rounded poolside coolers. The rescue rings frame the coin latches on both sides.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

function lockerGeometry(lid){
  const parts=[],teal=0x008caa,navy=0x103e64,foam=0xfff8df,orange=0xff5627,gold=0xffbc12;
  function paint(g,c,x,y,z,metal=0,rough=.48){
    if(g.index)g=g.toNonIndexed();
    const color=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    const mr=new Uint8Array(g.attributes.position.count*2);
    for(let i=0;i<mr.length;i+=2){mr[i]=Math.round(metal*255);mr[i+1]=Math.round(rough*255)}
    g.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));
    parts.push(g.translate(x,y,z));
  }
  function box(w,h,d,r,c,x,y,z=0,metal=0,rough=.48){
    paint(r>=.06?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,metal,rough);
  }
  if(lid){
    box(1.34,.21,.96,.085,orange,0,0,0,0,.38);
    // Soft-overmoulded carry grip on two seated metal collars.
    for(const side of [-1,1]){
      box(.19,.045,.21,.02,navy,side*.28,.12,0,0,.7);
      paint(new RoundedBoxGeometry(.115,.19,.15,1,.035),0x738da5,side*.28,.19,0,.48,.34);
    }
    paint(new RoundedBoxGeometry(.67,.12,.16,1,.055),foam,0,.29,0,0,.42);
    paint(new RoundedBoxGeometry(.44,.085,.166,1,.037),0x335a73,0,.29,0,0,.62);
  }else{
    box(1.19,.16,.83,.06,navy,0,.085,0,0,.72);
    box(1.23,.81,.86,.11,teal,0,.5,0,0,.43);
    box(1.27,.12,.9,.045,foam,0,.81,0,0,.58);
    for(const side of [-1,1]){
      box(.11,.25,.38,.04,navy,.62*side,.59,0,0,.7);
      box(.12,.09,.33,.03,foam,.64*side,.62,0,.1,.4);
      for(let i=0;i<8;i++)
        paint(new T.TorusGeometry(.275,.066,6,4,Math.PI/4).rotateZ(i*Math.PI/4-Math.PI/8),
          i%2?foam:orange,0,.48,.441*side,0,.55);
      paint(new T.CylinderGeometry(.196,.196,.085,24).rotateX(Math.PI/2),gold,0,.48,.455*side,.38,.32);
      box(.065,.246,.04,.018,foam,0,.48,.501*side,.08,.42);
    }
  }
  return mergeGeometries(parts);
}

export function poolLockers(scene,park){
  if(!park?.lockers)return;
  const material=new T.MeshStandardMaterial({name:'Pool locker | polycarbonate, rubber and brass',vertexColors:true,roughness:.57});
  material.onBeforeCompile=finishShader;material.customProgramCacheKey=()=>'park-mr-1';
  const pose=new T.Object3D();
  function batch(lid){
    const mesh=new T.InstancedMesh(lockerGeometry(lid),material,park.lockers.length);
    // Breakable containers remain dynamic casters in both lighting modes.
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  const body=batch(false),cap=batch(true);
  function place(mesh,c,y,size,tilt,offset=0){
    pose.position.set(c.x+offset*Math.cos(c.yaw),c.y+y,c.z-offset*Math.sin(c.yaw));
    pose.rotation.set(tilt,c.yaw,-tilt*.45,'YXZ');
    pose.scale.setScalar(size);pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++,pose.matrix);
  }
  const batches=[body,cap],spray=[0x0acbd8,0xff622c,0xfff8df];
  return (player,dot)=>{
    body.count=cap.count=0;
    if(park.active)for(const c of park.lockers){
      if((player.x-c.x)**2+(player.z-c.z)**2>55**2)continue;
      if(!c.broken){
        place(body,c,0,1,0);place(cap,c,.98,1,0);
      }else if(c.pop?.age<.46){
        const t=c.pop.age/.46;
        if(t<.4)place(body,c,0,1-t*2.5,0);
        place(cap,c,.98+4.8*t*(1-t),Math.min(1,2-2*t),5*t,t*1.25);
        for(let i=0;i<16;i++){
          const a=2.4*i,r=.35+t*(.8+i%4*.22);
          dot(c.x+r*Math.cos(a),c.y+.52+t*(1-t)*(2+i%5)-.44*t,c.z+r*Math.sin(a),
            (.08+i%3*.034)*(1-t),spray[i%3]);
        }
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
