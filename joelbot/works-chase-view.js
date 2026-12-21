// v0.414 Filter Works milestone 2 view: the campaign crawler (the verified chase rig through chaseEffects in
// campaign mode, laid on a pad frame along the coolant catwalk), the burst guard-room door, the hinged
// rail-edge grating, the transfer pipe's OUT end cap, telescoping grab stages, claw scrapes and wet drips.
// Reads works-chase.js and greybox breach state only; nothing here decides gameplay.
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.10.0';
import {chaseEffects} from './chase-view.js?v=0.564.0-dev';
import {serviceBay,bayCamera} from './chase-bay.js?v=0.564.0-dev';

// v0.415 finale camera: the demo's five-shot bay camera, solved in the arena pad frame and mapped back.
let finale=null;
const padCam=new T.PerspectiveCamera(),qFrame=new T.Quaternion(),qInv=new T.Quaternion(),vTmp=new T.Vector3();
export function worksFinaleCamera(camera,d,player,time){
  const A=d.works?.chase?.arena;
  if(!finale||!A)return;
  const m=d.works.chase,b=m.st.boss;
  if(m.holding||m.state==='grab'){
    const origin=d.origin+d.works.site.dx,dz=d.works.site.dz,t=m.t;
    const blend=(a,c,k)=>a+(c-a)*k,phase=(start,duration)=>ease((t-start)/duration);
    const eye=(x,y,z,u,v,w,k=1)=>{
      const q=camera.quaternion.clone();
      camera.position.lerp(vTmp.set(origin+x,y,dz+z),k);
      camera.lookAt(origin+u,v,dz+w);
      camera.quaternion.slerp(q,1-k);
    };
    const tall=camera.aspect<.85;
    if(m.state==='breach'){
      const s=phase(0,.99),a=phase(.07,.08)*(1-phase(.15,.31));
      eye(85+11*s,23.6+.9*s-.24*a,-8.25,77+8*s,22.38-.83*s,-10.65,phase(0,.17)*(1-phase(2.54,.61)));
    }else if(m.state==='grab'){
      const g=m.grab,u=phase(.55,.8),h=player.y;
      const j=g?.stage==='floor'?.16*Math.sin(g.age*62)*Math.exp(-g.age*11):0;
      const lift=Math.max(0,23.1-h);
      eye(141.83,blend(25.7,23.83-lift*.67,u)+j,blend(-8.1,tall?-6.85:-7.34,u),
          blend(135.7,138.47,u),blend(22.14,23.71-.86*lift,u),-11.07,phase(0,.55));
    }else if(m.state==='breakout'){
      const retreat=phase(.05,.86),fling=phase(1.08,.89),strike=phase(1.96,.66);
      const q=Math.max(0,t-1.34),shock=t<1.34?0:.26*Math.cos(q*50)*Math.max(0,1-q/.33)**2;
      if(t<1.19){
        eye(141.83-3.2*retreat,23.83+1.35*retreat,tall?-6.85:-7.34,138.47,23.71-.87*retreat,-11.07-6.22*retreat);
      }else if(t<2.42){
        const pan=phase(1.54,.88),fall=phase(1.95,.47);
        eye(155.52+3.55*pan,23.84+.57*fling-shock,-18.45-.85*pan,
          143.7+10.48*pan,22.95+.61*fling-2.44*fall,-18.41+4.73*pan);
      }else if(t<3.88){
        eye(142.18,22.44+.44*strike,-7.28,139.68,23.72-.51*strike,-14.58);
      }else{
        const u=phase(4.0,1.92),k=1-phase(6.02,.84);
        eye(154.48-5.85*u,24.29+1.7*Math.sin(Math.PI*u),-18.6+8.73*phase(4.08,1.38),
          b.z,22.33,-10.65-b.x,k);
      }
    }
    return;
  }
  // Keep the normal camera and player bearing. Retract only if the
  // already scenery-tested boom would enter the moving hull.
  if(A.active&&A.state!=='freeze'&&A.state!=='frozen'){
    const eye=camera.position,dx=eye.x-player.x,dz=eye.z-player.z;
    const x=d.origin+d.works.site.dx+b.z-player.x,z=d.works.site.dz-10.65-b.x-player.z;
    const l=Math.hypot(dx,dz)||.001,along=(dx*x+dz*z)/l,cross=(dx*z-dz*x)/l;
    const now=Math.min(.12,Math.max(0,time-(finale.at??time)));
    let reach=l;
    if(along>0&&Math.abs(cross)<3.68&&player.y<25.15){
      const entry=along-Math.sqrt(3.68**2-cross**2);
      if(entry<l&&player.y+.9+(eye.y-player.y-.9)*Math.max(0,entry)/l<25.38)
        reach=Math.min(l,Math.max(1.45,entry-.19));
    }
    if(finale.at<=time&&now<.12&&finale.reach<reach)
      reach=reach+(finale.reach-reach)*Math.exp(-10*now);
    finale.at=time;finale.reach=reach;
    if(reach<l)eye.lerp(vTmp.set(player.x,player.y+.9,player.z),1-reach/l);
  }else finale.at=undefined;
  if(A.state!=='freeze')return;

  const f=finale.frame2;f.updateWorldMatrix(true,false);
  f.getWorldQuaternion(qFrame);qInv.copy(qFrame).invert();
  padCam.aspect=camera.aspect;
  padCam.position.copy(camera.position);f.worldToLocal(padCam.position);
  padCam.quaternion.copy(qInv).multiply(camera.quaternion);
  const p=f.worldToLocal(vTmp.copy(player));
  bayCamera(padCam,A.st,p);
  camera.position.copy(padCam.position);f.localToWorld(camera.position);
  camera.quaternion.copy(qFrame).multiply(padCam.quaternion);
  // The demo's long-corridor framing can sit beyond the arena's east wall; keep the lens in the room.
  const box=d.works.arena413?.camera;
  // Stay in front of the east catwalk (x173.4, deck y27.35) and below it.
  if(box){const c=camera.position,m=.4;c.x=Math.min(box.x1-2.8,Math.max(box.x0+m,c.x));c.z=Math.min(box.z1-m,Math.max(box.z0+m,c.z));c.y=Math.min(26.6,c.y)}
}
function sign(parent,text,w,h,bg,fg){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;x.font='900 '+Math.round(c.height*.5)+'px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(text,c.width/2,c.height/2+4,c.width-30);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const m=part(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),0,0,0);m.castShadow=false;return m;
}

const navy=0x22385a,navyDark=0x172a45,steel=0x8ea6b8,yellow=0xffbc20,black=0x1d2128,glass=0x9fe3ff;
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);

export function worksChaseView(live,d,finish,{nozzle,rim}={}){
  const w=d.works,B=w.breach;
  if(!B)return ()=>{};
  w.chase??=globalThis.createWorksChase?.(d,w);
  const M=w.chase;
  if(!M)return ()=>{};
  const st=M.st,ZC=M.frame.ZC;
  // Pad frame: local x across the catwalk, local z along it (room x).
  const frame=group(live,0,0,ZC);frame.rotation.y=Math.PI/2;frame.name='Catwalk chase frame';
  const fx=chaseEffects(frame,st,finish,{campaign:true});
  // ---------- v0.415 arena finale: the demo service bay on the arena pad frame ----------
  const A2=M.arena;
  const frame2=group(live,0,0,A2?w.breach.finale.ZC:0);frame2.rotation.y=Math.PI/2;frame2.name='Arena coolant frame';
  const kit={loaded:false,burst:false};
  const bay=A2?serviceBay(frame2,A2.st,sign,kit):null;
  finale={frame2};
  // Supercooled coolant main: a distinct frosted line from the port, up the east wall, hazard-banded and
  // labelled. Not the transfer pipe and not its end cap. Plus the back-wall hatch the arrivals come from.
  if(A2){
    const E=A2.st.end,px=E.pipeZ,pz=w.breach.finale.ZC-E.pipeX,cold=0xbfefff,frost=new T.MeshPhongMaterial({color:0x7fd8ff,transparent:true,opacity:.55,shininess:100,depthWrite:false});
    const main=kit.fallback=group(live);
    const r=.62;
    const run=[[px+1.9,19.78,pz],[174.2,19.78,pz],[174.2,29,pz],[174.2,29,-12]];
    for(let i=0;i<run.length-1;i++){
      const [a,b]=[run[i],run[i+1]],va=new T.Vector3(...a),vb=new T.Vector3(...b),len=va.distanceTo(vb);
      const m=part(main,new T.CylinderGeometry(r,r,len,20,1,true),frost,0,0,0);
      m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());m.castShadow=false;m.renderOrder=2;
      const core=part(main,new T.CylinderGeometry(r*.55,r*.55,len,12),0x1aa3e8,0,0,0);core.position.copy(m.position);core.quaternion.copy(m.quaternion);
      for(let u=.6;u<len-.3;u+=1.6){const band=part(main,new T.CylinderGeometry(r+.07,r+.07,.22,20),u%3.2<1.6?0xffbc20:0x1d2128,0,0,0);band.position.copy(va).lerp(vb,u/len);band.quaternion.copy(m.quaternion)}
    }
    for(const [x,y,z] of run.slice(1,3))part(main,new T.SphereGeometry(r+.08,16,10),cold,x,y,z);
    const lab=sign(main,'❄ SUPERCOOLED COOLANT · DANGER',6.4,.9,'#0b3a66','#d8fbff');lab.position.set(175.1,26.2,pz+.4);lab.rotation.y=-Math.PI/2;
    const lab2=sign(main,'BOSS-RATED PORT · DO NOT STRIKE',4.2,.6,'#ffbc20','#1d2128');lab2.position.set(175.1,24.9,pz+.4);lab2.rotation.y=-Math.PI/2;
    for(const [hx,hz] of w.breach.hatches){
      const h=group(live,hx,20,hz+.1);
      box(h,black,0,.8,0,2.2,1.6,.2);box(h,navyDark,0,1.7,.12,2.6,.22,.3);box(h,navyDark,-1.2,.8,.12,.22,1.8,.3);box(h,navyDark,1.2,.8,.12,.22,1.8,.3);
      for(let k=0;k<5;k++)box(h,steel,-.8+k*.4,.8,.15,.06,1.4,.06);
      for(let k=0;k<6;k++)box(h,k%2?black:yellow,-1.1+k*.44,1.95,.2,.44,.16,.05);
      bake(h);
    }
  }
  // ---------- guard-room door burst ----------
  const door=w.arena,dx0=door.x-d.origin-w.site.dx,dz0=door.z-w.site.dz,dw=door.d,dh=door.h-(door.h-door.thickness);
  const shards=[];
  for(let i=0;i<8;i++){
    const g=group(live,dx0,0,dz0);
    const sw=dw/2,sh=(door.h-20)/4;
    box(g,navy,0,0,0,.5,sh*.95,sw*.95);
    for(let k=0;k<3;k++)box(g,k%2?black:yellow,.27,-sh*.3+k*sh*.3,0,.04,sh*.28,sw*.9);
    bake(g);g.visible=false;
    shards.push({g,ox:0,oy:20+sh*(i>>1)+sh/2,oz:(i%2?1:-1)*sw/2,vx:5+((i*7)%5),vy:2+(i%4)*1.3,vz:((i*3)%5-2)*.9,spin:(i%3-1)*6+2,sh});
  }
  const hinge=group(live,dx0+.4,0,dz0);hinge.visible=false;
  for(const s of [-1,1]){box(hinge,navyDark,0,24,s*(dw/2-.1),.3,2.2,.25).rotation.y=s*.7;box(hinge,yellow,.1,28.5,s*(dw/2-.1),.3,1.4,.22).rotation.y=-s*.5}
  bake(hinge);
  // ---------- hinged rail-edge grating (transparent, framed) ----------
  const panels=B.panels.map(b=>{
    const x0=b.x0,x1=b.x1,len=b.hinge-20,wd=x1-x0;
    const pivot=group(live,(x0+x1)/2,b.kind2==='riser'?20:b.hinge,-6.29);
    const leaf=group(pivot,0,b.kind2==='riser'?len:0,0);
    const body=group(leaf);
    box(body,navyDark,0,-len+.12,0,wd,.24,.16);box(body,navyDark,0,-.12,0,wd,.24,.16);
    for(const s of [-1,1])box(body,navyDark,s*(wd/2-.1),-len/2,0,.2,len,.16);
    for(let x=-wd/2+.6;x<wd/2-.3;x+=.6)box(body,steel,x,-len/2,0,.05,len-.3,.05);
    for(let y=-1.2;y>-len+.4;y-=1.2)box(body,steel,0,y,0,wd-.3,.05,.05);
    box(body,yellow,0,-len+.05,0,wd,.1,.18);
    bake(body);
    const pane=part(leaf,new T.BoxGeometry(wd-.35,len-.4,.03),new T.MeshPhongMaterial({color:glass,transparent:true,opacity:.22,depthWrite:false,shininess:80}),0,-len/2,0);
    pane.castShadow=false;pane.renderOrder=2;
    for(const s of [-1,1])if(b.kind2!=='riser')box(pivot,steel,s*(wd/2-.25),.05,0,.3,.3,.3);
    return {b,pivot,leaf,len};
  });
  const slot=box(live,black,140.75,20.015,-6.29,4.5,.02,.32);
  // ---------- transfer pipe OUT end cap ----------
  const capHome=nozzle?{pos:nozzle.position.clone(),rimPos:rim.position.clone(),rimRot:rim.rotation.clone()}:null;
  const capRest={x:135.4,y:20.62,z:-7.35};
  // Extra discharge once the cap is off: same vertical axis, same drain.
  const gushMat=new T.MeshPhongMaterial({color:0x7fe6ff,transparent:true,opacity:.42,depthWrite:false,shininess:90,side:T.DoubleSide});
  const gush=part(live,new T.CylinderGeometry(1.18,1.42,5.1,24,6,true),gushMat,140,22.6,-13);gush.castShadow=false;gush.visible=false;gush.renderOrder=3;
  const drops=new T.InstancedMesh(new T.SphereGeometry(.09,6,4),new T.MeshBasicMaterial({color:0xbff6ff}),40);
  drops.frustumCulled=false;drops.visible=false;live.add(drops);
  const dummy=new T.Object3D();
  // ---------- claw scrapes (deck) ----------
  const scrapes=new T.InstancedMesh(new T.BoxGeometry(1,.012,1),new T.MeshBasicMaterial({color:0x2a2a30,transparent:true,opacity:.75,depthWrite:false}),32);
  scrapes.frustumCulled=false;frame.add(scrapes);scrapes.renderOrder=1;
  // ---------- telescoping stages for the grab arm ----------
  const stageGeo=[.34,.29,.24,.19].map(r=>new T.CylinderGeometry(r,r,2.3,14,1,false));
  const stageMat=[0x8c2f44,0xb9c4cf,0xffbc20,0xb9c4cf].map(c=>new T.MeshStandardMaterial({color:c,metalness:.6,roughness:.35}));
  let stages=null;
  const up=new T.Vector3(0,1,0),va=new T.Vector3(),vb=new T.Vector3(),axis=new T.Vector3();
  // The campaign barrel and the breakable drum have one shared location,
  // including the first trip past Coolant 2 before the chase is armed.
  const S=M.stations;
  const oilTag=sign(live,'OIL',1.24,.5,'#ffbd18','#101424');
  oilTag.position.set(S.barrelX,22.15,S.barrelZ);
  const padMark=part(live,new T.RingGeometry(.91,1.02,36),new T.MeshBasicMaterial({color:yellow}),S.barrelX,20.048,S.barrelZ);
  padMark.rotation.x=-Math.PI/2;
  const z0=S.decoyZ;
  const ray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffff9e}),42);
  ray.frustumCulled=false;ray.visible=false;live.add(ray);
  // The crushed breaker, torn lintel and water strike use separate launch marks.
  const scrap=Array.from({length:18},(_,i)=>{
    const cabinet=i<6;
    const a=box(live,cabinet?[0x0d9990,0xffe9bc,0xed341e][i%3]:i%2?steel:navy,0,0,0,
      cabinet?.32:.23,cabinet?.21:.31+.28*(i%4),cabinet?.47:.62+.21*(i%3));
    a.visible=false;return a;
  });
  parkAsset('WorksBreach',root=>{
    const nodes={};
    for(const id of ['Portal','Door','Decoy','Beacon','Outlet','Cap','ColdLine','Liquid','Sight']){
      const o=nodes[id]=root.getObjectByName(id);
      if(!o?.isMesh||!o.geometry.attributes.color)return;
      o.castShadow=false;
      if(['Beacon','Liquid','Sight'].includes(id)){
        o.material=new T.MeshBasicMaterial({vertexColors:true});
      }
    }
    Object.assign(kit,nodes,{loaded:true});kit.fallback.visible=false;
    live.userData.forged=true;live.add(root);
    const l=sign(nodes.ColdLine,'❄ SUPERCOOLED',4.22,.82,'#164e94','#eeffff');
    l.position.set(174.82,25.36,-22.48);l.rotation.y=-Math.PI/2;
    nozzle.visible=rim.visible=false;
  },'0.564.0-dev');
  function updateKit(time){
    const pre=M.state==='idle',ready=w.tripped&&!B.done&&(pre||st.oil.phase==='ready');
    const age=M.state==='breakout'?M.t:-10,burst=M.state==='breach'?M.t:-10;
    fx.oilProp.position.set(ZC-S.barrelZ,20,S.barrelX);
    fx.oilProp.scale.setScalar(1.24);
    if(pre)fx.oilProp.visible=ready;
    oilTag.visible=padMark.visible=ready;
    if(ready){oilTag.rotation.y=pre?Math.PI/2:-Math.PI/2;oilTag.position.y=22.14+.047*Math.sin(5*time)}
    if(kit.loaded){
      const intact=!B.doorOpen;
      kit.Door.visible=kit.Decoy.visible=kit.Beacon.visible=intact;
      kit.Beacon.material.color.setScalar(w.tripped&&Math.sin(time*11)>-.12?2.5:.27);
      kit.Liquid.visible=!kit.burst;
      kit.Liquid.material.color.setScalar(1.12+.18*Math.sin(4*time));
      // Clear the physical transfer route for the original pipe ride.
      kit.Cap.visible=!w.pipe;
      const p=B.capOff?Math.min(1,(M.capFall?.t??1)/.88):0;
      kit.Cap.position.set(140-4.4*p,24.395-4.015*p*p+1.02*Math.sin(Math.PI*p),-13+4.12*p);
      kit.Cap.rotation.set(p*2*Math.PI,0,p*.076);
    }
    if(age>=0&&fx.crawler){
      const s=ease(Math.min(1,age/.96));
      fx.crawler.head.rotation.y=s*6*Math.PI;
      fx.crawler.display.faceColor.value.setHex(age<1.05?0xff4e22:0xffbe24);
    }
    for(let i=0;i<scrap.length;i++){
      const part=scrap[i],cab=i<6,t=cab?burst:age-1.34;
      part.visible=t>=0&&t<1.24;
      if(!part.visible)continue;
      const p=i*2.4;
      part.position.set((cab?75.7:143.7)+(cab?5:7)*t,
        Math.max(cab?20.22:20.51,(cab?21.6:23.13)+Math.sin(p)*.53+(i%5)*t-7*t*t),
        (cab?z0:-18.4)+Math.cos(p)*(.5+2*t));
      part.rotation.set(i+t*6,7*t,p+t*4);part.scale.setScalar(1-ease((t-.88)/.36));
    }
    const hit=age>=2.76&&age<3.96,shock=age>=0&&age<.41,cut=age>=1.34&&age<1.74;
    ray.visible=hit||shock||cut||burst>0&&burst<.52;
    if(!ray.visible)return;
    ray.material.color.setHex(hit?0xffe653:0xffd043);
    for(let i=0;i<42;i++){
      const a=i*2.4,t=hit?((age-2.76)*2.36+i*.113)%1:(shock?age:cut?age-1.34:burst)*2.2;
      const r=hit?1.06+2.14*t:3*t;
      dummy.position.set((hit?140:shock?138.1:cut?143:75.65)+Math.cos(a)*r,
        (hit?23.66:shock?23.8:cut?22.6:21.86)+Math.sin(i*1.72)*r-1.7*t*t,
        (hit?-12.98:shock?-10.63:cut?-18.4:z0)+Math.sin(a)*r);
      dummy.rotation.set(a,0,i);dummy.scale.set(hit?.092:.046,.22+.19*(i%4),hit?.092:.052).multiplyScalar(Math.max(.01,1-t));
      dummy.updateMatrix();ray.setMatrixAt(i,dummy.matrix);
    }
    ray.instanceMatrix.needsUpdate=true;
  }
  let previous,last=null,burstAge=null,preloaded=false;
  return (time,s)=>{
    const dt=last==null?0:Math.min(.1,Math.max(0,time-last));last=time;
    // Preload the crawler art once (hidden) so the breach never shows the fallback.
    // Restore the folded drum meshes once when returning to idle after a retry.
    if(!preloaded||M.state==='idle'&&previous!=='idle'){preloaded=true;const was=st.active;st.active=true;fx(time);st.active=was;fx.root.visible=false}
    previous=M.state;fx(time);
    if(bay)bay(fx.root,fx.body);
    fx.dress.visible=w.tripped&&!B.done;
    updateKit(time);
    fx.root.visible=st.active&&M.state!=='idle';
    if(fx.display&&(M.state==='parked'||st.boss.mode==='dormant')){fx.display.faceOpen.value=.18;fx.display.faceColor.value.setHex(0x6a5a30)}
    // Door: shards fly from the frame on the burst, settle on the deck and fade; bent hinges remain.
    hinge.visible=!!B.doorOpen;
    if(M.state==='breach'&&burstAge==null)burstAge=0;
    if(burstAge!=null)burstAge+=dt;
    if(!B.doorOpen)burstAge=null;
    for(const [i,sh] of shards.entries()){
      const a=burstAge;
      sh.g.visible=a!=null&&a<3.2;
      if(!sh.g.visible)continue;
      const t=Math.min(a,1.1);
      const y=Math.max(20+.25,sh.oy+sh.vy*t-7*t*t);
      sh.g.position.set(dx0+sh.vx*t*.9,y,dz0+sh.oz+sh.vz*t);
      sh.g.rotation.set(sh.spin*t*.4,sh.spin*t,i%2?.9*ease(t):-.6*ease(t));
      sh.g.scale.setScalar(1-ease((a-2.4)/.8));
    }
    // Grating panels follow the shared panel state exactly (collision switches at t=1 in greybox).
    for(const p of panels){
      const t=p.b.t;
      if(p.b.kind2==='riser'){p.leaf.position.y=-p.len*(1-t)+p.len;p.pivot.visible=t>0}
      else{p.pivot.rotation.x=Math.PI/2*(1-ease(t))+(t>0&&t<1?0:0);p.leaf.position.y=0}
    }
    slot.visible=w.tripped;
    // End cap: knocked off the OUT nozzle, falls clear to the rail side and stays there. Water keeps its axis.
    if(!kit.loaded&&nozzle&&capHome){
      if(B.capOff){
        const c=M.capFall,t=c?Math.min(1,c.t/.95):1;
        const u=ease(t),arc=Math.sin(Math.PI*Math.min(1,t*1.1))*1.6;
        nozzle.position.set(capHome.pos.x+(capRest.x-capHome.pos.x)*u,capHome.pos.y+(capRest.y-capHome.pos.y)*u+arc,capHome.pos.z+(capRest.z-capHome.pos.z)*u);
        nozzle.rotation.set(1.9*u,0,.8*u);
        rim.position.set(nozzle.position.x,nozzle.position.y-.55*Math.cos(1.9*u),nozzle.position.z+.55*Math.sin(1.9*u));
        rim.rotation.set(capHome.rimRot.x+1.9*u,0,.8*u);
      }else{
        nozzle.position.copy(capHome.pos);nozzle.rotation.set(0,0,0);
        rim.position.copy(capHome.rimPos);rim.rotation.copy(capHome.rimRot);
      }
    }
    gush.visible=!!B.capOff&&w.tripped;
    if(gush.visible){gush.scale.set(1+.04*Math.sin(time*23),1,1+.04*Math.cos(time*19));gushMat.opacity=.34+.08*Math.sin(time*31)}
    // Spray: at the bare pipe end and over the drain while flowing; on the crawler while wet.
    drops.visible=gush.visible;
    if(drops.visible){
      const wet=M.state==='breakout'&&M.t<3.86;
      for(let i=0;i<40;i++){
        const ph=(time*1.7+i*.137)%1,a=i*2.39;
        let x,y,z;
        if(wet&&i<16){
          const b=st.boss,[bx,bz]=[140-(140-(b.z)),0];
          x=st.boss.z+Math.cos(a)*2.2;z=ZC-st.boss.x+Math.sin(a)*1.9;y=24.2-4*ph;
        }else{x=140+Math.cos(a)*(1.2+1.6*ph);z=-13+Math.sin(a)*(1.2+1.6*ph);y=20.2+1.4*Math.sin(Math.PI*ph)}
        dummy.position.set(x,y,z);dummy.scale.setScalar(1-ph*.6);dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix);
      }
      drops.instanceMatrix.needsUpdate=true;
    }
    // Scrapes: two short grooves per planted claw, scoped to the catwalk; they shrink away after 7 s.
    let n=0;
    for(const sc of M.scrapes){
      if(n>=32)break;
      const k=1-ease((sc.age-5)/2),len=(sc.big?2.4:1.3)*Math.min(1,sc.age*6+.2);
      for(const o of [-.18,.18]){
        if(n>=32)break;
        dummy.position.set(sc.x+o,20.03,sc.z-len/2);dummy.rotation.set(0,0,0);
        dummy.scale.set(.07*k,1,len*k);dummy.updateMatrix();scrapes.setMatrixAt(n++,dummy.matrix);
      }
    }
    scrapes.count=n;scrapes.instanceMatrix.needsUpdate=true;
    // Grab: four telescoping sleeves slide out along elbow→wrist; the stock piston rod is hidden meanwhile.
    const art=fx.crawler;
    const g=M.grab;
    if(art&&!stages){
      stages=art.arms.map(a=>stageGeo.map((geo,i)=>{const m=new T.Mesh(geo,stageMat[i]);m.visible=false;m.castShadow=true;a.rod.parent.add(m);return m}));
    }
    if(art&&stages){
      art.arms.forEach((a,k)=>{
        const active=!!g&&(g.side>0?1:0)===(a.s>0?1:0)&&(g.ext||0)>3.2;
        a.rod.visible=a.cuff.visible=!active;
        for(const m of stages[k])m.visible=active;
        if(!active)return;
        va.copy(a.elbow.position);vb.copy(a.wrist.position);
        axis.subVectors(vb,va);const D=axis.length();axis.normalize();
        const L=Math.max(2.3,D*.275),gap=Math.max(0,(D-L)/3);
        stages[k].forEach((m,i)=>{
          m.scale.y=L/2.3;const s0=Math.min(D-L,i*gap);
          m.position.copy(va).addScaledVector(axis,s0+L/2);
          m.quaternion.setFromUnitVectors(up,axis);
        });
      });
    }
  };
}
