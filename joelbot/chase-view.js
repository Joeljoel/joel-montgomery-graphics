import {bossPlate} from './boss-rigid-geometry.js?v=0.1156.0-dev';
import {serviceBay} from './chase-bay.js?v=0.1513.0-dev';
import {amberSpill} from './chase-amber.js?v=0.409.0-dev';
import {oilSpill} from './chase-oil.js?v=0.589.0-dev';
import {loadCrawler} from './crawler-art.js?v=0.1513.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';
// COMBAT-TEST 03 view: the lumbering Filter Works claw-arm robot, corridor dressing (start line, distance chevrons, service deck)
// and the claw-swing warning zone. Reads chase.js state only. Local +z is the direction the robot drags itself (toward the exit).
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ball,ring} from './models.js?v=0.1567.0-dev';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const maroon=0x7a2d4d,maroon2=0x5c2038,cream=0xe9d6ad,yellow=0xf2b81a,dark=0x1b1626,teal=0x2e8a8a;
function sign(scene,text,w,h,bg,fg){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;x.font='900 italic '+Math.round(c.height*.5)+'px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(text,c.width/2,c.height/2+4,c.width-30);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const m=part(scene,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),0,0,0);m.castShadow=false;return m;
}
function arm(parent,s){
  const shoulder=group(parent,s*2.9,2.7,.7);
  ball(shoulder,yellow,0,0,0,.62);
  const upper=group(parent);rod(upper,maroon,0,-.5,0,.42,1);
  const elbow=group(parent);ball(elbow,yellow,0,0,0,.52);
  const rodEnd=group(parent);rod(rodEnd,maroon2,0,-.5,0,.36,1);
  const wrist=group(parent);
  wrist.scale.x=.76;ball(wrist,maroon,0,0,0,.5);
  const pincers=[-1,1].map(k=>{
    const g=new T.Mesh(new T.TorusGeometry(.95,.27,8,18,Math.PI*1.05),new T.MeshPhongMaterial({color:yellow,shininess:30}));
    g.castShadow=true;wrist.add(g);return {g,k};
  });
  for(let i=0;i<3;i++)box(wrist,dark,0,.1-i*.2,.4,.7,.1,.05).rotation.z=.5;
  return {shoulder,upper,rodEnd,elbow,wrist,pincers};
}
// opts.campaign (v0.414, works-chase-view.js): no corridor dressing, amber drum or service deck; the caller
// owns visibility. The playground demo passes no options and is unchanged.
export function chaseEffects(scene,station,finish,opts={}){
  if(!station)return ()=>{};
  const campaign=!!opts.campaign;
  const pad=station.pad,top=station.topZ,bot=station.botZ,h=pad.h;
  // Corridor dressing (visual only): start line, chevrons every 12 units, edge curbs, service deck.
  const dress=group(scene);
  const startZ=station.startZ;
  if(!campaign)box(dress,0xfff2c0,pad.x,h+.03,startZ,pad.w-.4,.04,.5);
  // Only the two decorative starting flags telescope on go. The
  // stationary lane, curbs and painted line are never transformed.
  const posts=campaign?[]:[-1,1].map(s=>box(dress,0xfff2c0,pad.x+s*(pad.w/2-.5),h+.9,startZ,.18,1.8,.18));
  for(let z=startZ+12;!campaign&&z<station.exitZ-6;z+=12){
    for(const dx of [-.9,0,.9]){const m=box(dress,0xffb521,pad.x+dx*1.5,h+.03,z,1.3,.04,.28);m.rotation.y=dx>0?.6:dx<0?-.6:0;m.position.z=z+Math.abs(dx)*-.5}
  }
  if(!campaign)for(const s of [-1,1]){box(dress,0x6a5a70,pad.x+s*(pad.w/2-.12),h+.12,(top+bot)/2,.24,.24,pad.d)}
  let deck;
  // The robot.
  const root=group(scene);
  const body=group(root);
  // Hidden presentation roots are not submitted by the colour or shadow
  // passes. Visible rigs keep the ordinary update; explicit world-matrix
  // queries still use updateWorldMatrix and are unaffected.
  for(const rig of [root,body])rig.updateMatrixWorld=function(force){
    if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force);
  };

  const legs=[];
  for(const [x,z] of [[-2.3,-1.7],[2.3,-1.7],[-2.3,1.6],[2.3,1.6]]){
    const leg=group(body,x,0,z);part(leg,bossPlate(.95,1.0,1.0,.2),maroon2,0,.5,0);part(leg,bossPlate(1.3,.26,1.4,.1),yellow,0,.1,.1);legs.push(leg);
  }
  const hull=group(body);
  box(hull,maroon,0,1.7,0,5.6,1.7,4.8,.4);
  box(hull,yellow,0,1.45,2.42,4.4,1.0,.2,.08);
  for(let i=-3;i<=3;i++)box(hull,dark,i*.6,1.45,2.55,.22,1.1,.06).rotation.z=.6;
  box(hull,maroon2,0,2.6,0,5.8,.3,5.0,.1);
  const dome=group(hull,0,2.6,.2);
  ball(dome,cream,0,.5,0,2.5,1.2,2.0);
  const tank=group(hull,0,3.5,-1.5);
  rod(tank,cream,0,.5,0,.95,1.5);for(const y of [.2,.6,1.0])rod(tank,teal,0,y,0,.97,.18);
  for(const s of [-1,1]){const p=new T.Mesh(new T.TorusGeometry(.9,.15,8,16,Math.PI),new T.MeshPhongMaterial({color:dark}));p.position.set(s*.7,1.2,0);p.rotation.set(0,Math.PI/2,0);tank.add(p)}
  const head=group(hull,0,3.46,1.35);
  const glass=part(head,new T.SphereGeometry(1,24,16).scale(1.0,.92,.95),dark,0,.135,.125);
  glass.name='Boss chase visor';
  let display=bossFace(glass,'chase',.375,.345);
  // Open service bay on the front hull: dark opening with warm strips.
  box(hull,dark,0,.95,2.46,1.8,.8,.12);
  function barrel(d,colour,trim,badge){
    const prop=group(dress,d.x,h,d.z),low=group(prop);
    rod(low,colour,0,.72,0,.55,1.4);
    for(const y of [.08,.36,1.06,1.36])rod(low,y<.2||y>1.3?0x78838f:trim,0,y,0,.59,.1);
    ball(low,trim,0,.72,.539,.31,.31,.048);
    ball(low,badge,0,.69,.584,.14,.18,.034);
    return {prop,low,install(parts){
      low.visible=false;
      for(const m of parts){m.castShadow=true;prop.add(m)}
    }};
  }
  const oil=campaign?{prop:group(dress)}:barrel(station.oil,0x263348,yellow,dark);
  const sludge=campaign?null:barrel(station.amber,0xee7615,0x462e37,0xffbc28);
  let spill,stick;
  const L=arm(body,-1),R=arm(body,1);
  const zone=part(scene,new T.PlaneGeometry(1,1,30,1),new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.0,depthWrite:false}),0,0,0);
  zone.rotation.x=-Math.PI/2;zone.castShadow=false;zone.visible=false;
  const zoneEdge=part(scene,new T.PlaneGeometry(1,1,30,1),new T.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.0,depthWrite:false}),0,0,0);
  zoneEdge.rotation.x=-Math.PI/2;zoneEdge.castShadow=false;zoneEdge.visible=false;
  // Curve both warning strips once. The forearm leads into the hooks.
  for(const strip of [zone,zoneEdge]){
    const p=strip.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=clamp(p.getX(i)*(pad.w-.48)/station.span,-1,1);
      p.setY(i,p.getY(i)*(strip===zone?3.41:.14)+station.arcZ(0)-station.arcZ(u));
    }
  }
  // Sweep markers follow the projected cutting arc. Keep the curved
  // field behind them, since the moving hooks cover a strip, not a disc.
  const ticks=[];
  if(campaign)for(const color of [0xff6419,0x69faff]){
    const mesh=new T.InstancedMesh(new T.RingGeometry(.85,1,36),
      new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}),5);
    mesh.name='Sweep timing';mesh.visible=false;mesh.frustumCulled=false;
    scene.add(mesh);ticks.push(mesh);
  }
  const stamp=new T.Object3D();stamp.rotation.x=-Math.PI/2;
  root.traverse(m=>{if(m.isSprite)m.castShadow=false});
  let requested=false,crawler=null;
  const dir=new T.Vector3(),down=new T.Vector3(0,-1,0);
  function link(mesh,a,b){
    dir.subVectors(b,a);mesh.position.copy(a);mesh.scale.y=dir.length();
    mesh.quaternion.setFromUnitVectors(down,dir.normalize());
  }
  function poseBackup(t,b){
    hull.position.y=b.heave;hull.rotation.set(b.lean,b.twist,b.bank);
    for(const w of station.arms){
      const a=w.side>0?R:L;
      a.elbow.position.set(w.ex,w.ey,w.ez);
      a.wrist.position.set(w.x,w.y,w.z);
      a.wrist.rotation.set(w.pitch,w.yaw,0,'YXZ');
      link(a.upper,a.shoulder.position,a.elbow.position);
      link(a.rodEnd,a.elbow.position,a.wrist.position);
      for(const {g,k} of a.pincers){
        g.rotation.z=k>0?Math.PI*.5-w.open:Math.PI*1.45+w.open;
        g.position.set(-k*.15,-.5,0);
      }
    }
    legs.forEach((l,i)=>{l.position.y=.18*Math.max(0,Math.sin(t*5+i*1.6))*(b.mode==='drag'?1:0)});
  }
  // One short-lived spray per bite. Keep it in deck space when the
  // chassis accelerates away. Nothing is added to the playable floor.
  const grit=new T.InstancedMesh(new T.OctahedronGeometry(.055),new T.MeshBasicMaterial({color:0xffdc95}),12);
  grit.frustumCulled=false;grit.visible=false;scene.add(grit);
  const chip=new T.Object3D();
  function scuff(b){
    const age=b.gait%(station.t.PULL+station.t.REST);
    grit.visible=b.mode==='drag'&&b.pulling&&age<.28;
    if(!grit.visible)return;
    const w=station.arms[b.planted%2],u=age/.28;
    for(let i=0;i<12;i++){
      const az=i*2.4,r=.08+u*(.32+i*.029);
      chip.position.set(b.x+w.x+r*Math.cos(az),h+.04+(1+i%4*.19)*u*(1-u),b.pin+(i%2?.26:-.26)+r*Math.sin(az));
      chip.scale.setScalar(1-u);chip.updateMatrix();grit.setMatrixAt(i,chip.matrix);
    }
    grit.instanceMatrix.needsUpdate=true;
  }
  const tick=t=>{
    dress.visible=root.visible=station.active;
    if(campaign)root.rotation.y=station.boss.yaw||0;
    for(const mesh of ticks)mesh.visible=false;
    if(!station.active){grit.visible=zone.visible=zoneEdge.visible=false;return}
    const b=station.boss,mode=b.mode,asleep=station.state==='countdown';
    const raised=asleep?T.MathUtils.smoothstep(station.t.COUNT-station.stateT,0,.38):0;
    for(const p of posts){p.visible=raised>0;p.scale.y=raised;p.position.y=h+.9*raised}
    scuff(b);
    const waking=station.state==='countdown'?clamp(station.stateT/station.t.COUNT):1;
    root.position.set(b.x,b.y,b.z);
    if(!requested){
      requested=true;spill=oilSpill(dress,station,oil.prop,oil.low,finish);
      stick=campaign?()=>{}:amberSpill(dress,station,sludge,finish);
      loadCrawler(root,body,station,finish,art=>{crawler=art;display=art.display;tick.crawler=art;
        oil.install?.(art.drum);sludge?.install(art.amberDrum);});
    }
    if(mode==='frozen')t=0;
    if(crawler)crawler.update(t);
    else poseBackup(t,b);
    spill(crawler?.head||head,crawler?.drum);
    stick(crawler?.amberDrum);
    // Eyes: dim while dormant, amber when hunting, red during the swing warning.
    display.faceColor.value.setHex(asleep&&waking<1?0x7a6a30:mode==='tele'||mode==='swing'?0xff4a2a:0xffd23a);
    const slick=station.oil;
    const blinded=mode==='blind'&&slick.age-slick.flight>.095&&slick.age-slick.flight<slick.wild+.65*slick.whirl;
    display.faceOpen.value=blinded?-1:asleep?.4+.6*waking:1;
    // Claw swing warning zone (world-fixed arc across the corridor).
    const z=b.zone;zone.visible=zoneEdge.visible=!!z&&(mode==='tele'||mode==='swing');
    if(zone.visible){
      const len=z.z1-z.z0,c=(z.z0+z.z1)/2,k=mode==='tele'?clamp(b.swingT/station.t.TELE):1;
      for(let j=0;j<ticks.length;j++){
        const mesh=ticks[j];mesh.visible=true;
        for(let i=-2;i<=2;i++){
          const u=i*.5;
          stamp.position.set(u*station.span,h+.082+.004*j,z.end+station.arcZ(u)+.45);
          stamp.scale.setScalar(j?.78*(1-.88*k):.83);
          stamp.updateMatrix();mesh.setMatrixAt(i+2,stamp.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
      zone.position.set(pad.x,h+.063,c);zone.scale.set(z.width,len/3.41,1);zone.material.opacity=.18+.3*Math.abs(Math.sin(t*(8+14*k)));
      zoneEdge.position.set(pad.x,h+.07,z.z0);zoneEdge.scale.set(z.width,1,1);zoneEdge.material.opacity=.9;
    }
    if(!campaign){if(!deck)deck=serviceBay(dress,station,sign);deck(root,body)}
    tick.display=display;
    if(mode==='aim'||mode==='ice')display.faceColor.value.setHex(0xff3912);
    if(mode==='frozen'||mode==='ice'&&station.end.time>5.1)display.faceOpen.value=-1;
  };
  Object.assign(tick,{root,dress,body,oilProp:oil.prop,arms:{L,R},hull});
  return tick;
}
