// View-only doubles. Coordinates below are in the same local frames as
// Swim Supplies and the pump hall. No door, dispatch or save state here.
import * as T from './vendor/three.module.min.js';
import {group,part,box} from './models.js?v=0.1620.0-dev';
import {patrol} from './models.js?v=0.1620.0-dev';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {parkAsset} from './park-assets.js?v=0.1620.0-dev';
import {dressers} from './staff-crew.js?v=0.1517.0-dev&npc=1';
import {palmEvacMark} from './palm-gateway-actors.js?v=0.1517.0-dev&npc=1';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const moving=(t,span)=>smooth((t+.48)/(span+.84));
// Low plaza angle. Runners fan out to the three shop fronts.
export const plazaLens={x:-3.2,z:19.7,dx:-15/17,dz:-8/17};
export function cutaway(age,entryGate){
  if(entryGate&&age>=entryGate.closeFrom&&age<entryGate.closeTo)return {palmDoor:age-entryGate.closeFrom};
  if(age<14.8||age>=36)return null;
  if(age<18.86)return {shop:age-14.8};
  if(age<21.6){
    const hall=age-18.2;
    return {hall,power:1-smooth((hall-1.35)/1.44)};
  }
  if(age<23.25)return {deck:age-21.6};
  if(age>=27.1)return {waterShot:age-27.1,outletAge:age,drain:smooth((age-27.44)/1.16),fountain:Math.max(0,(age-28.96)*1.05)};
  return {pool:age-23.25,fallTail:age-23.98,swell:1-smooth((age-24.94)/1.94)};
}

export function frameCut(camera,d,c){
  const O=d.origin,n=Math.min(1,camera.aspect);
  function aim(x,y,z,u,h,v,fov){
    camera.position.set(O+x,y,z);camera.lookAt(O+u,h,v);
    return Math.min(96,fov/Math.max(.62,n));
  }
  function truck(x,y,z,u,h,v,fov,span){
    const len=Math.hypot(u-x,v-z),a=span*(z-v)/len,b=span*(u-x)/len;
    return aim(x+a,y,z+b,u+a,h,v+b,fov);
  }
  if(c.palmDoor!=null||c.palmOpen!=null){
    const gate=d.palmEntryGate,t=c.palmDoor??c.palmOpen,opening=c.palmOpen!=null;
    // Reverse, from just inside; guests, hand contact, two swinging edges and the apron stay in view.
    const x=gate.x-10.35-.55*(opening?smooth(t/2):moving(t,2))-(n<.8&&!opening?1.48:0),z=gate.z+(opening?-1.36:.68)+.46*(opening?smooth(t/2):moving(t,2));
    return aim(x,gate.y+(opening?2.78:2.37),z,gate.x-.78,gate.y+(opening?2.66:1.62),gate.z,opening?54:58);
  }
  if(c.shop!=null){
    if(c.shop>=2.47){
      // Reverse into the open apron for the same stranded guest's exit.
      const t=c.shop-2.47, swimmer=goldMark(d,c.shop);
      return aim(-38.32+.26*t,9.58-.43*t,6.83+1.03*t,
        swimmer.x-.57,8.66-.48*smooth((c.shop-3.18)/.63),swimmer.z+.66,n<.78?62:53);
    }
    const [x,z]=d.shop.row[2].point(10.9,7.9),[u,v]=d.shop.row[1].point(-1.6,1.1);
    return truck(x,10.05,z,u,10.95,v,n<.78?61:49,.12+.38*c.shop);
  }
  if(c.hall!=null){
    const z=d.works.site.dz,x=d.works.site.dx,h=c.hall-3.12,shake=h>=0?.16*Math.exp(-h*10)*Math.sin(h*55):0;
    const r=c.hall-.66,look=smooth((c.hall-.92)/.43)*(1-smooth((c.hall-1.96)/.47));
    return truck(x+75.56,8.37+shake,z+18.63-.60*look,x+103.4,9.77,z+(n<.78?2.1:4.4),n<.78?63:55,.05+.61*r);
  }
  if(c.deck!=null){
    const bay=d.staff.trays,gate=d.palm.gate,mid=bay[1].x-O,z=gate.z-gate.d/2;
    return truck(mid+5.9,31.22,z+7.3,mid+(n<.78?.75:-.48),30.73,z-.2,n<.78?68:54,.03+.17*c.deck);
  }
  if(c.waterShot!=null){
    const f=d.fountain,t=c.waterShot,k=smooth((t-.98)/1.18);
    return aim(f.x-O+3.12-.14*t-.48*k,9.63+.2*k,f.z+13.60-.22*t,f.x-O-.36-2.48*k,16.73-.29*t-5.33*k,f.z-.4,n<.78?62+4*k:47+9*k);
  }
  const o=d.pools.wave,[x,z]=o.point(o.head-23,0),k=moving(c.pool,3.12);
  return aim(x+(o.waterfall.x-x)*k*.26,8.05+.45*k,z+(o.waterfall.z-z)*k*.26,o.waterfall.x,11.5+4.3*k,o.waterfall.z,53);
}

function run(b,x,y,z,h,t,speed){
  const stride=Math.sin(19*t)*speed;
  b.root.position.set(x,y+.09*Math.abs(stride),z);b.root.rotation.y=h;
  b.head.rotation.x=-.18;
  for(let i=0;i<2;i++){
    b.legs[i].rotation.x=(i?1:-1)*stride;
    b.arms[i].rotation.x=-b.legs[i].rotation.x;
    b.arms[i].rotation.z=(i?1:-1)*(.36+.67*speed);
  }
}

// Independent marks for the fountain shot. Each bot has a different
// destination, launch delay and stride. They scatter around the planting
// rather than file toward the same point on the rim.
const fountainRoutes=[
  [-10.8,.8,-9.6,4.3,-8.2,6.0,.04,4.1],
  [-7.5,-6.0,-9.4,-3.0,-10.3,-1.9,.39,3.9],
  [-14.0,5.0,-13.0,3.6,-11.6,2.7,.20,4.5],
  [7.6,2.0,8.4,4.2,9.0,6.6,.12,4.0],
  [11.8,.2,11.0,-2.0,9.6,-4.5,.52,4.1],
  [6.9,-6.4,7.0,-4.4,7.4,-1.9,.26,3.9]
];
export function fountainActorMark(i,f){
  const [x,z,mx,mz,ex,ez,wait,span]=fountainRoutes[i];
  // Brief gather and independent acceleration, followed by an uninterrupted
  // run out through the next edit. Face the actual path tangent.
  const t=Math.max(0,f-wait),r=clamp(t/span),u=r-.10*Math.sin(Math.PI*r),v=1-u;
  const X=v*v*x+2*v*u*mx+u*u*ex,Z=v*v*z+2*v*u*mz+u*u*ez;
  const dx=v*(mx-x)+u*(ex-mx),dz=v*(mz-z)+u*(ez-mz);
  return {x:X,z:Z,yaw:Math.atan2(dx,dz),travel:u*(Math.hypot(mx-x,mz-z)+Math.hypot(ex-mx,ez-mz))+i*.73};
}

export const chaseKinds=['basic','helmet','spring','armour','flyer','basic','helmet','spring','armour'];
const hits=[1.98,2.22,2.41];
function shopPursuit(d,i,t){
  const room=i%3,j=i/3|0,site=d.shop.row[room],side=(room+j)%2?1:-1;
  const stamp=hits[room]+j*.34;
  const approach=clamp(1-t/stamp),ease=approach*approach*.12+approach*.88;
  const bounce=smooth((t-stamp)/.098)*(1-smooth((t-stamp-.08)/.20));
  const u=side*(.82+j*.85+ease*(1.20+j*.21)),v=1.22+j*1.17+(13.8+j*1.34)*ease+.43*bounce;
  const [x,z]=site.point(u,v);
  return {x,z,u,v,yaw:site.angle+Math.PI+side*.16,travel:(1-ease)*(13.8+j*1.34)};
}
function streetPursuit(i,age){
  const t=age-10.98,{x,z,dx,dz}=plazaLens;
  const distance=[9.4,10.4,9.9][i%3]*(t+.26);
  const j=i/3|0,depth=[2.55,3.55,7.3][i%3]+.37*t+j*3.05;
  const u=distance-[12.9,14.1,15.8][i%3]-j*2.4;
  return {x:x+dx*depth-dz*u,z:z+dz*depth+dx*u,yaw:Math.atan2(-dz,dx),travel:distance};
}
export function chaseMark(d,i,age){
  if(age<=12.68)return streetPursuit(i,age);
  if(age>=14.8)return shopPursuit(d,i,age-14.8);
  const a=streetPursuit(i,12.68),b=shopPursuit(d,i,0);
  const u=(age-12.68)/2.12,v=1-u,a1={x:a.x+1.35,z:a.z-3.6},b1={x:b.x+2.4,z:b.z+2.2};
  const x=v*v*v*a.x+3*v*v*u*a1.x+3*v*u*u*b1.x+u*u*u*b.x;
  const z=v*v*v*a.z+3*v*v*u*a1.z+3*v*u*u*b1.z+u*u*u*b.z;
  const dx=v*v*(a1.x-a.x)+2*v*u*(b1.x-a1.x)+u*u*(b.x-b1.x);
  const dz=v*v*(a1.z-a.z)+2*v*u*(b1.z-a1.z)+u*u*(b.z-b1.z);
  return {x,z,yaw:Math.atan2(dx,dz),travel:a.travel+u*Math.hypot(b.z-a.z,b.x-a.x)};
}

const goldPoints=[[-47.67,1.05],[-46.95,3.0],[-45.4,5.7],[-44.3,8.3],[-42.9,9.55],[-40.4,12.8],[-39.9,13.24]];
const goldPath=new T.CatmullRomCurve3(goldPoints.map(([x,z])=>new T.Vector3(x,0,z)));
export function goldMark(d,t){
  const go=clamp((t-.16)/3.16),u=go<.825?go*.796/.825:.796+(go-.825)*.204/.175;
  const p=goldPath.getPoint(go>=1?Math.min(1,.838+smooth((t-3.32)/.69)*.16):u*.838),v=goldPath.getTangent(u*.838);
  const hop=clamp((t-2.81)/.51),air=t>=2.81&&t<3.32;
  const enter=palmEvacMark(d.palmEntryGate,2.12,9);
  const turn=Math.atan2(v.x,v.z),dyaw=Math.atan2(Math.sin(turn-enter.yaw),Math.cos(turn-enter.yaw));
  const sub=smooth((t-3.32)/.24);
  return {x:p.x,z:p.z,y:8+(air?1.17*Math.sin(hop*Math.PI)-.31*hop:
    t>=3.32?-.31-1.36*sub+.22*smooth((t-3.74)/.31):0),
    h:enter.yaw+dyaw*smooth((t-.04)/.38),air,hop,water:t>=3.32,go};
}

// Shared marks at the edit. The three runners crossing the open doorway
// keep their colours, spacing and heading on the reverse side of the cut.
export const masks=[0xbd60db,0x139dbe,0xf19736,0x68c550,0xed5873,0x4283da];
export function doorMark(i){
  const shop=i<3?0:i===3?1:2;
  const target=[-1.05,0,1.05,0,-1.05,1.05][i];
  const u=i<3?(i-1)*2.7:target*1.45,v=i<3?4.68+i*1.31:2;
  return {shop,target,u,v,h:Math.PI+Math.atan2(u-target,v+.85)};
}
// Cutscene-only presentation groups do not submit hidden descendants.
// A visible group (including its first visible frame) updates normally.
function sleepHidden(root){root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};return root}

export function refuge(parent,d,cast){
  const rooms=d.shop.row.map((site,i)=>{
    const g=sleepHidden(group(parent,site.x,8,site.z));g.rotation.y=site.angle;
    g.name=['Swim Supplies','Snack Bar','Souvenirs'][i]+' shelter';
    return g;
  });
  const g=rooms[1];
  const late=guest(parent,0xf5ca58,false,undefined,true,{cast});
  late.root.name='Opening gold guest, same missed gate';sleepHidden(late.root);
  const drop=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xe0faff,transparent:true,depthWrite:false}),19);
  drop.frustumCulled=false;drop.visible=false;parent.add(drop);
  const ripple=part(parent,new T.RingGeometry(.83,1,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xe2ffff,transparent:true,depthWrite:false,side:T.DoubleSide}),0,0,0);
  ripple.visible=false;
  const mx=new T.Matrix4();
  function gold(t){
    late.root.visible=t!=null;drop.visible=ripple.visible=false;
    if(t==null)return;
    const q=goldMark(d,t),scare=(1-smooth((t-.19)/.49))+.68*smooth((t-2.38)/.2)*(1-smooth((t-2.74)/.15));
    run(late,q.x,q.y,q.z,q.h,t,smooth((t-.08)/.29)*(1-smooth((t-2.80)/.20)));
    if(t<2.81){late.arms[1].rotation.x-=.77*scare;late.body.rotation.z=.19*scare;}
    late.root.rotation.x=q.air?.41+q.hop*1.23:q.water?1.20-.24*smooth((t-3.53)/.44):.18*scare;
    late.head.rotation.y=.98*scare;
    late.head.rotation.z=.17*scare;
    if(q.air||q.water)for(let i=0;i<2;i++){
      late.arms[i].rotation.x=q.water?-1.05+.31*Math.sin(t*20+i*Math.PI):-2.20+.41*q.hop;
      late.legs[i].rotation.x=q.water?.49*Math.sin(t*23+i*Math.PI):.92*q.hop;
    }
    if(!q.water)return;
    const hit=goldMark(d,3.31999),a=t-3.32;
    drop.visible=a<.52;ripple.visible=a<.7;
    ripple.position.set(hit.x,d.runout.surface+.025,hit.z);
    ripple.scale.setScalar(.19+2*a);ripple.material.opacity=.56*Math.max(0,1-a/.70);
    if(!drop.visible)return;
    drop.material.opacity=.85*Math.max(0,1-a/.52);
    for(let i=0;i<19;i++){
      const theta=i*2.4,k=.81+i%7*.15,r=a*k*1.75,h=a*(2.25+k*1.66)-a*a*6.4;
      const size=(.045+i%5*.013)*(1-a*.95);
      mx.makeScale(size,size*1.6,size).setPosition(hit.x+r*Math.cos(theta),d.runout.surface+.02+Math.max(-.08,h),hit.z+r*Math.sin(theta));
      drop.setMatrixAt(i,mx);
    }
    drop.instanceMatrix.needsUpdate=true;
  }
  const glass=new T.MeshBasicMaterial({color:0x5ac2de,transparent:true,opacity:.27,depthWrite:false});
  const doors=rooms.map(room=>[-1,1].map(side=>{
    const door=group(room);
    part(door,new T.PlaneGeometry(2.07,4.32),glass,0,2.16,0);
    for(const j of [-1,1]){
      box(door,0x134967,j*1.02,2.16,.04,.09,4.32,.12);
      box(door,0x134967,0,2.16+j*2.07,.04,2.1,.19,.13);
    }
    box(door,0xffb822,-side*.84,1.2,.13,.09,.67,.12);
    return door;
  }));
  const guests=masks.map((color,i)=>guest(rooms[doorMark(i).shop],color,false,null,true,{cast}));
  const patrols=chaseKinds.map((k,i)=>{
    const rig=sleepHidden(group(rooms[i%3]));rig.name='Door pursuer '+i;
    return {rig,pose:patrol(rig,k,false,'splash')};
  });
  return (t,shelter,elapsed,echo=false)=>{
    for(const room of rooms)room.visible=t!=null||shelter;
    gold(echo?null:t);
    if(!g.visible)return;
    patrols.forEach(({rig})=>{rig.visible=!shelter});
    doors.forEach((pair,k)=>{
      const closed=shelter?1-smooth(elapsed/.45):clamp((t-[1.46,1.34,1.37][k])/.19)**3;
      const dt=t-hits[k],jolt=!shelter&&dt>=0&&dt<.31?.071*Math.cos(dt*59)*Math.exp(-dt*12):0;
      pair.forEach((door,i)=>{
        door.position.set((i?1:-1)*(3.07-2.03*closed),0,.38-jolt);
        door.rotation.y=(i?1:-1)*jolt*.67;
      });
    });
    guests.forEach((b,i)=>{
      // At handoff the actual crowd occupies the same six marks.
      b.root.visible=!shelter;
      if(shelter)return;
      const mark=doorMark(i),end=[.79,.97,1.26,1.03,.88,1.19][i],u=clamp(t/end);
      run(b,mark.u+(mark.target-mark.u)*u,.04,mark.v-(mark.v+.85)*u,mark.h,t,1-smooth((u-.85)/.15));
      b.root.rotation.y=mark.h*(1-smooth((t-end)/.39));
      b.head.rotation.y=(echo?.54:.2)*Math.sin(t*(echo?1.7:6)+i);
    });
    if(shelter)return;
    patrols.forEach(({rig,pose},i)=>{
      const q=shopPursuit(d,i,t),hit=hits[i%3]+(i/3|0)*.34;
      const glance=echo?.39*Math.sin(t*1.65+i*2.21):0,pace=echo?.59*Math.sin(t*.93+i*2.47):0;
      rig.position.set(q.u+pace,0,q.v+Math.abs(pace)*.55);
      rig.rotation.x=-.24*smooth((t-hit+.085)/.085)*(1-smooth((t-hit)/.21));
      pose({x:0,y:0,z:0,heading:q.yaw-d.shop.row[i%3].angle+glance,
        travel:q.travel,stun:0,generation:1},t);
    });
  };
}

// The starting repair mask is 37 (1, 3, 6). Shot doubles only, in the same
// hall frame and on the actual banks and outlets for 2, 4 and 5.
export const openingCableIds=Object.freeze([2,4,5]);
export const openingDisconnectAt=[1.14,1.45,1.71];
export function openingHallRun(t,i,staff=false){
  if(!staff)return {x:118+i*4.7-[12.25,13.1,11.9][i]*t,z:17.55+i*.94+.13*Math.sin(t*3+i)};
  return {x:[89.8,91.9,113.2,119.8][i]-[15.5,14.25,13.65,14.3][i]*t,
    z:i<2?18.40+i*.95+(i?.52:-.32)*t:[0,0,18.05,18.90][i]+.24*Math.sin(t*2.48+i)};
}
export function openingYankMark(t,i,seat){
  const take=openingDisconnectAt[i],lead=clamp((t-(take-.68))/.61),latch=smooth((t-(take-.16))/.16);
  const tear=smooth((t-take)/.26),spring=Math.sin(Math.PI*tear);
  const fall=smooth((t-take-.26)/.27),leave=smooth((t-take-.22)/.55);
  const handX=seat.x+.10+1.19*tear,handZ=seat.z+.22+2.43*tear;
  return {x:handX+.49+(1-lead)*(1.28+i*.21)+.95*leave,z:handZ+.41+(1-lead)*2.31+leave*1.24,
    take,lead,latch,tear,spring,fall,leave,handX,handZ};
}
export function shutdown(parent,d,cast){
  const {dx,dz}=d.works.site,g=sleepHidden(group(parent,dx,0,dz));g.name='Opening pump hall doubles';
  const staff=[0xffca30,0xebb92c,0xf99a4c,0xffe276].map(c=>guest(g,c,false,dressers.engineer,true,{cast}));
  const chasers=['basic','spring','helmet'].map(k=>patrol(g,k,false,'splash'));
  const claw=group(g);claw.name='Opening Crawler arm only';claw.visible=false;
  parkAsset('Crawler',asset=>{
    const template=Object.fromEntries(asset.children.map(o=>[o.name,o]));
    for(const [key,x,y,z,rx,sy,rz] of [
      ['Boom',0,1.05,.34,.02,4.15,0],
      ['Piston',0,.72,.21,.04,2.9,0],
      ['Cuff',0,.76,.18,.03,1.52,0],
      ['Wrist',0,.56,0,-.24,1,0],
      ['Hook',-.30,.62,-.24,-.16,.68,-.78],
      ['Hook', .30,.62,-.24,-.16,.68, .78]]){
      if(!template[key])continue;
      const m=template[key].clone();m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.scale.y*=sy;
      if(key==='Hook'&&x<0)m.scale.x*=-1;
      claw.add(m);
    }
  },'0.1236.0-dev');
  const up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3();
  const segment=new T.CylinderGeometry(.079,.079,1,7),rubber=new T.MeshStandardMaterial({color:0x252830,roughness:.9});
  const actors=openingCableIds.map((id,i)=>{
    const u=d.works.units[id-1],x=u.outlet.x-d.origin-dx,z=u.outlet.z-dz;
    const rig=group(g),bot=patrol(rig,i===1?'spring':'basic',false,'splash');
    const plug=group(g);plug.name='Opening detached pump '+id;
    box(plug,0xf2ba31,0,0,0,.53,.43,.61);
    for(const xx of [-.15,.15])box(plug,0xe7e0c0,xx,0,-.36,.065,.08,.17);
    const rope=Array.from({length:10},()=>part(g,segment,rubber,0,0,0));
    const m=u.ports.mate.body,src=u.ports.source;
    const seat=new T.Vector3(m.x-d.origin-dx,m.y,m.z-dz);
    const bank=new T.Vector3(x,8.54,u.bank.z-dz-.68);
    const floor=u.plugAt?.();
    return {u,rig,bot,plug,rope,seat,bank,rest:new T.Vector3(floor?floor.x-d.origin-dx:x+.15,8.21,floor?floor.z-dz:z+2.6)};
  });
  return c=>{
    const t=c?.hall;g.visible=t!=null;if(!g.visible)return;
    staff.forEach((b,i)=>{
      // Foreground runners skirt the battery row in the open aisle.
      const {x,z}=openingHallRun(t,i,true);
      b.root.visible=x>73;run(b,x,8,z,-Math.PI/2,t*(.94+i*.087)+i*.61,1);
      if(i<2)b.root.scale.setScalar(i===0?1.13:1.16);
    });
    chasers.forEach((pose,i)=>pose({...openingHallRun(t,i),y:8,heading:-Math.PI/2,travel:12*t+i*.9,stun:0,generation:1},t));
    // Fully absent before the chase and yanks. At the end, the near
    // wrist drops into the foreground; the upper links remain off-frame.
    const hit=smooth((t-2.91)/.21),settle=smooth((t-3.12)/.23);
    claw.visible=t>=2.91;
    claw.position.set(80.45+.2*settle,8.14+4.83*(1-hit)-.035*settle,17.87+.44*(1-hit));
    claw.rotation.set(-.26+.22*(1-hit),-.53,.11-.05*settle);
    actors.forEach(({rig,bot,plug,rope,seat,bank,rest},i)=>{
      const {x,z,take,lead,latch,tear,spring,fall,leave,handX,handZ}=openingYankMark(t,i,seat);
      rig.position.set(x,8,z);
      bot({x:0,y:0,z:0,heading:Math.PI*(1-smooth((t-take-.14)/.43)),travel:3.8*lead+4.1*tear+3.1*leave,stun:0,generation:1},t);
      rig.rotation.x=-.17*latch*(1-leave)+.12*spring;
      plug.position.set(handX,seat.y+.25*spring,handZ-.22*(1-tear));
      plug.position.lerp(rest,fall);
      plug.rotation.set(.15*tear-.62*fall,Math.PI*tear*.62,.22*fall);
      a.copy(bank);
      for(let n=0;n<rope.length;n++){
        const v=(n+1)/rope.length;
        b.copy(bank).lerp(plug.position,v);b.y=Math.max(8.11,b.y-.83*Math.sin(Math.PI*v)*(.9+.3*tear));b.x+=.29*Math.sin(Math.PI*v);
        const m=rope[n];axis.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.y=axis.length();m.quaternion.setFromUnitVectors(up,axis.normalize());a.copy(b);
      }
    });
  };
}
