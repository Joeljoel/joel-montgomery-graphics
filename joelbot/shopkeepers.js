import * as T from './vendor/three.module.min.js';
import {guest} from './plaza-guests.js?v=0.483.0-dev';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {wardrobeParts} from './npc-wardrobe.js?v=0.559.0-dev';
import {reactRig,resetReactionRig} from './guest-walk.js?v=0.479.0-dev';

function attention(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#102e45';ctx.strokeStyle='#fff2c3';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(64,55,49,0,2*Math.PI);ctx.fill();ctx.stroke();
  ctx.font='1000 86px system-ui';ctx.fillStyle='#ffce40';ctx.textAlign='center';ctx.fillText('!',64,85);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map,depthWrite:false});
}
export function shopkeepers(parent,d){
  const shop=d.shop,room=shop.row[1],ink=attention();
  const pair=shop.merchants.map((m,i)=>{
    const styles=i===2?['','sunRash','stripe']:i?['','navyRash','trunks']:['','retro','retroBottom','bandana'];
    const b=guest(parent,i===2?0x794cc8:i?0x0c9caa:0xd84274,false,null,true,
      {wardrobe:'owner-'+m.name,clothes:wardrobeParts(styles,false)});
    b.root.name='Shopkeeper '+m.name;
    const mark=new T.Sprite(ink);mark.name='Attention '+m.name;mark.scale.setScalar(.61);parent.add(mark);
    return {b,m,mark};
  });
  let requested=false,capRequested=false;
  function install(asset){
    const [crest,bench,pip,bolt]=['Crest','Workshop','PipHat','BoltHat'].map(n=>asset.getObjectByName(n));
    if(![crest,bench,pip,bolt].every(o=>o?.isMesh&&o.geometry.attributes.color))return;
    for(const mesh of [crest,bench]){
      mesh.position.set(room.x,8,room.z);mesh.rotation.set(0,room.angle,0);parent.add(mesh);
    }
    for(const [i,hat] of [pip,bolt].entries()){
      hat.position.set(0,0,0);hat.rotation.set(0,0,0);
      // Keep a group between the accessory and the asynchronous guest installer.
      const mount=new T.Group();mount.add(hat);pair[i].b.head.add(mount);
    }
  }
  return (s,camera,p)=>{
    const range=shop.reveal!=null?10:Math.hypot(camera.position.x-d.origin-room.x,camera.position.z-room.z);
    if(!requested&&(range<67||d.opening?.playing)){
      requested=true;parkAsset('Shopkeepers',install,'0.579.0-dev');
    }
    for(const [i,{b,m,mark}] of pair.entries()){
      const root=b.root;
      const upper=m===shop.terrace.keeper;
      const distance=upper?Math.hypot(camera.position.x-d.origin-m.x,camera.position.z-m.z,camera.position.y-20):range;
      if(upper&&!capRequested&&distance<43){
        capRequested=true;
        parkAsset('RivetCap',asset=>b.head.add(asset),'terrace-1');
      }
      root.visible=m.shown()&&distance<43;
      mark.visible=false;
      if(!root.visible)continue;
      b.cast(distance<17);
      const q=m.pose(s.time),dx=p.x-d.origin-q.x,dz=p.z-q.z;
      const t=s.time+i*.56,side=i?1:-1;
      root.position.set(q.x,q.y,q.z);
      if(q.react){
        const y=root.position.y;root.position.y=0;
        reactRig(b,q,q.h);root.position.y+=y;continue;
      }
      resetReactionRig(b);
      const yaw=Math.atan2(dx,dz)-q.h;
      const follow=Math.max(0,Math.min(1,(5-Math.hypot(dx,dz))*.5));
      const waving=upper?!shop.terraceGreeted:!shop.greeted, speaking=shop.talking===m.name;
      const hop=waving?Math.max(0,Math.sin(4*t))**2:0;
      root.position.y+=hop*(shop.reveal!=null?.17:.075);
      root.rotation.set(0,q.h,0);
      b.head.rotation.set(-.08+.06*Math.sin(4*t),follow*Math.max(-.77,Math.min(.77,Math.atan2(Math.sin(yaw),Math.cos(yaw)))),.08*side);
      b.body.position.y=0;
      b.body.rotation.set(speaking?.08:0,0,side*(waving?.048:.018)*Math.sin(t*4));
      if(speaking)b.head.rotation.x+=.106*Math.sin(t*6);
      else if(shop.talking&&shop.talking!=='counter')b.head.rotation.y=-side*.68;
      for(let j=0;j<2;j++){
        const sign=j?1:-1,lead=j===(upper?0:i);
        if(waving)b.arms[j].rotation.set(lead?.25:-.08,0,sign*(lead?2.13+.38*Math.sin(9*t):.29));
        else b.arms[j].rotation.set(speaking&&lead?-.76-.12*Math.sin(6*t):-.05,0,sign*(speaking&&lead?.62:.17));
        b.legs[j].rotation.set(0,0,0);
      }
      mark.visible=waving&&distance<27&&!s.fitAmount&&!s.free&&!shop.talking;
      mark.position.set(q.x,root.position.y+1.86+.05*Math.sin(t*4),q.z);
    }
  };
}
