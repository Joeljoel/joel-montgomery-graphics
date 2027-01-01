import {galleryCamera} from './crawler-gallery.js?v=0.1731.0-dev';
import {loadBreakerBox} from './shared-breaker.js?v=0.1513.0-dev';
import {outletMotion} from './transfer-current.js?v=0.1514.0-dev';
// v0.414 Filter Works milestone 2 view: the campaign crawler (the verified chase rig through chaseEffects in
// campaign mode, laid on a pad frame along the coolant catwalk), the burst guard-room door, the hinged
// rail-edge grating, the transfer pipe's OUT end cap, telescoping grab stages, claw scrapes and wet drips.
// Reads works-chase.js and greybox breach state only; nothing here decides gameplay.
import {breakerDrop,fitBreaker,breakerGauge,breakerSlice} from './control-kit.js?v=0.1513.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1731.0-dev';
import {bossDischarge} from './boss-discharge.js?v=0.640.0-dev';
import {chaseEffects} from './chase-view.js?v=0.1731.0-dev';
import {serviceBay,bayCamera} from './chase-bay.js?v=0.1731.0-dev';
import {breachPortal} from './works-breach-portal.js?v=0.1731.0-dev';
import {clearArm,lensRadius} from './camera-boom.js?v=0.1424.0-dev';

// v0.415 finale camera: the demo's five-shot bay camera, solved in the arena pad frame and mapped back.
let finale=null;
const padCam=new T.PerspectiveCamera(),qFrame=new T.Quaternion(),qInv=new T.Quaternion(),vTmp=new T.Vector3();
// The end wall is a 2 m slab with the open arena behind it. A boom that keeps its length while Joelbot stands
// at that wall has to sit on the arena side, so that one shot is drawn as a cutaway: nothing east of `x`
// (world) is rendered. It bends the near plane onto the wall face (as a mirror does), for that draw only.
const cutPlane=new T.Plane(),cutQ=new T.Vector4(),cutC=new T.Vector4();
function bendNear(camera,x){
  cutPlane.normal.set(-1,0,0);cutPlane.constant=x;cutPlane.applyMatrix4(camera.matrixWorldInverse);
  const e=camera.projectionMatrix.elements,n=cutPlane.normal;cutC.set(n.x,n.y,n.z,cutPlane.constant);
  cutQ.set((Math.sign(cutC.x)+e[8])/e[0],(Math.sign(cutC.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  cutC.multiplyScalar(2/cutC.dot(cutQ));
  e[2]=cutC.x;e[6]=cutC.y;e[10]=cutC.z+1;e[14]=cutC.w;
}
function cutaway(live){
  let scene=live;while(scene.parent)scene=scene.parent;
  if(finale.scene===scene)return;
  finale.scene=scene;const own=finale;let bent=null,direct=null;
  scene.onBeforeRender=(r,s,camera)=>{if(own.cut!=null&&camera===own.lens){
    bent=camera;own.open(true);bendNear(camera,own.cut);
    // Only the lens colour pass drops the static transfer-wall slab. The
    // physical wall, other cameras and its shadow draw remain unchanged.
    direct=r.renderBufferDirect;
    r.renderBufferDirect=function(cam,world,geometry,material,object,group){
      if(cam===camera&&object.name==='Crawler corridor static end wall')return;
      return direct.call(this,cam,world,geometry,material,object,group);
    };
  }};
  scene.onAfterRender=(r,s,camera)=>{if(bent&&camera===bent){if(direct)r.renderBufferDirect=direct;direct=null;bent=null;own.cut=null;own.open(false);camera.updateProjectionMatrix()}};
}
export function worksFinaleCamera(camera,d,player,time,pulse=0){
  const A=d.works?.chase?.arena;
  if(!finale||!A)return;
  finale.cut=null;
  corridorOrFinale(camera,d,player,time);
  galleryCamera(camera,d,player,A);
  // Leave out only what is between this lens and the corridor: the slab, or the cladding while passing through it.
  const m=d.works.chase,x=camera.position.x-d.origin-d.works.site.dx;
  const live=(m.state==='chase'||m.state==='grab'&&!m.leash)&&x>142.3&&x<160;
  // The corridor replaces the follow transform (including its hit
  // pulse). Apply that same decaying kick here, after the final aim.
  if(pulse&&m.state==='chase'&&(m.lunge?.hit||m.drop>=.87&&m.drop<1.03||m.kick?.hit&&!m.kick.rest)){
    camera.translateY(.12*pulse*Math.cos(64*time));
    camera.translateZ(-.18*pulse);
  }
  if(live){
    cutaway(finale.live);finale.lens=camera;
    const ox=d.origin+d.works.site.dx;
    // The cap used to slice through Joelbot's head when his centre was
    // against the collision wall. Keep the near cut beyond his whole visor.
    finale.cut=ox+Math.min(x-.16,Math.max(143.17,Math.min(144.3,player.x-ox+1.18)));
  }
  finale.open?.(false);  // the draw itself opens it
}
function corridorOrFinale(camera,d,player,time){
  const A=d.works.chase.arena;
  const normal=camera.fov;  // view.js restores its own field before every call
  const m=d.works.chase,b=m.st.boss;
  // Look west from the direction of escape. The service truss starts
  // at 29.6. Travel along the clear side of the low pipe at room X 140.
  const corridor=m.state==='chase',handover=m.state==='breach'&&m.t>=2.54;
  if(corridor||handover||m.state==='grab'&&!m.leash&&m.t<.89){
    const x0=d.origin+d.works.site.dx,z0=d.works.site.dz;
    const x=player.x-x0,z=player.z-z0;
    const dt=Math.min(.1,Math.max(0,time-(finale.stamp??time)));
    const fresh=finale.run!==b.generation||time<finale.stamp||time-finale.stamp>.25;
    const tall=camera.aspect<1,deg=Math.PI/180,plain=Math.tan(camera.fov*deg/2);
    const bz=-10.65-b.x,near=ease((x-132.5)/9.5),boom=7.55-2.55*near,open=ease((x-129.2)/1.3);
    // Closer at the wall. Only lanes too far apart for the screen's width hold the boom out, never the lens.
    const apart=side=>(Math.abs(z-bz)+3.1-.9*side*(x-b.z-1.6))/(1.78*side);
    const zoom=1+(tall?.17*open*ease((apart(plain*camera.aspect)-boom)/4):0);
    if(fresh)finale.zoom=zoom;else finale.zoom+=(zoom-finale.zoom)*(1-Math.exp(-8*dt));
    const half=plain*finale.zoom,side=half*camera.aspect;
    const follow=boom+Math.max(0,Math.min(tall?Math.min(14,152-x):7.55,apart(side))-boom)*open;
    const along=Math.max(x+follow,Math.min(142.43,b.z+6.1));
    const lateral=Math.max(-20.7,Math.min(-8.35,z*.97-.32));
    if(fresh){
      finale.run=b.generation;finale.track=along;finale.lateral=lateral;
    }
    finale.stamp=time;
    const weight=1-Math.exp(-13*dt);
    finale.track+=(along-finale.track)*weight;
    finale.lateral+=(lateral-finale.lateral)*weight;
    const bay=ease((-finale.lateral-13.2)/3.25)*(1-ease((x-127.6)/2));
    let X=(1-bay)*Math.max(x+5.1,finale.track)+bay*(x+.62);
    // v0.612 end of the corridor: the boom comes down and tilts up, and Joelbot comes closer. The heading
    // never changes.
    const end=ease((X-131.2)/5.6),hop=Math.max(0,player.y-20);
    let Y=27.45+.65*ease((player.y-21)/3);
    Y+=(23.5-.8*near+.3*Math.min(5,hop)-Y)*end;
    // Pass under the hanging outlet (x 138..142, z -13, underside 23.9) even while he jumps.
    if(end===1)Y=Math.min(Y,23.5+Math.max(0,Math.hypot(X-140,finale.side===undefined?0:finale.side+13)-2.1));
    // His spot on the deck sits this far below the middle, clear of the touch controls and the key hints.
    const foot=(tall?.25:.5)+(tall?.11:.1)*near;
    finale.aim=Math.atan2(Y-20,X-x)-Math.atan(foot*half);
    finale.aim=Math.min(finale.aim,Math.atan2(Y-player.y-1.5,X-x)+Math.atan(.82*half));  // and his head stays in on a jump
    // Follow the lane, but no further than keeps both of them inside the sides. Joelbot comes first.
    const hj=Math.max(.3,.9*side*(X-x)-.85),hb=Math.max(.3,.94*side*(X-b.z-1.6)-(tall?2:2.6));
    const lo=Math.max(z-hj,bz-hb),hi=Math.min(z+hj,bz+hb);
    const eye=lo<=hi?Math.max(lo,Math.min(hi,finale.lateral)):Math.max(z-hj,Math.min(z+hj,(lo+hi)/2));
    if(fresh)finale.side=eye;else finale.side+=(eye-finale.side)*(1-Math.exp(-8*dt));
    let Z=Math.max(-14.25,finale.lateral);
    Z+=(Math.max(-20.9,Math.min(-7,finale.side))-Z)*end;
    if(end>0){
      const pad=lensRadius(camera.near,camera.aspect,camera.fov);
      const from=vTmp.set(x0+Math.max(130,Math.min(x,X,142)),Y,z0+Z).clone(),to=from.clone(),stop=Math.min(X,142.3);to.x=x0+stop;
      // Anything solid inside the corridor still shortens the boom.
      const k=clearArm(d,from,to,pad);
      if(k<1)X=from.x-x0+(stop-(from.x-x0))*k;
    }
    // Lead the escape on the same west axis. Keep the foot and the
    // runner in shot even if he hesitates, then ease back to follow.
    const opening=handover?1:corridor?1-ease((m.t-1.29)/.98):0;
    const high=1-ease((m.drop-.23)/.57);
    if(opening){
      const lead=102.2+6.1*ease(((handover?0:m.t)+.08)/.74);
      X+=Math.max(0,lead-X)*opening;
      Y+=(28.65-Y)*high*opening;
      Z+=(-11.7-1.98*high-Z)*opening*.88;
    }
    const tilt=.558+.884*bay-opening*(.044+.106*high+.884*bay);
    camera.position.set(x0+X,Y,z0+Z);
    qFrame.setFromEuler(padCam.rotation.set(-(tilt+(finale.aim-tilt)*end),Math.PI/2,0,'YXZ'));
    camera.quaternion.copy(qFrame);
    // Keep west up on screen while sighting into recesses from the aisle.
    if(end<1)camera.rotateY(Math.atan2(finale.lateral-Z,Math.hypot(X-x,Y-20.8))*(1-end)*(1-opening));
    {const f=normal+(2*Math.atan(half)/deg-normal)*end;if(Math.abs(camera.fov-f)>1e-4){camera.fov=f;camera.updateProjectionMatrix()}}
    if(corridor)return;
  }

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
    if(m.leash){
      const r=m.leash,g=m.grab;
      const cast=m.state==='return',q=cast?phase(.08,.81):0;
      const c=Math.cos(r.yaw),s=Math.sin(r.yaw);
      const floor=g?.stage==='floor'?1:0;
      const dip=Math.min(1,Math.max(0,(22.56-player.y)/2.56));
      const reach=(tall?7.08:6.36)+q*4.7+1.32*dip;
      const across=1.65+1.16*dip+q*2.3;
      const x=b.z+reach*c-across*s,z=-10.65-b.x-reach*s-across*c;
      const shift=cast?1-phase(.78,.38):phase(.32,.93);
      const j=floor?.15*Math.sin(68*g.age)*Math.exp(-12*g.age):0;
      const lead=.32+.42*q;
      eye(Math.max(145.9,Math.min(174,x)),22.36-.32*dip+q*2.6+j,
          Math.max(-28.52,Math.min(-9.03,z)),blend(b.z,player.x-origin,lead),
          blend(24.06,player.y+1.33-.65*dip,lead+.55*dip*(1-q)),
          blend(-10.65-b.x,player.z-dz,lead),shift);
      return;
    }
    if(m.state==='breach'){
      const s=phase(0,.99),a=phase(.07,.08)*(1-phase(.15,.31));
      const swing=phase(.88,.84);
      eye(85+11*s,23.6+.9*s-.24*a-1.94*swing,-8.25-6.35*swing,77+8*s,22.38-.83*s,-10.65,phase(0,.17)*(1-phase(2.54,.61)));
    }else{
      // One dolly along the drain axis. The lens stays this side of
      // the sheet until the jaw opens it, then leads Joelbot through.
      const G=m.stations.gateZ,grab=m.state==='grab',g=m.grab;
      // Sweep round the outside of the gripper on the way in. Blending
      // directly from the chase boom would cross the hull and the cap.
      if(grab&&t<.89&&(finale.catch!==g||g.stage==='reach')){  // still following until the claw closes
        finale.catch=g;finale.from=camera.position.clone();finale.q=camera.quaternion.clone();finale.wide=camera.fov;
        finale.at0=new T.Vector3(player.x,player.y,player.z);
      }
      const floor=g?.stage==='floor';
      const depth=grab?Math.max(0,22.56-player.y):0;
      const pull=!grab?(m.cast?.pull||0)*(1-ease(t/.27)):g.slams>0&&g.stage==='hoist'?1-ease(g.age/.62):
        floor||g?.stage==='slam'?1:g?.stage==='hold'?ease((g.age-1.39)/.26):0;
      const rise=grab?phase(.89,.42):1;
      const j=floor?.22*Math.sin(g.age*68)*Math.exp(-g.age*13):0;
      const t0=grab?0:t;
      const easeAt=(at,len)=>ease((t0-at)/len);
      const wind=easeAt(0,.105)*(1-easeAt(.105,.20));
      // Accelerate to the sheet, cross only after contact, coast, then brake.
      const start=blend(142.04,(tall?141.86:141.46)+(tall?.73:1.12)*pull,rise),end=tall?167.65:163.30;
      const speed=(end-142.76)/.81,accel=2*(142.76-start)/speed;
      const u=Math.min(1,Math.max(0,(t0-.4+accel)/accel)),v=Math.min(1.01,Math.max(0,t0-.4));
      const x=start+(142.76-start)*u*u+speed*(v-Math.max(0,v-.61)**2/.8);
      const r=(x-start)/(end-start);
      const drop=easeAt(.60,.81),arc=easeAt(.11,.43),land=Math.max(0,t0-1.16);
      const thump=land>.28?0:.105*Math.sin(land*44)*Math.exp(-land*11);
      const hit=t0<.4?0:.064*Math.sin((t0-.4)*51)*Math.exp(-13*(t0-.4));

      const y=blend(24.7,22.24-depth*.24,rise)+j+hit+thump+1.22*arc-2.37*drop-.08*wind;
      const z=blend(blend(G-1.19,G-(tall?1.82:1.48),rise),G-(tall?4.84:4.15),r)-(tall?1.19:.95)*easeAt(.03,.23)*(1-r)**3;
      const aim=blend(23.56,24.14-depth*1.38,rise);
      const target=blend(G-1.04,G-(tall?1.33:.73),rise)-(tall?.46:.20)*arc*(1-r);
      eye(x,y,z,blend(137.18,145,r),blend(aim+.48*arc,22.86,drop),
        blend(target,G-(tall?2.37:1.81),r),grab?1:1-phase(1.63,.55));
      if(grab&&finale.catch===g&&g.slams===0&&t<1.6){
        // How far the claw has carried him, from where it closed to where it holds him up.
        const p=finale.at0,hx=origin+139.3,hz=dz-14.96,l=Math.hypot(p.x-hx,p.z-hz)||1;
        const k=Math.max(ease(1-Math.hypot(player.x-hx,player.z-hz)/l),phase(1.2,.3));
        if(k<1){
          const q=camera.quaternion.clone(),f=finale.wide+(normal-finale.wide)*k;
          camera.position.lerpVectors(finale.from,vTmp.copy(camera.position),k);
          camera.quaternion.copy(finale.q).slerp(q,k);
          camera.fov=f;camera.updateProjectionMatrix();
          // Lean just enough to keep his chest on screen and above the controls.
          const v=vTmp.set(player.x,player.y+.9,player.z).sub(camera.position).applyQuaternion(qInv.copy(camera.quaternion).invert());
          const h=Math.tan(f*Math.PI/360),ax=Math.atan2(v.x,-v.z),ay=Math.atan2(v.y,Math.hypot(v.x,v.z));
          const mx=Math.atan(.7*h*camera.aspect),lo=Math.atan((tall?.42:.6)*h);
          camera.rotateY(-(ax-Math.max(-mx,Math.min(mx,ax))));
          camera.rotateX(ay-Math.max(-lo,Math.min(lo,ay)));
        }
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
    // The wall-mounted coolant elbow sits in front of the room wall.
    // Keep the sight glass and locked warning visible while baiting it.
    if(dx>0&&player.y<26.8){
      const limit=d.origin+d.works.site.dx+173.58;
      if(eye.x>limit&&player.x<limit){
        const k=(limit-player.x)/dx;
        const zAtPipe=player.z+dz*k-d.works.site.dz;
        const yAtPipe=player.y+.9+(eye.y-player.y-.9)*k;
        if(zAtPipe>-23.35&&zAtPipe< -18.25&&yAtPipe<26.75)
          reach=Math.min(reach,Math.max(1.2,l*k));
      }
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

// Deck shown in place of the wall and arena while the end wall is cut away. It lies wholly east of the cut, so it
// is drawn at a fixed depth in front of what is under the catwalk; nothing on the deck can overlap it.
function wallCutaway(live){
  const g=group(live);g.name='End wall cutaway';g.visible=false;
  const lay=(color,x0,x1)=>{
    const m=part(g,new T.PlaneGeometry(x1-x0,60),new T.MeshPhongMaterial({color}),(x0+x1)/2,20,-14);
    m.rotation.x=-Math.PI/2;m.castShadow=false;m.frustumCulled=false;
    m.material.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=-.9999*gl_Position.w;')};
    return m;
  };
  lay(yellow,143.2,143.42);lay(0x3d5878,143.42,145);lay(0x2c4460,145,165);
  // The sawn end of the side wall and what stands behind it, so the view stops at the building.
  box(g,navy,142.5,24,-31,.2,18,18).castShadow=false;
  // The cladding on the wall's corridor face: two removable skins, and the end panels of the gallery lining. The
  // lining is one mesh for the whole gallery, so its end panels are sorted last and dropped by draw range.
  let skins=null,ends=null,wait=0;
  function sortLining(){
    const found=[];live.traverse(m=>{if(m.isMesh&&(!m.isInstancedMesh||m.count===1)&&/^FoldedBays /.test(m.name))found.push(m)});
    if(!found.length)return;
    skins=['Transfer wall','Remaining transfer wall'].map(n=>live.getObjectByName(n)).filter(Boolean);ends=[];
    const v=new T.Vector3(),inv=new T.Matrix4(),room=new T.Matrix4(),own=new T.Matrix4();
    live.updateWorldMatrix(true,false);inv.copy(live.matrixWorld).invert();
    for(const m of found){
      const geo=m.geometry,index=geo.index;if(!index)continue;
      m.updateWorldMatrix(true,false);room.multiplyMatrices(inv,m.matrixWorld);
      if(m.isInstancedMesh){m.getMatrixAt(0,own);room.multiply(own)}
      const keep=[],end=[];
      for(let t=0;t<index.count;t+=3){
        const tri=[index.getX(t),index.getX(t+1),index.getX(t+2)];
        (tri.every(k=>v.fromBufferAttribute(geo.attributes.position,k).applyMatrix4(room).x>142.2)?end:keep).push(...tri);
      }
      if(!end.length)continue;
      keep.concat(end).forEach((k,n)=>index.setX(n,k));index.needsUpdate=true;
      ends.push([geo,keep.length]);
    }
  }
  return on=>{
    if(!ends&&wait++%20===0)sortLining();
    if(g.visible===on)return;
    g.visible=on;
    if(skins)for(const m of skins){if(on){m.userData.shown=m.visible;m.visible=false}else m.visible=m.userData.shown}
    if(ends)for(const [geo,n] of ends)geo.setDrawRange(0,on?n:Infinity);
  };
}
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
  const conductor=group(fx.root);
  const discharge=bossDischarge(conductor,[
    [[-2.6,3.75,.38],[-1.41,4.25,1.93]],
    [[2.57,3.2,.97],[1.21,4.37,1.74]],
    [[-.76,3.82,2.45],[1.75,2.71,2.53]],
    [[1.65,4.05,-1.65],[2.77,2.77,-.35]],
    [[-1.15,4.2,-1.72],[-2.73,2.85,-.68]]
  ]);
  // ---------- v0.415 arena finale: the demo service bay on the arena pad frame ----------
  const A2=M.arena;
  const frame2=group(live,0,0,A2?w.breach.finale.ZC:0);frame2.rotation.y=Math.PI/2;frame2.name='Arena coolant frame';
  const kit={loaded:false,get shutter(){return A2.rail.grate<1}};
  const bay=A2?serviceBay(frame2,A2.st,null,kit):null;
  finale={frame2,live};
  finale.open=wallCutaway(live);
  // Supercooled coolant main: a distinct frosted line from the port, up the east wall, hazard-banded and
  // labelled. Not the transfer pipe and not its end cap. Plus the back-wall hatch the arrivals come from.
  if(A2){
    const E=A2.st.end,px=E.pipeZ,pz=w.breach.finale.ZC-E.pipeX,cold=0xbfefff,frost=new T.MeshPhongMaterial({color:0x7fd8ff,transparent:true,opacity:.55,shininess:100,depthWrite:false});
    const main=kit.fallback=group(live);
    const r=.62;
    const run=[[px+1.9,19.78,pz],[174.2,19.78,pz],[174.2,25.92,pz],[174.2,25.92,-12]];
    for(let i=0;i<run.length-1;i++){
      const [a,b]=[run[i],run[i+1]],va=new T.Vector3(...a),vb=new T.Vector3(...b),len=va.distanceTo(vb);
      const m=part(main,new T.CylinderGeometry(r,r,len,20,1,true),frost,0,0,0);
      m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());m.castShadow=false;m.renderOrder=2;
      const core=part(main,new T.CylinderGeometry(r*.55,r*.55,len,12),0x1aa3e8,0,0,0);core.position.copy(m.position);core.quaternion.copy(m.quaternion);
      for(let u=.6;u<len-.3;u+=1.6){const band=part(main,new T.CylinderGeometry(r+.07,r+.07,.22,20),u%3.2<1.6?0xffbc20:0x1d2128,0,0,0);band.position.copy(va).lerp(vb,u/len);band.quaternion.copy(m.quaternion)}
    }
    for(const [x,y,z] of run.slice(1,3))part(main,new T.SphereGeometry(r+.08,16,10),cold,x,y,z);
    for(const [hx,hz] of w.breach.hatches||[]){
      const h=group(live,hx,20,hz+.1);
      box(h,black,0,.8,0,2.2,1.6,.2);box(h,navyDark,0,1.7,.12,2.6,.22,.3);box(h,navyDark,-1.2,.8,.12,.22,1.8,.3);box(h,navyDark,1.2,.8,.12,.22,1.8,.3);
      for(let k=0;k<5;k++)box(h,steel,-.8+k*.4,.8,.15,.06,1.4,.06);
      for(let k=0;k<6;k++)box(h,k%2?black:yellow,-1.1+k*.44,1.95,.2,.44,.16,.05);
      bake(h);
    }
  }
  // ---------- guard-room door burst ----------
  const updatePortal=breachPortal(live,finish);
  // ---------- hinged rail-edge grating (transparent, framed) ----------
  const panelFrames=new Map();
  const panels=B.panels.map(b=>{
    const x0=b.x0,x1=b.x1,len=b.hinge-20,wd=x1-x0;
    const pivot=group(live,(x0+x1)/2,b.kind2==='riser'?20:b.hinge,-6.29);
    const leaf=group(pivot,0,b.kind2==='riser'?len:0,0);
    // The grate on the tank bay nests in two half frames to clear the
    // hanging supply lines. It reaches the same sill at the same beat.
    const nested=b.x0<99&&b.x1>99;
    function section(parent,len){
    const body=group(parent),key=[wd,len].join("/"),prior=panelFrames.get(key);
    if(prior)part(body,prior.geometry,prior.material.clone());
    else{
    box(body,navyDark,0,-len+.12,0,wd,.24,.16);box(body,navyDark,0,-.12,0,wd,.24,.16);
    for(const s of [-1,1])box(body,navyDark,s*(wd/2-.1),-len/2,0,.2,len,.16);
    for(let x=-wd/2+.6;x<wd/2-.3;x+=.6)box(body,steel,x,-len/2,0,.05,len-.3,.05);
    for(let y=-1.2;y>-len+.4;y-=1.2)box(body,steel,0,y,0,wd-.3,.05,.05);
    box(body,yellow,0,-len+.05,0,wd,.1,.18);
    panelFrames.set(key,bake(body));
    }
    const pane=part(parent,new T.BoxGeometry(wd-.35,len-.4,.03),new T.MeshPhongMaterial({color:glass,transparent:true,opacity:.22,depthWrite:false,shininess:80}),0,-len/2,0);
    pane.castShadow=false;pane.renderOrder=2;
    }
    const slider=nested?group(leaf,0,0,-.19):null;
    if(slider){section(leaf,len/2);section(slider,len/2)}
    else section(leaf,len);
    for(const s of [-1,1])if(b.kind2!=='riser')box(pivot,steel,s*(wd/2-.25),.05,0,.3,.3,.3);
    return {b,pivot,leaf,len,slider};
  });
  const slot=box(live,black,140.75,20.015,-6.29,4.5,.02,.32);
  // ---------- transfer pipe OUT end cap ----------
  const capHome=nozzle?{pos:nozzle.position.clone(),rimPos:rim.position.clone(),rimRot:rim.rotation.clone()}:null;
  // The fixed hinge knuckles remain on the outlet when the crawler
  // later breaks away the lid. The plate rotates about this visible pin.
  const capHinge=group(live,138.24,25.545,-13);
  capHinge.name='Transfer outlet hinge';
  for(const z of [-.39,.39]){
    box(capHinge,navyDark,.16,.23,z,.44,.58,.24);
    part(capHinge,new T.CylinderGeometry(.19,.19,.27,12),steel,0,0,z).rotation.x=Math.PI/2;
  }
  part(capHinge,new T.CylinderGeometry(.115,.115,1.18,12),yellow,0,0,0).rotation.x=Math.PI/2;
  bake(capHinge);
  const capRest={x:135.4,y:20.62,z:-7.35};
  // Extra discharge once the cap is off: same vertical axis, same drain.
  const gushMat=new T.MeshPhongMaterial({color:0x7fe6ff,transparent:true,opacity:.42,depthWrite:false,shininess:90,side:T.DoubleSide});
  const gush=part(live,new T.CylinderGeometry(1.18,1.42,5.65,24,6,true),gushMat,140,22.92,-13);gush.castShadow=false;gush.visible=false;gush.renderOrder=3;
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
  const S=M.stations,tank=group(live,S.barrelX,0,-15.62);
  tank.name='Gallery oil system';
  const vessel=group(tank),clamps=group(tank,0,29,-1.51);
  vessel.name='Oil body';
  const oilLabel=sign(vessel,'OIL',.56,.245,'#ffb515','#102033');
  oilLabel.position.set(.24,-.301,1.018);
  // A short red lens outboard of the two top feed couplings.
  const warning=group(vessel,.49,1.61,.34);
  part(warning,new T.CylinderGeometry(.177,.195,.21,16),0x253345,0,0,0);
  const red=new T.MeshStandardMaterial({color:0x950817,emissive:0xff0903,roughness:.25});
  part(warning,new T.CapsuleGeometry(.141,.135,4,16),red,0,.19,0);
  const fallback=group(vessel);
  part(fallback,new T.CapsuleGeometry(.89,1.83,6,24),0xffebba,0,0,0);
  for(const y of [-.88,.88])part(fallback,new T.CylinderGeometry(.96,.96,.23,24),yellow,0,y,0);
  // Keep the same rim and cable seats while the reservoir is loading.
  const guides=group(clamps);
  part(fallback,new T.CylinderGeometry(.606,.606,.24,24),0x253345,0,-1.783,0);
  for(const z of [-.254,.254]){
    part(fallback,new T.CylinderGeometry(.11,.14,.54,12),0x253345,0,1.91,z);
    part(guides,new T.CylinderGeometry(.17,.17,.76,12),0x253345,2.5,3.05,z);
  }
  let seam,rupture,intact;
  parkAsset('Reservoir',root=>{
    const body=root.getObjectByName('Reservoir'),hanger=root.getObjectByName('Saddles');
    seam=root.getObjectByName('Split');rupture=root.getObjectByName('Blown');
    if(!body||!hanger||!seam||!rupture)return;
    intact=body;vessel.add(body,seam,rupture);clamps.add(hanger);fallback.visible=false;
    guides.visible=false;body.castShadow=true;
  },'0.583.0-dev');
  // Continuous sleeves. Reuse the rings, normals and centreline on each
  // change of pose, including a reset directly to the spent tank.
  const feedSteps=30,sides=9;
  const hoses=[-1,1].map(s=>{
    const geo=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(),up),feedSteps,.081,sides);
    const pipe=new T.Mesh(geo,new T.MeshStandardMaterial({color:s>0?0xf28c13:0x173a4a,roughness:.45}));
    pipe.name='Oil feed '+s;pipe.frustumCulled=false;tank.add(pipe);
    return {geo,points:Array.from({length:feedSteps+1},()=>new T.Vector3())};
  });
  const stain=new T.MeshStandardMaterial({color:0x160f23,metalness:.34,roughness:.21});
  const leak=new T.InstancedMesh(new T.SphereGeometry(1,8,5),stain,10);
  leak.frustumCulled=false;leak.name='Seep';tank.add(leak);
  const pins=new T.InstancedMesh(new T.CylinderGeometry(.072,.082,.232,6),
    new T.MeshStandardMaterial({color:yellow,metalness:.45,roughness:.36}),4);
  pins.name='Shear pins';pins.frustumCulled=false;tank.add(pins);
  const shoe=part(tank,new T.CircleGeometry(1.1,28),new T.MeshBasicMaterial({
    color:0x101627,transparent:true,opacity:.27,depthWrite:false}),0,20.033,0);
  shoe.rotation.x=-Math.PI/2;
  const socket=new T.Vector3(),guide=new T.Vector3(),outlet=new T.Vector3(),inlet=new T.Vector3();
  const radial=new T.Vector3(),cross=new T.Vector3(),tangent=new T.Vector3();
  const rings=Array.from({length:sides+1},(_,k)=>{
    const a=k*2*Math.PI/sides;
    return [Math.cos(a),-Math.sin(a)];
  });
  function sleeve({points,geo}){
    const {position,normal}=geo.attributes;
    radial.set(0,0,1);
    for(let j=0;j<=feedSteps;j++){
      const p=points[j];
      tangent.subVectors(points[Math.min(feedSteps,j+1)],points[Math.max(j-1,0)]).normalize();
      cross.crossVectors(tangent,radial).normalize();
      radial.crossVectors(cross,tangent);
      for(let k=0;k<=sides;k++){
        const i=j*(sides+1)+k,[c,s]=rings[k];
        va.copy(radial).multiplyScalar(c).addScaledVector(cross,s);
        normal.setXYZ(i,va.x,va.y,va.z);
        va.multiplyScalar(.081).add(p);
        position.setXYZ(i,va.x,va.y,va.z);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  }
  // Centre height with the low rim on deck after both rotations.
  const foot=1.903,footRadius=.606;
  function seatY(rot,lean){
    const c=Math.cos(rot)*Math.cos(lean);
    return 20+foot*c+footRadius*Math.sqrt(Math.max(0,1-c*c));
  }
  const tip=.145,trail=.13,peak=.33,rest=.215;
  const skip=.275,second=.15,check=.225;
  function rock(dt){
    if(dt<check)return peak-(peak+trail)*(1-dt/check)**2;
    if(dt>=skip+second)return rest;
    // Start the return at zero angular speed and brake on the last tap.
    const age=dt-check;
    const swing=Math.exp(-6*age)*(Math.cos(22*age)+6/22*Math.sin(22*age));
    return rest+(peak-rest)*swing*ease((skip+second-dt)/.085);
  }
  const touchY=seatY(-tip,-trail),skipY=seatY(0,rock(skip)),restY=seatY(0,rest);
  let lastDrop,lastPitch,lastLift;
  function poseTank(t,returnZ,pitch,lift){
    // The outer edge of the port-side lug carries the load for another
    // 120 ms. Rotate around its actual seat before the second pin shears.
    const release=.12,hit=.87,dt=Math.max(0,t-hit),free=hit-release;
    const q=Math.min(1,Math.max(0,(t-release)/free));
    const pivot=.114,touchX=.14;
    const a=pivot*Math.min(1,t/release)**2;
    const startX=.991*(1-Math.cos(a))+1.104*Math.sin(a);
    const startY=29+1.104*(1-Math.cos(a))-.991*Math.sin(a);
    const spin=2*pivot/release;
    const vx=spin*(.991*Math.sin(a)+1.104*Math.cos(a));
    const vy=spin*(1.104*Math.sin(a)-.991*Math.cos(a));
    // Carry the pivot velocity into free fall. The base swings out from
    // under the header first. The crown trails it until the lines check.
    const turn=a+spin*free*q+(Math.PI/2-tip-pivot-spin*free)*q*q;
    let rot=turn-Math.PI/2;
    let x=startX+(touchX-startX)*q*q+vx*free*q*(1-q)**3;
    let y=startY+vy*free*q+(touchY-startY-vy*free)*q*q;
    const z=-1.51*(1-ease(q/.39))+.087*Math.sin(Math.PI*q)**2+
      (S.barrelZ+15.62)*ease((q-.22)/.78)+returnZ;
    let lean=-.21*ease((q-.32)/.51)+(.21-trail)*Math.max(0,(q-.83)/.17)**2;
    let hop=0;
    if(t>=hit){
      // The leading rim kicks up. Carry through vertical, then arrest
      // the swing on the opposite edge. Both skips use deck gravity.
      const u=Math.min(1,dt/skip),v=Math.min(1,Math.max(0,(dt-skip)/second));
      lean=rock(dt);
      const unwind=Math.max(0,1-dt/.18)**2;
      rot=-tip*unwind;
      x=touchX*unwind;
      // Fly the centre of mass between contact heights. The changing
      // support radius must not accelerate the shell in midair.
      const base=touchY+(skipY-touchY)*u+(restY-skipY)*v;
      hop=10.5*(skip*skip*u*(1-u)+second*second*v*(1-v))+base-seatY(rot,lean);
      // Stay over the collider. An early rupture takes up the remaining
      // motion and restores the kick datum before entering the gap.
      const held=1-ease(-returnZ/1.15);
      rot*=held;x*=held;hop*=held;
      lean=.105+(lean-.105)*held+pitch;
      y=seatY(rot,lean)+hop+lift;
    }
    vessel.position.set(x,y,z);vessel.rotation.set(lean,0,rot);
    vessel.updateMatrix();
    shoe.position.set(x+foot*Math.sin(rot),20.033,z-foot*Math.sin(lean)*Math.cos(rot));
    shoe.visible=q>.60;shoe.material.opacity=.33*ease((q-.60)/.4)*(1-1.8*(lift+hop));
    pins.visible=t>0;
    if(pins.visible){
      for(let i=0;i<4;i++){
        const side=i<2?-1:1,k=i%2;
        const time=Math.min(1.46,Math.max(0,t-(side>0?release:0))),age=Math.max(0,time-.96);
        const h=Math.max(0,10.04-10.9*time*time)+Math.max(0,age*(3.56-10.9*age));
        const tilt=time<.96?time*(9+i):Math.PI/2+Math.cos(age*20+i)*Math.exp(-age*10)*.65;
        dummy.position.set(side*(.87+.32*time),20.08+h,-1.24+1.87*(1-Math.exp(-6*time))+(1.24+.61*k)*time);
        dummy.rotation.set(tilt,side*time*(6+i),0,'YXZ');
        dummy.scale.setScalar(1);dummy.updateMatrix();pins.setMatrixAt(i,dummy.matrix);
      }
      pins.instanceMatrix.needsUpdate=true;
    }
    // Pay out through the fixed guides. Only the short ferrules turn
    // with their fittings. Pull the free span straight as the pins let go.
    const slack=.17*(1-ease(q/.38));
    for(let i=0;i<2;i++){
      const r=(2*i-1)*.254,feed=hoses[i],p=feed.points;
      socket.set(0,2.165,r).applyMatrix4(vessel.matrix);
      guide.set(2.5,31.74,-1.51+r);
      outlet.set(0,2.165+.12,r).applyMatrix4(vessel.matrix);
      inlet.copy(guide);inlet.y-=.11;
      p[0].copy(socket);p[feedSteps].copy(guide);
      p[1].lerpVectors(socket,outlet,.65);
      p[feedSteps-1].lerpVectors(guide,inlet,.7);
      // Tuck the first and last free rings closer to the fittings.
      const inset=1.65;
      for(let j=2;j<=feedSteps-2;j++){
        const u=(j-inset)/(feedSteps-2*inset);
        p[j].lerpVectors(outlet,inlet,u);
        p[j].x+=slack*4*u*(1-u);
      }
      sleeve(feed);
    }
  }
  const folds=[];
  let torn;
  parkAsset('TornReservoir',root=>{
    if(!root.getObjectByName('Riven'))return;
    for(let i=0;i<6;i++){
      const leaf=root.getObjectByName('Fold'+i);
      if(!leaf)return;
      const hinge=new T.Vector3(leaf.position.z,0,-leaf.position.x).normalize();
      folds.push({leaf,hinge});
    }
    root.traverse(o=>{if(o.isMesh)o.castShadow=true});
    root.visible=false;vessel.add(root);torn=root;
  },'0.589.0-dev');
  const mark=group(frame);mark.name='Gallery impact';mark.visible=false;
  const circle=(a,b,col,y)=>{
    const m=part(mark,new T.RingGeometry(a,b,48),new T.MeshBasicMaterial({
      color:col,transparent:true,depthWrite:false}),0,y,0);
    // The same catwalk boundary and cover test as the strike predicate.
    m.material.onBeforeCompile=shader=>{
      shader.uniforms.oilMark={value:mark.position};
      shader.uniforms.oilRadius={value:mark.scale};
      shader.vertexShader='varying vec2 deckPoint; uniform vec3 oilMark,oilRadius;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ndeckPoint=oilMark.xz+oilRadius.x*vec2(position.x,-position.y);');
      shader.fragmentShader='varying vec2 deckPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nif(deckPoint.x< -3.78||deckPoint.x>1.38||deckPoint.y<97.87||(deckPoint.x>.91&&abs(deckPoint.y-99.)<1.44))discard;');
    };
    m.rotation.x=-Math.PI/2;m.castShadow=false;return m;
  };
  const field=circle(0,1,0xff5215,.064),edge=circle(.925,1,0xff6f21,.069),clock=circle(.90,1,0x79ffff,.074);
  function impact(){
    const f=st.end,g=M.blocked,j=g.target,slam=g.phase==='slam';
    mark.visible=slam?f.time<f.lock+.22:!!j&&B.loader.carry!=='roll'&&B.loader.carry!=='impact'&&B.loader.entering;
    if(!mark.visible)return;
    const tick=slam?f.time/f.lock:j.duration?j.age/j.duration:0;
    mark.position.set(slam?f.x:j.x,20,slam?f.z:j.z);
    mark.scale.setScalar(slam?f.radius:.91);
    clock.scale.setScalar(1-.91*ease(tick));
    field.material.opacity=tick>=1?.5:.18+.13*Math.sin(tick*18)**2;
    clock.material.opacity=tick>=1?0:1;
  }
  // Heavy landings: one low ring of deck dust each, from the station's own clock.
  const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xf3e6c8,transparent:true,opacity:.5,depthWrite:false}),56);
  dust.name='Landing dust';dust.frustumCulled=false;dust.visible=false;frame.add(dust);
  function landings(){
    let n=0;
    for(const s of M.thuds){
      const u=s.age/.62;if(u>=1)continue;
      for(let i=0;i<14;i++){
        const a=i*2.4,r=s.size*(.34+(1.05+.35*Math.sin(i*5))*(1-(1-u)**3));
        dummy.position.set(s.x+Math.cos(a)*r,20.07+s.size*(.10+.34*u*(1-u)*(1+.5*Math.cos(i*3))),s.z+Math.sin(a)*r);
        dummy.rotation.set(0,a,0);dummy.scale.setScalar(s.size*(.10+.12*u)*(1-u*u));
        dummy.updateMatrix();dust.setMatrixAt(n++,dummy.matrix);
      }
    }
    dust.count=n;dust.visible=n>0;if(n)dust.instanceMatrix.needsUpdate=true;
  }
  function peel(spent){
    const open=spent&&!!torn;
    if(intact)intact.visible=!open;
    if(seam)seam.visible=!open&&M.drop>=.87;
    if(rupture)rupture.visible=!torn&&spent&&M.drop>=.87;
    oilLabel.visible=!open;fallback.visible=!open&&!intact;
    if(!torn)return;
    torn.visible=open;
    if(!open)return;
    const age=B.done?2:st.oil.age;
    if(age>.4&&torn.userData.rest)return;
    torn.userData.rest=age>.4;
    folds.forEach(({leaf,hinge},i)=>{
      const t=Math.max(0,age-.012*(i%3));
      const curl=1-ease(t/.165)-.14*Math.sin(Math.PI*ease((t-.16)/.175));
      leaf.quaternion.setFromAxisAngle(hinge,(i<3?1:-1)*curl*.88);
    });
  }
  let previousReturn;
  function oilSystem(){
    fx.oilProp.visible=false;
    const t=M.drop;
    const pose=Math.min(1.86,Math.max(0,t));
    const dz=B.reservoir.z-w.site.dz-S.barrelZ;
    const pitch=B.done?0:M.kick?.pitch||0,lift=B.done?0:M.kick?.lift||0;
    if(lastDrop!==pose||previousReturn!==dz||lastPitch!==pitch||lastLift!==lift){
      poseTank(pose,dz,pitch,lift);
      lastDrop=pose;previousReturn=dz;lastPitch=pitch;lastLift=lift;
    }
    const spent=B.done||st.oil.phase!=='ready';
    const flash=!spent&&t>=0?1-ease(((t+.43)%.62-.13)/.095):0;
    red.emissiveIntensity=.06+2.6*flash;
    halo.visible=flash>0;halo.material.opacity=.8*flash;
    peel(spent);impact();landings();
    const start=(t-1.36)%2.12;
    leak.visible=!spent&&t>=1.36&&start<.52;
    if(!leak.visible)return;
    leak.count=0;
    for(let i=0;i<10;i++){
      const a=start-.015*i;if(a<0||a>.37)continue;
      const r=(.038+.018*Math.cos(7*i))*(1-ease((a-.25)/.12));
      dummy.position.set(-.44,-.229,.855).applyMatrix4(vessel.matrix);
      dummy.position.x-=a*(1.4+.45*Math.cos(11*i));
      dummy.position.y+=a*(1.7+.84*Math.sin(i)-11*a);dummy.position.z+=a*2.6;
      dummy.quaternion.setFromUnitVectors(up,axis.set(-1.4,1.7-22*a,2.6).normalize());
      dummy.scale.set(r,r*2.47,r);dummy.updateMatrix();
      leak.setMatrixAt(leak.count++,dummy.matrix);
    }
    leak.instanceMatrix.needsUpdate=true;
  }
  const z0=S.decoyZ;
  const ray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffff9e}),42);
  ray.name='Breach sparks';gush.name='Outlet water';ray.frustumCulled=false;ray.visible=false;live.add(ray);
  // A visual instance of the same breaker. It never joins the switch
  // registry. Separate the actual leaf, post, shell, beacon and button.
  const decoy=group(live,S.decoyX,20,S.decoyZ),parts=[];
  decoy.name='Guard breaker';decoy.rotation.y=Math.PI*.5;decoy.scale.setScalar(1.19);
  const glow=new T.Sprite(new T.SpriteMaterial({map:null,color:0xff3010,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const c=document.createElement('canvas');c.width=c.height=48;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(24,24,0,24,24,24);
  grad.addColorStop(0,'white');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,48,48);
  glow.material.map=new T.CanvasTexture(c);glow.material.needsUpdate=true;glow.scale.setScalar(1.07);glow.position.set(0,2.49-breakerDrop,.17);
  decoy.add(glow);glow.visible=false;
  const halo=new T.Sprite(glow.material.clone());
  halo.material.color.setHex(0xff1005);halo.scale.setScalar(.96);
  halo.position.set(.15,.24,.06);warning.add(halo);
  let lens;
  loadBreakerBox(root=>{
    fitBreaker(root);
    const names=['Post','Case','Door','Mushroom','Beacon'];
    for(const name of ['Case','Hardware','Mushroom','Beacon']){
      const src=root.getObjectByName(name);
      const geo=src.geometry,p=geo.attributes.position,ix=geo.index;
      const buckets=names.map(()=>[]);
      for(let j=0;j<(ix?.count??p.count);j+=3){
        const ids=[j,j+1,j+2].map(k=>ix?ix.getX(k):k);
        const y=ids.reduce((s,k)=>s+p.getY(k),0)/3,x=ids.reduce((s,k)=>s+p.getX(k),0)/3;
        const idx=name==='Beacon'?4:name==='Mushroom'?3:y<.92-breakerDrop?0:x<-.54?2:1;
        buckets[idx].push(...ids);
      }
      buckets.forEach((ids,i)=>{
        if(!ids.length)return;
        const mesh=src.clone();mesh.geometry=breakerSlice(geo,ids);
        if(i===4){mesh.material=mesh.material.clone();lens=mesh.material}
        let piece=parts[i];
        if(!piece){
          const at=[[0,.19,0],[0,1.63,0],[-1,1.63,.39],[0,1.33,.42],[0,2.5,0]][i];
          if(i)at[1]-=breakerDrop;
          const g=group(decoy,...at);g.name='Guard '+names[i];piece=parts[i]={g,at};
        }
        mesh.position.sub(new T.Vector3(...piece.at));piece.g.add(mesh);
      });
    }
    // A dead bank of four red lenses leaves with the housing.
    const shell=parts[1];
    breakerGauge(shell.g,shell.at);
  });
  function cabinet(time,burst){
    const hit=B.doorOpen,t=Math.max(0,burst);
    decoy.visible=!hit||burst>=0&&t<2.46;
    if(!decoy.visible)return;
    const flash=!hit&&w.tripped?Math.max(0,Math.cos(time*9.11))**.56:0;
    if(lens)lens.emissiveIntensity=flash*2.3;
    glow.visible=flash>.01;glow.material.opacity=flash*.91;
    parts.forEach(({g,at},i)=>{
      const speed=[1.6,4.6,6.1,8.3,6.9][i],dv=[1,1.92,2.7,3.41,4][i];
      const floor=[.18,.61,.12,.19,.21][i],land=(dv+Math.sqrt(dv*dv+35.3*(at[1]-floor)))/17.65;
      const f=Math.min(land,t),v=Math.max(t-land,0),d=f+.14*(1-Math.exp(-8*v));
      g.position.set(at[0]+[.13,1.21,.69,3.1,2.13][i]*d,at[1]+dv*f-8.825*f*f+Math.max(0,v*(1.85-8.825*v)),at[2]+speed*d);
      g.rotation.set((i===2?-.5:i===0?.5:1.5)*Math.PI*f/land,(i+2)*d,.16*Math.sin(12*f));
      g.scale.setScalar(1-ease((t-1.98)/.48));
    });
  }
  parkAsset('WorksBreach',root=>{
    const nodes={};
    for(const id of ['Portal','Door','Decoy','Beacon','Outlet','Cap','ColdLine','Liquid','Sight']){
      const o=nodes[id]=root.getObjectByName(id);
      if(!o?.isMesh||!o.geometry.attributes.color)return;
      // The solid coolant main and outlet cast from their actual transformed mesh.
      // The luminous liquid and sight glass stay out of the opaque depth pass.
      o.castShadow=['ColdLine','Outlet','Cap'].includes(id);
      if(o.castShadow)o.receiveShadow=true;
      if(['Beacon','Sight'].includes(id)){
        o.material=new T.MeshBasicMaterial({vertexColors:true});
      }
    }
    // Both sides and the moving leaf are already fitted, even before this load.
    nodes.Portal.removeFromParent();nodes.Door.removeFromParent();
    // WorksBreach combines the old target and supply in ColdLine. Keep
    // the east run up to the new bulkhead, leaving the cached GLB intact.
    fitCoolantMain(nodes.ColdLine);
    nodes.Liquid.removeFromParent();
    Object.assign(kit,nodes,{loaded:true});kit.fallback.visible=false;
    kit.Decoy.visible=kit.Beacon.visible=false;kit.Outlet.position.y=1.15;
    live.userData.forged=true;live.add(root);
    nozzle.visible=rim.visible=false;
  },'0.564.0-dev');
  function updateKit(time){
    const age=M.state==='breakout'?M.t:-10,burst=M.state==='breach'?M.t:-10;
    cabinet(time,burst);
    oilSystem();
    if(kit.loaded){
      // Hinged endcap swings out of the bore before the real ejection.
      // Keep the original crawler knock-off, using its own authored trajectory.
      kit.Cap.visible=true;
      if(B.capOff){
        const p=Math.min(1,(M.capFall?.t??1)/.88);
        kit.Cap.position.set(140-4.4*p,25.545-5.165*p*p+1.02*Math.sin(Math.PI*p),-13+4.12*p);
        kit.Cap.rotation.set(p*2*Math.PI,0,p*.076);
      }else{
        const a=-outletMotion(w).open*Math.PI*.54,r=1.76;
        kit.Cap.position.set(140-r*(1-Math.cos(a)),25.545+r*Math.sin(a),-13);
        kit.Cap.rotation.set(0,0,a);
      }
    }
    if(fx.crawler){
      const head=fx.crawler.head;
      if(conductor.parent!==head.parent)head.parent.add(conductor);
      if(M.state==='grab'){
        // Aim from the rotating visor in hull space, compensating for chassis lean.
        const a=st.arms[1],u=ease((M.t-.57)/.64);
        va.set(a.x-1.12,a.y+.57-head.parent.position.y,a.z);
        va.applyQuaternion(head.parent.quaternion.clone().invert()).sub(head.position);
        const yaw=Math.atan2(va.x,va.z),pitch=Math.atan2(.46-va.y,Math.hypot(va.x,va.z));
        head.rotation.set(Math.min(.44,Math.max(-.26,pitch))*u,yaw*u,0,'YXZ');
      }else if(age>=0){
        const s=ease(age/.88);
        head.rotation.set(.15*(1-s),.74*(1-s)+s*6*Math.PI+(M.aim||0),0,'YXZ');
        fx.crawler.display.faceColor.value.setHex(age<1.05?0xff4e22:0xffbe24);
       }else if(M.leash){
        head.rotation.set(.1,.71+Math.PI*2*ease(M.t/.59),0,'YXZ');
      }else if(st.boss.mode!=='blind')head.rotation.set(-.37*A2.rail.look,M.state==='enter'?M.aim:0,0,'YXZ');
    }
    const tear=M.rip||M.tear,elapsed=tear&&age>=0?age-tear.at:99;
    discharge(B.capOff?age-1.13:-1,2.45);
    const shock=age>=0&&age<.21,cut=elapsed<.38;
    ray.visible=shock||cut||burst>=0&&burst<.49;
    if(!ray.visible)return;
    for(let i=0;i<42;i++){
      const a=i*2.4,t=shock?age/.21:cut?elapsed/.38:burst/.49;
      const r=2.79*t;
      dummy.position.set((shock?137.58:cut?142.72:76.2)+Math.cos(a)*r*.68,
        (shock?23.8:cut?(tear===M.tear?21.48:22.56):21.86)+(1.28+Math.cos(i*1.72)*2.8)*t-3.82*t*t,
        (shock?-13:cut?tear.z:z0)+Math.sin(a)*r);
      dummy.rotation.set(a,0,i);dummy.scale.set(cut?.026:.047,.25+.22*(i%4),cut?.029:.052).multiplyScalar(Math.max(.01,1-t*t));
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
    if(fx.display&&(st.boss.mode==='dormant'||A2.state==='wait')){fx.display.faceOpen.value=.18;fx.display.faceColor.value.setHex(0x6a5a30)}
    if(!B.doorOpen)burstAge=null;
    else if(M.state==='breach')burstAge=M.t;
    else if(burstAge!=null)burstAge+=dt;
    updatePortal(B.doorOpen,burstAge);
    // Grating panels follow the shared panel state exactly (collision switches at t=1 in greybox).
    for(const p of panels){
      const t=p.b.t;
      if(p.slider){
        const u=ease((t-.57)/.43);
        p.slider.position.set(0,-p.len*.5*u,-.19*(1-ease((u-.995)/.005)));
      }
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
        const a=-outletMotion(w).open*Math.PI*.54,r=1.76,hinge=capHome.pos.x-r;
        const c=Math.cos(a),sin=Math.sin(a),pivotY=capHome.pos.y;
        const hingePoint=(out,at)=>{const x=at.x-hinge,y=at.y-pivotY;out.set(hinge+c*x-sin*y,pivotY+sin*x+c*y,at.z)};
        hingePoint(nozzle.position,capHome.pos);nozzle.rotation.set(0,0,a);
        hingePoint(rim.position,capHome.rimPos);
        rim.rotation.copy(capHome.rimRot);rim.rotateOnWorldAxis(new T.Vector3(0,0,1),a);
      }
    }
    gush.visible=!!B.capOff&&w.tripped;
    if(gush.visible){gush.scale.set(1+.04*Math.sin(time*23),1,1+.04*Math.cos(time*19));gushMat.opacity=.34+.08*Math.sin(time*31)}
    // Spray: at the bare pipe end and over the drain while flowing; on the crawler while wet.
    drops.visible=gush.visible;
    if(drops.visible){
      const wet=M.state==='breakout'&&M.t<3.58;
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
    scrapes.count=n;if(n)scrapes.instanceMatrix.needsUpdate=true;
    // Grab or opening strike: four telescoping sleeves slide out along elbow→wrist; the stock piston rod is hidden meanwhile.
    const art=fx.crawler;
    const g=M.grab||M.lunge;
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

// The original port ends at x=170.22. Only the longitudinal pipe and
// its two rails cross the cut, with straight spans between end rings.
function fitCoolantMain(mesh){
  const geo=mesh.geometry.clone(),p=geo.attributes.position,idx=geo.index;
  const cut=170.55,keep=[];
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
    if(Math.max(p.getX(a),p.getX(b),p.getX(c))>cut)keep.push(a,b,c);
  }
  for(let i=0;i<p.count;i++)if(p.getX(i)<cut)p.setX(i,cut);
  geo.setIndex(keep);
  mesh.geometry=geo;
}
