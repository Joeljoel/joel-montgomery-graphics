import * as T from './vendor/three.module.min.js';
import {lightingTrialOptions,preserveTrialColor} from './lighting-trial.js';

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
// Smooth enamel study. Keep painted panels and inset ear lights in one batch.
function heroFinish(o,texture){
  const base=o.material,name=o.name+' '+o.parent.name;
  // bindPlayer already isolated the charge lens and animates this exact instance.
  const charge=/Charge/.test(name);
  const m=charge?base:base.clone();
  m.envMap=texture;m.envMapIntensity=.65;
  if(m.name==='Ice cyan'){
    preserveTrialColor(m);
    m.roughness=0;
    if(!charge)m.emissive.setHex(0x49dfed);
    m.emissiveIntensity=1.36;
  }else if(m.name==='Optical shield'){
    m.metalness=.1;m.roughness=0;
  }else if(m.name==='Outsole'){
    const steel=/Knee/.test(name);
    m.metalness=steel?.79:0;m.roughness=steel?.24:.72;
  }else if(m.name==='Enamel'&&o.geometry.attributes.color){
    const c=o.geometry.attributes.color,mrl=new Float32Array(c.count*3);
    const boot=/Boot/.test(name),lit=/Helmet|Eye/.test(name);
    for(let i=0;i<c.count;i++){
      const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
      const warm=r>.4&&r>1.44*g&&g>b*1.3;
      const ivory=r>.47&&g>.47&&b>.35&&g>r*.65;
      const joint=!boot&&r<.15&&g<.24&&b<.38;
      mrl[i*3]=warm?0:ivory?.08:joint?.79:.13;
      mrl[i*3+1]=warm?(g<.11?.27:.23):ivory?.27:joint?.24:.41;
      if(lit&&g>.32&&b>.31&&r<g*.4&&b>g*.7)mrl[i*3+2]=1.36;
    }
    o.geometry.setAttribute('heroMRL',new T.BufferAttribute(mrl,3));
    m.customProgramCacheKey=()=>'hero-enamel-1';
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec3 heroMRL; varying vec3 vHero;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vHero=heroMRL;');
      shader.fragmentShader='varying vec3 vHero;\n'+shader.fragmentShader
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vHero.x; roughnessFactor=vHero.y;')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.045,.62,.79)*vHero.z;');
    };
  }
  o.material=m;
}
export function finishShader(shader){
  shader.vertexShader='attribute vec2 parkMR; varying vec2 vParkMR;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vParkMR=parkMR;');
  shader.fragmentShader='varying vec2 vParkMR;\n'+shader.fragmentShader
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vParkMR.x; roughnessFactor=vParkMR.y;');
}

export function parkFinishes(renderer,lightingTrial){
  let probe;
  function applyProbe(material,gain,landGain=false,menuGain=gain){
    probe??=reflections(renderer);
    material.envMap=probe.texture;
    material.envMapIntensity=gain;
    if(landGain)lightingTrial?.trackProbe(material,gain,menuGain);
  }
  const run=root=>{
    if(root.name==='Pressure machinery'||root.name==='Operator hardware'){
      for(const {material:m} of root.children){
        if(m.name!=='Alloy'&&m.name!=='Coating')continue;
        m.onBeforeCompile=finishShader;
        m.customProgramCacheKey=()=>'park-mr-1';
        if(m.name==='Alloy'){
          applyProbe(m,1.16,true);
        }
      }
      return;
    }
    if(root.name==='HallPlant asset'){
      // The same filtered reflection cards, local to unpainted fittings only.
      root.traverse(o=>{
        if(!o.isMesh||!['BrushedSteel','Copper','Brass'].includes(o.material.name))return;
        applyProbe(o.material,1.16,true);
      });
      return;
    }
    const hero=root.name==='Joelbot asset';
    if(!hero&&root.name!=='Terrace asset')return;
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
      const base=o.material,geo=o.geometry,{color}=geo.attributes;
      const name=o.name+' '+o.parent.name;
      if(hero){
        probe??=reflections(renderer);
        heroFinish(o,probe.texture);
        if(o.material.name!=='Ice cyan'&&o.material.name!=='Optical shield')
          lightingTrial?.trackProbe(o.material,.65);
        return;
      }
      const panel=/Pool_straight|Market_arc|Reveal|Door_kit|East_line|West_line|East_lamp|West_lamp/.test(name);
      if(!panel||base.name!=='Paint'||!color)return;
      const m=base.clone();
      const mr=new Float32Array(color.count*2);
      let changed=false;
      for(let i=0;i<color.count;i++){
        const key=(Math.round(color.getX(i)*255)<<16)|(Math.round(color.getY(i)*255)<<8)|Math.round(color.getZ(i)*255);
        const pair=wall[key];
        if(pair)changed=true;
        mr[2*i]=pair?.[0]??base.metalness;
        mr[2*i+1]=pair?.[1]??base.roughness;
      }
      if(!changed){m.dispose();return}
      geo.setAttribute('parkMR',new T.BufferAttribute(mr,2));
      m.customProgramCacheKey=()=>'park-mr-1';
      m.onBeforeCompile=finishShader;
      applyProbe(m,.54,true);
      o.material=m;
    });
  };
  // Regular enemy visors: the hero glass settings, one shared reflection probe.
  run.visor=m=>applyProbe(m,.65);
  if(lightingTrialOptions?.environment)run.canyon=root=>root.traverse(o=>{
    if(o.isMesh&&o.material.name==='Foundry')applyProbe(o.material,.46,true,0);
  });
  // For callers that can use the shared cards but must never build them.
  run.existingProbe=()=>probe?.texture;
  return run;
}
