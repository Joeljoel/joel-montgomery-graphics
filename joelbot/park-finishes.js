import * as T from './vendor/three.module.min.js';

// Fixed reflection cards from the Sunlit Honey material comparison.
// One filtered texture per renderer, never installed as the scene environment.
function reflections(renderer){
  const studio=new T.Scene();
  studio.background=new T.Color(.095,.134,.202);
  function card(x,y,z,w,h,r,g,b){
    const material=new T.MeshBasicMaterial({color:new T.Color(r*.56,g*.56,b*.56),side:T.DoubleSide});
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),material);
    plane.position.set(x,y,z);plane.lookAt(0,0,0);studio.add(plane);
  }
  card(0,6,0,13,11,1.28,1.7,2.1);
  card(0,-5,0,14,14,.48,.34,.24);
  card(4,2,3,1.6,6,3.5,4,4.3);
  card(-5,2,-3,4,3,3.2,2.2,1.4);
  const pm=new T.PMREMGenerator(renderer);
  try{return pm.fromScene(studio,0,.1,40)}
  finally{
    pm.dispose();
    for(const mesh of studio.children){mesh.geometry.dispose();mesh.material.dispose()}
  }
}

// Linear COLOR_0 palette bytes from the two Blender exports. Material pairs
// are [metalness, roughness]. Keep each original draw batch intact.
const wall={
  0xbc3007:[.83,.26],0xff8d25:[.79,.22],0x040d18:[.60,.32],0x3c586f:[.71,.29],
  0x042255:[.015,.42],0x093570:[.015,.38],0x02091a:[.035,.43]
};
function robotFinish(key,name,p,shin){
  if(shin)return [.71,.24];
  if(key===0xff2400||key===0x7d0a00)return [.13,.57];
  if(key===0xff7302)return [.76,.24];
  if(key!==0x010614&&key!==0x101e33)return;
  // The cup is part of the chassis. Use shell-local coordinates to
  // separate it from the chest insert and the hinge from the boot.
  if(/Chassis/.test(name)&&Math.abs(p.x)>.18&&p.y>.106)return [.84,.19];
  if(/Arm|Elbow|Knee|Leg|Wrist/.test(name))return [.80,.21];
  if(key===0x101e33)return /Boot/.test(name)?undefined:[.68,.26];
  if(/Finger|Thumb/.test(name))return [.74,.23];
  if(/Boot/.test(name)&&Math.abs(p.x)>.064&&Math.abs(p.y)<.041&&Math.abs(p.z)<.041)return [.80,.21];
}
function finishShader(shader){
  shader.vertexShader='attribute vec2 parkMR; varying vec2 vParkMR;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vParkMR=parkMR;');
  shader.fragmentShader='varying vec2 vParkMR;\n'+shader.fragmentShader
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vParkMR.x; roughnessFactor=vParkMR.y;');
}

export function parkFinishes(renderer){
  let probe;
  return root=>{
    if(root.name==='Pressure machinery'||root.name==='Operator hardware'){
      for(const {material:m} of root.children){
        if(m.name!=='Alloy'&&m.name!=='Coating')continue;
        m.onBeforeCompile=finishShader;
        m.customProgramCacheKey=()=>'park-mr-1';
        if(m.name==='Alloy'){
          probe??=reflections(renderer);
          m.envMap=probe.texture;m.envMapIntensity=1.16;
        }
      }
      return;
    }
    if(root.name==='HallPlant asset'){
      // The same filtered reflection cards, local to unpainted fittings only.
      root.traverse(o=>{
        if(!o.isMesh||!['BrushedSteel','Copper','Brass'].includes(o.material.name))return;
        probe??=reflections(renderer);
        o.material.envMap=probe.texture;
        o.material.envMapIntensity=1.16;
      });
      return;
    }
    const hero=root.name==='Joelbot asset';
    if(!hero&&root.name!=='Terrace asset')return;
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
      const base=o.material,geo=o.geometry,{color,position}=geo.attributes;
      const name=o.name+' '+o.parent.name;
      const optical=base.name==='Optical shield'||(/Eye/.test(name)&&base.name==='Ice cyan');
      const shin=/Knee/.test(name)&&base.name==='Outsole';
      const panel=/Pool_straight|Market_arc|Reveal|Door_kit|East_line|West_line|East_lamp|West_lamp/.test(name);
      if(hero ? !(optical||shin||base.name==='Enamel') : !(panel&&base.name==='Paint'))return;
      const m=base.clone();
      if(optical)m.roughness=0;
      else{
        if(!color)return;
        const mr=new Float32Array(color.count*2),p=new T.Vector3();
        const frame=o.parent.isGroup&&/shell/.test(o.parent.name)?o.parent:o;
        let changed=false;
        for(let i=0;i<color.count;i++){
          const key=(Math.round(color.getX(i)*255)<<16)|(Math.round(color.getY(i)*255)<<8)|Math.round(color.getZ(i)*255);
          const pair=hero?robotFinish(key,name,p.fromBufferAttribute(position,i).applyMatrix4(frame.matrix),shin):wall[key];
          if(pair)changed=true;
          mr[2*i]=pair?.[0]??base.metalness;
          mr[2*i+1]=pair?.[1]??base.roughness;
        }
        if(!changed){m.dispose();return}
        geo.setAttribute('parkMR',new T.BufferAttribute(mr,2));
        m.customProgramCacheKey=()=>'park-mr-1';
        m.onBeforeCompile=finishShader;
      }
      probe??=reflections(renderer);
      m.envMap=probe.texture;m.envMapIntensity=.54;
      o.material=m;
    });
  };
}
