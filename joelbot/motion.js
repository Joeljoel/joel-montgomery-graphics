import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Closed tapered sections sweep back from each live joint in waist space.
// One dynamic batch. No historical poses or lower-body copies.
function fallbackSweep(scene){
  const paths=[],indices=[],colors=[],steps=16,sides=10;
  function arc(joint,x,y,z,span,width,height,base,highlight,fall=0){
    const first=colors.length/3,shade=new T.Color(base),light=new T.Color(highlight);
    paths.push({joint,anchor:new T.Vector3(x,y,z),span,width,height,fall});
    for(let i=0;i<=steps;i++)for(let j=0;j<sides;j++){
      const k=first+i*sides+j,l=first+i*sides+(j+1)%sides;
      if(i<steps)indices.push(k,k+sides,l,l,k+sides,l+sides);
      const t=.5+.5*Math.sin(j*2*Math.PI/sides);
      colors.push(shade.r+(light.r-shade.r)*t,shade.g+(light.g-shade.g)*t,shade.b+(light.b-shade.b)*t);
    }
  }
  for(const side of ['Left','Right']){
    const hand=side+'Wrist';
    arc(side+'Elbow',0,-.042,0,1.16,.111,.087,0x492317,0xff8327);
    arc(hand,0,-.072,0,1.43,.099,.105,0x99afbf,0xfff3d7,-.038);
    arc(hand,0,-.23,0,.83,.012,.014,0xff941f,0xffe092,.035);
    arc(hand,0,-.26,.046,.56,.008,.008,0x49bccc,0xa6f6ff);
  }
  // The outer enamel and the lit ear trace shorter concentric arcs.
  arc('Helmet',.336,0,-.025,1.37,.078,.183,0xad3408,0xff881e);
  arc('Helmet',.385,0,0,1.04,.046,.073,0x092347,0x174065);
  arc('Helmet',.422,0,0,.82,.017,.037,0x08a5c1,0x76ffff);
  arc('Helmet',.235,0,.278,.93,.061,.149,0x071222,0x183555);
  arc('Helmet',.306,.015,.248,.55,.016,.03,0x164467,0x31a6ce);
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,
    transparent:true,depthWrite:false,side:T.FrontSide}));
  mesh.name='Fallback sweep';mesh.visible=mesh.frustumCulled=mesh.matrixAutoUpdate=false;
  scene.add(mesh);
  const inv=new T.Matrix4(),point=new T.Vector3();
  let waist;
  return strength=>{
    mesh.visible=false;
    if(!(strength>.015))return;
    if(!waist){
      waist=scene.getObjectByName('Joelbot asset')?.getObjectByName('Chassis');
      if(!waist)return;
      for(const path of paths)path.node=waist.getObjectByName(path.joint);
    }
    const bell=waist.getObjectByName('DivingBell')?.visible;
    // Bare-visor arcs must not punch through the brass shell. The first
    // eight paths are glove/elbow trails and remain exactly as authored.
    geo.setDrawRange(0,bell?8*steps*sides*6:indices.length);
    waist.updateWorldMatrix(true,true);
    mesh.matrix.copy(waist.matrixWorld);mesh.matrixWorldNeedsUpdate=true;
    inv.copy(mesh.matrix).invert();
    let k=0;
    for(const path of paths){
      if(!path.node)return;
      point.copy(path.anchor).applyMatrix4(path.node.matrixWorld).applyMatrix4(inv);
      const angle=Math.atan2(point.z,point.x),r=Math.hypot(point.x,point.z);
      for(let i=0;i<=steps;i++){
        const u=i/steps,a=angle-path.span*strength*u;
        const c=Math.cos(a),s=Math.sin(a),f=Math.min(1,8*u)*Math.sqrt(1-u*u)*(1-.42*u);
        for(let j=0;j<sides;j++){
          const t=j*2*Math.PI/sides,d=r+path.width*f*Math.cos(t);
          pos.setXYZ(k++,d*c,point.y+path.fall*u+path.height*f*Math.sin(t),d*s);
        }
      }
    }
    pos.needsUpdate=true;
    mesh.material.opacity=.83*strength;
    mesh.visible=true;
  };
}

// The authored arcs share the exact Chassis and Helmet transforms. Only
// the paired claw impressions pulse during the fastest part of each turn.
function waistSweep(scene){
  let fallback,asset,body,head,arms,glass,trace,claws;
  const unit=new T.Group();
  unit.name='Waist sweep';unit.visible=false;scene.add(unit);
  parkAsset('WaistSmear',model=>{
    const parts=['Gauntlets','VisorWake','CyanTrace','ClawEcho'].map(n=>model.getObjectByName(n));
    if(!parts.every(o=>o?.geometry?.attributes.color))return;
    [arms,glass,trace,claws]=parts;
    for(const m of parts){
      const opts={vertexColors:true,transparent:true,depthWrite:false,side:T.FrontSide};
      m.material=m===glass?new T.MeshPhongMaterial({...opts,shininess:95,specular:0x455467}):new T.MeshBasicMaterial(opts);
      m.castShadow=m.receiveShadow=false;
      m.matrixAutoUpdate=false;
      m.renderOrder=m===trace||m===claws?3:2;
    }
    fallback?.(0);
    unit.add(model);asset=model;
  },'0.316.0-dev');
  return (strength,extra)=>{
    unit.visible=strength>.015;
    if(!asset){
      if(unit.visible&&!fallback)fallback=fallbackSweep(scene);
      fallback?.(strength);
      return;
    }
    if(!unit.visible)return;
    if(!body){
      body=scene.getObjectByName('Joelbot asset')?.getObjectByName('Chassis');
      if(!body){unit.visible=false;return;}
      head=body.getObjectByName('Helmet');
    }
    const bell=head.getObjectByName('DivingBell')?.visible;
    glass.visible=trace.visible=!bell;
    head.updateWorldMatrix(true,false);
    for(const m of asset.children){
      m.matrix.copy((m===arms||m===claws?body:head).matrixWorld);
      m.matrixWorldNeedsUpdate=true;
      m.material.opacity=strength*(m===arms?.77:.95);
    }
    const beat=.5+.5*Math.cos(extra*Math.PI*2);
    claws.material.opacity=.93*T.MathUtils.smoothstep(strength,.84,1)*beat;
    claws.visible=claws.material.opacity>.045;
  };
}

// Mesh origins are the axis of the sweep and the leading end of each wake.
export function moveTrails(scene,makeFallback){
  const up=new T.Vector3(0,1,0),aft=new T.Vector3();
  const sweep=waistSweep(scene);
  let wake,helix,fallback;
  parkAsset('Motion',asset=>{
    const parts=['Sweep','Wake','Helix'].map(name=>asset.getObjectByName(name));
    if(!parts.every(m=>m?.isMesh&&m.geometry.attributes.color))return;
    for(const m of parts){
      m.visible=m.receiveShadow=m.castShadow=false;
      m.material=new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide,
        transparent:true,depthWrite:false,forceSinglePass:true});
    }
    fallback?.(null,{barrel:0,sweepOut:0});
    scene.add(asset);
    [,wake,helix]=parts;
  },'0.267.0-dev');
  return (p,pose,s)=>{
    const {roll}=pose;
    sweep(pose.flare,s.extraTurns||0);
    if(!wake){
      if(fallback||pose.barrel>0)(fallback??=makeFallback(scene))(p,{...pose,sweepOut:0});
      return;
    }
    wake.visible=helix.visible=false;
    if(s.flight!=='dive')return;
    const t=s.diveTime-s.hangDuration;
    const open=Math.min(1,Math.max(0,1+t/(s.corkscrew?.13:.067)));
    if(!open)return;
    const m=s.corkscrew?helix:wake;
    m.visible=true;
    m.position.set(p.x,p.y+(s.corkscrew?.16:.68),p.z);
    aft.set(-p.vx,Math.max(10,-p.vy),-p.vz).normalize();
    m.quaternion.setFromUnitVectors(up,aft);
    m.rotateY(s.corkscrew?-roll:p.face);
    const pulse=Math.exp(-Math.abs(t)*19);
    const radius=.66+.34*open+.21*pulse;
    m.scale.set(radius,open*(.78+.25*pulse+.25*Math.min(1,Math.max(0,-p.vy-10)/9)),radius);
    m.material.opacity=open;
  };
}
