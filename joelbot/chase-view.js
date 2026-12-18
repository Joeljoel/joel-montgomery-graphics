import {loadCrawler} from './crawler-art.js?v=0.385.0-dev';
import {bossFace} from './boss-face.js?v=0.337.0-dev';
// COMBAT-TEST 03 view: the lumbering Filter Works claw-arm robot, corridor dressing (start line, distance chevrons, exit arch)
// and the claw-swing warning zone. Reads chase.js state only. Local +z is the direction the robot drags itself (toward the exit).
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ball,ring} from './models.js?v=0.213.0-dev';

const smooth=u=>u*u*(3-2*u),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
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
  const upper=group(shoulder);rod(upper,maroon,0,-1.1,0,.42,2.2);          // hangs down along -y; rotated forward by the pose
  const elbow=group(shoulder,0,-2.2,0);ball(elbow,yellow,0,0,0,.52);
  rod(elbow,maroon2,0,-1.0,0,.36,2.0);
  const wrist=group(elbow,0,-2.0,0);
  ball(wrist,maroon,0,0,0,.5);
  const pincers=[-1,1].map(k=>{
    const g=new T.Mesh(new T.TorusGeometry(.95,.27,8,18,Math.PI*1.05),new T.MeshPhongMaterial({color:yellow,shininess:30}));
    g.castShadow=true;wrist.add(g);return {g,k};
  });
  for(let i=0;i<3;i++)box(wrist,dark,0,.1-i*.2,.4,.7,.1,.05).rotation.z=.5;
  return {shoulder,elbow,wrist,pincers};
}
export function chaseEffects(scene,station,finish){
  if(!station)return ()=>{};
  const pad=station.pad,top=station.topZ,bot=station.botZ,h=pad.h;
  // Corridor dressing (visual only): start line, chevrons every 12 units, edge curbs, exit arch.
  const dress=group(scene);
  const startZ=station.startZ;
  box(dress,0xfff2c0,pad.x,h+.03,startZ,pad.w-.4,.04,.5);
  for(const s of [-1,1])box(dress,0xfff2c0,pad.x+s*(pad.w/2-.5),h+.9,startZ,.18,1.8,.18);   // start posts, lane stays clear
  for(let z=startZ+12;z<station.exitZ-6;z+=12){
    for(const dx of [-.9,0,.9]){const m=box(dress,0xffb521,pad.x+dx*1.5,h+.03,z,1.3,.04,.28);m.rotation.y=dx>0?.6:dx<0?-.6:0;m.position.z=z+Math.abs(dx)*-.5}
  }
  for(const s of [-1,1]){box(dress,0x6a5a70,pad.x+s*(pad.w/2-.12),h+.12,(top+bot)/2,.24,.24,pad.d)}
  const arch=group(dress,pad.x,h,station.exitZ+2.5);
  for(const s of [-1,1])box(arch,0x2fd49c,s*(pad.w/2-.3),2.2,0,.6,4.4,.6,.1);
  box(arch,0x2fd49c,0,4.4,0,pad.w,.7,.6,.1);
  sign(arch,'EXIT · SAFE',6,1.3,'#0f7a55','#fff6d9').position.set(0,4.4,.4);
  const exitFloor=box(dress,0x2fd49c,pad.x,h+.03,station.exitZ,pad.w-.4,.04,.6);
  // The robot.
  const root=group(scene);
  const body=group(root);
  const legs=[];
  for(const [x,z] of [[-2.3,-1.7],[2.3,-1.7],[-2.3,1.6],[2.3,1.6]]){
    const leg=group(body,x,0,z);box(leg,maroon2,0,.5,0,.95,1.0,1.0,.2);box(leg,yellow,0,.1,.1,1.3,.26,1.4,.1);legs.push(leg);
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
  const head=group(dome,0,1.0,1.0);
  const glass=part(head,new T.SphereGeometry(1,24,16).scale(1.15,.8,.9),dark,0,0,0);
  glass.name='Boss chase visor';
  let display=bossFace(glass,'chase',.225,.38);
  // Open service bay on the front hull: dark opening with warm strips.
  box(hull,dark,0,.95,2.46,1.8,.8,.12);
  const L=arm(body,-1),R=arm(body,1);
  const zone=part(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.0,depthWrite:false}),0,0,0);
  zone.rotation.x=-Math.PI/2;zone.castShadow=false;zone.visible=false;
  const zoneEdge=part(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.0,depthWrite:false}),0,0,0);
  zoneEdge.rotation.x=-Math.PI/2;zoneEdge.castShadow=false;zoneEdge.visible=false;
  root.traverse(m=>{if(m.isSprite)m.castShadow=false});
  let requested=false,crawler=null;
  function poseBackup(t,b,mode,g,pull,asleep,waking){
    // Gait: alternate which claw is planted. During a pull the planted arm drags the body, the other reaches ahead.
    const phase=Math.floor(b.planted)%2?1:-1;
    let aL=0,aR=0,zL=-.15,zR=.15,openL=.3,openR=.3,bob=0,lean=0,sink=0;
    if(asleep){aL=aR=.5;bob=-.1*(1-waking)+.04*Math.sin(t*3);sink=.25*(1-waking)}
    else if(mode==='drag'||mode==='stagger'){
      const e=smooth(pull),planted=phase>0?'R':'L';
      const reach=1.45-0.0,back=.15;
      const dragA=reach-(reach-back)*e,swingA=back+(reach-back)*smooth(clamp(g*1.6));
      if(planted==='R'){aR=dragA;aL=swingA}else{aL=dragA;aR=swingA}
      if(mode==='stagger'){aL=aR=.9;openL=openR=.9;lean=-.1}
      bob=pull<1?.16*Math.sin(pull*Math.PI):0;lean=lean||.12*Math.sin(pull*Math.PI);
    }else if(mode==='tele'||mode==='swing'){
      const s=b.side,k=mode==='tele'?smooth(clamp(b.swingT/station.t.TELE)):1;
      const sw=mode==='swing'?smooth(clamp(b.swingT/station.t.SWING)):0;
      const a=-1.0*k+(1.55+1.0)*sw;
      if(s>0){aR=a;zR=.15+.5*k*(1-sw);openR=.9*(1-sw)+.3;aL=.5}else{aL=a;zL=-.15-.5*k*(1-sw);openL=.9*(1-sw)+.3;aR=.5}
      lean=-.12*k+.25*sw;bob=.1*sw;
    }
    body.position.y=bob-sink;body.rotation.x=lean;
    const setArm=(A,a,z,open)=>{A.shoulder.rotation.x=a;A.shoulder.rotation.z=z;A.elbow.rotation.x=-.3-.25*a;
      for(const {g:pg,k} of A.pincers){pg.rotation.set(0,0,k>0?Math.PI*.5-open*.8:Math.PI*1.45+open*.8);pg.position.set(k*.2,-.5,.1)}};
    setArm(L,aL,zL,openL);setArm(R,aR,zR,openR);
    legs.forEach((l,i)=>{l.position.y=.18*Math.max(0,Math.sin(t*5+i*1.6))*(mode==='drag'?1:0);l.rotation.x=.12*Math.sin(t*5+i*1.6)*(mode==='drag'?1:.2)});
  }
  return t=>{
    dress.visible=root.visible=station.active;
    if(!station.active){zone.visible=zoneEdge.visible=false;return}
    const b=station.boss,mode=b.mode,gait=b.gait,cyc=station.t.PULL+station.t.REST,g=(gait%cyc)/cyc;
    const pull=clamp((gait%cyc)/station.t.PULL),asleep=station.state==='countdown';
    const waking=station.state==='countdown'?clamp(station.stateT/station.t.COUNT):1;
    root.position.set(b.x,b.y,b.z);
    if(!requested){
      requested=true;
      loadCrawler(root,body,station,finish,art=>{crawler=art;display=art.display});
    }
    if(crawler)crawler.update(t);
    else poseBackup(t,b,mode,g,pull,asleep,waking);
    // Eyes: dim while dormant, amber when hunting, red during the swing warning.
    display.faceColor.value.setHex(asleep&&waking<1?0x7a6a30:mode==='tele'||mode==='swing'?0xff4a2a:0xffd23a);
    display.faceOpen.value=asleep?.4+.6*waking:1;
    // Claw swing warning zone (world-fixed rectangle across the corridor).
    const z=b.zone;zone.visible=zoneEdge.visible=!!z&&(mode==='tele'||mode==='swing');
    if(zone.visible){
      const len=z.z1-z.z0,c=(z.z0+z.z1)/2,k=mode==='tele'?clamp(b.swingT/station.t.TELE):1;
      zone.position.set(pad.x,h+.05,c);zone.scale.set(pad.w-.6,len,1);zone.material.opacity=.18+.3*Math.abs(Math.sin(t*(8+14*k)));
      zoneEdge.position.set(pad.x,h+.06,z.z0);zoneEdge.scale.set(pad.w-.6,.35,1);zoneEdge.material.opacity=.9;
    }
    exitFloor.visible=true;
  };
}
