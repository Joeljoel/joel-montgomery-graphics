// View-only doubles. Coordinates below are in the same local frames as
// Swim Supplies and the pump hall. No door, dispatch or save state here.
import * as T from './vendor/three.module.min.js';
import {group,part,box,patrol} from './models.js?v=0.162.0-dev';
import {guest} from './plaza-guests.js?v=0.134.0-dev';
import {dressers} from './staff-crew.js?v=0.158.0-dev';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
// Low plaza angle. Runners fan out to the three shop fronts.
export const plazaLens={x:-3.2,z:19.7,dx:-15/17,dz:-8/17};
export function cutaway(age){
  if(age<14.8||age>=35.15)return null;
  if(age<18.2)return {shop:age-14.8};
  if(age<21.6){
    const hall=age-18.2;
    return {hall,power:1-smooth((hall-1.35)/1.44)};
  }
  if(age<23.9)return {deck:age-21.6};
  if(age>=29.3)return {fountain:age-29.3,drain:1};
  if(age>=27.1)return {drain:smooth((age-27.48)/1.42)};
  return {pool:age-23.9,spill:1-smooth((age-24.55)/1.64),swell:1-smooth((age-24.94)/1.94)};
}

export function frameCut(camera,d,c){
  const O=d.origin,n=Math.min(1,camera.aspect);
  function aim(x,y,z,u,h,v,fov){
    camera.position.set(O+x,y,z);camera.lookAt(O+u,h,v);
    return Math.min(96,fov/Math.max(.62,n));
  }
  if(c.shop!=null){
    const [x,z]=d.shop.point(6,11),[u,v]=d.shop.point(0,0);
    return aim(x,9.47,z,u,10.83,v,41);
  }
  if(c.hall!=null)return aim(86.9,21.55,35.75,110,11.4,47,50);
  if(c.deck!=null)return aim(-140,31.5,21,-140,30.45,11,56);
  if(c.fountain!=null)return aim(9,9.54,12,-1,10.32,6,43);
  if(c.drain!=null)return aim(18,24,21,3,17,2,55);
  const o=d.pools.wave,[x,z]=o.point(o.head-23,0);
  return aim(x,8.05,z,o.waterfall.x,12.25,o.waterfall.z,53);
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

// Shared marks at the edit. The three runners crossing the open doorway
// keep their colours, spacing and heading on the reverse side of the cut.
export const masks=[0xbd60db,0x139dbe,0xf19736];
export function doorMark(i){
  const distance=6+i*1.31;
  return {u:(i-1)*2.7,v:distance-1.32,distance,h:Math.PI+Math.atan2(1.65*(i-1),distance)};
}
export function refuge(parent,d){
  const g=group(parent,d.shop.x,8,d.shop.z);g.rotation.y=d.shop.angle;
  g.name="Swim Supplies shelter";
  const glass=new T.MeshBasicMaterial({color:0x5ac2de,transparent:true,opacity:.27,depthWrite:false});
  const doors=[-1,1].map(side=>{
    const door=group(g);
    part(door,new T.PlaneGeometry(2.07,4.32),glass,0,2.16,0);
    for(const j of [-1,1]){
      box(door,0x134967,j*1.02,2.16,.04,.09,4.32,.12);
      box(door,0x134967,0,2.16+j*2.07,.04,2.1,.19,.13);
    }
    box(door,0xffb822,-side*.84,1.2,.13,.09,.67,.12);
    return door;
  });
  const guests=masks.map(color=>guest(g,color,false,null,true));
  const pursuit=group(g),patrols=[patrol(pursuit,'basic'),patrol(pursuit,'basic')];
  return (t,shelter,elapsed)=>{
    g.visible=t!=null||shelter;if(!g.visible)return;
    pursuit.visible=!shelter;
    const close=shelter?Math.cbrt(1-smooth(elapsed/.45)):clamp((t-1.43)/.19);
    doors.forEach((door,i)=>door.position.set((i?1:-1)*(3.07-2.03*close**3),0,.38));
    guests.forEach((b,i)=>{
      if(shelter){
        const walk=Math.max(0,elapsed-.5-i*.39),out=smooth(walk/.26);
        run(b,(i-1)*(1.05+.23*walk*walk),.03,-1.32+3.65*walk,(i-1)*.32*out,walk,out);
        b.head.rotation.y=.14*Math.sin(i+walk*5);
        return;
      }
      const {distance,h}=doorMark(i),u=clamp(t/(.91+.25*i));
      run(b,(i-1)*(2.7-1.65*u),.03,distance*(1-u)-1.32,h,t,1-smooth((u-.85)/.15));
      b.root.rotation.y=h*(1-smooth((t-1.44)/.39));
      b.head.rotation.y=.2*Math.sin(t*6+i);
    });
    if(shelter)return;
    patrols.forEach((pose,i)=>{
      const side=i?1:-1,u=clamp((t-1.06-i*.24)/1.06),peek=smooth((t-2.43)/.33);
      pose({x:side*(1.06+.78*(1-u)),y:0,z:1.23+8*(1-u)-.16*peek,
        heading:Math.PI+side*(.13+.21*peek),travel:8*u,stun:0,generation:1},t);
    });
  };
}

export function shutdown(parent,d){
  const {dx,dz}=d.works.site,g=group(parent,dx,0,dz);
  const staff=Array.from({length:4},()=>guest(g,0xffcc24,false,dressers.engineer,true));
  const bots=Array.from({length:7},()=>patrol(g,'basic'));
  // Insert console at the inside window sill, below the camera's sightline.
  const panel=group(g,74.08,20.45,2.24);panel.rotation.y=1.165;
  box(panel,0x17304a,0,-.34,0,3.1,.7,.7);
  const lights=new T.MeshBasicMaterial({color:0x4dfeea});
  for(let i=-5;i<=5;i++){
    box(panel,0x30445c,i*.26,.01,0,.24,.05,.48);
    box(panel,lights,i*.26,.045,.09,.18,.04,.14);
    box(panel,lights,i*.26,.045,-.13,.12,.04,.055);
  }
  const dim=part(panel,new T.PlaneGeometry(5,4),new T.MeshBasicMaterial({
    color:0x102b4a,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}),0,.83,-.56);
  dim.renderOrder=999;
  return c=>{
    const t=c?.hall;g.visible=t!=null;if(!g.visible)return;
    lights.color.setHex(t<1.36?0x4dfeea:t<1.65?0xff6613:0x102134);
    dim.material.opacity=.32*(1-c.power);
    staff.forEach((b,i)=>run(b,102+i*3-6.8*t,8,8+i*1.6,-Math.PI/2,t+i,1));
    bots.forEach((pose,i)=>pose({x:116+(i%3)*3-7*t,y:8,z:7.6+i*1.02,heading:-Math.PI/2,travel:7*t,stun:0,generation:1},t));
  };
}
