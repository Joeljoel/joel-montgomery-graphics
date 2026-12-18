import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// One static, depth-tested mesh. Each stroke has a rounded leading
// shoulder, a long pointed tail and its own spiral pitch.
function whirlwind(){
  const points=[],colors=[],indices=[];
  function stroke(a,arc,r,y,dr,dy,width,height,inks){
    const start=points.length/3,palette=inks.map(c=>new T.Color(c));
    for(let i=0;i<=32;i++){
      const u=i/32,theta=a+arc*u;
      const fan=Math.min(1,7*u)**.65*(1-u**1.42)**.86;
      const radius=r+dr*u+.10*Math.sin(u*Math.PI);
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4,d=radius+width*fan*Math.cos(angle);
        points.push(d*Math.cos(theta),y+dy*u+height*fan*Math.sin(angle),d*Math.sin(theta));
        colors.push(...palette[j<3?j:j<6?3:0].toArray());
        if(i===32)continue;
        const k=start+8*i+j,n=start+8*i+(j+1)%8;
        indices.push(k,n,k+8,n,n+8,k+8);
      }
    }
  }
  const flame=[0xff5008,0xff9212,0xffde57,0xeb4107];
  const gold=[0xff850a,0xffcf32,0xfff1a1,0xff6e09];
  const cream=[0xffdf72,0xfff8d0,0xfffee2,0xffb42a];
  const cyan=[0x06bcd9,0x23f5ff,0xc1ffff,0x00bce2];
  // Leave windows between the turns for the moving hands and feet.
  for(const a of [0,Math.PI]){
    stroke(a,1.68,.65,-.49,.33,.17,.098,.041,flame);
    stroke(a+.43,2.54,.87,-.045,.27,.22,.17,.104,gold);
    stroke(a+1.56,2.15,.78,.17,.49,.18,.16,.087,flame);
    stroke(a+.63,1.55,1.15,-.10,.25,.20,.075,.032,cream);
    stroke(a-.42,1.36,1.23,-.09,.19,.25,.064,.035,cyan);
    stroke(a+1.42,1.07,1.26,.09,.32,.24,.041,.022,gold);
    stroke(a+.3,.84,1.37,-.16,.23,.12,.029,.014,cream);
    stroke(a+2.46,1.32,.68,.43,.32,.16,.085,.039,gold);
  }
  stroke(2.7,1.82,.67,.51,.18,.11,.04,.019,cream);
  stroke(.94,1.41,.91,-.55,.35,.1,.06,.027,cyan);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide,
    transparent:true,opacity:.84,depthWrite:false,forceSinglePass:true}));
  m.visible=false;m.name='Whirlwind';return m;
}

// Share the fitted robot geometry. Each echo keeps the animated elbow,
// wrist, finger and ankle transforms, trailing the positive-Y spin.
function limbEchoes(scene){
  const root=new T.Group(),parts=[],turn=new T.Matrix4(),relative=new T.Matrix4();
  const spread=new T.Matrix4(),local=new T.Matrix4();
  root.name='Spin echoes';root.visible=false;scene.add(root);
  function bind(){
    const robot=scene.getObjectByName('Joelbot');
    robot?.traverse(o=>{
      const match=/^(Left|Right)(Arm|Elbow|Wrist|FingerFront|FingerBack|Thumb|Boot|Knee) shell$/.exec(o.userData.name);
      if(!match)return;
      const boot=match[2]==='Boot'||match[2]==='Knee';
      o.traverse(source=>{
        if(!source.isMesh)return;
        const mat=source.material.clone();
        mat.transparent=true;mat.depthWrite=false;mat.forceSinglePass=true;
        const copies=new T.InstancedMesh(source.geometry,mat,2);
        copies.frustumCulled=false;
        root.add(copies);parts.push({source,copies,boot,side:match[1]==='Left'?1:-1});
      });
    });
  }
  return (p,strength)=>{
    root.visible=strength>.02;
    if(!root.visible)return;
    if(!parts.length)bind();
    if(!parts.length)return;
    root.position.set(p.x,p.y,p.z);
    local.makeTranslation(-p.x,-p.y,-p.z);
    for(const {source,copies,boot,side} of parts){
      source.updateWorldMatrix(true,false);
      copies.visible=source.visible;
      copies.material.opacity=.86*strength;
      relative.multiplyMatrices(local,source.matrixWorld);
      for(let i=0;i<2;i++){
        const lag=(boot ? .91 : .69)*(i+1)*strength;
        // Stretch the whole chain in one frame so the joint seams
        // stay together. Fan the shoes farther out than the wrists.
        const width=1+strength*(boot ? .8+.34*i : .43+.18*i);
        spread.makeScale(width,1,width);
        const reach=strength*side*(boot ? .28+.08*i : .06);
        spread.setPosition(reach*Math.cos(p.face),strength*(boot ? .04+.09*i : .23-.39*i),-reach*Math.sin(p.face));
        turn.makeRotationY(-lag).multiply(spread).multiply(relative);
        copies.setMatrixAt(i,turn);
      }
      copies.instanceMatrix.needsUpdate=true;
    }
  };
}

// Mesh origins are the axis of the sweep and the leading end of each wake.
export function moveTrails(scene,makeFallback){
  const up=new T.Vector3(0,1,0),aft=new T.Vector3();
  const sweep=whirlwind(),echo=limbEchoes(scene);scene.add(sweep);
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
    const {heading,sweepOut,flare,roll}=pose;
    echo(p,sweepOut);
    sweep.visible=sweepOut>.01;
    if(sweep.visible){
      // The attack clock pauses during a hold. Breathe every three
      // extra rotations without extending the attack or its recovery.
      const phase=(s.extraTurns||0)*Math.PI*2/3;
      const dip=.5-.5*Math.cos(phase);
      const size=Math.sqrt(sweepOut)*(.74+.26*flare);
      sweep.position.set(p.x,p.y+.79-.10*dip,p.z);
      sweep.rotation.set(.07,heading,.13+.05*Math.sin(phase),'YXZ');
      sweep.scale.set(size*(1-.18*dip),size*(1-.47*dip),size*(1-.18*dip));
    }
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
