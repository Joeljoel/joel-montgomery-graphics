import {snackArt} from './snack-art.js?v=snack-finish-1642';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// One opaque, vertex-coloured prop. Keep it upright in the avatar frame,
// independent of the wrist's roll and the inherited arm squash.
function cooler(root){
  const parts=[];
  function add(g,color,x,y,z,rz=0,rx=0){
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    g.rotateX(rx).rotateZ(rz).translate(x,y,z);
    const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    parts.push(g);
  }
  const cup=(a,b,h)=>new T.CylinderGeometry(a,b,h,16);
  add(cup(.105,.063,.212),0xff9b18,0,.044,0);
  add(cup(.078,.062,.076),0xf75b27,0,-.026,0);
  add(cup(.109,.109,.014),0xffedba,0,.15,0);
  add(cup(.097,.097,.005),0xffc12f,0,.159,0);
  add(cup(.011,.011,.16),0x15d1cc,-.035,.219,0,.25);
  add(cup(.011,.011,.076),0x15d1cc,-.082,.32,0,1);
  for(const [r,d,c] of [[.063,.023,0x62ab18],[.054,.025,0xffffb4],[.046,.027,0xc3ec42]])
    add(cup(r,r,d),c,-.052,.175,.083,0,Math.PI/2);
  add(cup(.005,.005,.242),0xfdd381,.069,.26,-.017,-.24);
  for(let i=0;i<10;i++)
    add(new T.ConeGeometry(.139,.065,3,1,true,i*Math.PI/5,Math.PI/5),i%2?0xff5174:0xffdfbd,.091,.344,-.017,-.24);
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.56,emissive:0x341804,side:T.DoubleSide}));
  mesh.name='Lagoon cooler';
  mesh.receiveShadow=true;
  root.add(mesh);
  return mesh;
}

import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {outfitModel} from './outfits.js?v=0.1513.0-dev&cap=1';
import {hoodReach} from './poncho-hood.js?v=0.1035.0-dev';
import {rareProps} from './rare-idle-props.js?v=0.689.0-dev';
import {contactIdle} from './rare-idles.js?v=0.689.0-dev';

// Keep the original pose solver, effect sockets and hologram. The GLB already
// incorporates the rest scales of the old helmet, torso and hands.
export function playerArt(rig,animate,finish){
  let drink,wrist,rightWrist;
  const food=snackArt(rig.root);
  const left=rig.limbs.find(q=>q.side>0);
  const rare=rareProps(rig),hood=hoodReach(rig);
  const fallback=rig.limbs.find(q=>q.side>0).elbow;
  let update,display,selection,skin,dress=outfitModel(rig.root);
  parkAsset('Joelbot',asset=>{
    const follow=bindPlayer(asset,rig);
    finish?.(asset);
    if(finish)display=visorDisplay(asset,rig);
    const fit=outfitModel(asset,true);
    if(selection)fit(selection);
    rig.root.add(asset);
    rig.pivot.visible=false;
    wrist=asset.getObjectByName('LeftWrist');rightWrist=asset.getObjectByName('RightWrist');
    rare.avatar(asset);skin=asset;
    dress=fit;update=follow;
  },'0.310.0-dev');
  return (p,s,smooth)=>{
    if(selection!==s.outfit){selection=s.outfit;dress(selection)}
    const frame=animate(p,s,smooth);
    const held=s.snacks?.held||s.snacks?.finish;
    if(held){
      const up=held.lift,raise=held.kind==='drink'?.62:held.kind==='burger'?.70:.26+.08*(held.bites||0);
      const sway=.045*Math.sin(9*s.time)*(1-up);
      const weight=held.release?smooth(held.release/.32):smooth(held.age/.22);
      function pose(joint,x,y,z){
        const r=joint.rotation;
        r.set(r.x+(x-r.x)*weight,r.y+(y-r.y)*weight,r.z+(z-r.z)*weight);
      }
      pose(left.arm,-.68-raise*up+sway,-.04-.37*up,.26-.27*up);
      pose(left.elbow,-1.03+.13*up,0,-.14*up);
      left.arm.scale.y+=(1.2+.24*up-left.arm.scale.y)*weight;
      rig.head.rotation.x+=weight*up*(held.kind==='drink'?-.10:.11);
      rig.head.rotation.y+=weight*.17*up;
    }
    s.rainHood=hood.update(p,s,frame);
    update?.(p,s);if(skin&&frame.rare)contactIdle(skin,rig,frame.rare);
    rig.pocket.fitHands(rightWrist,wrist);
    food(s,wrist||fallback,!!wrist);
    if(rig.lounge>0){
      drink??=cooler(rig.root);
      drink.visible=true;
      const grip=drink.position.set(0,wrist?-.134:-.24,0);
      (wrist||fallback).localToWorld(grip);
      rig.root.worldToLocal(grip);
      drink.scale.setScalar(rig.lounge);
      drink.rotation.z=-.045+.035*Math.sin(2.6*s.time);
    }else if(drink)drink.visible=false;
    display?.(s.clawFear?.load??0);
    if(globalThis.__outfitProbe)globalThis.__outfitProbe.avatar=!!skin;
    dress.tick(p,s,frame);
    rare.update(frame.rare);
    return frame;
  };
}

export function bindPlayer(asset,rig){
  const nodes=new Map();
  asset.traverse(o=>{
    if(o.userData.name)nodes.set(o.userData.name,o);
    if(o.isMesh)o.castShadow=true;
  });
  function get(name){
    if(!nodes.has(name))throw Error('Missing player joint '+name);
    return nodes.get(name);
  }
  const flip=get('Flip'),body=get('Chassis'),head=get('Helmet'),fan=get('Turbine');
  const charge=get('Charge'),iris=get('Thrust inset');
  let requested=false,gauge,reserve,cells;
  function updateGauge(s){
    if(!requested&&s.regen){
      requested=true;
      parkAsset('RegenGauge',model=>{
        const segments=[3,4].map(n=>Array.from({length:n},(_,i)=>model.getObjectByName('Cell'+n+i)));
        const cross=model.getObjectByName('Vital');
        if(!cross?.isMesh||segments.some(row=>row.some(o=>!o?.isMesh)))return;
        for(const mesh of [cross,...segments.flat()]){
          mesh.material=mesh.material.clone();
          mesh.material.emissiveIntensity=1;
        }
        gauge=model;cells=segments;
        // The seal covers the stock iris. Fill the centre behind the cross
        // from the same two move flags, leaving the health ring independent.
        cross.material.color.setHex(0x071a30);cross.material.emissive.setHex(0);
        reserve=new T.Mesh(new T.CircleGeometry(.043,32,Math.PI),
          new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}));
        reserve.name='Air reserve';
        reserve.position.z=-.048;
        gauge.add(reserve);
        model.position.copy(charge.position);model.visible=false;body.add(model);
      },'terrace-1');
    }
    if(!gauge)return;
    gauge.visible=!!s.regen;
    charge.visible=fan.visible=!gauge.visible;
    if(!gauge.visible)return;
    const left=Number(s.canDouble!==false)+Number(s.canDash!==false);
    reserve.visible=left>0;
    reserve.geometry.setDrawRange(0,left*48);
    reserve.material.color.copy(lens.color).multiplyScalar(2);
    const flash=s.protection>1&&Math.cos(s.protection*33)>-.35;
    for(const row of cells)for(let i=0;i<row.length;i++){
      const mesh=row[i],mat=mesh.material;
      mesh.visible=row.length===s.maxHealth;
      if(!mesh.visible)continue;
      if(i>=s.health){
        mat.color.setHex(0x183047);mat.emissive.setHex(0x000000);
      }else{
        if(flash||s.health===1)mat.color.copy(lens.color);
        else mat.color.setHex(0x00edb1);
        if(!flash&&s.rechargeFlash>0&&i===s.health-1)
          mat.color.lerp(whiteCell,Math.sin(Math.PI*s.rechargeFlash/.42));
        mat.emissive.copy(mat.color);
      }
    }
  }
  const whiteCell=new T.Color(0xfffecc);
  let lens;
  charge.traverse(o=>{
    if(o.isMesh){lens=o.material=o.material.clone();lens.emissiveIntensity=1}
  });
  if(!lens)throw Error('Missing charge lens');
  // Only flash the hull, leaving the visor and LEDs independent.
  const enamel=get('Chassis shell').getObjectByProperty('isMesh',true);
  enamel.material=enamel.material.clone();
  const sides=rig.limbs.map((source,i)=>{
    const name=source.side>0?'Left':'Right',part=key=>get(name+key);
    const arm=part('Arm'),eye=part('Eye');
    return {source,light:rig.eyes[i],eye,depth:eye.position.z,arm,elbow:part('Elbow'),
      wrist:part('Wrist'),front:part('FingerFront'),back:part('FingerBack'),thumb:part('Thumb'),
      leg:part('Leg'),knee:part('Knee'),boot:part('Boot')};
  });
  let time,reset,omega=9,grasp=0;
  return (p,s)=>{
    const fresh=reset!==s.resetId||time===undefined;
    const dt=fresh?0:Math.max(0,Math.min(.1,s.time-time));
    reset=s.resetId;time=s.time;
    const speed=Math.hypot(p.vx,p.vz);
    const running=s.flight==='ordinary'&&!s.airborne&&!s.slide&&!s.grinding&&!s.flume;
    // Degrees/second. A little inertia keeps the impeller moving between strides.
    const target=s.dashTime>0||s.waterJet||s.rideBoost>.05?215:9+(running?Math.min(148,speed*13):0);
    omega=fresh?target:omega+(target-omega)*(1-Math.exp(-dt*(target>omega?7:3.8)));
    fan.rotation.z=(fan.rotation.z+omega*dt*Math.PI/180)%(2*Math.PI);
    const close=(s.carrying||s.grip||s.attack||s.raft?.mounted||s.rainHood?.hands>.5) ? .22:
      s.flight==='submerged'?-.09:Math.min(.13,speed*.014);
    grasp=fresh?close:grasp+(close-grasp)*(1-Math.exp(-18*dt));
    flip.position.copy(rig.pivot.position);flip.quaternion.copy(rig.pivot.quaternion);flip.scale.copy(rig.pivot.scale);
    body.position.copy(rig.body.position);body.quaternion.copy(rig.body.quaternion);
    head.position.y=rig.head.position.y*.9;
    head.quaternion.copy(rig.head.quaternion);
    head.scale.set(rig.head.scale.x,rig.head.scale.y/.83,rig.head.scale.z/.95);
    lens.color.copy(rig.lamp.material.color);lens.emissive.copy(lens.color);
    updateGauge(s);
    iris.visible=rig.iris.visible;iris.scale.set(rig.iris.scale.x*.055/.094/.008,rig.iris.scale.y*.055/.094/.008,1);
    enamel.material.emissive.copy(rig.chassis.material.emissive);
    for(const {source:q,light,eye,depth,arm,elbow,wrist,front,back,thumb,leg,knee,boot} of sides){
      // Keep flat blinks and the expanded opening reaction above the curved glass.
      eye.scale.copy(light.scale);
      eye.position.z=depth+.012*Math.abs(1-light.scale.y)+.017*(light.scale.x-1);
      const side=q.side;
      // The shoulder ball stays seated in the fixed cup during arm swings.
      arm.rotation.copy(q.arm.rotation);
      // Pull in the resting arms. Fade out the correction as the arm lifts.
      const spread=side*arm.rotation.z;
      if(spread>0&&!s.mineMotion){
        const rest=Math.max(0,Math.min(1,(.86-spread)/.4,(1.65-Math.abs(arm.rotation.x))/.65));
        arm.rotation.z*=1-.74*rest*rest*(3-2*rest);
      }
      arm.scale.set(1,q.arm.scale.y/1.2,q.arm.scale.z/.82);
      elbow.quaternion.copy(q.elbow.quaternion);
      const curl=s.snacks?.held&&side>0?.43:grasp;
      const gesture=(q.discoGrip||0)+.4*(s.mineMotion?.weight||0)*(s.mineGrip||0);
      wrist.rotation.y=side*(.38-.95*curl+gesture);
      front.rotation.z=back.rotation.z=-side*(curl+gesture);thumb.rotation.z=side*(curl+gesture);
      leg.position.copy(q.leg.position);leg.quaternion.copy(q.leg.quaternion);
      knee.position.copy(q.knee.position);knee.quaternion.copy(q.knee.quaternion);
      boot.position.copy(q.ankle.position);boot.quaternion.copy(q.ankle.quaternion);
      // Match the original .1734 sole height and tread reach during toe-off.
      // Position was copied above, so this local heel offset never accumulates.
      boot.scale.set(1,.1734/.137,.95);
      boot.translateZ(-.022);
    }
  };
}

// Share one helmet-space lattice across both eyes. The visor itself supplies
// depth and curvature. At distance integrate the subpixel gaps into the glow.
function visorDisplay(asset,rig){
  let glass;
  asset.traverse(o=>{if(o.isMesh&&o.material.name==='Optical shield')glass=o});
  if(!glass||!glass.material.isMeshStandardMaterial)return;
  const left=asset.getObjectByName('LeftEye'),right=asset.getObjectByName('RightEye');
  if(!left||!right)return;
  const size={value:[.031,.080]},brow={value:0},shaded={value:0},sleep={value:0},fear={value:new T.Vector3()},dead={value:new T.Vector3()};
  const material=glass.material;
  material.customProgramCacheKey=()=>'fixed-visor-4';
  material.onBeforeCompile=shader=>{
    shader.uniforms.ledSize=size;
    shader.uniforms.ledBrow=brow;
    shader.uniforms.ledShaded=shaded;
    shader.uniforms.ledSleep=sleep;
    shader.uniforms.ledFear=fear;
    shader.uniforms.ledDead=dead;
    shader.vertexShader='varying vec2 visorXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n visorXY=position.xy-vec2(0.,1.109);');
    shader.fragmentShader='varying vec2 visorXY; uniform vec2 ledSize; uniform float ledBrow; uniform float ledShaded; uniform float ledSleep; uniform vec3 ledFear; uniform vec3 ledDead;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 grid=visorXY/.0062;
        vec2 cell=floor(grid)+.5;
        vec2 delta=abs(cell* .0062)-vec2(.108,0.);
        vec2 q=abs(delta)-ledSize+.014;
        float mask=step(length(max(q,0.))+min(max(q.x,q.y),0.),.014);
        mask*=step(cell.y*.0062,mix(.2,.053+.64*delta.x,ledBrow));
        // 13 by 5 pixel lids: raised tips, scooped centres, thick lower rows.
        // Use the same helmet lattice, glow and subpixel coverage as the normal eyes.
        if(ledSleep>.5){
          float x=abs(abs(cell.x)-17.5);
          float y=floor(cell.y);
          mask=(y==2.&&x==6.||y==1.&&x>=4.&&x<=6.||
                y==0.&&x>=2.&&x<=5.||y== -1.&&x<=4.||y== -2.&&x<=2.)?1.:0.;
        }
        // Solid startled capsules. The existing brace load raises the inner
        // corners by clipping whole LEDs. The helmet lattice never moves.
        if(ledFear.x>.35){
          float brace=ledFear.z;
          vec2 e=vec2(abs(cell.x)-17.5,cell.y-mix(1.,1.9,brace));
          vec2 halfSize=mix(vec2(6.9,15.),vec2(6.3,14.7),brace);
          float radius=mix(2.6,2.5,brace);
          vec2 edge=abs(e)-halfSize+radius;
          mask=step(length(max(edge,0.)),radius);
          mask*=step(cell.y,mix(16.,14.3-.65*e.x,brace));
        }
        // Knocked out: the eyes go dark, then two LED strokes draw an X over each.
        if(ledDead.z>.5){
          vec2 e=vec2(abs(cell.x)-17.5,cell.y-.5);
          float inside=step(max(abs(e.x),abs(e.y)),7.1);
          float falls=step(abs(e.x+e.y),2.1)*step(7.1-e.y,14.2*ledDead.x);
          float rises=step(abs(e.x-e.y),2.1)*step(7.1-e.y,14.2*ledDead.y);
          mask=inside*max(falls*step(.001,ledDead.x),rises*step(.001,ledDead.y));
        }
        vec2 footprint=max(fwidth(grid),vec2(.001));
        vec2 coverage=clamp((.395-abs(grid-cell))/footprint+.5,0.,1.);
        float fade=smoothstep(.28,.95,max(footprint.x,footprint.y));
        float lit=mask*mix(coverage.x*coverage.y,.78,fade)*(1.-ledShaded);
        outgoingLight=mix(outgoingLight,vec3(.08,.85,1.),lit);
        #include <opaque_fragment>`);
  };
  left.visible=right.visible=false;
  return brace=>{
    shaded.value=asset.userData.clipShades?1:0;
    sleep.value=rig.sleepyLid?1:0;
    if(rig.fear>0)fear.value.set(rig.fear,rig.fearJolt,brace);
    else fear.value.set(0,0,0);
    if(rig.dead)dead.value.set(rig.dead[0],rig.dead[1],1);else dead.value.set(0,0,0);
    const scale=rig.eyes[0].scale;
    size.value[0]=.031+.020*(scale.x-1);
    size.value[1]=Math.max(.009,.080+(scale.y-1)*(scale.y>1?.0625:.080));
  };
}
