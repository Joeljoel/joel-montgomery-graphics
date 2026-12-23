import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {group,box} from './models.js?v=0.531.0-dev';

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// One rigid 36 x 10 lattice. Only the contents of whole cells change.
// Supersampled gutters resolve to continuous colour at follow distance.
function display(model,full){
  const c=document.createElement('canvas');c.width=360;c.height=100;
  const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
  const screen=new T.Mesh(new T.PlaneGeometry(1.44,.40),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  screen.position.set(0,full?1.58:1.61,full?1.583:1.47);model.add(screen);
  screen.name='Cell display';let last;
  return (b,t,clock)=>{
    const alarm=b.phase==='alarm',hurt=b.phase==='recoil'||b.phase==='stall';
    const warning=['aim','rush','jabTell','jab'].includes(b.phase);
    const key=alarm?Math.floor(t*9)%2?'alert':'hot':hurt?'cross':
      warning?'locked':clock%3.67<.096?'blink':b.phase==='caught'?'dazed':'watch';
    const side=b.phase==='jabTell'||b.phase==='jab'?b.jabSide:0;
    const state=key+side+b.hits;if(last===state)return;last=state;
    ctx.clearRect(0,0,360,100);
    for(const sign of [-1,1]){
      ctx.fillStyle=alarm?'#ff4321':hurt?'#ffedbb':warning?side&&side!==sign?'#ff9731':'#ff5125':
        b.hits===2&&sign>0?'#ffad36':'#60ffff';
      for(let i=0;i<12;i++)for(let j=0;j<10;j++){
        const x=i-5.5,y=j-4.5;
        const low=2+Math.floor(i/5),high=(warning?3:4)+Math.floor(i*.47);
        let on=j>=low&&j<=Math.min(8,high);
        if(key==='blink')on=j===4;
        if(key==='alert')on=Math.abs(x)<2&&(j===1||j>=3&&j<=8);
        if(key==='hot'||key==='cross')on=Math.abs(Math.abs(x)-Math.abs(y))<2&&Math.abs(x)<5;
        if(key==='dazed')on=Math.abs(y)<1.6&&i>0&&i<11;
        if(!alarm&&!hurt&&sign>0&&b.hits>=2&&(i===8||j===5&&i>4))on=false;
        if(on)ctx.fillRect((sign<0?13-i:22+i)*10,(9-j)*10,9,9);
      }
    }
    map.needsUpdate=true;
  };
}
function reserve(){
  const r=new T.Group();
  box(r,0xffe6bf,0,.79,0,2.67,1.12,2.93);
  box(r,0x10818a,0,1.6,0,2.24,.75,2.74);
  box(r,0x202936,0,1.61,1.4,1.69,.5,.13);
  box(r,0x192635,0,1.16,-1.58,1.67,.86,.18);
  for(let j=0;j<3;j++){
    const q=group(r,(j-1)*.37,1.16,-1.69);q.name='Fuse'+(j+1);
    box(q,0xff8124,0,0,0,.24,.55,.10);
  }
  const door=group(r,0,1.71,-1.73);door.name='Hatch';
  box(door,0x177f88,0,-.57,-.1,1.9,1.16,.16);
  for(const i of [-1,1]){
    const mount=group(r,i*.7,.5,1.65);mount.name=i<0?'BrushL':'BrushR';
    const roll=new T.Mesh(new T.CylinderGeometry(.49,.49,1.27,16),new T.MeshStandardMaterial({color:0xffc410}));
    roll.rotation.z=Math.PI/2;mount.add(roll);
  }
  return r;
}
export function scrubArt(parent,d,warmGhost){
  const b=d.bruiser,root=group(parent),pivot=group(root,0,.5,1.65),base=group(pivot,0,-.5,-1.65);
  root.name='Scrub Rig';
  let loaded,requested=false,rig;
  function bind(model){
    const node=n=>model.getObjectByName(n);
    if(!node('Hatch'))return;
    if(rig){base.remove(rig.model);root.remove(rig.flash,rig.fittings)}
    base.add(model);
    const sides=['L','R'].map(a=>({roll:node('Brush'+a),arm:node('Shoulder'+a),elbow:node('Elbow'+a),eye:node('Eye'+a)}));
    const panel=node('Bruiser_Baked_enamel'),dings=[];
    if(panel?.material?.color){panel.material=panel.material.clone();dings.push([panel.material,panel.material.color.clone(),panel.material.roughness]);}
    for(const q of sides){
      if(q.roll)q.home=q.roll.position.clone();
      if(q.eye)q.eye.visible=false;
      if(q.arm){
        q.link=q.elbow.position.clone();
        q.arm.parent.add(q.elbow);
      }
      const ram=q.ram=group(model,q.home.x,.503,1.658);
      for(const side of [-1,1]){
        const x=side*.655;
        box(ram,0x263241,x,.16,0,.105,.49,.24);
        box(ram,0xffa817,x*1.08,0,0,.076,.17,.17);
      }
      box(ram,0x334458,0,.44,0,1.405,.16,.24);
      box(ram,0xffac10,0,.53,0,.66,.04,.17);
      q.rails=[-1,1].map(sign=>{
        const rail=group(model,q.home.x+sign*.45,.91,1.62);
        box(rail,0xacbec8,0,0,.5,.145,.135,1);
        box(rail,0x234554,0,0,.19,.215,.21,.38);
        box(rail,0xffb419,0,0,.37,.23,.225,.07);
        return rail;
      });
    }
    if(rig?.bits)for(const bit of rig.bits)root.remove(bit);
    const bits=[sides[0].roll,sides[1].roll,node('Hatch'),sides[0].arm,sides[1].arm]
      .filter(Boolean).map(src=>{const mesh=src.clone(true);mesh.visible=false;root.add(mesh);return mesh});
    // Named, pivoted Blender assemblies. Each cover departs only once.
    const wear=['L','R'].map(label=>({
      shell:node('Cowl'+label),wheel:node('Drive'+label),idler:node('Pinion'+label),
      inside:node('Transmission'+label)
    }));
    const circuits=[1,2,3].map(n=>({fuse:node('Fuse'+n),short:node('Short'+n)}));
    const covers=[...wear.map(q=>q.shell),node('TripBar')].map(mesh=>
      mesh?{mesh,home:mesh.position.clone()}:null);
    const cap=group(root);
    for(const [y,r,h,color] of [[0,.47,.16,0x283544],[.097,.35,.1,0xa4b1c6]]){
      const disc=new T.Mesh(new T.CylinderGeometry(r,r,h,16),new T.MeshStandardMaterial({color}));
      disc.position.y=y;cap.add(disc);
    }
    bits.push(cap);
    for(const i of [-1,1]){
      const wheel=group(root);
      for(const [r,h,color] of [[.45,.32,0x242838],[.27,.36,0xfeb616],[.14,.39,0x38404b]]){
        const tyre=new T.Mesh(new T.CylinderGeometry(r,r,h,14),new T.MeshStandardMaterial({color}));
        tyre.rotation.z=1.571;wheel.add(tyre);
      }
      bits.push(wheel);
    }
    // Keep heavier fittings ballistic even after the fine sparks die out.
    const fittings=new T.InstancedMesh(new T.CylinderGeometry(.11,.11,.12,6),new T.MeshStandardMaterial({metalness:.32,roughness:.46}),18);
    fittings.frustumCulled=false;root.add(fittings);
    for(let i=0;i<18;i++)fittings.setColorAt(i,new T.Color([0xffb719,0x1e6873,0x353d49][i%3]));
    const flash=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffe395,transparent:true,depthWrite:false}));
    root.add(flash);
    rig={model,fittings,flash,wear,circuits,covers,
      tank:node('TankCap'),liquid:node('Coolant'),glass:node('Bruiser_Sight_glass'),crack:node('Shear'),face:display(model,!!node("Bruiser")),sides,hatch:node('Hatch'),bits,dings};
    model.traverse(o=>{if(o.isMesh){
      // Only the large opaque masses need to enter the sun pass.
      o.castShadow=!o.material.transparent&&/^(Bruiser_(Baked|Rubber)|Brush[LR]|Hatch)/.test(o.name);
    }});
    // Prepare the exact transparent material variants before the rig can cross the lens.
    const copies=new Map(), representatives=new Set(), warm=[];
    rig.veil=[];
    model.traverse(m=>{
      if(!m.isMesh)return;
      const solid=m.material;
      let ghost=copies.get(solid);
      if(!ghost){
        ghost=solid.clone();ghost.transparent=true;ghost.depthWrite=false;ghost.opacity*=.063;
        copies.set(solid,ghost);
      }
      rig.veil.push([m,solid,ghost]);
      const attributes=Object.keys(m.geometry.attributes).sort().join(',');
      const key=ghost.uuid+'|'+attributes+'|'+m.receiveShadow+'|'+!!m.isSkinnedMesh;
      if(!representatives.has(key)){
        representatives.add(key);
        const mesh=new T.Mesh(m.geometry,ghost);mesh.receiveShadow=m.receiveShadow;
        warm.push(mesh);
      }
    });
    rig.faded=false;
    if(model===loaded&&warmGhost)warmGhost(warm);

  }
  // The GLB tyres are baked into the shell. Rotate raised tread blocks and
  // the sidewall indices on their four actual axles in a single draw.
  const tread=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({roughness:.84}),4*13),pad=new T.Object3D();
  tread.name='Drive tread';tread.frustumCulled=false;base.add(tread);
  const rubber=new T.Color(0x28313c),index=new T.Color(0xffb72b);
  for(let n=0;n<tread.count;n++)tread.setColorAt(n,n%13===12?index:rubber);
  function tyres(){
    let n=0;
    for(const side of [-1,1]){
      const turn=b.axle-side*1.243*b.yaw/.466;
      for(const z of [-.96,.83])for(let j=0;j<=12;j++){
        const mark=j===12,a=turn+j*Math.PI/6,r=mark?.396:.464;
        pad.position.set(side*(mark?1.45:1.243),.47+r*Math.cos(a),z+r*Math.sin(a));
        pad.rotation.set(a,0,0);
        if(mark)pad.scale.set(.021,.082,.092);else pad.scale.set(.37,.018,.095);
        pad.updateMatrix();tread.setMatrixAt(n++,pad.matrix);
      }
    }
    tread.instanceMatrix.needsUpdate=true;
  }
  // Wet arcs follow the actual rear contact patches. Keep them fixed on
  // the paving as the drive countersteers, then let the water disperse.
  const foam=new T.InstancedMesh(new T.PlaneGeometry(.21,.32),
    new T.MeshBasicMaterial({color:0x287d91,transparent:true,depthWrite:false}),118);
  foam.frustumCulled=false;parent.add(foam);
  let skidId=-1,lastSkid=-1;
  function tracks(t,skidding){
    if(skidId!==b.chargeSerial||skidding&&t<lastSkid){
      skidId=b.chargeSerial;lastSkid=-1;foam.count=0;
    }
    if(skidding&&t-lastSkid>.031&&foam.count<118){
      const u=Math.sin(b.yaw),v=Math.cos(b.yaw);
      for(const i of [-1,1]){
        pad.position.set(b.x+i*1.243*v-.96*u,b.y+.062,b.z-i*1.243*u-.96*v);
        pad.rotation.set(-Math.PI/2,b.yaw,0,'YXZ');pad.scale.set(1,1,1);
        pad.updateMatrix();foam.setMatrixAt(foam.count++,pad.matrix);
      }
      foam.instanceMatrix.needsUpdate=true;lastSkid=t;
    }
    foam.material.opacity=.23*(skidding?1:1-ease(t/1.16));
  }
  // Paired moving direction marks during the tell and short translucent wet tracks.
  let marks,spray,drop,puffs,burst,leak;
  function effects(){
    const wet=new T.MeshBasicMaterial({color:0x47bfde,transparent:true,opacity:.46,depthWrite:false});
    const signal=new T.MeshBasicMaterial({color:0xffb613,transparent:true,depthWrite:false});
    spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({
      color:0xc4f8ff,transparent:true,opacity:.84,depthWrite:false}),44);
    spray.frustumCulled=false;
    leak=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({
      color:0x7deeff,transparent:true,opacity:.82,depthWrite:false}),18);
    leak.frustumCulled=false;root.add(leak);
    root.add(spray);drop=new T.Object3D();
    puffs=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshBasicMaterial({color:0xecc898,transparent:true,opacity:.78,depthWrite:false}),18);
    burst=new T.InstancedMesh(new T.TetrahedronGeometry(1,0),
      new T.MeshBasicMaterial({color:0xffe49a}),24);
    for(let i=0;i<burst.count;i++)burst.setColorAt(i,new T.Color(i%5===0?0x256872:i%2?0xff8a28:0xffdf7c));
    for(const nodes of [puffs,burst]){nodes.frustumCulled=false;root.add(nodes);}
    
    return [-1,1].map(i=>{
      const trail=new T.Mesh(new T.PlaneGeometry(1.13,1),wet);
      trail.rotation.x=-Math.PI/2;trail.position.x=i*.7;root.add(trail);
      const arrow=new T.Mesh(new T.PlaneGeometry(.96,.245),signal);
      arrow.rotation.order='YXZ';arrow.rotation.set(-Math.PI/2,.48*i,0);root.add(arrow);
      const stripe=new T.Mesh(new T.PlaneGeometry(.092,5.3),signal);
      stripe.rotation.x=-Math.PI/2;stripe.position.set(i*1.50,.075,4.9);root.add(stripe);
      return {trail,arrow,stripe,i};
    });
  }
  return (s,camera,player)=>{
    root.visible=b.phase!=='off'&&!b.cleanup;
    foam.visible=b.phase==='spinout'||b.phase==='caught'&&b.age<1.16;
    if(foam.visible)tracks(b.age,b.phase==='spinout');
    if(!requested&&(root.visible||d.evac.pending||d.opening?.playing)){
      requested=true;
      parkAsset('ScrubBruiser',model=>{if(['Bruiser','Hatch','ShoulderL','ShoulderR','ElbowL','ElbowR','BrushL','BrushR','EyeL','EyeR'].every(n=>model.getObjectByName(n))){loaded=model;if(rig?.model!==loaded)bind(loaded)}},'0.545.0-dev');
    }
    if(!root.visible)return;
    if(loaded&&rig?.model!==loaded)bind(loaded);
    if(!rig)bind(reserve());
    marks??=effects();
    const t=b.age,phase=b.phase,climb=phase==='climb',aim=phase==='aim',rush=phase==='rush',win=phase==='won';
    const spinout=phase==='spinout',explode=phase==='explode',jab=phase==='jab',tell=phase==='jabTell';
    const stopped=t>=2.54&&climb?Math.exp(-(t-2.54)*8):0;
    // A missed rush can put the full machine between player and lens.
    // Only fade the occluding rig, never mutate shared park materials.
    const dx=camera.position.x-player.x,dz=camera.position.z-player.z;
    const length2=Math.max(.01,dx*dx+dz*dz),bx=d.origin+b.x-player.x,bz=b.z-player.z;
    const depth=(dx*bx+dz*bz)/length2;
    const occluding=!s.free&&!climb&&!explode&&depth>.06&&depth<1.24&&
      Math.abs(b.y+1.17-(player.y+.84+(camera.position.y-player.y-.84)*depth))<1.74&&
      (bx-depth*dx)**2+(bz-depth*dz)**2<2.05**2;
    if(rig.veil&&rig.faded!==occluding){
      for(const [m,solid,ghost] of rig.veil)m.material=occluding?ghost:solid;
      rig.faded=occluding;
    }
    const cautious=b.hits>=2,stall=phase==='stall',alarm=phase==='alarm',kick=phase==='recoil'||stall;
    const shock=kick?Math.exp(-6*t)*Math.sin(t*22):0;
    // Lift on the turning axle, including after a wall unload. Reach
    // the stop before yaw settles and hold it across the phase boundary.
    const open=spinout?ease((b.driftAge-.39)/.82):
      phase==='caught'?1-ease((t-b.openFor)/.25):
      phase==='recoil'?1-ease(t/.5):stall||alarm?1:0;
    const poseClimb=-.105*(1-ease((t-.58)/.58))+.24*ease((t-1.46)/.51)*(1-ease((t-2.23)/.31));
    root.position.set(b.x,b.y,b.z);root.rotation.y=b.yaw;
    rig.model.visible=!win&&!explode;
    // The hatch is independently hinged. Load the suspension vertically,
    // keeping the tyre contact plane at y=0 throughout a normal skid.
    const since=spinout&&b.wallHit?t-b.wallHit.at:-1;
    const bump=since<0?0:ease(since/.085)*(1-ease((since-.085)/.235));
    const bank=bump*(b.wallHit?.side??0);
    const load=spinout?.064*ease(t/.115)*(1-ease((t-.115)/.23))+
      .028*ease((t-.37)/.1)*(1-ease((t-.47)/.20))+.051*ease((b.driftAge-1.10)/.21)*(1-ease((b.driftAge-1.31)/.27)):0;
    pivot.position.y=.5-.105*stopped+.28*Math.abs(shock)-.5*load+.07*bump+.072*Math.abs(bank);
    pivot.scale.y=1-.13*stopped-load;
    pivot.position.z=1.65+(kick&&!stall?.32*shock:0);
    pivot.rotation.x=(climb?poseClimb:0)+.156*bump+(stall?.29*shock:0)+
      (aim?.09*ease(t/.42):rush?.09*(1-ease(t/.31)):0)+
      (stall?.087*Math.sin(26*t):alarm?.045*Math.sin(49*t):0);
    pivot.rotation.z=(stall?shock*.35:0)-.078*bank+(stall?.13*ease(t/.63):alarm?.13:0);
    tread.visible=rig.model.visible&&!occluding&&!!loaded;
    if(tread.visible)tyres();
    rig.hatch.rotation.x=1.87*open+(cautious?.16+.062*Math.sin(s.time*12):0)+shock*.39;
    rig.hatch.rotation.z=b.hits*.064;
    // First a split in the reservoir, then the seal gives way. Keep
    // the fluid line and separated lid independent of the visor and arms.
    const vent=b.hits<2?0:b.hits===2&&kick?ease(t/.32):1;
    if(rig.tank){
      rig.crack.visible=b.hits===1;
      rig.liquid.scale.y=1-.55*vent;
      rig.glass.visible=vent<.45;
      rig.tank.position.set(.29*vent,2.58-.22*vent+.028*vent*Math.sin(s.time*13),-.13);
      rig.tank.rotation.z=-.52*vent;
    }
    leak.visible=!!rig.tank&&vent>.42&&!explode&&!win&&!occluding;
    if(leak.visible){
      for(let j=0;j<leak.count;j++){
        const f=(s.time*1.73+j*.618)%1,k=.063*(1-f*f),a=j*2.4;
        drop.position.set(.08-f*(1.24+.43*Math.cos(a)),2.24+f*(2.9+.76*Math.sin(a)-4.68*f),-.13+f*Math.sin(a)*.48);
        drop.rotation.set(0,0,.52-f*2);
        drop.scale.set(k,k*1.8,k);drop.updateMatrix();leak.setMatrixAt(j,drop.matrix);
      }
      leak.instanceMatrix.needsUpdate=true;
    }
    rig.circuits.forEach(({fuse,short},i)=>{
      if(fuse)fuse.visible=i>=b.hits;
      if(short)short.visible=i<b.hits;
    });
    rig.covers.forEach((part,i)=>{
      if(!part)return;
      const {mesh,home}=part,side=i===0?-1:i===1?1:0;
      mesh.visible=b.hits<=i||kick&&b.hits===i+1&&t<.71;
      if(!mesh.visible)return;
      mesh.position.copy(home);mesh.rotation.set(0,0,0);mesh.scale.setScalar(1);
      if(b.hits<=i)return;
      const air=Math.min(t,.595),land=ease((t-.595)/.11);
      mesh.position.x+=side*air*3.55;
      mesh.position.z-=air*(side?1.14:3.38);
      mesh.position.y+=(side?4.6:5.3)*air-12*air*air;
      mesh.rotation.set(air*(side?6:8),side*air*4.9,side*air*7.5);
      mesh.scale.setScalar(1-land);
    });
    rig.wear.forEach(({wheel,idler,inside},i)=>{
      if(!wheel)return;
      inside.visible=wheel.visible=idler.visible=b.hits>i;
      // Mesh the 12-tooth drive with its 8-tooth pinion.
      const a=.42*b.roll+.38*b.axle+.93*s.time;
      wheel.rotation.x=a;idler.rotation.x=-1.5*a+.196;
    });
    rig.flash.visible=(explode&&t<.27)||(kick&&t<.18)||alarm;
    rig.flash.position.set(0,explode?1.29:alarm?2.84:1.53,explode?0:alarm?-.13:-1.93);
    rig.flash.scale.setScalar(explode?1.5+2.1*ease(t/.25):alarm?.42:.29+1.08*ease(t/.18));
    rig.flash.material.color.setHex(alarm?0xff2713:0xffe495);
    rig.flash.material.opacity=alarm?.59+.39*Math.cos(t*21):1-ease(t/(explode?.27:.18));
    for(const [m,c,rough] of rig.dings){
      const burn=b.hits===0?1:b.hits===1?.78:.54;
      m.emissive?.setHex(alarm?0xff1b04:kick?0xff7129:0);
      m.emissiveIntensity=alarm?.31+.27*Math.cos(t*21):kick?.75*(1-ease(t/.21)):0;
      m.color.copy(c).multiplyScalar(burn);
      m.roughness=Math.min(1,rough+.105*b.hits);
    }
    for(let i=0;i<2;i++){
      const a=rig.sides[i],side=i?1:-1;
      const raised=(tell||jab)&&side===b.jabSide;
      const extension=raised&&jab?b.extension():0;
      a.roll.position.copy(a.home);a.roll.position.z+=extension;
      a.ram.visible=extension>.01;a.ram.position.z=a.roll.position.z;
      for(const rail of a.rails){rail.visible=a.ram.visible;rail.scale.z=extension+.04}
      // The inside and outside brushes see opposite ground speeds.
      // Integrate on unwrapped yaw so neither axle snaps as traction returns.
      a.roll.rotation.x=b.roll-side*.709*b.yaw/.495;
      if(a.arm){
        // Solve the two pitched joint axes in chassis space. The last
        // finger on each joint ends on the surveyed rock during the pull.
        const weight=climb?ease((t-i*.07)/.16)*(1-ease((t-.94)/.24)):0;
        const sag=b.hits>i?.39+.14*Math.sin(s.time*8+i):0;
        a.arm.rotation.set(sag*.4,0,side*sag*.27);a.elbow.rotation.x=sag*.53;
        a.arm.scale.z=1;
        if(weight){
          const y=(i?22.426:22.047)+.04-b.y-.5,z=-44.5-b.x-1.65;
          const c=Math.cos(poseClimb),h=Math.sin(poseClimb);
          const dy=y*c+z*h-.85,dz=z*c-y*h+2.01;
          const dist=Math.hypot(dy,dz),fore=Math.hypot(.8,.501);
          const length=Math.max(.74,dist-fore+.13);
          const elbow=Math.acos(T.MathUtils.clamp((dist*dist-length*length-fore*fore)/(2*length*fore),-1,1));
          const shoulder=Math.atan2(dy,dz)+Math.atan2(fore*Math.sin(elbow),length+fore*Math.cos(elbow));
          // Keep forearm proportions independent of telescoping upper piston.
          const piston=Math.sqrt(length*length-.12*.12),slope=Math.atan2(.12,piston);
          a.arm.rotation.x=(slope-shoulder)*weight;
          a.arm.scale.z=1+(piston/.73-1)*weight;
          a.elbow.rotation.x=(elbow-Math.atan2(.501,.80)-slope)*weight;
        }
        a.elbow.position.copy(a.link).multiply(a.arm.scale).applyQuaternion(a.arm.quaternion).add(a.arm.position);
        a.elbow.quaternion.premultiply(a.arm.quaternion);
      }
    }
    rig.face(b,t,s.time);
    const age=climb?t-2.54:explode?t:-1;
    const impact=age>=0&&age<.74;
    puffs.visible=impact;
    if(impact){
      puffs.material.opacity=.64*(1-ease(age/.74));
      for(let j=0;j<puffs.count;j++){
        const a=j*2.39996,r=1.25+age*(3.71+j%4*.63);
        const k=.29+.22*Math.sin(age*Math.PI/.86)+.09*(j%5);
        drop.position.set(Math.sin(a)*r,.085+age*(.24+j%5*.12),Math.cos(a)*r+.60);
        drop.scale.set(k*1.45,k*.65,k);drop.updateMatrix();puffs.setMatrixAt(j,drop.matrix);
      }
      puffs.instanceMatrix.needsUpdate=true;
    }
    const spark=kick||alarm||(b.hits===2&&(aim||rush||phase==='pursue')&&Math.sin(t*19)>.71);
    burst.visible=(explode&&t<1.12)||spark;
    if(burst.visible){
      const T=explode||kick?t:(t*3%1)*.25;
      for(let j=0;j<burst.count;j++){
        const a=j*2.4,k=explode?1.96:1.27,v=.63+j%8*.19,r=T*(1.8+j%5*.31)*k;
        const sz=(.065+j%4*.041)*Math.max(0,1-T/(explode?1.13:.73));
        drop.position.set(Math.sin(a)*r,Math.max(.07,1.24+T*(v+k*2.55)-T*T*5.8),Math.cos(a)*r+(explode?0:-1.91));
        drop.rotation.set(T*15+a,T*19+a,a*.7);drop.scale.set(sz,sz*.88,sz*3.2);drop.updateMatrix();burst.setMatrixAt(j,drop.matrix);
      }
      burst.instanceMatrix.needsUpdate=true;
    }
    rig.fittings.visible=explode;
    if(explode){
      for(let j=0;j<rig.fittings.count;j++){
        const a=j*2.4,v=3+j%6*.69,land=(v+Math.sqrt(v*v+36))/16;
        const dt=Math.max(0,t-land),travel=Math.min(t,land)+.17*ease(dt/.4);
        const r=.72+travel*(3.57+j%4*.61);
        drop.position.set(Math.sin(a)*r,t<land?1.2+t*(v-8*t):.075+Math.max(0,dt*(2.65-8*dt)),Math.cos(a)*r);
        drop.rotation.set(12*travel,a,8*travel);
        const size=1-ease((t-1.59)/.34);
        drop.scale.set(size,size*(j%3===0?2.24:1),size);drop.updateMatrix();rig.fittings.setMatrixAt(j,drop.matrix);
      }
      rig.fittings.instanceMatrix.needsUpdate=true;
    }
    rig.bits.forEach((mesh,i)=>{
      mesh.visible=explode&&t<1.96;
      if(!mesh.visible)return;
      const [x,y,z,floor]=[[-.71,.5,1.66,.50],[.71,.5,1.66,.50],[0,1.71,-1.73,.26],
        [-1.34,1.35,-.36,.24],[1.34,1.35,-.36,.24],[0,2.65,-.13,.10],[-1.2,.5,-.8,.45],[1.2,.5,-.8,.45]][i];
      const v=4.3+(i%3)*.87,land=(v+Math.sqrt(v*v+28*(y-floor)))/14;
      const after=Math.max(0,t-land),travel=Math.min(t,land)+.13*ease(after/.3);
      const arc=t<land?y+t*(v-7*t):floor+Math.max(0,after*(1.95-7*after));
      const dx=i===5?2.32:Math.sign(x)*(1.52+i*.24);
      const dz=i===5?-1.25:i===2?-3.32:i<2?2.39:i<5?.89:-1.73;
      mesh.position.set(x+dx*travel,arc,z+dz*travel);
      const spin=ease(t/land);
      mesh.rotation.set(spin*(i===2?4.712:6.283),spin*(i%2?4:-4),spin*(i===2?0:6.283),'YXZ');
      mesh.scale.setScalar(1-ease((t-1.63)/.33));
    });
    spray.visible=rush||jab||spinout&&t<1.56;
    if(spray.visible){
      const k=spinout?1-ease((t-.85)/.71):1;
      for(let j=0;j<spray.count;j++){
        const a=(s.time*3+j*.382)%1,r=.042*k*(1-a*a)*(jab&&((j%2?1:-1)!==b.jabSide)?0:1);
        drop.position.set((j%2?1:-1)*(.14+1.21*((j*.619)%1)+.14*a),
          .074+(1.45+.57*Math.cos(j))*a*(1-a),1.89+(jab?b.extension():0)-.35*(j%4)*a);
        if(spinout){
          // Fan the wash away from the loaded outside edge.
          drop.position.x+=a*(b.slip*1.12+(j%2?.71:-.71));
          drop.position.z-=a*1.32;drop.position.y*=1.32;
        }
        drop.scale.set(r,1.4*r,r);drop.updateMatrix();spray.setMatrixAt(j,drop.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    let length=0;
    if(aim||tell){
      const u=Math.sin(b.yaw),v=Math.cos(b.yaw);
      if(!tell)length=b.runway(b.yaw,b.rushLength);
      else while(length<3.5&&!b.edge(b.x+u*length,b.z+v*length,u,v))length+=.3;
    }
    for(const {arrow,trail,stripe,i} of marks){
      arrow.visible=stripe.visible=(aim||tell)&&length>.8&&(!tell||i===b.jabSide);
      const cueLength=tell?Math.max(.1,b.jawLimit(i)-2.12):length;
      stripe.scale.y=cueLength/5.3;stripe.position.set(i*(tell?.709:1.50),.075,2.12+cueLength*.5);
      arrow.material.opacity=.59+.31*Math.sin(14*t);
      arrow.position.set(i*(tell?.709:.37),.068,2.49+(cueLength-.8)*(tell?t*1.65%1:ease(t/b.tell)));
      const skid=spinout||phase==='caught',drift=skid?b.lostYaw-b.yaw:0;
      // Anchor the wet streaks on the original velocity vector, even as
      // the body yaws across them. Fade in place instead of dragging them.
      const len=Math.min(6,b.journey||0),along=1.56-len*.5-(skid?b.skid:0),across=i*.7-(skid?b.shear||0:0);
      trail.visible=(rush||skid)&&len>.15;
      trail.material.opacity=.46*(phase==='caught'?1-ease(t/1.4):1);
      trail.scale.y=len;trail.rotation.set(-Math.PI/2,drift,0,'YXZ');
      trail.position.set(across*Math.cos(drift)+along*Math.sin(drift),.058,
        along*Math.cos(drift)-across*Math.sin(drift));
    }
  };
}
