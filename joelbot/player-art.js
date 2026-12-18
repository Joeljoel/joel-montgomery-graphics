import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {outfitModel} from './outfits.js?v=0.361.0-dev';

// Keep the original pose solver, effect sockets and hologram. The GLB already
// incorporates the rest scales of the old helmet, torso and hands.
export function playerArt(rig,animate,finish){
  let update,display,selection,dress=outfitModel(rig.root);
  parkAsset('Joelbot',asset=>{
    const follow=bindPlayer(asset,rig);
    finish?.(asset);
    if(finish)display=visorDisplay(asset,rig);
    const fit=outfitModel(asset,true);
    if(selection)fit(selection);
    rig.root.add(asset);
    rig.pivot.visible=false;
    dress=fit;update=follow;
  },'0.310.0-dev');
  return (p,s,smooth)=>{
    if(selection!==s.outfit){selection=s.outfit;dress(selection)}
    const frame=animate(p,s,smooth);
    update?.(p,s);
    display?.();
    dress.tick(p,s,frame);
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
    const target=s.dashTime>0||s.waterJet?215:9+(running?Math.min(148,speed*13):0);
    omega=fresh?target:omega+(target-omega)*(1-Math.exp(-dt*(target>omega?7:3.8)));
    fan.rotation.z=(fan.rotation.z+omega*dt*Math.PI/180)%(2*Math.PI);
    const close=(s.carrying||s.grip||s.attack||s.raft?.mounted) ? .22:
      s.flight==='submerged'?-.09:Math.min(.13,speed*.014);
    grasp=fresh?close:grasp+(close-grasp)*(1-Math.exp(-18*dt));
    flip.position.copy(rig.pivot.position);flip.quaternion.copy(rig.pivot.quaternion);flip.scale.copy(rig.pivot.scale);
    body.position.copy(rig.body.position);body.quaternion.copy(rig.body.quaternion);
    head.position.y=rig.head.position.y*.9;
    head.quaternion.copy(rig.head.quaternion);
    head.scale.set(rig.head.scale.x,rig.head.scale.y/.83,rig.head.scale.z/.95);
    lens.color.copy(rig.lamp.material.color);lens.emissive.copy(lens.color);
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
      if(spread>0){
        const rest=Math.max(0,Math.min(1,(.86-spread)/.4,(1.65-Math.abs(arm.rotation.x))/.65));
        arm.rotation.z*=1-.74*rest*rest*(3-2*rest);
      }
      arm.scale.set(1,q.arm.scale.y/1.2,q.arm.scale.z/.82);
      elbow.quaternion.copy(q.elbow.quaternion);
      wrist.rotation.y=side*(.38-.95*grasp);
      front.rotation.z=back.rotation.z=-side*grasp;thumb.rotation.z=side*grasp;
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
  const size={value:[.031,.080]},brow={value:0};
  const material=glass.material;
  material.customProgramCacheKey=()=>'fixed-visor-1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.ledSize=size;
    shader.uniforms.ledBrow=brow;
    shader.vertexShader='varying vec2 visorXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n visorXY=position.xy-vec2(0.,1.109);');
    shader.fragmentShader='varying vec2 visorXY; uniform vec2 ledSize; uniform float ledBrow;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 grid=visorXY/.0062;
        vec2 cell=floor(grid)+.5;
        vec2 delta=abs(cell* .0062)-vec2(.108,0.);
        vec2 q=abs(delta)-ledSize+.014;
        float mask=step(length(max(q,0.))+min(max(q.x,q.y),0.),.014);
        mask*=step(cell.y*.0062,mix(.2,.053+.64*delta.x,ledBrow));
        vec2 footprint=max(fwidth(grid),vec2(.001));
        vec2 coverage=clamp((.395-abs(grid-cell))/footprint+.5,0.,1.);
        float fade=smoothstep(.28,.95,max(footprint.x,footprint.y));
        float lit=mask*mix(coverage.x*coverage.y,.78,fade);
        outgoingLight=mix(outgoingLight,vec3(.08,.85,1.),lit);
        #include <opaque_fragment>`);
  };
  left.visible=right.visible=false;
  return ()=>{
    const scale=rig.eyes[0].scale;
    size.value[0]=.031+.020*(scale.x-1);
    size.value[1]=Math.max(.009,.080+(scale.y-1)*(scale.y>1?.0625:.080));
  };
}
