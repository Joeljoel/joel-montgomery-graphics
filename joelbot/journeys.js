import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1630.0-dev';

// Local socket meshes. Only the free part of a cut moves. Store the rest
// positions once, so even a long pause or rapid costume changes cannot
// accumulate stretch. The divided hems bend with their own knee.
// Work in the coat frame, including chest twist, without a world collision query.
function robeHeels(root){
  const chest=root.getObjectByName('Chassis'),inv=new T.Quaternion();
  const feet=['Left','Right'].map(side=>{
    const boot=root.getObjectByName(side+'Boot');
    return {boot,knee:boot.parent,hip:boot.parent.parent,point:new T.Vector3()};
  });
  return ()=>{
    inv.copy(chest.quaternion).invert();
    for(const {boot,knee,hip,point} of feet){
      point.set(0,-.023,.018).applyQuaternion(boot.quaternion).add(boot.position)
        .applyQuaternion(knee.quaternion).add(knee.position)
        .applyQuaternion(hip.quaternion).add(hip.position).sub(chest.position).applyQuaternion(inv);
    }
    return feet;
  };
}

function hem(mesh,part,knee,boot,heels){
  const a=mesh.geometry.attributes.position;
  a.setUsage(T.DynamicDrawUsage);
  const rest=a.array.slice(),free=[];
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    const drop=knee?(-y-.112)/.18:(-y-.045)/.34;
    if(drop<=0)continue;
    const w=Math.min(1,drop),phase=x*9+z*7;
    free.push({i,w,side:Math.sign(x),sin:Math.sin(phase),cos:Math.cos(phase)});
  }
  // Bind the last folds to the articulated shoe, including link stretch.
  const shin=boot&&new T.Matrix4(),foot=boot&&new T.Matrix4(),offset=boot&&new T.Vector3();
  mesh.frustumCulled=false;
  return (wind,turn,sit,sn,cs,grab)=>{
    if(boot){
      foot.makeRotationFromQuaternion(boot.quaternion).setPosition(boot.position);
      foot.premultiply(shin.makeRotationFromQuaternion(knee.quaternion).setPosition(knee.position));
    }
    const feet=heels && heels();
    const bend=knee?Math.min(2.2,Math.max(0,knee.rotation.x)):0;
    const c=Math.cos(bend),s=Math.sin(bend);
    for(let k=0;k<free.length;k++){
      const {i,w,side,sin,cos}=free[k],x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
      const wave=sn*cos+cs*sin,f=w*w;
      if(knee){
        const u=w*(2-w),dy=y+.153;
        let px=x+f*.009*turn,py=y+u*((c-1)*dy-s*z),pz=z+u*(s*dy+(c-1)*z)-f*wind*.012;
        if(boot){
          const t=T.MathUtils.clamp(-y/.305,0,1);
          const flex=T.MathUtils.smoothstep(bend,1.12,2.1);
          py=y+(py-y)*flex;pz=z+(pz-z)*flex;
          offset.set(x,y+.306,z).applyMatrix4(foot);
          px+=(offset.x-px)*t;py+=(offset.y-py)*t;pz+=(offset.z-pz)*t;
        }
        a.setXYZ(i,px,py,pz);
      }else{
        const size=.64;
        const flutter=wave*(.009+.034*wind);
        let px=x+size*f*(.105*turn+side*(.05*wind+flutter));
        let pz=z-size*w*(.235*wind+flutter)+f*.07*sit;
        let py=y+size*f*(.125*wind+flutter)+f*.26*sit;
        // Lift only the trailing quarter over the heel on the backswing.
        const back=T.MathUtils.smoothstep(-pz,.04,.24)*T.MathUtils.smoothstep(w,.08,.7);
        if(back)for(const {point} of feet){
          const d=(px-point.x)**2+(pz-point.z)**2;
          const kick=T.MathUtils.smoothstep(-point.z,.04,.23);
          const near=1-T.MathUtils.smoothstep(d,.043,.145);
          py+=back*kick*near*T.MathUtils.clamp(point.y+.177-py,0,.29);
        }
        // The top of the free half tracks the articulated left hand.
        // Its influence falls away into the weighted hem and zeroes when
        // the cloth is released; the rest mesh is never changed.
        if(grab&&side>0){
          const u=T.MathUtils.smoothstep(x,.14,.30)*T.MathUtils.smoothstep(w,.08,.55);
          const ridge=u*(.82+.18*T.MathUtils.smoothstep(z,-.18,.15));
          const follow=grab.weight*Math.min(.92,ridge);
          const fall=T.MathUtils.smoothstep(w,.44,1);
          const edgeX=grab.p.x-.014*fall,edgeY=grab.p.y-.13*fall,edgeZ=grab.p.z+z*.43-.11*fall;
          px+=(edgeX-px)*follow;py+=(edgeY-py)*follow;pz+=(edgeZ-pz)*follow;
        }
        a.setXYZ(i,px,py,pz);
      }
    }
    a.needsUpdate=true;
  };
}

// Band and crown stay baked. Two lagged responses along each fold keep
// the tips following the crest, even as the waist spins under a fixed root.
function headDrape(mesh,helmet){
  const pos=mesh.geometry.attributes.position,free=[];
  pos.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(y>=.155)continue;
    const u=Math.min(1,(.155-y)/.88),side=Math.sign(x);
    // Remove the baked rearward fan below the band. Leave a split for the fan hub.
    const back=T.MathUtils.smoothstep(-z,.16,.47);
    const rx=x-side*.074*u;
    const rz=z+(.25-.14*back)*u*u;
    const r=Math.max(.27,Math.hypot(rx,rz)),phase=u*8+z*5+x*4;
    const hem=T.MathUtils.smoothstep(-y,.19,.48);
    free.push({i,u,x:rx,y,z:rz,r,side,hem,sn:Math.sin(phase),cs:Math.cos(phase)});
  }
  const inv=new T.Quaternion(),v=new T.Vector3(),flow=new T.Vector3(),tip=new T.Vector3();
  let reset,railRun,railFaults,rail=0,flare=0,tail=0,clock=0;
  return (p,s,pose,fresh,dt)=>{
    const cart=s.mineDrapeWind;
    if(fresh||reset!==s.resetId||cart&&(cart.reset||railRun!==cart.run||railFaults!==cart.faults)){
      flow.setScalar(0);tip.setScalar(0);rail=flare=tail=clock=0;reset=s.resetId;
    }
    railRun=cart?.run;railFaults=cart?.faults;
    // Filter travel in world space so the hem streams along the last
    // stride during a turn. Convert only after applying the displayed pose.
    helmet.getWorldQuaternion(inv).invert();
    if(cart)v.copy(cart.travel).multiplyScalar(-.028).clampLength(0,1);
    else v.set(-p.vx,0,-p.vz).multiplyScalar(.118).clampLength(0,1);
    rail+=((cart?v.length():0)-rail)*(1-Math.exp(-dt*10));
    if(!cart&&rail<.001)rail=0;
    if(cart)inv.multiply(cart.toPose);
    flow.lerp(v,1-Math.exp(-dt*13));
    tip.lerp(flow,1-Math.exp(-dt*10));
    const spin=Math.max(pose.flare*(.82+.18*pose.sweepOut),pose.rare?.outfit==='arabian'?pose.rare.coat*.93:0);
    flare+=(spin-flare)*(1-Math.exp(-dt*(spin>flare?39:14)));
    tail+=(flare-tail)*(1-Math.exp(-dt*21));
    v.copy(flow).applyQuaternion(inv);
    const ax=v.x,ay=v.y,az=v.z;
    v.copy(tip).applyQuaternion(inv);
    clock+=dt*(3+10*flow.length()+15*flare);
    const sn=Math.sin(clock),cs=Math.cos(clock);
    for(const f of free){
      const {i,u,x,y,z,r,side,hem}=f;
      const dx=ax+(v.x-ax)*u,dz=az+(v.z-az)*u;
      const a=flare+(tail-flare)*u,w=u*u*(2-u);
      const run=Math.hypot(dx,dz)*(1-a);
      const ripple=(sn*f.cs-cs*f.sn)*(.004+.087*run+.083*a);
      // Clockwise spin about +Y leaves a positive angular lag. Arc the
      // edges up over the arm sweep and keep their reach bounded.
      const lag=(.74+.12*side)*w*a,co=Math.cos(lag),si=Math.sin(lag);
      const reach=1+((.54+.06*side)*w*a+u*ripple+.046*w*run)/r;
      const trail=w*(1-a)*(.57+ripple);
      // Lift the loose folds over the rider's shoulders and let the hem
      // lag the wagon's pitch on the way up and down.
      const billow=w*(1-a)*rail;
      const lift=billow?billow*hem*(.46+.24*T.MathUtils.clamp(ay+(v.y-ay)*u,-.35,.35)):0;
      pos.setXYZ(i,(x*co+z*si)*reach+dx*trail+side*(.03*w*run+.4*billow),
        y+w*((.635-.072*side)*a+.31*run+ripple)+lift,
        (z*co-x*si)*reach+dz*trail);
    }
    pos.needsUpdate=true;
  };
}

// The shoulder cap belongs to the upper arm. The wide sleeve opening
// rotates about the elbow, leaving the hand free over the full swing.
function fittedSleeve(mesh,elbow,robe){
  const a=mesh.geometry.attributes.position,rest=a.array.slice(),free=[];
  const q=new T.Quaternion(),v=new T.Vector3();
  for(let i=0;i<a.count;i++){
    const y=a.getY(i);
    if(y<-.039)free.push({i,w:T.MathUtils.smoothstep(-y,.039,.211)});
  }
  a.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  return (wind,turn,sit,sn)=>{
    for(const {i,w} of free){
      q.identity().slerp(elbow.quaternion,w);
      const drop=Math.max(0,-rest[3*i+1]-.18);
      v.fromArray(rest,i*3).sub(elbow.position).applyQuaternion(q).add(elbow.position);
      if(robe){
        // Only the hanging cloth trails. Keep the cuff centred on the forearm.
        const fold=drop*wind;
        v.x+=fold*.08*turn;
        v.z-=fold*(.16+.06*sn);
      }
      a.setXYZ(i,v.x+drop*turn*.065,v.y+drop*wind*.09,v.z+drop*(sn*.03-wind*.11));
    }
    a.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  };
}

export function journeys(root){
  const pieces=[],mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:5,specular:0x13100e});
  let drape,draped=false,rareDrapeLast=false,requested=false,selection,heading,reset,wind=0,turn=0,sit=0;
  function show(){
    // Late kit loads must also respect the synchronous cowboy and dress shoes.
    const swap=selection.feet===2||selection.feet===7||pieces.some(item=>item.shoe&&item.id===selection.feet);
    for(const item of pieces){
      item.mesh.visible=selection[item.slot]===item.id;
      // A late kit callback must leave the stock shell under skate control.
      if(item.shoe&&selection.feet!==6)item.shoe.visible=!swap;
      if(item.lining)for(const shell of item.lining)shell.visible=!item.mesh.visible;
    }
    // v0.419: only while the opaque Nightshift clip shades are actually on, the visor's pixel eyes under
    // them are masked (player-art visorDisplay). Every other outfit keeps the normal eyes.
    root.userData.clipShades=pieces.some(item=>item.slot==='head'&&item.id===5&&item.mesh.visible);
  }
  function install(model){
    for(const id of [3,4]){
      const prefix=id===3?'J':'A';
      function fit(slot,joint,part,knee){
        const parent=root.getObjectByName(joint),mesh=model.getObjectByName(prefix+joint);
        if(!mesh||!parent)return;
        const shoe=slot==='feet'&&parent.children.find(o=>o.isMesh||o.userData.name===joint+' shell');
        mesh.position.setScalar(0);
        mesh.traverse(o=>{
          if(!o.isMesh)return;
          o.material=mat;o.castShadow=false;
        });
        parent.add(mesh);
        if(part==='veil'){
          drape=headDrape(mesh.getObjectByProperty('isMesh',true),parent);
          part=null;
        }
        const surface=mesh.getObjectByProperty('isMesh',true);
        const motion=part==='sleeve'
          ?fittedSleeve(surface,root.getObjectByName(joint.replace('Arm','Elbow')),id===4)
          :part&&hem(surface,part,knee,id===3&&knee&&root.getObjectByName(joint.replace('Leg','Boot')),part==='coat'&&robeHeels(root));
        pieces.push({id,slot,mesh,shoe,motion,surface,robe:part==='coat'&&id===4});
      }
      fit('head','Helmet',id===4&&'veil');
      fit('torso','Chassis',id===4&&'coat');
      for(const side of ['Left','Right']){
        fit('torso',side+'Arm','sleeve');
        fit('torso',side+'Leg','pleat',root.getObjectByName(side+'Knee'));
        if(id===3)fit('feet',side+'Boot');
      }
    }
    show();
  }
  // The coat, trouser legs and glasses each follow their own joint. Leave
  // the original boots on until both replacements have arrived.
  let nightRequested=false;
  function installNight(model){
    const parts=[['head','Helmet'],['torso','Chassis']];
    for(const side of ['Left','Right']){
      parts.push(['torso',side+'Arm'],['torso',side+'Leg'],['torso',side+'Knee'],['feet',side+'Boot']);
    }
    let reflection;
    root.traverse(o=>{if(o.material?.name==='Optical shield')reflection=o.material.envMap});
    const fitted=parts.map(([slot,joint])=>{
      const parent=root.getObjectByName(joint),mesh=model.getObjectByName('N'+joint);
      const shoe=slot==='feet'&&parent.children.find(o=>o.userData.name===joint+' shell'||o.isMesh);
      if(!mesh||!parent||(slot==='feet'&&!shoe))throw Error('Missing Nightshift joint '+joint);
      mesh.position.setScalar(0);
      mesh.traverse(o=>{
        if(!o.isMesh)return;
        const m=o.material;
        m.side=T.DoubleSide;
        if(m.name==='Plate'||m.name==='Smoke'||m.name==='Mirror'){
          m.envMap=reflection;
          m.envMapIntensity=m.name==='Mirror'?1.75:.72;
        }
        if(m.name==='Smoke'){
          m.transparent=true;m.opacity=.36;m.depthWrite=false;m.forceSinglePass=true;
        }
        // v0.419 mirrored lenses: fully opaque graphite-silver PBR from the GLB (no alpha, no transmission);
        // only the shared visor reflection map is added, so the eyes never show through the lenses.
        if(m.name==='Mirror'){m.transparent=false;m.opacity=1;m.depthWrite=true}
        o.castShadow=m.name!=='Smoke'&&m.name!=='Mirror';
      });
      const surface=mesh.getObjectByProperty('isMesh',true);
      let motion;
      if(joint==='Chassis')motion=hem(surface,'coat',null,null,robeHeels(root));
      if(joint.endsWith('Arm'))motion=fittedSleeve(surface,root.getObjectByName(joint.replace('Arm','Elbow')),false);
      // The pose solver lengthens the links independently of the feet.
      if(joint.endsWith('Leg')||joint.endsWith('Knee')){
        const next=root.getObjectByName(joint.endsWith('Leg')
          ?joint.replace('Leg','Knee'):joint.replace('Knee','Boot'));
        motion=()=>{mesh.scale.y=-next.position.y/.153};
      }
      return {slot,id:slot==='feet'?4:5,parent,mesh,shoe,motion,deforms:joint==='Chassis'||joint.endsWith('Arm')};
    });
    for(const item of fitted){item.parent.add(item.mesh);pieces.push(item)}
    show();
  }
  // Adopt both sandals together. A late response must honor the current
  // preview or saved choice, including a cancel while the pair loads.
  let sandalsRequested=false;
  function installSandals(model){
    const pair=['LeftBoot','RightBoot'].map(joint=>{
      const parent=root.getObjectByName(joint),mesh=model.getObjectByName('S'+joint);
      const shoe=parent?.children.find(o=>o.userData.name===joint+' shell'||o.isMesh);
      const leather=mesh?.getObjectByProperty('isMesh',true);
      if(!shoe||!leather?.geometry.attributes.color)throw Error('Missing sandal '+joint);
      mesh.position.setScalar(0);
      leather.castShadow=true;
      return {slot:'feet',id:5,parent,mesh,shoe};
    });
    for(const item of pair){item.parent.add(item.mesh);pieces.push(item)}
    show();
  }
  let adventureRequested=false;
  function installAdventure(model){
    // The jacket carries its own skin in Chassis space. Spread shoulder
    // rotation over three intermediate bones to preserve volume on high reaches.
    const coat=model.getObjectByName('GarmentBind');
    const links=['Left','Right'].map(side=>{
      const arm=root.getObjectByName(side+'Arm'),elbow=root.getObjectByName(side+'Elbow');
      const sleeve=coat.getObjectByName('B_'+side+'Arm'),cuff=coat.getObjectByName('B_'+side+'Elbow');
      const ease=[1,2,3].map(i=>coat.getObjectByName('B_'+side+'Ease'+i));
      return {arm,elbow,sleeve,cuff,ease};
    });
    function fit(){
      for(const {arm,elbow,sleeve,cuff,ease} of links){
        sleeve.quaternion.copy(arm.quaternion);sleeve.scale.copy(arm.scale);
        cuff.quaternion.copy(elbow.quaternion);cuff.scale.copy(elbow.scale);
        for(let i=0;i<3;i++){
          const t=(i+1)*.25;
          ease[i].quaternion.identity().slerp(arm.quaternion,t);
          ease[i].scale.setScalar(1).lerp(arm.scale,t);
        }
      }
    }
    // As with boots, omit only the rigid surfaces covered by the skin.
    // The joints, wrists, fingers and effect sockets stay live.
    const lining=links.flatMap(({arm,elbow})=>[arm,elbow]).map(joint=>
      joint.children.find(o=>o.userData.name===joint.name+' shell')).filter(Boolean);
    fit();
    const kit=['Helmet','Chassis','LeftBoot','RightBoot'].map(joint=>{
      const parent=root.getObjectByName(joint);
      const mesh=joint==='Chassis'?coat:model.getObjectByName('Adventure'+joint);
      const slot=joint==='Helmet'?'head':joint.endsWith('Boot')?'feet':'torso';
      const shoe=slot==='feet'&&parent?.children.find(o=>o.isMesh||o.userData.name===joint+' shell');
      if(!mesh||!parent||slot==='feet'&&!shoe)throw Error('Missing Adventure '+joint);
      return {slot,id:slot==='torso'?9:8,parent,mesh,shoe,motion:mesh===coat?fit:null,lining:mesh===coat?lining:null};
    });
    for(const item of kit){item.parent.add(item.mesh);pieces.push(item)}
    show();
  }
  function select(value){
    if(value.head!==4)draped=false;
    selection=value;
    if(!adventureRequested&&(value.head===8||value.torso===9||value.feet===8)){
      adventureRequested=true;
      parkAsset('Adventure',installAdventure,'2').then(()=>{
        if(!pieces.some(item=>item.slot==='head'&&item.id===8))adventureRequested=false;
      });
    }
    if(!sandalsRequested&&value.feet===5){
      sandalsRequested=true;
      parkAsset('Sandals',installSandals,'0.394.0-dev').then(()=>{
        if(!pieces.some(item=>item.slot==='feet'&&item.id===5))sandalsRequested=false;
      });
    }
    if(!nightRequested&&(value.head===5||value.torso===5||value.feet===4)){
      nightRequested=true;
      parkAsset('Nightshift',installNight,'0.419.2-dev').then(()=>{
        if(!pieces.some(item=>item.slot==='head'&&item.id===5))nightRequested=false;
      });
    }
    if(!requested&&([3,4].includes(value.head)||[3,4].includes(value.torso)||value.feet===3)){
      requested=true;
      parkAsset('Journeys',install,'0.361.0-dev').then(()=>{if(!pieces.some(item=>item.id===3))requested=false});
    }
    show();
  }
  const pinch={weight:0,p:new T.Vector3()};
  select.tick=(p,s,pose)=>{
    const prof=globalThis.__outfitProbe;
    if(prof)prof.fitted=['head','torso','feet'].every(slot=>!selection[slot]||
      pieces.some(item=>item.id===selection[slot]&&item.slot===slot&&item.mesh.visible));
    if(!pieces.length||selection.head!==4&&selection.torso<3){heading=undefined;return}
    const dt=Math.min(.05,Math.max(0,s.elapsed||0));
    if(reset!==s.resetId||heading===undefined){wind=turn=sit=0;reset=s.resetId;heading=p.face}
    if(drape&&selection.head===4){
      const rareDrape=pose.rare?.outfit==='arabian';
      const t=prof?performance.now():0;
      drape(p,s,pose,!draped||rareDrapeLast&&!rareDrape,dt);
      if(prof){prof.clothMs+=performance.now()-t;prof.clothParts++}
      draped=true;rareDrapeLast=rareDrape;
    }
    const delta=p.face-heading;heading=p.face;
    const yaw=Math.atan2(Math.sin(delta),Math.cos(delta));
    const speed=Math.min(1,Math.hypot(p.vx,p.vz)/9+.026*Math.abs(p.vy)+(s.attack?.45:0));
    wind+=(speed-wind)*(1-Math.exp(-dt*6));
    turn+=(T.MathUtils.clamp(yaw/Math.max(.001,dt)*.12,-1,1)-turn)*(1-Math.exp(-dt*9));
    sit+=((s.flume||s.raft?.seat||s.slide?1:0)-sit)*(1-Math.exp(-dt*18));
    const sn=Math.sin(s.time*9),cs=Math.cos(s.time*9);
    // Dry costume performance passes fabric weight only; never writes motion or held-input state.
    const cloth=pose.rare?.coat||0,gripTurn=pose.rare?.outfit==='arabian'?.82:pose.rare?.kind==='japanese'?.55:.28;
    const swish=pose.rare?.kind==='arabian'?pose.rare.hold:0;
    const hand=swish>0?root.getObjectByName('LeftWrist'):null;
    for(const item of pieces)if(item.mesh.visible&&item.motion){
      let grab=null;
      if(hand&&item.robe){
        hand.localToWorld(pinch.p.set(0,-.092,0));item.surface.worldToLocal(pinch.p);
        pinch.weight=swish;grab=pinch;
      }
      const measured=prof&&(item.surface||item.deforms),t=measured?performance.now():0;
      item.motion(Math.max(wind,cloth*.72),turn+cloth*gripTurn,sit,sn,cs,grab);
      if(measured){prof.clothMs+=performance.now()-t;prof.clothParts++}
    }
  };
  return select;
}
